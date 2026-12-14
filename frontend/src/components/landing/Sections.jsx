import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import { Activity, AlertTriangle, ArrowRight, BarChart3, CloudSun, Database, FileText, Gauge, Github, Leaf, Linkedin, Moon, Package, Search, Sparkles, Sun, Target, UploadCloud, Users, Wrench, Zap, IndianRupee, ClipboardList, Layers } from 'lucide-react'
import AnimatedNumber from '../AnimatedNumber'
import { Logo } from '../AppShell'
import { useTheme } from '../ThemeContext'
import { demoHref } from './Hero'

function Reveal({ children, delay = 0, className = '' }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay }}>{children}</motion.div>
}

function Head({ eyebrow, title, children }) {
  return (
    <Reveal className="mb-12 max-w-2xl">
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="mt-4 text-3xl font-semibold sm:text-4xl">{title}</h2>
      <p className="mt-3 text-[16.5px] text-muted">{children}</p>
    </Reveal>
  )
}
const Section = ({ id, alt, children }) => <section id={id} className={`py-24 ${alt ? 'bg-panel/60' : ''}`}><div className="mx-auto max-w-[1280px] px-6">{children}</div></section>

export function LandingNav() {
  const { theme, toggle } = useTheme()
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line/10 bg-navy/75 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-[1280px] items-center justify-between px-6 py-3.5" aria-label="Primary">
        <Logo />
        <div className="hidden gap-8 text-sm text-muted md:flex">{[['Problem', '#problem'], ['How it works', '#how'], ['Features', '#features'], ['Impact', '#impact'], ['Roadmap', '#roadmap']].map(([l, h]) => <a key={h} href={h} className="transition hover:text-ink">{l}</a>)}</div>
        <div className="flex items-center gap-3">
          <button onClick={toggle} className="grid h-9 w-9 place-items-center rounded-lg border border-line/10 text-muted hover:text-ink" aria-label="Toggle theme">{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          <Link to="/app" className="btn btn-primary !py-2">Launch Platform</Link>
        </div>
      </nav>
    </header>
  )
}

const PROBLEMS = [
  [AlertTriangle, 'High downtime', 'Unplanned outages quietly erode annual generation targets.'], [Wrench, 'Manual maintenance planning', 'Work orders built from spreadsheets and phone calls, not asset condition.'],
  [Database, 'Scattered operational data', 'SCADA, finance and maintenance systems that never talk to each other.'], [IndianRupee, 'Revenue loss', 'Every hour of downtime is PPA revenue that never comes back.'],
  [Search, 'Poor asset visibility', 'No single view of health across geographically dispersed sites.'], [Target, 'Reactive maintenance', 'Technicians dispatched after a failure, not ahead of it.'],
  [FileText, 'ESG reporting complexity', 'Carbon and safety reporting that takes weeks to compile by hand.'], [Gauge, 'Underused capacity', 'Turbines running below potential with no root-cause visibility.'],
]
export function Problem() {
  return (
    <Section id="problem">
      <Head eyebrow="The problem" title="Fleets generate more data than any team can act on">Operators run world-class hardware on spreadsheets, SCADA exports and disconnected maintenance logs.</Head>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PROBLEMS.map(([Icon, t, d], i) => (
          <Reveal key={t} delay={(i % 4) * 0.06}><div className="glass glass-hover h-full p-6"><div className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-warn/25 bg-warn/10 text-warn"><Icon className="h-5 w-5" /></div><h3 className="text-base font-semibold">{t}</h3><p className="mt-2 text-[13.5px] text-muted">{d}</p></div></Reveal>
        ))}
      </div>
    </Section>
  )
}

const STEPS = [
  [UploadCloud, 'Upload your files', 'Drop in your turbine register, SCADA generation, maintenance jobs and weather as CSV or Excel. Headers are matched and cleaned automatically.'],
  [BarChart3, 'See it analysed', 'Health scores, availability, revenue, downtime loss, ESG metrics and forecasts are calculated from your data, not from a template.'],
  [Sparkles, 'Act on it', 'Ask the Copilot, work the priority queue, and download reports for your operations and finance teams.'],
]
export function HowItWorks() {
  return (
    <Section id="how" alt>
      <Head eyebrow="How it works" title="From raw files to decisions in minutes">No integration project required to get started.</Head>
      <div className="grid gap-6 md:grid-cols-3">
        {STEPS.map(([Icon, t, d], i) => (
          <Reveal key={t} delay={i * 0.1}><div className="glass relative h-full p-7"><span className="num absolute right-6 top-5 text-4xl font-semibold text-ink/10">0{i + 1}</span><div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand/20 to-emerald/15 text-brand"><Icon className="h-6 w-6" /></div><h3 className="text-lg font-semibold">{t}</h3><p className="mt-2 text-sm text-muted">{d}</p></div></Reveal>
        ))}
      </div>
      <Reveal className="mt-10"><Link to="/app/data" className="btn btn-primary">Upload your data <ArrowRight className="h-4 w-4" /></Link></Reveal>
    </Section>
  )
}

