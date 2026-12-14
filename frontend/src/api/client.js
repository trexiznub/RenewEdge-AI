// Thin fetch wrapper around the FastAPI backend. Errors carry a human-readable message and the raw detail.
const BASE = import.meta.env.VITE_API_URL || ''

// Static demo (GitHub Pages): built with VITE_DEMO=1, reads JSON exported by backend/scripts/export_static.py
// instead of calling the API. Everything is read-only; the Copilot answers from saved replies.
export const DEMO = import.meta.env.VITE_DEMO === '1'
const DEMO_ROOT = `${import.meta.env.BASE_URL}demo-api/`
const DEMO_READ_ONLY = 'This is a read-only demo running on the sample data. Run RenewEdge yourself to upload files or change settings.'

const slug = (v) => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
// Must match demo_path() in backend/scripts/export_static.py
function demoPath(path, params) {
  let name = path.replace(/^\/+|\/+$/g, '')
  Object.keys(params || {}).sort().forEach((k) => { const v = params[k]; if (v != null && v !== '') name += `__${k}-${slug(v)}` })
  return `${DEMO_ROOT}${name}.json`
}

let copilotData
async function demoCopilot(question) {
  copilotData ||= fetch(`${DEMO_ROOT}ai/copilot.json`).then((r) => r.json())
  const { intents, answers } = await copilotData
  // Same keyword scoring as detect_intent() in backend/ai/copilot.py: first intent with the top score wins.
  const q = question.toLowerCase()
  let best = null, top = 0
  Object.entries(intents).forEach(([k, words]) => { const n = words.filter((w) => q.includes(w)).length; if (n > top) { best = k; top = n } })
  return answers[best] || answers._fallback
}

async function demoRequest(path, { method = 'GET', params, body }) {
  if (method === 'POST' && path === '/ai/copilot') return demoCopilot(body.question)
  if (method !== 'GET') throw new ApiError(DEMO_READ_ONLY, 403)
  const res = await fetch(demoPath(path, params)).catch(() => null)
  if (!res?.ok) throw new ApiError('This view is not available in the demo.', res?.status || 0)
  return res.json()
}

function demoUrl(path) {
  const report = path.match(/^\/reports\/(.+\.csv)$/)
  if (report) return `${DEMO_ROOT}reports/${report[1]}`
  const template = path.match(/^\/datasets\/([^/]+)\/template$/)
  if (template) return `${DEMO_ROOT}templates/${template[1]}.csv`
  return demoPath(path)
}

export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

function buildUrl(path, params) {
  const url = new URL(`/api${path}`, BASE || window.location.origin)
  Object.entries(params || {}).forEach(([k, v]) => v != null && v !== '' && url.searchParams.set(k, v))
  return url.toString()
}

// Admin token for endpoints that change data (uploads, reverts, settings). Kept in this browser only.
const TOKEN_KEY = 'renewedge_admin_token'
export const adminToken = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) || '' } catch { return '' } },
  set: (value) => { try { value ? localStorage.setItem(TOKEN_KEY, value) : localStorage.removeItem(TOKEN_KEY) } catch { /* storage blocked */ } },
}

async function request(path, { method = 'GET', params, body, form, signal } = {}) {
  if (DEMO) return demoRequest(path, { method, params, body })
  let res
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  const token = method !== 'GET' && adminToken.get()
  if (token) headers['X-Admin-Token'] = token
  try {
    res = await fetch(buildUrl(path, params), {
      method, signal, body: form || (body ? JSON.stringify(body) : undefined), headers,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError('Cannot reach the RenewEdge API. Is the backend running on port 8000?', 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const d = data?.detail
    throw new ApiError(typeof d === 'string' ? d : d?.message || `Request failed (${res.status})`, res.status, d)
  }
  return data
}

export const api = {
  get: (path, params, signal) => request(path, { params, signal }),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload(files, dataset) {
    const form = new FormData()
    Array.from(files).forEach((f) => form.append('files', f))
    if (dataset) form.append('dataset', dataset)
    return request('/datasets/upload', { method: 'POST', form })
  },
  url: (path) => (DEMO ? demoUrl(path) : buildUrl(path)),
}
