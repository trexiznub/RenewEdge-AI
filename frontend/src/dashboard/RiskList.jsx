import { CheckCircle2 } from 'lucide-react'
import { Badge, EmptyState } from '../components/ui'
import { fmtNum } from '../components/format'

const TONE = { High: 'red', Medium: 'yellow', Low: 'green' }

/** Ranked failure-risk list from /ai/insights. */
export default function RiskList({ risks, limit = 5 }) {
  const rows = risks.filter((r) => r.band !== 'Low').slice(0, limit)
  if (!rows.length) return <EmptyState icon={CheckCircle2} title="No elevated failure risk">No turbine currently scores as medium or high risk.</EmptyState>
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.turbine_id} className="rounded-xl border border-line/10 bg-ink/[0.03] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0"><span className="num text-[13px] font-medium">{r.turbine_id}</span><span className="ml-2 truncate text-[11.5px] text-faint">{r.site}</span></div>
            <Badge tone={TONE[r.band]}>risk {fmtNum(r.risk)}</Badge>
          </div>
          {r.reasons?.[0] && <div className="mt-1.5 text-[12px] text-muted">{r.reasons[0]}</div>}
          <div className="mt-1 text-[12px] text-brand">{r.action}</div>
        </li>
      ))}
    </ul>
  )
}
