import type { CSSProperties } from 'react'
import type { MapTheme } from '../components/WarMap'

export interface Theme {
  id: string
  name: string
  note: string
  dark: boolean
  bg: string
  surface: string
  surface2: string
  ink: string
  mute: string
  line: string
  acc: string
  /** vurgu rengi uzerindeki yazi */
  accInk: string
  dock: string
  dockInk: string
  map: MapTheme
}

export const THEMES: Theme[] = [
  {
    id: 'gece',
    name: 'Gece',
    note: 'Koyu çinko, kahverengi vurgu',
    dark: true,
    bg: '#09090B',
    surface: '#151518',
    surface2: '#1E1E22',
    ink: '#FAFAFA',
    mute: '#A1A1AA',
    line: 'rgba(255,255,255,0.08)',
    acc: '#A0682D',
    accInk: '#FFFFFF',
    dock: 'rgba(39,39,42,0.82)',
    dockInk: '#FAFAFA',
    map: { water: '#0A0B0D', land: '#24272D', border: '#3F434B', front: '#A0682D', marker: ['#71717A', '#FBBF24', '#F87171'], label: '#E4E4E7' },
  },
  {
    id: 'kirec',
    name: 'Kireç',
    note: 'Açık, sıcak gri zemin, kiremit vurgu',
    dark: false,
    bg: '#F4F4F2',
    surface: '#FFFFFF',
    surface2: '#EEEEEB',
    ink: '#18181B',
    mute: '#71717A',
    line: 'rgba(24,24,27,0.08)',
    acc: '#E4572E',
    accInk: '#FFFFFF',
    dock: '#18181B',
    dockInk: '#FFFFFF',
    map: { water: '#EEF0F1', land: '#FFFFFF', border: '#D4D4D8', front: '#E4572E', marker: ['#A1A1AA', '#F59E0B', '#E4572E'], label: '#18181B' },
  },
  {
    id: 'kagit',
    name: 'Kâğıt',
    note: 'Bej kâğıt, kobalt mavi vurgu',
    dark: false,
    bg: '#EEECE7',
    surface: '#FFFFFF',
    surface2: '#E6E3DC',
    ink: '#1A1A1C',
    mute: '#7B7A76',
    line: 'rgba(26,26,28,0.08)',
    acc: '#1F6FEB',
    accInk: '#FFFFFF',
    dock: '#FFFFFF',
    dockInk: '#1A1A1C',
    map: { water: '#DCE3EA', land: '#F7F6F3', border: '#B6B9BE', front: '#C2410C', marker: ['#94A3B8', '#F59E0B', '#DC2626'], label: '#1A1A1C' },
  },
  {
    id: 'zeytin',
    name: 'Zeytin',
    note: 'Koyu zeytin yeşili, turuncu vurgu',
    dark: true,
    bg: '#11140F',
    surface: '#191E16',
    surface2: '#222820',
    ink: '#E3E6DA',
    mute: '#8A917F',
    line: 'rgba(217,220,207,0.09)',
    acc: '#E2552D',
    accInk: '#FFFFFF',
    dock: 'rgba(30,36,27,0.88)',
    dockInk: '#E3E6DA',
    map: { water: '#0C0F0B', land: '#1F261C', border: '#3B4535', front: '#E2552D', marker: ['#8E9A7E', '#D9A23A', '#E2552D'], label: '#D9DCCF' },
  },
  {
    id: 'bordo',
    name: 'Bordo',
    note: 'Kırık beyaz, bayrak kırmızısı vurgu',
    dark: false,
    bg: '#F7F3F0',
    surface: '#FFFFFF',
    surface2: '#F0E8E4',
    ink: '#1F1416',
    mute: '#7D6E70',
    line: 'rgba(31,20,22,0.08)',
    acc: '#C8102E',
    accInk: '#FFFFFF',
    dock: '#3A0D16',
    dockInk: '#FFF5F5',
    map: { water: '#EFE7E3', land: '#FFFFFF', border: '#CDBFBB', front: '#C8102E', marker: ['#A8A29E', '#D97706', '#C8102E'], label: '#1F1416' },
  },
]

export function themeVars(t: Theme): CSSProperties {
  return {
    ['--bg' as string]: t.bg,
    ['--surface' as string]: t.surface,
    ['--surface2' as string]: t.surface2,
    ['--ink' as string]: t.ink,
    ['--mute' as string]: t.mute,
    ['--line' as string]: t.line,
    ['--acc' as string]: t.acc,
    ['--acc-ink' as string]: t.accInk,
    ['--dock' as string]: t.dock,
    ['--dock-ink' as string]: t.dockInk,
    background: t.bg,
    color: t.ink,
    colorScheme: t.dark ? 'dark' : 'light',
  }
}

/** Hazir vurgu renkleri (renk tekerlegi sirasiyla). Degisirse: python3 scripts/gen-app-icons.py (uygulama simgeleri) */
export const ACCENT_PRESETS = [
  '#E30A17', '#FB7185', '#F472B6', '#E879F9', '#C084FC', '#A78BFA', '#818CF8', '#3B82F6', '#38BDF8', '#22D3EE',
  '#2DD4BF', '#34D399', '#4ADE80', '#D4E157', '#FACC15', '#F5B83D', '#FB923C', '#E4572E', '#94A3B8', '#E4E4E7',
]

/** Vurgu renginin uzerindeki yazi icin acik/koyu secimi (WCAG goreli parlaklik) */
export function inkOn(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const L = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
  return L > 0.36 ? '#0B0B0D' : '#FFFFFF'
}

export function withAccent(t: Theme, hex: string | null): Theme {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return t
  return { ...t, acc: hex, accInk: inkOn(hex), map: { ...t.map, front: hex } }
}

export const DEFAULT_THEME_ID = 'gece'

/** Kayitli tema + vurgu (acilis ekrani icin). URL ?theme=&accent= > localStorage > Gece */
export function savedTheme(): Theme {
  const q = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  let id: string | null = q.get('theme')
  let acc: string | null = q.get('accent') ? `#${q.get('accent')!.replace('#', '')}` : null
  try {
    id = id ?? localStorage.getItem('newshit.theme')
    acc = acc ?? localStorage.getItem('newshit.accent')
  } catch {
    /* depolama yok */
  }
  const t = THEMES.find((x) => x.id === id) ?? THEMES.find((x) => x.id === DEFAULT_THEME_ID)!
  return withAccent(t, acc)
}
