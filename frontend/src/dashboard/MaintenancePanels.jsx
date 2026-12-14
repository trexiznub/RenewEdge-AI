import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Badge, EmptyState } from '../components/ui'
import { fmtDay, fmtWeekday, toneForPriority } from '../components/format'

const DOT = { High: 'bg-danger', Medium: 'bg-amber', Low: 'bg-emerald' }

export function TaskList({ tasks, limit = 8 }) {
  if (!tasks.length) return <EmptyState icon={CheckCircle2} title="No open work orders">Everything is up to date.</EmptyState>
  return (
    <ul>
      {tasks.slice(0, limit).map((t) => (
        <li key={t.job_id} className="flex items-center justify-between gap-3 border-b border-line/10 py-3 last:border-0">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[t.priority]}`} />
            <div className="min-w-0">
              <div className="truncate text-[13.5px] font-medium">{t.type}: {t.turbine_id}{t.description ? ` · ${t.description}` : ''}</div>
              <div className="text-[11.5px] text-faint">{t.site} · {t.technician} · {t.status}</div>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <Badge tone={toneForPriority(t.priority)}>{t.priority}</Badge>
            <div className={`mt-1 font-mono text-[11px] ${t.overdue ? 'text-danger' : 'text-faint'}`}>{t.overdue ? `${Math.abs(t.due_in_days)}d overdue` : t.due_in_days === 0 ? 'due today' : `in ${t.due_in_days}d`}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function TechnicianPanel({ rows }) {
  if (!rows.length) return <EmptyState title="No assigned work">Add a technician column to your maintenance file.</EmptyState>
  const max = Math.max(...rows.map((r) => r.open_jobs), 1)
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.technician}>
          <div className="mb-1 flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-ink/10 font-mono text-[11px] text-brand">{r.technician.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
            <div className="min-w-0 flex-1"><div className="truncate text-[13px]">{r.technician}</div><div className="truncate text-[11px] text-faint">{(r.sites || []).join(', ') || '—'}</div></div>
            <span className="num text-xs text-muted">{r.open_jobs} open{r.high_priority ? <span className="text-danger"> · {r.high_priority} high</span> : null}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-gradient-to-r from-brand to-emerald" style={{ width: `${(r.open_jobs / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export function MaintenanceCalendar({ days }) {
  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map((d, i) => (
        <div key={d.date} className={`min-h-[84px] rounded-xl border p-2 ${i === 0 ? 'border-brand/40 bg-brand/5' : 'border-line/10 bg-ink/[0.03]'}`}>
          <div className="flex items-baseline justify-between"><span className="font-mono text-[10px] uppercase text-faint">{i === 0 ? 'Today' : fmtWeekday(d.date)}</span><span className="num text-[11px] text-muted">{fmtDay(d.date).slice(0, 2)}</span></div>
          <div className="mt-1.5 grid gap-1">
            {d.jobs.slice(0, 3).map((j) => <div key={j.job_id} className={`truncate rounded px-1.5 py-0.5 font-mono text-[10px] ${j.priority === 'High' ? 'bg-danger/15 text-danger' : j.priority === 'Medium' ? 'bg-amber/15 text-amber' : 'bg-emerald/15 text-emerald'}`} title={`${j.type} ${j.turbine_id}`}>{j.turbine_id}</div>)}
            {d.jobs.length > 3 && <div className="text-[10px] text-faint">+{d.jobs.length - 3} more</div>}
          </div>
        </div>
      ))}
    </div>
  )
}

export function AlertList({ alerts, limit = 6 }) {
  if (!alerts.length) return <EmptyState icon={CheckCircle2} title="No equipment alerts">All turbines are within normal operating ranges.</EmptyState>
  return (
    <ul className="grid gap-2.5">
      {alerts.slice(0, limit).map((a) => (
        <li key={a.turbine_id} className={`flex gap-3 rounded-xl border p-3 ${a.severity === 'critical' ? 'border-danger/30 bg-danger/5' : 'border-warn/30 bg-warn/5'}`}>
          <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${a.severity === 'critical' ? 'text-danger' : 'text-warn'}`} />
          <div className="min-w-0 text-[12.5px]"><div className="font-medium"><span className="num">{a.turbine_id}</span> <span className="text-faint">· {a.site} · health {Math.round(a.health)}</span></div><div className="mt-0.5 text-muted">{a.message}</div></div>
        </li>
      ))}
    </ul>
  )
}
