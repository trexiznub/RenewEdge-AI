import { useApi } from '../api/hooks'
import { Async, Badge, Card, CardHeader, EmptyState, PageHeader, Skeleton } from '../components/ui'
import { fmtDate, fmtInr, fmtMonth, toneForPriority } from '../components/format'
import { StatCard } from '../dashboard/KpiGrid'
import { AlertList, MaintenanceCalendar, TaskList, TechnicianPanel } from '../dashboard/MaintenancePanels'
import RiskList from '../dashboard/RiskList'
import BarsChart from '../charts/BarsChart'
import { AlertTriangle, CalendarClock, CheckCircle2, ClipboardList, Flame } from 'lucide-react'

export default function Maintenance() {
  const m = useApi('/maintenance')
  const ins = useApi('/ai/insights')
  return (
    <>
      <PageHeader title="Maintenance Intelligence" subtitle="Priority work orders, technician load, upcoming inspections and equipment alerts, ranked by asset risk." />
      <Async state={m} skeleton={<div className="grid gap-4"><Skeleton className="h-28" /><Skeleton className="h-96" /></div>}>
        {(d) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard icon={ClipboardList} label="Open jobs" value={d.kpis.open} sub={<span className="font-mono text-[11.5px] text-muted">{d.kpis.in_progress} in progress</span>} />
              <StatCard icon={Flame} label="High priority" value={d.kpis.high_priority} tone="text-danger" />
              <StatCard icon={AlertTriangle} label="Overdue" value={d.kpis.overdue} tone="text-warn" />
              <StatCard icon={CheckCircle2} label="Completed (30d)" value={d.kpis.completed_30d} tone="text-emerald" sub={<span className="font-mono text-[11.5px] text-muted">{fmtInr(d.kpis.cost_30d_inr)}</span>} />
            </div>
            <div className="mt-6 grid gap-6 xl:grid-cols-3">
              <Card className="p-5 xl:col-span-2"><CardHeader title="Priority work orders" subtitle="Highest priority first, then oldest due date" /><TaskList tasks={d.tasks} limit={8} /></Card>
              <Card className="p-5"><CardHeader title="Technician allocation" subtitle="Open jobs per technician" /><TechnicianPanel rows={d.technicians} /></Card>
              <Card className="p-5 xl:col-span-3"><CardHeader title="Next 14 days" subtitle="Scheduled jobs by day" /><div className="overflow-x-auto"><div className="min-w-[760px]"><MaintenanceCalendar days={d.calendar.slice(0, 7)} /><div className="mt-2"><MaintenanceCalendar days={d.calendar.slice(7)} /></div></div></div></Card>
              <Card className="p-5"><CardHeader title="Equipment alerts" subtitle="Turbines flagged by health score" /><AlertList alerts={d.alerts} /></Card>
              <Card className="p-5"><CardHeader title="Predictive failure risk" subtitle="Trend-based, explainable" />
                <Async state={ins} skeleton={<Skeleton className="h-64" />}>{(i) => <RiskList risks={i.top_risks} />}</Async></Card>
              <Card className="p-5"><CardHeader title="Planned vs reactive" subtitle="Jobs per month, last 6 months" />
                <BarsChart height={230} data={d.trend} xKey="month" xFormat={fmtMonth} stacked bars={[{ key: 'planned', label: 'Planned', color: '#00AEEF' }, { key: 'reactive', label: 'Reactive', color: '#FF5A5A' }]} /></Card>
              <Card className="p-5 xl:col-span-3"><CardHeader title="Upcoming inspections and services" subtitle="Next 30 days" />
                {d.upcoming.length === 0 ? <EmptyState icon={CalendarClock} title="Nothing scheduled">No inspections or preventive services in the next 30 days.</EmptyState> : (
                  <div className="overflow-x-auto"><table className="w-full text-[13px]"><tbody>
                    {d.upcoming.map((j) => <tr key={j.job_id} className="border-b border-line/10 last:border-0"><td className="num py-2.5 pr-4">{j.turbine_id}</td><td className="pr-4 text-muted">{j.site}</td><td className="pr-4 text-muted">{j.type}</td><td className="pr-4 text-muted">{fmtDate(j.scheduled_date)}</td><td className="pr-4 num text-faint">in {j.due_in_days}d</td><td><Badge tone={toneForPriority(j.priority)}>{j.priority}</Badge></td></tr>)}
                  </tbody></table></div>)}
              </Card>
            </div>
          </>
        )}
      </Async>
    </>
  )
}