const FEATURES = [
  [Activity, 'Fleet Monitoring', 'Real-time health, availability and output on one map.'], [Sparkles, 'AI Copilot', 'Plain-language answers grounded in your data.'],
  [Layers, 'Digital Twin', 'A live model of each farm with data-driven rotors.'], [ClipboardList, 'Maintenance Planner', 'Priority queue ranked by asset risk.'],
  [Users, 'Technician Optimizer', 'See technician load by site and priority.'], [IndianRupee, 'Revenue Analytics', 'Revenue and downtime loss per turbine and site.'],
  [CloudSun, 'Weather Intelligence', 'Wind alerts and expected generation.'], [Target, 'Predictive Maintenance', 'Trend-based failure risk with recommended actions.'],
  [Leaf, 'Carbon Tracking', 'Carbon avoided from every MWh generated.'], [BarChart3, 'Executive Dashboard', 'Board-ready KPIs, always current.'],
  [Package, 'Inventory Intelligence', 'Roadmap: spare-parts forecasting from risk scores.'], [FileText, 'ESG Reporting', 'TRIR, LTIFR, scope 1/2, water and waste.'],
]
export function Features() {
  return (
    <Section id="features">
      <Head eyebrow="The platform" title="One operations layer for your wind fleet">Everything operations, maintenance, finance and sustainability teams need, built on the same numbers.</Head>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(([Icon, t, d], i) => (
          <Reveal key={t} delay={(i % 4) * 0.05}><div className="glass glass-hover group h-full p-6"><div className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-brand/25 bg-gradient-to-br from-brand/15 to-emerald/10 text-brand transition group-hover:rotate-[-6deg] group-hover:scale-110 group-hover:text-emerald"><Icon className="h-5 w-5" /></div><h3 className="text-[15.5px] font-semibold">{t}</h3><p className="mt-2 text-[13px] text-muted">{d}</p></div></Reveal>
        ))}
      </div>
    </Section>
  )
}

const IMPACT = [[15, 'Reduced downtime'], [12, 'Lower maintenance cost'], [18, 'Higher availability'], [22, 'Faster decisions'], [14, 'Revenue increase']]
function Ring({ value, label }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  return (
    <div ref={ref} className="glass p-6 text-center">
      <div className="relative mx-auto mb-4 grid h-28 w-28 place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="7" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="url(#ig)" strokeWidth="7" strokeLinecap="round" strokeDasharray="276.5" strokeDashoffset={inView ? 276.5 * (1 - value / 30) : 276.5} style={{ transition: 'stroke-dashoffset 1.4s ease' }} />
          <defs><linearGradient id="ig"><stop stopColor="#00AEEF" /><stop offset="1" stopColor="#00C853" /></linearGradient></defs></svg>
        <span className="text-2xl font-semibold"><AnimatedNumber value={inView ? value : 0} suffix="%" /></span>
      </div>
      <p className="text-sm text-muted">{label}</p>
    </div>
  )
}
export function Impact() {
  return (
    <Section id="impact" alt>
      <Head eyebrow="Business impact" title="The outcomes operators plan around">Target improvements used for business-case planning. Actual results depend on fleet, data quality and how quickly teams act on the insights.</Head>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">{IMPACT.map(([v, l]) => <Ring key={l} value={v} label={l} />)}</div>
    </Section>
  )
}

const STACK = [['Python', 'Analytics engine'], ['FastAPI', 'API layer'], ['pandas', 'Data processing'], ['React', 'Frontend'], ['Tailwind CSS', 'Design system'], ['Recharts', 'Charts'], ['Leaflet', 'Interactive maps'], ['OpenAI (optional)', 'LLM-assisted Copilot']]
export function Stack() {
  return (
    <Section id="stack">
      <Head eyebrow="Technology" title="A lean, auditable stack">Open technologies, a clean API, and nothing locked behind a black box.</Head>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STACK.map(([n, s], i) => (
          <Reveal key={n} delay={(i % 4) * 0.05}><div className="glass glass-hover flex items-center gap-4 p-5"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-brand/25 bg-brand/10 font-mono text-sm font-semibold text-brand">{n.slice(0, 2)}</span><div><div className="text-[15px] font-semibold">{n}</div><div className="text-xs text-faint">{s}</div></div></div></Reveal>
        ))}
      </div>
    </Section>
  )
}

