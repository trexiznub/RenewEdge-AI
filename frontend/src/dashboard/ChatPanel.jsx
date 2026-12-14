import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles } from 'lucide-react'
import { api } from '../api/client'
import { useApi } from '../api/hooks'
import { Badge } from '../components/ui'

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i} className="font-semibold text-ink">{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))
}

function RichText({ text }) {
  return text.split(/\n{2,}/).map((block, i) => {
    const lines = block.split('\n')
    return lines.every((l) => l.startsWith('- '))
      ? <ul key={i} className="my-1.5 list-disc pl-5">{lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>
      : <p key={i} className="my-1.5">{lines.map((l, j) => <span key={j}>{inline(l)}{j < lines.length - 1 && <br />}</span>)}</p>
  })
}

function Typed({ text, onTick, animate }) {
  const [n, setN] = useState(animate ? 0 : text.length)
  useEffect(() => {
    if (!animate) return undefined
    const id = setInterval(() => setN((v) => { if (v >= text.length) { clearInterval(id); return v } return Math.min(text.length, v + 3) }), 16)
    return () => clearInterval(id)
  }, [text, animate])
  useEffect(() => { onTick?.() }, [n]) // eslint-disable-line react-hooks/exhaustive-deps
  let part = text.slice(0, n)
  if ((part.match(/\*\*/g) || []).length % 2) part += '**'
  return <RichText text={part} />
}

const Table = ({ t }) => (
  <div className="mt-3 overflow-x-auto rounded-xl border border-line/10">
    <table className="w-full text-[12px]">
      <thead><tr className="bg-ink/[0.05] text-left text-faint">{t.columns.map((c) => <th key={c} className="px-3 py-2 font-medium">{c}</th>)}</tr></thead>
      <tbody>{t.rows.map((r, i) => <tr key={i} className="border-t border-line/10">{r.map((c, j) => <td key={j} className={`px-3 py-2 ${j === 0 ? 'num text-ink' : 'text-muted'}`}>{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
)

export default function ChatPanel() {
  const { data: meta } = useApi('/ai/suggestions')
  const [msgs, setMsgs] = useState([{ role: 'ai', title: 'Welcome to RenewEdge Copilot', text: "I answer from **your own data**: the turbine register, SCADA generation, maintenance jobs and weather you've loaded. Ask me anything, or pick a prompt on the left.", fresh: false }])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const scroll = () => { end.current?.scrollIntoView({ block: 'end' }) } // no return value: newer browsers return a Promise here
  useEffect(() => { scroll() }, [msgs, busy])

  async function ask(q) {
    const question = (q ?? input).trim()
    if (!question || busy) return
    setInput(''); setBusy(true)
    setMsgs((m) => [...m, { role: 'user', text: question }])
    try {
      const r = await api.post('/ai/copilot', { question })
      setMsgs((m) => [...m, { role: 'ai', title: r.title, text: r.answer, table: r.table, suggestions: r.suggestions, source: r.source, fresh: true }])
    } catch (e) {
      setMsgs((m) => [...m, { role: 'ai', title: 'Something went wrong', text: e.message, fresh: false }])
    } finally { setBusy(false) }
  }

  return (
    <div className="glass grid min-h-[600px] overflow-hidden lg:grid-cols-[270px_1fr]">
      <aside className="border-b border-line/10 p-5 lg:border-b-0 lg:border-r">
        <div className="mb-3 font-mono text-[11px] uppercase tracking-wider text-faint">Suggested prompts</div>
        <div className="grid gap-2">
          {(meta?.suggestions || []).map((s) => <button key={s} onClick={() => ask(s)} disabled={busy} className="rounded-xl border border-line/10 bg-ink/[0.03] px-3 py-2.5 text-left text-[12.5px] text-muted transition hover:border-brand hover:text-ink disabled:opacity-50">{s}</button>)}
        </div>
        <div className="mt-5"><Badge tone={meta?.llm_enabled ? 'blue' : 'gray'}>{meta?.llm_enabled ? 'LLM-assisted answers' : 'Built-in analytics engine'}</Badge></div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-center gap-3 border-b border-line/10 px-5 py-4">
          <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-gradient-to-br from-brand to-emerald text-[#04111C]"><Sparkles className="h-4 w-4" /></span>
          <div><div className="text-sm font-semibold">RenewEdge Copilot</div><div className="text-[11px] text-faint">Grounded in your fleet data</div></div>
        </div>
        <div className="flex max-h-[470px] flex-1 flex-col gap-4 overflow-y-auto p-5" aria-live="polite">
          {msgs.map((m, i) => m.role === 'user'
            ? <div key={i} className="max-w-[80%] self-end rounded-2xl rounded-br-sm bg-gradient-to-br from-brand to-[#0A80AD] px-4 py-2.5 text-sm font-medium text-[#031018]">{m.text}</div>
            : (
              <div key={i} className="max-w-[88%] self-start rounded-2xl rounded-bl-sm border border-line/10 bg-ink/[0.04] px-4 py-3 text-[13.5px] leading-relaxed text-muted">
                {m.title && <div className="mb-1 font-display font-semibold text-ink">{m.title}</div>}
                <Typed text={m.text} animate={m.fresh && i === msgs.length - 1} onTick={scroll} />
                {m.table && <Table t={m.table} />}
                {m.suggestions?.length > 0 && i === msgs.length - 1 && (
                  <div className="mt-3 flex flex-wrap gap-2">{m.suggestions.map((s) => <button key={s} onClick={() => ask(s)} className="rounded-full border border-brand/30 px-3 py-1 text-[11.5px] text-brand hover:bg-brand/10">{s}</button>)}</div>
                )}
              </div>
            ))}
          {busy && <div className="self-start rounded-2xl border border-line/10 bg-ink/[0.04] px-4 py-3"><span className="flex gap-1">{[0, 1, 2].map((d) => <i key={d} className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" style={{ animationDelay: `${d * 0.2}s` }} />)}</span></div>}
          <div ref={end} />
        </div>
        <form className="flex gap-3 border-t border-line/10 p-4" onSubmit={(e) => { e.preventDefault(); ask() }}>
          <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about revenue, maintenance, downtime, availability, ESG…" aria-label="Ask the copilot" />
          <button className="btn btn-primary !px-4" type="submit" disabled={busy || !input.trim()} aria-label="Send"><Send className="h-4 w-4" /></button>
        </form>
      </div>
    </div>
  )
}
