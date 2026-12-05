// Birlesik tasarim: Bento panosu + Akis dikey kartlari + Kanal mesajlasma duzeni, tema destekli.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowClockwise, ArrowLeft, ArrowUpRight, Bell, BookmarkSimple, ChatsCircle, Checks, Cpu, Flag, GlobeHemisphereEast, Lightning,
  MagnifyingGlass, MapPin, Palette, PlayCircle, PushPin, ShareFat, SquaresFour, Translate, WifiSlash, X,
} from '@phosphor-icons/react'
import { fromLang, timeAgo } from '../data/mock'
import {
  byPriority, cleanTitle, conflictsOf, findArticle, formatQuote, inCategory, newestFirst, overviewOf, refresh, useLive, type LiveState,
} from '../data/live'
import { CATEGORIES, type Article, type CategoryId, type Feed } from '../data/types'
import { WarMap } from '../components/WarMap'
import { SuperLigTile } from '../components/SuperLigTile'
import { LogoHorizontal } from '../components/Logo'
import { syncAppIcon } from '../native/appIcon'
import { ACCENT_PRESETS, THEMES, inkOn, themeVars, withAccent, type Theme } from './themes'
import type { DesignProps, Screen } from './types'
import { CH_COLORS, CH_ORDER, Img, dayLabel, glass, hhmm, spring, tile } from './ui'
import { AlertsScreen, DigestSheet, SearchScreen, SporScreen, alertsOf } from './Ekranlar'
import { toggleMuted, toggleSaved, usePrefs } from '../data/prefs'
import { onNotificationOpen } from '../native/notify'

const DEFAULT_THEME = 'gece'

function readStore(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function writeStore(key: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(key)
    else localStorage.setItem(key, v)
  } catch {
    /* depolama yok */
  }
}
const urlParam = (k: string) => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get(k)

function initialTheme(): Theme {
  const id = urlParam('theme') ?? readStore('newshit.theme') ?? DEFAULT_THEME
  return THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME)!
}
function initialAccent(): string | null {
  const a = urlParam('accent')
  return a ? `#${a.replace('#', '')}` : readStore('newshit.accent')
}

