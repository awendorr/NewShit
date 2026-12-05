"""Süper Lig verisi (puan durumu + bu haftanın maçları), ESPN'in herkese açık uçlarından.

Uygulama ESPN'e doğrudan da bağlanır (canlı dakika için); feed.json'daki bu kopya,
telefondan ESPN'e ulaşılamazsa yedek olarak kullanılır.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

import httpx

log = logging.getLogger(__name__)

BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer/tur.1/"
STANDINGS = "https://site.api.espn.com/apis/v2/sports/soccer/tur.1/standings"
IST = timezone(timedelta(hours=3))


def _match(e: dict) -> dict | None:
    comp = (e.get("competitions") or [None])[0]
    if not comp:
        return None
    st = comp.get("status") or e.get("status") or {}
    stype = st.get("type") or {}
    state = stype.get("state") or "pre"
    teams = {c.get("homeAway"): c for c in comp.get("competitors") or []}
    home, away = teams.get("home"), teams.get("away")
    if not home or not away:
        return None

    def score(c: dict):
        if state == "pre":
            return None
        v = c.get("score")
        if isinstance(v, dict):
            v = v.get("displayValue")
        try:
            return int(str(v))
        except (TypeError, ValueError):
            return None

    return {
        "id": str(e.get("id")),
        "time": e.get("date"),
        "state": state,
        "clock": "İY" if stype.get("name") == "STATUS_HALFTIME" else (st.get("displayClock") or ""),
        "home": (home.get("team") or {}).get("displayName", ""),
        "away": (away.get("team") or {}).get("displayName", ""),
        "hs": score(home),
        "as": score(away),
    }


def fetch_football(client: httpx.Client, now: datetime | None = None) -> dict | None:
    """{"table": [...], "matches": [...], "fetched_at": iso} ya da hata olursa None."""
    now = now or datetime.now(timezone.utc)
    try:
        r = client.get(STANDINGS)
        r.raise_for_status()
        entries = (((r.json().get("children") or [{}])[0].get("standings") or {}).get("entries")) or []
        table = []
        for i, en in enumerate(entries):
            stats = {s.get("name"): s.get("value") for s in en.get("stats") or []}
            team = en.get("team") or {}
            table.append({
                "id": str(team.get("id", "")),
                "rank": int(stats.get("rank") or i + 1),
                "team": team.get("displayName", ""),
                "played": int(stats.get("gamesPlayed") or 0),
                "wins": int(stats.get("wins") or 0),
                "draws": int(stats.get("ties") or 0),
                "losses": int(stats.get("losses") or 0),
                "gf": int(stats.get("pointsFor") or 0),
                "ga": int(stats.get("pointsAgainst") or 0),
                "gd": int(stats.get("pointDifferential") or 0),
                "points": int(stats.get("points") or 0),
            })
        table.sort(key=lambda t: t["rank"])
    except Exception as exc:  # noqa: BLE001
        log.warning("Süper Lig puan durumu alınamadı: %s", exc)
        return None

    matches: dict[str, dict] = {}
    for d in range(-4, 8):
        day = (now + timedelta(days=d)).astimezone(IST).strftime("%Y%m%d")
        try:
            r = client.get(f"{BASE}scoreboard", params={"dates": day})
            r.raise_for_status()
            for e in r.json().get("events") or []:
                m = _match(e)
                if m:
                    matches[m["id"]] = m
        except Exception as exc:  # noqa: BLE001
            log.warning("Süper Lig fikstürü (%s) alınamadı: %s", day, exc)
    out = sorted(matches.values(), key=lambda m: m["time"] or "")
    log.info("Süper Lig: %d takım, %d maç", len(table), len(out))
    return {"table": table, "matches": out, "fetched_at": now.replace(microsecond=0).isoformat().replace("+00:00", "Z")}
