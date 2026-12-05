"""Kural tabanlı kategori, etiket, öncelik ve 'son dakika' tespiti.

Anahtar kelimeler `fold()` edilmiş metinde (küçük harf, aksansız) aranır,
bu yüzden kurallar da aksansız yazılır: "sehit", "super lig" vb.
"""
from __future__ import annotations

import re
from datetime import datetime, timezone

from .textutil import fold

# kategori -> [(desen, puan)]  Desenler kelime sınırlıdır (\b...).
RULES: dict[str, list[tuple[str, int]]] = {
    "sehitler": [(r"sehit|sehid", 12)],
    "superlig": [
        (r"super lig", 8), (r"trendyol super", 8), (r"tff", 3),
        (r"galatasaray|fenerbahce|besiktas|trabzonspor|basaksehir|samsunspor|goztepe|kasimpasa|eyupspor"
         r"|alanyaspor|antalyaspor|konyaspor|kayserispor|gaziantep fk|rizespor|kocaelispor|genclerbirligi"
         r"|karagumruk", 4),
        (r"futbol|transfer|teknik direktor|hakem|derbi|gol\b|gole\b|golu\b", 1),
    ],
    "yapay_zeka": [
        (r"anthropic|claude|openai|chatgpt|gpt-?\d|sam altman|deepmind|gemini|copilot|mistral ai|xai|grok|llama", 6),
        (r"yapay zeka|artificial intelligence|\bai\b|\bllm\b|dil modeli|language model|agi\b|machine learning|makine ogrenmesi", 4),
    ],
    "teknoloji": [
        (r"google|microsoft|apple|samsung|nvidia|meta\b|amazon|tesla|spacex|intel\b|amd\b|tsmc", 3),
        (r"cip\b|cipler|chip|yazilim|software|siber|cyber|akilli telefon|smartphone|kuantum|quantum", 2),
    ],
    "siyaset": [
        (r"tbmm|meclis|chp|ak parti|akp|mhp|dem parti|iyi parti|yeniden refah|zafer partisi", 5),
        (r"erdogan|ozgur ozel|bahceli|imamoglu|mansur yavas|cumhurbaskani|bakan|kabine|anayasa|muhalefet|secim|milletvekili|genel baskan", 3),
    ],
    "ekonomi_tr": [
        (r"tcmb|merkez bankasi|tuik|borsa istanbul|bist|asgari ucret|mehmet simsek|hazine", 5),
        (r"enflasyon|faiz|dolar|euro\b|kur\b|kurlar|gram altin|ons altin|altin fiyat|akaryakit|zam\b|zamm|vergi|ihracat|ithalat|issizlik|butce|kredi", 2),
    ],
    "ekonomi_global": [
        (r"\bfed\b|federal reserve|\becb\b|wall street|nasdaq|s&p 500|dow jones|brent|imf|world bank|dunya bankasi", 5),
        (r"inflation|interest rate|tariff|gumruk vergisi|oil price|petrol fiyat|recession|resesyon|stocks|hisse|markets|piyasa", 2),
        (r"econom|gdp|earnings|profit|revenue|shares|investor|yatirimci|bank\b|banks|budget|trade\b|ticaret|oil\b|petrol|layoff|merger|birlesme", 1),
    ],
    "savas": [
        (r"ukrayna|ukraine|kyiv|kiev|zelenski|zelensky|gazze|gaza|hamas|hizbullah|hezbollah|husi|houthi|idf", 4),
        (r"fuze|missile|drone|\biha\b|\bsiha\b|hava saldirisi|airstrike|bombard|cephe|frontline|front line|ateskes|ceasefire"
         r"|asker|troops|ordu|army|isgal|invasion|saldiri|attack|shelling|operasyon", 2),
        (r"savas|war\b", 3),
    ],
    "turkiye": [(r"turkiye|turkey|turkiye'|ankara|istanbul|izmir", 2)],
    "dunya": [(r"\babd\b|united states|\busa\b|avrupa|europe|cin\b|cin'|china|rusya|russia|almanya|germany|ingiltere|britain|fransa|france", 1)],
}

# Her desen kelime başında eşleşir: "sehit" -> "sehitler" eşleşir, "kur" -> "kurul" eşleşmez (\b sonda gerekirse yazılır)
_COMPILED = {c: [(re.compile(rf"\b(?:{p})"), w) for p, w in rules] for c, rules in RULES.items()}

# Kullanıcının öncelikleri: kategori taban puanı
CATEGORY_BASE = {
    "sehitler": 32, "superlig": 26, "yapay_zeka": 26, "siyaset": 22, "savas": 22,
    "ekonomi_tr": 22, "turkiye": 20, "ekonomi_global": 18, "teknoloji": 15, "dunya": 12,
}

