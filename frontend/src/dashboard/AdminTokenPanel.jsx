import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { adminToken } from '../api/client'
import { useApi } from '../api/hooks'
import { useToast } from '../components/Toast'
import { Card, CardHeader } from '../components/ui'

/** Lets an admin enter the server's RENEWEDGE_ADMIN_TOKEN so uploads and settings changes are allowed. */
export default function AdminTokenPanel() {
  const { data } = useApi('/health')
  const toast = useToast()
  const [value, setValue] = useState(adminToken.get())
  if (!data?.admin_token_required) return null

  function save(e) {
    e.preventDefault()
    adminToken.set(value.trim())
    toast(value.trim() ? 'Admin token saved in this browser.' : 'Admin token removed.', 'info')
  }
  return (
    <Card className="p-6">
      <CardHeader title="Admin access" subtitle="This server needs an admin token before files or settings can be changed" />
      <form onSubmit={save} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1">
          <span className="label">Admin token</span>
          <input className="input mt-1.5" type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Paste the token set on the server" />
        </label>
        <button className="btn btn-primary" type="submit"><KeyRound className="h-4 w-4" /> Save token</button>
      </form>
    </Card>
  )
}
