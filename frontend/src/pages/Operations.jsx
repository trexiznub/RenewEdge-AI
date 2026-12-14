import { useState } from 'react'
import { useApi } from '../api/hooks'
import { Async, Card, CardHeader, PageHeader, Skeleton } from '../components/ui'
import { fmtDate, fmtDay, fmtNum, fmtPct, shortSite } from '../components/format'
import { StatCard } from '../dashboard/KpiGrid'
import TrendChart from '../charts/TrendChart'
import BarsChart from '../charts/BarsChart'
import { Activity, Gauge, TimerOff, Zap } from 'lucide-react'

const RANGES = [14, 30, 90]

export default function Operations() {
  const [days, setDays] = useState(30)
  const ops = useApi('/operations', { days })
  return (
    <>
      <PageHeader title="Operations Intelligence" subtitle="Generation, capacity factor, availability and downtime across the fleet."
        actions={<div className="flex rounded-xl border border-line/10 p-1" role="group" aria-label="Date range">
          {RANGES.map((r) => <button key={r} onClick={() => setDays(r)} className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${days === r ? 'bg-brand text-[#031018]' : 'text-muted hover:text-ink'}`}>{r}d</button>)}
        </div>} />
      <Async state={ops} skeleton={<div className="grid gap-4"><Skeleton className="h-28" /><Skeleton className="h-80" /></div>}>
        {(d) => {
          const s = d.summary
          const availDomain = [Math.floor(Math.min(...d.weekly.map((w) => w.availability ?? 100)) - 2), 100]
          return (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Zap} label={`Energy generated (${d.days}d)`} value={`${fmtNum(s.energy_mwh)} MWh`} />
                <StatCard icon={Gauge} label="Average capacity factor" value={fmtPct(s.avg_capacity_factor)} tone="text-emerald" />
                <StatCard icon={Activity} label="Availability" value={fmtPct(s.availability)} tone="text-emerald" />
                <StatCard icon={TimerOff} label="Downtime hours" value={s.downtime_hours != null ? fmtNum(s.downtime_hours) : '—'} tone="text-warn" />
              </div>
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Card className="p-5 lg:col-span-2"><CardHeader title="Energy generation" subtitle={`MWh per day · to ${fmtDate(d.as_of)}`} />
                  <TrendChart data={d.daily} series={[{ key: 'energy_mwh', label: 'Energy (MWh)', color: '#00AEEF', type: 'area' }]} yFormat={(v) => fmtNum(v)} /></Card>
                <Card className="p-5"><CardHeader title="Capacity factor" subtitle="% of rated output, fleet-wide" />
                  <TrendChart data={d.daily} series={[{ key: 'capacity_factor', label: 'Capacity factor %', color: '#00C853', type: 'area' }]} yFormat={(v) => `${fmtNum(v)}%`} /></Card>
                <Card className="p-5"><CardHeader title="Fleet availability" subtitle="Weekly, % of turbine-hours available" />
                  {s.availability == null ? <p className="py-16 text-center text-sm text-muted">Add a downtime_hours column to generation data to see availability.</p>
                    : <BarsChart data={d.weekly} xKey="date" xFormat={fmtDay} bars={[{ key: 'availability', label: 'Availability %', color: '#00C853' }]} yDomain={availDomain} yFormat={(v) => `${v}%`} />}</Card>
                <Card className="p-5"><CardHeader title="Downtime trend" subtitle="Turbine-hours lost per week" />
                  <BarsChart data={d.weekly} xKey="date" xFormat={fmtDay} bars={[{ key: 'downtime_hours', label: 'Downtime (h)', color: '#FF8A34' }]} yFormat={(v) => fmtNum(v)} /></Card>
                <Card className="p-5"><CardHeader title="Power output by site" subtitle="Average MW vs rated capacity" />
                  <BarsChart data={d.by_site} xKey="site" xFormat={shortSite} bars={[{ key: 'avg_power_mw', label: 'Avg output (MW)', color: '#00AEEF' }, { key: 'capacity_mw', label: 'Capacity (MW)', color: '#5D7690' }]} yFormat={(v) => fmtNum(v)} /></Card>
                <Card className="p-5 lg:col-span-2"><CardHeader title="Site performance" subtitle="Ranked by capacity factor" />
                  <div className="overflow-x-auto"><table className="w-full text-[13px]">
                    <thead><tr className="border-b border-line/10 text-left text-[11px] uppercase tracking-wider text-faint">{['Site', 'Energy (MWh)', 'Avg output (MW)', 'Capacity factor', 'Availability'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
                    <tbody>{d.by_site.map((r) => <tr key={r.site} className="border-b border-line/10"><td className="px-3 py-2.5">{r.site}</td><td className="num px-3 py-2.5 text-muted">{fmtNum(r.energy_mwh)}</td><td className="num px-3 py-2.5 text-muted">{fmtNum(r.avg_power_mw, 1)}</td><td className="num px-3 py-2.5 text-muted">{fmtPct(r.capacity_factor)}</td><td className="num px-3 py-2.5 text-muted">{fmtPct(r.availability)}</td></tr>)}</tbody>
                  </table></div></Card>
              </div>
            </>
          )
        }}
      </Async>
    </>
  )
}
