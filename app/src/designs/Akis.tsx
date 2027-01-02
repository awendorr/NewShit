import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, BookmarkSimple, Compass, House, MapTrifold, ShareFat, Translate, User, Lightning,
} from '@phosphor-icons/react'
import { CONFLICTS, CONFLICT_EVENTS, byPriority, fakeBody, fromLang, getArticle, timeAgo } from '../data/mock'
import { CATEGORIES, type Article } from '../data/types'
import { WarMap, type MapTheme } from '../components/WarMap'
import type { DesignProps } from './types'

const ACC = '#34D399'
const spring = { type: 'spring', stiffness: 100, damping: 20 } as const

const mapTheme: MapTheme = {
  water: '#0A0B0D',
  land: '#24272D',
  border: '#3F434B',
  front: ACC,
  marker: ['#71717A', '#FBBF24', '#F87171'],
  label: '#E4E4E7',
}

const glass = 'bg-white/[0.07] backdrop-blur-xl border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'

export default function Akis({ screen, articleId, go }: DesignProps) {
  return (
    <div className="relative h-full bg-zinc-950 font-sans text-zinc-50">
      {screen === 'home' && <Feed go={go} />}
      {screen === 'map' && <MapScreen go={go} />}
      {screen === 'detail' && <Detail id={articleId} go={go} />}
      {screen !== 'detail' && (
        <nav className={`pb-safe absolute inset-x-0 bottom-0 z-20 flex justify-center`}>
          <div className={`mb-2 flex gap-1 rounded-full p-1.5 ${glass}`}>
            {[
              { k: 'home', I: House },
              { k: 'map', I: MapTrifold },
              { k: 'explore', I: Compass },
              { k: 'me', I: User },
            ].map(({ k, I }) => (
              <button
                key={k}
                onClick={() => (k === 'home' || k === 'map') && go(k)}
                className="relative grid h-11 w-14 place-items-center rounded-full active:scale-95"
              >
                {screen === k && <motion.span layoutId="akis-nav" transition={spring} className="absolute inset-0 rounded-full bg-white/15" />}
                <I size={21} weight={screen === k ? 'fill' : 'regular'} className="relative" />
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

function Feed({ go }: Pick<DesignProps, 'go'>) {
  const [tab, setTab] = useState('Senin için')
  const tabs = ['Senin için', 'Cephe', 'Gündem', 'Spor', 'YZ']
  const items = byPriority.filter((a) => a.image_url)
  return (
    <>
      <header className="pt-safe pointer-events-none absolute inset-x-0 top-0 z-10 px-4">
        <div className="pointer-events-auto flex items-center gap-4 pt-2 text-[15px]">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)} className="relative pb-1.5 transition-colors" style={{ color: t === tab ? '#fff' : 'rgba(255,255,255,0.55)', fontWeight: t === tab ? 600 : 400 }}>
              {t}
              {t === tab && <motion.span layoutId="akis-tab" transition={spring} className="absolute inset-x-1 -bottom-0 h-[2px] rounded-full" style={{ background: ACC }} />}
            </button>
          ))}
        </div>
      </header>
      <div className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto">
        {items.map((a, i) => (
          <Card key={a.id} a={a} index={i} total={items.length} go={go} />
        ))}
      </div>
    </>
  )
}

function Card({ a, index, total, go }: { a: Article; index: number; total: number; go: DesignProps['go'] }) {
  const [orig, setOrig] = useState(false)
  const [saved, setSaved] = useState(false)
  return (
    <section className="relative h-full snap-start overflow-hidden">
      <img src={a.image_url} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/10 to-black/90" />
      <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 flex-col gap-1">
        {Array.from({ length: Math.min(total, 7) }).map((_, i) => (
          <span key={i} className="w-[3px] rounded-full transition-all" style={{ height: i === Math.min(index, 6) ? 18 : 6, background: i === Math.min(index, 6) ? ACC : 'rgba(255,255,255,0.35)' }} />
        ))}
      </div>
      <div className="absolute right-4 bottom-28 flex flex-col items-center gap-5">
        <RailBtn onClick={() => setSaved((s) => !s)} label={saved ? 'Kaydedildi' : 'Kaydet'}>
          <BookmarkSimple size={24} weight={saved ? 'fill' : 'regular'} style={{ color: saved ? ACC : undefined }} />
        </RailBtn>
        <RailBtn label="Paylaş">
          <ShareFat size={24} />
        </RailBtn>
        {a.translated && (
          <RailBtn onClick={() => setOrig((o) => !o)} label={orig ? 'TR' : a.lang_original.toUpperCase()}>
            <Translate size={24} style={{ color: orig ? ACC : undefined }} />
          </RailBtn>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 px-4 pr-20 pb-28">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-medium">
          {a.breaking && (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-zinc-950" style={{ background: ACC }}>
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
            {orig && a.title_original ? a.title_original : a.title}
          </motion.h2>
        </AnimatePresence>
        <p className="mt-2 line-clamp-3 max-w-[40ch] text-[14px] leading-relaxed text-white/75">{a.summary}</p>
        <div className="mt-3 flex items-center gap-2 text-[12px] text-white/60">
          <span className="grid size-6 place-items-center rounded-full bg-white/15 text-[10px] font-semibold text-white">{a.source.name.slice(0, 2).toUpperCase()}</span>
          <span className="font-medium text-white/85">{a.source.name}</span>
          <span>· {timeAgo(a.published_at)}</span>
        </div>
      </div>
    </section>
  )
}

function RailBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1 text-[10.5px] text-white/80 active:scale-90">
      <span className={`grid size-11 place-items-center rounded-full ${glass}`}>{children}</span>
      {label}
    </button>
  )
}

function MapScreen({ go }: Pick<DesignProps, 'go'>) {
  const [cid, setCid] = useState(CONFLICTS[0].id)
  const c = CONFLICTS.find((x) => x.id === cid)!
  const events = CONFLICT_EVENTS.filter((e) => e.conflict_id === cid)
  return (
    <div className="relative h-full overflow-hidden">
      <WarMap center={c.center} span={c.span * 0.85} events={CONFLICT_EVENTS} theme={mapTheme} width={390} height={844} fit="slice" className="absolute inset-0 size-full" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-transparent to-zinc-950" />
      <header className="pt-safe absolute inset-x-0 top-0 px-4">
        <p className="pt-2 text-[12px] text-white/55">Savaş takibi · canlı</p>
        <motion.h2 key={cid} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={spring} className="text-[26px] font-semibold tracking-tight">
          {c.name}
        </motion.h2>
        <div className="no-scrollbar mt-3 -mx-4 flex gap-2 overflow-x-auto px-4">
          {CONFLICTS.map((x) => (
            <button key={x.id} onClick={() => setCid(x.id)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] active:scale-95 ${x.id === cid ? 'bg-white text-zinc-950' : glass}`}>
              {x.name}
            </button>
          ))}
        </div>
      </header>
      <div className="absolute inset-x-0 bottom-24">
        <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
          {events.map((e) => (
            <motion.button
              key={e.id}
              layout
              onClick={() => e.article_id && go('detail', e.article_id)}
              className={`w-[78%] shrink-0 snap-start rounded-3xl p-4 text-left ${glass}`}
            >
              <div className="flex items-center gap-2 text-[11.5px] text-white/60">
                <span className="size-2 rounded-full" style={{ background: mapTheme.marker[e.severity - 1] }} />
                {e.place} · {timeAgo(e.occurred_at)}
              </div>
              <p className="mt-1.5 text-[16px] leading-snug font-medium">{e.title}</p>
              {e.article_id && <p className="mt-2 text-[12px]" style={{ color: ACC }}>Habere git</p>}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Detail({ id, go }: { id?: string; go: DesignProps['go'] }) {
  const a = getArticle(id)
  return (
    <div className="no-scrollbar h-full overflow-y-auto">
      <div className="relative h-[46vh]">
        {a.image_url ? <img src={a.image_url} alt="" className="size-full object-cover" /> : <div className="size-full bg-zinc-800" />}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 to-transparent" />
        <button onClick={() => go('home')} className={`pt-safe absolute top-0 left-4 mt-2 grid size-10 place-items-center rounded-full ${glass}`} aria-label="Geri">
          <ArrowLeft size={20} />
        </button>
      </div>
      <motion.article initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring} className="relative -mt-8 rounded-t-[2rem] bg-zinc-950 px-5 pt-6 pb-16">
        <div className="flex items-center gap-2 text-[12px]">
          <span style={{ color: ACC }} className="font-medium">
            {CATEGORIES[a.category].label}
          </span>
          <span className="text-white/40">·</span>
          <span className="text-white/55">
            {a.source.name} · {timeAgo(a.published_at)} önce
          </span>
        </div>
        <h1 className="mt-2 text-[27px] leading-[1.13] font-semibold tracking-tight">{a.title}</h1>
        {a.translated && (
          <div className={`mt-4 rounded-2xl p-3.5 text-[12.5px] leading-relaxed text-white/70 ${glass}`}>
            <p className="flex items-center gap-1.5 font-medium text-white">
              <Translate size={14} style={{ color: ACC }} /> {fromLang(a.lang_original)} çevrildi
            </p>
            <p className="mt-1">{a.title_original}</p>
          </div>
        )}
        <div className="mt-5 space-y-4 text-[16px] leading-[1.7] text-zinc-300">
          {fakeBody(a).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <button className="mt-8 w-full rounded-full py-3.5 text-[14px] font-semibold text-zinc-950 active:scale-[0.98]" style={{ background: ACC }}>
          Kaynakta oku
        </button>
      </motion.article>
    </div>
  )
}
