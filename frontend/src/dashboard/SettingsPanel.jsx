import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useApi } from '../api/hooks'
import { useData } from '../api/DataContext'
import { useToast } from '../components/Toast'
import { Card, CardHeader } from '../components/ui'

export default function SettingsPanel() {
  const { data } = useApi('/settings')
  const { bump } = useData()
  const toast = useToast()
  const [form, setForm] = useState({ tariff_inr_per_kwh: '', emission_factor_t_per_mwh: '' })
  useEffect(() => { if (data) setForm({ tariff_inr_per_kwh: data.tariff_inr_per_kwh, emission_factor_t_per_mwh: data.emission_factor_t_per_mwh }) }, [data])

  async function save(e) {
    e.preventDefault()
    try {
      await api.put('/settings', { tariff_inr_per_kwh: Number(form.tariff_inr_per_kwh), emission_factor_t_per_mwh: Number(form.emission_factor_t_per_mwh) })
      bump(); toast('Assumptions saved. Revenue and carbon figures recalculated.')
    } catch (err) { toast(err.message, 'error') }
  }
  async function reset() {
    try { await api.del('/settings'); bump(); toast('Assumptions reset to defaults.', 'info') } catch (err) { toast(err.message, 'error') }
  }
  const field = (key, label, hint, step) => (
    <label className="block">
      <span className="label">{label}</span>
      <input className="input mt-1.5 num" type="number" min="0.001" step={step} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} required />
      <span className="mt-1 block text-[11px] text-faint">{hint}</span>
    </label>
  )
  return (
    <Card className="p-6">
      <CardHeader title="Business assumptions" subtitle="Used for revenue, downtime cost and carbon calculations" />
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {field('tariff_inr_per_kwh', 'Realised tariff (₹ per kWh)', 'Applied to all generation to estimate revenue.', '0.01')}
        {field('emission_factor_t_per_mwh', 'Grid emission factor (tCO₂ per MWh)', 'Use the CEA factor that applies to your reporting year.', '0.001')}
        <div className="flex gap-3 sm:col-span-2"><button className="btn btn-primary" type="submit">Save assumptions</button><button type="button" className="btn btn-ghost" onClick={reset}>Reset to defaults</button></div>
      </form>
    </Card>
  )
}
