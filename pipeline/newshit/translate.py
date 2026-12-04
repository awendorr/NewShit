"""İngilizce (ve diğer dillerdeki) haberleri Türkçeye çevirir.

Kurallar (kullanıcının isteği):
  * Özel isimler çevrilmez: kişi, şirket, ürün, model, takım, kurum adları olduğu gibi kalır.
  * Teknik terimler Türkçeye çevrilir ve ilk geçtiği yerde orijinali parantez içinde yazılır:
      "büyük dil modeli (large language model)"
  * Ülke/şehir adlarının yerleşik Türkçe karşılıkları kullanılır (Germany -> Almanya).

Motorlar (sırayla denenir):
  1. claude       ANTHROPIC_API_KEY varsa. Kuralları en iyi uygulayan motor.
  2. google_free  Anahtarsız Google Translate uç noktası. Özel isimler maskelenir,
                  terimler sözlükten eklenir. Bulut IP'lerinden zaman zaman 429 verir.
  3. çeviri yok   Haber orijinal diliyle, translated=false olarak yayınlanır.

Çeviriler önbelleğe alınır (aynı haber iki kez çevrilmez).
"""
from __future__ import annotations

import json
import logging
import os
import re
import time
from pathlib import Path
from typing import Optional, Protocol

import httpx

from .glossary import PROTECTED, TERMS

log = logging.getLogger(__name__)

LANG_NAMES = {"en": "İngilizce", "de": "Almanca", "fr": "Fransızca", "ar": "Arapça", "ru": "Rusça", "uk": "Ukraynaca"}


class Translator(Protocol):
    name: str

    def translate_batch(self, items: list[dict], src_lang: str) -> list[Optional[dict]]:
        """items: [{"title":..., "summary":...}] -> aynı sırada [{"title":..., "summary":...}] ya da None."""


# ---------------------------------------------------------------- Claude
SYSTEM_PROMPT = """Sen bir Türk haber ajansında çalışan kıdemli bir çevirmen-editörsün. Sana verilen haber başlıklarını ve özetlerini akıcı, doğal Türkçe haber diline çevir.

Kurallar:
1. Özel isimleri ÇEVİRME: kişi adları, şirketler, markalar, ürünler, yapay zekâ modelleri, yazılımlar, spor kulüpleri, kurum ve medya adları olduğu gibi kalır (örn. Anthropic, Claude, OpenAI, ChatGPT, Gemini, Copilot, Microsoft, Nvidia, Hamas, Pentagon). Türkçe ek gerekiyorsa kesme işaretiyle ekle (OpenAI'ın, Claude'u).
2. Ülke, şehir ve bölge adlarında yerleşik Türkçe karşılığı kullan (Germany → Almanya, Kyiv → Kiev, Gaza → Gazze, Moscow → Moskova).
3. Teknik terimleri Türkçeye çevir ve her metinde İLK geçtiği yerde orijinal terimi parantez içinde ver: "büyük dil modeli (large language model)", "çıkarım (inference)", "ateşkes (ceasefire)". Aynı terim ikinci kez geçerse parantez ekleme. Türkçede zaten aynen kullanılan kelimeler (token, startup değil 'girişim' gibi) için sözlüğe uy.
4. Anlamı değiştirme, yorum ekleme, kısaltma. Sayıları, tarihleri ve alıntıları koru.
5. Başlıkları Türkçe haber başlığı üslubuyla yaz (kısa, etken çatı).
6. Boş özet gelirse boş bırak.

Sözlük (terim → Türkçe karşılık):
{terms}

Çevrilmeyecek isimlerden örnekler: {protected}"""


