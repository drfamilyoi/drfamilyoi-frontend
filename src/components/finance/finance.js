/** Labels and formatters shared by the finance pages (DFOI-16, DFOI-17). */

export const PACKAGES = { FAMILY: 'Gia đình là số 1', GOLD: 'Sức khỏe là Vàng' }
export const GATEWAYS = { VNPAY: 'VNPay', MOMO: 'MoMo', PAYOS: 'PayOS (VietQR)' }
export const EARNING_KIND = {
  CONSULTATION: 'Tư vấn theo lượt',
  PLAN_CALL: 'Tư vấn gói chăm sóc',
  KPI_BONUS: 'Thưởng chỉ số KPI',
  REVERSAL: 'Hoàn tiền giao dịch',
  ADJUSTMENT: 'Điều chỉnh thu nhập',
}

/**
 * Chuyển đổi mã tham chiếu / ghi chú kỹ thuật từ máy chủ thành tiếng Việt thân thiện, dễ hiểu.
 * Ví dụ: "PLAN_CALL:1" → "Phiên gọi tư vấn #1"
 *        "CONSULTATION:42" → "Ca tư vấn #42"
 */
export function formatEarningReason(reason, kind) {
  if (!reason || typeof reason !== 'string') return ''
  const trimmed = reason.trim()
  if (!trimmed) return ''

  // Ẩn nếu chỉ là tên mã kỹ thuật trùng với kind (ví dụ PLAN_CALL)
  if (trimmed.toUpperCase() === String(kind || '').toUpperCase()) {
    return ''
  }

  // Khớp chuỗi raw code dạng TYPE:ID (ví dụ: PLAN_CALL:1, CONSULTATION:10)
  const match = trimmed.match(/^([A-Za-z_]+):([a-zA-Z0-9_-]+)$/)
  if (match) {
    const [, rawType, id] = match
    const typeUpper = rawType.toUpperCase()
    if (typeUpper === 'PLAN_CALL') {
      return `Phiên gọi tư vấn #${id}`
    }
    if (typeUpper === 'CONSULTATION') {
      return `Ca tư vấn #${id}`
    }
    if (typeUpper === 'CALL') {
      return `Cuộc gọi #${id}`
    }
    if (typeUpper === 'KPI_BONUS' || typeUpper === 'KPI') {
      return `Kỳ đánh giá KPI #${id}`
    }
    return `Mã phiên #${id}`
  }

  return trimmed
}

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

