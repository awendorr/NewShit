import { useState } from 'react'
import { ArrowLeft, BookmarkSimple, GlobeHemisphereEast, Newspaper, ShareNetwork, SlidersHorizontal, Translate } from '@phosphor-icons/react'
import { ARTICLES, CONFLICTS, CONFLICT_EVENTS, fromLang, byPriority, fakeBody, getArticle, timeAgo } from '../data/mock'
import { CATEGORIES, type CategoryId } from '../data/types'
import { WarMap, type MapTheme } from '../components/WarMap'
import type { DesignProps } from './types'

const INK = '#1C1917'
const PAPER = '#F3EFE6'
const RED = '#B3261E'

const mapTheme: MapTheme = {
  water: '#E6E0D2',
  land: '#F8F5EE',
  border: '#B9AF9C',
  grid: '#D9D1C0',
  front: RED,
  marker: ['#8A7F6B', '#C0612B', RED],
  label: INK,
  labelFont: 'Newsreader Variable, serif',
}

const today = new Intl.DateTimeFormat('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

export default function Manset({ screen, articleId, go }: DesignProps) {
  return (
    <div className="flex h-full flex-col font-serif" style={{ background: PAPER, color: INK }}>
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {screen === 'home' && <Home go={go} />}
        {screen === 'map' && <MapScreen go={go} />}
        {screen === 'detail' && <Detail id={articleId} go={go} />}
      </div>
      {screen !== 'detail' && (
        <nav className="pb-safe grid grid-cols-4 border-t font-sans text-[11px]" style={{ borderColor: '#D6CFBF' }}>
          {[
            { k: 'home', l: 'Manşet', I: Newspaper },
            { k: 'map', l: 'Cephe', I: GlobeHemisphereEast },
            { k: 'saved', l: 'Arşiv', I: BookmarkSimple },
            { k: 'set', l: 'Ayarlar', I: SlidersHorizontal },
          ].map(({ k, l, I }) => (
            <button
              key={k}
              onClick={() => (k === 'home' || k === 'map') && go(k)}
              className="flex flex-col items-center gap-1 pt-2.5"
              style={{ color: screen === k ? RED : '#7A7365' }}
            >
              <I size={20} weight={screen === k ? 'fill' : 'regular'} />
              {l}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

function Masthead() {
  return (
    <header className="pt-safe px-5">
      <div className="flex items-center justify-between pt-3 font-sans text-[10.5px] tracking-[0.14em] text-[#7A7365] uppercase">
        <span>{today}</span>
        <span>Sayı 338</span>
      </div>
      <h1 className="mt-2 text-center text-[44px] leading-none font-semibold italic tracking-tight">NewShit</h1>
      <div className="mt-3 border-t-[3px] border-b" style={{ borderColor: INK }}>
        <div className="h-[3px]" />
      </div>
    </header>
  )
}

function Ticker() {
  const items = ARTICLES.filter((a) => a.breaking)
  const row = [...items, ...items]
  return (
    <div className="mx-5 mt-3 flex items-center overflow-hidden border-b pb-2.5 font-sans text-[12.5px]" style={{ borderColor: '#D6CFBF' }}>
      <span className="mr-3 shrink-0 px-1.5 py-0.5 text-[10px] font-semibold tracking-widest text-white uppercase" style={{ background: RED }}>
        Son dakika
      </span>
      <div className="overflow-hidden">
        <div className="marquee flex w-max gap-8 whitespace-nowrap">
          {row.map((a, i) => (
            <span key={i}>{a.title}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

function Home({ go }: Pick<DesignProps, 'go'>) {
  const [cat, setCat] = useState<CategoryId | 'all'>('all')
  const list = cat === 'all' ? byPriority : byPriority.filter((a) => a.category === cat)
  const [lead, ...rest] = list.filter((a) => a.image_url)
  const cats: (CategoryId | 'all')[] = ['all', 'savas', 'turkiye', 'siyaset', 'superlig', 'yapay_zeka', 'ekonomi_tr', 'ekonomi_global', 'sehitler']
  const martyr = ARTICLES.find((a) => a.category === 'sehitler')

  return (
    <>
      <Masthead />
      <Ticker />
      <div className="no-scrollbar mt-1 flex gap-5 overflow-x-auto px-5 font-sans text-[13px]">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className="shrink-0 border-b-2 py-2.5"
            style={{ borderColor: cat === c ? RED : 'transparent', color: cat === c ? INK : '#7A7365', fontWeight: cat === c ? 600 : 400 }}
          >
            {c === 'all' ? 'Tümü' : CATEGORIES[c].label}
          </button>
        ))}
      </div>

      {lead && (
        <article className="rise px-5 pt-4" onClick={() => go('detail', lead.id)}>
          <img src={lead.image_url} alt="" className="aspect-[4/3] w-full object-cover" style={{ filter: 'grayscale(0.35) contrast(1.05) sepia(0.12)' }} />
          <p className="mt-3 font-sans text-[11px] font-semibold tracking-[0.16em] uppercase" style={{ color: RED }}>
            {CATEGORIES[lead.category].label}
          </p>
          <h2 className="mt-1.5 text-[27px] leading-[1.12] font-semibold tracking-tight">{lead.title}</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-[#4A443A]">{lead.summary}</p>
          <Meta a={lead} />
        </article>
      )}

      {martyr && cat === 'all' && (
        <div className="mx-5 mt-6 border-y py-4 text-center" style={{ borderColor: INK }}>
          <p className="font-sans text-[10.5px] tracking-[0.22em] text-[#7A7365] uppercase">Şehitlerimiz</p>
          <p className="mt-1.5 text-[18px] leading-snug italic">{martyr.title}</p>
          <p className="mt-1 font-sans text-[11px] text-[#7A7365]">Başımız sağ olsun · {martyr.source.name}</p>
        </div>
      )}

      <section className="px-5 pt-5">
        <h3 className="font-sans text-[11px] font-semibold tracking-[0.18em] uppercase">Öne çıkanlar</h3>
        <ol className="mt-1">
          {rest.slice(0, 6).map((a, i) => (
            <li key={a.id} className="rise flex gap-4 border-b py-4" style={{ borderColor: '#D6CFBF', ['--i' as string]: i }} onClick={() => go('detail', a.id)}>
              <span className="text-[30px] leading-none font-light italic" style={{ color: RED }}>
                {i + 2}
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="text-[18px] leading-snug font-medium">{a.title}</h4>
                <Meta a={a} />
              </div>
              {a.image_url && <img src={a.image_url} alt="" className="size-[72px] shrink-0 object-cover" style={{ filter: 'grayscale(0.4) sepia(0.1)' }} />}
            </li>
          ))}
        </ol>
      </section>

      <section className="px-5 pt-6 pb-8" onClick={() => go('map')}>
        <div className="flex items-baseline justify-between">
          <h3 className="font-sans text-[11px] font-semibold tracking-[0.18em] uppercase">Cepheden</h3>
          <span className="font-sans text-[11px]" style={{ color: RED }}>
            Haritayı aç
          </span>
        </div>
        <div className="mt-3 border" style={{ borderColor: '#CFC6B4' }}>
          <WarMap center={[36, 41]} span={44} events={CONFLICT_EVENTS} theme={mapTheme} height={240} showLabels={false} className="block w-full" />
        </div>
        <p className="mt-2 text-[14px] italic text-[#4A443A]">Son 12 saatte 4 bölgede {CONFLICT_EVENTS.length} olay kaydedildi.</p>
      </section>
    </>
  )
}

function Meta({ a }: { a: (typeof ARTICLES)[number] }) {
  return (
    <p className="mt-2 flex items-center gap-2 font-sans text-[11.5px] text-[#7A7365]">
      <span className="font-medium text-[#4A443A]">{a.source.name}</span>
      <span>·</span>
      <span>{timeAgo(a.published_at)} önce</span>
      {a.translated && (
        <>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Translate size={12} /> {a.lang_original.toUpperCase()}
          </span>
        </>
      )}
    </p>
  )
}

function MapScreen({ go }: Pick<DesignProps, 'go'>) {
  const [cid, setCid] = useState(CONFLICTS[0].id)
  const c = CONFLICTS.find((x) => x.id === cid)!
  const events = CONFLICT_EVENTS.filter((e) => e.conflict_id === cid)
  return (
    <div className="pt-safe">
      <div className="px-5 pt-3">
        <p className="font-sans text-[10.5px] tracking-[0.16em] text-[#7A7365] uppercase">Savaş takibi</p>
        <h2 className="mt-1 text-[30px] leading-tight font-semibold tracking-tight">{c.name}</h2>
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-5 font-sans text-[12.5px]">
        {CONFLICTS.map((x) => (
          <button
            key={x.id}
            onClick={() => setCid(x.id)}
            className="shrink-0 border px-3 py-1.5"
            style={{ borderColor: INK, background: x.id === cid ? INK : 'transparent', color: x.id === cid ? PAPER : INK }}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div className="mx-5 mt-4 border" style={{ borderColor: '#CFC6B4' }}>
        <WarMap center={c.center} span={c.span} events={CONFLICT_EVENTS} theme={mapTheme} height={380} className="block w-full" />
      </div>
      <div className="mx-5 mt-2 flex gap-4 font-sans text-[11px] text-[#7A7365]">
        <Legend color={RED} label="Yüksek" />
        <Legend color="#C0612B" label="Orta" />
        <Legend color="#8A7F6B" label="Düşük" />
        <span className="ml-auto inline-flex items-center gap-1.5">
          <span className="inline-block h-0 w-5 border-t-2 border-dashed" style={{ borderColor: RED }} /> Cephe hattı
        </span>
      </div>
      <section className="px-5 pt-6 pb-8">
        <h3 className="font-sans text-[11px] font-semibold tracking-[0.18em] uppercase">Cephe günlüğü</h3>
        <ul className="mt-1">
          {events.map((e) => (
            <li key={e.id} className="flex gap-4 border-b py-3.5" style={{ borderColor: '#D6CFBF' }} onClick={() => e.article_id && go('detail', e.article_id)}>
              <span className="w-12 shrink-0 font-sans text-[12px] text-[#7A7365] tabular-nums">{timeAgo(e.occurred_at)}</span>
              <div>
                <p className="text-[17px] leading-snug">{e.title}</p>
                <p className="mt-0.5 font-sans text-[11.5px] text-[#7A7365]">{e.place}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}

function Detail({ id, go }: { id?: string; go: DesignProps['go'] }) {
  const a = getArticle(id)
  return (
    <article className="pt-safe pb-12">
      <div className="flex items-center justify-between px-4 pt-2 pb-3">
        <button onClick={() => go('home')} className="grid size-10 place-items-center" aria-label="Geri">
          <ArrowLeft size={22} />
        </button>
        <span className="text-[20px] font-semibold italic">NewShit</span>
        <button className="grid size-10 place-items-center" aria-label="Paylaş">
          <ShareNetwork size={20} />
        </button>
      </div>
      <div className="px-5">
        <p className="font-sans text-[11px] font-semibold tracking-[0.16em] uppercase" style={{ color: RED }}>
          {CATEGORIES[a.category].label}
        </p>
        <h1 className="mt-2 text-[31px] leading-[1.1] font-semibold tracking-tight">{a.title}</h1>
        <Meta a={a} />
      </div>
      {a.image_url && <img src={a.image_url} alt="" className="mt-5 aspect-[16/10] w-full object-cover" style={{ filter: 'grayscale(0.3) sepia(0.1)' }} />}
      <div className="px-5">
        {a.translated && (
          <aside className="mt-5 border-l-2 py-1 pl-4 font-sans text-[12.5px] leading-relaxed text-[#4A443A]" style={{ borderColor: RED }}>
            <p className="flex items-center gap-1.5 font-semibold">
              <Translate size={14} /> {fromLang(a.lang_original)} çevrildi
            </p>
            <p className="mt-1 italic">“{a.title_original}”</p>
            <p className="mt-1 text-[#7A7365]">Özel isimler çevrilmez, terimlerin aslı parantez içinde verilir.</p>
          </aside>
        )}
        <div className="mt-5 space-y-4 text-[18px] leading-[1.65]">
          {fakeBody(a).map((p, i) => (
            <p key={i} className={i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:text-[56px] first-letter:leading-[0.85] first-letter:font-semibold' : ''}>
              {p}
            </p>
          ))}
        </div>
        <button className="mt-8 w-full border py-3 font-sans text-[13px] font-medium active:scale-[0.99]" style={{ borderColor: INK }}>
          Kaynakta oku · {a.source.name}
        </button>
      </div>
    </article>
  )
}
