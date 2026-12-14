import { Download, FileSpreadsheet } from 'lucide-react'
import { api } from '../api/client'
import { useApi } from '../api/hooks'
import { Async, Card, PageHeader, Skeleton } from '../components/ui'

export default function Reports() {
  const r = useApi('/reports')
  return (
    <>
      <PageHeader title="Reports" subtitle="Download the outputs behind every dashboard as CSV. Each file is generated from the data currently loaded." />
      <Async state={r} skeleton={<div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>}>
        {(rows) => (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((x) => (
              <Card key={x.kind} hover className="flex items-start gap-4 p-5">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><FileSpreadsheet className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[15px] font-semibold capitalize">{x.kind.replace(/-/g, ' ')}</div>
                  <p className="mt-1 text-[12.5px] text-muted">{x.description}</p>
                  <a className="btn btn-ghost mt-3 !px-3 !py-2 text-xs" href={api.url(`/reports/${x.kind}.csv`)} download={x.filename}><Download className="h-3.5 w-3.5" /> Download CSV</a>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Async>
    </>
  )
}
