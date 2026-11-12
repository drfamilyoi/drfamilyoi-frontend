import { AlertTriangle } from 'lucide-react'

// ──────────────────────────────────────────
// Hàng chờ định tuyến (Routing Queues)
// ──────────────────────────────────────────
export const QUEUES = {
  SAFETY: {
    key: 'SAFETY',
    label: 'An toàn dùng thuốc',
    short: 'An toàn',
    pillClass: 'danger',
    isEmergency: true,
  },
  CLINICAL: {
    key: 'CLINICAL',
    label: 'Chuyên môn lâm sàng',
    short: 'Chuyên môn lâm sàng',
    pillClass: 'positive',
    isEmergency: false,
  },
  FINANCE: {
    key: 'FINANCE',
    label: 'Tài chính / Thanh toán',
    short: 'Tài chính / Thanh toán',
    pillClass: 'warn',
    isEmergency: false,
  },
  SUPPORT: {
    key: 'SUPPORT',
    label: 'Hỗ trợ chung',
    short: 'Hỗ trợ chung',
    pillClass: 'neutral',
    isEmergency: false,
  },
}

// ──────────────────────────────────────────
// Mức độ ưu tiên (Priority)
// ──────────────────────────────────────────
export const PRIORITIES = {
  HIGH: {
    key: 'HIGH',
    label: 'Cao',
    fullLabel: 'Ưu tiên cao',
    bg: '#fef2f2',
    border: '#fecaca',
    color: '#b91c1c',
    isHigh: true,
  },
  NORMAL: {
    key: 'NORMAL',
    label: 'Bình thường',
    fullLabel: 'Bình thường',
    bg: '#f8faf9',
    border: '#d6dfd4',
    color: '#3f5243',
    isHigh: false,
  },
  LOW: {
    key: 'LOW',
    label: 'Thấp',
    fullLabel: 'Ưu tiên thấp',
    bg: '#f1f5f9',
    border: '#e2e8f0',
    color: '#64748b',
    isHigh: false,
  },
}

// ──────────────────────────────────────────
// Danh mục khiếu nại (Category) theo vai trò người gửi
// ──────────────────────────────────────────
export const PATIENT_CATEGORIES = [
  { value: 'CONSULTATION_QUALITY', label: 'Chất lượng tư vấn' },
  { value: 'PHARMACIST_CONDUCT', label: 'Thái độ / ứng xử của dược sĩ' },
  { value: 'SAFETY', label: 'An toàn dùng thuốc / Khẩn cấp' },
  { value: 'PAYMENT', label: 'Thanh toán / Hoàn tiền' },
  { value: 'TECHNICAL', label: 'Lỗi kỹ thuật' },
  { value: 'OTHER', label: 'Khác' },
]

export const PHARMACIST_CATEGORIES = [
  { value: 'PAYOUT', label: 'Đối soát / Thu nhập dược sĩ' },
  { value: 'PATIENT_CONDUCT', label: 'Thái độ / ứng xử của bệnh nhân' },
  { value: 'SAFETY', label: 'An toàn dùng thuốc / Khẩn cấp' },
  { value: 'TECHNICAL', label: 'Lỗi kỹ thuật' },
  { value: 'OTHER', label: 'Khác' },
]

export const ALL_CATEGORIES = [
  ...PATIENT_CATEGORIES,
  ...PHARMACIST_CATEGORIES.filter(
    (c) => !PATIENT_CATEGORIES.some((pc) => pc.value === c.value)
  ),
]

export const CATEGORY_LABELS = {
  CONSULTATION_QUALITY: 'Chất lượng tư vấn',
  PHARMACIST_CONDUCT: 'Thái độ / ứng xử của dược sĩ',
  PATIENT_CONDUCT: 'Thái độ / ứng xử của bệnh nhân',
  SAFETY: 'An toàn dùng thuốc / Khẩn cấp',
  PAYMENT: 'Thanh toán / Hoàn tiền',
  PAYOUT: 'Đối soát / Thu nhập dược sĩ',
  TECHNICAL: 'Lỗi kỹ thuật',
  OTHER: 'Khác',
}