class ClaudeTranslator:
    name = "claude"

    def __init__(self, model: str | None = None, batch_size: int = 15):
        import anthropic  # yalnızca bu motor seçildiğinde gerekir

        self.client = anthropic.Anthropic()
        self.model = model or os.environ.get("NEWSHIT_TRANSLATE_MODEL") or "claude-opus-5-5"
        self.batch_size = batch_size
        terms = "\n".join(f"- {en} → {tr}" for en, tr in TERMS.items())
        self.system = SYSTEM_PROMPT.format(terms=terms, protected=", ".join(PROTECTED))

    def _schema(self) -> dict:
        return {
            "type": "object",
            "properties": {
                "items": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "i": {"type": "integer"},
                            "title": {"type": "string"},
                            "summary": {"type": "string"},
                        },
                        "required": ["i", "title", "summary"],
                        "additionalProperties": False,
                    },
                }
            },
            "required": ["items"],
            "additionalProperties": False,
        }

    def _call(self, chunk: list[dict], src_lang: str) -> list[Optional[dict]]:
        payload = [{"i": i, "title": it["title"], "summary": it.get("summary", "")} for i, it in enumerate(chunk)]
        user = (
            f"Aşağıdaki {LANG_NAMES.get(src_lang, src_lang)} haberleri Türkçeye çevir. "
            "Her öğe için aynı `i` değeriyle döndür.\n\n" + json.dumps(payload, ensure_ascii=False)
        )
        kwargs = dict(
            model=self.model,
            max_tokens=16000,
            system=self.system,
            messages=[{"role": "user", "content": user}],
            output_config={"effort": "low", "format": {"type": "json_schema", "schema": self._schema()}},
        )
        if self.model in ("claude-opus-5-5", "claude-sonnet-5-5", "claude-fable-5-2"):
            # Nadir güvenlik reddinde istek aynı çağrı içinde yedek modelde tekrar çalışır
            resp = self.client.beta.messages.create(
                betas=["server-side-fallback-2026-07-01"], fallbacks="default", **kwargs
            )
        else:
            resp = self.client.messages.create(**kwargs)
        if resp.stop_reason == "refusal":
            log.warning("Claude çeviriyi reddetti; bu grup çevrilmeden kalacak")
            return [None] * len(chunk)
        text = next((b.text for b in resp.content if b.type == "text"), "")
        data = json.loads(text)
        out: list[Optional[dict]] = [None] * len(chunk)
        for row in data.get("items", []):
            i = row.get("i")
            if isinstance(i, int) and 0 <= i < len(chunk) and row.get("title"):
                out[i] = {"title": row["title"].strip(), "summary": row.get("summary", "").strip()}
        return out

    def translate_batch(self, items: list[dict], src_lang: str) -> list[Optional[dict]]:
        out: list[Optional[dict]] = []
        for k in range(0, len(items), self.batch_size):
            chunk = items[k:k + self.batch_size]
            try:
                out.extend(self._call(chunk, src_lang))
            except Exception as exc:  # noqa: BLE001
                log.warning("Claude çevirisi başarısız (%s); grup atlandı", exc)
                out.extend([None] * len(chunk))
        return out


# ---------------------------------------------------------------- Google (ücretsiz)
_PROTECTED_SORTED = sorted(PROTECTED, key=len, reverse=True)
_PROTECTED_RE = re.compile(r"(?<![\w])(" + "|".join(re.escape(p) for p in _PROTECTED_SORTED) + r")(?![\w])")
_TERMS_SORTED = sorted(TERMS.items(), key=lambda kv: len(kv[0]), reverse=True)


def mask_proper_nouns(text: str) -> tuple[str, list[str]]:
    """Korunan isimleri çeviri motorunun dokunmayacağı yer tutucularla değiştirir."""
    found: list[str] = []

    def sub(m: re.Match) -> str:
        found.append(m.group(1))
        return f"[{len(found) - 1}]"

    return _PROTECTED_RE.sub(sub, text), found


def unmask(text: str, found: list[str]) -> str:
    def sub(m: re.Match) -> str:
        i = int(m.group(1))
        return found[i] if i < len(found) else m.group(0)

    return re.sub(r"\[\s*(\d+)\s*\]", sub, text)


def add_term_parentheses(original: str, translated: str) -> str:
    """Kaynak metinde geçen sözlük terimlerinin Türkçesinden sonra, ilk geçişte (orijinal) ekler."""
    low_orig = original.lower()
    low_tr = translated.lower()
    applied: list[str] = []
    for en, tr in _TERMS_SORTED:
        if en.lower() == tr.lower() or en.lower() not in low_orig:
            continue
        if any(en.lower() in a for a in applied):  # "language model" ⊂ "large language model"
            continue
        applied.append(en.lower())
        if f"({en.lower()})" in low_tr:
            continue
        idx = low_tr.find(tr.lower())
        if idx < 0:
            continue
        end = idx + len(tr)
        # Türkçe ekleri kelimenin sonuna kadar atla (modeli, çipleri...)
        while end < len(translated) and (translated[end].isalpha() or translated[end] == "'"):
            end += 1
        translated = f"{translated[:end]} ({en}){translated[end:]}"
        low_tr = translated.lower()
    return translated


