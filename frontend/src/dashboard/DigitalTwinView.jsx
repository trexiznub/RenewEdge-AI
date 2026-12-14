import { healthColor } from '../components/format'

const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function Turbine({ t, x, y, s, selected, onSelect, showLabel }) {
  const cf = t.energy_today != null && t.capacity_mw ? Math.min(1, t.energy_today / (t.capacity_mw * 24)) : 0.15
  const dur = (7 - 5.6 * Math.max(0.03, cf)).toFixed(2)
  const color = healthColor(t.health)
  const blades = [0, 120, 240]
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} onClick={() => onSelect(t.turbine_id)} style={{ cursor: 'pointer' }} role="button" aria-label={`Turbine ${t.turbine_id}, health ${t.health}`}>
      {selected && <circle cx="0" cy="-70" r="46" fill="none" stroke="#00AEEF" strokeWidth="2" strokeDasharray="4 4" />}
      <path d="M-4 0 L-1.6 -70 L1.6 -70 L4 0 Z" fill="currentColor" opacity=".35" />
      <g transform="translate(0,-70)">
        <g>
          {!reduced && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={`${dur}s`} repeatCount="indefinite" />}
          {blades.map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0 L-3.2 -36 Q0 -42 3.2 -36 Z" fill={color} opacity=".92" />)}
        </g>
        <circle r="4.5" fill={color} /><circle r="1.8" fill="#071321" />
      </g>
      <circle cx="0" cy="6" r="3" fill={color}><title>{t.turbine_id}</title></circle>
      {showLabel && <text x="0" y="22" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono" fill="currentColor" opacity=".6">{t.turbine_id.split('-').pop()}</text>}
    </g>
  )
}

/** Data-driven site twin: rotor speed follows today's output, colour follows health, power flows to the grid. */
export default function DigitalTwinView({ turbines, selected, onSelect }) {
  const n = Math.max(turbines.length, 1)
  const cols = Math.min(n, Math.ceil(Math.sqrt(n * 1.8)))
  const rows = Math.ceil(n / cols)
  const busY = 378
  // Each turbine needs ~112 units above its base (tower + blade) and ~22 below (label). Rows share the
  // space above the bus, and odd rows are shifted half a cell so cables don't run through the row below.
  const stagger = rows > 1 ? 0.5 : 0
  const cellW = 640 / (cols + stagger), rowH = (busY - 40) / rows
  const s = Math.min(1, cellW / 110, rowH / 140)
  const pos = turbines.map((t, i) => {
    const row = Math.floor(i / cols)
    return { t, x: 40 + (i % cols + 0.5 + (row % 2) * stagger) * cellW, y: 20 + (row + 1) * rowH - 24 * s }
  })
  return (
    <svg viewBox="0 0 820 440" className="w-full text-ink" role="group" aria-label="Digital twin of the selected wind farm">
      <rect x="0" y="0" width="820" height="440" rx="18" fill="currentColor" opacity=".02" />
      {Array.from({ length: 11 }).map((_, i) => <line key={i} x1={i * 82} y1="0" x2={i * 82} y2="440" stroke="currentColor" opacity=".04" />)}
      {Array.from({ length: 6 }).map((_, i) => <line key={i} x1="0" y1={i * 88} x2="820" y2={i * 88} stroke="currentColor" opacity=".04" />)}
      {pos.map(({ t, x, y }) => <line key={`f${t.turbine_id}`} x1={x} y1={y + 6} x2={x} y2={busY} stroke="#00AEEF" strokeWidth="1.6" className="flow-line" opacity=".5" />)}
      <line x1="40" y1={busY} x2="700" y2={busY} stroke="#00C853" strokeWidth="3" className="flow-line" />
      <rect x="700" y={busY - 28} width="64" height="56" rx="10" fill="currentColor" opacity=".08" stroke="#00C853" strokeOpacity=".6" />
      <text x="732" y={busY + 4} textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono" fill="#00C853">SUBST.</text>
      <line x1="764" y1={busY} x2="800" y2={busY} stroke="#00C853" strokeWidth="3" className="flow-line" />
      <text x="800" y={busY - 10} textAnchor="end" fontSize="10" fontFamily="IBM Plex Mono" fill="currentColor" opacity=".6">GRID</text>
      {pos.map(({ t, x, y }) => <Turbine key={t.turbine_id} t={t} x={x} y={y} s={s} selected={selected === t.turbine_id} onSelect={onSelect} showLabel={n <= 14} />)}
    </svg>
  )
}