const ROAD = [
  ['Fleet Monitoring', 'Unified health, availability and output across every site.', 'live'], ['AI Insights', 'Natural-language Copilot and explainable health scoring.', 'live'],
  ['Digital Twin', 'Data-driven site twins. Next: 3D views and solar and storage assets.', 'live'], ['Predictive Maintenance', 'Trend-based risk scoring today; trained failure models next.', 'building'],
  ['Multi-Asset Management', 'Solar and battery storage, plus enterprise integrations (PostgreSQL, Azure, Power BI).', 'planned'],
]
const TAG = { live: 'bg-emerald/10 text-emerald border-emerald/30', building: 'bg-brand/10 text-brand border-brand/30', planned: 'bg-ink/5 text-muted border-line/10' }
export function Roadmap() {
  return (
    <Section id="roadmap" alt>
      <Head eyebrow="Roadmap" title="Where the platform is headed">Five phases, from fleet visibility to multi-asset autonomy.</Head>
      <ol className="relative max-w-3xl">
        <span className="absolute bottom-3 left-[19px] top-3 w-0.5 bg-gradient-to-b from-brand to-emerald opacity-30" aria-hidden />
        {ROAD.map(([t, d, s], i) => (
          <Reveal key={t} delay={i * 0.06}><li className="relative flex gap-6 pb-10 last:pb-0">
            <span className={`z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border font-mono text-xs ${s === 'live' ? 'border-emerald bg-emerald text-[#04180B]' : s === 'building' ? 'border-brand bg-panel text-brand shadow-glow' : 'border-line/20 bg-panel text-muted'}`}>{i + 1}</span>
            <div><h3 className="flex flex-wrap items-center gap-3 text-lg font-semibold">Phase {i + 1}: {t}<span className={`rounded-md border px-2 py-0.5 font-mono text-[10.5px] ${TAG[s]}`}>{s === 'live' ? 'available' : s === 'building' ? 'in progress' : 'planned'}</span></h3><p className="mt-1 max-w-xl text-sm text-muted">{d}</p></div>
          </li></Reveal>
        ))}
      </ol>
    </Section>
  )
}

export function Cta() {
  return (
    <Section id="cta">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] border border-line/10 bg-gradient-to-br from-brand/15 to-emerald/10 p-10 text-center sm:p-16">
          <Zap className="mx-auto h-9 w-9 text-brand" />
          <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold sm:text-4xl">See RenewEdge AI on your own fleet data</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">Open the platform with the sample fleet, then upload your own files and watch every dashboard recalculate.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3"><Link to="/app" className="btn btn-primary">Launch Platform</Link><Link to="/app/data" className="btn btn-ghost">Upload your data</Link><a href={demoHref} className="btn btn-ghost">Book Demo</a></div>
        </div>
      </Reveal>
    </Section>
  )
}

const COLS = { Product: ['Fleet Monitoring', 'AI Copilot', 'Digital Twin', 'Maintenance Planner'], Solutions: ['Operations Intelligence', 'Financial Intelligence', 'ESG Reporting', 'Weather Intelligence'], Industries: ['Wind Energy', 'Solar (roadmap)', 'Battery Storage (roadmap)'], Resources: ['Documentation', 'API reference', 'Data templates'], Contact: ['Sales', 'Support', 'Partnerships'] }
export function Footer() {
  return (
    <footer className="border-t border-line/10 py-16">
      <div className="mx-auto max-w-[1280px] px-6">
        <div className="grid gap-10 md:grid-cols-[1.5fr_repeat(5,1fr)]">
          <div><Logo /><p className="mt-4 max-w-[240px] text-[13px] text-muted">AI-powered operations intelligence for renewable energy fleets.</p>
            <div className="mt-5 flex gap-3">{[[Linkedin, 'LinkedIn'], [Github, 'GitHub']].map(([I, l]) => <a key={l} href="#" aria-label={l} className="grid h-9 w-9 place-items-center rounded-lg border border-line/10 text-muted hover:border-brand hover:text-ink"><I className="h-4 w-4" /></a>)}</div></div>
          {Object.entries(COLS).map(([h, items]) => <div key={h}><h4 className="mb-4 font-mono text-[11px] uppercase tracking-wider text-faint">{h}</h4><ul className="grid gap-2.5">{items.map((i) => <li key={i}><a href="#" className="text-[13.5px] text-muted hover:text-ink">{i}</a></li>)}</ul></div>)}
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line/10 pt-6 text-xs text-faint"><span>© 2026 RenewEdge AI. All rights reserved.</span><span className="flex gap-5"><a href="#" className="hover:text-ink">Privacy</a><a href="#" className="hover:text-ink">Terms</a></span></div>
      </div>
    </footer>
  )
}
