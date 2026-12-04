from __future__ import annotations

import re
import unicodedata

_PUNCT = re.compile(r"[^\w\s]", re.UNICODE)

STOPWORDS = set("""
ve ile bir bu da de için ama gibi çok daha en olan olarak sonra önce ne mi mı mu mü ki o şu
the a an of to in on for and or is are was were be by with at from as that this it its has have
""".split())


def tr_lower(s: str) -> str:
    """Türkçe'ye uygun küçük harf (İ→i, I→ı)."""
    return s.replace("İ", "i").replace("I", "ı").lower()


def fold(s: str) -> str:
    """Aksanları kaldırılmış küçük harf; eşleştirme için (ş→s, ı→i...)."""
    s = tr_lower(s).replace("ı", "i")
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


def tokens(s: str) -> set[str]:
    words = _PUNCT.sub(" ", fold(s)).split()
    return {w for w in words if len(w) > 2 and w not in STOPWORDS}


def jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)
