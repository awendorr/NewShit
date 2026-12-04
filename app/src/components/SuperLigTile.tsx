// Pano'daki Super Lig kutusu: canli/yaklasan maclar + puan durumu (ESPN, data/football.ts)
import type { CSSProperties } from 'react'
import { SoccerBall } from '@phosphor-icons/react'
import { featuredMatches, teamName, useSuperLig, type LigMatch } from '../data/football'

const FORM_COLOR: Record<string, string> = { G: '#16A34A', B: '#A1A1AA', M: '#DC2626' }

function when(m: LigMatch) {
  if (m.state === 'in') return m.clock
  if (m.state === 'post') return 'MS'
  const d = new Date(m.time)
  const day = d.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', weekday: 'short' })
  const today = new Date().toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', weekday: 'short' })
  const hm = d.toLocaleTimeString('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' })
  return day === today ? hm : `${day} ${hm}`
}

export function SuperLigTile({ className, style, onOpen }: { className: string; style?: CSSProperties; onOpen: () => void }) {
  const { data, error } = useSuperLig()
  const live = data?.matches.filter((m) => m.state === 'in').length ?? 0
  const games = data ? featuredMatches(data, 3) : []
  return (
    <div className={className} style={style}>
      <div className="flex items-center gap-2">
        <SoccerBall size={18} />
        <p className="text-[13px] font-semibold">Süper Lig</p>
        {live > 0 && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-[#EF4444]">
            <span className="size-1.5 animate-pulse rounded-full bg-[#EF4444]" /> {live} canlı
          </span>
        )}
        <button onClick={onOpen} className="ml-auto text-[11.5px] text-(--mute)">
          Kanala git
        </button>
      </div>

      {!data && <p className="mt-3 text-[12.5px] text-(--mute)">{error ? 'Maç verisi alınamadı, tekrar denenecek…' : 'Yükleniyor…'}</p>}

      {games.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {games.map((m) => {
            const h = teamName(m.home)
            const a = teamName(m.away)
            const score = m.hs !== null && m.as !== null && m.state !== 'pre'
            return (
              <li key={m.id} className="flex items-center gap-2 rounded-xl bg-(--surface2) px-3 py-2 text-[13px]">
                <span className="flex-1 truncate text-right font-medium">{h.team}</span>
                <span className={`w-12 text-center font-mono font-semibold tabular-nums ${score ? '' : 'text-(--mute)'}`}>
                  {score ? `${m.hs}–${m.as}` : '–'}
                </span>
                <span className="flex-1 truncate font-medium">{a.team}</span>
                <span className={`w-14 text-right text-[11px] ${m.state === 'in' ? 'font-semibold text-[#EF4444]' : 'text-(--mute)'}`}>{when(m)}</span>
              </li>
            )
          })}
        </ul>
      )}

      {data && data.table.length > 0 && (
        <ol className="mt-2 divide-y divide-(--line)">
          {data.table.slice(0, 4).map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-2 text-[13px]">
              <span className="w-4 font-mono text-(--mute)">{t.rank}</span>
              <span className="flex-1 font-medium">{t.team}</span>
              <span className="flex gap-0.5">
                {[...t.form].map((f, j) => (
                  <span key={j} className="size-[7px] rounded-full" style={{ background: FORM_COLOR[f] }} />
                ))}
              </span>
              <span className="w-6 text-right font-mono text-[11.5px] text-(--mute) tabular-nums">{t.played}</span>
              <span className="w-8 text-right font-mono font-medium tabular-nums">{t.points}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
