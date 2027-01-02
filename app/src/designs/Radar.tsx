import { useEffect, useState } from 'react'
import { ArrowLeft, Broadcast, Crosshair, ListBullets, MagnifyingGlass, ChartLineUp } from '@phosphor-icons/react'
import { ARTICLES, BRIEF_STATS, CONFLICTS, CONFLICT_EVENTS, MARKETS, byPriority, fakeBody, fromLang, getArticle, timeAgo } from '../data/mock'
import { CATEGORIES, type CategoryId, type ConflictEventType } from '../data/types'
import { WarMap, type MapTheme } from '../components/WarMap'
import type { DesignProps } from './types'

const BG = '#0E0F0C'
const FG = '#E8E6DF'
const DIM = '#7C7B72'
const LINE = 'rgba(232,230,223,0.09)'
const AMBER = '#E0A526'
const UP = '#7FB685'
const DOWN = '#D9705A'

const mapTheme: MapTheme = {
  water: '#0B0C0A',
  land: '#1A1C17',
  border: '#3A3D33',
  grid: '#151712',
  front: AMBER,
  marker: ['#8C8B7E', '#D08A3A', DOWN],
  label: '#CFCDC4',
}

const TYPE_LABEL: Record<ConflictEventType, string> = {
  saldiri: 'SALDIRI',
  catisma: 'ÇATIŞMA',
  hava_saldirisi: 'HAVA',
  cephe: 'CEPHE',
  diplomasi: 'DİPLO',
}

export default function Radar({ screen, articleId, go }: DesignProps) {
  return (
    <div className="flex h-full flex-col font-sans" style={{ background: BG, color: FG }}>
      <TopBar />
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {screen === 'home' && <Home go={go} />}
        {screen === 'map' && <MapScreen go={go} />}
        {screen === 'detail' && <Detail id={articleId} go={go} />}
      </div>
      <nav className="pb-safe grid grid-cols-4 border-t font-mono text-[10px] tracking-wider" style={{ borderColor: LINE }}>
        {[
          { k: 'home', l: 'AKIŞ', I: ListBullets },
          { k: 'map', l: 'CEPHE', I: Crosshair },
          { k: 'mkt', l: 'PİYASA', I: ChartLineUp },
          { k: 'q', l: 'ARA', I: MagnifyingGlass },
        ].map(({ k, l, I }) => {
          const on = screen === k || (screen === 'detail' && k === 'home')
          return (
            <button key={k} onClick={() => (k === 'home' || k === 'map') && go(k)} className="flex flex-col items-center gap-1 pt-2.5" style={{ color: on ? AMBER : DIM }}>
              <I size={18} weight={on ? 'bold' : 'regular'} />
              {l}
            </button>
          )
        })}
      </nav>
    </div>
  )
}