class GoogleFreeTranslator:
    """Anahtarsız Google Translate uç noktaları. İlki (dict-chrome-ex) GitHub Actions IP'lerinden
    de çalışıyor; gtx uç noktası bulut IP'lerine sık sık 429 veriyor, yedek olarak duruyor."""

    name = "google_free"
    ENDPOINTS = [
        ("https://clients5.google.com/translate_a/t", {"client": "dict-chrome-ex"}),
        ("https://translate.googleapis.com/translate_a/single", {"client": "gtx", "dt": "t"}),
    ]

    def __init__(self, timeout: float = 15.0):
        self.client = httpx.Client(timeout=timeout, headers={"User-Agent": "Mozilla/5.0"})
        self.failures = 0
        # Bir çalıştırmada çeviriye ayrılan en uzun süre; kalanlar bir sonraki çalıştırmada (önbellek sayesinde) çevrilir
        self.deadline = time.time() + float(os.environ.get("NEWSHIT_TRANSLATE_BUDGET_S", "420"))

    @staticmethod
    def _parse(url: str, data) -> str:
        if "translate_a/t" in url:
            first = data[0]
            # sl=auto olduğunda [metin, dil] döner
            return first[0] if isinstance(first, list) else first
        return "".join(seg[0] for seg in data[0] if seg and seg[0])

    def _one(self, text: str, src_lang: str) -> Optional[str]:
        if not text:
            return ""
        masked, found = mask_proper_nouns(text)
        for url, extra in self.ENDPOINTS:
            for attempt in range(2):
                r = self.client.get(url, params={**extra, "sl": src_lang, "tl": "tr", "q": masked})
                if r.status_code == 429:
                    time.sleep(1.5 * (attempt + 1))
                    continue
                if r.status_code != 200:
                    break
                out = self._parse(url, r.json())
                return add_term_parentheses(text, unmask(out, found))
        return None

    def translate_batch(self, items: list[dict], src_lang: str) -> list[Optional[dict]]:
        out: list[Optional[dict]] = []
        for it in items:
            if self.failures >= 5 or time.time() > self.deadline:  # engellendiysek / süre bittiyse dur
                out.append(None)
                continue
            try:
                t = self._one(it["title"], src_lang)
                s = self._one(it.get("summary", ""), src_lang)
                if t is None or s is None:
                    self.failures += 1
                    out.append(None)
                else:
                    out.append({"title": t, "summary": s})
                time.sleep(0.15)
            except Exception as exc:  # noqa: BLE001
                self.failures += 1
                log.warning("Google çevirisi başarısız: %s", exc)
                out.append(None)
        return out


# ---------------------------------------------------------------- Önbellek + yönetici
class TranslationCache:
    def __init__(self, path: Path):
        self.path = path
        self.data: dict[str, dict] = {}
        if path.exists():
            try:
                self.data = json.loads(path.read_text("utf-8"))
            except json.JSONDecodeError:
                self.data = {}

    def get(self, key: str) -> Optional[dict]:
        return self.data.get(key)

    def put(self, key: str, value: dict) -> None:
        self.data[key] = value

    def prune(self, keep: set[str]) -> None:
        self.data = {k: v for k, v in self.data.items() if k in keep}

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(self.data, ensure_ascii=False, indent=0), "utf-8")


def build_translators(preferred: str | None = None) -> list[Translator]:
    preferred = preferred or os.environ.get("NEWSHIT_TRANSLATOR", "auto")
    chain: list[Translator] = []
    if preferred in ("auto", "claude") and os.environ.get("ANTHROPIC_API_KEY"):
        try:
            chain.append(ClaudeTranslator())
        except Exception as exc:  # noqa: BLE001
            log.warning("Claude motoru kurulamadı: %s", exc)
    if preferred in ("auto", "google_free"):
        chain.append(GoogleFreeTranslator())
    return chain


def translate_items(items: list[dict], cache: TranslationCache, translators: list[Translator]) -> None:
    """items: {"key", "lang", "title", "summary"} sözlükleri. Yerinde 'result' ve 'engine' alanlarını doldurur."""
    pending: dict[str, list[dict]] = {}
    for it in items:
        hit = cache.get(it["key"])
        if hit:
            it["result"], it["engine"] = {"title": hit["title"], "summary": hit["summary"]}, hit["engine"]
        else:
            pending.setdefault(it["lang"], []).append(it)
    for lang, group in pending.items():
        remaining = group
        for tr in translators:
            if not remaining:
                break
            results = tr.translate_batch([{"title": g["title"], "summary": g["summary"]} for g in remaining], lang)
            still = []
            for g, res in zip(remaining, results):
                if res:
                    g["result"], g["engine"] = res, tr.name
                    cache.put(g["key"], {**res, "engine": tr.name})
                else:
                    still.append(g)
            log.info("%s: %d/%d çevrildi (%s)", tr.name, len(remaining) - len(still), len(remaining), lang)
            remaining = still
