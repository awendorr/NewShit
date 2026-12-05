// Birlesik tasarimin ek ekranlari: Arama, Bildirimler, Super Lig ve kanal ozeti.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft, BellRinging, BellSlash, BookmarkSimple, CaretRight, ClockCounterClockwise, Lightning, MagnifyingGlass, SoccerBall, X,
} from '@phosphor-icons/react'
import { timeAgo } from '../data/mock'
import { cleanTitle, newestFirst } from '../data/live'
import { featuredMatches, teamName, useSuperLig, type LigMatch, type SuperLig } from '../data/football'
import { addRecent, clearRecent, fold, markAlertsSeen, usePrefs } from '../data/prefs'
import { NOTIFY_TYPES, nativeNotify, useNotify } from '../native/notify'
import { CATEGORIES, type Article, type CategoryId, type Feed } from '../data/types'
import { CH_COLORS, CH_ORDER, Img, dayLabel, hhmm, spring, tile } from './ui'
import type { DesignProps } from './types'

type Go = DesignProps['go']

function Header({ title, back, right, children }: { title?: ReactNode; back: () => void; right?: ReactNode; children?: ReactNode }) {
  return (
    <header className="pt-safe sticky top-0 z-10 border-b border-(--line) bg-(--bg)/95 px-3 pb-2 backdrop-blur">
      <div className="flex items-center gap-2 pt-2">
        <button onClick={back} className="grid size-10 shrink-0 place-items-center rounded-full active:scale-95" aria-label="Geri" style={{ color: 'var(--acc)' }}>
          <ArrowLeft size={22} />
        </button>
        {typeof title === 'string' ? <h1 className="min-w-0 flex-1 truncate text-[20px] font-semibold tracking-tight">{title}</h1> : <div className="min-w-0 flex-1">{title}</div>}
        {right}
      </div>
      {children}
    </header>
  )
}

/** Tek satir haber: kucuk gorsel + baslik + kaynak */
export function Row({ a, go, unread, hint, onOpen }: { a: Article; go: Go; unread?: boolean; hint?: ReactNode; onOpen?: () => void }) {
  return (
    <li>
      <button onClick={onOpen ?? (() => go('detail', a.id))} className="flex w-full gap-3 py-3 text-left active:opacity-70">
        <Img src={a.image_url} cat={a.category} className="size-16 shrink-0 rounded-xl object-cover" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[11.5px] text-(--mute)">
            {unread && <span className="size-2 shrink-0 rounded-full" style={{ background: 'var(--acc)' }} />}
            {a.breaking && <Lightning size={11} weight="fill" style={{ color: 'var(--acc)' }} />}
            <span className="font-medium" style={{ color: CH_COLORS[a.category] }}>
              {CATEGORIES[a.category].label}
            </span>
            <span className="truncate">
              · {a.source.name} · {timeAgo(a.published_at)} önce
            </span>
          </span>
          <span className="mt-0.5 line-clamp-3 block text-[14.5px] leading-snug font-medium">{cleanTitle(a.title)}</span>
          {hint}
        </span>
      </button>
    </li>
  )
}

/* ================================================================ Arama */

function score(a: Article, terms: string[]): number {
  const t = fold(`${a.title} ${a.title_original ?? ''}`)
  const rest = fold(`${a.summary} ${a.summary_original ?? ''} ${a.source.name} ${a.tags.join(' ')} ${CATEGORIES[a.category].label}`)
  let s = 0
  for (const w of terms) {
    if (t.includes(w)) s += 3
    else if (rest.includes(w)) s += 1
    else return 0
  }
  return s + a.priority / 100
}

