import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Crosshair, Newspaper, Stack, Target, Translate, Warning } from '@phosphor-icons/react'
import { ARTICLES, CONFLICTS, CONFLICT_EVENTS, byPriority, fakeBody, fromLang, getArticle, timeAgo } from '../data/mock'
import { CATEGORIES, type ConflictEventType } from '../data/types'
import { WarMap, type MapTheme } from '../components/WarMap'
import type { DesignProps } from './types'

const BG = '#11140F'
const PANEL = '#171B14'
const FG = '#D9DCCF'
const DIM = '#7E8573'
const LINE = 'rgba(217,220,207,0.10)'
const ACC = '#E2552D'
const spring = { type: 'spring', stiffness: 100, damping: 20 } as const

const mapTheme: MapTheme = {
  water: '#0C0F0B',
  land: '#1C2219',
  border: '#3B4535',
  grid: '#161B13',
  front: ACC,
  marker: ['#8E9A7E', '#D9A23A', ACC],
  label: FG,
}

const TYPE: Record<ConflictEventType, string> = {
  saldiri: 'Saldırı',
  catisma: 'Çatışma',
  hava_saldirisi: 'Hava saldırısı',
  cephe: 'Cephe değişimi',
  diplomasi: 'Diplomasi',
}

export default function Cephe({ screen, articleId, go }: DesignProps) {
  return (
    <div className="relative flex h-full flex-col font-sans" style={{ background: BG, color: FG }}>
      <div className="relative min-h-0 flex-1">
        {screen === 'home' && <Home go={go} />}
        {screen === 'map' && <Dossier go={go} />}
        {screen === 'detail' && <Detail id={articleId} go={go} />}
      </div>
      {screen !== 'detail' && (
        <nav className="pb-safe grid grid-cols-3 border-t text-[10.5px] tracking-[0.12em] uppercase" style={{ borderColor: LINE, background: BG }}>
          {[
            { k: 'home', l: 'Harita', I: Crosshair },
            { k: 'map', l: 'Dosya', I: Stack },
            { k: 'news', l: 'Haberler', I: Newspaper },
          ].map(({ k, l, I }) => (
            <button key={k} onClick={() => (k === 'home' || k === 'map') && go(k)} className="flex flex-col items-center gap-1 pt-2.5" style={{ color: screen === k ? ACC : DIM }}>
              <I size={19} weight={screen === k ? 'bold' : 'regular'} />
              {l}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

function Brackets() {
  const b = 'absolute size-4 border-[#D9DCCF]/40'
  return (
    <>
      <span className={`${b} top-3 left-3 border-t border-l`} />
      <span className={`${b} top-3 right-3 border-t border-r`} />
      <span className={`${b} bottom-3 left-3 border-b border-l`} />
      <span className={`${b} right-3 bottom-3 border-r border-b`} />
    </>
  )
}

function Home({ go }: Pick<DesignProps, 'go'>) {
  const [cid, setCid] = useState(CONFLICTS[0].id)
  const [sel, setSel] = useState<string>()
  const [tab, setTab] = useState<'olay' | 'haber'>('olay')
  const c = CONFLICTS.find((x) => x.id === cid)!
  const events = CONFLICT_EVENTS.filter((e) => e.conflict_id === cid)
  const news = byPriority.filter((a) => a.category === 'savas' || a.category === 'sehitler')
  const selected = CONFLICT_EVENTS.find((e) => e.id === sel)
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="relative h-[54%] shrink-0 overflow-hidden">
        <WarMap center={c.center} span={c.span} events={CONFLICT_EVENTS} theme={mapTheme} width={390} height={460} fit="slice" selectedId={sel} onSelect={setSel} className="absolute inset-0 size-full" />
        <Brackets />
        <div className="pt-safe absolute inset-x-0 top-0 px-4">
          <div className="flex items-center gap-2 pt-2 font-mono text-[10.5px]" style={{ color: DIM }}>
            <span className="size-1.5 rounded-full breathe" style={{ background: ACC }} />
            CANLI · {c.center[1].toFixed(1)}°K {c.center[0].toFixed(1)}°D
          </div>
          <div className="no-scrollbar mt-2 -mx-4 flex gap-1.5 overflow-x-auto px-4">
            {CONFLICTS.map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  setCid(x.id)
                  setSel(undefined)
                }}
                className="shrink-0 rounded-md border px-2.5 py-1 text-[12px] backdrop-blur active:scale-95"
                style={{ borderColor: x.id === cid ? ACC : LINE, background: x.id === cid ? 'rgba(226,85,45,0.16)' : 'rgba(17,20,15,0.6)', color: x.id === cid ? '#fff' : FG }}
              >
                {x.name}
              </button>
            ))}
          </div>
        </div>
        {selected && (
          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={spring}
            className="absolute inset-x-4 bottom-4 rounded-lg border p-3 backdrop-blur-md"
            style={{ borderColor: LINE, background: 'rgba(23,27,20,0.85)' }}
            onClick={() => selected.article_id && go('detail', selected.article_id)}
          >
            <p className="font-mono text-[10px] tracking-wider uppercase" style={{ color: mapTheme.marker[selected.severity - 1] }}>
              {TYPE[selected.type]} · {selected.place}
            </p>
            <p className="mt-0.5 text-[14px] font-medium">{selected.title}</p>
          </motion.div>
        )}
      </div>

      <div className="relative -mt-3 flex min-h-0 flex-1 flex-col rounded-t-2xl border-t" style={{ background: PANEL, borderColor: LINE }}>
        <span className="mx-auto mt-2 h-1 w-9 rounded-full bg-white/15" />
        <div className="flex items-end justify-between px-4 pt-2">
          <div>
            <h1 className="text-[21px] font-semibold tracking-tight">{c.name}</h1>
            <p className="text-[12px]" style={{ color: DIM }}>
              Son 12 saatte {events.length} olay · durum: <span style={{ color: c.status === 'aktif' ? ACC : '#D9A23A' }}>{c.status}</span>
            </p>
          </div>
          <div className="flex rounded-md border p-0.5 text-[12px]" style={{ borderColor: LINE }}>
            {(['olay', 'haber'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className="relative rounded px-2.5 py-1 capitalize">
                {tab === t && <motion.span layoutId="cephe-tab" transition={spring} className="absolute inset-0 rounded bg-white/10" />}
                <span className="relative">{t === 'olay' ? 'Olaylar' : 'Haberler'}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="no-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto">
          {tab === 'olay' &&
            events.map((e) => (
              <button
                key={e.id}
                onClick={() => setSel(e.id)}
                className="flex w-full items-start gap-3 border-t px-4 py-3 text-left"
                style={{ borderColor: LINE, background: sel === e.id ? 'rgba(226,85,45,0.07)' : undefined }}
              >
                <Target size={18} weight="duotone" style={{ color: mapTheme.marker[e.severity - 1] }} className="mt-0.5 shrink-0" />
                <span className="flex-1">
                  <span className="block text-[14.5px] leading-snug font-medium">{e.title}</span>
                  <span className="font-mono text-[10.5px]" style={{ color: DIM }}>
                    {TYPE[e.type].toLocaleUpperCase('tr')} · {e.place.toLocaleUpperCase('tr')}
                  </span>
                </span>
                <span className="font-mono text-[11px] tabular-nums" style={{ color: DIM }}>
                  {timeAgo(e.occurred_at)}
                </span>
              </button>
            ))}
          {tab === 'haber' &&
            news.map((a) => (
              <button key={a.id} onClick={() => go('detail', a.id)} className="flex w-full gap-3 border-t px-4 py-3 text-left" style={{ borderColor: LINE }}>
                {a.category === 'sehitler' ? <Warning size={18} className="mt-0.5 shrink-0" style={{ color: ACC }} /> : <Newspaper size={18} className="mt-0.5 shrink-0" style={{ color: DIM }} />}
                <span className="flex-1">
                  <span className="block text-[14.5px] leading-snug font-medium">{a.title}</span>
                  <span className="text-[11.5px]" style={{ color: DIM }}>
                    {a.source.name} · {timeAgo(a.published_at)}
                    {a.translated && ` · ${a.lang_original.toUpperCase()}→TR`}
                  </span>
                </span>
              </button>
            ))}
        </div>
      </div>
    </div>
  )
}

function Dossier({ go }: Pick<DesignProps, 'go'>) {
  const days = [3, 5, 4, 7, 6, 9, 5]
  const max = Math.max(...days)
  const dayNames = ['Cum', 'Cmt', 'Paz', 'Pzt', 'Sal', 'Çar', 'Per']
  return (
    <div className="no-scrollbar absolute inset-0 overflow-y-auto">
      <div className="pt-safe px-4 pt-4">
        <p className="font-mono text-[10.5px] tracking-[0.16em]" style={{ color: DIM }}>
          BÖLGE DOSYALARI
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Haftalık durum</h1>
      </div>
      <div className="mx-4 mt-4 rounded-xl border p-4" style={{ borderColor: LINE, background: PANEL }}>
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] font-medium">Kayıtlı olay / gün</p>
          <p className="font-mono text-[11px]" style={{ color: DIM }}>
            7 gün · toplam {days.reduce((a, b) => a + b, 0)}
          </p>
        </div>
        <div className="mt-4 grid h-28 grid-cols-7 items-end gap-2">
          {days.map((d, i) => (
            <div key={i} className="flex h-full flex-col justify-end">
              <motion.div
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ ...spring, delay: i * 0.05 }}
                style={{ height: `${(d / max) * 100}%`, background: i === days.length - 1 ? ACC : 'rgba(217,220,207,0.18)', transformOrigin: 'bottom' }}
                className="rounded-sm"
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-2 text-center font-mono text-[9.5px]" style={{ color: DIM }}>
          {dayNames.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
      </div>
      <ul className="mt-4 space-y-3 px-4 pb-8">
        {CONFLICTS.map((c) => {
          const ev = CONFLICT_EVENTS.filter((e) => e.conflict_id === c.id)
          const latest = ev[0]
          return (
            <li key={c.id} className="overflow-hidden rounded-xl border" style={{ borderColor: LINE, background: PANEL }}>
              <div className="grid grid-cols-[112px_1fr]">
                <WarMap center={c.center} span={c.span * 1.3} events={ev} theme={mapTheme} width={112} height={112} showLabels={false} className="block size-[112px]" />
                <div className="p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[15px] font-semibold">{c.name}</p>
                    <span className="rounded px-1.5 py-0.5 font-mono text-[9.5px] uppercase" style={{ background: c.status === 'aktif' ? 'rgba(226,85,45,0.16)' : 'rgba(217,162,58,0.16)', color: c.status === 'aktif' ? ACC : '#D9A23A' }}>
                      {c.status}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10.5px]" style={{ color: DIM }}>
                    {ev.length} olay · son {latest ? timeAgo(latest.occurred_at) : '-'}
                  </p>
                  {latest && (
                    <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug" onClick={() => latest.article_id && go('detail', latest.article_id)}>
                      {latest.title}
                    </p>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Detail({ id, go }: { id?: string; go: DesignProps['go'] }) {
  const a = getArticle(id)
  const evt = CONFLICT_EVENTS.find((e) => e.article_id === a.id)
  const conflict = CONFLICTS.find((c) => c.id === (a.geo?.conflict_id ?? evt?.conflict_id))
  return (
    <div className="no-scrollbar absolute inset-0 overflow-y-auto">
      <div className="relative h-56">
        {a.geo ? (
          <WarMap center={[a.geo.lng, a.geo.lat]} span={conflict ? conflict.span * 0.7 : 10} events={evt ? [evt] : []} theme={mapTheme} width={390} height={224} fit="slice" className="absolute inset-0 size-full" />
        ) : a.image_url ? (
          <img src={a.image_url} alt="" className="absolute inset-0 size-full object-cover opacity-70" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#11140F]" />
        <Brackets />
        <button onClick={() => go('home')} className="pt-safe absolute top-0 left-4 mt-2 grid size-10 place-items-center rounded-md border backdrop-blur" style={{ borderColor: LINE, background: 'rgba(17,20,15,0.6)' }} aria-label="Geri">
          <ArrowLeft size={18} />
        </button>
      </div>
      <article className="px-4 pb-12">
        <p className="font-mono text-[10.5px] tracking-[0.14em] uppercase" style={{ color: ACC }}>
          {CATEGORIES[a.category].label}
          {a.geo && ` · ${a.geo.place}`}
        </p>
        <h1 className="mt-2 text-[25px] leading-[1.16] font-semibold tracking-tight">{a.title}</h1>
        <p className="mt-2 text-[12px]" style={{ color: DIM }}>
          {a.source.name} · {timeAgo(a.published_at)} önce
        </p>
        {a.translated && (
          <div className="mt-4 rounded-lg border p-3 text-[12.5px] leading-relaxed" style={{ borderColor: LINE, background: PANEL }}>
            <p className="flex items-center gap-1.5 font-medium">
              <Translate size={14} style={{ color: ACC }} /> {fromLang(a.lang_original)} çevrildi
            </p>
            <p className="mt-1" style={{ color: DIM }}>
              {a.title_original}
            </p>
          </div>
        )}
        <div className="mt-5 space-y-4 text-[16px] leading-[1.7]" style={{ color: '#C4C8B9' }}>
          {fakeBody(a).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <h3 className="mt-8 font-mono text-[10.5px] tracking-[0.16em]" style={{ color: DIM }}>
          AYNI BÖLGEDEN
        </h3>
        {ARTICLES.filter((x) => x.category === 'savas' && x.id !== a.id)
          .slice(0, 3)
          .map((x) => (
            <button key={x.id} onClick={() => go('detail', x.id)} className="block w-full border-b py-3 text-left text-[14px] leading-snug" style={{ borderColor: LINE }}>
              {x.title}
            </button>
          ))}
      </article>
    </div>
  )
}
