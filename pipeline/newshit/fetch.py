"""Kaynaklardan ham haber çekme: RSS/Atom ve herkese açık Telegram kanalları (t.me/s/...)."""
from __future__ import annotations

import concurrent.futures as cf
import html
import logging
import re
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional

import feedparser
import httpx
from bs4 import BeautifulSoup
from dateutil import parser as dateparser

log = logging.getLogger(__name__)

UA = "Mozilla/5.0 (Linux; Android 14) NewShitNewsBot/0.1 (+https://github.com/awendorr/newshit)"


@dataclass
class RawItem:
    title: str
    summary: str
    url: str
    published: datetime
    source_name: str
    source_kind: str
    source_url: str
    lang: str
    category_hint: str
    weight: int
    image_url: Optional[str] = None
    extra: dict = field(default_factory=dict)


_TAG_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")


def clean_text(s: str | None, limit: int = 600) -> str:
    if not s:
        return ""
    s = html.unescape(_TAG_RE.sub(" ", s))
    s = _WS_RE.sub(" ", s).strip()
    if len(s) > limit:
        cut = s[:limit].rsplit(" ", 1)[0]
        s = cut + "…"
    return s


def _parse_date(entry) -> Optional[datetime]:
    for key in ("published_parsed", "updated_parsed"):
        t = entry.get(key)
        if t:
            return datetime(*t[:6], tzinfo=timezone.utc)
    for key in ("published", "updated", "dc_date"):
        v = entry.get(key)
        if v:
            try:
                d = dateparser.parse(v)
                if d.tzinfo is None:
                    d = d.replace(tzinfo=timezone.utc)
                return d.astimezone(timezone.utc)
            except (ValueError, OverflowError):
                pass
    return None


def _entry_image(entry) -> Optional[str]:
    for key in ("media_content", "media_thumbnail"):
        for m in entry.get(key) or []:
            if m.get("url"):
                return m["url"]
    for l in entry.get("links") or []:
        if l.get("rel") == "enclosure" and str(l.get("type", "")).startswith("image"):
            return l.get("href")
    raw = entry.get("summary") or ""
    m = re.search(r'<img[^>]+src="([^"]+)"', raw)
    return m.group(1) if m else None


def fetch_rss(src: dict, client: httpx.Client) -> list[RawItem]:
    r = client.get(src["url"])
    r.raise_for_status()
    feed = feedparser.parse(r.content)
    items: list[RawItem] = []
    is_gnews = "news.google.com" in src["url"]
    for e in feed.entries:
        title = clean_text(e.get("title"), 300)
        title = re.sub(r"\s+By (Reuters|Investing\.com|Bloomberg|AFP|AP)$", "", title)
        if not title:
            continue
        published = _parse_date(e)
        if published is None:
            continue
        summary = clean_text(e.get("summary") or e.get("description"))
        source_name = src["name"]
        if is_gnews:
            # Google News başlıkları "Başlık - Yayıncı" biçiminde gelir
            publisher = (e.get("source") or {}).get("title")
            if publisher and title.endswith(" - " + publisher):
                title = title[: -len(publisher) - 3].strip()
            if publisher:
                source_name = publisher
            # Google News özeti sadece başlığın tekrarı + link; işe yaramaz
            summary = ""
        items.append(RawItem(
            title=title,
            summary=summary if summary != title else "",
            url=e.get("link", ""),
            published=published,
            source_name=source_name,
            source_kind="rss",
            source_url=src["url"],
            lang=src.get("lang", "tr"),
            category_hint=src.get("category", "turkiye"),
            weight=int(src.get("weight", 10)),
            image_url=_entry_image(e),
            extra={"via": src["name"]} if is_gnews else {},
        ))
    return items


