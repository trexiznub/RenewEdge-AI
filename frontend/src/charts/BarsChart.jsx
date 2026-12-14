import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTheme } from '../components/ThemeContext'
import { ChartTooltip } from './TrendChart'

/** Grouped or stacked bars. bars: [{ key, label, color }] */
export default function BarsChart({ data, xKey, bars, height = 240, stacked = false, yFormat, xFormat, legend = bars.length > 1, yDomain }) {
  const { chart } = useTheme()
  return (
    <div style={{ height }} role="img" aria-label="Bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 8, left: -8, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid stroke={chart.grid} vertical={false} />
          <XAxis dataKey={xKey} tickFormatter={xFormat} tick={{ fill: chart.axis, fontSize: 10.5 }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={14} />
          <YAxis tickFormatter={yFormat} tick={{ fill: chart.axis, fontSize: 10.5 }} axisLine={false} tickLine={false} width={52} domain={yDomain || [0, 'auto']} />
          <Tooltip cursor={{ fill: chart.grid }} content={<ChartTooltip xFormat={xFormat} yFormat={yFormat} />} />
          {legend && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: chart.axis }} />}
          {bars.map((b, i) => (
            <Bar key={b.key} dataKey={b.key} name={b.label} fill={b.color} stackId={stacked ? 's' : undefined}
              radius={stacked ? (i === bars.length - 1 ? [5, 5, 0, 0] : 0) : [5, 5, 0, 0]} maxBarSize={38} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
