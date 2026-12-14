import { motion } from 'framer-motion'
import { Activity, Boxes, Gauge, IndianRupee, Leaf, Wind, Wrench, Zap, Cpu } from 'lucide-react'
import AnimatedNumber from '../components/AnimatedNumber'
import { Card } from '../components/ui'
import { fmtInr, fmtSigned } from '../components/format'

const ICONS = { wind_farms: Wind, turbines: Cpu, capacity: Gauge, availability: Activity, generation: Zap, revenue: IndianRupee, carbon: Leaf, open_jobs: Wrench }
const FORMAT = { count: [0, ''], MW: [1, ' MW'], '%': [1, '%'], MWh: [0, ' MWh'], tCO2: [0, ' tCO₂'] }
const DELTA_UNIT = { pts: ' pts', '%': '%' }

export function StatCard({ icon: Icon = Boxes, label, value, sub, tone = 'text-brand', children, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4 }}>
      <Card hover className="p-5">
        <div className="mb-3 flex items-start justify-between">
          <div className={`grid h-9 w-9 place-items-center rounded-xl bg-ink/[0.06] ${tone}`}><Icon className="h-[18px] w-[18px]" /></div>
          {sub}
        </div>
        <div className="font-mono text-[26px] font-medium leading-tight">{children ?? value}</div>
        <div className="label mt-1">{label}</div>
      </Card>
    </motion.div>
  )
}

export function KpiCard({ kpi, index = 0 }) {
  const [dec, suffix] = FORMAT[kpi.unit] || [0, '']
  const delta = kpi.delta
  const sub = delta != null
    ? <span className={`font-mono text-[11.5px] ${delta >= 0 ? 'text-emerald' : 'text-danger'}`}>{fmtSigned(delta)}{DELTA_UNIT[kpi.delta_unit]} vs 7d</span>
    : kpi.note ? <span className="font-mono text-[11.5px] text-warn">{kpi.note}</span> : null
  return (
    <StatCard icon={ICONS[kpi.key]} label={kpi.label} sub={sub} delay={index * 0.04}>
      {kpi.unit === 'INR' ? <span className="num">{fmtInr(kpi.value)}</span> : <AnimatedNumber value={kpi.value} decimals={kpi.unit === 'MW' && kpi.value >= 100 ? 0 : dec} suffix={suffix} />}
    </StatCard>
  )
}

export default function KpiGrid({ kpis }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{kpis.map((k, i) => <KpiCard key={k.key} kpi={k} index={i} />)}</div>
}
