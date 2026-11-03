/**
 * broadcastUtils.js
 * Cấu hình danh mục đối tượng, trạng thái, mã lỗi FCM và hàm định dạng ngày giờ theo múi giờ VN
 */

export const AUDIENCE_OPTIONS = [
  {
    value: 'ALL',
    label: 'Tất cả người dùng',
    description: 'Bao gồm Bệnh nhân, Người chăm sóc và các Dược sĩ.',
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
  ALL: { label: 'Tất cả', fullLabel: 'Tất cả người dùng', tone: 'neutral' },
  PATIENT: { label: 'Bệnh nhân', fullLabel: 'Bệnh nhân & Gia đình', tone: 'positive' },
  PHARMACIST: { label: 'Dược sĩ', fullLabel: 'Dược sĩ chuyên môn', tone: 'info' },
}

export const STATUS_MAP = {
  COMPLETED: { label: 'Hoàn tất', tone: 'positive', description: 'Đã hoàn tất tiến trình phân phát thông báo' },
  SUCCESS: { label: 'Thành công', tone: 'positive', description: 'Gửi thành công đến thiết bị' },
  FAILED: { label: 'Thất bại', tone: 'danger', description: 'Có lỗi trong quá trình gửi FCM' },
  SENDING: { label: 'Đang gửi…', tone: 'warn', description: 'Đang tiến hành đẩy thông báo tới các thiết bị' },
  SKIPPED: { label: 'Bỏ qua', tone: 'neutral', description: 'Người dùng chưa có token thiết bị đăng ký' },
}

export const FCM_ERROR_MAP = {
  UNREGISTERED: {
    label: 'Thiết bị đã hủy đăng ký',
    detail: 'Người dùng đã gỡ ứng dụng hoặc token thiết bị không còn hợp lệ trên máy chủ Google FCM.',
    tone: 'danger',
  },
  HTTP_503: {
    label: 'FCM tạm thời quá tải',
    detail: 'Máy chủ dịch vụ Google FCM đang bảo trì hoặc quá tải tạm thời (mã 503).',
    tone: 'warn',
  },
  HTTP_429: {
    label: 'Vượt hạn mức FCM',
    detail: 'Hệ thống gửi vượt giới hạn tần suất cho phép của Google Cloud Messaging (mã 429).',
    tone: 'warn',
  },
  FCM_UNAVAILABLE: {
    label: 'Chưa kết nối được FCM',
    detail: 'Không thể kết nối tới hạ tầng FCM hoặc hệ thống chưa cấu hình Firebase Service Account.',
    tone: 'danger',
  },
  FCM_SEND_FAILED: {
    label: 'Gửi FCM thất bại',
    detail: 'Lỗi không xác định khi chuyển tiếp gói tin thông báo tới máy chủ Firebase.',
    tone: 'danger',
  },
  INVALID_ARGUMENT: {
    label: 'Tham số không hợp lệ',
    detail: 'Định dạng gói tin thông báo hoặc token thiết bị không đúng cấu trúc yêu cầu.',
    tone: 'danger',
  },
  INTERNAL: {
    label: 'Lỗi nội bộ Firebase',
    detail: 'Sự cố nội bộ xảy ra từ phía hạ tầng Google Firebase.',
    tone: 'danger',
  },
}

export function formatVnDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d)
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
