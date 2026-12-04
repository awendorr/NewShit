// Super Lig canli verisi: ESPN'in herkese acik (anahtarsiz, CORS acik) uclari.
// Puan durumu, bu haftanin maclari (canli dakikasiyla) ve ilk siralardaki takimlarin formu.
// Ana ekran widget'lari da ayni kaynagi kullanir (android/.../widget/WidgetData.java).
import { useEffect, useState } from 'react'

const BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/tur.1/'
const STANDINGS_URL = 'https://site.api.espn.com/apis/v2/sports/soccer/tur.1/standings'
const CACHE_KEY = 'newshit.superlig.v1'

export interface LigRow {
  id: string
  rank: number
  team: string
  short: string
  played: number
  points: number
  gd: number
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
  const r = await fetch(url)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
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
      form: '',
    }
  })
  table.sort((a, b) => a.rank - b.rank)

  // bu hafta: bugun +-3 gun (ESPN tarih araligi kabul etmiyor, gun gun)
  const now = Date.now()
  const days = [-3, -2, -1, 0, 1, 2, 3]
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

  // ilk 4 takimin formu (son 5 lig maci)
  await Promise.allSettled(
    table.slice(0, 4).map(async (row) => {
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
        setData(d)
        setError(false)
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(d))
        } catch {
          /* depolama dolu */
        }
        const live = d.matches.some((m) => m.state === 'in')
        timer = setTimeout(tick, live ? 60_000 : 10 * 60_000)
      } catch {
        if (!alive) return
        setError(true)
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
