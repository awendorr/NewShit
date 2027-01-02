import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Broadcast, ChatsCircle, Checks, GlobeHemisphereWest, MagnifyingGlass, PushPin, Translate } from '@phosphor-icons/react'
import { ARTICLES, CONFLICTS, CONFLICT_EVENTS, fromLang, getArticle, timeAgo } from '../data/mock'
import { CATEGORIES, type Article, type CategoryId } from '../data/types'
import { WarMap, type MapTheme } from '../components/WarMap'
import type { DesignProps } from './types'

const BG = '#EEECE7'
const INK = '#1A1A1C'
const MUTE = '#7B7A76'
const ACC = '#1F6FEB'
const BUBBLE = '#FFFFFF'

const CH_COLORS: Record<CategoryId, string> = {
  savas: '#C2410C', sehitler: '#B91C1C', superlig: '#15803D', yapay_zeka: '#1F6FEB', teknoloji: '#0E7490',
  turkiye: '#9F1239', siyaset: '#57534E', ekonomi_tr: '#A16207', ekonomi_global: '#4D7C0F', dunya: '#334155',
}

const mapTheme: MapTheme = {
  water: '#DCE3EA',
  land: '#F7F6F3',
  border: '#B6B9BE',
  front: '#C2410C',
  marker: ['#94A3B8', '#F59E0B', '#DC2626'],
  label: INK,
}

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })

