// NewShit logosu (kaynak: project files logo-taslaklari/final/*-koyu.svg)
// Bok ikonu + NEWSHIT yazisi. Renkler temadan gelir: ink = yazi/ikon, accent = S harfi ve ust cizgi.
import { useId } from 'react'

/** Ikon geometrisi (orijinal 200x200 kutu koordinatlari) */
export const POOP_LINES = [
  { x: 56, y: 146.56, w: 88, h: 3.2 },
  { x: 56, y: 155.52, w: 71.2, h: 3.2 },
  { x: 68.4, y: 123.24, w: 63.2, h: 2.8 },
  { x: 68.4, y: 131.08, w: 46.4, h: 2.8 },
  { x: 82.5, y: 103.25, w: 35, h: 2.5 },
  { x: 82.5, y: 110.25, w: 18.2, h: 2.5 },
]

export function PoopShapes() {
  return (
    <>
      <rect x={40} y={136} width={120} height={32} rx={16} />
      <rect x={54.4} y={114} width={91.2} height={28} rx={14} />
      <rect x={70} y={95} width={60} height={25} rx={12.5} />
      <path d="M85.6 99 Q95.2 83.0 107.2 71.0 Q102.4 87.8 116.8 99 Z" />
    </>
  )
}

export function PoopMask({ id }: { id: string }) {
  return (
    <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={200} height={200}>
      <rect width={200} height={200} fill="#fff" />
      <g fill="#000">
        {POOP_LINES.map((l, i) => (
          <rect key={i} x={l.x} y={l.y} width={l.w} height={l.h} rx={1} />
        ))}
      </g>
    </mask>
  )
}

/** NEWSHIT harfleri: [harf, x] (baseline y=116, font 36px Inter 900) */
export const LETTERS: [string, number][] = [
  ['N', 25], ['E', 52], ['W', 81], ['S', 108], ['H', 133], ['I', 154], ['T', 174],
]
export const WORD_FONT = "'Inter', Arial, Helvetica, sans-serif"

export function PoopIcon({ fill, size = 28, className }: { fill: string; size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="38 68 124 102" width={size} height={(size * 102) / 124} className={className} aria-hidden>
      <defs>
        <PoopMask id={`m${id}`} />
      </defs>
      <g mask={`url(#m${id})`} fill={fill}>
        <PoopShapes />
      </g>
    </svg>
  )
}

/** Yatay logo: ikon solda, yazi sagda. Arka plan seffaf. */
export function LogoHorizontal({ ink, accent, height = 34, className }: { ink: string; accent: string; height?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="26 56 332 102" height={height} width={(height * 332) / 102} className={className} role="img" aria-label="NewShit">
      <defs>
        <PoopMask id={`h${id}`} />
      </defs>
      <g transform="translate(-12,-12)">
        <g mask={`url(#h${id})`} fill={ink}>
          <PoopShapes />
        </g>
      </g>
      <g transform="translate(166,-2)" fontFamily={WORD_FONT} fontWeight={900} fontSize={36} textAnchor="middle">
        {LETTERS.map(([ch, x]) => (
          <text key={ch} x={x} y={116} fill={ch === 'S' ? accent : ink}>
            {ch}
          </text>
        ))}
        <rect x={8} y={126} width={113} height={6} rx={3} fill={ink} />
        <rect x={94} y={68} width={94} height={6} rx={3} fill={accent} />
      </g>
    </svg>
  )
}
