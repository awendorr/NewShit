from datetime import datetime, timedelta, timezone

from newshit import categorize as cat
from newshit import geo
from newshit.build import dedupe
from newshit.fetch import RawItem
from newshit.textutil import fold
from newshit.translate import add_term_parentheses, mask_proper_nouns, unmask

NOW = datetime(2026, 12, 4, 9, 0, tzinfo=timezone.utc)


def raw(title, summary="", lang="tr", hint="turkiye", src="A", weight=10, mins=0, url=None):
    return RawItem(title=title, summary=summary, url=url or f"https://x/{hash(title)}", published=NOW - timedelta(minutes=mins),
                   source_name=src, source_kind="rss", source_url="https://x", lang=lang, category_hint=hint, weight=weight)


def test_fold_turkish():
    assert fold("İSTANBUL Şehit Iğdır") == "istanbul sehit igdir"


def test_categories():
    assert cat.categorize("Pençe-Kilit bölgesinde 2 asker şehit oldu", "", "turkiye")[0] == "sehitler"
    assert cat.categorize("Fenerbahçe, Süper Lig'de Başakşehir'e konuk olacak", "", "superlig")[0] == "superlig"
    c, tags = cat.categorize("Anthropic releases new Claude model", "", "yapay_zeka")
    assert c == "yapay_zeka" and "anthropic" in tags
    assert cat.categorize("TBMM Genel Kurulu'nda CHP önergesi reddedildi", "", "turkiye")[0] == "siyaset"
    assert cat.categorize("Merkez Bankası faiz kararını açıkladı", "", "turkiye")[0] == "ekonomi_tr"
    assert cat.categorize("Russia strikes Kyiv with drones and missiles", "", "dunya")[0] == "savas"
    # "kur" kelimesi "kurtuldu" ile eşleşmemeli
    assert cat.categorize("Köpeğin nesli tükenmekten kurtuldu", "", "turkiye")[0] == "turkiye"
    c, tags = cat.categorize("Anadolu Efes Euroleague'de kazandı", "", "superlig")
    assert c == "superlig" and "diger_spor" in tags


def test_priority_prefers_user_topics_and_freshness():
    p_sehit = cat.priority("sehitler", [], 10, 1, NOW, False, NOW)
    p_dunya = cat.priority("dunya", [], 10, 1, NOW, False, NOW)
    p_old = cat.priority("sehitler", [], 10, 1, NOW - timedelta(hours=20), False, NOW)
    assert p_sehit > p_dunya and p_sehit > p_old
    assert 0 <= cat.priority("dunya", [], 99, 50, NOW, True, NOW) <= 100


def test_breaking():
    assert cat.is_breaking("SON DAKİKA: Deprem")
    assert not cat.is_breaking("Hava durumu")


def test_mask_unmask_roundtrip():
    text = "OpenAI and Microsoft expand Copilot deal; Claude Code gets update"
    masked, found = mask_proper_nouns(text)
    assert "OpenAI" not in masked and "Claude Code" in found
    assert unmask(masked, found) == text


def test_term_parentheses():
    out = add_term_parentheses("New large language model beats benchmark", "Yeni büyük dil modeli kıyaslama testini geçti")
    assert out == "Yeni büyük dil modeli (large language model) kıyaslama testini (benchmark) geçti"
    # zaten varsa tekrar eklenmez
    assert add_term_parentheses("ceasefire", "ateşkes (ceasefire)") == "ateşkes (ceasefire)"


def test_geo():
    e = geo.to_event("a1", "Rusya Kiev'e füze saldırısı düzenledi", "", "", "2026-12-04T08:00:00Z")
    assert e.place == "Kiev" and e.conflict_id == "ukrayna-rusya" and e.type == "hava_saldirisi"
    assert geo.locate("Garanti Bankası kâr açıkladı") is None
    assert geo.locate("Sana söylüyorum") is None
    assert geo.locate("Gazze'de ateşkes görüşmeleri").conflict_id == "israil-gazze"
    assert geo.event_type("Gazze'de ateşkes görüşmeleri") == "diplomasi"


def test_dedupe_merges_same_story():
    items = [
        raw("Fenerbahçe Başakşehir'e konuk olacak", src="AA"),
        raw("Fenerbahçe yarın Başakşehir'e konuk olacak", src="TRT", mins=5),
        raw("Galatasaray transferi açıkladı", src="NTV"),
    ]
    cl = dedupe(items)
    assert len(cl) == 2
    assert sorted(len(c.items) for c in cl) == [1, 2]


def test_prefix_false_positives():
    assert cat.categorize("Gürbulak'ta 395 kilo metamfetamin ele geçirildi", "", "turkiye")[0] == "turkiye"
    assert cat.categorize("Ağır kış koşulları başladı", "", "turkiye")[0] == "turkiye"


def test_hint_needs_evidence():
    assert cat.categorize("New York'ta elektrikli bisikletlere yasak", "ABD'de karar", "siyaset")[0] in ("dunya", "turkiye")


def test_other_sports_tagged():
    c, tags = cat.categorize("Basketbolda haftanın programı", "Basketbol Süper Ligi'nde 10. hafta", "superlig")
    assert c == "superlig" and "diger_spor" in tags


def test_non_events_skipped():
    assert geo.to_event("a", "Ünlü oyuncu yardım teknesiyle Gazze'ye gidiyor", "", "", "t") is None
    assert geo.to_event("a", "Hezbollah protestoları sürerken Beyrut'ta çatışmalar", "", "", "t").type == "catisma"


def test_sample_feed_matches_shared_schema():
    import json
    from pathlib import Path

    import jsonschema

    root = Path(__file__).resolve().parents[2] / "shared"
    schema = json.loads((root / "schema" / "news.schema.json").read_text("utf-8"))
    jsonschema.validate(json.loads((root / "sample" / "feed.json").read_text("utf-8")), schema)


def test_martyr_category_only_for_turkey():
    assert cat.categorize("Pençe-Kilit bölgesinde 2 asker şehit oldu", "", "sehitler")[0] == "sehitler"
    assert cat.categorize("Gazze'de İsrail saldırısında 3 Filistinli şehit oldu", "", "sehitler")[0] == "dunya"


def test_telegram_ads_removed():
    from newshit.fetch import clean_telegram
    t = clean_telegram("⚡ #BREAKING US strike 💧 Rainbet.com the #1 Non-KYC Crypto Casino & Sportsbook @rainbetcom +18")
    assert t == "⚡ #BREAKING US strike"
    assert clean_telegram("Erdoğan kabul etti 🔗 http://v.aa.com.tr/1") == "Erdoğan kabul etti"
