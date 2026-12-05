// Super Lig canli verisi: ESPN'in herkese acik (anahtarsiz, CORS acik) uclari.
// Puan durumu, bu haftanin maclari (canli dakikasiyla) ve ilk siralardaki takimlarin formu.
// Ana ekran widget'lari da ayni kaynagi kullanir (android/.../widget/WidgetData.java).
import { useEffect, useState } from 'react'
import { currentFeed } from './live'
import type { FeedFootball } from './types'
import { pushWidgetData } from '../native/notify'

const BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/tur.1/'
const STANDINGS_URL = 'https://site.api.espn.com/apis/v2/sports/soccer/tur.1/standings'
const CACHE_KEY = 'newshit.superlig.v2'

export interface LigRow {
  id: string
  rank: number
  team: string
  short: string
  played: number
  points: number
  gd: number
  wins: number
  draws: number
  losses: number
  gf: number
  ga: number
  /** son 5 lig maci, eskiden yeniye: G / B / M */
  form: string
}

export interface LigMatch {
  id: string
  time: number
  state: 'pre' | 'in' | 'post'
  /** canli macta dakika ("67'"), devre arasinda "İY" */
  clock: string
  home: string
  away: string
  hs: number | null
  as: number | null
}

export interface SuperLig {
  table: LigRow[]
  matches: LigMatch[]
  fetchedAt: number
  /** ESPN'e ulasilamadi, haber hattinin kopyasi gosteriliyor */
  fallback?: boolean
}

// Takim adlari (ESPN Ingilizce yaziyor) -> Turkce ad ve kisaltma
const TEAMS: [string, string, string][] = [
  ['galatasaray', 'Galatasaray', 'GS'],
  ['fenerbahce', 'Fenerbahçe', 'FB'],
  ['besiktas', 'Beşiktaş', 'BJK'],
  ['trabzonspor', 'Trabzonspor', 'TS'],
  ['basaksehir', 'Başakşehir', 'BŞK'],
  ['amed', 'Amedspor', 'AMD'],
  ['samsunspor', 'Samsunspor', 'SAM'],
  ['goztepe', 'Göztepe', 'GÖZ'],
  ['kasimpasa', 'Kasımpaşa', 'KAS'],
  ['eyupspor', 'Eyüpspor', 'EYP'],
  ['kocaelispor', 'Kocaelispor', 'KOC'],
  ['alanyaspor', 'Alanyaspor', 'ALN'],
  ['konyaspor', 'Konyaspor', 'KON'],
  ['rizespor', 'Rizespor', 'RİZ'],
  ['gaziantep', 'Gaziantep FK', 'GFK'],
  ['genclerbirligi', 'Gençlerbirliği', 'GB'],
  ['erzurum', 'Erzurumspor', 'ERZ'],
  ['corum', 'Çorum FK', 'ÇOR'],
]

const norm = (s: string) =>
  s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z ]/g, ' ')

export function teamName(raw: string): { team: string; short: string } {
  const n = norm(raw)
  const t = TEAMS.find(([k]) => n.includes(k))
  if (t) return { team: t[1], short: t[2] }
  return { team: raw, short: raw.replace(/[^\p{L}]/gu, '').slice(0, 3).toLocaleUpperCase('tr') }
}

// --------------------------------------------------------------- ESPN donusturme

/* eslint-disable @typescript-eslint/no-explicit-any */
function toMatch(e: any): LigMatch | null {
  const c = e?.competitions?.[0]
  if (!c) return null
  const st = c.status ?? e.status
  const state = (st?.type?.state ?? 'pre') as LigMatch['state']
  const home = c.competitors?.find((x: any) => x.homeAway === 'home')
  const away = c.competitors?.find((x: any) => x.homeAway === 'away')
  if (!home || !away) return null
  const score = (x: any) => {
    if (state === 'pre') return null
    const v = typeof x.score === 'object' && x.score !== null ? x.score.displayValue : x.score
    const n = parseInt(String(v ?? ''), 10)
    return Number.isFinite(n) ? n : null
  }
  return {
    id: String(e.id),
    time: Date.parse(e.date),
    state,
    clock: st?.type?.name === 'STATUS_HALFTIME' ? 'İY' : (st?.displayClock ?? ''),
    home: home.team?.displayName ?? '',
    away: away.team?.displayName ?? '',
    hs: score(home),
    as: score(away),
  }
}

async function getJson(url: string): Promise<any> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 12_000)
  try {
    const r = await fetch(url, { signal: ctl.signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json()
  } finally {
    clearTimeout(t)
  }
}

const ymd = (t: number) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }).replace(/-/g, '')

