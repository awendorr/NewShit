// Birlesik tasarimin ekranlari arasinda paylasilan parcalar.
import { useState } from 'react'
import { CATEGORIES, type CategoryId } from '../data/types'

export const spring = { type: 'spring', stiffness: 100, damping: 20 } as const
export const tile = 'rounded-[1.6rem] bg-(--surface) border border-(--line) shadow-[0_20px_40px_-20px_rgba(0,0,0,0.12)]'
export const glass = 'bg-white/[0.08] backdrop-blur-xl border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
export const hhmm = (iso: string | number) =>
  new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })

export const CH_ORDER: CategoryId[] = ['sehitler', 'savas', 'turkiye', 'siyaset', 'ekonomi_tr', 'superlig', 'dunya', 'yapay_zeka', 'ekonomi_global', 'teknoloji']
export const CH_COLORS: Record<CategoryId, string> = {
  savas: '#C2410C', sehitler: '#B91C1C', superlig: '#15803D', yapay_zeka: '#2563EB', teknoloji: '#0E7490',
  turkiye: '#9F1239', siyaset: '#57534E', ekonomi_tr: '#A16207', ekonomi_global: '#4D7C0F', dunya: '#334155',
}

/** Uzak gorsel: yuklenemezse kategori renginde bir zemin gosterir. */
export function Img({ src, cat, className, onClick }: { src?: string; cat: CategoryId; className?: string; onClick?: () => void }) {
  const [bad, setBad] = useState(false)
  if (!src || bad)
    return (
      <div onClick={onClick} className={`${className ?? ''} grid place-items-center`} style={{ background: `linear-gradient(135deg, ${CH_COLORS[cat]}, #09090B)` }}>
        <span className="text-[13px] font-semibold tracking-wide text-white/70 uppercase">{CATEGORIES[cat].label}</span>
      </div>
    )
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} onClick={onClick} className={className} />
}

export function dayLabel(iso: string | number): string {
  const fmt = (d: Date) => d.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' })
  const d = new Date(iso)
  if (fmt(d) === fmt(new Date())) return 'Bugün'
  if (fmt(d) === fmt(new Date(Date.now() - 864e5))) return 'Dün'
  if (fmt(d) === fmt(new Date(Date.now() + 864e5))) return 'Yarın'
  return d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' })
}
