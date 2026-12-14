import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { useApi } from '../api/hooks'
import { Async, Card, CardHeader, PageHeader, Skeleton } from '../components/ui'
import { fmtDate } from '../components/format'
import KpiGrid from '../dashboard/KpiGrid'
import FleetMap, { MapLegend } from '../dashboard/FleetMap'
import TurbineTable from '../dashboard/TurbineTable'
import RiskList from '../dashboard/RiskList'

export default function Overview() {
  const ov = useApi('/fleet/overview')
  const sites = useApi('/fleet/sites')
  const turbines = useApi('/fleet/turbines')
  const insights = useApi('/ai/insights')
  const datasets = useApi('/datasets')
  const uploaded = datasets.data?.datasets.filter((x) => x.source === 'uploaded').length || 0
  const basis = !datasets.data ? '' : uploaded === 0 ? ' · showing the bundled sample data. Upload your own files in the Data Center.'
    : uploaded === datasets.data.datasets.filter((x) => x.source !== 'missing').length ? ' · all KPIs are calculated from your uploaded files.'
      : ' · KPIs combine your uploaded files with sample data for the rest.'
  return (
    <>
      <PageHeader title="Fleet Overview" subtitle={ov.data ? `Latest data: ${fmtDate(ov.data.as_of)}${basis}` : 'Loading fleet…'} />
      <Async state={ov} skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>}>
        {(d) => <KpiGrid kpis={d.kpis} />}
      </Async>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <CardHeader title="Wind farm map" subtitle={sites.data ? `${sites.data.length} sites` : ''} />
          <Async state={sites} skeleton={<Skeleton className="h-[420px]" />}>{(d) => <><FleetMap sites={d} /><MapLegend /></>}</Async>
        </Card>
        <Card className="p-5">
          <CardHeader title="Predictive risk" subtitle="Turbines most likely to need intervention"
            action={<Link to="/app/copilot" className="inline-flex items-center gap-1 text-xs text-brand hover:underline"><Sparkles className="h-3.5 w-3.5" />Ask Copilot</Link>} />
          <Async state={insights} skeleton={<Skeleton className="h-80" />}>
            {(d) => (
              <>
                <div className="mb-4 grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-xl bg-danger/10 p-3"><div className="num text-2xl text-danger">{d.high_risk_count}</div><div className="text-[11px] text-muted">high risk</div></div>
                  <div className="rounded-xl bg-amber/10 p-3"><div className="num text-2xl text-amber">{d.medium_risk_count}</div><div className="text-[11px] text-muted">medium risk</div></div>
                </div>
                <RiskList risks={d.top_risks} />
              </>
            )}
          </Async>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <CardHeader title="Turbine health monitor" subtitle="Click a row for the reasons behind a score" />
        <Async state={turbines} skeleton={<Skeleton className="h-96" />}>{(d) => <TurbineTable rows={d} />}</Async>
      </Card>
    </>
  )
}
