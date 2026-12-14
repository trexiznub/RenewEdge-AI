import { Link } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { ArrowRight, CheckCircle2, Wind } from 'lucide-react'

export const DEMO_EMAIL = 'demo@renewedge.ai' // change to your sales inbox
export const demoHref = `mailto:${DEMO_EMAIL}?subject=RenewEdge%20AI%20demo%20request`

function BgTurbine({ left, bottom, size, dur, opacity }) {
  return (
    <svg viewBox="0 0 100 160" className="absolute text-ink" style={{ left, bottom, width: size, opacity }} aria-hidden>
      <path d="M48 160 L49.2 50 L50.8 50 L52 160 Z" fill="currentColor" opacity=".35" />
      <g transform="translate(50,50)">
        <g className="turbine-rotor" style={{ animationDuration: `${dur}s` }}>
          <circle r="42" fill="none" />
          {[0, 120, 240].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0 L-2.6 -38 Q0 -42 2.6 -38 Z" fill="#00AEEF" opacity=".85" />)}
          <circle r="3.4" fill="#00C853" />
        </g>
      </g>
    </svg>
  )
}

const SPARK = [58, 64, 61, 70, 74, 69, 78, 83, 80, 88, 92, 90, 97, 101].map((v, i) => ({ i, v }))

export default function Hero() {
  const mx = useMotionValue(0), my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 18 }), sy = useSpring(my, { stiffness: 60, damping: 18 })
  const blobX = useTransform(sx, (v) => v * -30), blobY = useTransform(sy, (v) => v * -30)
  const mockX = useTransform(sx, (v) => v * 14), mockY = useTransform(sy, (v) => v * 10)
  const onMove = (e) => { mx.set(e.clientX / window.innerWidth - 0.5); my.set(e.clientY / window.innerHeight - 0.5) }

  return (
    <section id="top" onMouseMove={onMove} className="relative flex min-h-screen items-center overflow-hidden pt-24">
      <div className="absolute inset-0 bg-gradient-to-b from-navy via-panel to-navy" />
      <motion.div style={{ x: blobX, y: blobY }} className="absolute -right-32 -top-24 h-[560px] w-[560px] rounded-full bg-brand/20 blur-[120px]" />
      <motion.div style={{ x: blobY, y: blobX }} className="absolute -bottom-40 -left-24 h-[480px] w-[480px] rounded-full bg-emerald/15 blur-[120px]" />
      <div className="grid-bg absolute inset-0" />
      <BgTurbine left="2%" bottom="-2%" size={170} dur={6} opacity={0.5} />
      <BgTurbine left="15%" bottom="-4%" size={120} dur={8} opacity={0.35} />
      <BgTurbine left="27%" bottom="-5%" size={80} dur={10} opacity={0.22} />
      {Array.from({ length: 22 }).map((_, i) => <i key={i} className="absolute h-1 w-1 rounded-full bg-ink/20" style={{ left: `${(i * 47) % 100}%`, top: `${(i * 31) % 100}%` }} />)}

      <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-14 px-6 py-16 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <span className="eyebrow"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald" />Wind operations intelligence</span>
          <h1 className="mt-6 bg-gradient-to-br from-ink via-ink to-brand bg-clip-text text-5xl font-bold leading-[1.02] text-transparent sm:text-6xl lg:text-7xl">RenewEdge AI</h1>
          <p className="mt-5 max-w-xl text-xl font-medium text-muted">AI-Powered Renewable Energy Operations Intelligence Platform</p>
          <p className="mt-3 max-w-xl text-[15.5px] text-faint">Helping renewable energy companies optimize maintenance, maximize generation, reduce downtime and improve ESG performance. Upload your turbine, SCADA, maintenance and weather files and get answers in minutes.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={demoHref} className="btn btn-primary">Book Demo</a>
            <Link to="/app" className="btn btn-ghost">Explore Platform <ArrowRight className="h-4 w-4" /></Link>
            <a href="#how" className="btn btn-ghost !border-transparent text-muted">How it works</a>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted">
            {['No integration project: start from CSV or Excel', 'Explainable health scores', 'Runs on your own infrastructure'].map((t) => <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald" />{t}</li>)}
          </ul>
        </div>

        <motion.div style={{ x: mockX, y: mockY }} className="relative hidden lg:block">
          <div className="animate-float rounded-3xl border border-line/10 bg-panel/90 p-5 shadow-card backdrop-blur-xl">
            <div className="mb-4 flex items-center justify-between"><div className="flex gap-1.5">{[0, 1, 2].map((i) => <i key={i} className="h-2.5 w-2.5 rounded-full bg-faint/50" />)}</div><span className="font-mono text-[11px] text-faint">illustrative preview</span></div>
            <div className="grid grid-cols-2 gap-3">
              {[['Availability', '97.4%', 'text-emerald'], ['Today’s generation', '6,820 MWh', 'text-brand'], ['Open jobs', '23', 'text-warn'], ['Carbon avoided', '4,921 tCO₂', 'text-emerald']].map(([k, v, c]) => (
                <div key={k} className="rounded-xl border border-line/10 bg-ink/[0.04] p-3.5"><div className={`num text-xl ${c}`}>{v}</div><div className="text-[11px] text-faint">{k}</div></div>
              ))}
            </div>
            <div className="mt-3 h-36 rounded-xl border border-line/10 bg-ink/[0.04] p-2">
              <ResponsiveContainer width="100%" height="100%"><AreaChart data={SPARK}><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00AEEF" stopOpacity=".5" /><stop offset="100%" stopColor="#00AEEF" stopOpacity="0" /></linearGradient></defs><Area dataKey="v" type="monotone" stroke="#00AEEF" strokeWidth={2.2} fill="url(#hg)" /></AreaChart></ResponsiveContainer>
            </div>
          </div>
          <div className="animate-float absolute -right-4 -top-6 flex items-center gap-2 rounded-xl border border-line/10 bg-panel2 px-3.5 py-2.5 text-xs shadow-card" style={{ animationDelay: '.4s' }}><CheckCircle2 className="h-4 w-4 text-emerald" />Predictive alert raised <b className="num text-emerald">RJ-T03</b></div>
          <div className="animate-float absolute -left-8 bottom-8 flex items-center gap-2 rounded-xl border border-line/10 bg-panel2 px-3.5 py-2.5 text-xs shadow-card" style={{ animationDelay: '1.1s' }}><Wind className="h-4 w-4 text-brand" />Wind advisory <b className="num text-warn">24 m/s gusts</b></div>
        </motion.div>
      </div>
    </section>
  )
}
