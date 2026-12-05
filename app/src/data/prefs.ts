// Cihazda saklanan kullanici tercihleri: kaydedilen haberler, son aramalar, sessize alinan
// kanallar ve bildirim ekraninin en son ne zaman acildigi. Hepsi localStorage'da.
import { useSyncExternalStore } from 'react'
import type { Article, CategoryId } from './types'

export interface Prefs {
  /** kaydedilen haberler (akistan dusse de okunabilsin diye tam kopya) */
  saved: Article[]
  recent: string[]
  muted: CategoryId[]
  /** Bildirimler ekraninin son acilisi (ms) */
  alertsSeen: number
}

const KEY = 'newshit.prefs.v1'

function read(): Prefs {
  const d: Prefs = { saved: [], recent: [], muted: [], alertsSeen: 0 }
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return { ...d, ...o }
  } catch {
    return d
  }
}

let state = read()
const ls = new Set<() => void>()

function set(p: Partial<Prefs>) {
  state = { ...state, ...p }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* depolama dolu */
  }
  ls.forEach((l) => l())
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (l) => {
      ls.add(l)
      return () => ls.delete(l)
    },
    () => state,
  )
}

export const isSaved = (id: string) => state.saved.some((a) => a.id === id)

export function toggleSaved(a: Article) {
  set({ saved: isSaved(a.id) ? state.saved.filter((x) => x.id !== a.id) : [a, ...state.saved].slice(0, 200) })
}

export function addRecent(q: string) {
  const t = q.trim()
  if (t.length < 2) return
  set({ recent: [t, ...state.recent.filter((x) => x.toLocaleLowerCase('tr') !== t.toLocaleLowerCase('tr'))].slice(0, 8) })
}

export const clearRecent = () => set({ recent: [] })

export function toggleMuted(c: CategoryId) {
  set({ muted: state.muted.includes(c) ? state.muted.filter((x) => x !== c) : [...state.muted, c] })
}

export const markAlertsSeen = () => set({ alertsSeen: Date.now() })

/** Turkce buyuk/kucuk harf ve aksan farkini yok sayan arama anahtari */
export const fold = (s: string) =>
  s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '')
