"""Hattın ana programı: çek -> temizle -> tekilleştir -> kategorize et -> çevir -> feed.json yaz.

Kullanım:
    python -m newshit.build --out ../out            # tam çalıştırma
    python -m newshit.build --out ../out --no-translate
"""
from __future__ import annotations

import argparse
import json
import logging
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
import yaml

from . import categorize as cat
from . import geo
from .fetch import UA, RawItem, fetch_all
from .football import fetch_football
from .markets import fetch_markets
from .models import Article, Source, make_id
from .textutil import jaccard, tokens
from .translate import TranslationCache, build_translators, translate_items

log = logging.getLogger("newshit")

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_VERSION = 1


def load_sources(path: Path) -> list[dict]:
    return yaml.safe_load(path.read_text("utf-8"))["sources"]


def iso(d: datetime) -> str:
    return d.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


class Cluster:
    """Aynı olayı anlatan haberler. En güçlü kaynak temsilci olur."""

    def __init__(self, item: RawItem):
        self.items = [item]
        self.toks = tokens(item.title)

    @property
    def lead(self) -> RawItem:
        return max(self.items, key=lambda i: (i.weight, len(i.summary), -i.published.timestamp()))

    def sources(self) -> list[str]:
        seen: list[str] = []
        for i in self.items:
            if i.source_name not in seen:
                seen.append(i.source_name)
        return seen


def dedupe(items: list[RawItem], threshold: float = 0.5) -> list[Cluster]:
    items = sorted(items, key=lambda i: i.published, reverse=True)
    clusters: list[Cluster] = []
    by_url: dict[str, Cluster] = {}
    for it in items:
        if it.url and it.url in by_url:
            by_url[it.url].items.append(it)
            continue
        toks = tokens(it.title)
        match = None
        for c in clusters:
            if c.lead.lang == it.lang and abs((c.lead.published - it.published).total_seconds()) < 36 * 3600:
                if jaccard(c.toks, toks) >= threshold:
                    match = c
                    break
        if match:
            match.items.append(it)
            match.toks |= toks
        else:
            match = Cluster(it)
            clusters.append(match)
        if it.url:
            by_url[it.url] = match
    return clusters


