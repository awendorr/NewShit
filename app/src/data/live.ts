// Canli veri katmani: haber hattinin yayinladigi feed.json dosyasini ceker, cihazda onbellekler
// ve duzenli yeniler. Widget'larin (Android) okudugu adreslerle ayni sirayi kullanir.
import { useSyncExternalStore } from 'react'
import { pushWidgetData } from '../native/notify'
import type { Article, CategoryId, Conflict, ConflictEvent, Feed, MarketQuote } from './types'

export const FEED_URLS = [
  'https://raw.githubusercontent.com/awendorr/newshit/data/feed.json',
  'https://raw.githubusercontent.com/awendorr/newshit/data-preview/feed.json',
]

const CACHE_KEY = 'newshit.feed.v1'
const REFRESH_MS = 10 * 60_000
const TIMEOUT_MS = 15_000

export type FeedStatus = 'loading' | 'ready' | 'error'

export interface LiveState {
  feed: Feed | null
  status: FeedStatus
  /** son basarili indirme (cihaz saati) */
  fetchedAt: number | null
  refreshing: boolean
  error?: string
}

/* ---------------- depo ---------------- */

function readCache(): { feed: Feed; fetchedAt: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const o = JSON.parse(raw)
    return isFeed(o.feed) ? o : null
  } catch {
    return null
  }
}

function writeCache(feed: Feed, fetchedAt: number) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ feed, fetchedAt }))
  } catch {
    /* kota dolu: onbelleksiz devam */
  }
}

function isFeed(o: unknown): o is Feed {
  return !!o && typeof o === 'object' && Array.isArray((o as Feed).articles)
}

const cached = readCache()
let state: LiveState = cached
  ? { feed: normalize(cached.feed), status: 'ready', fetchedAt: cached.fetchedAt, refreshing: false }
  : { feed: null, status: 'loading', fetchedAt: null, refreshing: false }
const listeners = new Set<() => void>()

function set(p: Partial<LiveState>) {
  state = { ...state, ...p }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  start()
  return () => listeners.delete(l)
}

/* ---------------- indirme ---------------- */

async function fetchJson(url: string): Promise<Feed> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    // ?t= : GitHub raw onbellegini (5 dk) atlatmak icin
    const r = await fetch(`${url}?t=${Math.floor(Date.now() / 60_000)}`, { cache: 'no-store', signal: ctl.signal })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const o = await r.json()
    if (!isFeed(o)) throw new Error('feed bozuk')
    return o
  } finally {
    clearTimeout(t)
  }
}

let inflight: Promise<void> | null = null

/** Akisi yeniden indirir. Ilk calisan adres kullanilir; ikisi de varsa daha yeni olani. */
export function refresh(): Promise<void> {
  if (inflight) return inflight
  set({ refreshing: true })
  inflight = (async () => {
    const results = await Promise.allSettled(FEED_URLS.map(fetchJson))
    const ok = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
    if (ok.length) {
      const newest = ok.sort((a, b) => +new Date(b.generated_at) - +new Date(a.generated_at))[0]
      const now = Date.now()
      writeCache(newest, now)
      pushWidgetData({ feed: newest })
      set({ feed: normalize(newest), status: 'ready', fetchedAt: now, refreshing: false, error: undefined })
    } else {
      const err = results.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined
      set({ status: state.feed ? 'ready' : 'error', refreshing: false, error: String(err?.reason?.message ?? err?.reason ?? 'bağlantı yok') })
    }
  })().finally(() => {
    inflight = null
  })
  return inflight
}

let started = false
function start() {
  if (started) return
  started = true
  const stale = !state.fetchedAt || Date.now() - state.fetchedAt > 60_000
  if (stale) void refresh()
  else if (state.feed) pushWidgetData({ feed: cached?.feed })
  setInterval(() => document.visibilityState === 'visible' && void refresh(), REFRESH_MS)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && (!state.fetchedAt || Date.now() - state.fetchedAt > 2 * 60_000)) void refresh()
  })
  window.addEventListener('online', () => void refresh())
}

export function useLive(): LiveState {
  return useSyncExternalStore(subscribe, () => state)
}

/* ---------------- temizleme ---------------- */

function normalize(f: Feed): Feed {
  const seen = new Set<string>()
  const articles = f.articles
    .filter((a) => a && a.id && a.title && !seen.has(a.id) && seen.add(a.id))
    .map((a) => ({
      ...a,
      title: a.title.trim(),
      summary: (a.summary ?? '').trim(),
      tags: a.tags ?? [],
      image_url: a.image_url && /^https?:\/\//.test(a.image_url) ? a.image_url : undefined,
      source: a.source ?? { name: 'Kaynak', kind: 'web' },
    }))
  const conflict_events = (f.conflict_events ?? []).filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lng))
  return { ...f, articles, conflict_events, markets: f.markets ?? [] }
}

