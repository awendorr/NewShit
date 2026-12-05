// Acilis animasyonu: once uygulama ikonu (vurgu renginde bok) belirir, sonra NEWSHIT harfleri
// tek tek boktan "bosalarak" cikar; bok her harfte hafifce sikisir ve rengi vurgudan beyaza doner.
import { useEffect, useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { LETTERS, PoopMask, PoopShapes, WORD_FONT } from './Logo'

interface Props {
  bg: string
  ink: string
  accent: string
  onDone: () => void
}

const T = {
  icon: 0.05, // ikon belirir
  rise: 0.85, // ikon yukari kayar
  out: 1.15, // ilk harf cikar
  gap: 0.14, // harfler arasi
  hold: 3.15, // bitis bekleme
  fade: 0.45,
}
const POOP_C = { x: 120, y: 118 } // dikey logoda bokun merkezi (viewBox 240x280)
const spring = { type: 'spring', stiffness: 170, damping: 17 } as const

export default function Splash({ bg, ink, accent, onDone }: Props) {
  const id = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const lastOut = T.out + T.gap * (LETTERS.length - 1)
  const total = reduce ? 0.9 : T.hold + T.fade

  useEffect(() => {
    const t = setTimeout(onDone, total * 1000)
    return () => clearTimeout(t)
  }, [onDone, total])

  // Her harf cikisinda kucuk bir sikisma: scaleY anahtar kareleri
  const squeezeTimes: number[] = [0]
  const squeezeVals: number[] = [1]
  LETTERS.forEach((_, i) => {
    const t0 = (T.out + i * T.gap - T.rise) / (lastOut + 0.3 - T.rise)
    squeezeTimes.push(Math.max(0.001, t0 - 0.02), Math.min(0.999, t0 + 0.04))
    squeezeVals.push(0.9, 1)
  })
  squeezeTimes.push(1)
  squeezeVals.push(1)

  return (
    <motion.div
      className="fixed inset-0 z-[100] grid place-items-center"
      style={{ background: bg }}
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ delay: total - T.fade, duration: T.fade, ease: [0.16, 1, 0.3, 1] }}
      onClick={onDone}
      role="presentation"
    >
      <svg viewBox="0 0 240 280" className="w-[min(62vw,280px)] overflow-visible" aria-label="NewShit">
        <defs>
          <PoopMask id={`s${id}`} />
        </defs>

        {/* Bok: once ortada belirir, sonra yukari kayar */}
        <motion.g
          initial={reduce ? false : { y: 38, scale: 0.6, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{
            y: { delay: T.rise, ...spring },
            scale: { delay: T.icon, type: 'spring', stiffness: 220, damping: 14 },
            opacity: { delay: T.icon, duration: 0.3 },
          }}
          style={{ originX: '50%', originY: '50%' }}
        >
          <g transform="translate(20,-2)">
            <motion.g
              initial={false}
              animate={reduce ? {} : { scaleY: squeezeVals, scaleX: squeezeVals.map((v) => 2 - v) }}
              transition={{ delay: T.rise, duration: lastOut + 0.3 - T.rise, times: squeezeTimes, ease: 'easeInOut' }}
              style={{ originX: '50%', originY: '100%' }}
            >
              <motion.g
                mask={`url(#s${id})`}
                initial={{ fill: reduce ? ink : accent }}
                animate={{ fill: ink }}
                transition={{ delay: T.out, duration: lastOut - T.out + 0.5, ease: 'easeInOut' }}
              >
                <PoopShapes />
              </motion.g>
            </motion.g>
          </g>
        </motion.g>

        {/* Harfler: boktan cikip yerine oturur */}
        <g transform="translate(20,112)" fontFamily={WORD_FONT} fontWeight={900} fontSize={36} textAnchor="middle">
          {LETTERS.map(([ch, x], i) => {
            const dx = POOP_C.x - (20 + x)
            const dy = POOP_C.y - (112 + 103)
            return (
              <motion.text
                key={ch}
                x={x}
                y={116}
                fill={ch === 'S' ? accent : ink}
                initial={reduce ? false : { x: dx, y: dy, scale: 0.15, opacity: 0, rotate: (i - 3) * 14 }}
                animate={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }}
                transition={{ delay: T.out + i * T.gap, ...spring, opacity: { delay: T.out + i * T.gap, duration: 0.12 } }}
              >
                {ch}
              </motion.text>
            )
          })}
          <motion.rect
            x={8} y={126} width={113} height={6} rx={3} fill={ink}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: lastOut + 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            style={{ originX: '0%' }}
          />
          <motion.rect
            x={94} y={68} width={94} height={6} rx={3} fill={accent}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: lastOut + 0.38, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            style={{ originX: '100%' }}
          />
        </g>
      </svg>
    </motion.div>
  )
}
