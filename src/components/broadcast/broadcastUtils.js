/**
 * broadcastUtils.js
 * Cấu hình danh mục đối tượng, trạng thái, mã lỗi FCM,
 * validation dùng chung (65/240 ký tự, khung giờ +5 phút -> +30 ngày)
 * và hàm định dạng/chuyển đổi ngày giờ theo múi giờ Việt Nam (UTC+7 / Asia/Ho_Chi_Minh).
 */

export const TITLE_MAX = 65
export const BODY_MAX = 240
export const MIN_SCHEDULE_MINUTES = 5
export const MAX_SCHEDULE_DAYS = 30
const VN_OFFSET_MS = 7 * 60 * 60 * 1000

export const AUDIENCE_OPTIONS = [
  {
    value: 'ALL',
    label: 'Tất cả',
    description: 'Bao gồm toàn bộ Bệnh nhân, Người chăm sóc và Dược sĩ.',
    badgeTone: 'neutral',
  },
  {
    value: 'PATIENT',
    label: 'Bệnh nhân',
    description: 'Chủ hộ gia đình và các thành viên.',
    badgeTone: 'positive',
  },
  {
    value: 'PHARMACIST',
    label: 'Dược sĩ',
    description: 'Các dược sĩ chuyên môn đã được xác thực.',
    badgeTone: 'info',
  },
]

export const AUDIENCE_MAP = {
  ALL: { label: 'Tất cả', fullLabel: 'Tất cả (Bệnh nhân & Dược sĩ)', tone: 'neutral' },
  PATIENT: { label: 'Bệnh nhân', fullLabel: 'Bệnh nhân', tone: 'positive' },
  PHARMACIST: { label: 'Dược sĩ', fullLabel: 'Dược sĩ', tone: 'info' },
}

export const STATUS_MAP = {
  SCHEDULED: {
    label: 'Đã lên lịch',
    tone: 'info',
    dotTone: 'info',
    pillClass: 'info',
    description: 'Chiến dịch đang chờ đến thời điểm gửi đã hẹn',
  },
  SENDING: {
    label: 'Đang gửi',
    tone: 'warning',
    dotTone: 'warning',
    pillClass: 'warn',
    description: 'Đang tiến hành đẩy thông báo tới các thiết bị',
  },
  COMPLETED: {
    label: 'Hoàn thành',
    tone: 'positive',
    dotTone: 'positive',
    pillClass: 'positive',
    description: 'Đã hoàn tất tiến trình phân phát thông báo',
  },
  FAILED: {
    label: 'Thất bại',
    tone: 'danger',
    dotTone: 'danger',
    pillClass: 'danger',
    description: 'Có lỗi trong quá trình gửi thông báo',
  },
  CANCELLED: {
    label: 'Đã huỷ',
    tone: 'neutral',
    dotTone: 'neutral',
    pillClass: 'neutral',
    description: 'Chiến dịch đã bị huỷ trước thời điểm gửi',
  },
  SUCCESS: {
    label: 'Thành công',
    tone: 'positive',
    dotTone: 'positive',
    pillClass: 'positive',
    description: 'Gửi thành công đến thiết bị',
  },
  SKIPPED: {
    label: 'Bỏ qua',
    tone: 'neutral',
    dotTone: 'neutral',
    pillClass: 'neutral',
    description: 'Người dùng chưa đăng ký thiết bị nhận thông báo',
  },
}

export const FCM_ERROR_MAP = {
  UNREGISTERED: {
    label: 'Thiết bị đã hủy đăng ký',
    detail: 'Người dùng đã gỡ ứng dụng hoặc thiết bị không còn đăng ký nhận thông báo.',
    tone: 'danger',
  },
  HTTP_503: {
    label: 'Dịch vụ gửi tạm thời quá tải',
    detail: 'Hệ thống gửi thông báo đang bảo trì hoặc quá tải tạm thời (mã 503).',
    tone: 'warn',
  },
  HTTP_429: {
    label: 'Vượt giới hạn gửi',
    detail: 'Hệ thống gửi vượt giới hạn tần suất cho phép trong một khoảng thời gian (mã 429).',
    tone: 'warn',
  },
  FCM_UNAVAILABLE: {
    label: 'Không kết nối được dịch vụ gửi',
    detail: 'Không thể kết nối tới máy chủ gửi thông báo hoặc chưa cấu hình dịch vụ.',
    tone: 'danger',
  },
  FCM_SEND_FAILED: {
    label: 'Gửi thông báo thất bại',
    detail: 'Lỗi không xác định khi chuyển thông báo tới thiết bị người dùng.',
    tone: 'danger',
  },
  INVALID_ARGUMENT: {
    label: 'Dữ liệu không hợp lệ',
    detail: 'Định dạng nội dung hoặc thông tin thiết bị nhận không đúng yêu cầu.',
    tone: 'danger',
  },
  INTERNAL: {
    label: 'Lỗi hệ thống gửi thông báo',
    detail: 'Sự cố nội bộ từ phía dịch vụ gửi thông báo.',
    tone: 'danger',
  },
}

/**
 * Định dạng ngày giờ theo chuẩn Việt Nam DD/MM/YYYY HH:mm (Asia/Ho_Chi_Minh)
 */
