"""Piyasa özeti (isteğe bağlı): TCMB döviz kurları + gram altın. Anahtarsız kaynaklar."""
from __future__ import annotations

import logging
import xml.etree.ElementTree as ET

import httpx

log = logging.getLogger(__name__)


def _num(s: str | None) -> float | None:
    if not s:
        return None
    try:
        return float(s.replace("%", "").replace(".", "").replace(",", ".")) if "," in s else float(s)
    except ValueError:
        return None


def fetch_markets(client: httpx.Client) -> list[dict]:
    out: list[dict] = []
    try:
        r = client.get("https://www.tcmb.gov.tr/kurlar/today.xml")
        r.raise_for_status()
        root = ET.fromstring(r.content)
        for cur in root.findall("Currency"):
            code = cur.get("CurrencyCode")
            if code in ("USD", "EUR", "GBP"):
                val = _num(cur.findtext("ForexSelling"))
                if val:
                    out.append({"symbol": f"{code}/TRY", "value": val, "source": "TCMB", "as_of": root.get("Tarih")})
    except Exception as exc:  # noqa: BLE001
        log.warning("TCMB kurları alınamadı: %s", exc)
    try:
        r = client.get("https://finans.truncgil.com/today.json")
        r.raise_for_status()
        data = r.json()
        for key, sym in (("gram-altin", "Gram Altın"), ("ons", "Ons Altın")):
            row = data.get(key) or {}
            val = _num(str(row.get("Satış") or row.get("Selling") or ""))
            if val:
                out.append({"symbol": sym, "value": val, "change_pct": _num(str(row.get("Değişim", ""))),
                            "source": "Truncgil", "as_of": data.get("Update_Date")})
    except Exception as exc:  # noqa: BLE001
        log.warning("Altın fiyatları alınamadı: %s", exc)
    return out
