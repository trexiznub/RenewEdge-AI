// Thin fetch wrapper around the FastAPI backend. Errors carry a human-readable message and the raw detail.
const BASE = import.meta.env.VITE_API_URL || ''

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
  url: (path) => buildUrl(path),
}
