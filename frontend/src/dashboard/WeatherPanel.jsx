import { AlertTriangle, Cloud, CloudRain, Sun, Wind } from 'lucide-react'
import { Card } from '../components/ui'
import { fmtDay, fmtNum, fmtWeekday } from '../components/format'

export function Compass({ deg = 0, label }) {
  return (
    <div className="relative grid h-28 w-28 shrink-0 place-items-center rounded-full border border-line/15 bg-ink/[0.03]" role="img" aria-label={`Wind from ${label || deg}`}>
      {['N', 'E', 'S', 'W'].map((c, i) => <span key={c} className="absolute font-mono text-[10px] text-faint" style={{ top: i === 0 ? 4 : i === 2 ? 'auto' : '50%', bottom: i === 2 ? 4 : 'auto', left: i === 3 ? 6 : i === 1 ? 'auto' : '50%', right: i === 1 ? 6 : 'auto', transform: i % 2 === 0 ? 'translateX(-50%)' : 'translateY(-50%)' }}>{c}</span>)}
      <svg viewBox="0 0 100 100" className="h-16 w-16 transition-transform duration-1000" style={{ transform: `rotate(${deg}deg)` }}>
        <path d="M50 8 L60 52 L50 46 L40 52 Z" fill="#00AEEF" /><path d="M50 92 L60 52 L50 58 L40 52 Z" fill="currentColor" opacity=".25" />
      </svg>
    </div>
  )
}

const icon = (wind, temp) => (wind >= 12 ? Wind : temp >= 36 ? Sun : wind <= 4 ? Cloud : CloudRain)

export function WeatherCurrent({ current, title }) {
  if (!current) return null
  return (
    <Card className="flex flex-wrap items-center justify-between gap-6 p-6">
      <div>
        <div className="text-sm text-muted">{title}</div>
        <div className="mt-1 font-display text-5xl font-semibold"><span className="num">{current.temperature_c != null ? `${fmtNum(current.temperature_c)}°C` : `${fmtNum(current.wind_speed_ms, 1)} m/s`}</span></div>
        <div className="mt-4 flex gap-6">
          {[['Wind speed', `${fmtNum(current.wind_speed_ms, 1)} m/s`], ['Direction', current.direction_label ? `${current.direction_label} ${fmtNum(current.wind_direction_deg)}°` : '—'],
            ['Humidity', current.humidity_pct != null ? `${fmtNum(current.humidity_pct)}%` : '—'], ['Gust', current.gust_ms != null ? `${fmtNum(current.gust_ms, 1)} m/s` : '—']].map(([k, v]) => (
            <div key={k}><div className="num text-[15px]">{v}</div><div className="text-[11px] text-faint">{k}</div></div>
          ))}
        </div>
      </div>
      <Compass deg={current.wind_direction_deg ?? 0} label={current.direction_label} />
    </Card>
  )
}

export function ForecastRow({ days }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {days.map((d) => {
        const Icon = icon(d.wind_speed_ms, d.temperature_c)
        return (
          <div key={d.date} className="rounded-xl border border-line/10 bg-ink/[0.03] p-4 text-center">
            <div className="font-mono text-[11px] text-faint">{fmtWeekday(d.date)} {fmtDay(d.date).slice(0, 2)}</div>
            <Icon className="mx-auto my-2.5 h-6 w-6 text-brand" />
            <div className="num text-[15px]">{fmtNum(d.wind_speed_ms, 1)} m/s</div>
            <div className="text-[11px] text-faint">gust {fmtNum(d.gust_ms, 0)} · {d.direction_label || '—'}</div>
            {d.expected_mwh != null && <div className="num mt-1.5 text-[11px] text-emerald">{fmtNum(d.expected_mwh)} MWh</div>}
          </div>
        )
      })}
    </div>
  )
}

export const AlertBanner = ({ alerts }) => (
  <div className="grid gap-2">
    {alerts.map((a, i) => (
      <div key={i} className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-[13px] ${a.level === 'critical' ? 'border-danger/30 bg-danger/10 text-danger' : 'border-warn/30 bg-warn/10 text-warn'}`}>
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{a.text}
      </div>
    ))}
  </div>
)
