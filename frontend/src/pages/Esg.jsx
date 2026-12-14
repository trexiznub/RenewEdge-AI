import { Link } from 'react-router-dom'
import { Droplets, FileSpreadsheet, HardHat, Leaf, ShieldCheck, Sparkles, Trash2, Wind, Zap } from 'lucide-react'
import { useApi } from '../api/hooks'
import { Async, Badge, Card, CardHeader, EmptyState, PageHeader, Skeleton } from '../components/ui'
import { fmtMonth, fmtNum } from '../components/format'
import { StatCard } from '../dashboard/KpiGrid'
import BarsChart from '../charts/BarsChart'

const RISK = { critical: 'red', warning: 'yellow', info: 'blue', ok: 'green' }

function Body({ d }) {
  const y = d.ytd, l = d.latest
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Leaf} label="Carbon avoided (30d)" value={`${fmtNum(d.carbon_avoided_30d_t)} tCO₂`} tone="text-emerald" sub={<span className="font-mono text-[11px] text-faint">EF {d.emission_factor}</span>} />
        <StatCard icon={Zap} label="Renewable energy (30d)" value={`${fmtNum(d.renewable_30d_mwh)} MWh`} />
        {d.esg_data_available ? (<>
          <StatCard icon={Wind} label="Scope 1 (latest month)" value={`${fmtNum(l.scope1_tco2e, 1)} tCO₂e`} tone="text-warn" />
          <StatCard icon={Wind} label="Scope 2 (latest month)" value={`${fmtNum(l.scope2_tco2e, 1)} tCO₂e`} tone="text-warn" />
          <StatCard icon={Droplets} label="Water (latest month)" value={`${fmtNum(l.water_kl)} kL`} />
          <StatCard icon={Trash2} label="Waste (latest month)" value={`${fmtNum(l.waste_t, 1)} t`} />
          <StatCard icon={HardHat} label="Safety incidents (YTD)" value={fmtNum(y.incidents)} tone="text-warn" />
          <StatCard icon={ShieldCheck} label="TRIR · LTIFR (YTD)" value={`${y.trir != null ? fmtNum(y.trir, 2) : '—'} · ${y.ltifr != null ? fmtNum(y.ltifr, 2) : '—'}`} tone="text-emerald" />
        </>) : (
          <Card className="sm:col-span-2"><EmptyState icon={FileSpreadsheet} title="Add ESG inputs for the full picture"
            action={<Link to="/app/data" className="btn btn-primary">Upload esg.csv</Link>}>Scope 1/2 emissions, water, waste, incidents, TRIR and LTIFR need a monthly ESG file. Carbon avoided is already calculated from generation.</EmptyState></Card>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5"><CardHeader title="Carbon avoided" subtitle="tCO₂ per month" />
          <BarsChart data={d.generation_monthly} xKey="month" xFormat={fmtMonth} bars={[{ key: 'carbon_avoided_t', label: 'Carbon avoided (t)', color: '#00C853' }]} yFormat={(v) => fmtNum(v)} /></Card>
        <Card className="p-5"><CardHeader title="Scope 1 and 2 emissions" subtitle="tCO₂e per month" />
          {d.esg_data_available ? <BarsChart data={d.monthly} xKey="month" xFormat={fmtMonth} stacked bars={[{ key: 'scope1_tco2e', label: 'Scope 1', color: '#FF8A34' }, { key: 'scope2_tco2e', label: 'Scope 2', color: '#00AEEF' }]} yFormat={(v) => fmtNum(v)} />
            : <p className="py-20 text-center text-sm text-muted">Upload ESG inputs to see emissions.</p>}</Card>
        <Card className="p-5"><CardHeader title="ESG risk watchlist" subtitle="Generated from your data" />
          <ul className="grid gap-2.5">{d.risks.map((r, i) => <li key={i} className="flex items-start gap-3 rounded-xl border border-line/10 bg-ink/[0.03] p-3 text-[13px]"><Badge tone={RISK[r.level]}>{r.level}</Badge><span className="text-muted">{r.text}</span></li>)}</ul></Card>
        <Card className="p-5"><CardHeader title="SDG alignment" subtitle="Contribution from the last 30 days" />
          <ul className="grid gap-3">{d.sdg.map((s) => <li key={s.sdg} className="flex items-center gap-4 rounded-xl border border-emerald/20 bg-emerald/5 p-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-emerald font-display text-lg font-bold text-[#04180B]">{s.sdg}</span><div><div className="text-sm font-medium">{s.title}</div><div className="text-xs text-muted">{s.metric}</div></div></li>)}</ul></Card>
      </div>
      <p className="mt-5 flex items-center gap-2 text-xs text-faint"><Sparkles className="h-3.5 w-3.5" /> TRIR = recordable incidents × 200,000 ÷ man-hours · LTIFR = lost-time injuries × 1,000,000 ÷ man-hours.</p>
    </>
  )
}

export default function Esg() {
  const e = useApi('/esg')
  return (
    <>
      <PageHeader title="ESG Intelligence" subtitle="Carbon avoided from generation, plus emissions, water, waste and safety metrics from your monthly ESG file." />
      <Async state={e} skeleton={<div className="grid gap-4"><Skeleton className="h-28" /><Skeleton className="h-80" /></div>}>{(d) => <Body d={d} />}</Async>
    </>
  )
}