function Clock() {
  const [t, setT] = useState(() => new Date())
  useEffect(() => {
    const i = setInterval(() => setT(new Date()), 1000)
    return () => clearInterval(i)
  }, [])
  return <span className="tabular-nums">{t.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul' })} TRT</span>
}

function TopBar() {
  return (
    <header className="pt-safe border-b font-mono text-[10.5px]" style={{ borderColor: LINE }}>
      <div className="flex items-center gap-2 px-4 pt-2 pb-2">
        <span className="size-1.5 rounded-full breathe" style={{ background: AMBER }} />
        <span className="font-semibold tracking-[0.18em]" style={{ color: FG }}>
          NEWSHIT/RADAR
        </span>
        <span className="ml-auto" style={{ color: DIM }}>
          <Clock />
        </span>
      </div>
      <div className="overflow-hidden border-t py-1.5" style={{ borderColor: LINE }}>
        <div className="marquee flex w-max gap-6 whitespace-nowrap px-4">
          {[...MARKETS, ...MARKETS].map((m, i) => (
            <span key={i} className="tabular-nums">
              <span style={{ color: DIM }}>{m.sym}</span> <span>{m.val}</span>{' '}
              <span style={{ color: m.chg >= 0 ? UP : DOWN }}>
                {m.chg >= 0 ? '▲' : '▼'}
                {Math.abs(m.chg).toFixed(2)}%
              </span>
            </span>
          ))}
        </div>
      </div>
    </header>
  )
}

function Home({ go }: Pick<DesignProps, 'go'>) {
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const counts = ARTICLES.reduce<Record<string, number>>((acc, a) => ((acc[a.category] = (acc[a.category] ?? 0) + 1), acc), {})
  const list = cat === 'all' ? byPriority : byPriority.filter((a) => a.category === cat)
  const cats: (CategoryId | 'all')[] = ['all', 'savas', 'sehitler', 'turkiye', 'siyaset', 'ekonomi_tr', 'ekonomi_global', 'yapay_zeka', 'teknoloji', 'superlig']
  return (
    <>
      <button onClick={() => go('map')} className="relative block w-full border-b text-left" style={{ borderColor: LINE }}>
        <WarMap center={[36, 40]} span={46} events={CONFLICT_EVENTS} theme={mapTheme} height={170} showLabels={false} showFront={false} className="block w-full" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#0E0F0C] to-transparent px-4 pt-8 pb-2 font-mono text-[10.5px]">
          <span>
            <span style={{ color: AMBER }}>{CONFLICT_EVENTS.length}</span> OLAY / 12S · {CONFLICTS.length} BÖLGE
          </span>
          <span style={{ color: DIM }}>HARİTA →</span>
        </div>
      </button>

      <div className="grid grid-cols-4 border-b font-mono" style={{ borderColor: LINE }}>
        {[
          ['HABER', BRIEF_STATS.articles],
          ['KAYNAK', BRIEF_STATS.sources],
          ['ÇEVİRİ', BRIEF_STATS.translated],
          ['FLAŞ', BRIEF_STATS.breaking],
        ].map(([l, v], i) => (
          <div key={l} className="px-4 py-2.5" style={{ borderLeft: i ? `1px solid ${LINE}` : undefined }}>
            <div className="text-[9.5px] tracking-wider" style={{ color: DIM }}>
              {l}
            </div>
            <div className="text-[17px] tabular-nums" style={{ color: l === 'FLAŞ' ? DOWN : FG }}>
              {v}
            </div>
          </div>
        ))}
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b px-4 py-2 font-mono text-[10.5px]" style={{ borderColor: LINE }}>
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className="shrink-0 rounded-[3px] px-2 py-1 tracking-wide"
            style={{ background: cat === c ? AMBER : 'rgba(232,230,223,0.05)', color: cat === c ? BG : FG }}
          >
            {c === 'all' ? 'TÜMÜ' : CATEGORIES[c].short.toLocaleUpperCase('tr')}{' '}
            <span style={{ opacity: 0.6 }}>{c === 'all' ? ARTICLES.length : counts[c] ?? 0}</span>
          </button>
        ))}
      </div>

      <ul>
        {list.map((a, i) => (
          <li key={a.id} className="rise flex gap-3 border-b px-4 py-3 active:bg-white/[0.03]" style={{ borderColor: LINE, ['--i' as string]: i }} onClick={() => go('detail', a.id)}>
            <div className="w-8 shrink-0 pt-0.5 font-mono">
              <div className="text-[15px] leading-none tabular-nums" style={{ color: a.priority >= 90 ? AMBER : FG }}>
                {a.priority}
              </div>
              <div className="mt-1.5 h-[3px] w-full rounded-full" style={{ background: 'rgba(232,230,223,0.08)' }}>
                <div className="h-full rounded-full" style={{ width: `${a.priority}%`, background: a.priority >= 90 ? AMBER : DIM }} />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-wide" style={{ color: DIM }}>
                {a.breaking && (
                  <span className="rounded-[2px] px-1 py-px text-[9px] font-semibold" style={{ background: DOWN, color: BG }}>
                    FLAŞ
                  </span>
                )}
                <span style={{ color: FG }}>{CATEGORIES[a.category].short.toLocaleUpperCase('tr')}</span>
                <span>{timeAgo(a.published_at)}</span>
                <span className="truncate">{a.source.name.toLocaleUpperCase('tr')}</span>
                {a.translated && <span style={{ color: AMBER }}>{a.lang_original.toUpperCase()}→TR</span>}
              </div>
              <p className="mt-1 text-[14.5px] leading-snug font-medium">{a.title}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

function MapScreen({ go }: Pick<DesignProps, 'go'>) {
  const [cid, setCid] = useState(CONFLICTS[0].id)
  const [sel, setSel] = useState<string>()
  const c = CONFLICTS.find((x) => x.id === cid)!
  const events = CONFLICT_EVENTS.filter((e) => e.conflict_id === cid)
  return (
    <>
      <div className="grid grid-cols-4 border-b font-mono text-[10px]" style={{ borderColor: LINE }}>
        {CONFLICTS.map((x, i) => (
          <button
            key={x.id}
            onClick={() => setCid(x.id)}
            className="truncate px-2 py-2.5 tracking-wide"
            style={{ borderLeft: i ? `1px solid ${LINE}` : undefined, color: x.id === cid ? AMBER : DIM, background: x.id === cid ? 'rgba(224,165,38,0.06)' : undefined }}
          >
            {x.name.toLocaleUpperCase('tr')}
          </button>
        ))}
      </div>
      <div className="relative border-b" style={{ borderColor: LINE }}>
        <WarMap center={c.center} span={c.span} events={CONFLICT_EVENTS} theme={{ ...mapTheme, grid: '#1d2019' }} height={400} selectedId={sel} onSelect={setSel} className="block w-full" />
        <div className="absolute top-2 left-3 font-mono text-[10px] leading-relaxed" style={{ color: DIM }}>
          <div>
            DURUM: <span style={{ color: c.status === 'aktif' ? DOWN : AMBER }}>{c.status.toLocaleUpperCase('tr')}</span>
          </div>
          <div>
            MERKEZ: {c.center[1].toFixed(2)}N {c.center[0].toFixed(2)}E
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[52px_64px_1fr_28px] border-b px-4 py-1.5 font-mono text-[9.5px] tracking-wider" style={{ borderColor: LINE, color: DIM }}>
        <span>ZAMAN</span>
        <span>TÜR</span>
        <span>YER / OLAY</span>
        <span className="text-right">SV</span>
      </div>
      {events.map((e) => (
        <button
          key={e.id}
          onClick={() => (e.article_id ? go('detail', e.article_id) : setSel(e.id))}
          className="grid w-full grid-cols-[52px_64px_1fr_28px] items-start border-b px-4 py-2.5 text-left"
          style={{ borderColor: LINE, background: sel === e.id ? 'rgba(224,165,38,0.07)' : undefined }}
        >
          <span className="font-mono text-[11px] tabular-nums" style={{ color: DIM }}>
            {timeAgo(e.occurred_at)}
          </span>
          <span className="font-mono text-[10.5px]" style={{ color: e.type === 'diplomasi' ? UP : AMBER }}>
            {TYPE_LABEL[e.type]}
          </span>
          <span>
            <span className="block text-[13.5px] leading-snug">{e.title}</span>
            <span className="font-mono text-[10px]" style={{ color: DIM }}>
              {e.place.toLocaleUpperCase('tr')}
            </span>
          </span>
          <span className="text-right font-mono text-[11px]" style={{ color: mapTheme.marker[e.severity - 1] }}>
            {'■'.repeat(e.severity)}
          </span>
        </button>
      ))}
    </>
  )
}

function Detail({ id, go }: { id?: string; go: DesignProps['go'] }) {
  const a = getArticle(id)
  const rows: [string, string][] = [
    ['KAYNAK', `${a.source.name} · ${a.source.kind.toUpperCase()}`],
    ['DİL', a.translated ? `${a.lang_original.toUpperCase()} → TR (${fromLang(a.lang_original)} çeviri)` : 'TR'],
    ['ÖNCELİK', `${a.priority}/100`],
    ['ETİKET', a.tags.join(', ')],
    ['ZAMAN', `${timeAgo(a.published_at)} önce`],
  ]
  return (
    <article className="pb-10">
      <button onClick={() => go('home')} className="flex items-center gap-2 px-4 py-3 font-mono text-[11px]" style={{ color: DIM }}>
        <ArrowLeft size={14} /> AKIŞ
      </button>
      <div className="px-4">
        <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-wider">
          {a.breaking && (
            <span className="rounded-[2px] px-1 py-px font-semibold" style={{ background: DOWN, color: BG }}>
              FLAŞ
            </span>
          )}
          <span style={{ color: AMBER }}>{CATEGORIES[a.category].label.toLocaleUpperCase('tr')}</span>
        </div>
        <h1 className="mt-2 text-[24px] leading-[1.18] font-semibold tracking-tight">{a.title}</h1>
      </div>
      <dl className="mt-4 border-y font-mono text-[11px]" style={{ borderColor: LINE }}>
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[76px_1fr] border-b px-4 py-1.5 last:border-b-0" style={{ borderColor: LINE }}>
            <dt style={{ color: DIM }}>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {a.translated && a.title_original && (
        <div className="mx-4 mt-4 border-l-2 pl-3 font-mono text-[11.5px] leading-relaxed" style={{ borderColor: AMBER, color: DIM }}>
          <Broadcast size={12} className="mr-1 inline" />
          ORİJİNAL: <span style={{ color: FG }}>{a.title_original}</span>
        </div>
      )}
      <div className="mt-4 space-y-3.5 px-4 text-[15.5px] leading-[1.65]" style={{ color: '#D4D2CA' }}>
        {fakeBody(a).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <div className="mt-6 px-4">
        <button className="w-full rounded-[3px] py-2.5 font-mono text-[11.5px] font-semibold tracking-wider active:scale-[0.99]" style={{ background: AMBER, color: BG }}>
          KAYNAĞA GİT ↗
        </button>
      </div>
    </article>
  )
}
