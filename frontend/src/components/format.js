// Number / currency / date formatting (Indian digit grouping, ₹ with L / Cr).
const IN = 'en-IN'
const ok = (v) => v !== null && v !== undefined && !Number.isNaN(Number(v))

export const fmtNum = (v, d = 0) => (ok(v) ? Number(v).toLocaleString(IN, { minimumFractionDigits: d, maximumFractionDigits: d }) : '—')
export const fmtPct = (v, d = 1) => (ok(v) ? `${Number(v).toFixed(d)}%` : '—')
export const fmtSigned = (v, d = 1) => (ok(v) ? `${v > 0 ? '+' : ''}${Number(v).toFixed(d)}` : '—')

export function fmtInr(v) {
  if (!ok(v)) return '—'
  const n = Number(v), a = Math.abs(n)
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(1)} L`
  return `₹${Math.round(n).toLocaleString(IN)}`
}

/** Pick a display unit for a chart whose largest value is `max` rupees. */
export function inrScale(max) {
  if (max >= 1e7) return { div: 1e7, unit: '₹ Cr', digits: 2 }
  if (max >= 1e5) return { div: 1e5, unit: '₹ L', digits: 1 }
  return { div: 1e3, unit: '₹ k', digits: 0 }
}

const parse = (s) => (s instanceof Date ? s : new Date(`${String(s).slice(0, 10)}T00:00:00`))
export const fmtDay = (s) => (s ? parse(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—')
export const fmtDate = (s) => (s ? parse(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const fmtMonth = (s) => (s ? parse(s).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }) : '—')
export const fmtWeekday = (s) => (s ? parse(s).toLocaleDateString('en-GB', { weekday: 'short' }) : '—')

/** Format a KPI object coming from /fleet/overview. */
export function fmtKpi(k) {
  const v = k.value
  switch (k.unit) {
    case 'INR': return fmtInr(v)
    case 'MW': return `${fmtNum(v, v < 100 ? 1 : 0)} ${v >= 1000 ? '' : 'MW'}`.trim()
    case '%': return fmtPct(v)
    case 'MWh': return `${fmtNum(v)} MWh`
    case 'tCO2': return `${fmtNum(v)} tCO₂`
    default: return fmtNum(v)
  }
}

export const toneForStatus = (s) => ({ Healthy: 'green', Attention: 'yellow', Critical: 'red' }[s] || 'gray')
export const toneForPriority = (p) => ({ High: 'red', Medium: 'yellow', Low: 'green' }[p] || 'gray')
export const healthColor = (h) => (h >= 80 ? '#00C853' : h >= 60 ? '#FFC107' : '#FF5A5A')

/** "Karnataka Wind Farm" -> "Karnataka" for compact chart axes. */
export const shortSite = (s) => String(s ?? '').replace(/\s*(wind\s+(farm|cluster|park)|solar\s+(farm|park))\s*$/i, '').trim() || String(s)
