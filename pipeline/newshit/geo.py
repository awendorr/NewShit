"""Savaş haritası için basit yer sözlüğü (gazetteer) ve olay çıkarımı.

Ücretsiz ve anahtarsız olması için harici coğrafi kodlama servisi kullanılmaz;
çatışma bölgelerindeki önemli yerler elle listelenmiştir. Yeni yer eklemek için
PLACES listesine (aksansız-küçük harf eşleşme adları, Türkçe ad, enlem, boylam, çatışma) ekleyin.
"""
from __future__ import annotations

import re
from typing import Optional

from .models import ConflictEvent, Geo, make_id
from .textutil import fold

# (eşleşme adları, gösterilecek ad, lat, lng, conflict_id)
PLACES: list[tuple[tuple[str, ...], str, float, float, str]] = [
    # Ukrayna - Rusya
    (("kyiv", "kiev", "kiyiv"), "Kiev", 50.4501, 30.5234, "ukrayna-rusya"),
    (("kharkiv", "harkov", "harkiv"), "Harkov", 49.9935, 36.2304, "ukrayna-rusya"),
    (("odesa", "odessa"), "Odessa", 46.4825, 30.7233, "ukrayna-rusya"),
    (("zaporizhzhia", "zaporijya", "zaporozhye", "zaporijia"), "Zaporijya", 47.8388, 35.1396, "ukrayna-rusya"),
    (("dnipro", "dinipro"), "Dnipro", 48.4647, 35.0462, "ukrayna-rusya"),
    (("donetsk", "donetsk"), "Donetsk", 48.0159, 37.8028, "ukrayna-rusya"),
    (("pokrovsk",), "Pokrovsk", 48.2822, 37.1757, "ukrayna-rusya"),
    (("kramatorsk",), "Kramatorsk", 48.7389, 37.5848, "ukrayna-rusya"),
    (("kherson", "herson"), "Herson", 46.6354, 32.6169, "ukrayna-rusya"),
    (("sumy",), "Sumi", 50.9077, 34.7981, "ukrayna-rusya"),
    (("lviv",), "Lviv", 49.8397, 24.0297, "ukrayna-rusya"),
    (("crimea", "kirim"), "Kırım", 44.9521, 34.1024, "ukrayna-rusya"),
    (("kursk",), "Kursk", 51.7304, 36.1926, "ukrayna-rusya"),
    (("belgorod",), "Belgorod", 50.5997, 36.5983, "ukrayna-rusya"),
    (("moscow", "moskova"), "Moskova", 55.7558, 37.6173, "ukrayna-rusya"),
    (("ukraine", "ukrayna"), "Ukrayna", 49.0, 31.4, "ukrayna-rusya"),
    # İsrail - Gazze / Lübnan / bölge
    (("gaza city", "gazze kenti", "gazze sehri"), "Gazze Şehri", 31.5017, 34.4668, "israil-gazze"),
    (("rafah", "refah"), "Refah", 31.2968, 34.2435, "israil-gazze"),
    (("khan younis", "han yunus"), "Han Yunus", 31.3402, 34.3063, "israil-gazze"),
    (("deir al-balah", "deir el-belah", "deyr el-belah"), "Deyr el-Belah", 31.4183, 34.3511, "israil-gazze"),
    (("jabalia", "cebaliye"), "Cebaliye", 31.5272, 34.4831, "israil-gazze"),
    (("gaza", "gazze"), "Gazze", 31.4167, 34.3333, "israil-gazze"),
    (("west bank", "bati seria"), "Batı Şeria", 31.9466, 35.3027, "israil-gazze"),
    (("jenin", "cenin"), "Cenin", 32.4646, 35.2939, "israil-gazze"),
    (("tel aviv",), "Tel Aviv", 32.0853, 34.7818, "israil-gazze"),
    (("jerusalem", "kudus"), "Kudüs", 31.7683, 35.2137, "israil-gazze"),
    (("beirut", "beyrut"), "Beyrut", 33.8938, 35.5018, "israil-lubnan"),
    (("southern lebanon", "guney lubnan"), "Güney Lübnan", 33.27, 35.4, "israil-lubnan"),
    (("tehran", "tahran"), "Tahran", 35.6892, 51.3890, "iran"),
    (("sanaa", "sana'da", "sana'ya"), "Sana", 15.3694, 44.1910, "yemen"),
    (("hodeidah", "hudeyde"), "Hudeyde", 14.7978, 42.9545, "yemen"),
    (("red sea", "kizildeniz"), "Kızıldeniz", 20.0, 38.5, "yemen"),
    # Suriye / Irak / Türkiye'nin terörle mücadelesi
    (("damascus", "sam'da", "sam'a", "sam'daki"), "Şam", 33.5138, 36.2765, "suriye"),
    (("aleppo", "halep"), "Halep", 36.2021, 37.1343, "suriye"),
    (("idlib",), "İdlib", 35.9306, 36.6339, "suriye"),
    (("deir ez-zor", "deyrizor"), "Deyrizor", 35.3359, 40.1408, "suriye"),
    (("raqqa", "rakka"), "Rakka", 35.9594, 39.0079, "suriye"),
    (("manbij", "munbic"), "Münbiç", 36.5281, 37.9549, "suriye"),
    (("kobani", "ayn el-arab"), "Ayn el-Arab", 36.8910, 38.3536, "suriye"),
    (("northern iraq", "kuzey irak"), "Kuzey Irak", 37.0, 43.8, "turkiye-teror"),
    (("hakurk",), "Hakurk", 37.0, 44.4, "turkiye-teror"),
    (("metina",), "Metina", 37.15, 43.5, "turkiye-teror"),
    (("gara",), "Gara", 37.05, 43.4, "turkiye-teror"),
    (("kandil",), "Kandil", 36.37, 45.02, "turkiye-teror"),
    # Sudan
    (("khartoum", "hartum"), "Hartum", 15.5007, 32.5599, "sudan"),
    (("el fasher", "el-fasher", "el faşir", "el fasir"), "El Faşir", 13.6280, 25.3494, "sudan"),
    (("darfur", "darfur"), "Darfur", 13.5, 24.0, "sudan"),
]

