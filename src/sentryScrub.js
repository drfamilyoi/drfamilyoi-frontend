// DFOI-450 · DFOI-447 AC3: không gửi thân request, header, query, cookie hay chữ người dùng gõ.
const stripQuery = (url) => (typeof url === 'string' ? url.split(/[?#]/)[0] : url)

export function scrubEvent(event) {
  if (event.request) event.request = { url: stripQuery(event.request.url), method: event.request.method }
  return event
}

export function scrubBreadcrumb(b) {
  if (b.category === 'fetch' || b.category === 'xhr') {
    const d = b.data || {}
    return { ...b, data: { method: d.method, url: stripQuery(d.url), status_code: d.status_code } }
  }
  if (b.category === 'navigation') return { ...b, data: { from: stripQuery(b.data?.from), to: stripQuery(b.data?.to) } }
  const rest = { ...b }
  delete rest.message
  delete rest.data
  return rest
}
