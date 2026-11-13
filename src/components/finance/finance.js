/** Labels and formatters shared by the finance pages (DFOI-16, DFOI-17). */

export const PACKAGES = { FAMILY: 'Gia đình là số 1', GOLD: 'Sức khỏe là Vàng' }
export const GATEWAYS = { VNPAY: 'VNPay', MOMO: 'MoMo', PAYOS: 'PayOS (VietQR)' }

export const vnd = (n) => (n == null ? '—' : `${Number(n).toLocaleString('vi-VN')}₫`)

const pad = (n) => String(n).padStart(2, '0')

export function dateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function day(iso) {
  if (!iso) return '—'
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

/** "2026-09-01" → "Tháng 09/2026" */
export const monthLabel = (period) => (period ? `Tháng ${period.slice(5, 7)}/${period.slice(0, 4)}` : '—')

