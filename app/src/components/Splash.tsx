// Acilis animasyonu: once uygulama ikonu (vurgu renginde bok) belirir, sonra NEWSHIT harfleri
// tek tek boktan "bosalarak" cikar; bok her harfte hafifce sikisir ve rengi vurgudan beyaza doner.
// Saf CSS keyframes: ilk kareden itibaren dogru konumda cizilir (JS ile olculen transform yok, flas yok).
import { useEffect, useId, type CSSProperties } from 'react'
import { LETTERS, PoopMask, PoopShapes, WORD_FONT } from './Logo'

interface Props {
  bg: string
  ink: string
  accent: string
  onDone: () => void
}

// Bas: ikon ~1.85 sn tek basina ortada durur (kullanici istegiyle 1 sn uzatildi)
const T = { enter: 2.35, out: 2.15, gap: 0.14, total: 4.6, fade: 0.45 }
const POOP_C = { x: 120, y: 118 } // dikey logoda bokun merkezi (viewBox 240x280)
const lastOut = T.out + T.gap * (LETTERS.length - 1)

const css = `
.ns-splash{animation:ns-fade ${T.fade}s cubic-bezier(.16,1,.3,1) ${T.total - T.fade}s both}
.ns-splash *{transform-box:fill-box}
.ns-enter{transform-origin:center;animation:ns-enter ${T.enter}s cubic-bezier(.16,1,.3,1) both}
.ns-squeeze{transform-origin:50% 100%;animation:ns-squeeze ${T.gap}s ease-in-out ${T.out}s ${LETTERS.length} both}
.ns-fill{animation:ns-fill ${(lastOut - T.out + 0.5).toFixed(2)}s ease-in-out ${T.out}s both}
.ns-letter{transform-origin:center;animation:ns-letter .6s cubic-bezier(.34,1.56,.64,1) var(--d) both}
.ns-bar{animation:ns-bar .5s cubic-bezier(.16,1,.3,1) var(--d) both}
@keyframes ns-fade{to{opacity:0;visibility:hidden}}
@keyframes ns-enter{
  0%{opacity:0;transform:translateY(38px) scale(.55)}
  13%{opacity:1;transform:translateY(38px) scale(1.06)}
  20%{transform:translateY(38px) scale(1)}
  79%{transform:translateY(38px) scale(1)}
  100%{opacity:1;transform:translateY(0) scale(1)}
}
@keyframes ns-squeeze{0%,100%{transform:none}45%{transform:scale(1.07,.9)}}
@keyframes ns-fill{from{fill:var(--acc)}to{fill:var(--ink)}}
@keyframes ns-letter{
  0%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.15) rotate(var(--r))}
  20%{opacity:1}
  100%{opacity:1;transform:none}
}
@keyframes ns-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){
  .ns-enter,.ns-squeeze,.ns-fill,.ns-letter,.ns-bar{animation:none}
  .ns-fill{fill:var(--ink)}
  .ns-splash{animation-delay:.6s}
}
`

export default function Splash({ bg, ink, accent, onDone }: Props) {
  const id = useId().replace(/:/g, '')

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(onDone, (reduce ? 1.05 : T.total) * 1000)
    return () => clearTimeout(t)
  }, [onDone])

  const vars = { ['--acc' as string]: accent, ['--ink' as string]: ink, background: bg } as CSSProperties

  return (
    <div className="ns-splash fixed inset-0 z-[100] grid place-items-center" style={vars} onClick={onDone} role="presentation">
      <style>{css}</style>
      <svg viewBox="0 0 240 280" className="w-[min(62vw,280px)] overflow-visible" aria-label="NewShit">
        <defs>
          <PoopMask id={`s${id}`} />
        </defs>

        {/* Bok: ortada belirir, sonra yukari kayar; her harfte sikisir, rengi beyaza doner */}
        <g className="ns-enter">
          <g transform="translate(20,-2)">
            <g className="ns-squeeze">
              <g mask={`url(#s${id})`} className="ns-fill" style={{ fill: accent }}>
                <PoopShapes />
              </g>
            </g>
          </g>
        </g>

        {/* Harfler: boktan cikip yerine oturur */}
        <g transform="translate(20,112)" fontFamily={WORD_FONT} fontWeight={900} fontSize={36} textAnchor="middle">
          {LETTERS.map(([ch, x], i) => (
            <text
              key={ch}
              x={x}
              y={116}
              className="ns-letter"
              fill={ch === 'S' ? accent : ink}
              style={
                {
                  ['--dx' as string]: `${POOP_C.x - (20 + x)}px`,
                  ['--dy' as string]: `${POOP_C.y - (112 + 103)}px`,
                  ['--r' as string]: `${(i - 3) * 14}deg`,
                  ['--d' as string]: `${(T.out + i * T.gap).toFixed(2)}s`,
                } as CSSProperties
              }
            >
              {ch}
            </text>
          ))}
          <rect x={8} y={126} width={113} height={6} rx={3} fill={ink} className="ns-bar" style={{ transformOrigin: 'left center', ['--d' as string]: `${lastOut + 0.25}s` } as CSSProperties} />
          <rect x={94} y={68} width={94} height={6} rx={3} fill={accent} className="ns-bar" style={{ transformOrigin: 'right center', ['--d' as string]: `${lastOut + 0.38}s` } as CSSProperties} />
        </g>
      </svg>
    </div>
  )
}
