import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'

export const Card = ({ className = '', hover = false, children, ...rest }) => (
  <div className={`glass ${hover ? 'glass-hover' : ''} ${className}`} {...rest}>{children}</div>
)

export const CardHeader = ({ title, subtitle, action }) => (
  <div className="mb-4 flex items-start justify-between gap-3">
    <div>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {subtitle && <p className="mt-0.5 font-mono text-[11px] text-faint">{subtitle}</p>}
    </div>
    {action}
  </div>
)

const TONES = {
  green: 'bg-emerald/10 text-emerald border-emerald/30', yellow: 'bg-amber/10 text-amber border-amber/30',
  red: 'bg-danger/10 text-danger border-danger/30', blue: 'bg-brand/10 text-brand border-brand/30',
  orange: 'bg-warn/10 text-warn border-warn/30', gray: 'bg-ink/5 text-muted border-line/10',
}
export const Badge = ({ tone = 'gray', children, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[11px] ${TONES[tone]} ${className}`}>{children}</span>
)

export const Skeleton = ({ className = 'h-24' }) => <div className={`skeleton ${className}`} aria-hidden />

export const EmptyState = ({ icon: Icon = Inbox, title, children, action }) => (
  <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
    <div className="grid h-12 w-12 place-items-center rounded-2xl border border-line/10 bg-ink/5 text-faint"><Icon className="h-5 w-5" /></div>
    <div className="font-display text-base font-semibold">{title}</div>
    {children && <p className="max-w-sm text-sm text-muted">{children}</p>}
    {action}
  </div>
)

export const ErrorState = ({ error, onRetry }) => (
  <Card className="border-danger/30 p-6">
    <div className="flex items-start gap-3">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
      <div className="flex-1">
        <div className="font-semibold">Couldn't load this view</div>
        <p className="mt-1 text-sm text-muted">{error?.message || 'Something went wrong.'}</p>
        {error?.status === 409 && <p className="mt-1 text-sm text-muted">Upload the missing dataset in the Data Center to continue.</p>}
      </div>
      {onRetry && <button className="btn btn-ghost" onClick={onRetry}><RefreshCw className="h-4 w-4" /> Retry</button>}
    </div>
  </Card>
)

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-muted">{subtitle}</p>}
    </div>
    {actions}
  </div>
)

/** Renders loading skeleton / error / data from a useApi() state. */
export function Async({ state, skeleton, children }) {
  if (state.error && !state.data) return <ErrorState error={state.error} onRetry={state.reload} />
  if (!state.data) return skeleton || <div className="grid gap-4"><Skeleton className="h-28" /><Skeleton className="h-72" /></div>
  return (
    <div className={`transition-opacity ${state.loading ? 'opacity-60' : 'opacity-100'}`}>{children(state.data)}</div>
  )
}
