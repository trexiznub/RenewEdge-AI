import { useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Loader2, UploadCloud } from 'lucide-react'
import { api } from '../api/client'
import { useData } from '../api/DataContext'
import { useToast } from '../components/Toast'
import { Card } from '../components/ui'

/** Drag-and-drop uploader. Files are auto-matched to a dataset by their column headers. */
export default function UploadPanel({ onStatus }) {
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState([])
  const input = useRef(null)
  const { bump } = useData()
  const toast = useToast()

  async function send(files) {
    if (!files?.length) return
    setBusy(true)
    try {
      const res = await api.upload(files)
      setResults(res.results)
      onStatus?.(res.status)
      const ok = res.results.filter((r) => r.ok).length
      if (ok) { bump(); toast(`${ok} file${ok > 1 ? 's' : ''} loaded. Dashboards updated.`) }
      if (ok < res.results.length) toast(`${res.results.length - ok} file(s) could not be loaded. See details below.`, 'error')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <Card className="p-6">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); send(e.dataTransfer.files) }}
        className={`grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${drag ? 'border-brand bg-brand/10' : 'border-line/15 hover:border-brand/50 hover:bg-ink/[0.03]'}`}
        onClick={() => input.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
        aria-label="Upload data files">
        {busy ? <Loader2 className="h-9 w-9 animate-spin text-brand" /> : <UploadCloud className="h-9 w-9 text-brand" />}
        <div className="mt-3 font-display text-lg font-semibold">{busy ? 'Validating and loading…' : 'Drop your files here, or click to browse'}</div>
        <p className="mt-1 max-w-lg text-sm text-muted">CSV or Excel. Upload several at once: RenewEdge recognises turbines, generation, maintenance, weather and ESG files from their column headers, and cleans them automatically.</p>
        <input ref={input} type="file" multiple accept=".csv,.tsv,.txt,.xlsx,.xls" className="hidden" onChange={(e) => send(e.target.files)} />
      </div>

      {results.length > 0 && (
        <ul className="mt-5 grid gap-3" aria-live="polite">
          {results.map((r, i) => (
            <li key={i} className={`rounded-xl border p-4 text-sm ${r.ok ? 'border-emerald/25 bg-emerald/5' : 'border-danger/30 bg-danger/5'}`}>
              <div className="flex items-start gap-3">
                {r.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />}
                <div className="min-w-0">
                  <div className="font-medium">{r.filename}{r.ok && <span className="text-muted"> → {r.label} · {r.rows_kept.toLocaleString('en-IN')} rows loaded</span>}</div>
                  {!r.ok && <p className="mt-1 text-muted">{r.error}</p>}
                  {!r.ok && Array.isArray(r.expected) && <p className="mt-1 text-xs text-faint">Expected columns: {r.expected.join(', ')}{r.found?.length ? ` · Found: ${r.found.join(', ')}` : ''}</p>}
                  {r.ok && r.warnings?.map((w) => <p key={w} className="mt-1 text-xs text-warn">⚠ {w}</p>)}
                  {r.ok && r.unfilled_optional?.length > 0 && <p className="mt-1 text-xs text-faint">Optional columns not found: {r.unfilled_optional.join(', ')}. Related charts will show what they can.</p>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