export default function Birlesik({ screen, articleId, go }: DesignProps) {
  const [base, setBase] = useState(initialTheme)
  const [accent, setAccentState] = useState(initialAccent)
  const [picker, setPicker] = useState(false)
  const theme = withAccent(base, accent)
  useEffect(() => syncAppIcon(theme.acc), [theme.acc])
  const pick = (t: Theme) => {
    setBase(t)
    writeStore('newshit.theme', t.id)
  }
  const setAccent = (hex: string | null) => {
    setAccentState(hex)
    writeStore('newshit.accent', hex)
  }
  const tab: Screen = screen === 'channel' ? 'channels' : screen
  const live = useLive()
  const f = live.feed
  const showDock = !!f && ['home', 'feed', 'channels', 'map'].includes(screen)
  const back = () => (window.history.length > 1 ? window.history.back() : go('home'))
  // Bildirime dokunuldu: haberi ya da Super Lig ekranini ac
  useEffect(
    () =>
      onNotificationOpen((t) => {
        if (t === 'spor') go('spor')
        else void refresh().finally(() => go('detail', t))
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  )

  return (
    <div className="relative h-full overflow-hidden font-sans" style={themeVars(theme)}>
      {!f && <Gate live={live} theme={theme} />}
      {f && screen === 'home' && <Pano f={f} live={live} go={go} theme={theme} openThemes={() => setPicker(true)} />}
      {f && screen === 'feed' && <FeedScreen f={f} go={go} />}
      {f && screen === 'channels' && <Channels f={f} go={go} />}
      {f && screen === 'channel' && <ChannelThread f={f} cat={(articleId as CategoryId) ?? 'savas'} go={go} back={back} />}
      {f && screen === 'map' && <Cephe f={f} go={go} theme={theme} />}
      {f && screen === 'detail' && <Detail f={f} id={articleId} go={go} back={back} />}
      {f && screen === 'search' && <SearchScreen f={f} go={go} back={back} />}
      {f && screen === 'alerts' && <AlertsScreen f={f} go={go} back={back} />}
      {f && screen === 'spor' && <SporScreen f={f} go={go} back={back} />}

      {showDock && (
        <nav className="pb-safe absolute inset-x-0 bottom-0 z-20 flex justify-center">
          <div
            className="mb-2 flex items-center gap-1 rounded-[1.4rem] p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] backdrop-blur-xl"
            style={{ background: screen === 'feed' ? 'rgba(24,24,27,0.72)' : 'var(--dock)', color: screen === 'feed' ? '#fff' : 'var(--dock-ink)' }}
          >
            {(
              [
                { k: 'home', I: SquaresFour, l: 'Pano' },
                { k: 'feed', I: PlayCircle, l: 'Akış' },
                { k: 'channels', I: ChatsCircle, l: 'Kanallar' },
                { k: 'map', I: GlobeHemisphereEast, l: 'Cephe' },
              ] as const
            ).map(({ k, I, l }) => (
              <button key={k} onClick={() => go(k)} className="relative flex h-11 items-center gap-2 rounded-2xl px-3.5 text-[13px] active:scale-95">
                {tab === k && <motion.span layoutId="b-nav" transition={spring} className="absolute inset-0 rounded-2xl" style={{ background: 'var(--acc)' }} />}
                <I size={19} weight={tab === k ? 'fill' : 'regular'} className="relative" style={{ color: tab === k ? 'var(--acc-ink)' : undefined }} />
                {tab === k && (
                  <span className="relative font-medium" style={{ color: 'var(--acc-ink)' }}>
                    {l}
                  </span>
                )}
              </button>
            ))}
          </div>
        </nav>
      )}

      <AnimatePresence>{picker && <ThemeSheet current={base} accent={accent} onAccent={setAccent} onPick={pick} onClose={() => setPicker(false)} />}</AnimatePresence>
    </div>
  )
}

/* ---------------- Yukleniyor / baglanti yok ---------------- */

function Gate({ live, theme }: { live: LiveState; theme: Theme }) {
  return (
    <div className="grid h-full place-items-center px-10 text-center">
      <div className="flex flex-col items-center">
        <LogoHorizontal ink={theme.ink} accent={theme.acc} height={40} />
        {live.status === 'error' ? (
          <>
            <WifiSlash size={28} className="mt-8 text-(--mute)" />
            <p className="mt-3 text-[15px] font-medium">Haberler indirilemedi</p>
            <p className="mt-1 text-[13px] text-(--mute)">İnternet bağlantını kontrol edip tekrar dene.</p>
            <button onClick={() => void refresh()} className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold active:scale-95" style={{ background: 'var(--acc)', color: 'var(--acc-ink)' }}>
              <ArrowClockwise size={16} weight="bold" className={live.refreshing ? 'animate-spin' : ''} /> Tekrar dene
            </button>
          </>
        ) : (
          <>
            <span className="mt-8 size-6 animate-spin rounded-full border-2 border-(--line)" style={{ borderTopColor: 'var(--acc)' }} />
            <p className="mt-3 text-[13px] text-(--mute)">Son haberler getiriliyor…</p>
          </>
        )}
      </div>
    </div>
  )
}

const updatedLabel = (live: LiveState, f: Feed) => {
  const gen = f.generated_at ? timeAgo(f.generated_at) : null
  return live.refreshing ? 'güncelleniyor…' : gen ? (gen === 'şimdi' ? 'az önce güncellendi' : `${gen} önce güncellendi`) : ''
}

/* ---------------- Tema secici ---------------- */

function ThemeSheet({
  current, accent, onAccent, onPick, onClose,
}: { current: Theme; accent: string | null; onAccent: (hex: string | null) => void; onPick: (t: Theme) => void; onClose: () => void }) {
  const active = (accent ?? current.acc).toUpperCase()
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 bg-black/40" onClick={onClose} />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={spring}
        className="pb-safe absolute inset-x-0 bottom-0 z-40 rounded-t-[1.8rem] border-t border-(--line) bg-(--surface) px-4 pt-3 max-h-[92%] overflow-y-auto"
      >
        <span className="mx-auto block h-1 w-10 rounded-full bg-(--line)" />
        <div className="mt-3 flex items-center justify-between">
          <h2 className="text-[18px] font-semibold tracking-tight">Renk teması</h2>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-(--surface2)" aria-label="Kapat">
            <X size={16} />
          </button>
        </div>
        <section className="mt-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[13px] font-semibold">Vurgu rengi</h3>
            {accent && (
              <button onClick={() => onAccent(null)} className="text-[12px] text-(--mute) underline underline-offset-2">
                Temanın rengine dön
              </button>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-8 justify-items-center gap-y-2.5">
            {[current.acc, ...ACCENT_PRESETS.filter((c) => c.toUpperCase() !== current.acc.toUpperCase())].map((c) => (
              <button
                key={c}
                onClick={() => onAccent(c.toUpperCase() === current.acc.toUpperCase() ? null : c)}
                aria-label={`Vurgu ${c}`}
                className="grid size-9 shrink-0 place-items-center rounded-full active:scale-90"
                style={{ background: c, boxShadow: active === c.toUpperCase() ? `0 0 0 2px var(--surface), 0 0 0 4px ${c}` : undefined }}
              >
                {active === c.toUpperCase() && <Checks size={16} weight="bold" style={{ color: inkOn(c) }} />}
              </button>
            ))}
            <label className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-dashed border-(--mute) text-(--mute)" aria-label="Özel renk">
              <Palette size={17} />
              <input type="color" value={accent ?? current.acc} onChange={(e) => onAccent(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
            </label>
          </div>
          <p className="mt-1.5 font-mono text-[11.5px] text-(--mute)">{active}</p>
        </section>

        <h3 className="mt-4 text-[13px] font-semibold">Tema</h3>
        <ul className="mt-2 space-y-2 pb-3">
          {THEMES.map((t) => (
            <li key={t.id}>
              <button
                onClick={() => onPick(t)}
                className="flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left active:scale-[0.99]"
                style={{ borderColor: t.id === current.id ? 'var(--acc)' : 'var(--line)' }}
              >
                <span className="relative grid h-12 w-16 shrink-0 place-items-end overflow-hidden rounded-xl p-1.5" style={{ background: t.bg, border: `1px solid ${t.line}` }}>
                  <span className="absolute top-1.5 left-1.5 h-4 w-7 rounded-md" style={{ background: t.surface, border: `1px solid ${t.line}` }} />
                  <span className="h-2.5 w-6 rounded-full" style={{ background: t.acc }} />
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{t.name}</span>
                  <span className="block text-[12px] text-(--mute)">{t.note}</span>
                </span>
                {t.id === current.id && <Checks size={18} style={{ color: 'var(--acc)' }} />}
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </>
  )
}

/* ---------------- Pano (Bento) ---------------- */

function Pano({ f, live, go, theme, openThemes }: { f: Feed; live: LiveState; go: DesignProps['go']; theme: Theme; openThemes: () => void }) {
  const ranked = byPriority(f)
  const lead = ranked.find((a) => a.image_url) ?? ranked[0]
  const martyr = inCategory(f, 'sehitler')[0]
  const ai = newestFirst([...inCategory(f, 'yapay_zeka').slice(0, 2), ...inCategory(f, 'teknoloji').slice(0, 2)]).slice(0, 3)
  const stack = ranked.filter((a) => a.image_url && a.id !== lead?.id).slice(0, 3)
  const events = f.conflict_events
  const fronts = conflictsOf(events)
  const ov = overviewOf(events)
  const markets = f.markets ?? []
  const prefs = usePrefs()
  const unread = alertsOf(f, prefs.muted).some((a) => +new Date(a.published_at) > prefs.alertsSeen)
  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-28">
      <div className="pt-safe px-4">
        <header className="flex items-center gap-2 pt-3 pb-4">
          <div className="min-w-0 flex-1">
            <button onClick={() => void refresh()} className="flex items-center gap-1.5 text-[12.5px] whitespace-nowrap text-(--mute)">
              {new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }).format(new Date())}
              <span>·</span>
              <span>{updatedLabel(live, f)}</span>
              <ArrowClockwise size={12} className={live.refreshing ? 'animate-spin' : ''} />
            </button>
            <h1 className="mt-1">
              <LogoHorizontal ink={theme.ink} accent={theme.acc} height={42} className="-ml-0.5 block" />
            </h1>
          </div>
          <IconBtn label="Tema" onClick={openThemes}>
            <Palette size={19} />
          </IconBtn>
          <IconBtn label="Ara" onClick={() => go('search')}>
            <MagnifyingGlass size={19} />
          </IconBtn>
          <IconBtn label="Bildirimler" onClick={() => go('alerts')}>
            <Bell size={19} />
            {unread && <span className="absolute top-2.5 right-3 size-2 rounded-full" style={{ background: 'var(--acc)' }} />}
          </IconBtn>
        </header>

        {/* Kanal hikaye seridi */}
        <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-4">
          {CH_ORDER.map((c) => {
            const n = f.articles.filter((a) => a.category === c).length
            const hot = f.articles.some((a) => a.category === c && a.breaking)
            if (!n) return null
            return (
              <button key={c} onClick={() => go('channel', c)} className="flex w-[60px] shrink-0 flex-col items-center gap-1.5 active:scale-95">
                <span className="relative rounded-full p-[2.5px]" style={{ background: hot ? 'var(--acc)' : 'var(--line)' }}>
                  <span className="grid size-[52px] place-items-center rounded-full border-2 border-(--bg) text-[13px] font-semibold text-white" style={{ background: CH_COLORS[c] }}>
                    {CATEGORIES[c].short.slice(0, 2).toLocaleUpperCase('tr')}
                  </span>
                  <span className="absolute -right-0.5 -bottom-0.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-(--bg) px-1 text-[10px] font-semibold" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
                    {n}
                  </span>
                </span>
                <span className="w-full truncate text-center text-[11px] text-(--mute)">{CATEGORIES[c].short}</span>
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {lead && <button onClick={() => go('detail', lead.id)} className={`${tile} rise col-span-2 overflow-hidden text-left`}>
            <div className="relative">
              <Img src={lead.image_url} cat={lead.category} className="aspect-[16/9] w-full object-cover" />
              <div className="absolute top-3 left-3 flex gap-1.5">
                {lead.breaking && (
                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: 'var(--acc)', color: 'var(--acc-ink)' }}>
                    <Lightning size={11} weight="fill" /> Son dakika
                  </span>
                )}
                <span className="rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">{CATEGORIES[lead.category].label}</span>
              </div>
            </div>
            <div className="p-4">
              <h2 className="text-[19px] leading-snug font-semibold tracking-tight">{cleanTitle(lead.title)}</h2>
              <p className="mt-1.5 text-[12px] text-(--mute)">
                {lead.source.name} · {timeAgo(lead.published_at)} {lead.translated && <span>· {lead.lang_original.toUpperCase()} → TR</span>}
              </p>
            </div>
          </button>}

          {/* Super Lig: canli veri (data/football.ts) */}
          <SuperLigTile className={`${tile} rise col-span-2 p-4`} style={{ ['--i' as string]: 5 }} onOpen={() => go('spor')} />

          <button onClick={() => go('map')} className={`${tile} rise row-span-2 overflow-hidden text-left`} style={{ ['--i' as string]: 1 }}>
            <div className="flex items-center justify-between px-4 pt-4">
              <span className="text-[12px] font-medium text-(--mute)">Cephe</span>
              <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--acc)' }}>
                <span className="breathe size-1.5 rounded-full" style={{ background: 'var(--acc)' }} /> Canlı
              </span>
            </div>
            <WarMap center={ov.center} span={ov.span} events={events} theme={theme.map} width={200} height={220} showLabels={false} showFront={false} className="mt-1 block w-full" />
            <div className="px-4 pb-4">
              <p className="font-mono text-[26px] leading-none font-medium tabular-nums">{events.length}</p>
              <p className="mt-1 text-[11.5px] text-(--mute)">olay, {fronts.length} bölge</p>
            </div>
          </button>

          <div className={`${tile} rise p-4`} style={{ ['--i' as string]: 2 }}>
            <p className="text-[12px] font-medium text-(--mute)">Piyasa</p>
            <ul className="mt-2 space-y-2">
              {markets.length === 0 && <li className="text-[12px] text-(--mute)">Veri yok</li>}
              {markets.slice(0, 4).map((m) => (
                <li key={m.symbol} className="text-[12px] leading-tight">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-(--mute)">{m.symbol.replace('/TRY', '')}</span>
                    <span className="font-mono font-medium tabular-nums">{formatQuote(m)}</span>
                  </span>
                  {m.change_pct != null && (
                    <span className="block text-right font-mono text-[10.5px] tabular-nums" style={{ color: m.change_pct >= 0 ? (theme.dark ? '#4ADE80' : '#15803D') : theme.dark ? '#F87171' : '#B91C1C' }}>
                      {m.change_pct >= 0 ? '+' : ''}
                      {m.change_pct.toFixed(2)}%
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {martyr && (
            <button onClick={() => go('detail', martyr.id)} className="rise rounded-[1.6rem] p-4 text-left" style={{ ['--i' as string]: 3, background: 'var(--ink)', color: 'var(--bg)' }}>
              <Flag size={18} weight="fill" style={{ color: 'var(--acc)' }} />
              <p className="mt-2 text-[12px] font-medium opacity-60">Şehitlerimiz</p>
              <p className="mt-1 line-clamp-3 text-[13px] leading-snug">{cleanTitle(martyr.title)}</p>
            </button>
          )}

          {/* Akis'a gecis karti */}
          <button onClick={() => go('feed')} className="rise relative col-span-2 h-40 overflow-hidden rounded-[1.6rem] text-left text-white" style={{ ['--i' as string]: 4 }}>
            {stack.map((a, i) => (
              <img key={a.id} src={a.image_url} alt="" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} className="absolute top-0 h-full w-[62%] rounded-[1.2rem] object-cover shadow-xl" style={{ left: `${i * 19}%`, transform: `rotate(${(i - 1) * 3}deg) scale(${0.86 + i * 0.07})`, zIndex: i }} />
            ))}
            <div className="absolute inset-0 z-10 bg-gradient-to-r from-transparent via-black/30 to-black/80" />
            <div className="absolute right-4 bottom-4 z-10 text-right">
              <p className="text-[12px] text-white/70">Kaydırarak oku</p>
              <p className="text-[20px] font-semibold tracking-tight">Akış</p>
              <p className="mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium" style={{ background: 'var(--acc)', color: 'var(--acc-ink)' }}>
                <PlayCircle size={13} weight="fill" /> {f.articles.filter((a) => a.image_url).length} haber
              </p>
            </div>
          </button>


          <div className={`${tile} rise col-span-2 p-4`} style={{ ['--i' as string]: 6 }}>
            <div className="flex items-center gap-2">
              <Cpu size={18} />
              <p className="text-[13px] font-semibold">Yapay zekâ ve teknoloji</p>
            </div>
            <ul className="mt-2 divide-y divide-(--line)">
              {ai.map((a) => (
                <li key={a.id} onClick={() => go('detail', a.id)} className="flex items-start gap-3 py-2.5">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-(--surface2) text-[10px] font-semibold uppercase">{(a.tags[0] ?? a.source.name).slice(0, 2)}</span>
                  <span className="flex-1 text-[13.5px] leading-snug">{cleanTitle(a.title)}</span>
                  <ArrowUpRight size={14} className="mt-1 text-(--mute)" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function IconBtn({ children, label, onClick }: { children: ReactNode; label: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} className="relative grid size-11 place-items-center rounded-full border border-(--line) bg-(--surface) active:scale-95">
      {children}
    </button>
  )
}

/* ---------------- Akis (tam ekran kartlar) ---------------- */

function FeedScreen({ f, go }: { f: Feed; go: DesignProps['go'] }) {
  const [tab, setTab] = useState<'all' | CategoryId>('all')
  const tabs: { k: 'all' | CategoryId; l: string }[] = [
    { k: 'all', l: 'Senin için' },
    { k: 'savas', l: 'Cephe' },
    { k: 'turkiye', l: 'Gündem' },
    { k: 'superlig', l: 'Spor' },
    { k: 'dunya', l: 'Dünya' },
    { k: 'ekonomi_tr', l: 'Ekonomi' },
    { k: 'yapay_zeka', l: 'YZ' },
  ]
  const muted = usePrefs().muted
  const items = byPriority(f).filter((a) => a.image_url && (tab === 'all' ? !muted.includes(a.category) : a.category === tab)).slice(0, 120)
  return (
    <div className="absolute inset-0 bg-zinc-950 text-white">
      <header className="pt-safe pointer-events-none absolute inset-x-0 top-0 z-10 px-4">
        <div className="pointer-events-auto no-scrollbar flex items-center gap-4 overflow-x-auto pt-2 text-[15px]">
          {tabs.map((t) => (
            <button key={t.k} onClick={() => setTab(t.k)} className="relative shrink-0 pb-1.5" style={{ color: t.k === tab ? '#fff' : 'rgba(255,255,255,0.55)', fontWeight: t.k === tab ? 600 : 400 }}>
              {t.l}
              {t.k === tab && <motion.span layoutId="b-feedtab" transition={spring} className="absolute inset-x-1 bottom-0 h-[2px] rounded-full" style={{ background: 'var(--acc)' }} />}
            </button>
          ))}
        </div>
      </header>
      <div key={tab} className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto">
        {items.length === 0 && <div className="grid h-full place-items-center px-10 text-center text-white/60">Bu kategoride görselli haber yok. Kanallar sekmesinden tüm haberleri görebilirsin.</div>}
        {items.map((a, i) => (
          <FeedCard key={a.id} a={a} index={i} total={items.length} go={go} />
        ))}
      </div>
    </div>
  )
}

function FeedCard({ a, index, total, go }: { a: Article; index: number; total: number; go: DesignProps['go'] }) {
  const [orig, setOrig] = useState(false)
  const saved = usePrefs().saved.some((x) => x.id === a.id)
  const dots = Math.min(total, 7)
  const cur = Math.min(index, dots - 1)
  return (
    <section className="relative h-full snap-start overflow-hidden">
      <Img src={a.image_url} cat={a.category} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/10 to-black/90" />
      <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 flex-col gap-1">
        {Array.from({ length: dots }).map((_, i) => (
          <span key={i} className="w-[3px] rounded-full transition-all" style={{ height: i === cur ? 18 : 6, background: i === cur ? 'var(--acc)' : 'rgba(255,255,255,0.35)' }} />
        ))}
      </div>
      <div className="absolute right-4 bottom-28 flex flex-col items-center gap-5">
        <Rail onClick={() => toggleSaved(a)} label={saved ? 'Kaydedildi' : 'Kaydet'}>
          <BookmarkSimple size={24} weight={saved ? 'fill' : 'regular'} style={{ color: saved ? 'var(--acc)' : undefined }} />
        </Rail>
        <Rail label="Paylaş" onClick={() => share(a)}>
          <ShareFat size={24} />
        </Rail>
        <Rail onClick={() => go('channel', a.category)} label="Kanal">
          <ChatsCircle size={24} />
        </Rail>
        {a.translated && (
          <Rail onClick={() => setOrig((o) => !o)} label={orig ? 'TR' : a.lang_original.toUpperCase()}>
            <Translate size={24} style={{ color: orig ? 'var(--acc)' : undefined }} />
          </Rail>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 px-4 pr-20 pb-28">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-medium">
          {a.breaking && (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5" style={{ background: 'var(--acc)', color: 'var(--acc-ink)' }}>
              <Lightning size={11} weight="fill" /> Son dakika
            </span>
          )}
          <span className={`rounded-full px-2 py-0.5 ${glass}`}>{CATEGORIES[a.category].label}</span>
          {a.translated && <span className={`rounded-full px-2 py-0.5 ${glass}`}>{fromLang(a.lang_original)} çevrildi</span>}
        </div>
        <AnimatePresence mode="wait">
          <motion.h2
            key={orig ? 'o' : 't'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={spring}
            className="mt-3 text-[26px] leading-[1.12] font-semibold tracking-tight"
            onClick={() => go('detail', a.id)}
          >
            {orig && a.title_original ? a.title_original : cleanTitle(a.title)}
          </motion.h2>
        </AnimatePresence>
        {a.summary && <p className="mt-2 line-clamp-3 max-w-[40ch] text-[14px] leading-relaxed text-white/75">{orig && a.summary_original ? a.summary_original : a.summary}</p>}
        <div className="mt-3 flex items-center gap-2 text-[12px] text-white/60">
          <span className="grid size-6 place-items-center rounded-full bg-white/15 text-[10px] font-semibold text-white">{a.source.name.slice(0, 2).toUpperCase()}</span>
          <span className="font-medium text-white/85">{a.source.name}</span>
          <span>· {timeAgo(a.published_at)}</span>
        </div>
      </div>
    </section>
  )
}

function Rail({ children, label, onClick }: { children: ReactNode; label: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1 text-[10.5px] text-white/80 active:scale-90">
      <span className={`grid size-11 place-items-center rounded-full ${glass}`}>{children}</span>
      {label}
    </button>
  )
}

/* ---------------- Kanallar ---------------- */

function Channels({ f, go }: { f: Feed; go: DesignProps['go'] }) {
  const pinned: CategoryId[] = ['sehitler', 'savas']
  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-28">
      <header className="pt-safe sticky top-0 z-10 bg-(--bg) px-4 pb-2">
        <div className="flex items-center justify-between pt-2">
          <h1 className="text-[28px] font-semibold tracking-tight">Kanallar</h1>
          <span className="text-[12px] text-(--mute)">{f.articles.length} haber</span>
        </div>
        <button onClick={() => go('search')} className="mt-2 flex w-full items-center gap-2 rounded-xl bg-(--surface2) px-3 py-2 text-left text-[14px] text-(--mute)">
          <MagnifyingGlass size={16} /> Haberlerde ara
        </button>
      </header>
      <ul className="mx-3 overflow-hidden rounded-[1.4rem] border border-(--line) bg-(--surface)">
        {CH_ORDER.map((c, i) => {
          const items = inCategory(f, c)
          const last = items[0]
          if (!last) return null
          return (
            <li key={c} className="rise" style={{ ['--i' as string]: i }}>
              <button onClick={() => go('channel', c)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:opacity-70">
                <span className="grid size-12 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white" style={{ background: CH_COLORS[c] }}>
                  {CATEGORIES[c].short.slice(0, 2).toLocaleUpperCase('tr')}
                </span>
                <span className="min-w-0 flex-1 border-b border-(--line) py-1" style={i === CH_ORDER.length - 1 ? { borderColor: 'transparent' } : undefined}>
                  <span className="flex items-center gap-1.5">
                    <span className="text-[15px] font-semibold">{CATEGORIES[c].label}</span>
                    {pinned.includes(c) && <PushPin size={12} weight="fill" className="text-(--mute)" />}
                    <span className="ml-auto text-[12px] text-(--mute)">{hhmm(last.published_at)}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className="line-clamp-2 flex-1 text-[13.5px] leading-snug text-(--mute)">
                      <span className="font-medium text-(--ink)">{last.source.name}:</span> {cleanTitle(last.title)}
                    </span>
                    <span className="grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold" style={{ background: last.breaking ? '#DC2626' : 'var(--acc)', color: last.breaking ? '#fff' : 'var(--acc-ink)' }}>
                      {items.length}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="px-6 py-5 text-center text-[12px] text-(--mute)">Kanallar kategorilerden otomatik oluşur. Yabancı dildeki haberler Türkçeye çevrilir.</p>
    </div>
  )
}

function ChannelThread({ f, cat, go, back }: { f: Feed; cat: CategoryId; go: DesignProps['go']; back: () => void }) {
  const items = inCategory(f, cat).slice(0, 80).reverse()
  const muted = usePrefs().muted.includes(cat)
  const [digest, setDigest] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [cat])
  return (
    <div className="relative flex h-full flex-col">
      <header className="pt-safe flex items-center gap-3 border-b border-(--line) bg-(--surface) px-3 pb-2">
        <button onClick={back} className="grid size-9 place-items-center" aria-label="Geri" style={{ color: 'var(--acc)' }}>
          <ArrowLeft size={22} />
        </button>
        <span className="grid size-9 place-items-center rounded-full text-[11px] font-semibold text-white" style={{ background: CH_COLORS[cat] }}>
          {CATEGORIES[cat].short.slice(0, 2).toLocaleUpperCase('tr')}
        </span>
        <div>
          <p className="text-[15px] leading-tight font-semibold">{CATEGORIES[cat].label}</p>
          <p className="text-[11.5px] text-(--mute)">{new Set(items.map((x) => x.source.name)).size} kaynak · otomatik kanal</p>
        </div>
      </header>
      <div
        ref={ref}
        className="no-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto px-3 py-4"
        style={{ backgroundImage: 'radial-gradient(var(--line) 1px, transparent 1px)', backgroundSize: '14px 14px' }}
      >
        {items.length === 0 && <p className="mt-10 text-center text-[13px] text-(--mute)">Bu kanalda henüz haber yok.</p>}
        {items.map((x, i) => {
          const day = dayLabel(x.published_at)
          return (
            <div key={x.id} className="contents">
              {(i === 0 || dayLabel(items[i - 1].published_at) !== day) && <span className="mx-auto my-1 shrink-0 rounded-full bg-(--surface2) px-3 py-1 text-[11.5px] text-(--mute)">{day}</span>}
              <Bubble a={x} onOpen={() => go('detail', x.id)} />
            </div>
          )
        })}
      </div>
      <div className="pb-safe flex gap-2 border-t border-(--line) bg-(--surface) px-3 pt-2">
        {(
          [
            ['Özetle', () => setDigest(true)],
            [cat === 'superlig' ? 'Maçlar' : 'Akışta aç', () => go(cat === 'superlig' ? 'spor' : 'feed')],
            [muted ? 'Sesi aç' : 'Sessize al', () => toggleMuted(cat)],
          ] as const
        ).map(([t, fn]) => (
          <button key={t} onClick={fn} className="flex-1 rounded-full border border-(--line) py-2 text-[12.5px] font-medium active:scale-[0.97]" style={{ color: 'var(--acc)' }}>
            {t}
          </button>
        ))}
      </div>
      <AnimatePresence>{digest && <DigestSheet f={f} cat={cat} go={go} onClose={() => setDigest(false)} />}</AnimatePresence>
    </div>
  )
}

function Bubble({ a, onOpen }: { a: Article; onOpen: () => void }) {
  const [orig, setOrig] = useState(false)
  return (
    <div className="max-w-[86%] shrink-0 self-start overflow-hidden rounded-2xl rounded-bl-md border border-(--line) bg-(--surface)">
      {a.image_url && <Img src={a.image_url} cat={a.category} className="aspect-[16/10] w-full object-cover" onClick={onOpen} />}
      <div className="px-3 pt-2 pb-1.5">
        <p className="text-[12.5px] font-semibold" style={{ color: CH_COLORS[a.category] }}>
          {a.source.name}
        </p>
        <p className="mt-0.5 text-[15px] leading-snug font-semibold" onClick={onOpen}>
          {orig && a.title_original ? a.title_original : cleanTitle(a.title)}
        </p>
        {a.summary && <p className="mt-1 text-[14px] leading-snug opacity-80">{orig && a.summary_original ? a.summary_original : a.summary}</p>}
        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-(--mute)">
          {a.translated && (
            <button onClick={() => setOrig((o) => !o)} className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--acc)' }}>
              <Translate size={12} /> {orig ? 'Çeviriyi göster' : `${fromLang(a.lang_original)} çevrildi · aslı`}
            </button>
          )}
          <span className="ml-auto">{hhmm(a.published_at)}</span>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Cephe (harita) ---------------- */

const MAX_HOURS = 72
function Cephe({ f, go, theme }: { f: Feed; go: DesignProps['go']; theme: Theme }) {
  const all = f.conflict_events
  const fronts = conflictsOf(all)
  const [cid, setCid] = useState(fronts[0]?.id)
  const ageH = (iso: string) => (Date.now() - new Date(iso).getTime()) / 3.6e6
  // Son 24 saatte olay yoksa araligi otomatik genislet
  const [hours, setHours] = useState(() => (all.some((e) => ageH(e.occurred_at) <= 24) ? 24 : MAX_HOURS))
  const c = fronts.find((x) => x.id === cid) ?? fronts[0]
  const visible = all.filter((e) => ageH(e.occurred_at) <= hours)
  const list = newestByTime(visible.filter((e) => e.conflict_id === c?.id))
  if (!c)
    return (
      <div className="pt-safe px-4">
        <h1 className="pt-3 text-[26px] font-semibold tracking-tight">Savaş takibi</h1>
        <p className={`${tile} mt-6 p-6 text-center text-[13px] text-(--mute)`}>Şu an haritaya işlenecek bir olay yok.</p>
      </div>
    )
  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-28">
      <div className="pt-safe px-4">
        <h1 className="pt-3 text-[26px] font-semibold tracking-tight">Savaş takibi</h1>
        <div className="no-scrollbar mt-3 -mx-4 flex gap-2 overflow-x-auto px-4">
          {fronts.map((x) => (
            <button
              key={x.id}
              onClick={() => setCid(x.id)}
              className="shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] active:scale-95"
              style={x.id === cid ? { background: 'var(--acc)', color: 'var(--acc-ink)', borderColor: 'var(--acc)' } : { background: 'var(--surface)', borderColor: 'var(--line)' }}
            >
              {x.name} <span className="opacity-60">{x.count}</span>
            </button>
          ))}
        </div>
        <div className={`${tile} mt-4 overflow-hidden`}>
          <WarMap center={c.center} span={c.span} events={visible} theme={theme.map} height={360} className="block w-full" />
          <div className="border-t border-(--line) p-4">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="font-medium">Zaman aralığı</span>
              <span className="font-mono text-(--mute) tabular-nums">son {hours} saat</span>
            </div>
            <input type="range" min={1} max={MAX_HOURS} value={hours} onChange={(e) => setHours(+e.target.value)} className="mt-2 w-full" style={{ accentColor: theme.acc }} />
          </div>
        </div>
        <div className="no-scrollbar mt-4 -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
          {list.length === 0 && <p className={`${tile} w-full p-6 text-center text-[13px] text-(--mute)`}>Bu aralıkta olay yok. Zaman aralığını genişlet.</p>}
          {list.map((e) => (
            <button key={e.id} onClick={() => e.article_id && go('detail', e.article_id)} className={`${tile} w-[78%] shrink-0 snap-start p-4 text-left`}>
              <div className="flex items-center gap-2 text-[11.5px] text-(--mute)">
                <MapPin size={14} weight="fill" style={{ color: theme.map.marker[e.severity - 1] }} />
                {e.place} · {timeAgo(e.occurred_at)} önce · {EVENT_LABEL[e.type] ?? e.type}
              </div>
              <p className="mt-1.5 text-[16px] leading-snug font-medium">{e.title}</p>
              {e.article_id && (
                <p className="mt-2 text-[12px] font-medium" style={{ color: 'var(--acc)' }}>
                  Habere git
                </p>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Detay ---------------- */

function Detail({ f, id, go, back }: { f: Feed; id?: string; go: DesignProps['go']; back: () => void }) {
  const prefs = usePrefs()
  const a = findArticle(f, id) ?? prefs.saved.find((x) => x.id === id)
  const saved = !!a && prefs.saved.some((x) => x.id === a.id)
  if (!a)
    return (
      <div className="pt-safe grid h-full place-items-center px-10 text-center">
        <div>
          <p className="text-[15px] font-medium">Bu haber artık akışta yok.</p>
          <button onClick={() => go('home')} className="mt-4 rounded-full px-5 py-2.5 text-[14px] font-semibold" style={{ background: 'var(--acc)', color: 'var(--acc-ink)' }}>
            Panoya dön
          </button>
        </div>
      </div>
    )
  const related = inCategory(f, a.category).filter((x) => x.id !== a.id).slice(0, 4)
  const paras = [a.summary, ...(a.body ? a.body.split(/\n{2,}/) : [])].map((p) => p.trim()).filter(Boolean)
  return (
    <div className="no-scrollbar h-full overflow-y-auto">
      <div className="relative h-[44vh]">
        <Img src={a.image_url} cat={a.category} className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 to-transparent" />
        <div className="pt-safe absolute inset-x-4 top-0 mt-2 flex justify-between text-white">
          <button onClick={back} className={`grid size-10 place-items-center rounded-full ${glass}`} aria-label="Geri">
            <ArrowLeft size={20} />
          </button>
          <span className="flex gap-2">
            <button onClick={() => toggleSaved(a)} className={`grid size-10 place-items-center rounded-full ${glass}`} aria-label={saved ? 'Kaydedildi' : 'Kaydet'}>
              <BookmarkSimple size={19} weight={saved ? 'fill' : 'regular'} />
            </button>
            <button onClick={() => share(a)} className={`grid size-10 place-items-center rounded-full ${glass}`} aria-label="Paylaş">
              <ShareFat size={19} />
            </button>
          </span>
        </div>
      </div>
      <motion.article initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring} className="relative -mt-8 rounded-t-[2rem] bg-(--bg) px-5 pt-6 pb-16">
        <div className="flex items-center gap-2 text-[12px]">
          <button onClick={() => go('channel', a.category)} className="font-medium" style={{ color: 'var(--acc)' }}>
            {CATEGORIES[a.category].label}
          </button>
          <span className="text-(--mute)">·</span>
          <span className="text-(--mute)">
            {a.source.name} · {timeAgo(a.published_at)} önce
          </span>
        </div>
        <h1 className="mt-2 text-[27px] leading-[1.13] font-semibold tracking-tight">{cleanTitle(a.title)}</h1>
        {a.translated && (
          <div className={`${tile} mt-4 flex gap-3 p-4`}>
            <Translate size={20} className="shrink-0" style={{ color: 'var(--acc)' }} />
            <div className="text-[12.5px] leading-relaxed text-(--mute)">
              <p className="font-medium text-(--ink)">{fromLang(a.lang_original)} çevrildi</p>
              <p className="mt-0.5">{a.title_original}</p>
            </div>
          </div>
        )}
        <div className="mt-5 space-y-4 text-[16px] leading-[1.7] opacity-90">
          {paras.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {paras.length === 0 && <p className="text-[14px] text-(--mute)">Bu haberin özeti yok. Tamamını kaynağında okuyabilirsin.</p>}
        </div>
        {!!a.also_reported_by?.length && (
          <p className="mt-5 text-[12.5px] text-(--mute)">
            Ayrıca bildiren: <span className="text-(--ink)">{[...new Set(a.also_reported_by)].join(', ')}</span>
          </p>
        )}
        <a href={a.url} target="_blank" rel="noopener noreferrer" className="mt-8 block w-full rounded-full py-3.5 text-center text-[14px] font-semibold active:scale-[0.98]" style={{ background: 'var(--acc)', color: 'var(--acc-ink)' }}>
          Kaynakta oku · {a.source.name}
        </a>
        {related.length > 0 && (
          <>
            <h3 className="mt-8 mb-3 text-[14px] font-semibold">Aynı kanaldan</h3>
            <div className="grid grid-cols-2 gap-3">
              {related.map((r) => (
                <button key={r.id} onClick={() => go('detail', r.id)} className={`${tile} p-3.5 text-left text-[13px] leading-snug font-medium`}>
                  <span className="line-clamp-4">{cleanTitle(r.title)}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </motion.article>
    </div>
  )
}

/* ---------------- yardimcilar ---------------- */

const EVENT_LABEL: Record<string, string> = { saldiri: 'saldırı', catisma: 'çatışma', hava_saldirisi: 'hava saldırısı', cephe: 'cephe', diplomasi: 'diplomasi' }

function newestByTime<T extends { occurred_at: string }>(xs: T[]): T[] {
  return [...xs].sort((a, b) => +new Date(b.occurred_at) - +new Date(a.occurred_at))
}

function share(a: Article) {
  const data = { title: cleanTitle(a.title), text: cleanTitle(a.title), url: a.url }
  if (navigator.share) navigator.share(data).catch(() => {})
  else navigator.clipboard?.writeText(a.url).catch(() => {})
}