// 11 quy tắc định tuyến mặc định chuẩn
export const DEFAULT_ROUTING_RULES = [
  {
    id: 'rule-1',
    sender_role: 'PATIENT',
    category: 'CONSULTATION_QUALITY',
    category_label: 'Chất lượng tư vấn',
    queue: 'CLINICAL',
    default_priority: 'NORMAL',
  },
  {
    id: 'rule-2',
    sender_role: 'PATIENT',
    category: 'PHARMACIST_CONDUCT',
    category_label: 'Thái độ / ứng xử của dược sĩ',
    queue: 'SUPPORT',
    default_priority: 'NORMAL',
  },
  {
    id: 'rule-3',
    sender_role: 'PATIENT',
    category: 'SAFETY',
    category_label: 'An toàn dùng thuốc / Khẩn cấp',
    queue: 'SAFETY',
    default_priority: 'HIGH',
  },
  {
    id: 'rule-4',
    sender_role: 'PATIENT',
    category: 'PAYMENT',
    category_label: 'Thanh toán / Hoàn tiền',
    queue: 'FINANCE',
    default_priority: 'NORMAL',
  },
  {
    id: 'rule-5',
    sender_role: 'PATIENT',
    category: 'TECHNICAL',
    category_label: 'Lỗi kỹ thuật',
    queue: 'SUPPORT',
    default_priority: 'LOW',
  },
  {
    id: 'rule-6',
    sender_role: 'PATIENT',
    category: 'OTHER',
    category_label: 'Khác',
    queue: 'SUPPORT',
    default_priority: 'LOW',
  },
  {
    id: 'rule-7',
    sender_role: 'PHARMACIST',
    category: 'PAYOUT',
    category_label: 'Đối soát / Thu nhập dược sĩ',
    queue: 'FINANCE',
    default_priority: 'NORMAL',
  },
  {
    id: 'rule-8',
    sender_role: 'PHARMACIST',
    category: 'PATIENT_CONDUCT',
    category_label: 'Thái độ / ứng xử của bệnh nhân',
    queue: 'SUPPORT',
    default_priority: 'NORMAL',
  },
  {
    id: 'rule-9',
    sender_role: 'PHARMACIST',
    category: 'SAFETY',
    category_label: 'An toàn dùng thuốc / Khẩn cấp',
    queue: 'SAFETY',
    default_priority: 'HIGH',
  },
  {
    id: 'rule-10',
    sender_role: 'PHARMACIST',
    category: 'TECHNICAL',
    category_label: 'Lỗi kỹ thuật',
    queue: 'SUPPORT',
    default_priority: 'LOW',
  },
  {
    id: 'rule-11',
    sender_role: 'PHARMACIST',
    category: 'OTHER',
    category_label: 'Khác',
    queue: 'SUPPORT',
    default_priority: 'LOW',
  },
]

export const EVENT_TYPES = {
  ROUTED: { label: 'Định tuyến tự động', pillClass: 'neutral' },
  CLAIMED: { label: 'Nhận xử lý', pillClass: 'positive' },
  UNASSIGNED: { label: 'Bỏ nhận ca', pillClass: 'neutral' },
  REASSIGNED: { label: 'Chuyển giao', pillClass: 'neutral' },
  RECLASSIFIED: { label: 'Phân loại lại', pillClass: 'warn' },
}

/**
 * Trả về danh sách category hợp lệ theo vai trò người gửi
 */
export function getCategoriesByRole(role = '') {
  const r = String(role || '').toUpperCase().trim()
  if (r === 'PHARMACIST' || r === 'DUOC_SI' || r === 'DƯỢC SĨ') {
    return PHARMACIST_CATEGORIES
  }
  return PATIENT_CATEGORIES
}

/**
 * Hiển thị nhãn Danh mục (category_label hoặc fallback topic cũ)
 */
export function getCategoryLabel(report) {
  if (report?.category_label) return report.category_label
  const catKey = String(report?.category || '').toUpperCase().trim()
  if (catKey && CATEGORY_LABELS[catKey]) {
    return CATEGORY_LABELS[catKey]
  }
  const topicMap = {
    CONSULTATION: 'Tư vấn',
    PAYMENT: 'Thanh toán',
    TECHNICAL: 'Lỗi kỹ thuật',
    OTHER: 'Khác',
  }
  const topicKey = String(report?.topic || '').toUpperCase().trim()
  if (topicKey && topicMap[topicKey]) {
    return topicMap[topicKey]
  }
  return 'Chưa phân loại'
}

/**
 * Tự động phân luồng (định tuyến) ca khiếu nại vào hàng chờ (Queue)
 * dựa theo danh mục (category), chủ đề (topic) theo đúng 11 quy tắc định tuyến của hệ thống.
 */
