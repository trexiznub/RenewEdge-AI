import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react'
import { api, DEMO } from '../api/client'
import { useApi } from '../api/hooks'
import { useData } from '../api/DataContext'
import { useToast } from '../components/Toast'
import { Async, Card, CardHeader, PageHeader, Skeleton } from '../components/ui'
import UploadPanel from '../dashboard/UploadPanel'
import DatasetCards from '../dashboard/DatasetCards'
import SettingsPanel from '../dashboard/SettingsPanel'
import AdminTokenPanel from '../dashboard/AdminTokenPanel'

export default function DataCenter() {
  const status = useApi('/datasets')
  const { bump } = useData()
  const toast = useToast()
  const noop = () => {}

  async function revertAll() {
    if (!window.confirm('Discard all uploaded files and go back to the sample data?')) return
    try { await api.del('/datasets'); bump(); toast('All uploads removed. Showing sample data.', 'info') } catch (e) { toast(e.message, 'error') }
  }
  const anyUploaded = status.data?.datasets.some((d) => d.source === 'uploaded')

  return (
    <>
      <PageHeader title="Data Center" subtitle="Upload your own files and every dashboard, forecast, report and Copilot answer recalculates from them."
        actions={anyUploaded && <button className="btn btn-ghost" onClick={revertAll}><RotateCcw className="h-4 w-4" /> Revert all to sample data</button>} />
      <div className="grid gap-6">
        {DEMO && (
          <Card className="border-warn/40 p-5">
            <CardHeader title="Read-only demo" subtitle="Uploads and settings are turned off here" />
            <p className="text-[13px] text-muted">This copy runs on GitHub Pages with the bundled sample fleet, so nothing can be uploaded or saved. You can still download the templates and reports. To use your own data, run RenewEdge with its backend (see the README).</p>
          </Card>
        )}
        <AdminTokenPanel />
        <UploadPanel onStatus={noop} />
        <Async state={status} skeleton={<Skeleton className="h-64" />}>
          {(d) => (
            <>
              <Card className="p-5">
                <CardHeader title="Data health" subtitle="Cross-checks between your files" />
                <ul className="grid gap-2">{d.issues.map((i, k) => (
                  <li key={k} className={`flex items-start gap-3 text-[13px] ${i.level === 'ok' ? 'text-emerald' : i.level === 'error' ? 'text-danger' : 'text-warn'}`}>
                    {i.level === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}{i.message}</li>))}</ul>
              </Card>
              <DatasetCards datasets={d.datasets} onStatus={noop} />
            </>
          )}
        </Async>
        <SettingsPanel />
      </div>
    </>
  )
}
