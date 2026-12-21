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

export function normalizeSenderRole(role = '') {
  const r = String(role || '').toUpperCase().trim()
  if (r === 'PHARMACIST' || r === 'DUOC_SI' || r === 'DƯỢC SĨ') {
    return 'PHARMACIST'
  }
  return 'PATIENT'
}

export function isReportUnresolved(report) {
  const st = String(report?.status || '').toUpperCase().trim()
  return st !== 'RESOLVED' && st !== 'DISMISSED'
}

export function findMatchingRoutingRule(report, routingRules = []) {
  if (!report || !Array.isArray(routingRules) || routingRules.length === 0) return null
  const senderRole = normalizeSenderRole(
    report?.sender_role || report?.reporter?.role || report?.reporter_role || report?.role
  )
  let cat = String(report?.category || '').toUpperCase().trim()
  if (!cat) {
    const topic = String(report?.topic || '').toUpperCase().trim()
    if (topic === 'CONSULTATION') cat = 'CONSULTATION_QUALITY'
    else if (topic === 'PAYMENT') cat = 'PAYMENT'
    else if (topic === 'TECHNICAL') cat = 'TECHNICAL'
    else if (topic === 'OTHER') cat = 'OTHER'
  }
  if (!cat) return null

  return (
    routingRules.find(
      (r) =>
        normalizeSenderRole(r?.sender_role) === senderRole &&
        String(r?.category || '').toUpperCase().trim() === cat
    ) ||
    routingRules.find((r) => String(r?.category || '').toUpperCase().trim() === cat) ||
    null
  )
}

/**
 * Tự động phân luồng (định tuyến) ca khiếu nại vào hàng chờ (Queue)
 * dựa theo bảng quy tắc định tuyến hiện hành, danh mục (category), chủ đề (topic).
 */
