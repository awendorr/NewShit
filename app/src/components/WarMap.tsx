import { memo, useMemo } from 'react'
import { geoMercator, geoPath, geoGraticule10 } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import world from 'world-atlas/countries-50m.json'
import type { ConflictEvent } from '../data/types'

const topo = world as unknown as Topology<{ countries: GeometryCollection }>
const LAND = feature(topo, topo.objects.countries)
const BORDERS = mesh(topo, topo.objects.countries, (a, b) => a !== b)
const GRAT = geoGraticule10()

// Temsili cephe hatti (dolduma veri)
const FRONT_UA: [number, number][] = [
  [32.6, 46.6], [33.6, 46.8], [34.9, 47.4], [35.9, 47.6], [36.9, 47.8], [37.6, 48.1],
  [37.9, 48.6], [38.1, 49.0], [37.9, 49.5], [37.7, 49.9], [37.2, 50.3],
]

export interface MapTheme {
  water: string
  land: string
  border: string
  grid?: string
  front?: string
  marker: [string, string, string] // severity 1,2,3
  label?: string
  labelFont?: string
}

interface Props {
  center: [number, number]
  span: number
  events: ConflictEvent[]
  theme: MapTheme
  width?: number
  height?: number
  selectedId?: string
  onSelect?: (id: string) => void
  showLabels?: boolean
  showFront?: boolean
  className?: string
  fit?: 'meet' | 'slice'
}

function WarMapBase({
  center, span, events, theme, width = 400, height = 460, selectedId, onSelect,
  showLabels = true, showFront = true, className, fit = 'meet',
}: Props) {
  const { landD, borderD, gratD, frontD, project } = useMemo(() => {
    const scale = width / ((span * Math.PI) / 180)
    const proj = geoMercator().center(center).scale(scale).translate([width / 2, height / 2])
    const path = geoPath(proj)
    return {
      landD: path(LAND) ?? '',
      borderD: path(BORDERS) ?? '',
      gratD: path(GRAT) ?? '',
      frontD: path({ type: 'LineString', coordinates: FRONT_UA }) ?? '',
      project: proj,
    }
  }, [center, span, width, height])

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio={`xMidYMid ${fit}`} className={className} role="img" aria-label="Çatışma haritası">
      <rect width={width} height={height} fill={theme.water} />
      {theme.grid && <path d={gratD} fill="none" stroke={theme.grid} strokeWidth={0.5} />}
      <path d={landD} fill={theme.land} />
      <path d={borderD} fill="none" stroke={theme.border} strokeWidth={0.7} strokeLinejoin="round" />
      {showFront && theme.front && (
        <path d={frontD} fill="none" stroke={theme.front} strokeWidth={2.2} strokeDasharray="5 3" strokeLinecap="round" />
      )}
      {events.map((e, i) => {
        const p = project([e.lng, e.lat])
        if (!p || p[0] < -20 || p[0] > width + 20 || p[1] < -20 || p[1] > height + 20) return null
        const color = theme.marker[e.severity - 1]
        const sel = e.id === selectedId
        const r = 3 + e.severity * 1.6
        return (
          <g
            key={e.id}
            transform={`translate(${p[0]},${p[1]})`}
            onClick={() => onSelect?.(e.id)}
            style={{ cursor: onSelect ? 'pointer' : undefined }}
          >
            <circle r={r} fill={color} opacity={0.35} className="map-pulse" style={{ animationDelay: `${i * 0.37}s` }} />
            <circle r={r * 0.62} fill={color} stroke={sel ? theme.label ?? '#fff' : 'none'} strokeWidth={sel ? 2 : 0} />
            {showLabels && (
              <text
                x={r + 4}
                y={3.5}
                fontSize={10.5}
                fill={theme.label ?? '#e4e4e7'}
                style={{ fontFamily: theme.labelFont ?? 'Geist Mono Variable, monospace', paintOrder: 'stroke' }}
                stroke={theme.water}
                strokeWidth={3}
              >
                {e.place}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export const WarMap = memo(WarMapBase)
