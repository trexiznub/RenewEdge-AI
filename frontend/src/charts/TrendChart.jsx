import { useId } from 'react'
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTheme } from '../components/ThemeContext'
import { fmtDay } from '../components/format'

export function ChartTooltip({ active, payload, label, xFormat, yFormat }) {
  const { chart } = useTheme()
  if (!active || !payload?.length) return null
  const rows = payload.filter((p) => p.value != null && !Array.isArray(p.value))
  return (
    <div className="rounded-xl border px-3 py-2 text-xs shadow-card" style={{ background: chart.tip, borderColor: chart.tipBorder, color: chart.text }}>
      <div className="mb-1 font-mono text-[11px] opacity-70">{xFormat ? xFormat(label) : label}</div>
      {rows.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="opacity-70">{p.name}</span>
          <span className="num ml-auto pl-4 font-medium">{yFormat ? yFormat(p.value) : p.value}</span>
        </div>
      ))}
    </div>
  )
}

/** Multi-series line/area chart. series: [{ key, label, color, type: 'area'|'line'|'band', lowKey, highKey, dashed }] */
export default function TrendChart({ data, xKey = 'date', series, height = 240, yFormat, xFormat = fmtDay, yDomain, legend = false }) {
  const { chart } = useTheme()
  const uid = useId().replace(/:/g, '')
  const rows = data.map((r) => {
    const o = { ...r }
    series.filter((s) => s.type === 'band').forEach((s) => { o[s.key] = r[s.lowKey] != null && r[s.highKey] != null ? [r[s.lowKey], r[s.highKey]] : null })
    return o
  })
  return (
    <div style={{ height }} role="img" aria-label="Trend chart">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={s.type === 'band' ? 0.18 : 0.3} />
                <stop offset="100%" stopColor={s.color} stopOpacity={s.type === 'band' ? 0.08 : 0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke={chart.grid} vertical={false} />
          <XAxis dataKey={xKey} tickFormatter={xFormat} tick={{ fill: chart.axis, fontSize: 10.5 }} axisLine={false} tickLine={false} minTickGap={28} />
          <YAxis tickFormatter={yFormat} tick={{ fill: chart.axis, fontSize: 10.5 }} axisLine={false} tickLine={false} domain={yDomain || ['auto', 'auto']} width={52} />
          <Tooltip content={<ChartTooltip xFormat={xFormat} yFormat={yFormat} />} />
          {legend && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: chart.axis }} />}
          {series.map((s) => (s.type === 'line'
            ? <Line key={s.key} dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2.2} dot={false} strokeDasharray={s.dashed ? '5 4' : undefined} connectNulls isAnimationActive />
            : <Area key={s.key} dataKey={s.key} name={s.label} type="monotone" stroke={s.type === 'band' ? 'none' : s.color} strokeWidth={2.2}
                fill={`url(#${uid}-${s.key})`} connectNulls legendType={s.type === 'band' ? 'none' : undefined} dot={false} />))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
