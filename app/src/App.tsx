import { useCallback, useEffect, useState } from 'react'
import { SquaresFour, ArrowRight } from '@phosphor-icons/react'
import { DESIGNS } from './designs'
import Splash from './components/Splash'
import { savedTheme } from './designs/themes'
import type { Screen } from './designs/types'

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [path, query = ''] = raw.split('?')
  const parts = path.split('/').filter(Boolean)
  return { parts, clean: query.includes('clean') }
}

function useHash() {
  const [h, setH] = useState(parseHash)
  useEffect(() => {
    const on = () => setH(parseHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return h
}

export default function App() {
  const { parts, clean } = useHash()
  // Acilis animasyonu: uygulama her soguk acilista bir kez (ekran goruntusu modunda kapali)
  const [splash, setSplash] = useState(() => !window.location.hash.includes('clean'))
  const [splashKey, setSplashKey] = useState(0)
  const endSplash = useCallback(() => setSplash(false), [])

  useEffect(() => {
    if (parts[0] === 'splash') {
      setSplashKey((k) => k + 1)
      setSplash(true)
      window.location.hash = '#/d/birlesik'
    }
  }, [parts[0]]) // eslint-disable-line react-hooks/exhaustive-deps

  const t = savedTheme()
  const overlay = splash ? <Splash key={splashKey} bg={t.bg} ink={t.ink} accent={t.acc} onDone={endSplash} /> : null

  return (
    <>
      <Routes parts={parts} clean={clean} />
      {overlay}
    </>
  )
}

function Routes({ parts, clean }: { parts: string[]; clean: boolean }) {
  useEffect(() => {
    if (parts.length === 0) {
      const saved = localStorage.getItem('newshit.design')
      window.location.hash = `#/d/${saved && DESIGNS.some((d) => d.id === saved) ? saved : 'birlesik'}`
    }
  }, [parts.length])

  if (parts[0] === 'gallery') return <Gallery />
  if (parts[0] === 'd') {
    const d = DESIGNS.find((x) => x.id === parts[1])
    if (d) return <DesignHost id={d.id} screen={(parts[2] as Screen) ?? 'home'} articleId={parts[3]} clean={clean} />
  }
  return <Picker />
}

function DesignHost({ id, screen, articleId, clean }: { id: string; screen: Screen; articleId?: string; clean: boolean }) {
  const d = DESIGNS.find((x) => x.id === id)!
  const go = useCallback(
    (s: Screen, a?: string) => {
      window.location.hash = `#/d/${id}/${s}${a ? `/${a}` : ''}${clean ? '?clean' : ''}`
    },
    [id, clean],
  )
  useEffect(() => {
    if (!clean) localStorage.setItem('newshit.design', id)
  }, [id, clean])
  const C = d.Component
  return (
    <div className="relative mx-auto h-full max-w-[480px] overflow-hidden">
      <C screen={screen} articleId={articleId} go={go} />
      {!clean && (
        <button
          onClick={() => {
            localStorage.removeItem('newshit.design')
            window.location.hash = '#/list'
          }}
          className="fixed right-3 bottom-24 z-50 grid size-9 place-items-center rounded-full bg-zinc-900/70 text-white/80 backdrop-blur ring-1 ring-white/15 active:scale-95"
          aria-label="Tasarım değiştir"
        >
          <SquaresFour size={16} weight="bold" />
        </button>
      )}
    </div>
  )
}

function Picker() {
  return (
    <div className="min-h-[100dvh] bg-[#141414] px-5 pt-safe pb-safe font-sans text-zinc-100">
      <header className="pt-10 pb-8">
        <p className="font-mono text-[11px] tracking-[0.2em] text-zinc-500 uppercase">NewShit · arayüz önerileri</p>
        <h1 className="mt-3 max-w-[16ch] text-3xl leading-[1.05] font-semibold tracking-tight">
          İlk sıradaki seçtiğin birleşim. Diğerleri karşılaştırma için duruyor.
        </h1>
        <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-zinc-400">
          Tümü örnek (doldurma) veriyle çalışır. Sağ alttaki kare simgeyle bu listeye geri dönebilirsin.
        </p>
      </header>
      <ul className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
        {DESIGNS.map((d, i) => (
          <li key={d.id} className="rise" style={{ ['--i' as string]: i }}>
            <a href={`#/d/${d.id}`} className="flex items-center gap-4 py-5 active:opacity-70">
              <span className="font-mono text-xs text-zinc-500 tabular-nums">0{i + 1}</span>
              <span className="flex -space-x-1.5">
                {d.swatch.map((c) => (
                  <span key={c} className="size-5 rounded-full ring-1 ring-white/20" style={{ background: c }} />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-medium tracking-tight">{d.name}</span>
                <span className="block truncate text-[13px] text-zinc-400">{d.tagline}</span>
              </span>
              <ArrowRight size={18} className="text-zinc-500" />
            </a>
          </li>
        ))}
      </ul>
      <a href="#/splash" className="mt-6 mr-5 inline-block font-mono text-xs text-zinc-500 underline underline-offset-4">
        Açılış animasyonunu oynat
      </a>
      <a href="#/gallery" className="mt-6 inline-block font-mono text-xs text-zinc-500 underline underline-offset-4">
        Masaüstü galeri görünümü
      </a>
    </div>
  )
}

function Gallery() {
  const screens: Screen[] = ['home', 'map', 'detail']
  return (
    <div className="min-h-[100dvh] bg-[#141414] px-8 py-10 font-sans text-zinc-100">
      <h1 className="text-2xl font-semibold tracking-tight">NewShit · arayüz önerileri</h1>
      <p className="mt-1 text-sm text-zinc-400">Her öneri: ana akış, savaş haritası, haber detayı.</p>
      <div className="mt-10 space-y-16">
        {DESIGNS.map((d, i) => (
          <section key={d.id}>
            <div className="mb-4 flex items-baseline gap-3">
              <span className="font-mono text-xs text-zinc-500">0{i + 1}</span>
              <h2 className="text-xl font-medium">{d.name}</h2>
              <p className="text-sm text-zinc-400">{d.tagline}</p>
            </div>
            <div className="flex gap-6 overflow-x-auto pb-2">
              {screens.map((s) => (
                <iframe
                  key={s}
                  title={`${d.name} ${s}`}
                  src={`#/d/${d.id}/${s}${s === 'detail' ? '/a2' : ''}?clean`}
                  className="h-[844px] w-[390px] shrink-0 rounded-[2.2rem] border-[6px] border-zinc-800 bg-black"
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
