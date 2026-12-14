import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useTheme } from '../components/ThemeContext'

export const PALETTE = ['#00AEEF', '#00C853', '#FF8A34', '#FFC107', '#7C8CF8', '#FF5A5A', '#2DD4BF', '#A78BFA']

/** Donut with a centre label and a legend. data: [{ name, value }] */
export default function DonutChart({ data, height = 230, valueFormat = (v) => v, centerLabel, centerSub, colors = PALETTE }) {
  const { chart } = useTheme()
  return (
    <div>
      <div className="relative" style={{ height }} role="img" aria-label="Donut chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={2} stroke="none">
              {data.map((d, i) => <Cell key={d.name} fill={colors[i % colors.length]} />)}
            </Pie>
            <Tooltip formatter={(v) => valueFormat(v)} contentStyle={{ background: chart.tip, border: `1px solid ${chart.tipBorder}`, borderRadius: 12, fontSize: 12, color: chart.text }} itemStyle={{ color: chart.text }} />
          </PieChart>
        </ResponsiveContainer>
        {centerLabel && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div><div className="num text-xl font-semibold">{centerLabel}</div>{centerSub && <div className="text-[11px] text-faint">{centerSub}</div>}</div>
          </div>
        )}
      </div>
      <ul className="mt-3 grid gap-1.5 text-xs">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2 text-muted">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[i % colors.length] }} />
            <span className="truncate">{d.name}</span><span className="num ml-auto text-ink">{valueFormat(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
