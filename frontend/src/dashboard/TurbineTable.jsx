import { Fragment, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Search } from 'lucide-react'
import { Badge, EmptyState } from '../components/ui'
import { fmtDate, fmtNum, healthColor, toneForPriority } from '../components/format'

const PAGE = 10

export default function TurbineTable({ rows }) {
  const [q, setQ] = useState('')
  const [site, setSite] = useState('')
  const [pri, setPri] = useState('')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(null)
  const sites = useMemo(() => [...new Set(rows.map((r) => r.site))].sort(), [rows])
  const filtered = useMemo(() => rows.filter((r) =>
    (!site || r.site === site) && (!pri || r.priority === pri) && (!q || `${r.turbine_id} ${r.site} ${r.manufacturer}`.toLowerCase().includes(q.toLowerCase()))), [rows, q, site, pri])
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const view = filtered.slice(page * PAGE, page * PAGE + PAGE)
  const reset = (fn) => (e) => { fn(e.target.value); setPage(0) }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input className="input pl-9" placeholder="Search turbine, site or manufacturer" value={q} onChange={reset(setQ)} aria-label="Search turbines" />
        </div>
        <select className="input w-auto" value={site} onChange={reset(setSite)} aria-label="Filter by site"><option value="">All sites</option>{sites.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input w-auto" value={pri} onChange={reset(setPri)} aria-label="Filter by priority"><option value="">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select>
      </div>

      {filtered.length === 0 ? <EmptyState title="No turbines match">Try clearing the filters.</EmptyState> : (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-line/10 text-left text-[11px] uppercase tracking-wider text-faint">
                {['', 'Turbine ID', 'Site', 'Manufacturer', 'Health', 'Gearbox temp', 'Downtime (30d)', 'Last maintenance', 'Priority'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2.5 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {view.map((r) => (
                <Fragment key={r.turbine_id}>
                  <tr className="cursor-pointer border-b border-line/10 transition hover:bg-ink/[0.04]" onClick={() => setOpen(open === r.turbine_id ? null : r.turbine_id)}>
                    <td className="w-8 px-3 py-3 text-faint">{open === r.turbine_id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</td>
                    <td className="num whitespace-nowrap px-3 py-3 text-ink">{r.turbine_id}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">{r.site}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">{r.manufacturer}</td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="mr-2 inline-block h-1.5 w-16 overflow-hidden rounded-full bg-ink/10 align-middle"><i className="block h-full rounded-full" style={{ width: `${r.health}%`, background: healthColor(r.health) }} /></span>
                      <span className="num">{fmtNum(r.health)}</span>
                    </td>
                    <td className="num whitespace-nowrap px-3 py-3 text-muted">{r.temp_latest != null ? `${fmtNum(r.temp_latest)}°C` : r.temp_14d != null ? `${fmtNum(r.temp_14d)}°C` : '—'}</td>
                    <td className="num whitespace-nowrap px-3 py-3 text-muted">{r.downtime_30d != null ? `${fmtNum(r.downtime_30d, 1)} h` : '—'}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">{fmtDate(r.last_maintenance)}</td>
                    <td className="px-3 py-3"><Badge tone={toneForPriority(r.priority)}>{r.priority}</Badge></td>
                  </tr>
                  {open === r.turbine_id && (
                    <tr className="border-b border-line/10 bg-ink/[0.03]">
                      <td />
                      <td colSpan={8} className="px-3 py-3 text-[12.5px] text-muted">
                        <span className="text-ink">{r.model || r.manufacturer}</span> · {fmtNum(r.capacity_mw, 1)} MW · capacity factor (14d) {r.capacity_factor_14d != null ? `${fmtNum(r.capacity_factor_14d * 100, 1)}%` : '—'}
                        {r.factors?.length ? <ul className="mt-1.5 list-disc pl-5 text-warn">{r.factors.map((f) => <li key={f}>{f}</li>)}</ul> : <div className="mt-1.5 text-emerald">No issues detected in the last 14 days.</div>}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <span>{filtered.length} of {rows.length} turbines · worst health first</span>
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost !px-3 !py-1.5" disabled={page === 0} onClick={() => setPage(page - 1)}>Prev</button>
          <span className="num">{page + 1} / {pages}</span>
          <button className="btn btn-ghost !px-3 !py-1.5" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
    </div>
  )
}
