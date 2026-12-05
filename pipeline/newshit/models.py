"""Ortak veri modeli. Şema: shared/schema/news.schema.json (arayüz ile ortak)."""
from __future__ import annotations

import hashlib
from dataclasses import asdict, dataclass, field
from typing import Optional

CATEGORIES = [
    "superlig", "yapay_zeka", "teknoloji", "turkiye", "siyaset",
    "sehitler", "ekonomi_tr", "ekonomi_global", "savas", "dunya",
]


@dataclass
class Source:
    name: str
    kind: str  # web | rss | telegram | api
    url: str


@dataclass
class Geo:
    lat: float
    lng: float
    place: str
    conflict_id: Optional[str] = None


@dataclass
class Article:
    id: str
    title: str
    summary: str
    url: str
    source: Source
    lang_original: str
    translated: bool
    category: str
    published_at: str
    fetched_at: str
    priority: int = 0
    breaking: bool = False
    tags: list[str] = field(default_factory=list)
    title_original: Optional[str] = None
    summary_original: Optional[str] = None
    body: Optional[str] = None
    image_url: Optional[str] = None
    geo: Optional[Geo] = None
    translation_engine: Optional[str] = None
    # Aynı haberi veren diğer kaynaklar (dedupe sonrası)
    also_reported_by: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        d = asdict(self)
        return {k: v for k, v in d.items() if v is not None}


@dataclass
class ConflictEvent:
    id: str
    conflict_id: str
    type: str  # saldiri | catisma | hava_saldirisi | cephe | diplomasi
    lat: float
    lng: float
    place: str
    title: str
    occurred_at: str
    severity: int = 1
    article_id: Optional[str] = None

    def to_dict(self) -> dict:
        return {k: v for k, v in asdict(self).items() if v is not None}


def make_id(*parts: str) -> str:
    return hashlib.sha1("|".join(parts).encode("utf-8")).hexdigest()[:16]
