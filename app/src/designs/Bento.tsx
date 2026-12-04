import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, Bell, BookmarkSimple, Cpu, Flag, GlobeSimple, House, MapPin, SoccerBall, Translate } from '@phosphor-icons/react'
import { ARTICLES, CONFLICTS, CONFLICT_EVENTS, MARKETS, STANDINGS, byCategory, byPriority, fakeBody, fromLang, getArticle, timeAgo } from '../data/mock'
import { CATEGORIES } from '../data/types'
import { WarMap, type MapTheme } from '../components/WarMap'
import type { DesignProps } from './types'

const BG = '#F4F4F2'
const INK = '#18181B'
const ACC = '#E4572E'
const tile = 'rounded-[1.75rem] bg-white border border-zinc-200/60 shadow-[0_20px_40px_-18px_rgba(24,24,27,0.08)]'
const spring = { type: 'spring', stiffness: 100, damping: 20 } as const

const mapTheme: MapTheme = {
  water: '#EEF0F1',
  land: '#FFFFFF',
  border: '#D4D4D8',
  front: ACC,
  marker: ['#A1A1AA', '#F59E0B', ACC],
  label: INK,
}

export default function Bento({ screen, articleId, go }: DesignProps) {
  return (
    <div className="relative h-full font-sans" style={{ background: BG, color: INK }}>
      <div className="no-scrollbar h-full overflow-y-auto pb-28">
        {screen === 'home' && <Home go={go} />}
        {screen === 'map' && <MapScreen go={go} />}
        {screen === 'detail' && <Detail id={articleId} go={go} />}
      </div>
      {screen !== 'detail' && (
        <nav className="pb-safe absolute inset-x-0 bottom-0 flex justify-center">
          <div className="mb-2 flex items-center gap-1 rounded-[1.4rem] bg-zinc-900 p-1.5 text-white shadow-[0_18px_40px_-12px_rgba(24,24,27,0.45)]">
            {[
              { k: 'home', I: House, l: 'Pano' },
              { k: 'map', I: GlobeSimple, l: 'Cephe' },
              { k: 'saved', I: BookmarkSimple, l: 'Kayıt' },
            ].map(({ k, I, l }) => (
              <button key={k} onClick={() => (k === 'home' || k === 'map') && go(k)} className="relative flex h-11 items-center gap-2 rounded-2xl px-4 text-[13px] active:scale-95">
                {screen === k && <motion.span layoutId="bento-nav" transition={spring} className="absolute inset-0 rounded-2xl bg-white/12" />}
                <I size={19} weight={screen === k ? 'fill' : 'regular'} className="relative" />
                {screen === k && <span className="relative font-medium">{l}</span>}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

function Home({ go }: Pick<DesignProps, 'go'>) {
  const lead = byPriority.find((a) => a.image_url)!
  const martyr = byCategory('sehitler')[0]
  const ai = [...byCategory('yapay_zeka'), ...byCategory('teknoloji')].slice(0, 3)
  const rest = byPriority.filter((a) => a.id !== lead.id && a.category !== 'sehitler').slice(0, 6)
  return (
    <div className="pt-safe px-4">
      <header className="flex items-center justify-between pt-3 pb-4">
        <div>
          <p className="text-[12.5px] text-zinc-500">{new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</p>
          <h1 className="text-[26px] font-semibold tracking-tight">Günün panosu</h1>
        </div>
        <button className="relative grid size-11 place-items-center rounded-full bg-white border border-zinc-200/70" aria-label="Bildirimler">
          <Bell size={20} />
          <span className="absolute top-2.5 right-3 size-2 rounded-full" style={{ background: ACC }} />
        </button>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <motion.button layout onClick={() => go('detail', lead.id)} className={`${tile} rise col-span-2 overflow-hidden text-left`}>
          <div className="relative">
            <img src={lead.image_url} alt="" className="aspect-[16/9] w-full object-cover" />
            <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium backdrop-blur">{CATEGORIES[lead.category].label}</span>
          </div>
          <div className="p-4">
            <h2 className="text-[19px] leading-snug font-semibold tracking-tight">{lead.title}</h2>
            <p className="mt-1.5 text-[12px] text-zinc-500">
              {lead.source.name} · {timeAgo(lead.published_at)} {lead.translated && <span>· {lead.lang_original.toUpperCase()} → TR</span>}
            </p>
          </div>
        </motion.button>

        <button onClick={() => go('map')} className={`${tile} rise row-span-2 overflow-hidden text-left`} style={{ ['--i' as string]: 1 }}>
          <div className="flex items-center justify-between px-4 pt-4">
            <span className="text-[12px] font-medium text-zinc-500">Cephe</span>
            <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: ACC }}>
              <span className="size-1.5 rounded-full breathe" style={{ background: ACC }} /> Canlı
            </span>
          </div>
          <WarMap center={[36, 39]} span={40} events={CONFLICT_EVENTS} theme={mapTheme} width={200} height={220} showLabels={false} showFront={false} className="mt-1 block w-full" />
          <div className="px-4 pb-4">
            <p className="font-mono text-[26px] leading-none font-medium tabular-nums">{CONFLICT_EVENTS.length}</p>
            <p className="mt-1 text-[11.5px] text-zinc-500">olay, {CONFLICTS.length} bölge</p>
          </div>
        </button>

        <div className={`${tile} rise p-4`} style={{ ['--i' as string]: 2 }}>
          <p className="text-[12px] font-medium text-zinc-500">Piyasa</p>
          <ul className="mt-2 space-y-1.5">
            {MARKETS.slice(0, 4).map((m) => (
              <li key={m.sym} className="flex items-baseline justify-between text-[12px]">
                <span className="text-zinc-600">{m.sym}</span>
                <span className="font-mono tabular-nums" style={{ color: m.chg >= 0 ? '#15803D' : '#B91C1C' }}>
                  {m.chg >= 0 ? '+' : ''}
                  {m.chg.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {martyr && (
          <button onClick={() => go('detail', martyr.id)} className="rise rounded-[1.75rem] bg-zinc-900 p-4 text-left text-white" style={{ ['--i' as string]: 3 }}>
            <Flag size={18} weight="fill" style={{ color: ACC }} />
            <p className="mt-2 text-[12px] font-medium text-white/60">Şehitlerimiz</p>
            <p className="mt-1 line-clamp-3 text-[13px] leading-snug">{martyr.title}</p>
          </button>
        )}

        <div className={`${tile} rise col-span-2 p-4`} style={{ ['--i' as string]: 4 }}>
          <div className="flex items-center gap-2">
            <SoccerBall size={18} />
            <p className="text-[13px] font-semibold">Süper Lig · 15. hafta</p>
            <span className="ml-auto text-[11.5px] text-zinc-500">Puan durumu</span>
          </div>
          <ol className="mt-3 divide-y divide-zinc-100">
            {STANDINGS.slice(0, 4).map((t, i) => (
              <li key={t.team} className="flex items-center gap-3 py-2 text-[13px]">
                <span className="w-4 font-mono text-zinc-400">{i + 1}</span>
                <span className="flex-1 font-medium">{t.team}</span>
                <span className="flex gap-0.5">
                  {[...t.form].map((f, j) => (
                    <span key={j} className="size-[7px] rounded-full" style={{ background: f === 'G' ? '#16A34A' : f === 'B' ? '#A1A1AA' : '#DC2626' }} />
                  ))}
                </span>
                <span className="w-8 text-right font-mono font-medium tabular-nums">{t.pts}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className={`${tile} rise col-span-2 p-4`} style={{ ['--i' as string]: 5 }}>
          <div className="flex items-center gap-2">
            <Cpu size={18} />
            <p className="text-[13px] font-semibold">Yapay zekâ ve teknoloji</p>
          </div>
          <ul className="mt-2 divide-y divide-zinc-100">
            {ai.map((a) => (
              <li key={a.id} onClick={() => go('detail', a.id)} className="flex items-start gap-3 py-2.5">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-zinc-100 text-[10px] font-semibold">{a.tags[0].slice(0, 2)}</span>
                <span className="flex-1 text-[13.5px] leading-snug">{a.title}</span>
                <ArrowUpRight size={14} className="mt-1 text-zinc-400" />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h3 className="mt-7 mb-3 text-[15px] font-semibold tracking-tight">Akış</h3>
      <ul className="space-y-2.5">
        {rest.map((a, i) => (
          <li key={a.id} onClick={() => go('detail', a.id)} className={`${tile} rise flex gap-3 p-3`} style={{ ['--i' as string]: i }}>
            {a.image_url && <img src={a.image_url} alt="" className="size-[68px] shrink-0 rounded-2xl object-cover" />}
            <div className="min-w-0">
              <p className="text-[11px] font-medium" style={{ color: ACC }}>
                {CATEGORIES[a.category].label}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[14px] leading-snug font-medium">{a.title}</p>
              <p className="mt-1 text-[11.5px] text-zinc-500">
                {a.source.name} · {timeAgo(a.published_at)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function MapScreen({ go }: Pick<DesignProps, 'go'>) {
  const [cid, setCid] = useState(CONFLICTS[0].id)
  const [hours, setHours] = useState(24)
  const c = CONFLICTS.find((x) => x.id === cid)!
  const visible = CONFLICT_EVENTS.filter((e) => (Date.now() - new Date(e.occurred_at).getTime()) / 3.6e6 <= hours)
  const list = visible.filter((e) => e.conflict_id === cid)
  return (
    <div className="pt-safe px-4">
      <h1 className="pt-3 text-[26px] font-semibold tracking-tight">Savaş takibi</h1>
      <div className="no-scrollbar mt-3 -mx-4 flex gap-2 overflow-x-auto px-4">
        {CONFLICTS.map((x) => (
          <button
            key={x.id}
            onClick={() => setCid(x.id)}
            className="shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] active:scale-95"
            style={{ background: x.id === cid ? INK : '#fff', color: x.id === cid ? '#fff' : INK, borderColor: x.id === cid ? INK : '#E4E4E7' }}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div className={`${tile} mt-4 overflow-hidden`}>
        <WarMap center={c.center} span={c.span} events={visible} theme={mapTheme} height={360} className="block w-full" />
        <div className="border-t border-zinc-100 p-4">
          <div className="flex items-baseline justify-between text-[12px]">
            <span className="font-medium">Zaman aralığı</span>
            <span className="font-mono tabular-nums text-zinc-500">son {hours} saat</span>
          </div>
          <input type="range" min={1} max={24} value={hours} onChange={(e) => setHours(+e.target.value)} className="mt-2 w-full" style={{ accentColor: ACC }} />
        </div>
      </div>
      <ul className="mt-4 space-y-2.5">
        {list.length === 0 && (
          <li className={`${tile} p-6 text-center text-[13px] text-zinc-500`}>Bu aralıkta olay yok. Zaman aralığını genişlet.</li>
        )}
        {list.map((e) => (
          <li key={e.id} onClick={() => e.article_id && go('detail', e.article_id)} className={`${tile} flex items-center gap-3 p-3.5`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl" style={{ background: `${mapTheme.marker[e.severity - 1]}22`, color: mapTheme.marker[e.severity - 1] }}>
              <MapPin size={18} weight="fill" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] leading-snug font-medium">{e.title}</p>
              <p className="text-[11.5px] text-zinc-500">
                {e.place} · {timeAgo(e.occurred_at)} önce
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Detail({ id, go }: { id?: string; go: DesignProps['go'] }) {
  const a = getArticle(id)
  const related = ARTICLES.filter((x) => x.category === a.category && x.id !== a.id).slice(0, 2)
  return (
    <article className="pt-safe px-4">
      <div className="flex items-center justify-between pt-2">
        <button onClick={() => go('home')} className="grid size-11 place-items-center rounded-full border border-zinc-200/70 bg-white active:scale-95" aria-label="Geri">
          <ArrowLeft size={19} />
        </button>
        <button className="grid size-11 place-items-center rounded-full border border-zinc-200/70 bg-white" aria-label="Kaydet">
          <BookmarkSimple size={19} />
        </button>
      </div>
      <p className="mt-5 text-[12px] font-medium" style={{ color: ACC }}>
        {CATEGORIES[a.category].label}
      </p>
      <h1 className="mt-1 text-[27px] leading-[1.14] font-semibold tracking-tight">{a.title}</h1>
      <p className="mt-2 text-[12.5px] text-zinc-500">
        {a.source.name} · {timeAgo(a.published_at)} önce
      </p>
      {a.image_url && <img src={a.image_url} alt="" className="mt-4 aspect-[16/10] w-full rounded-[1.75rem] object-cover" />}
      {a.translated && (
        <div className={`${tile} mt-4 flex gap-3 p-4`}>
          <Translate size={20} style={{ color: ACC }} className="shrink-0" />
          <div className="text-[12.5px] leading-relaxed text-zinc-600">
            <p className="font-medium text-zinc-900">{fromLang(a.lang_original)} çevrildi</p>
            <p className="mt-0.5">{a.title_original}</p>
          </div>
        </div>
      )}
      <div className="mt-5 space-y-4 text-[16px] leading-[1.7] text-zinc-700">
        {fakeBody(a).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {related.length > 0 && (
        <>
          <h3 className="mt-8 mb-3 text-[14px] font-semibold">İlgili</h3>
          <div className="grid grid-cols-2 gap-3">
            {related.map((r) => (
              <button key={r.id} onClick={() => go('detail', r.id)} className={`${tile} p-3.5 text-left text-[13px] leading-snug font-medium`}>
                {r.title}
              </button>
            ))}
          </div>
        </>
      )}
    </article>
  )
}