def fetch_telegram(src: dict, client: httpx.Client) -> list[RawItem]:
    """Herkese açık kanalların web önizlemesini (t.me/s/<kanal>) okur. API anahtarı gerekmez."""
    channel = src["url"].rstrip("/").rsplit("/", 1)[-1]
    r = client.get(f"https://t.me/s/{channel}")
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "html.parser")
    items: list[RawItem] = []
    for msg in soup.select("div.tgme_widget_message"):
        text_el = msg.select_one(".tgme_widget_message_text")
        time_el = msg.select_one("a.tgme_widget_message_date time")
        link_el = msg.select_one("a.tgme_widget_message_date")
        if not text_el or not time_el:
            continue
        raw_text = clean_telegram(text_el.get_text("\n"))
        text = clean_text(clean_telegram(text_el.get_text(" ")), 800)
        if len(text) < 20:
            continue
        first_line = re.split(r"(?<=[.!?])\s|\n", raw_text.strip(), maxsplit=1)[0]
        # Baştaki emoji/bayrak/şimşek işaretlerini at
        title = re.sub(r"^[^\w\"'(]+", "", clean_text(first_line, 200)) or re.sub(r"^[^\w\"'(]+", "", text[:200])
        if len(title) < 15:
            continue
        try:
            published = dateparser.parse(time_el["datetime"]).astimezone(timezone.utc)
        except (KeyError, ValueError):
            continue
        img = None
        photo = msg.select_one(".tgme_widget_message_photo_wrap")
        if photo and photo.get("style"):
            m = re.search(r"url\('([^']+)'\)", photo["style"])
            img = m.group(1) if m else None
        items.append(RawItem(
            title=title,
            summary=text if text != title else "",
            url=link_el["href"] if link_el else src["url"],
            published=published,
            source_name=src["name"],
            source_kind="telegram",
            source_url=f"https://t.me/{channel}",
            lang=src.get("lang", "tr"),
            category_hint=src.get("category", "turkiye"),
            weight=int(src.get("weight", 8)),
            image_url=img,
        ))
    return items


FETCHERS = {"rss": fetch_rss, "telegram": fetch_telegram}

# Telegram kanallarının mesaj sonuna eklediği reklam, imza ve bağlantılar
_TG_AD_RE = re.compile(r"(💧\s*)?\S*(rainbet|casino|sportsbook|bahis sitesi|kumarhane|promo ?code)\S*.*$", re.I | re.S)
_TG_TAIL_RE = re.compile(r"(\s*(🔗|➡️|⤵️)?\s*(https?://\S+|@\w{3,}))+\s*$")


def clean_telegram(text: str) -> str:
    text = _TG_AD_RE.sub("", text)
    text = re.sub(r"^\s*[—–-]\s*", "", text)
    for _ in range(3):
        text = _TG_TAIL_RE.sub("", text)
    return text.strip()


def _matches_filter(item: RawItem, words: list[str] | None) -> bool:
    if not words:
        return True
    hay = (item.title + " " + item.summary).lower()
    return any(w.lower() in hay for w in words)


def fetch_all(sources: list[dict], max_workers: int = 12, timeout: float = 20.0) -> tuple[list[RawItem], dict]:
    """Tüm kaynakları paralel çeker. (öğeler, kaynak_durumu) döner; tek bir kaynağın hatası hattı durdurmaz."""
    status: dict[str, dict] = {}
    out: list[RawItem] = []
    with httpx.Client(headers={"User-Agent": UA}, timeout=timeout, follow_redirects=True) as client:
        def run(src):
            fn = FETCHERS[src.get("kind", "rss")]
            # Geçici ağ/DNS hatalarında iki kez daha dene
            for attempt in range(3):
                try:
                    items = fn(src, client)
                    break
                except (httpx.TransportError, httpx.HTTPStatusError) as exc:
                    if attempt == 2 or (isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code < 500
                                        and exc.response.status_code != 429):
                        raise
                    time.sleep(2 + attempt * 3)
            return [i for i in items if _matches_filter(i, src.get("filter"))]

        with cf.ThreadPoolExecutor(max_workers) as ex:
            futs = {ex.submit(run, s): s for s in sources}
            for fut in cf.as_completed(futs):
                s = futs[fut]
                try:
                    items = fut.result()
                    out.extend(items)
                    status[s["url"]] = {"name": s["name"], "ok": True, "count": len(items)}
                except Exception as exc:  # noqa: BLE001 - her kaynak bağımsız
                    log.warning("Kaynak alınamadı: %s (%s): %s", s["name"], s["url"], exc)
                    status[s["url"]] = {"name": s["name"], "ok": False, "error": f"{type(exc).__name__}: {exc}"[:200]}
    return out, status