export default function Kanal({ screen, articleId, go }: DesignProps) {
  return (
    <div className="flex h-full flex-col font-sans" style={{ background: BG, color: INK }}>
      {screen === 'home' && <Channels go={go} />}
      {screen === 'map' && <MapChat go={go} />}
      {screen === 'detail' && <Thread id={articleId} go={go} />}
      {screen !== 'detail' && (
        <nav className="pb-safe grid grid-cols-3 border-t bg-white/80 text-[11px] backdrop-blur" style={{ borderColor: '#DDDAD3' }}>
          {[
            { k: 'home', l: 'Kanallar', I: ChatsCircle },
            { k: 'map', l: 'Cephe', I: GlobeHemisphereWest },
            { k: 'src', l: 'Kaynaklar', I: Broadcast },
          ].map(({ k, l, I }) => (
            <button key={k} onClick={() => (k === 'home' || k === 'map') && go(k)} className="flex flex-col items-center gap-0.5 pt-2" style={{ color: screen === k ? ACC : MUTE }}>
              <I size={22} weight={screen === k ? 'fill' : 'regular'} />
              {l}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

function Channels({ go }: Pick<DesignProps, 'go'>) {
  const order: CategoryId[] = ['sehitler', 'savas', 'turkiye', 'siyaset', 'ekonomi_tr', 'superlig', 'yapay_zeka', 'ekonomi_global', 'teknoloji']
  const pinned: CategoryId[] = ['sehitler', 'savas']
  return (
    <div className="no-scrollbar flex-1 overflow-y-auto">
      <header className="pt-safe sticky top-0 z-10 px-4 pb-2" style={{ background: BG }}>
        <div className="flex items-center justify-between pt-2">
          <h1 className="text-[28px] font-semibold tracking-tight">Kanallar</h1>
          <span className="text-[12px]" style={{ color: MUTE }}>
            {ARTICLES.length} okunmamış
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-black/[0.05] px-3 py-2 text-[14px]" style={{ color: MUTE }}>
          <MagnifyingGlass size={16} /> Haberlerde ara
        </div>
      </header>
      <ul className="mx-3 overflow-hidden rounded-2xl bg-white">
        {order.map((c, i) => {
          const items = ARTICLES.filter((a) => a.category === c).sort((a, b) => +new Date(b.published_at) - +new Date(a.published_at))
          const last = items[0]
          if (!last) return null
          return (
            <li key={c} className="rise" style={{ ['--i' as string]: i }}>
              <button onClick={() => go('detail', last.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-black/[0.03]">
                <span className="grid size-12 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white" style={{ background: CH_COLORS[c] }}>
                  {CATEGORIES[c].short.slice(0, 2).toLocaleUpperCase('tr')}
                </span>
                <span className="min-w-0 flex-1 border-b py-1" style={{ borderColor: i === order.length - 1 ? 'transparent' : '#EFEDE8' }}>
                  <span className="flex items-center gap-1.5">
                    <span className="text-[15px] font-semibold">{CATEGORIES[c].label}</span>
                    {pinned.includes(c) && <PushPin size={12} weight="fill" style={{ color: MUTE }} />}
                    <span className="ml-auto text-[12px]" style={{ color: MUTE }}>
                      {hhmm(last.published_at)}
                    </span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className="line-clamp-2 flex-1 text-[13.5px] leading-snug" style={{ color: '#55544F' }}>
                      <span className="font-medium" style={{ color: INK }}>
                        {last.source.name}:
                      </span>{' '}
                      {last.title}
                    </span>
                    <span className="grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-semibold text-white" style={{ background: last.breaking ? '#DC2626' : ACC }}>
                      {items.length}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="px-6 py-5 text-center text-[12px]" style={{ color: MUTE }}>
        Kanallar kategorilerden otomatik oluşur. Yabancı dildeki mesajlar Türkçeye çevrilir.
      </p>
    </div>
  )
}

function Bubble({ a, onOpen }: { a: Article; onOpen?: () => void }) {
  const [orig, setOrig] = useState(false)
  return (
    <div className="max-w-[86%] shrink-0 self-start overflow-hidden rounded-2xl rounded-bl-md shadow-[0_1px_0_rgba(0,0,0,0.06)]" style={{ background: BUBBLE }}>
      {a.image_url && <img src={a.image_url} alt="" className="aspect-[16/10] w-full object-cover" onClick={onOpen} />}
      <div className="px-3 pt-2 pb-1.5">
        <p className="text-[12.5px] font-semibold" style={{ color: CH_COLORS[a.category] }}>
          {a.source.name}
        </p>
        <p className="mt-0.5 text-[15px] leading-snug font-semibold">{orig && a.title_original ? a.title_original : a.title}</p>
        <p className="mt-1 text-[14px] leading-snug text-[#3F3E3A]">{orig && a.summary_original ? a.summary_original : a.summary}</p>
        <div className="mt-1.5 flex items-center gap-2 text-[11px]" style={{ color: MUTE }}>
          {a.translated && (
            <button onClick={() => setOrig((o) => !o)} className="inline-flex items-center gap-1 font-medium" style={{ color: ACC }}>
              <Translate size={12} /> {orig ? 'Çeviriyi göster' : `${fromLang(a.lang_original)} çevrildi · aslı`}
            </button>
          )}
          <span className="ml-auto inline-flex items-center gap-1">
            {hhmm(a.published_at)} <Checks size={13} style={{ color: ACC }} />
          </span>
        </div>
      </div>
    </div>
  )
}

function Thread({ id, go }: { id?: string; go: DesignProps['go'] }) {
  const a = getArticle(id)
  const items = ARTICLES.filter((x) => x.category === a.category).sort((x, y) => +new Date(x.published_at) - +new Date(y.published_at))
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [a.id])
  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center gap-3 border-b bg-white/85 px-3 pb-2 backdrop-blur" style={{ borderColor: '#DDDAD3' }}>
        <button onClick={() => go('home')} className="grid size-9 place-items-center" aria-label="Geri" style={{ color: ACC }}>
          <ArrowLeft size={22} />
        </button>
        <span className="grid size-9 place-items-center rounded-full text-[11px] font-semibold text-white" style={{ background: CH_COLORS[a.category] }}>
          {CATEGORIES[a.category].short.slice(0, 2).toLocaleUpperCase('tr')}
        </span>
        <div>
          <p className="text-[15px] leading-tight font-semibold">{CATEGORIES[a.category].label}</p>
          <p className="text-[11.5px]" style={{ color: MUTE }}>
            {new Set(items.map((x) => x.source.name)).size} kaynak · otomatik kanal
          </p>
        </div>
      </header>
      <div
        ref={ref}
        className="no-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto px-3 py-4"
        style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,0.045) 1px, transparent 1px)', backgroundSize: '14px 14px' }}
      >
        <span className="mx-auto rounded-full bg-black/[0.07] px-3 py-1 text-[11.5px]" style={{ color: '#55544F' }}>
          Bugün
        </span>
        {items.map((x) => (
          <Bubble key={x.id} a={x} onOpen={() => go('detail', x.id)} />
        ))}
      </div>
      <div className="pb-safe flex gap-2 border-t bg-white/85 px-3 pt-2 backdrop-blur" style={{ borderColor: '#DDDAD3' }}>
        {['Özetle', 'Kaynağa git', 'Sessize al'].map((t) => (
          <button key={t} className="flex-1 rounded-full border py-2 text-[12.5px] font-medium active:scale-[0.97]" style={{ borderColor: '#DDDAD3', color: ACC }}>
            {t}
          </button>
        ))}
      </div>
    </div>
  )
}

function MapChat({ go }: Pick<DesignProps, 'go'>) {
  const [cid, setCid] = useState(CONFLICTS[0].id)
  const c = CONFLICTS.find((x) => x.id === cid)!
  const events = CONFLICT_EVENTS.filter((e) => e.conflict_id === cid)
  return (
    <div className="no-scrollbar flex-1 overflow-y-auto">
      <header className="pt-safe px-4">
        <h1 className="pt-2 text-[28px] font-semibold tracking-tight">Cephe</h1>
      </header>
      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto px-4">
        {CONFLICTS.map((x) => (
          <button key={x.id} onClick={() => setCid(x.id)} className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium active:scale-95" style={{ background: x.id === cid ? ACC : '#fff', color: x.id === cid ? '#fff' : INK }}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="mx-3 mt-3 overflow-hidden rounded-2xl bg-white">
        <WarMap center={c.center} span={c.span} events={CONFLICT_EVENTS} theme={mapTheme} height={330} className="block w-full" />
      </div>
      <div className="flex flex-col gap-2 px-3 py-4">
        {events.map((e) => (
          <button key={e.id} onClick={() => e.article_id && go('detail', e.article_id)} className="max-w-[86%] shrink-0 self-start rounded-2xl rounded-bl-md bg-white px-3 py-2 text-left">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: mapTheme.marker[e.severity - 1] === '#94A3B8' ? MUTE : mapTheme.marker[e.severity - 1] }}>
              <span className="size-2 rounded-full" style={{ background: mapTheme.marker[e.severity - 1] }} />
              {e.place}
            </p>
            <p className="mt-0.5 text-[14.5px] leading-snug">{e.title}</p>
            <p className="mt-0.5 text-right text-[11px]" style={{ color: MUTE }}>
              {timeAgo(e.occurred_at)} önce
            </p>
          </button>
        ))}
      </div>
    </div>
  )
}