export function SearchScreen({ f, go, back }: { f: Feed; go: Go; back: () => void }) {
  const prefs = usePrefs()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 250)
    return () => clearTimeout(t)
  }, [])
  const terms = fold(q).split(/\s+/).filter((w) => w.length > 0)
  const results = useMemo(() => {
    if (!terms.length) return []
    return f.articles
      .filter((a) => cat === 'all' || a.category === cat)
      .map((a) => [a, score(a, terms)] as const)
      .filter(([, s]) => s > 0)
      .sort((x, y) => y[1] - x[1] || +new Date(y[0].published_at) - +new Date(x[0].published_at))
      .slice(0, 120)
      .map(([a]) => a)
  }, [f, terms.join(' '), cat]) // eslint-disable-line react-hooks/exhaustive-deps
  const lig = useSuperLig().data
  const team = terms.length ? lig?.table.find((r) => terms.every((w) => fold(r.team).includes(w))) : undefined
  const open = (id: string) => {
    addRecent(q)
    go('detail', id)
  }
  const suggest = ['Galatasaray', 'Fenerbahçe', 'Beşiktaş', 'dolar', 'Ukrayna', 'Gazze', 'OpenAI', 'Anthropic', 'faiz', 'şehit']
  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-16">
      <Header
        back={back}
        title={
<div className="flex items-center gap-2 rounded-xl bg-(--surface2) px-3 py-2">
          <MagnifyingGlass size={17} className="shrink-0 text-(--mute)" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (addRecent(q), input.current?.blur())}
            placeholder="Haber, takım, kaynak ara"
            enterKeyHint="search"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-(--mute)"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="Temizle" className="text-(--mute)">
              <X size={16} />
            </button>
          )}
        </div>
        }
      >
        <div className="no-scrollbar -mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3">
          {(['all', ...CH_ORDER] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className="shrink-0 rounded-full border px-3 py-1 text-[12.5px]"
              style={c === cat ? { background: 'var(--acc)', color: 'var(--acc-ink)', borderColor: 'var(--acc)' } : { borderColor: 'var(--line)' }}
            >
              {c === 'all' ? 'Tümü' : CATEGORIES[c].label}
            </button>
          ))}
        </div>
      </Header>

      <div className="px-4">
        {!terms.length && (
          <>
            {prefs.recent.length > 0 && (
              <section className="mt-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold">Son aramalar</h2>
                  <button onClick={clearRecent} className="text-[12px] text-(--mute)">
                    Temizle
                  </button>
                </div>
                <ul className="mt-1">
                  {prefs.recent.map((r) => (
                    <li key={r}>
                      <button onClick={() => setQ(r)} className="flex w-full items-center gap-3 py-2 text-left text-[14.5px]">
                        <ClockCounterClockwise size={17} className="text-(--mute)" /> {r}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="mt-4">
              <h2 className="text-[13px] font-semibold">Öneriler</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {suggest.map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="rounded-full bg-(--surface2) px-3 py-1.5 text-[13px]">
                    {s}
                  </button>
                ))}
              </div>
            </section>
            <section className="mt-6">
              <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
                <BookmarkSimple size={15} weight="fill" style={{ color: 'var(--acc)' }} /> Kaydedilenler
              </h2>
              {prefs.saved.length === 0 ? (
                <p className="mt-2 text-[13px] text-(--mute)">Akışta ya da haber sayfasında yer imi simgesine dokunarak haber kaydedebilirsin.</p>
              ) : (
                <ul className="divide-y divide-(--line)">
                  {prefs.saved.map((a) => (
                    <Row key={a.id} a={a} go={go} />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {team && (
          <button onClick={() => go('spor')} className={`${tile} mt-4 flex w-full items-center gap-3 p-3 text-left`}>
            <SoccerBall size={22} />
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">{team.team}</span>
              <span className="block text-[12px] text-(--mute)">
                Süper Lig'de {team.rank}. sıra · {team.points} puan · {team.played} maç
              </span>
            </span>
            <CaretRight size={16} className="text-(--mute)" />
          </button>
        )}

        {terms.length > 0 && (
          <>
            <p className="mt-4 text-[12px] text-(--mute)">{results.length ? `${results.length} haber bulundu` : 'Sonuç yok. Başka bir kelime dene.'}</p>
            <ul className="divide-y divide-(--line)">
              {results.map((a) => (
                <Row key={a.id} a={a} go={go} onOpen={() => open(a.id)} />
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

/* ================================================================ Bildirimler */

/** Bildirim ekraninda listelenecek haberler: son dakika, sehit haberleri ve birden cok kaynagin verdigi onemli haberler. */
export function alertsOf(f: Feed, muted: CategoryId[]): Article[] {
  const day = Date.now() - 36 * 3_600_000
  return newestFirst(
    f.articles.filter(
      (a) =>
        !muted.includes(a.category) &&
        +new Date(a.published_at) > day &&
        (a.breaking || a.category === 'sehitler' || ((a.also_reported_by?.length ?? 0) >= 2 && a.priority >= 45)),
    ),
  ).slice(0, 80)
}

export function AlertsScreen({ f, go, back }: { f: Feed; go: Go; back: () => void }) {
  const prefs = usePrefs()
  const [seenBefore] = useState(prefs.alertsSeen)
  useEffect(() => {
    markAlertsSeen()
    return markAlertsSeen
  }, [])
  const items = alertsOf(f, prefs.muted)
  const n = useNotify()
  const st = n.status
  const cats = new Set((st?.cats ?? '').split(',').filter(Boolean))
  const [tested, setTested] = useState<boolean | null>(null)
  const toggleCat = (id: string) => {
    const next = new Set(cats)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    void n.configure(true, [...next].join(','))
  }
  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-16">
      <Header title="Bildirimler" back={back} />
      <div className="px-4">
        <section className={`${tile} mt-4 p-4`}>
          <div className="flex items-center gap-3">
            {st?.enabled ? <BellRinging size={22} style={{ color: 'var(--acc)' }} /> : <BellSlash size={22} className="text-(--mute)" />}
            <div className="flex-1">
              <p className="text-[15px] font-semibold">Telefon bildirimleri</p>
              <p className="text-[12px] text-(--mute)">
                {!nativeNotify
                  ? 'Yalnızca Android uygulamasında çalışır.'
                  : st?.enabled
                    ? 'Açık · yaklaşık 15 dakikada bir kontrol edilir'
                    : 'Kapalı'}
              </p>
            </div>
            {nativeNotify && (
              <Switch on={!!st?.enabled && st.permission === 'granted'} onChange={(v) => void n.configure(v, st?.cats || 'son_dakika,sehitler,gol')} />
            )}
          </div>
          {nativeNotify && st?.permission === 'denied' && (
            <div className="mt-3 rounded-xl bg-(--surface2) p-3 text-[12.5px]">
              Bildirim izni kapalı. Açmak için telefon ayarlarından NewShit'e bildirim izni ver.
              <button onClick={() => n.openSettings()} className="mt-2 block font-semibold" style={{ color: 'var(--acc)' }}>
                Ayarları aç
              </button>
            </div>
          )}
          {st?.enabled && st.permission === 'granted' && (
            <>
              <ul className="mt-3 divide-y divide-(--line) border-t border-(--line)">
                {NOTIFY_TYPES.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <span className="flex-1">
                      <span className="block text-[14px] font-medium">{t.label}</span>
                      <span className="block text-[11.5px] text-(--mute)">{t.note}</span>
                    </span>
                    <Switch small on={cats.has(t.id)} onChange={() => toggleCat(t.id)} />
                  </li>
                ))}
              </ul>
              <button onClick={() => void n.test().then(setTested)} className="mt-2 w-full rounded-full border border-(--line) py-2 text-[13px] font-medium" style={{ color: 'var(--acc)' }}>
                {tested === null ? 'Deneme bildirimi gönder' : tested ? 'Gönderildi, bildirim çubuğuna bak' : 'Gönderilemedi: bildirim izni kapalı'}
              </button>
            </>
          )}
        </section>

        {st?.crash && (
          <section className="mt-4 rounded-2xl border border-[#DC2626]/40 p-3">
            <p className="text-[13px] font-semibold text-[#EF4444]">Uygulama son açılışlarda bir hatayla kapandı</p>
            <p className="mt-0.5 text-[11.5px] text-(--mute)">Bu kaydı kopyalayıp gönderirsen sorunu bulmak kolaylaşır.</p>
            <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-(--surface2) p-2 text-[10px] leading-snug whitespace-pre-wrap">{st.crash}</pre>
            <div className="mt-2 flex gap-2">
              <button onClick={() => void navigator.clipboard?.writeText(st.crash ?? '').catch(() => {})} className="flex-1 rounded-full border border-(--line) py-1.5 text-[12.5px] font-medium" style={{ color: 'var(--acc)' }}>
                Kopyala
              </button>
              <button onClick={n.clearCrash} className="flex-1 rounded-full border border-(--line) py-1.5 text-[12.5px] font-medium text-(--mute)">
                Sil
              </button>
            </div>
          </section>
        )}

        <h2 className="mt-6 text-[13px] font-semibold">Önemli gelişmeler</h2>
        <p className="text-[12px] text-(--mute)">Son dakika, şehit haberleri ve birçok kaynağın verdiği haberler (son 36 saat)</p>
        {items.length === 0 && <p className="mt-6 text-center text-[13px] text-(--mute)">Şu an yeni bir gelişme yok.</p>}
        <ul className="divide-y divide-(--line)">
          {items.map((a) => (
            <Row key={a.id} a={a} go={go} unread={+new Date(a.published_at) > seenBefore} />
          ))}
        </ul>
      </div>
    </div>
  )
}

function Switch({ on, onChange, small }: { on: boolean; onChange: (v: boolean) => void; small?: boolean }) {
  const w = small ? 40 : 48
  const h = small ? 24 : 28
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="relative shrink-0 rounded-full transition-colors"
      style={{ width: w, height: h, background: on ? 'var(--acc)' : 'var(--line)' }}
    >
      <motion.span
        animate={{ x: on ? w - h + 3 : 3 }}
        transition={spring}
        className="absolute top-[3px] left-0 rounded-full bg-white shadow"
        style={{ width: h - 6, height: h - 6 }}
      />
    </button>
  )
}

/* ================================================================ Super Lig */

const FORM_COLOR: Record<string, string> = { G: '#16A34A', B: '#A1A1AA', M: '#DC2626' }

function matchWhen(m: LigMatch) {
  if (m.state === 'in') return m.clock || 'Canlı'
  if (m.state === 'post') return 'MS'
  return hhmm(m.time)
}

function MatchRow({ m }: { m: LigMatch }) {
  const h = teamName(m.home)
  const a = teamName(m.away)
  const score = m.hs !== null && m.as !== null && m.state !== 'pre'
  const live = m.state === 'in'
  return (
    <li className="flex items-center gap-2 py-2.5 text-[14px]">
      <span className={`w-12 shrink-0 text-[12px] ${live ? 'font-semibold text-[#EF4444]' : 'text-(--mute)'}`}>{matchWhen(m)}</span>
      <span className="flex-1 truncate text-right font-medium">{h.team}</span>
      <span
        className={`w-14 shrink-0 rounded-lg py-0.5 text-center font-mono font-semibold tabular-nums ${score ? '' : 'text-(--mute)'}`}
        style={live ? { background: '#EF444422', color: '#EF4444' } : { background: 'var(--surface2)' }}
      >
        {score ? `${m.hs}–${m.as}` : '–'}
      </span>
      <span className="flex-1 truncate font-medium">{a.team}</span>
    </li>
  )
}

export function SporScreen({ f, go, back }: { f: Feed; go: Go; back: () => void }) {
  const { data, error } = useSuperLig()
  const [tab, setTabState] = useState<'maclar' | 'puan' | 'haber'>('maclar')
  const scroller = useRef<HTMLDivElement>(null)
  const setTab = (t: typeof tab) => {
    setTabState(t)
    scroller.current?.scrollTo({ top: 0 })
  }
  const live = data?.matches.filter((m) => m.state === 'in').length ?? 0
  const news = newestFirst(f.articles.filter((a) => a.category === 'superlig' && !a.tags.includes('diger_spor')))
  return (
    <div ref={scroller} className="no-scrollbar h-full overflow-y-auto pb-16">
      <Header
        title="Süper Lig"
        back={back}
        right={
          live > 0 ? (
            <span className="mr-2 flex items-center gap-1 text-[12px] font-semibold text-[#EF4444]">
              <span className="size-1.5 animate-pulse rounded-full bg-[#EF4444]" /> {live} canlı
            </span>
          ) : undefined
        }
      >
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-(--surface2) p-1">
          {(
            [
              ['maclar', 'Maçlar'],
              ['puan', 'Puan durumu'],
              ['haber', 'Haberler'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className="relative rounded-lg py-1.5 text-[13px] font-medium">
              {tab === k && <motion.span layoutId="spor-tab" transition={spring} className="absolute inset-0 rounded-lg bg-(--surface) shadow" />}
              <span className="relative">{l}</span>
            </button>
          ))}
        </div>
      </Header>

      <div className="px-4">
        {!data && tab !== 'haber' && (
          <p className="mt-10 text-center text-[13px] text-(--mute)">{error ? 'Maç verisi şu an alınamıyor, birazdan tekrar denenecek.' : 'Yükleniyor…'}</p>
        )}
        {data && tab === 'maclar' && <Fixtures d={data} />}
        {data && tab === 'puan' && <Table d={data} />}
        {tab === 'haber' && (
          <ul className="divide-y divide-(--line)">
            {news.length === 0 && <p className="mt-10 text-center text-[13px] text-(--mute)">Süper Lig haberi yok.</p>}
            {news.map((a) => (
              <Row key={a.id} a={a} go={go} />
            ))}
          </ul>
        )}
        {data && tab !== 'haber' && (
          <p className="mt-6 text-center text-[11px] text-(--mute)">
            Kaynak: ESPN · {timeAgo(new Date(data.fetchedAt).toISOString())} önce güncellendi{data.fallback ? ' (yedek veri)' : ''}
          </p>
        )}
      </div>
    </div>
  )
}

function Fixtures({ d }: { d: SuperLig }) {
  const days = new Map<string, LigMatch[]>()
  for (const m of d.matches) {
    const k = dayLabel(m.time)
    days.set(k, [...(days.get(k) ?? []), m])
  }
  const ref = useRef<HTMLDivElement>(null)
  // ilk acilista canli/yaklasan maclara kaydir
  const focus = featuredMatches(d, 1)[0]
  useEffect(() => {
    if (!focus) return
    ref.current?.querySelector(`[data-day="${dayLabel(focus.time)}"]`)?.scrollIntoView({ block: 'start' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (!d.matches.length) return <p className="mt-10 text-center text-[13px] text-(--mute)">Bu hafta maç yok.</p>
  return (
    <div ref={ref}>
      {[...days.entries()].map(([day, ms]) => (
        <section key={day} data-day={day} className="scroll-mt-32">
          <h3 className="mt-4 text-[12.5px] font-semibold text-(--mute)">{day}</h3>
          <ul className="divide-y divide-(--line)">
            {ms.map((m) => (
              <MatchRow key={m.id} m={m} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function Table({ d }: { d: SuperLig }) {
  return (
    <table className="mt-3 w-full text-[13px] tabular-nums">
      <thead>
        <tr className="text-[11px] text-(--mute)">
          <th className="w-6 py-1.5 text-left font-medium">#</th>
          <th className="text-left font-medium">Takım</th>
          <th className="w-7 font-medium">O</th>
          <th className="w-7 font-medium">G</th>
          <th className="w-7 font-medium">B</th>
          <th className="w-7 font-medium">M</th>
          <th className="w-9 font-medium">AV</th>
          <th className="w-8 text-right font-medium">P</th>
        </tr>
      </thead>
      <tbody>
        {d.table.map((t) => (
          <tr key={t.id || t.team} className="border-t border-(--line)">
            <td className="py-2 font-mono text-(--mute)">{t.rank}</td>
            <td className="py-2">
              <span className="block truncate font-medium">{t.team}</span>
              {t.form && (
                <span className="mt-0.5 flex gap-0.5">
                  {[...t.form].map((x, j) => (
                    <span key={j} className="size-[6px] rounded-full" style={{ background: FORM_COLOR[x] }} />
                  ))}
                </span>
              )}
            </td>
            <td className="text-center">{t.played}</td>
            <td className="text-center">{t.wins}</td>
            <td className="text-center">{t.draws}</td>
            <td className="text-center">{t.losses}</td>
            <td className="text-center">{t.gd > 0 ? `+${t.gd}` : t.gd}</td>
            <td className="text-right font-semibold">{t.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* ================================================================ Kanal ozeti */

export function DigestSheet({ f, cat, go, onClose }: { f: Feed; cat: CategoryId; go: Go; onClose: () => void }) {
  const since = Date.now() - 24 * 3_600_000
  const top = f.articles
    .filter((a) => a.category === cat && +new Date(a.published_at) > since)
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 6)
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 bg-black/40" onClick={onClose} />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={spring}
        className="pb-safe absolute inset-x-0 bottom-0 z-40 max-h-[85%] overflow-y-auto rounded-t-[1.8rem] border-t border-(--line) bg-(--surface) px-4 pt-3"
      >
        <span className="mx-auto block h-1 w-10 rounded-full bg-(--line)" />
        <div className="mt-3 flex items-center justify-between">
          <h2 className="text-[18px] font-semibold tracking-tight">{CATEGORIES[cat].label}: son 24 saat</h2>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full bg-(--surface2)" aria-label="Kapat">
            <X size={16} />
          </button>
        </div>
        {top.length === 0 && <p className="py-8 text-center text-[13px] text-(--mute)">Son 24 saatte bu kanalda haber yok.</p>}
        <ol className="mt-2 space-y-3 pb-5">
          {top.map((a, i) => (
            <li key={a.id}>
              <button onClick={() => go('detail', a.id)} className="flex gap-3 text-left">
                <span className="mt-0.5 font-mono text-[13px] font-semibold" style={{ color: 'var(--acc)' }}>
                  {i + 1}
                </span>
                <span>
                  <span className="block text-[14.5px] leading-snug font-semibold">{cleanTitle(a.title)}</span>
                  {a.summary && <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-(--mute)">{a.summary}</span>}
                  <span className="mt-0.5 block text-[11px] text-(--mute)">
                    {a.source.name}
                    {a.also_reported_by?.length ? ` +${new Set(a.also_reported_by).size} kaynak` : ''} · {timeAgo(a.published_at)} önce
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </motion.div>
    </>
  )
}

