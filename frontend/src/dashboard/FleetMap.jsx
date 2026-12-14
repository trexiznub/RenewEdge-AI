import { useEffect, useMemo } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet'
import { useTheme } from '../components/ThemeContext'
import { Badge, EmptyState } from '../components/ui'
import { fmtNum, fmtPct, toneForStatus } from '../components/format'
import { MapPin } from 'lucide-react'

const COLORS = { Healthy: '#00C853', Attention: '#FFC107', Critical: '#FF5A5A' }
const TILES = {
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  light: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
}

function Fit({ points }) {
  const map = useMap()
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 7 })
    else if (points.length === 1) map.setView(points[0], 7)
  }, [map, points])
  return null
}

export default function FleetMap({ sites, height = 420 }) {
  const { theme } = useTheme()
  const placed = useMemo(() => sites.filter((s) => s.latitude != null && s.longitude != null), [sites])
  const points = useMemo(() => placed.map((s) => [s.latitude, s.longitude]), [placed])
  if (!placed.length) return <EmptyState icon={MapPin} title="No site coordinates">Add latitude and longitude (or a state name) to the turbine register to see sites on the map.</EmptyState>
  const maxCap = Math.max(...placed.map((s) => s.capacity_mw), 1)
  return (
    <div style={{ height }} className="overflow-hidden rounded-xl">
      <MapContainer center={[22.5, 79]} zoom={5} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer key={theme} url={TILES[theme]} attribution='&copy; OpenStreetMap contributors &copy; CARTO' />
        <Fit points={points} />
        {placed.map((s) => (
          <CircleMarker key={s.site} center={[s.latitude, s.longitude]} radius={9 + 9 * (s.capacity_mw / maxCap)}
            pathOptions={{ color: COLORS[s.status], fillColor: COLORS[s.status], fillOpacity: 0.55, weight: 2 }}>
            <Popup>
              <div className="min-w-[210px]">
                <div className="mb-2 font-display text-sm font-semibold">{s.site}</div>
                {[['State', s.state || '—'], ['Capacity', `${fmtNum(s.capacity_mw, 1)} MW · ${s.turbines} turbines`], ['Availability (7d)', fmtPct(s.availability)],
                  ['Avg health', `${fmtNum(s.avg_health)}/100`], ['At-risk turbines', s.at_risk_turbines]].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-t border-line/10 py-1 text-[12px]"><span className="text-muted">{k}</span><b className="font-mono font-medium">{v}</b></div>
                ))}
                <div className="mt-2"><Badge tone={toneForStatus(s.status)}>{s.status}</Badge></div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}

export const MapLegend = () => (
  <div className="mt-3 flex gap-4 text-[11px] text-muted">
    {Object.entries(COLORS).map(([k, c]) => <span key={k} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: c }} />{k}</span>)}
    <span className="ml-auto text-faint">Marker size = capacity</span>
  </div>
)
