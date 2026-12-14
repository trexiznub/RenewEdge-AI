import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CloudSun } from 'lucide-react'
import { useApi } from '../api/hooks'
import { Async, Card, CardHeader, EmptyState, PageHeader, Skeleton } from '../components/ui'
import { fmtNum, shortSite } from '../components/format'
import { AlertBanner, ForecastRow, WeatherCurrent } from '../dashboard/WeatherPanel'
import BarsChart from '../charts/BarsChart'
import { fmtDay } from '../components/format'

export default function Weather() {
  const [site, setSite] = useState('')
  const w = useApi('/weather', { site })
  return (
    <>
      <PageHeader title="Weather Intelligence" subtitle="Current conditions, forecast alerts and expected generation, calibrated against your own recent output."
        actions={w.data?.sites?.length ? <select className="input w-auto" value={site} onChange={(e) => setSite(e.target.value)} aria-label="Select site"><option value="">Whole fleet</option>{w.data.sites.map((s) => <option key={s}>{s}</option>)}</select> : null} />
      <Async state={w} skeleton={<div className="grid gap-4"><Skeleton className="h-44" /><Skeleton className="h-60" /></div>}>
        {(d) => !d.available ? (
          <Card><EmptyState icon={CloudSun} title="No weather data loaded" action={<Link to="/app/data" className="btn btn-primary">Upload weather.csv</Link>}>Add daily wind and weather per site to unlock alerts and expected-generation forecasts.</EmptyState></Card>
        ) : (
          <div className="grid gap-6">
            <WeatherCurrent current={d.current} title={d.selected || 'Whole fleet (average)'} />
            {d.alerts.length > 0 && <AlertBanner alerts={d.alerts} />}
            {d.forecast.length > 0 ? (
              <>
                <Card className="p-5"><CardHeader title="Forecast" subtitle="Wind, gust and expected generation per day" /><ForecastRow days={d.forecast} /></Card>
                <Card className="p-5"><CardHeader title="Expected generation" subtitle={`MWh per day · total ${fmtNum(d.forecast_total_mwh)} MWh`} />
                  <BarsChart data={d.forecast} xKey="date" xFormat={fmtDay} bars={[{ key: 'expected_mwh', label: 'Expected MWh', color: '#00C853' }]} yFormat={(v) => fmtNum(v)} height={220} />
                  <p className="mt-2 text-xs text-faint">Power-curve estimate scaled by {fmtNum(d.calibration, 2)}× to match your actual output over the last 30 days.</p></Card>
              </>
            ) : <Card><EmptyState title="No forecast rows">Include weather rows dated after your latest generation day to see a forecast.</EmptyState></Card>}
            <Card className="p-5"><CardHeader title="Conditions by site" subtitle="Latest observation" />
              <div className="overflow-x-auto"><table className="w-full text-[13px]">
                <thead><tr className="border-b border-line/10 text-left text-[11px] uppercase tracking-wider text-faint">{['Site', 'Wind (m/s)', 'Gust (m/s)', 'Direction', 'Temp', 'Humidity'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
                <tbody>{d.by_site.map((r) => <tr key={r.site} className="border-b border-line/10"><td className="px-3 py-2.5">{shortSite(r.site)}</td><td className="num px-3 py-2.5 text-muted">{fmtNum(r.wind_speed_ms, 1)}</td><td className="num px-3 py-2.5 text-muted">{fmtNum(r.gust_ms, 1)}</td><td className="num px-3 py-2.5 text-muted">{r.wind_direction_deg != null ? `${fmtNum(r.wind_direction_deg)}°` : '—'}</td><td className="num px-3 py-2.5 text-muted">{r.temperature_c != null ? `${fmtNum(r.temperature_c)}°C` : '—'}</td><td className="num px-3 py-2.5 text-muted">{r.humidity_pct != null ? `${fmtNum(r.humidity_pct)}%` : '—'}</td></tr>)}</tbody>
              </table></div></Card>
          </div>
        )}
      </Async>
    </>
  )
}