_PLACE_RES = [
    # Sonda da kelime sınırı: "gara" -> "garanti" ile eşleşmez; "gazze'de" eşleşir
    (re.compile(r"\b(?:" + "|".join(re.escape(fold(n)) for n in names) + r")\b"), label, lat, lng, cid)
    for names, label, lat, lng, cid in PLACES
]

TYPE_RULES = [
    ("diplomasi", r"ateskes|ceasefire|peace talks|baris gorus|muzakere|negotiat|anlasma|agreement|summit|zirve"),
    ("hava_saldirisi", r"airstrike|air strike|hava saldiri|missile|fuze|drone|\biha\b|\bsiha\b|bomb|rocket|roket|shahed"),
    ("cephe", r"frontline|front line|cephe|advance|ilerle|captur|ele gecir|kontrol|offensive|taarruz"),
    ("catisma", r"clash|catisma|fighting|gunfire|carpisma|firefight"),
    ("saldiri", r"attack|saldiri|strike|vurul|killed|hayatini kaybet|sehit|patlama|explosion|shelling|bombardiman"),
]
_TYPE_RES = [(t, re.compile(r"\b(?:" + p + ")")) for t, p in TYPE_RULES]
_SEVERE = re.compile(r"\b(?:dozens|scores|hundreds|massacre|katliam|onlarca|yuzlerce|mass casualt)")
_MEDIUM = re.compile(r"\b(?:killed|oldu|hayatini kaybet|dead|olu\b|wounded|yarali|sehit)")


def locate(text: str) -> Optional[Geo]:
    """Metinde geçen en spesifik yeri bulur (liste sırası: şehirler önce, ülkeler sonra)."""
    t = fold(text)
    for rx, label, lat, lng, cid in _PLACE_RES:
        if rx.search(t):
            return Geo(lat=lat, lng=lng, place=label, conflict_id=cid)
    return None


def event_type(text: str) -> Optional[str]:
    """Olay türü; askeri/diplomatik bir olay sinyali yoksa None (ör. "ünlü oyuncu Gazze'ye gidiyor")."""
    t = fold(text)
    for typ, rx in _TYPE_RES:
        if rx.search(t):
            return typ
    return None


def severity(text: str) -> int:
    t = fold(text)
    if _SEVERE.search(t):
        return 3
    if _MEDIUM.search(t):
        return 2
    return 1


def to_event(article_id: str, title: str, summary: str, original: str, occurred_at: str) -> Optional[ConflictEvent]:
    full = f"{title} {summary} {original}"
    geo = locate(full)
    typ = event_type(f"{title} {original}")  # tür başlığa göre; özetler fazla genel
    if geo is None or typ is None or not title.strip():
        return None
    return ConflictEvent(
        id=make_id("evt", article_id),
        conflict_id=geo.conflict_id or "diger",
        type=typ,
        lat=geo.lat,
        lng=geo.lng,
        place=geo.place,
        title=title,
        occurred_at=occurred_at,
        severity=severity(full),
        article_id=article_id,
    )