export function formatVnDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)

  const map = {}
  parts.forEach((p) => {
    map[p.type] = p.value
  })
  return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}`
}

export function formatShortDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

export function getShortUserId(userId = '') {
  if (!userId) return '—'
  const str = String(userId)
  if (str.length <= 12) return str
  return `${str.slice(0, 6)}…${str.slice(-4)}`
}

/**
 * Chuyển đổi Date hoặc chuỗi ISO thành giá trị cho <input type="datetime-local">
 * theo đúng giờ Việt Nam (UTC+7), định dạng YYYY-MM-DDTHH:mm
 */
export function toVnDateTimeLocalValue(input) {
  if (!input) return ''
  const d = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(d.getTime())) return ''
  const vnDate = new Date(d.getTime() + VN_OFFSET_MS)
  const pad = (n) => String(n).padStart(2, '0')
  const y = vnDate.getUTCFullYear()
  const m = pad(vnDate.getUTCMonth() + 1)
  const day = pad(vnDate.getUTCDate())
  const h = pad(vnDate.getUTCHours())
  const min = pad(vnDate.getUTCMinutes())
  return `${y}-${m}-${day}T${h}:${min}`
}

/**
 * Chuyển chuỗi YYYY-MM-DDTHH:mm (giờ VN) thành ISO-8601 kèm +07:00
 * Ví dụ: 2026-11-15T09:30 -> 2026-11-15T09:30:00+07:00
 */
export function vnDateTimeLocalToIso(localValue) {
  if (!localValue || typeof localValue !== 'string') return ''
  const trimmed = localValue.trim()
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return ''
  return `${trimmed}:00+07:00`
}

/**
 * Parse chuỗi YYYY-MM-DDTHH:mm (giờ VN) thành epoch ms
 */
export function parseVnDateTimeLocalMs(localValue) {
  const iso = vnDateTimeLocalToIso(localValue)
  if (!iso) return NaN
  return new Date(iso).getTime()
}

/**
 * Giá trị mặc định gợi ý khi chọn "Hẹn giờ" (hiện tại + 15 phút theo giờ VN)
 */
export function getDefaultVnScheduleLocalValue() {
  return toVnDateTimeLocalValue(new Date(Date.now() + 15 * 60 * 1000))
}

/**
 * Trả về min/max hợp lệ (YYYY-MM-DDTHH:mm theo giờ VN) cho input datetime-local
 */
export function getMinMaxVnScheduleLocalValues(nowMs = Date.now()) {
  const minMs = nowMs + MIN_SCHEDULE_MINUTES * 60 * 1000
  const maxMs = nowMs + MAX_SCHEDULE_DAYS * 24 * 60 * 60 * 1000
  return {
    min: toVnDateTimeLocalValue(new Date(minMs)),
    max: toVnDateTimeLocalValue(new Date(maxMs)),
  }
}

/**
 * Validate thời gian hẹn giờ theo giờ Việt Nam: từ +5 phút đến +30 ngày
 */
export function validateScheduledAtVn(localValue, nowMs = Date.now()) {
  if (!localValue || !String(localValue).trim()) {
    return 'Vui lòng chọn ngày và giờ gửi (giờ Việt Nam).'
  }
  const targetMs = parseVnDateTimeLocalMs(localValue)
  if (Number.isNaN(targetMs)) {
    return 'Thời gian hẹn gửi không hợp lệ.'
  }

  const minMs = nowMs + MIN_SCHEDULE_MINUTES * 60 * 1000
  const maxMs = nowMs + MAX_SCHEDULE_DAYS * 24 * 60 * 60 * 1000

  if (targetMs < minMs) {
    return `Thời gian hẹn gửi phải cách hiện tại ít nhất ${MIN_SCHEDULE_MINUTES} phút.`
  }
  if (targetMs > maxMs) {
    return `Thời gian hẹn gửi không được vượt quá ${MAX_SCHEDULE_DAYS} ngày kể từ hiện tại.`
  }
  return null
}

/**
 * Validate dùng chung cho Form tạo mới và Modal chỉnh sửa Broadcast
 */
export function validateBroadcastForm({
  audience,
  title,
  body,
  sendMode = 'now',
  scheduledAtLocal = '',
}) {
  const errors = {}

  if (!audience || !AUDIENCE_MAP[audience]) {
    errors.audience = 'Vui lòng chọn đối tượng nhận thông báo.'
  }

  const rawTitle = String(title || '')
  const trimmedTitle = rawTitle.trim()
  if (!trimmedTitle) {
    errors.title = 'Vui lòng nhập tiêu đề thông báo.'
  } else if (rawTitle.length > TITLE_MAX) {
    errors.title = `Tiêu đề không được vượt quá ${TITLE_MAX} ký tự.`
  }

  const rawBody = String(body || '')
  const trimmedBody = rawBody.trim()
  if (!trimmedBody) {
    errors.body = 'Vui lòng nhập nội dung thông báo.'
  } else if (rawBody.length > BODY_MAX) {
    errors.body = `Nội dung không được vượt quá ${BODY_MAX} ký tự.`
  }

  if (sendMode === 'schedule') {
    const scheduleErr = validateScheduledAtVn(scheduledAtLocal)
    if (scheduleErr) {
      errors.scheduled_at = scheduleErr
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Trích xuất thông báo lỗi từ phản hồi backend Spring Boot
 */
export function extractApiErrorMessage(err, fallback = 'Có lỗi xảy ra. Vui lòng thử lại.') {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.response?.data?.detail ||
    err?.message ||
    fallback
  )
}