def run(sources_path: Path, out_dir: Path, translate: bool = True, max_age_hours: int = 48,
        per_category: int = 150, now: datetime | None = None) -> dict:
    now = now or datetime.now(timezone.utc)
    sources = load_sources(sources_path)
    raw, status = fetch_all(sources)
    log.info("%d ham haber, %d/%d kaynak çalıştı", len(raw), sum(s["ok"] for s in status.values()), len(status))

    cutoff = now - timedelta(hours=max_age_hours)
    raw = [r for r in raw if cutoff <= r.published <= now + timedelta(minutes=30)]
    clusters = dedupe(raw)

    # İngilizce vb. haberleri çevir
    cache = TranslationCache(out_dir / "state" / "translations.json")
    to_translate = []
    for c in clusters:
        lead = c.lead
        if lead.lang != "tr":
            to_translate.append({"key": make_id(lead.url or lead.title, lead.title), "lang": lead.lang,
                                 "title": lead.title, "summary": lead.summary, "cluster": c})
    if translate and to_translate:
        translate_items(to_translate, cache, build_translators())
    tr_by_cluster = {id(t["cluster"]): t for t in to_translate}

    articles: list[Article] = []
    events = []
    fetched_at = iso(now)
    for c in clusters:
        lead = c.lead
        aid = make_id(lead.url or lead.title, lead.title)
        title, summary = lead.title, lead.summary
        title_orig = summary_orig = engine = None
        translated = False
        t = tr_by_cluster.get(id(c))
        if t and t.get("result"):
            title_orig, summary_orig = title, summary or None
            title, summary = t["result"]["title"], t["result"]["summary"]
            translated, engine = True, t["engine"]
        category, tags = cat.categorize(title, f"{summary} {title_orig or ''}", lead.category_hint)
        breaking = cat.is_breaking(lead.title)
        published = min(i.published for i in c.items)  # ilk duyuran kaynak
        a = Article(
            id=aid, title=title, summary=summary, url=lead.url,
            source=Source(name=lead.source_name, kind=lead.source_kind, url=lead.source_url),
            lang_original=lead.lang, translated=translated, category=category,
            published_at=iso(published), fetched_at=fetched_at,
            priority=cat.priority(category, tags, lead.weight, len(c.sources()), published, breaking, now),
            breaking=breaking, tags=tags, title_original=title_orig, summary_original=summary_orig,
            image_url=next((i.image_url for i in c.items if i.image_url), None),
            translation_engine=engine,
            also_reported_by=[s for s in c.sources() if s != lead.source_name],
        )
        if category in ("savas", "sehitler") or a.tags and {"ukrayna-rusya", "israil-gazze", "lubnan", "yemen", "sudan"} & set(a.tags):
            evt = geo.to_event(aid, title, summary, f"{title_orig or ''} {summary_orig or ''}", a.published_at)
            if evt:
                a.geo = geo.Geo(lat=evt.lat, lng=evt.lng, place=evt.place, conflict_id=evt.conflict_id)
                if category == "savas" or evt.conflict_id == "turkiye-teror":
                    events.append(evt)
        articles.append(a)

    # Çeviri sonrası ikinci tekilleştirme: İngilizce ve Türkçe kaynaklardaki aynı haber
    articles.sort(key=lambda a: (a.priority, a.published_at), reverse=True)
    uniq: list[tuple[Article, set[str]]] = []
    for a in articles:
        toks = tokens(a.title)
        dup = next((u for u, ut in uniq if u.category == a.category and jaccard(ut, toks) >= 0.6), None)
        if dup:
            for name in [a.source.name, *a.also_reported_by]:
                if name != dup.source.name and name not in dup.also_reported_by:
                    dup.also_reported_by.append(name)
        else:
            uniq.append((a, toks))
    articles = [a for a, _ in uniq]

    # Her kategoriden en önemli N haber: kalabalık kategoriler (gündem) azınlıkları (savaş, ekonomi) ezmesin
    articles.sort(key=lambda a: (a.priority, a.published_at), reverse=True)
    taken: dict[str, int] = {}
    kept_articles = []
    for a in articles:
        if taken.get(a.category, 0) < per_category:
            taken[a.category] = taken.get(a.category, 0) + 1
            kept_articles.append(a)
    articles = kept_articles
    keep = {a.id for a in articles}
    events = [e for e in events if e.article_id in keep]
    cache.prune({t["key"] for t in to_translate})
    cache.save()

    with httpx.Client(headers={"User-Agent": UA}, timeout=15, follow_redirects=True) as client:
        markets = fetch_markets(client)
        football = fetch_football(client, now)

    feed = {
        "schema_version": SCHEMA_VERSION,
        "generated_at": fetched_at,
        "articles": [a.to_dict() for a in articles],
        "conflict_events": [e.to_dict() for e in events],
        "markets": markets,
    }
    if football:
        feed["football"] = football
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "feed.json").write_text(json.dumps(feed, ensure_ascii=False, indent=1), "utf-8")
    (out_dir / "sources_status.json").write_text(
        json.dumps({"generated_at": fetched_at, "sources": list(status.values())}, ensure_ascii=False, indent=1), "utf-8")
    counts: dict[str, int] = {}
    for a in articles:
        counts[a.category] = counts.get(a.category, 0) + 1
    log.info("feed.json yazıldı: %d haber, %d olay, kategoriler=%s, çevrilen=%d",
             len(articles), len(events), counts, sum(a.translated for a in articles))
    return feed


def main() -> None:
    ap = argparse.ArgumentParser(description="NewShit haber hattı")
    ap.add_argument("--sources", type=Path, default=ROOT / "sources.yaml")
    ap.add_argument("--out", type=Path, default=ROOT.parent / "out")
    ap.add_argument("--no-translate", action="store_true")
    ap.add_argument("--max-age-hours", type=int, default=48)
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    run(args.sources, args.out, translate=not args.no_translate, max_age_hours=args.max_age_hours)


if __name__ == "__main__":
    main()
