import { Fragment, useState } from 'react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import { ARTICLES, BRIEF_STATS, CONFLICTS, CONFLICT_EVENTS, byPriority, fakeBody, fromLang, getArticle, timeAgo } from '../data/mock'
import { CATEGORIES } from '../data/types'
import { WarMap, type MapTheme } from '../components/WarMap'
import type { DesignProps } from './types'

const BG = '#FAFAF7'
const INK = '#111111'
const MUTE = '#76766F'
const HI = '#E8D547'
const RULE = '#E3E2DC'

const mapTheme: MapTheme = {
  water: '#EDEDE8',
  land: '#FFFFFF',
  border: '#9A9A92',
  front: INK,
  marker: ['#9A9A92', '#C9A400', INK],
  label: INK,
  labelFont: 'Bricolage Grotesque Variable, sans-serif',
}

/** Parantez icindeki orijinal terimleri isaretler: "drone" gibi */
function Terms({ text }: { text: string }) {
  const parts = text.split(/(\([^)]+\))/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('(') ? (
          <span key={i} className="whitespace-nowrap" style={{ background: `linear-gradient(transparent 58%, ${HI} 58%)` }}>
            {p}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })

export default function Ozet({ screen, articleId, go }: DesignProps) {
  return (
    <div className="flex h-full flex-col font-display" style={{ background: BG, color: INK }}>
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {screen === 'home' && <Home go={go} />}
        {screen === 'map' && <MapScreen go={go} />}
        {screen === 'detail' && <Detail id={articleId} go={go} />}
      </div>
      {screen !== 'detail' && (
        <nav className="pb-safe flex gap-6 border-t px-5 pt-3 text-[14px]" style={{ borderColor: RULE }}>
          {[
            ['home', 'Özet'],
            ['map', 'Harita'],
            ['all', 'Tüm haberler'],
          ].map(([k, l]) => (
            <button key={k} onClick={() => (k === 'home' || k === 'map') && go(k)} className="pb-1" style={{ color: screen === k ? INK : MUTE, fontWeight: screen === k ? 650 : 400 }}>
              {screen === k && <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ background: HI, outline: `1px solid ${INK}` }} />}
              {l}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

function Home({ go }: Pick<DesignProps, 'go'>) {
  const top = byPriority.slice(0, 5)
  const timeline = [...ARTICLES].sort((a, b) => +new Date(b.published_at) - +new Date(a.published_at))
  let lastHour = ''
  return (
    <div className="pt-safe px-5">
      <header className="pt-4">
        <p className="text-[13px]" style={{ color: MUTE }}>
          {new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }).format(new Date())} · {hhmm(new Date().toISOString())} itibarıyla
        </p>
        <h1 className="mt-1 text-[40px] leading-[0.95] font-bold tracking-[-0.03em]">
          Bugün, <span style={{ background: `linear-gradient(transparent 60%, ${HI} 60%)` }}>5 dakikada.</span>
        </h1>
      </header>

      <div className="mt-6 grid grid-cols-[1.3fr_1fr_1fr] border-y py-4" style={{ borderColor: INK }}>
        <Stat n={BRIEF_STATS.articles} l="haber tarandı" />
        <Stat n={BRIEF_STATS.translated} l="çevrildi" />
        <Stat n={top.length} l="önemli" />
      </div>

      <ol className="mt-2">
        {top.map((a, i) => (
          <li key={a.id} onClick={() => go('detail', a.id)} className="rise grid grid-cols-[34px_1fr] border-b py-4" style={{ borderColor: RULE, ['--i' as string]: i }}>
            <span className="text-[22px] leading-none font-bold tabular-nums">{i + 1}</span>
            <div>
              <p className="text-[11.5px] font-semibold tracking-[0.08em] uppercase" style={{ color: MUTE }}>
                {CATEGORIES[a.category].label}
              </p>
              <h2 className="mt-1 text-[19px] leading-[1.2] font-semibold tracking-tight">{a.title}</h2>
              <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: '#3A3A36' }}>
                <Terms text={a.summary} />
              </p>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-10 text-[13px] font-semibold tracking-[0.1em] uppercase">Saat saat</h3>
      <div className="relative mt-3 pb-10">
        <span className="absolute top-1 bottom-10 left-[46px] w-px" style={{ background: INK }} />
        {timeline.map((a) => {
          const h = hhmm(a.published_at).slice(0, 2)
          const showHour = h !== lastHour
          lastHour = h
          return (
            <div key={a.id}>
              {showHour && (
                <div className="relative mt-4 mb-2 flex items-center">
                  <span className="w-[38px] text-[13px] font-bold tabular-nums">{h}:00</span>
                  <span className="absolute left-[42px] size-[9px] rounded-full border" style={{ background: HI, borderColor: INK }} />
                </div>
              )}
              <button onClick={() => go('detail', a.id)} className="grid w-full grid-cols-[38px_1fr] gap-4 py-2 text-left">
                <span className="pt-0.5 text-[11.5px] tabular-nums" style={{ color: MUTE }}>
                  {hhmm(a.published_at)}
                </span>
                <span className="pl-1">
                  <span className="block text-[15px] leading-snug font-medium">{a.title}</span>
                  <span className="text-[11.5px]" style={{ color: MUTE }}>
                    {a.source.name}
                    {a.translated && ` · ${a.lang_original.toUpperCase()}→TR`}
                  </span>
                </span>
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div>
      <p className="text-[30px] leading-none font-bold tracking-tight tabular-nums">{n}</p>
      <p className="mt-1 text-[12px]" style={{ color: MUTE }}>
        {l}
      </p>
    </div>
  )
}

function MapScreen({ go }: Pick<DesignProps, 'go'>) {
  const [cid, setCid] = useState(CONFLICTS[0].id)
  const c = CONFLICTS.find((x) => x.id === cid)!
  const events = CONFLICT_EVENTS.filter((e) => e.conflict_id === cid)
  return (
    <div className="pt-safe">
      <div className="px-5 pt-4">
        <h1 className="text-[40px] leading-[0.95] font-bold tracking-[-0.03em]">Cephe</h1>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
          {CONFLICTS.map((x) => (
            <button key={x.id} onClick={() => setCid(x.id)} style={{ color: x.id === cid ? INK : MUTE, fontWeight: x.id === cid ? 650 : 400, background: x.id === cid ? `linear-gradient(transparent 60%, ${HI} 60%)` : undefined }}>
              {x.name}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 border-y" style={{ borderColor: INK }}>
        <WarMap center={c.center} span={c.span} events={CONFLICT_EVENTS} theme={mapTheme} height={360} className="block w-full" />
      </div>
      <ol className="px-5 pb-8">
        {events.map((e) => (
          <li key={e.id} onClick={() => e.article_id && go('detail', e.article_id)} className="flex items-baseline gap-4 border-b py-3.5" style={{ borderColor: RULE }}>
            <span className="w-10 shrink-0 text-[12px] tabular-nums" style={{ color: MUTE }}>
              {hhmm(e.occurred_at)}
            </span>
            <span className="flex-1">
              <span className="block text-[16px] leading-snug font-medium">{e.title}</span>
              <span className="text-[12px]" style={{ color: MUTE }}>
                {e.place}
              </span>
            </span>
            {e.article_id && <ArrowRight size={15} />}
            {!e.article_id && <span className="w-[15px]" aria-hidden />}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Detail({ id, go }: { id?: string; go: DesignProps['go'] }) {
  const a = getArticle(id)
  return (
    <article className="pt-safe px-5 pb-12">
      <button onClick={() => go('home')} className="flex items-center gap-2 pt-3 text-[14px]">
        <ArrowLeft size={16} /> Özet
      </button>
      <p className="mt-6 text-[12px] font-semibold tracking-[0.1em] uppercase" style={{ color: MUTE }}>
        {CATEGORIES[a.category].label} · {timeAgo(a.published_at)} önce
      </p>
      <h1 className="mt-2 text-[32px] leading-[1.02] font-bold tracking-[-0.025em]">{a.title}</h1>
      {a.translated && (
        <div className="mt-5 border-y py-3 text-[13px] leading-relaxed" style={{ borderColor: INK }}>
          <p>
            <span className="font-semibold">{fromLang(a.lang_original)} çevrildi.</span> Özel isimler korunur;{' '}
            <span style={{ background: `linear-gradient(transparent 58%, ${HI} 58%)` }}>(sarı)</span> ile işaretli ifadeler terimin aslıdır.
          </p>
          <p className="mt-1.5" style={{ color: MUTE }}>
            Orijinal: {a.title_original}
          </p>
        </div>
      )}
      {a.image_url && <img src={a.image_url} alt="" className="mt-5 aspect-[3/2] w-full object-cover grayscale" />}
      <div className="mt-5 space-y-4 text-[17px] leading-[1.6]">
        {fakeBody(a).map((p, i) => (
          <p key={i}>
            <Terms text={p} />
          </p>
        ))}
      </div>
      <p className="mt-8 border-t pt-3 text-[13px]" style={{ borderColor: INK }}>
        Kaynak: <span className="font-semibold">{a.source.name}</span> <ArrowRight size={12} className="inline" />
      </p>
    </article>
  )
}
