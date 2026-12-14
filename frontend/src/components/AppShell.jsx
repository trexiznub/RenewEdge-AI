import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, Boxes, CloudSun, Database, FileDown, IndianRupee, LayoutDashboard, Leaf, Menu, Moon, Sparkles, Sun, Wrench, X, Zap } from 'lucide-react'
import { useTheme } from './ThemeContext'
import { useApi } from '../api/hooks'
import { DEMO } from '../api/client'
import { Badge, Skeleton } from './ui'

const NAV = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/operations', label: 'Operations', icon: Activity },
  { to: '/app/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/app/financial', label: 'Financial', icon: IndianRupee },
  { to: '/app/esg', label: 'ESG', icon: Leaf },
  { to: '/app/weather', label: 'Weather', icon: CloudSun },
  { to: '/app/twin', label: 'Digital Twin', icon: Boxes },
  { to: '/app/copilot', label: 'AI Copilot', icon: Sparkles },
  { to: '/app/reports', label: 'Reports', icon: FileDown },
  { to: '/app/data', label: 'Data Center', icon: Database },
]

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-bold">
      <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-gradient-to-br from-brand to-emerald"><Zap className="h-[18px] w-[18px] text-[#04111C]" strokeWidth={2.4} /></span>
      <span>RenewEdge <span className="text-brand">AI</span></span>
    </Link>
  )
}

function DataBadge() {
  const { data } = useApi('/datasets')
  if (!data) return null
  const uploaded = data.datasets.filter((d) => d.source === 'uploaded').length
  return (
    <Link to="/app/data" title="Open the Data Center">
      <Badge tone={uploaded ? 'blue' : 'gray'}>
        <span className={`h-1.5 w-1.5 rounded-full ${uploaded ? 'bg-brand' : 'bg-faint'}`} />
        {uploaded ? `Your data (${uploaded} file${uploaded > 1 ? 's' : ''})` : 'Sample data'}
      </Badge>
    </Link>
  )
}

export default function AppShell() {
  const [open, setOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const { pathname } = useLocation()
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[236px_1fr]">
      {open && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[236px] flex-col border-r border-line/10 bg-panel p-4 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center justify-between px-1.5"><Logo /><button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button></div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13.5px] transition ${isActive ? 'border-brand/25 bg-brand/10 text-brand' : 'border-transparent text-muted hover:bg-ink/5 hover:text-ink'}`}>
              <Icon className="h-[18px] w-[18px]" /> {label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="mt-4 rounded-xl border border-line/10 px-3 py-2 text-center text-xs text-muted hover:text-ink">← Back to website</Link>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line/10 bg-navy/80 px-4 py-3 backdrop-blur-xl sm:px-8">
          <button className="rounded-lg border border-line/10 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          {DEMO
            ? <div className="hidden items-center gap-2 font-mono text-xs text-warn lg:flex"><span className="h-1.5 w-1.5 rounded-full bg-warn" />Read-only demo · sample fleet</div>
            : <div className="hidden items-center gap-2 font-mono text-xs text-emerald lg:flex"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald" />Live analytics</div>}
          <div className="flex items-center gap-3">
            <DataBadge />
            <button onClick={toggle} className="grid h-9 w-9 place-items-center rounded-lg border border-line/10 text-muted hover:text-ink" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-7 sm:px-8">
          <Suspense fallback={<div className="grid gap-4"><Skeleton className="h-24" /><Skeleton className="h-80" /></div>}>
            <motion.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              <Outlet />
            </motion.div>
          </Suspense>
        </main>
      </div>
    </div>
  )
}