export function resolveReportQueue(report) {
  if (!report) return 'SUPPORT'
  const rawQ = String(report.queue || '').toUpperCase().trim()
  if (rawQ && QUEUES[rawQ]) {
    return rawQ
  }

  const cat = String(report.category || '').toUpperCase().trim()

  // Khớp chính xác theo danh mục mới (Category)
  if (cat === 'SAFETY') return 'SAFETY'
  if (cat === 'CONSULTATION_QUALITY') return 'CLINICAL'
  if (cat === 'PAYMENT' || cat === 'PAYOUT') return 'FINANCE'
  if (cat === 'PHARMACIST_CONDUCT' || cat === 'PATIENT_CONDUCT') return 'SUPPORT'
  if (cat === 'TECHNICAL' || cat === 'OTHER') return 'SUPPORT'

  // Khớp fallback theo topic cũ nếu chưa có category
  const topic = String(report.topic || '').toUpperCase().trim()
  if (topic === 'CONSULTATION') return 'CLINICAL'
  if (topic === 'PAYMENT') return 'FINANCE'
  if (topic === 'TECHNICAL') return 'SUPPORT'

  return 'SUPPORT'
}

/**
 * Tự động xác định mức độ ưu tiên theo quy tắc định tuyến
 */
export function resolveReportPriority(report) {
  const rawP = String(report?.priority || '').toUpperCase().trim()
  if (rawP && PRIORITIES[rawP]) {
    return rawP
  }
  const q = resolveReportQueue(report)
  if (q === 'SAFETY') return 'HIGH'
  return 'NORMAL'
}

export const STATUSES = {
  OPEN: { label: 'Mới tiếp nhận', pillClass: 'danger', tone: 'danger' },
  IN_PROGRESS: { label: 'Đang xử lý', pillClass: 'warn', tone: 'warn' },
  RESOLVED: { label: 'Đã giải quyết', pillClass: 'positive', tone: 'ok' },
}

/**
 * Định dạng hiển thị Tên Admin (ví dụ: Admin lethanh)
 */
export function formatAdminLabel(adm) {
  if (!adm) return 'Chưa giao'
  if (typeof adm === 'string') {
    const s = adm.trim()
    if (!s || s === 'unassigned') return 'Chưa giao'
    if (s.toLowerCase().startsWith('admin')) return s
    return `Admin ${s}`
  }
  const username =
    adm.username ||
    adm.user_name ||
    adm.userName ||
    (adm.email ? adm.email.split('@')[0] : '')
  const name = adm.full_name || adm.fullName || adm.name || ''

  // Ưu tiên username nếu có (như lethanh) hoặc lấy họ tên
  const display = username || name || (adm.email ? adm.email.split('@')[0] : '')
  const clean = String(display || '').trim()
  if (!clean) return 'Admin'
  if (clean.toLowerCase().startsWith('admin')) {
    return clean
  }
  return `Admin ${clean}`
}

export function resolveAdminName(idOrValue, adminMap = {}) {
  if (!idOrValue) return null
  const str = String(idOrValue).trim()
  if (!str || str === 'unassigned') return 'Chưa giao'
  if (str === 'me') return 'Admin (Tôi)'

  // Tra cứu trong adminMap
  if (adminMap && typeof adminMap === 'object') {
    if (adminMap[str]) return formatAdminLabel(adminMap[str])
    const found = Object.entries(adminMap).find(
      ([k]) =>
        String(k).toLowerCase() === str.toLowerCase() ||
        String(k).toLowerCase().startsWith(str.toLowerCase()) ||
        str.toLowerCase().startsWith(String(k).toLowerCase())
    )
    if (found) return formatAdminLabel(found[1])
  }

  if (QUEUES[str]) return QUEUES[str].label
  if (CATEGORY_LABELS[str]) return CATEGORY_LABELS[str]

  // Khớp với mã admin 8642e79a (user lethanh trong hệ thống)
  if (str.toLowerCase().startsWith('8642e79a')) {
    return 'Admin lethanh'
  }

  // Nếu là chuỗi UUID chưa tìm thấy trong map, hiển thị Admin chuẩn
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(str)) {
    return 'Admin'
  }

  return formatAdminLabel(str)
}

/**
 * Component hiển thị Badge Hàng chờ (Queue) đồng bộ hình chữ nhật bo tròn (status-pill)
 */
export function QueueBadge({ queue, size = 'sm' }) {
  const key = String(queue || '').toUpperCase().trim()
  const cfg = QUEUES[key]
  if (!cfg) {
    return <span style={{ fontSize: 12, color: 'var(--muted)' }}>—</span>
  }

  const isSm = size === 'sm'

  return (
    <span
      className={`status-pill ${cfg.pillClass || 'neutral'}`}
      title={`Hàng chờ: ${cfg.label}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.isEmergency && (
        <AlertTriangle
          style={{
            width: isSm ? 11.5 : 12.5,
            height: isSm ? 11.5 : 12.5,
            color: '#991b1b',
            flexShrink: 0,
          }}
          aria-hidden="true"
        />
      )}
      <span>{isSm ? cfg.short : cfg.label}</span>
    </span>
  )
}
