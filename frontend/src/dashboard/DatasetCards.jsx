import { useRef } from 'react'
import { Download, RotateCcw, Upload } from 'lucide-react'
import { api } from '../api/client'
import { useData } from '../api/DataContext'
import { useToast } from '../components/Toast'
import { Badge, Card } from '../components/ui'
import { fmtDate, fmtNum } from '../components/format'

function DatasetCard({ d, onStatus }) {
  const file = useRef(null)
  const { bump } = useData()
  const toast = useToast()

  async function replace(files) {
    if (!files?.length) return
    try {
      const res = await api.upload(files, d.name)
      onStatus(res.status)
      const r = res.results[0]
      if (r.ok) { bump(); toast(`${d.label} replaced: ${r.rows_kept.toLocaleString('en-IN')} rows.`) } else toast(r.error, 'error')
    } catch (e) { toast(e.message, 'error') }
    if (file.current) file.current.value = ''
  }
  async function revert() {
    try { onStatus(await api.del(`/datasets/${d.name}`)); bump(); toast(`${d.label} reverted to sample data.`, 'info') } catch (e) { toast(e.message, 'error') }
  }

  return (
    <Card className="flex flex-col p-5">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h4 className="text-[15px] font-semibold">{d.label}</h4>
        <Badge tone={d.source === 'uploaded' ? 'blue' : d.source === 'sample' ? 'gray' : 'orange'}>{d.source === 'missing' ? (d.optional_dataset ? 'not provided' : 'missing') : d.source}</Badge>
      </div>
      <p className="mb-3 text-[12.5px] text-muted">{d.description}</p>
      <div className="mb-3 grid grid-cols-2 gap-2 text-[12px]">
        <div><div className="num text-base">{fmtNum(d.rows)}</div><div className="text-faint">rows</div></div>
        <div><div className="num text-[13px]">{d.date_min ? `${fmtDate(d.date_min)} to ${fmtDate(d.date_max)}` : '—'}</div><div className="text-faint">date range</div></div>
      </div>
      <div className="mb-1 text-[11px] uppercase tracking-wider text-faint">Required columns</div>
      <div className="mb-3 flex flex-wrap gap-1.5">{d.required.map((c) => <code key={c} className="rounded bg-ink/[0.07] px-1.5 py-0.5 font-mono text-[11px]">{c}</code>)}</div>
      <div className="mb-1 text-[11px] uppercase tracking-wider text-faint">Optional</div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {d.optional.map((c) => <code key={c} className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${d.unfilled_optional.includes(c) ? 'bg-ink/[0.04] text-faint line-through' : 'bg-emerald/10 text-emerald'}`}>{c}</code>)}
      </div>
      {d.error && <p className="mb-3 text-xs text-danger">{d.error}</p>}
      <div className="mt-auto flex flex-wrap gap-2">
        <button className="btn btn-ghost !px-3 !py-2 text-xs" onClick={() => file.current?.click()}><Upload className="h-3.5 w-3.5" /> Replace</button>
        <a className="btn btn-ghost !px-3 !py-2 text-xs" href={api.url(`/datasets/${d.name}/template`)} download><Download className="h-3.5 w-3.5" /> Template</a>
        {d.source === 'uploaded' && <button className="btn btn-ghost !px-3 !py-2 text-xs" onClick={revert}><RotateCcw className="h-3.5 w-3.5" /> Use sample</button>}
        <input ref={file} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" className="hidden" onChange={(e) => replace(e.target.files)} />
      </div>
    </Card>
  )
}

export default function DatasetCards({ datasets, onStatus }) {
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{datasets.map((d) => <DatasetCard key={d.name} d={d} onStatus={onStatus} />)}</div>
}
