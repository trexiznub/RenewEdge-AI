import { useEffect, useMemo, useState } from 'react'
import { useApi } from '../api/hooks'
import { Async, Badge, Card, CardHeader, PageHeader, Skeleton } from '../components/ui'
import { fmtDate, fmtNum, fmtPct, healthColor, toneForPriority, toneForStatus } from '../components/format'
import DigitalTwinView from '../dashboard/DigitalTwinView'

export default function DigitalTwin() {
  const sites = useApi('/fleet/sites')
  const turbines = useApi('/fleet/turbines')
  const [site, setSite] = useState('')
  const [sel, setSel] = useState(null)
  useEffect(() => { if (!site && sites.data?.length) setSite(sites.data[0].site) }, [sites.data, site])
  const list = useMemo(() => (turbines.data || []).filter((t) => t.site === site).sort((a, b) => a.turbine_id.localeCompare(b.turbine_id)), [turbines.data, site])
  const info = sites.data?.find((s) => s.site === site)
  const t = list.find((x) => x.turbine_id === sel) || null

  return (
    <>
      <PageHeader title="Digital Twin" subtitle="A live model of each wind farm: rotor speed follows today's output, colour follows turbine health, and power flows to the grid."
        actions={sites.data && <select className="input w-auto" value={site} onChange={(e) => { setSite(e.target.value); setSel(null) }} aria-label="Select site">{sites.data.map((s) => <option key={s.site}>{s.site}</option>)}</select>} />
      <Async state={turbines} skeleton={<Skeleton className="h-[480px]" />}>
        {() => (
          <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
            <Card className="p-4">
              {info && <div className="mb-3 flex flex-wrap items-center gap-3 px-2 text-sm"><Badge tone={toneForStatus(info.status)}>{info.status}</Badge><span className="text-muted">{info.turbines} turbines · {fmtNum(info.capacity_mw, 1)} MW · availability {fmtPct(info.availability)} · generated today {fmtNum(info.generation_today_mwh)} MWh</span></div>}
              <DigitalTwinView turbines={list} selected={sel} onSelect={setSel} />
              <div className="mt-2 flex gap-4 px-2 text-[11px] text-muted">{[['Healthy', '#00C853'], ['Watch', '#FFC107'], ['At risk', '#FF5A5A']].map(([k, c]) => <span key={k} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: c }} />{k}</span>)}<span className="ml-auto text-faint">Click a turbine for details</span></div>
            </Card>
            <Card className="p-5">
              <CardHeader title={t ? t.turbine_id : 'Turbine details'} subtitle={t ? `${t.manufacturer} ${t.model || ''}` : 'Select a turbine'} />
              {!t ? <p className="text-sm text-muted">Select a turbine on the left to see its health, temperature and the reasons behind its score.</p> : (
                <div className="grid gap-3 text-[13px]">
                  <div className="flex items-center justify-between"><span className="text-muted">Health</span><span className="num text-lg" style={{ color: healthColor(t.health) }}>{fmtNum(t.health)}/100</span></div>
                  <div className="flex items-center justify-between"><span className="text-muted">Priority</span><Badge tone={toneForPriority(t.priority)}>{t.priority}</Badge></div>
                  {[['Gearbox temp', t.temp_latest != null ? `${fmtNum(t.temp_latest)}°C` : '—'], ['Output today', t.energy_today != null ? `${fmtNum(t.energy_today, 1)} MWh` : '—'], ['Capacity factor (14d)', t.capacity_factor_14d != null ? fmtPct(t.capacity_factor_14d * 100) : '—'],
                    ['Downtime (30d)', t.downtime_30d != null ? `${fmtNum(t.downtime_30d, 1)} h` : '—'], ['Last maintenance', fmtDate(t.last_maintenance)], ['Open jobs', t.open_jobs]].map(([k, v]) => <div key={k} className="flex justify-between border-t border-line/10 pt-2"><span className="text-muted">{k}</span><span className="num">{v}</span></div>)}
                  {t.factors?.length ? <ul className="mt-1 list-disc pl-5 text-[12.5px] text-warn">{t.factors.map((f) => <li key={f}>{f}</li>)}</ul> : <p className="text-[12.5px] text-emerald">No issues detected.</p>}
                </div>)}
            </Card>
          </div>
        )}
      </Async>
    </>
  )
}
