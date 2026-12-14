import { useMemo } from 'react'
import { IndianRupee, PiggyBank, TimerOff, Wrench } from 'lucide-react'
import { useApi } from '../api/hooks'
import { Async, Card, CardHeader, PageHeader, Skeleton } from '../components/ui'
import { fmtDate, fmtDay, fmtInr, fmtMonth, fmtNum, fmtPct, inrScale, shortSite } from '../components/format'
import { StatCard } from '../dashboard/KpiGrid'
import TrendChart from '../charts/TrendChart'
import BarsChart from '../charts/BarsChart'
import DonutChart from '../charts/DonutChart'

function Body({ d }) {
  const k = d.kpis
  const rs = useMemo(() => inrScale(Math.max(...d.monthly.map((m) => m.revenue), 1)), [d])
  const ds = useMemo(() => inrScale(Math.max(...d.forecast.series.map((p) => p.high ?? p.actual ?? 0), 1)), [d])
  const cs = useMemo(() => inrScale(Math.max(...d.monthly.map((m) => Math.max(m.maintenance_cost, m.downtime_cost)), 1)), [d])
  const scale = (rows, keys, div) => rows.map((r) => ({ ...r, ...Object.fromEntries(keys.map((x) => [x, r[x] == null ? null : r[x] / div])) }))
  const monthly = scale(d.monthly, ['revenue', 'maintenance_cost', 'downtime_cost'], rs.div)
  const costs = scale(d.monthly, ['maintenance_cost', 'downtime_cost'], cs.div)
  const fc = scale(d.forecast.series, ['actual', 'forecast', 'low', 'high'], ds.div)
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IndianRupee} label="Revenue (30d)" value={fmtInr(k.revenue_30d)} />
        <StatCard icon={Wrench} label="Maintenance cost (30d)" value={fmtInr(k.maintenance_cost_30d)} tone="text-warn" />
        <StatCard icon={TimerOff} label="Estimated downtime loss (30d)" value={fmtInr(k.downtime_cost_30d)} tone="text-danger" />
        <StatCard icon={PiggyBank} label="Retained after maintenance" value={fmtPct(k.retained_pct)} tone="text-emerald" sub={<span className="font-mono text-[11.5px] text-muted">{fmtInr(k.net_30d)}</span>} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2"><CardHeader title="Revenue outlook" subtitle={`Last 30 days and next ${d.forecast.horizon_days} days (${ds.unit} per day). Run-rate ${fmtInr(d.forecast.daily_run_rate)}/day`} />
          <TrendChart data={fc} height={260} series={[
            { key: 'band', label: 'Range', color: '#00AEEF', type: 'band', lowKey: 'low', highKey: 'high' },
            { key: 'actual', label: 'Actual', color: '#00C853', type: 'line' },
            { key: 'forecast', label: 'Forecast', color: '#00AEEF', type: 'line', dashed: true }]}
            yFormat={(v) => fmtNum(v, ds.digits)} legend />
          <p className="mt-3 text-xs text-muted">Projected revenue for the next {d.forecast.horizon_days} days: <b className="text-ink">{fmtInr(d.forecast.projected_revenue)}</b>. A 7-day run-rate with a damped trend; the band widens with recent day-to-day volatility.</p></Card>
        <Card className="p-5"><CardHeader title="Revenue by site" subtitle="Last 30 days" />
          <DonutChart data={d.by_site.map((s) => ({ name: shortSite(s.site), value: s.revenue }))} valueFormat={fmtInr} centerLabel={fmtInr(k.revenue_30d)} centerSub="30 days" /></Card>
        <Card className="p-5"><CardHeader title="Monthly revenue" subtitle={rs.unit} />
          <BarsChart data={monthly} xKey="month" xFormat={fmtMonth} bars={[{ key: 'revenue', label: 'Revenue', color: '#00C853' }]} yFormat={(v) => fmtNum(v, rs.digits)} /></Card>
        <Card className="p-5"><CardHeader title="Monthly costs" subtitle={`${cs.unit} · maintenance jobs and estimated downtime loss`} />
          <BarsChart data={costs} xKey="month" xFormat={fmtMonth} bars={[{ key: 'maintenance_cost', label: 'Maintenance', color: '#FF8A34' }, { key: 'downtime_cost', label: 'Downtime loss', color: '#FF5A5A' }]} yFormat={(v) => fmtNum(v, cs.digits)} /></Card>
        <Card className="p-5"><CardHeader title="Cost by site" subtitle="Last 30 days" />
          <div className="overflow-x-auto"><table className="w-full text-[12.5px]">
            <thead><tr className="border-b border-line/10 text-left text-[11px] uppercase tracking-wider text-faint"><th className="py-2 font-medium">Site</th><th className="py-2 text-right font-medium">Maint.</th><th className="py-2 text-right font-medium">Downtime</th></tr></thead>
            <tbody>{d.by_site.map((s) => <tr key={s.site} className="border-b border-line/10 last:border-0"><td className="py-2">{shortSite(s.site)}</td><td className="num py-2 text-right text-muted">{fmtInr(s.maintenance_cost)}</td><td className="num py-2 text-right text-muted">{fmtInr(s.downtime_cost)}</td></tr>)}</tbody>
          </table></div></Card>
      </div>
      <p className="mt-5 text-xs text-faint">Revenue = energy × tariff (set in Data Center). Downtime loss = estimated energy not generated while stopped × tariff. "Retained" only subtracts maintenance job costs from your file; it is not a full operating margin. Latest data: {fmtDate(d.as_of)}; the first month may be partial.</p>
    </>
  )
}

export default function Financial() {
  const f = useApi('/financial')
  return (
    <>
      <PageHeader title="Financial Intelligence" subtitle="Revenue, maintenance cost and downtime loss tied directly to turbine-level generation." />
      <Async state={f} skeleton={<div className="grid gap-4"><Skeleton className="h-28" /><Skeleton className="h-80" /></div>}>{(d) => <Body d={d} />}</Async>
    </>
  )
}