TAG_RULES = {
    "anthropic": r"anthropic|claude",
    "openai": r"openai|chatgpt|gpt-?\d|sam altman",
    "google": r"google|gemini|deepmind|alphabet",
    "microsoft": r"microsoft|copilot|azure",
    "nvidia": r"nvidia",
    "meta": r"\bmeta\b|llama",
    "galatasaray": r"galatasaray",
    "fenerbahce": r"fenerbahce",
    "besiktas": r"besiktas",
    "trabzonspor": r"trabzonspor",
    "ukrayna-rusya": r"ukrayna|ukraine|kyiv|kiev|zelenski|zelensky|kremlin|putin",
    "israil-gazze": r"gazze|gaza|hamas|israil|israel|idf|netanyahu",
    "lubnan": r"lubnan|lebanon|hizbullah|hezbollah",
    "iran": r"\biran\b|tahran|tehran",
    "yemen": r"yemen|husi|houthi",
    "sudan": r"sudan|hartum|khartoum|rsf",
    "suriye": r"suriye|syria|sam\b|damascus|halep|aleppo",
    "terorle-mucadele": r"pkk|ypg|terorist|teror orgutu|pence|kilit operasyon",
    "faiz": r"faiz|interest rate",
    "enflasyon": r"enflasyon|inflation",
    "doviz": r"dolar|euro|\bkur\b|exchange rate",
}
_TAGS = {t: re.compile(rf"\b(?:{p})") for t, p in TAG_RULES.items()}

# Spor kaynaklarında futbol dışı branşlar: kategori superlig kalır ama "diger_spor" etiketi alır ve önceliği düşer
OTHER_SPORT_RE = re.compile(r"\b(?:basketbol|voleybol|hentbol|euroleague|eurocup|\bnba\b|tenis|formula 1|\bf1\b|motogp|yuzme|atletizm|gures|boks)")
FOOTBALL_RE = re.compile(r"\b(?:futbol|super lig'?de|super lig\b|trendyol super lig)")

BREAKING_RE = re.compile(r"son dakika|breaking|flas\b|flas haber|acil\b")
_NEEDS_EVIDENCE = {"siyaset", "ekonomi_tr", "ekonomi_global", "savas", "sehitler", "yapay_zeka"}
_AI_PRIORITY_TAGS = {"anthropic", "openai", "google", "microsoft"}


def categorize(title: str, summary: str, hint: str) -> tuple[str, list[str]]:
    text = fold(f"{title} {summary}")
    title_f = fold(title)
    scores: dict[str, float] = {c: 0.0 for c in RULES}
    for cat, rules in _COMPILED.items():
        for rx, w in rules:
            if rx.search(text):
                scores[cat] += w
                if rx.search(title_f):  # başlıktaki eşleşme daha güçlü
                    scores[cat] += w * 0.5
    content = dict(scores)
    content_superlig = scores["superlig"]
    if hint in scores:
        scores[hint] += 4

    tags = [t for t, rx in _TAGS.items() if rx.search(text)]
    best = max(scores, key=lambda c: scores[c])
    # Yapay zekâ haberi teknolojiyle başa baş giderse yapay zekâyı seç
    if best == "teknoloji" and scores["yapay_zeka"] >= scores["teknoloji"] - 1:
        best = "yapay_zeka"
    if scores[best] <= 0:
        best = hint
    # Kaynağın kategorisi içerikle desteklenmiyorsa (ör. AA "politika" akışında bisiklet yasağı haberi)
    # o kategoriye zorlamayalım: Türkiye mi dünya mı, içeriğe göre karar ver
    if best == hint and hint in _NEEDS_EVIDENCE and content[hint] == 0:
        best = "dunya" if content["dunya"] > content["turkiye"] else "turkiye"
    # Spor kaynağından gelen ama futbol/Süper Lig sinyali olmayan haber: spor'da kalır, öncelik düşer
    if hint == "superlig" and best != "sehitler":
        if content_superlig == 0 or (OTHER_SPORT_RE.search(text) and not FOOTBALL_RE.search(title_f)):
            best = "superlig"
            tags.append("diger_spor")
    # "Şehitlerimiz" yalnızca Türkiye'nin şehitleri: yabancı bağlam (Gazze, Suriye, Vietnam...) varsa ve
    # Türk asker/polis bağlamı yoksa dünyaya
    if best == "sehitler" and FOREIGN_MARTYR_RE.search(text) and not TR_MARTYR_RE.search(text):
        best = "dunya"
    return best, tags


TR_MARTYR_RE = re.compile(
    r"\b(mehmetcik|tsk\b|msb\b|milli savunma|pence|pkk|ypg|deas|isid|ozel harekat|komando|"
    r"piyade|uzman cavus|astsubay|jandarma|turk askeri|askerimiz|askerlerimiz|polisimiz|sehidimiz|sehitlerimiz)"
)
FOREIGN_MARTYR_RE = re.compile(
    r"\b(filistin|gazze|gaza|bati seria|israil|lubnan|hizbullah|hamas|suriye|sam\b|hama|halep|idlib|iran|irak|yemen|"
    r"husi|vietnam|vi xuyen|tuyen quang|afganistan|pakistan|kesmir|azerbaycan|karabag|devrim lideri|sehadet yildonumu)"
)


def is_breaking(title: str) -> bool:
    return bool(BREAKING_RE.search(fold(title)))


def priority(category: str, tags: list[str], weight: int, n_sources: int,
             published: datetime, breaking: bool, now: datetime | None = None) -> int:
    now = now or datetime.now(timezone.utc)
    hours = max(0.0, (now - published).total_seconds() / 3600)
    score = CATEGORY_BASE.get(category, 10)
    if category == "yapay_zeka" and _AI_PRIORITY_TAGS & set(tags):
        score += 6
    if "diger_spor" in tags:
        score -= 12
    score += min(weight, 20)
    score += min(5 * (n_sources - 1), 20)
    score += max(0.0, 20 - hours * 2)
    if breaking:
        score += 10
    return int(max(0, min(100, round(score))))