export async function loadSuperLig(): Promise<SuperLig> {
  const st = await getJson(STANDINGS_URL)
  const entries: any[] = st?.children?.[0]?.standings?.entries ?? []
  const table: LigRow[] = entries.map((en, i) => {
    const stat = (k: string) => en.stats?.find((x: any) => x.name === k)?.value ?? 0
    const { team, short } = teamName(en.team?.displayName ?? '')
    return {
      id: String(en.team?.id ?? ''),
      rank: stat('rank') || i + 1,
      team,
      short,
      played: stat('gamesPlayed'),
      points: stat('points'),
      gd: stat('pointDifferential'),
      wins: stat('wins'),
      draws: stat('ties'),
      losses: stat('losses'),
      gf: stat('pointsFor'),
      ga: stat('pointsAgainst'),
      form: '',
    }
  })
  table.sort((a, b) => a.rank - b.rank)

  if (!table.length) throw new Error('puan durumu bos')
  // gecen haftadan onumuzdeki haftaya (ESPN tarih araligi kabul etmiyor, gun gun)
  const now = Date.now()
  const days = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7]
  const boards = await Promise.allSettled(
    days.map((d) => getJson(d === 0 ? `${BASE}scoreboard` : `${BASE}scoreboard?dates=${ymd(now + d * 86_400_000)}`)),
  )
  const seen = new Set<string>()
  const matches: LigMatch[] = []
  for (const b of boards) {
    if (b.status !== 'fulfilled') continue
    for (const e of b.value?.events ?? []) {
      const m = toMatch(e)
      if (m && !seen.has(m.id)) {
        seen.add(m.id)
        matches.push(m)
      }
    }
  }
  matches.sort((a, b) => a.time - b.time)

  // ilk 6 takimin formu (son 5 lig maci)
  await Promise.allSettled(
    table.slice(0, 6).map(async (row) => {
      const sc = await getJson(`${BASE}teams/${row.id}/schedule`)
      const done = ((sc?.events ?? []) as any[])
        .map(toMatch)
        .filter((m): m is LigMatch => !!m && m.state === 'post' && m.hs !== null && m.as !== null)
        .sort((a, b) => a.time - b.time)
        .slice(-5)
      row.form = done
        .map((m) => {
          const home = teamName(m.home).short === row.short
          const mine = home ? m.hs! : m.as!
          const theirs = home ? m.as! : m.hs!
          return mine > theirs ? 'G' : mine === theirs ? 'B' : 'M'
        })
        .join('')
    }),
  )
  return { table, matches, fetchedAt: now }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Haber hattinin feed.json'a koydugu kopya: ESPN'e telefondan ulasilamazsa kullanilir. */
export function fromFeed(fb: FeedFootball | undefined): SuperLig | null {
  if (!fb?.table?.length) return null
  const table: LigRow[] = fb.table.map((r) => {
    const { team, short } = teamName(r.team)
    return {
      id: r.id, rank: r.rank, team, short, played: r.played, points: r.points, gd: r.gd,
      wins: r.wins ?? 0, draws: r.draws ?? 0, losses: r.losses ?? 0, gf: r.gf ?? 0, ga: r.ga ?? 0, form: '',
    }
  })
  const matches: LigMatch[] = fb.matches.map((m) => ({ ...m, time: Date.parse(m.time) }))
  // form icin yeterli gecmis mac yok: yedek veride gosterilmez
  return { table, matches, fetchedAt: Date.parse(fb.fetched_at) || Date.now(), fallback: true }
}

/** Android widget'larinin bicimi (WidgetData.parseFootball) */
function toWidget(d: SuperLig) {
  return {
    _fetched: d.fetchedAt,
    table: d.table.map((r) => ({ id: r.id, name: r.team, rank: r.rank, points: r.points, played: r.played })),
    events: d.matches.map((m) => ({ id: m.id, home: m.home, away: m.away, state: m.state, clock: m.clock, time: m.time, hs: m.hs, as: m.as })),
  }
}

function readCache(): SuperLig | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? (JSON.parse(raw) as SuperLig) : null
  } catch {
    return null
  }
}

let inflight: Promise<SuperLig> | null = null

/** Super Lig verisi. Once onbellek, sonra ag; canli mac varken 1 dk, yoksa 10 dk'da bir yenilenir. */
export function useSuperLig(): { data: SuperLig | null; error: boolean } {
  const [data, setData] = useState<SuperLig | null>(readCache)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      try {
        inflight ??= loadSuperLig().finally(() => {
          inflight = null
        })
        const d = await inflight
        if (!alive) return
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(d))
        } catch {
          /* depolama dolu */
        }
        setData(d)
        setError(false)
        pushWidgetData({ football: toWidget(d) })
        const live = d.matches.some((m) => m.state === 'in')
        timer = setTimeout(tick, live ? 60_000 : 10 * 60_000)
      } catch {
        if (!alive) return
        // ESPN'e ulasilamadi: onbellek yoksa ya da eskiyse haber hattinin kopyasini goster
        const fb = fromFeed(currentFeed()?.football)
        setData((cur) => (fb && (!cur || cur.fetchedAt < fb.fetchedAt) ? fb : cur))
        if (fb) pushWidgetData({ football: toWidget(fb) })
        setError(!fb)
        timer = setTimeout(tick, 60_000)
      }
    }
    const cached = readCache()
    const fresh = cached && Date.now() - cached.fetchedAt < 60_000
    timer = setTimeout(tick, fresh ? 60_000 : 0)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])
  return { data, error }
}

/** Gosterilecek maclar: canlilar, sonra bugun/yarin oynanacaklar, sonra son bitenler */
export function featuredMatches(d: SuperLig, n: number): LigMatch[] {
  const live = d.matches.filter((m) => m.state === 'in')
  const next = d.matches.filter((m) => m.state === 'pre' && m.time > Date.now() - 3_600_000)
  const past = d.matches.filter((m) => m.state === 'post').reverse()
  const out = [...live]
  const soonCut = Date.now() + 30 * 3_600_000
  for (const m of next) if (out.length < n && m.time < soonCut) out.push(m)
  for (const m of past) if (out.length < n) out.push(m)
  for (const m of next) if (out.length < n && !out.includes(m)) out.push(m)
  return out.slice(0, n)
}