/* ---------------- yardimcilar ---------------- */

export const byPriority = (f: Feed) => [...f.articles].sort((a, b) => b.priority - a.priority || +new Date(b.published_at) - +new Date(a.published_at))
export const newestFirst = (xs: Article[]) => [...xs].sort((a, b) => +new Date(b.published_at) - +new Date(a.published_at))
export const inCategory = (f: Feed, c: CategoryId) => newestFirst(f.articles.filter((a) => a.category === c))
export const findArticle = (f: Feed, id?: string) => f.articles.find((a) => a.id === id)

/** Bilinen cephelerin harita ayarlari. Bilinmeyen bir conflict_id gelirse olaylarin konumundan hesaplanir. */
const CONFLICT_META: Record<string, Omit<Conflict, 'id' | 'status'>> = {
  'ukrayna-rusya': { name: 'Ukrayna – Rusya', center: [34, 48.6], span: 17 },
  'israil-gazze': { name: 'İsrail – Gazze', center: [34.6, 31.8], span: 6 },
  'israil-lubnan': { name: 'İsrail – Lübnan', center: [35.6, 33.2], span: 5 },
  iran: { name: 'İran', center: [53, 32.5], span: 22 },
  yemen: { name: 'Yemen / Kızıldeniz', center: [42, 15.5], span: 14 },
  suriye: { name: 'Suriye', center: [38.5, 35], span: 9 },
  sudan: { name: 'Sudan', center: [29, 14.5], span: 18 },
  'turkiye-teror': { name: 'Terörle mücadele', center: [42.5, 37], span: 10 },
}

/** Akistaki olaylardan, olay sayisina gore sirali cephe listesi. */
export function conflictsOf(events: ConflictEvent[]): (Conflict & { count: number })[] {
  const by = new Map<string, ConflictEvent[]>()
  for (const e of events) by.set(e.conflict_id, [...(by.get(e.conflict_id) ?? []), e])
  return [...by.entries()]
    .map(([id, es]) => {
      const m = CONFLICT_META[id]
      if (m) return { id, ...m, status: 'aktif' as const, count: es.length }
      const lngs = es.map((e) => e.lng)
      const lats = es.map((e) => e.lat)
      const span = Math.max(8, (Math.max(...lngs) - Math.min(...lngs)) * 1.6)
      const center: [number, number] = [(Math.max(...lngs) + Math.min(...lngs)) / 2, (Math.max(...lats) + Math.min(...lats)) / 2]
      return { id, name: id === 'diger' ? 'Diğer' : id, center, span, status: 'aktif' as const, count: es.length }
    })
    .sort((a, b) => b.count - a.count)
}

/** Tum olaylari kapsayan harita odagi (Pano'daki kucuk harita icin). */
export function overviewOf(events: ConflictEvent[]): { center: [number, number]; span: number } {
  if (!events.length) return { center: [36, 39], span: 40 }
  const lngs = events.map((e) => e.lng)
  const lats = events.map((e) => e.lat)
  const w = Math.max(...lngs) - Math.min(...lngs)
  const h = Math.max(...lats) - Math.min(...lats)
  return {
    center: [(Math.max(...lngs) + Math.min(...lngs)) / 2, (Math.max(...lats) + Math.min(...lats)) / 2],
    span: Math.min(70, Math.max(14, w * 1.5, h * 1.8)),
  }
}

const nf = (d: number) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })
export function formatQuote(q: MarketQuote): string {
  return nf(q.value >= 1000 ? 0 : q.value >= 100 ? 2 : 4).format(q.value)
}

/** "SON DAKİKA:" gibi onekleri baslikta tekrar etmemek icin temizler. */
export function cleanTitle(t: string): string {
  return t.replace(/^[\s\p{Extended_Pictographic}\u{FE0F}🔴#]*(son\s*dak[iıİI]ka(\s*haber[iıİI]?)?|#?breaking(\s*news)?|güncelleme|\[güncelleme\])\s*[:|!\-–—\]]*\s*/iu, '').replace(/^\p{Extended_Pictographic}+\s*/u, '') || t
}

/** Su anki akis (React disindan okumak icin; ornegin Super Lig yedegi). */
export const currentFeed = (): Feed | null => state.feed