export function resolveReportQueue(report, routingRules = null) {
  if (!report) return 'SUPPORT'

  if (isReportUnresolved(report) && Array.isArray(routingRules) && routingRules.length > 0) {
    const matched = findMatchingRoutingRule(report, routingRules)
    const ruleQ = String(matched?.queue || '').toUpperCase().trim()
    if (ruleQ && QUEUES[ruleQ]) {
      return ruleQ
    }
  }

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
 * Xác định khiếu nại có thuộc phạm vi thẩm định chuyên môn (chỉ phân công Dược sĩ kiểm duyệt viên)
 * Chỉ áp dụng cho hàng chờ Chuyên môn (CLINICAL) và An toàn (SAFETY)
 */
export function isClinicalReportScope(report, routingRules = null) {
  if (!report) return false
  const resolvedQueue = resolveReportQueue(report, routingRules)
  return resolvedQueue === 'CLINICAL' || resolvedQueue === 'SAFETY'
}

/**
 * Trích xuất object đánh giá chuyên môn (hỗ trợ snake_case, camelCase, array, hoặc fallback từ field top-level)
 */
export function extractClinicalAssessment(report) {
  if (!report) return null
  const raw =
    report?.clinical_assessment ??
    report?.clinicalAssessment ??
    report?.report_assessments ??
    report?.report_assessment ??
    report?.clinical_assessments ??
    report?.clinicalAssessments ??
    report?.assessment ??
    report?.assessments ??
    null

  let extracted = null
  if (Array.isArray(raw)) {
    const active = raw.find((item) => {
      const st = String(item?.status || '').toUpperCase().trim()
      return st !== 'CANCELLED' && st !== 'UNASSIGNED'
    })
    extracted = active || (raw.length > 0 ? raw[0] : null)
  } else if (raw && typeof raw === 'object') {
    extracted = raw
  }

  if (extracted && typeof extracted === 'object') {
    const reviewerObj = Array.isArray(extracted?.reviewer)
      ? extracted.reviewer[0]
      : extracted?.reviewer
    return {
      ...extracted,
      reviewer: reviewerObj || null,
    }
  }

  const fallbackReviewerId =
    report?.reviewer?.user_id ||
    report?.reviewer?.id ||
    report?.reviewer_id ||
    report?.reviewerId ||
    report?.clinical_reviewer?.user_id ||
    report?.clinical_reviewer?.id ||
    report?.clinical_reviewer_id ||
    report?.clinicalReviewerId ||
    report?.assigned_reviewer?.user_id ||
    report?.assigned_reviewer?.id ||
    report?.assigned_reviewer_id ||
    report?.assignedReviewerId ||
    null
  const fallbackReviewerObj = Array.isArray(report?.reviewer)
    ? report.reviewer[0]
    : Array.isArray(report?.clinical_reviewer)
    ? report.clinical_reviewer[0]
    : report?.reviewer ||
      report?.clinical_reviewer ||
      report?.assigned_reviewer ||
      null
  const fallbackReviewerName =
    report?.reviewer_name ||
    report?.reviewerName ||
    report?.clinical_reviewer_name ||
    report?.assigned_reviewer_name ||
    ''

  if (fallbackReviewerId || fallbackReviewerObj || fallbackReviewerName) {
    return {
      status: report?.assessment_status || report?.assessmentStatus || 'CLAIMED',
      reviewer_id: fallbackReviewerId,
      reviewer: fallbackReviewerObj,
      reviewer_name: fallbackReviewerName,
      created_at: report?.updated_at || report?.created_at || null,
    }
  }

  return null
}

/**
 * Lấy nhãn hiển thị Dược sĩ kiểm duyệt viên được phân công cho ca chuyên môn (luôn có tiền tố DS.)
 */
export function resolveClinicalReviewerName(report, userMap = {}) {
  const unwrap = (val) => (Array.isArray(val) ? val[0] : val)
  const assessment = unwrap(extractClinicalAssessment(report))
  const reviewerObj = unwrap(
    assessment?.reviewer ||
    assessment?.clinical_reviewer ||
    assessment?.reviewer_user ||
    assessment?.pharmacist ||
    report?.reviewer ||
    report?.clinical_reviewer ||
    report?.assigned_reviewer ||
    null
  )
  const reviewerId =
    reviewerObj?.user_id ||
    reviewerObj?.id ||
    assessment?.reviewer_id ||
    assessment?.reviewerId ||
    assessment?.clinical_reviewer_id ||
    assessment?.clinicalReviewerId ||
    assessment?.pharmacist_id ||
    assessment?.pharmacistId ||
    report?.reviewer_id ||
    report?.reviewerId ||
    report?.clinical_reviewer_id ||
    report?.clinicalReviewerId ||
    report?.assigned_reviewer_id ||
    report?.assignedReviewerId ||
    null

  let mappedEntry = null
  if (reviewerId && userMap && typeof userMap === 'object') {
    const strId = String(reviewerId).trim()
    mappedEntry = userMap[strId] || userMap[strId.toLowerCase()]
    if (!mappedEntry) {
      mappedEntry = Object.values(userMap).find((u) => {
        const uId = String(u?.user_id || u?.id || u?.users?.id || u?._id || '').trim()
        return uId && uId.toLowerCase() === strId.toLowerCase()
      })
    }
  }

  const rawName =
    reviewerObj?.users?.full_name ||
    reviewerObj?.users?.fullName ||
    reviewerObj?.user?.full_name ||
    reviewerObj?.user?.fullName ||
    reviewerObj?.full_name ||
    reviewerObj?.fullName ||
    reviewerObj?.name ||
    assessment?.reviewer_name ||
    assessment?.reviewerName ||
    assessment?.clinical_reviewer_name ||
    report?.reviewer_name ||
    report?.reviewerName ||
    report?.clinical_reviewer_name ||
    report?.assigned_reviewer_name ||
    mappedEntry?.users?.full_name ||
    mappedEntry?.users?.fullName ||
    mappedEntry?.user?.full_name ||
    mappedEntry?.user?.fullName ||
    mappedEntry?.full_name ||
    mappedEntry?.fullName ||
    mappedEntry?.name ||
    ''

  if (rawName && rawName.trim()) {
    const clean = rawName.trim()
    return clean.startsWith('DS.') ? clean : `DS. ${clean}`
  }

  // Nếu đã có reviewerId nhưng chưa tải kịp tên, hiển thị email hoặc tên đại diện với tiền tố DS.
  const email =
    reviewerObj?.users?.email ||
    reviewerObj?.email ||
    assessment?.reviewer_email ||
    mappedEntry?.users?.email ||
    mappedEntry?.email ||
    ''
  if (email && email.includes('@')) {
    const username = email.split('@')[0]
    return `DS. ${username}`
  }

  return reviewerId ? 'DS. Kiểm duyệt viên' : ''
}

/**
 * Tự động xác định mức độ ưu tiên theo quy tắc định tuyến
 */
export function resolveReportPriority(report, routingRules = null) {
  if (isReportUnresolved(report) && Array.isArray(routingRules) && routingRules.length > 0) {
    const matched = findMatchingRoutingRule(report, routingRules)
    const ruleP = String(matched?.default_priority || '').toUpperCase().trim()
    if (ruleP && PRIORITIES[ruleP]) {
      return ruleP
    }
  }

  const rawP = String(report?.priority || '').toUpperCase().trim()
  if (rawP && PRIORITIES[rawP]) {
    return rawP
  }
  const q = resolveReportQueue(report, routingRules)
  if (q === 'SAFETY') return 'HIGH'
  return 'NORMAL'
}

const PRIORITY_RANK = { HIGH: 0, NORMAL: 1, LOW: 2 }
const QUEUE_RANK = { SAFETY: 0, CLINICAL: 1, FINANCE: 2, SUPPORT: 3 }

/**
 * Sắp xếp danh sách khiếu nại theo trạng thái tồn đọng -> độ ưu tiên -> hàng chờ -> thời gian mới nhất
 */
export function sortReportsForQueue(list = [], routingRules = null) {
  return [...list].sort((a, b) => {
    const aUnresolved = isReportUnresolved(a) ? 0 : 1
    const bUnresolved = isReportUnresolved(b) ? 0 : 1
    if (aUnresolved !== bUnresolved) return aUnresolved - bUnresolved

    const aPrio = PRIORITY_RANK[resolveReportPriority(a, routingRules)] ?? 1
    const bPrio = PRIORITY_RANK[resolveReportPriority(b, routingRules)] ?? 1
    if (aPrio !== bPrio) return aPrio - bPrio

    const aQueue = QUEUE_RANK[resolveReportQueue(a, routingRules)] ?? 3
    const bQueue = QUEUE_RANK[resolveReportQueue(b, routingRules)] ?? 3
    if (aQueue !== bQueue) return aQueue - bQueue

    const aTime = new Date(a?.created_at || a?.createdAt || 0).getTime() || 0
    const bTime = new Date(b?.created_at || b?.createdAt || 0).getTime() || 0
    return bTime - aTime
  })
}

export const STATUSES = {
  OPEN: { label: 'Mới tiếp nhận', pillClass: 'danger', tone: 'danger' },
  IN_PROGRESS: { label: 'Đang xử lý', pillClass: 'warn', tone: 'warn' },
  RESOLVED: { label: 'Đã giải quyết', pillClass: 'positive', tone: 'ok' },
}

/**
 * Định dạng hiển thị Tên Quản trị viên (ví dụ: QTV. Lê Thành)
 */
export function formatAdminLabel(adm) {
  if (!adm) return 'Chưa giao'
  if (typeof adm === 'string') {
    const s = adm.trim()
    if (!s || s === 'unassigned') return 'Chưa giao'
    if (/^qtv(\.|\s|$)/i.test(s)) return s
    return `QTV. ${s}`
  }
  const name = adm.full_name || adm.fullName || adm.name || ''
  const username =
    adm.username ||
    adm.user_name ||
    adm.userName ||
    (adm.email ? adm.email.split('@')[0] : '')

  // Ưu tiên họ tên đầy đủ trước, fallback về username/email
  const display = name || username
  const clean = String(display || '').trim()
  if (!clean) return 'QTV'
  if (/^qtv(\.|\s|$)/i.test(clean)) {
    return clean
  }
  return `QTV. ${clean}`
}

export function resolveAdminName(idOrValue, adminMap = {}) {
  if (!idOrValue) return null
  const str = String(idOrValue).trim()
  if (!str || str === 'unassigned') return 'Chưa giao'
  if (str === 'me') return 'QTV (Tôi)'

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
    return 'QTV. lethanh'
  }

  // Nếu là chuỗi UUID chưa tìm thấy trong map, hiển thị QTV chuẩn
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(str)) {
    return 'QTV'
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
