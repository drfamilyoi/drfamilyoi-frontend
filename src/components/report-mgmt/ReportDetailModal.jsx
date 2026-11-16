import { useState, useEffect, useMemo } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Info,
  Loader2,
  Lock,
  MessageSquare,
  Stethoscope,
  X,
} from 'lucide-react'
import {
  getAdminReportDetail,
  updateAdminReport,
  claimAdminReport,
  unassignAdminReport,
  reassignAdminReport,
  reclassifyAdminReport,
  getAdminUsers,
  getClinicalReviewers,
  assignReportReviewer,
  unassignReportReviewer,
} from '../../services/api'
import {
  TOPICS,
  STATUSES,
  PriorityBadge,
  formatDateTime,
  getReporterInfo,
  formatAssigneeLabel,
} from './ReportTable'
import {
  QUEUES,
  EVENT_TYPES,
  QueueBadge,
  getCategoriesByRole,
  getCategoryLabel,
  CATEGORY_LABELS,
  resolveAdminName,
  formatAdminLabel,
  resolveReportQueue,
  resolveReportPriority,
  isClinicalReportScope,
  resolveClinicalReviewerName,
  extractClinicalAssessment,
} from './reportConstants'

function formatVnd(amount) {
  if (amount == null || isNaN(Number(amount))) return '—'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount))
}

function Row({ label, children, isMono = false }) {
  return (
    <div className="ud-row">
      <dt>{label}</dt>
      <dd className={isMono ? 'mono' : ''}>{children || '—'}</dd>
    </div>
  )
}

function formatQueueRouteValue(val) {
  const raw = String(val || '').trim()
  if (!raw) return 'hàng chờ mặc định'
  if (raw.includes(':')) {
    const [qPart, pPart] = raw.split(':')
    const qLabel = QUEUES[qPart?.trim()]?.label || qPart?.trim()
    const pMap = { HIGH: 'Cao', NORMAL: 'Bình thường', LOW: 'Thấp' }
    const pLabel = pMap[String(pPart || '').toUpperCase().trim()]
    return pLabel ? `${qLabel} (Ưu tiên ${pLabel})` : qLabel
  }
  return QUEUES[raw]?.label || raw
}

function resolveReviewerLogLabel(idOrObj, userMap = {}) {
  if (!idOrObj) return null
  if (typeof idOrObj === 'object') {
    const n = idOrObj.full_name || idOrObj.fullName || idOrObj.name
    if (n) return n.startsWith('DS.') ? n : `DS. ${n}`
  }
  const strId = String(idOrObj).trim()
  const entry =
    userMap?.[strId] ||
    userMap?.[strId.toLowerCase()] ||
    Object.values(userMap || {}).find((u) => {
      const uid = String(u?.user_id || u?.id || u?.users?.id || u?._id || '').trim()
      return uid && uid.toLowerCase() === strId.toLowerCase()
    })
  const name =
    entry?.users?.full_name ||
    entry?.users?.fullName ||
    entry?.full_name ||
    entry?.fullName ||
    entry?.name
  if (name) return name.startsWith('DS.') ? name : `DS. ${name}`
  const email = entry?.users?.email || entry?.email
  if (email && email.includes('@')) return `DS. ${email.split('@')[0]}`
  return resolveAdminName(strId, userMap)
}

export function getEventLogMessage(ev, adminMap = {}) {
  if (ev?.message && typeof ev.message === 'string' && ev.message.trim()) {
    return ev.message.trim()
  }
  if (ev?.log && typeof ev.log === 'string' && ev.log.trim()) {
    return ev.log.trim()
  }
  if (ev?.description && typeof ev.description === 'string' && ev.description.trim()) {
    return ev.description.trim()
  }

  const typeKey = String(ev?.type || ev?.event_type || '').toUpperCase().trim()
  const actorLabel =
    ev?.actor?.full_name ||
    ev?.actor?.fullName ||
    ev?.actor?.name ||
    ev?.actor?.email ||
    (ev?.actor_id ? resolveAdminName(ev.actor_id, adminMap) : null) ||
    'Quản trị viên'

  if (typeKey === 'ROUTED') {
    const fromQueueName = ev?.from_value ? formatQueueRouteValue(ev.from_value) : ''
    const queueName = formatQueueRouteValue(ev?.to_value)
    if (fromQueueName) {
      return `Hệ thống định tuyến lại ca từ ${fromQueueName} sang ${queueName}`
    }
    return `Hệ thống định tuyến ca vào hàng chờ ${queueName}`
  }
  if (typeKey === 'CLAIMED') {
    return `${actorLabel} đã nhận xử lý ca khiếu nại này`
  }
  if (typeKey === 'UNASSIGNED') {
    return `${actorLabel} đã bỏ nhận ca, chuyển ca về trạng thái Chưa giao`
  }
  if (typeKey === 'REASSIGNED') {
    const fromAdm = resolveAdminName(ev?.from_value, adminMap)
    const toAdm = resolveAdminName(ev?.to_value, adminMap)
    return `${actorLabel} đã chuyển giao ca${fromAdm ? ` từ ${fromAdm}` : ''}${toAdm ? ` sang ${toAdm}` : ''}`
  }
  if (typeKey === 'RECLASSIFIED') {
    const fromCat = CATEGORY_LABELS[ev?.from_value] || ev?.from_value || 'Chưa phân loại'
    const toCat = CATEGORY_LABELS[ev?.to_value] || ev?.to_value || 'Mới'
    return `${actorLabel} đã phân loại lại danh mục: "${fromCat}" → "${toCat}"`
  }
  if (
    typeKey === 'REVIEWER_ASSIGNED' ||
    typeKey === 'ASSIGN_REVIEWER' ||
    typeKey === 'CLINICAL_REVIEWER_ASSIGNED'
  ) {
    const toName =
      ev?.to_label ||
      (ev?.target ? resolveReviewerLogLabel(ev.target, adminMap) : null) ||
      (ev?.metadata?.reviewer_name
        ? (String(ev.metadata.reviewer_name).startsWith('DS.')
            ? ev.metadata.reviewer_name
            : `DS. ${ev.metadata.reviewer_name}`)
        : null) ||
      (ev?.to_value ? resolveReviewerLogLabel(ev.to_value, adminMap) : null)
    const fromName =
      ev?.from_label ||
      (ev?.from_value ? resolveReviewerLogLabel(ev.from_value, adminMap) : null)
    return `${actorLabel} đã phân công thẩm định chuyên môn${fromName ? ` từ ${fromName}` : ''}${toName ? ` cho ${toName}` : ''}`
  }
  if (
    typeKey === 'REVIEWER_UNASSIGNED' ||
    typeKey === 'UNASSIGN_REVIEWER' ||
    typeKey === 'CLINICAL_REVIEWER_UNASSIGNED'
  ) {
    return `${actorLabel} đã gỡ phân công dược sĩ thẩm định chuyên môn`
  }
  return `${actorLabel} đã thực hiện thao tác: ${ev?.type || 'Cập nhật'}`
}

const QUICK_TEMPLATES = [
  'Đã tiếp nhận và đang xác minh',
  'Đã nhắc nhở dược sĩ phụ trách',
  'Đã hoàn tiền gói dịch vụ',
  'Khiếu nại không hợp lệ',
]

const CLINICAL_FINDINGS = {
  APPROPRIATE: {
    label: 'Tư vấn phù hợp chuyên môn',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    color: '#065f46',
    icon: CheckCircle2,
  },
  MINOR_ISSUE: {
    label: 'Có sơ suất nhỏ',
    bg: '#eff6ff',
    border: '#bfdbfe',
    color: '#1e40af',
    icon: Info,
  },
  INAPPROPRIATE: {
    label: 'Tư vấn chưa phù hợp',
    bg: '#fff7ed',
    border: '#fed7aa',
    color: '#c2410c',
    icon: AlertCircle,
  },
  UNSAFE: {
    label: 'Nguy hiểm / Mất an toàn y khoa (UNSAFE)',
    bg: '#fef2f2',
    border: '#fca5a5',
    color: '#991b1b',
    icon: AlertTriangle,
    isDanger: true,
  },
  INSUFFICIENT_EVIDENCE: {
    label: 'Chưa đủ bằng chứng kết luận',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    color: '#475569',
    icon: Info,
  },
}

function getReviewerDisplayInfo(reviewer) {
  const name =
    reviewer?.users?.full_name ||
    reviewer?.users?.fullName ||
    reviewer?.full_name ||
    reviewer?.fullName ||
    reviewer?.name ||
    'Dược sĩ'
  const prefixName = name.startsWith('DS.') ? name : `DS. ${name}`
  const specs = Array.isArray(reviewer?.specialties) && reviewer.specialties.length > 0
    ? reviewer.specialties.join(', ')
    : ''
  const contact =
    reviewer?.users?.email ||
    reviewer?.email ||
    reviewer?.users?.phone ||
    reviewer?.users?.phone_number ||
    reviewer?.phone ||
    reviewer?.phone_number ||
    ''
  const workplace = reviewer?.workplace || ''
  return { prefixName, specs, contact, workplace }
}

function formatReviewerOptionLabel(reviewer) {
  const { prefixName, contact, workplace } = getReviewerDisplayInfo(reviewer)
  const shortSpecs = Array.isArray(reviewer?.specialties) && reviewer.specialties.length > 0
    ? reviewer.specialties.slice(0, 2).join(', ')
    : ''
  const extra = [contact || workplace, shortSpecs].filter(Boolean).join(' · ')
  return extra ? `${prefixName} (${extra})` : prefixName
}

function ReviewerAssignForm({
  reviewers = [],
  loadingReviewers = false,
  selectedReviewerId = '',
  onChangeReviewerId,
  onConfirmAssign,
  onCancel,
  conflictIds = new Set(),
  actionLoading = false,
  marginTop = 12,
  marginBottom = 0,
}) {
  const getReviewerId = (rev) => String(rev?.user_id || rev?.id || rev?.users?.id || rev?._id || '')
  const isReviewerConflict = (rev) =>
    [rev?.user_id, rev?.id, rev?.users?.id, rev?._id].some(
      (candidate) => candidate && conflictIds.has(String(candidate))
    )
  const selectedReviewer = reviewers.find((rev) => getReviewerId(rev) === String(selectedReviewerId))
  const selectedInfo = selectedReviewer ? getReviewerDisplayInfo(selectedReviewer) : null

  return (
    <form
      onSubmit={onConfirmAssign}
      style={{
        marginTop,
        marginBottom,
        padding: '14px 16px',
        background: '#fafbf9',
        border: '1px solid var(--line)',
        borderLeft: '3px solid var(--forest)',
        borderRadius: 6,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>
          Chọn Dược sĩ kiểm duyệt viên
        </label>
        {loadingReviewers ? (
          <div style={{ fontSize: 12.5, color: 'var(--muted)', padding: '6px 0' }}>
            Đang tải danh sách dược sĩ kiểm duyệt viên…
          </div>
        ) : reviewers.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--muted)', padding: '6px 0' }}>
            Hiện chưa có dược sĩ nào đang hoạt động và có quyền Kiểm duyệt viên chuyên môn.
          </div>
        ) : (
          <select
            value={selectedReviewerId}
            onChange={(e) => onChangeReviewerId?.(e.target.value)}
            required
            disabled={actionLoading}
            style={{
              width: '100%',
              padding: '7px 10px',
              fontSize: 13,
              borderRadius: 6,
              border: '1px solid var(--line)',
              background: '#fff',
            }}
          >
            <option value="">-- Chọn Dược sĩ kiểm duyệt viên --</option>
            {reviewers.map((rev) => {
              const id = getReviewerId(rev)
              const isConflict = isReviewerConflict(rev)
              return (
                <option key={id} value={id} disabled={isConflict}>
                  {formatReviewerOptionLabel(rev)}
                  {isConflict ? ' — Không thể tự thẩm định' : ''}
                </option>
              )
            })}
          </select>
        )}

        {selectedInfo && (
          <div
            style={{
              marginTop: 4,
              padding: '8px 10px',
              borderRadius: 6,
              background: '#fff',
              border: '1px solid var(--line)',
              fontSize: 12,
              color: 'var(--muted)',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <strong style={{ color: 'var(--ink)', fontSize: 12.5 }}>
              {selectedInfo.prefixName}
            </strong>
            <span>
              {[selectedInfo.contact, selectedInfo.workplace].filter(Boolean).join(' · ') || 'Chưa cập nhật liên hệ'}
            </span>
            {selectedInfo.specs && <span>Chuyên khoa: {selectedInfo.specs}</span>}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button
          type="button"
          className="btn secondary sm"
          onClick={onCancel}
          disabled={actionLoading}
        >
          Hủy
        </button>
        <button
          type="submit"
          className="btn sm"
          disabled={!selectedReviewerId || loadingReviewers || reviewers.length === 0 || actionLoading}
        >
          {actionLoading ? 'Đang phân công...' : 'Xác nhận phân công'}
        </button>
      </div>
    </form>
  )
}

function ClinicalAssessmentCard({
  assessment,
  userMap = {},
  canAssignReviewer = false,
  assignOpen = false,
  onToggleAssign,
  onUnassignReviewer,
  reviewers = [],
  loadingReviewers = false,
  selectedReviewerId = '',
  onChangeReviewerId,
  onConfirmAssign,
  conflictIds = new Set(),
  actionLoading = false,
}) {
  const status = String(assessment?.status || '').toUpperCase().trim()
  const reviewerId =
    assessment?.reviewer?.user_id ||
    assessment?.reviewer?.id ||
    assessment?.reviewer_id ||
    assessment?.reviewerId ||
    null
  const mappedReviewer = reviewerId ? userMap?.[String(reviewerId)] : null
  const rawReviewerName =
    assessment?.reviewer?.users?.full_name ||
    assessment?.reviewer?.users?.fullName ||
    assessment?.reviewer?.full_name ||
    assessment?.reviewer?.fullName ||
    assessment?.reviewer?.name ||
    assessment?.reviewer_name ||
    assessment?.reviewerName ||
    mappedReviewer?.users?.full_name ||
    mappedReviewer?.full_name ||
    mappedReviewer?.fullName ||
    mappedReviewer?.name ||
    'Dược sĩ kiểm duyệt'
  const reviewerName = rawReviewerName.startsWith('DS.')
    ? rawReviewerName
    : rawReviewerName === 'Dược sĩ kiểm duyệt'
      ? rawReviewerName
      : `DS. ${rawReviewerName}`
  const reviewerEmail =
    assessment?.reviewer?.users?.email ||
    assessment?.reviewer?.email ||
    assessment?.reviewer_email ||
    mappedReviewer?.email ||
    ''
  const isCompletedAssessment = Boolean(
    assessment && (status === 'COMPLETED' || assessment?.finding || assessment?.completed_at)
  )
  const requestInfoNotes = (assessment?.request_info_notes || '').trim()
  const rationale = (assessment?.rationale || '').trim()
  const findingKey = String(assessment?.finding || '').toUpperCase().trim()
  const findingCfg = CLINICAL_FINDINGS[findingKey] || {
    label: assessment?.finding || 'Đã có kết luận',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    color: '#334155',
    icon: Info,
  }
  const FindingIcon = findingCfg.icon

  return (
    <section
      className="ud-section"
      style={{
        background: '#fafbf9',
        border: '1px solid var(--line)',
        borderRadius: 8,
        padding: '16px 18px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <h3 style={{ margin: 0 }}>Đánh giá chuyên môn</h3>
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>
          Tham vấn chuyên môn — quyết định cuối cùng thuộc Quản trị viên
        </span>
      </div>

      {/* ── Trường hợp 1: clinical_assessment === null (Chưa có người nhận ca - AC9) ── */}
      {!assessment && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 6,
            background: '#ffffff',
            border: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>
            Chưa có dược sĩ kiểm duyệt nào nhận thẩm định ca này.
          </span>

          {canAssignReviewer && (
            <button
              type="button"
              className="ud-copy"
              onClick={onToggleAssign}
              disabled={actionLoading}
              style={{
                borderRadius: 6,
                padding: '5px 12px',
                fontSize: 12,
                color: assignOpen ? 'var(--forest)' : undefined,
                borderColor: assignOpen ? 'var(--forest)' : undefined,
                background: assignOpen ? 'var(--pale)' : '#fff',
              }}
            >
              <span>{assignOpen ? 'Đóng' : 'Phân công kiểm duyệt viên'}</span>
            </button>
          )}
        </div>
      )}

      {/* ── Trường hợp 2: Đã phân công / đang thẩm định (chưa hoàn thành kết luận) ── */}
      {assessment && !isCompletedAssessment && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 6,
              background: '#ffffff',
              border: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              fontSize: 13,
              lineHeight: 1.5,
              color: 'var(--ink)',
            }}
          >
            <span>
              {status === 'CLAIMED' ? 'Đang được thẩm định bởi ' : 'Đã phân công cho '}
              <strong>{reviewerName}</strong>
              {assessment.created_at ? (
                <span style={{ color: 'var(--muted)' }}>
                  {' '}· Nhận ca {formatDateTime(assessment.created_at)}
                </span>
              ) : null}
            </span>

            {canAssignReviewer && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ud-copy"
                  onClick={onToggleAssign}
                  disabled={actionLoading}
                  style={{
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: 12,
                    color: assignOpen ? 'var(--forest)' : undefined,
                    borderColor: assignOpen ? 'var(--forest)' : undefined,
                    background: assignOpen ? 'var(--pale)' : '#fff',
                  }}
                >
                  <span>{assignOpen ? 'Đóng' : 'Đổi người'}</span>
                </button>
                {onUnassignReviewer && (
                  <button
                    type="button"
                    className="ud-copy"
                    onClick={onUnassignReviewer}
                    disabled={actionLoading}
                    style={{
                      borderRadius: 6,
                      padding: '4px 10px',
                      fontSize: 12,
                    }}
                  >
                    <span>Gỡ</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {requestInfoNotes && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 6,
                background: '#fffbeb',
                border: '1px solid #fde68a',
                fontSize: 13,
                color: '#78350f',
                lineHeight: 1.6,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: '#92400e', marginBottom: 4 }}>
                Đề nghị hỏi thêm thông tin
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{requestInfoNotes}</div>
            </div>
          )}
        </div>
      )}

      {/* ── Trường hợp 3: clinical_assessment.status === "COMPLETED" (Đã có kết quả thẩm định - AC4, AC5, AC7) ── */}
      {assessment && isCompletedAssessment && (
        <dl
          className="ud-list"
          style={{
            background: '#ffffff',
            border: '1px solid var(--line)',
            borderRadius: 6,
            padding: '4px 16px',
          }}
        >
          <div className="ud-row" style={{ padding: '13px 0' }}>
            <dt>Mức kết luận</dt>
            <dd>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  backgroundColor: findingCfg.bg,
                  color: findingCfg.color,
                  border: `1px solid ${findingCfg.border}`,
                }}
              >
                <FindingIcon style={{ width: 14, height: 14, flexShrink: 0 }} />
                <span>{findingCfg.label}</span>
              </span>
            </dd>
          </div>

          <div className="ud-row" style={{ padding: '13px 0' }}>
            <dt>Giải trình chuyên môn</dt>
            <dd style={{ fontWeight: 400, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
              {rationale || 'Không có giải trình chi tiết.'}
            </dd>
          </div>

          {requestInfoNotes && (
            <div className="ud-row" style={{ padding: '13px 0' }}>
              <dt>Đề nghị hỏi thêm</dt>
              <dd style={{ fontWeight: 400, color: '#92400e', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {requestInfoNotes}
              </dd>
            </div>
          )}

          <div className="ud-row" style={{ padding: '13px 0' }}>
            <dt>Người thẩm định</dt>
            <dd>
              <div style={{ lineHeight: 1.5 }}>
                <strong>{reviewerName}</strong>
                {reviewerEmail && (
                  <span style={{ color: 'var(--muted)', fontWeight: 400 }}> ({reviewerEmail})</span>
                )}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 400, marginTop: 6, lineHeight: 1.5 }}>
                Nhận ca {formatDateTime(assessment.created_at)} · Hoàn thành{' '}
                {formatDateTime(assessment.completed_at)}
                {assessment.locked_at != null && ` · Đã khóa (${formatDateTime(assessment.locked_at)})`}
              </div>
            </dd>
          </div>
        </dl>
      )}
      {/* ── Form inline Phân công / Đổi dược sĩ kiểm duyệt viên ── */}
      {canAssignReviewer && assignOpen && (
        <ReviewerAssignForm
          reviewers={reviewers}
          loadingReviewers={loadingReviewers}
          selectedReviewerId={selectedReviewerId}
          onChangeReviewerId={onChangeReviewerId}
          onConfirmAssign={onConfirmAssign}
          onCancel={onToggleAssign}
          conflictIds={conflictIds}
          actionLoading={actionLoading}
        />
      )}
    </section>
  )
}

/**
 * ReportDetailModal Component
 */
export default function ReportDetailModal({
  open = false,
  report = null,
  onClose,
  onUpdated,
  adminList: propAdminList = [],
  adminMap: propAdminMap = {},
  userMap: propUserMap = {},
  routingRules = null,
}) {
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'evidence' | 'payments'
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [toastMsg, setToastMsg] = useState(null)

  // Form states
  const [newStatus, setNewStatus] = useState('OPEN')
  const [refund, setRefund] = useState(false)
  const [adminNotes, setAdminNotes] = useState('')

  // Inline panel states (Reassign, Reclassify & Assign Clinical Reviewer)
  const [activeInlineAction, setActiveInlineAction] = useState(null) // 'reassign' | 'reclassify' | 'assign_reviewer' | null
  const [localAdmins, setLocalAdmins] = useState([])
  const [selectedAdminId, setSelectedAdminId] = useState('')
  const [loadingAdmins, setLoadingAdmins] = useState(false)

  const [reviewers, setReviewers] = useState([])
  const [selectedReviewerId, setSelectedReviewerId] = useState('')
  const [loadingReviewers, setLoadingReviewers] = useState(false)

  const [reclassifyCategory, setReclassifyCategory] = useState('')
  const [reclassifyReason, setReclassifyReason] = useState('')

  const admins = propAdminList.length > 0 ? propAdminList : localAdmins
  const adminOptions = useMemo(() => {
    const list = []
    const seen = new Set()

    const pushAdmin = (adm) => {
      const roleUpper = String(adm?.role || '').toUpperCase().trim()
      if (roleUpper && !['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(roleUpper)) return
      const id = adm?.id || adm?.user_id || adm?._id
      if (!id || seen.has(String(id))) return
      seen.add(String(id))
      list.push(adm)
    }

    ;(propAdminList.length > 0 ? propAdminList : localAdmins).forEach(pushAdmin)

    // Bổ sung thêm các Admin từ lịch sử events nếu có
    const evList = detail?.events || report?.events || []
    if (Array.isArray(evList)) {
      evList.forEach((ev) => {
        if (ev?.actor && (ev.actor.id || ev.actor._id)) {
          const r = String(ev.actor.role || 'ADMIN').toUpperCase()
          if (r === 'ADMIN' || r === 'SUPER_ADMIN') {
            pushAdmin(ev.actor)
          }
        }
      })
    }

    // Bổ sung người đang phụ trách hiện tại nếu là UUID hợp lệ
    const currentAssigned = detail?.assigned_to || report?.assigned_to
    if (currentAssigned && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(currentAssigned))) {
      pushAdmin({
        id: String(currentAssigned),
        username: String(currentAssigned).toLowerCase().startsWith('8642e79a') ? 'lethanh' : 'admin',
        role: 'ADMIN',
      })
    }

    return list
  }, [propAdminList, localAdmins, detail, report])

  const mergedAdminMap = { ...propAdminMap }
  adminOptions.forEach((adm) => {
    const id = adm?.id || adm?.user_id || adm?._id
    if (id) mergedAdminMap[String(id)] = adm
  })

  const mergedUserMap = { ...propUserMap, ...mergedAdminMap }
  reviewers.forEach((rev) => {
    ;[rev?.user_id, rev?.id, rev?.users?.id, rev?._id].forEach((candidateId) => {
      if (candidateId) mergedUserMap[String(candidateId)] = rev
    })
  })
  const currentReviewer = detail?.clinical_assessment?.reviewer || report?.clinical_assessment?.reviewer
  if (currentReviewer?.id) {
    mergedUserMap[String(currentReviewer.id)] = currentReviewer
  }

  const fetchDetail = async (silent = false, options = {}) => {
    const reportId = report?.id || report?._id
    if (!reportId) return
    if (!silent) setLoadingDetail(true)
    try {
      const res = await getAdminReportDetail(reportId)
      const fullData = res?.data || res?.report || res || {}
      if (fullData && typeof fullData === 'object') {
        setDetail((prev) => {
          const next = { ...prev, ...fullData }
          if (
            options.preserveAssignedReviewerIfMissing &&
            !extractClinicalAssessment(fullData) &&
            prev?.clinical_assessment
          ) {
            next.clinical_assessment = prev.clinical_assessment
          }
          return next
        })
        if (fullData.status) setNewStatus(fullData.status)
        if (fullData.admin_notes != null || fullData.adminNotes != null) {
          setAdminNotes(fullData.admin_notes ?? fullData.adminNotes ?? '')
        }
      }
    } catch (err) {
      console.warn('[ReportDetailModal] Không thể tải chi tiết bổ sung:', err)
    } finally {
      if (!silent) setLoadingDetail(false)
    }
  }

  useEffect(() => {
    if (!open || !report) {
      setDetail(null)
      setErrorMsg(null)
      setToastMsg(null)
      setActiveInlineAction(null)
      setActiveTab('general')
      return
    }

    setDetail(report)
    setNewStatus(report.status || 'OPEN')
    setAdminNotes(report.admin_notes || report.adminNotes || '')
    setErrorMsg(null)
    setToastMsg(null)
    setActiveInlineAction(null)
    setActiveTab('general')

    fetchDetail()
  }, [open, report])

  if (!open || !report) return null

  const data = detail || report
  const reporter = getReporterInfo(data)
  const topicCfg = TOPICS[data.topic] || TOPICS.OTHER
  const currentStatusCfg = STATUSES[data.status] || { label: data.status || 'Chưa rõ', tone: 'neutral' }

  const statusToneMap = {
    OPEN: 'danger',
    IN_PROGRESS: 'warn',
    RESOLVED: 'positive',
  }

  // Thông tin tư vấn & dược sĩ
  const consultation = data.consultation || data.consultation_session || data.session || null
  const pharmacistName =
    consultation?.pharmacist?.full_name ||
    consultation?.pharmacist_name ||
    data.pharmacist_name ||
    data.pharmacist?.full_name ||
    null
  const consultationTopic =
    consultation?.topic || consultation?.title || consultation?.reason || null
  const consultationTime =
    consultation?.start_time || consultation?.created_at || consultation?.time || null
  const isPharmacistFlagged = Boolean(
    data.pharmacist_flagged ||
    data.session?.pharmacist?.flagged ||
    consultation?.pharmacist?.flagged ||
    consultation?.pharmacist_flagged
  )

  // DFOI-308 AC7 / 328 mục 4: giải quyết kèm hoàn tiền chỉ khi khiếu nại gắn phiên và đang chọn RESOLVED.
  const canRefund = Boolean(data.session_id || consultation?.id) && newStatus === 'RESOLVED'

  const attachments = Array.isArray(data.attachments) ? data.attachments : []
  const payments = Array.isArray(data.related_payments)
    ? data.related_payments
    : Array.isArray(data.payments)
    ? data.payments
    : []
  const clinicalAssessment = extractClinicalAssessment(data)
  const isClinicalScope = isClinicalReportScope(data, routingRules)
  const showClinicalAssessment = isClinicalScope || clinicalAssessment != null
  const reportStatusUpper = String(data.status || '').toUpperCase().trim()
  const assessmentStatusUpper = String(clinicalAssessment?.status || '').toUpperCase().trim()
  const canAssignReviewer =
    isClinicalScope &&
    reportStatusUpper !== 'RESOLVED' &&
    reportStatusUpper !== 'DISMISSED' &&
    assessmentStatusUpper !== 'COMPLETED'

  const conflictIds = new Set(
    [
      data.target_pharmacist_id,
      data.pharmacist_id,
      data.pharmacist?.id,
      data.pharmacist?.user_id,
      consultation?.pharmacist_id,
      consultation?.pharmacist?.id,
      consultation?.pharmacist?.user_id,
      data.reporter_id,
      data.reporter?.id,
      data.reporter?.user_id,
    ]
      .filter(Boolean)
      .map((v) => String(v))
  )

  const assigneeName = formatAssigneeLabel(data, mergedAdminMap)
  const clinicalReviewerLabel = resolveClinicalReviewerName(data, mergedUserMap)
  const hasClinicalReviewer = Boolean(clinicalReviewerLabel)
  const events = Array.isArray(data.events) ? data.events : []

  // ── ACTION 1: Nhận xử lý ca (Claim - Atomic) ──
  const handleClaim = async () => {
    const reportId = data.id || data._id
    setActionLoading(true)
    setErrorMsg(null)
    setToastMsg(null)
    try {
      const res = await claimAdminReport(reportId)
      const updated = res?.data || res?.report || res || {}
      setToastMsg('Đã nhận xử lý ca khiếu nại.')
      setDetail((prev) => ({
        ...prev,
        ...updated,
        assigned_to: updated.assigned_to || 'me',
      }))
      if (onUpdated) onUpdated({ ...data, ...updated }, 'Đã nhận xử lý ca khiếu nại.')
      fetchDetail(true)
    } catch (err) {
      if (err?.response?.status === 409 || err?.status === 409) {
        setErrorMsg('Ca khiếu nại đã có người nhận')
        fetchDetail(true)
        if (onUpdated) onUpdated(data)
      } else {
        setErrorMsg(err.message || 'Không thể nhận ca khiếu nại. Vui lòng thử lại.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  // ── ACTION 2: Bỏ nhận ca (Unassign) ──
  const handleUnassign = async () => {
    const reportId = data.id || data._id
    setActionLoading(true)
    setErrorMsg(null)
    setToastMsg(null)
    try {
      const res = await unassignAdminReport(reportId)
      const updated = res?.data || res?.report || res || {}
      setToastMsg('Đã bỏ nhận ca khiếu nại.')
      setDetail((prev) => ({
        ...prev,
        ...updated,
        assigned_to: null,
        assignee: null,
        assigned_user: null,
        assigned_to_user: null,
        assigned_to_name: null,
      }))
      if (onUpdated) onUpdated({ ...data, ...updated, assigned_to: null }, 'Đã bỏ nhận ca khiếu nại.')
      fetchDetail(true)
    } catch (err) {
      if (err?.response?.status === 409 || err?.status === 409) {
        setErrorMsg('Ca chưa có người phụ trách hoặc người phụ trách vừa thay đổi.')
        fetchDetail(true)
        if (onUpdated) onUpdated(data)
      } else {
        setErrorMsg(err.message || 'Không thể bỏ nhận ca. Vui lòng thử lại.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  // ── ACTION 3: Chuyển giao (Reassign) ──
  const handleToggleReassign = async () => {
    setErrorMsg(null)
    setToastMsg(null)
    if (activeInlineAction === 'reassign') {
      setActiveInlineAction(null)
      return
    }
    setSelectedAdminId('')
    setActiveInlineAction('reassign')
    if (admins.length === 0) {
      setLoadingAdmins(true)
      try {
        const list = await getAdminUsers()
        setLocalAdmins(list)
      } catch {
        setLocalAdmins([])
      } finally {
        setLoadingAdmins(false)
      }
    }
  }

  const handleConfirmReassign = async (e) => {
    e?.preventDefault?.()
    const targetAssignee = selectedAdminId.trim()
    if (!targetAssignee) {
      setErrorMsg('Vui lòng chọn hoặc nhập mã Quản trị viên để chuyển giao.')
      return
    }
    const reportId = data.id || data._id
    setActionLoading(true)
    setErrorMsg(null)
    setToastMsg(null)
    try {
      const res = await reassignAdminReport(reportId, targetAssignee)
      const updated = res?.data || res?.report || res || {}
      setToastMsg('Đã chuyển giao ca khiếu nại thành công.')
      setActiveInlineAction(null)
      setDetail((prev) => ({ ...prev, ...updated, assigned_to: updated.assigned_to || targetAssignee }))
      if (onUpdated) onUpdated({ ...data, ...updated, assigned_to: updated.assigned_to || targetAssignee }, 'Đã chuyển giao ca khiếu nại.')
      fetchDetail(true)
    } catch (err) {
      if (err?.response?.status === 400 || err?.status === 400) {
        setErrorMsg('Quản trị viên được chọn không hợp lệ.')
      } else {
        setErrorMsg(err.message || 'Không thể chuyển giao ca khiếu nại.')
      }
    } finally {
      setActionLoading(false)
    }
  }

  // ── ACTION 3B: Phân công Dược sĩ kiểm duyệt viên (Clinical Reviewer) ──
  const handleToggleAssignReviewer = async (inlineKey = 'assign_reviewer') => {
    const targetKey = typeof inlineKey === 'string' ? inlineKey : 'assign_reviewer'
    setErrorMsg(null)
    setToastMsg(null)
    if (activeInlineAction === targetKey) {
      setActiveInlineAction(null)
      return
    }
    const existingReviewerId =
      clinicalAssessment?.reviewer?.user_id ||
      clinicalAssessment?.reviewer?.id ||
      clinicalAssessment?.reviewer_id ||
      clinicalAssessment?.reviewerId ||
      ''
    setSelectedReviewerId(existingReviewerId ? String(existingReviewerId) : '')
    setActiveInlineAction(targetKey)

    if (reviewers.length === 0) {
      setLoadingReviewers(true)
      try {
        const list = await getClinicalReviewers()
        setReviewers(list)
      } catch (err) {
        setReviewers([])
        setErrorMsg(err?.response?.data?.message || err?.message || 'Không thể tải danh sách dược sĩ kiểm duyệt viên.')
      } finally {
        setLoadingReviewers(false)
      }
    }
  }

  const handleConfirmAssignReviewer = async (e) => {
    e?.preventDefault?.()
    const targetReviewerId = String(selectedReviewerId || '').trim()
    if (!targetReviewerId) {
      setErrorMsg('Vui lòng chọn Dược sĩ kiểm duyệt viên.')
      return
    }
    const reportId = data.id || data._id
    setActionLoading(true)
    setErrorMsg(null)
    setToastMsg(null)
    try {
      const res = await assignReportReviewer(reportId, targetReviewerId)
      const updated = res?.data || res?.report || res || {}
      const assignedReviewerObj =
        reviewers.find((rev) =>
          [rev?.user_id, rev?.id, rev?.users?.id, rev?._id].some(
            (candidate) => candidate && String(candidate) === targetReviewerId
          )
        ) ||
        mergedUserMap[targetReviewerId] ||
        null
      const returnedAssessment =
        updated?.clinical_assessment ||
        updated?.clinicalAssessment ||
        res?.clinical_assessment ||
        res?.clinicalAssessment ||
        res?.assessment ||
        null
      const nextAssessment = returnedAssessment || {
        ...(clinicalAssessment || {}),
        status: clinicalAssessment?.status || 'ASSIGNED',
        reviewer_id: targetReviewerId,
        reviewerId: targetReviewerId,
        reviewer: assignedReviewerObj,
        created_at: clinicalAssessment?.created_at || new Date().toISOString(),
      }
      const nextPayload = {
        ...updated,
        clinical_assessment: nextAssessment,
        reviewer_id: updated?.reviewer_id ?? targetReviewerId,
      }

      setToastMsg('Đã phân công dược sĩ kiểm duyệt chuyên môn thành công.')
      setActiveInlineAction(null)
      setDetail((prev) => ({ ...prev, ...nextPayload }))
      if (onUpdated) onUpdated({ ...data, ...nextPayload }, 'Đã phân công dược sĩ kiểm duyệt chuyên môn.')
      fetchDetail(true, { preserveAssignedReviewerIfMissing: true })
    } catch (err) {
      const status = err?.response?.status || err?.status
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể phân công dược sĩ kiểm duyệt viên.'
      setErrorMsg(msg)
      if (status === 409) {
        fetchDetail(true)
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleUnassignReviewer = async () => {
    const reportId = data.id || data._id
    setActionLoading(true)
    setErrorMsg(null)
    setToastMsg(null)
    try {
      const res = await unassignReportReviewer(reportId)
      const updated = res?.data || res?.report || res || {}
      setToastMsg('Đã gỡ phân công dược sĩ kiểm duyệt.')
      setActiveInlineAction(null)
      const clearFields = {
        clinical_assessment: updated.clinical_assessment ?? null,
        clinicalAssessment: updated.clinicalAssessment ?? null,
        clinical_assessments: null,
        reviewer_id: null,
        reviewerId: null,
        reviewer: null,
        reviewer_name: null,
        assigned_reviewer: null,
        assigned_reviewer_id: null,
      }
      setDetail((prev) => ({
        ...prev,
        ...updated,
        ...clearFields,
      }))
      if (onUpdated) {
        onUpdated(
          { ...data, ...updated, ...clearFields },
          'Đã gỡ phân công dược sĩ kiểm duyệt.'
        )
      }
      fetchDetail(true)
    } catch (err) {
      const status = err?.response?.status || err?.status
      const msg =
        status === 404 || status === 405
          ? 'Hệ thống chưa hỗ trợ gỡ phân công thẩm định viên. Bạn có thể chọn Đổi người thẩm định.'
          : err?.response?.data?.message || err?.message || 'Không thể gỡ phân công thẩm định viên.'
      setErrorMsg(msg)
      if (status === 409) {
        fetchDetail(true)
      }
    } finally {
      setActionLoading(false)
    }
  }

  // ── ACTION 4: Phân loại lại (Reclassify) ──
  const handleToggleReclassify = () => {
    setErrorMsg(null)
    setToastMsg(null)
    if (activeInlineAction === 'reclassify') {
      setActiveInlineAction(null)
      return
    }
    setReclassifyCategory(data.category || '')
    setReclassifyReason('')
    setActiveInlineAction('reclassify')
  }

  const rawReporterRole = data?.reporter?.role || data?.reporter_role || data?.role || 'PATIENT'
  const validCategoriesForRole = getCategoriesByRole(rawReporterRole)
  const trimmedReclassifyReason = reclassifyReason.trim()
  const isReclassifyValid =
    Boolean(reclassifyCategory) &&
    reclassifyCategory !== data.category &&
    trimmedReclassifyReason.length >= 10 &&
    trimmedReclassifyReason.length <= 500

  const handleConfirmReclassify = async (e) => {
    e?.preventDefault?.()
    if (!isReclassifyValid) return
    const reportId = data.id || data._id
    setActionLoading(true)
    setErrorMsg(null)
    setToastMsg(null)
    try {
      const res = await reclassifyAdminReport(reportId, {
        category: reclassifyCategory,
        reason: trimmedReclassifyReason,
      })
      const updated = res?.data || res?.report || res || {}
      setToastMsg('Đã phân loại lại danh mục khiếu nại thành công.')
      setActiveInlineAction(null)
      setDetail((prev) => ({ ...prev, ...updated }))
      if (onUpdated) onUpdated({ ...data, ...updated }, 'Đã phân loại lại danh mục khiếu nại.')
      fetchDetail(true)
    } catch (err) {
      setErrorMsg(err.message || 'Không thể phân loại lại danh mục khiếu nại.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleApplyTemplate = (tmpl) => {
    if (!adminNotes.trim()) {
      setAdminNotes(tmpl)
    } else if (!adminNotes.includes(tmpl)) {
      setAdminNotes((prev) => `${prev.trim()}\n${tmpl}`.slice(0, 2000))
    }
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    const reportId = data.id || data._id
    if (!reportId) {
      setErrorMsg('Không tìm thấy thông tin khiếu nại để cập nhật.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    try {
      const payload = {
        status: newStatus,
        adminNotes: adminNotes.trim(),
        admin_notes: adminNotes.trim(),
        refund: canRefund && refund,
      }
      const res = await updateAdminReport(reportId, payload)
      const updatedData = res?.data || res?.report || res || { ...data, ...payload }

      if (onUpdated) {
        onUpdated(
          updatedData,
          payload.refund
            ? 'Đã giải quyết khiếu nại và tạo lệnh hoàn tiền phiên tư vấn.'
            : `Đã cập nhật khiếu nại sang trạng thái "${STATUSES[newStatus]?.label || newStatus}".`
        )
      }
      onClose()
    } catch (err) {
      setErrorMsg(err.message || 'Cập nhật khiếu nại không thành công. Vui lòng thử lại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'grid',
        placeItems: 'center',
        padding: '20px 16px',
      }}
      onClick={onClose}
    >
      <div
        className="modal"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 10,
          width: 'min(780px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
          borderTop: '4px solid var(--forest)',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── 1. MODAL HEADER ── */}
        <header
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Hồ sơ khiếu nại {data.reference ? `#${data.reference}` : ''}
            </h2>
            {loadingDetail && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11.5,
                  color: 'var(--muted)',
                }}
              >
                <Loader2 style={{ width: 12, height: 12, animation: 'spin 1s linear infinite' }} />
                Đang tải chi tiết...
              </span>
            )}
          </div>

          <div className="ud-head-actions">
            <button
              type="button"
              className="ud-head-close"
              onClick={onClose}
              aria-label="Đóng"
            >
              <X style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </header>

        {/* ── 2. THANH TAB ĐIỀU HƯỚNG ── */}
        <div className="pm-modal-tabs">
          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            <FileText className="icon-sm" />
            <span>Hồ sơ & Xử lý</span>
          </button>

          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'evidence' ? 'active' : ''}`}
            onClick={() => setActiveTab('evidence')}
          >
            <MessageSquare className="icon-sm" />
            <span>Bằng chứng đính kèm</span>
            {attachments.length > 0 && (
              <span className="pa-tab-badge">{attachments.length}</span>
            )}
          </button>

          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            <CreditCard className="icon-sm" />
            <span>Giao dịch liên quan</span>
            {payments.length > 0 && (
              <span className="pa-tab-badge">{payments.length}</span>
            )}
          </button>
        </div>

        {/* ── 3. MODAL CONTENT ── */}
        <div
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          {errorMsg && (
            <div className="error-strip" role="alert" style={{ margin: 0 }}>
              <AlertCircle style={{ width: 15, height: 15, flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {toastMsg && (
            <div
              className="pa-toast"
              role="status"
              style={{ margin: 0, justifyContent: 'flex-start', gap: 8 }}
            >
              <CheckCircle2 style={{ width: 15, height: 15, flexShrink: 0 }} />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* ════ TAB 1: HỒ SƠ KHIẾU NẠI, PHÂN LUỒNG & XỬ LÝ (BỐ CỤC DỌC 1 CỘT ĐƠN GIẢN) ════ */}
          {activeTab === 'general' && (
            <div className="ud-stack">
              {/* KHỐI 1: PHÂN LUỒNG & TIẾP NHẬN */}
              <section className="ud-section">
                  <h3>Phân luồng & Tiếp nhận</h3>
                  <dl className="ud-list">
                    {/* Danh mục + nút Phân loại lại */}
                    <div className="ud-row" style={{ alignItems: 'center' }}>
                      <dt>Danh mục</dt>
                      <dd
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                          margin: 0,
                        }}
                      >
                        <strong>{getCategoryLabel(data)}</strong>
                        <button
                          type="button"
                          className="ud-copy"
                          onClick={handleToggleReclassify}
                          disabled={actionLoading}
                          style={{
                            borderRadius: 9999,
                            padding: '3px 12px',
                            fontSize: 12,
                            color: activeInlineAction === 'reclassify' ? 'var(--forest)' : undefined,
                            borderColor: activeInlineAction === 'reclassify' ? 'var(--forest)' : undefined,
                            background: activeInlineAction === 'reclassify' ? 'var(--pale)' : '#fff',
                          }}
                        >
                          <span>
                            {activeInlineAction === 'reclassify' ? 'Đóng' : 'Phân loại lại'}
                          </span>
                        </button>
                      </dd>
                    </div>

                    {/* Form inline Phân loại lại ngay bên dưới dòng Danh mục */}
                    {activeInlineAction === 'reclassify' && (
                      <form
                        onSubmit={handleConfirmReclassify}
                        style={{
                          margin: '4px 0 10px',
                          padding: '14px 16px',
                          background: '#fafbf9',
                          border: '1px solid var(--line)',
                          borderLeft: '3px solid var(--forest)',
                          borderRadius: 6,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>
                            Chọn danh mục mới (hợp lệ theo vai trò {reporter.role})
                          </label>
                          <select
                            value={reclassifyCategory}
                            onChange={(e) => setReclassifyCategory(e.target.value)}
                            required
                            style={{
                              width: '100%',
                              padding: '7px 10px',
                              fontSize: 13,
                              borderRadius: 6,
                              border: '1px solid var(--line)',
                              background: '#fff',
                            }}
                          >
                            <option value="">-- Chọn danh mục --</option>
                            {validCategoriesForRole.map((cat) => (
                              <option
                                key={cat.value}
                                value={cat.value}
                                disabled={cat.value === data.category}
                              >
                                {cat.label} {cat.value === data.category ? '(Hiện tại)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>
                              Lý do phân loại lại (bắt buộc 10–500 ký tự)
                            </label>
                            <span
                              style={{
                                fontSize: 11.5,
                                color:
                                  (trimmedReclassifyReason.length > 0 && trimmedReclassifyReason.length < 10) ||
                                  trimmedReclassifyReason.length > 500
                                    ? 'var(--red)'
                                    : 'var(--muted)',
                              }}
                            >
                              {trimmedReclassifyReason.length}/500
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            maxLength={550}
                            value={reclassifyReason}
                            onChange={(e) => setReclassifyReason(e.target.value)}
                            placeholder="Nhập lý do phân loại lại danh mục (từ 10 đến 500 ký tự)..."
                            required
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              fontSize: 12.5,
                              borderRadius: 6,
                              border: '1px solid var(--line)',
                              fontFamily: 'inherit',
                              resize: 'vertical',
                              boxSizing: 'border-box',
                              background: '#fff',
                            }}
                          />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                          <button
                            type="button"
                            className="btn secondary sm"
                            onClick={() => setActiveInlineAction(null)}
                            disabled={actionLoading}
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            className="btn sm"
                            disabled={!isReclassifyValid || actionLoading}
                          >
                            {actionLoading ? 'Đang lưu...' : 'Lưu phân loại lại'}
                          </button>
                        </div>
                      </form>
                    )}

                    <Row label="Hàng chờ">
                      <span>{QUEUES[resolveReportQueue(data, routingRules)]?.label || data.queue || '—'}</span>
                    </Row>

                    <Row label="Mức độ ưu tiên">
                      <PriorityBadge priority={resolveReportPriority(data, routingRules)} />
                    </Row>

                    {/* Người phụ trách (Admin) + nút Nhận xử lý / Bỏ nhận / Chuyển giao - chỉ áp dụng cho ca không thuộc phạm vi chuyên môn */}
                    {!isClinicalScope && (
                      <>
                        <div className="ud-row" style={{ alignItems: 'center' }}>
                          <dt>Người phụ trách</dt>
                          <dd
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              flexWrap: 'wrap',
                              margin: 0,
                            }}
                          >
                            {assigneeName && assigneeName !== 'Chưa giao' ? (
                              <strong style={{ fontSize: 13, color: 'var(--ink)' }}>
                                {assigneeName}
                              </strong>
                            ) : (
                              <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                                Chưa giao
                              </span>
                            )}

                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              {!data.assigned_to ? (
                                <button
                                  type="button"
                                  className="ud-copy"
                                  onClick={handleClaim}
                                  disabled={actionLoading}
                                  style={{
                                    borderRadius: 9999,
                                    padding: '3px 12px',
                                    fontSize: 12,
                                    color: 'var(--forest)',
                                    borderColor: 'var(--forest)',
                                  }}
                                >
                                  <span>Nhận ca</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="ud-copy"
                                  onClick={handleUnassign}
                                  disabled={actionLoading}
                                  style={{
                                    borderRadius: 9999,
                                    padding: '3px 12px',
                                    fontSize: 12,
                                  }}
                                >
                                  <span>Bỏ nhận</span>
                                </button>
                              )}

                              <button
                                type="button"
                                className="ud-copy"
                                onClick={handleToggleReassign}
                                disabled={actionLoading}
                                style={{
                                  borderRadius: 9999,
                                  padding: '3px 12px',
                                  fontSize: 12,
                                  color: activeInlineAction === 'reassign' ? 'var(--forest)' : undefined,
                                  borderColor: activeInlineAction === 'reassign' ? 'var(--forest)' : undefined,
                                  background: activeInlineAction === 'reassign' ? 'var(--pale)' : '#fff',
                                }}
                              >
                                <span>
                                  {activeInlineAction === 'reassign' ? 'Đóng' : 'Chuyển giao'}
                                </span>
                              </button>
                            </div>
                          </dd>
                        </div>

                        {/* Form inline Chuyển giao ngay bên dưới dòng Người đang phụ trách */}
                        {activeInlineAction === 'reassign' && (
                          <form
                            onSubmit={handleConfirmReassign}
                            style={{
                              margin: '4px 0 10px',
                              padding: '14px 16px',
                              background: '#fafbf9',
                              border: '1px solid var(--line)',
                              borderLeft: '3px solid var(--forest)',
                              borderRadius: 6,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                              <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)' }}>
                                Chọn Quản trị viên nhận bàn giao
                              </label>
                              <select
                                value={selectedAdminId}
                                onChange={(e) => setSelectedAdminId(e.target.value)}
                                required
                                style={{
                                  width: '100%',
                                  padding: '7px 10px',
                                  fontSize: 13,
                                  borderRadius: 6,
                                  border: '1px solid var(--line)',
                                  background: '#fff',
                                }}
                              >
                                <option value="">-- Chọn Quản trị viên --</option>
                                {adminOptions.map((adm) => {
                                  const id = adm.id || adm.user_id || adm._id
                                  return (
                                    <option key={id} value={id}>
                                      {formatAdminLabel(adm)}
                                    </option>
                                  )
                                })}
                              </select>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                              <button
                                type="button"
                                className="btn secondary sm"
                                onClick={() => setActiveInlineAction(null)}
                                disabled={actionLoading}
                              >
                                Hủy
                              </button>
                              <button
                                type="submit"
                                className="btn sm"
                                disabled={!selectedAdminId.trim() || actionLoading}
                              >
                                {actionLoading ? 'Đang chuyển giao...' : 'Xác nhận chuyển giao'}
                              </button>
                            </div>
                          </form>
                        )}
                      </>
                    )}

                    {/* Người phụ trách (Dược sĩ) - hiển thị ngay tại Khối Phân luồng khi thuộc phạm vi chuyên môn */}
                    {showClinicalAssessment && (
                      <>
                        <div className="ud-row" style={{ alignItems: 'center' }}>
                          <dt>Người phụ trách</dt>
                          <dd
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              flexWrap: 'wrap',
                              margin: 0,
                            }}
                          >
                            {hasClinicalReviewer ? (
                              <span style={{ fontSize: 13, color: 'var(--ink)' }}>
                                {clinicalReviewerLabel}
                              </span>
                            ) : (
                              <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                                Chưa phân công
                              </span>
                            )}

                            {canAssignReviewer && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="ud-copy"
                                  onClick={() => handleToggleAssignReviewer('assign_reviewer_top')}
                                  disabled={actionLoading}
                                  style={{
                                    borderRadius: 9999,
                                    padding: '3px 12px',
                                    fontSize: 12,
                                    color:
                                      activeInlineAction === 'assign_reviewer_top' || !hasClinicalReviewer
                                        ? 'var(--forest)'
                                        : undefined,
                                    borderColor:
                                      activeInlineAction === 'assign_reviewer_top' || !hasClinicalReviewer
                                        ? 'var(--forest)'
                                        : undefined,
                                    background:
                                      activeInlineAction === 'assign_reviewer_top' ? 'var(--pale)' : '#fff',
                                  }}
                                >
                                  <span>
                                    {activeInlineAction === 'assign_reviewer_top'
                                      ? 'Đóng'
                                      : hasClinicalReviewer
                                        ? 'Đổi người thẩm định'
                                        : 'Phân công kiểm duyệt viên'}
                                  </span>
                                </button>

                                {hasClinicalReviewer && (
                                  <button
                                    type="button"
                                    className="ud-copy"
                                    onClick={handleUnassignReviewer}
                                    disabled={actionLoading}
                                    style={{
                                      borderRadius: 9999,
                                      padding: '3px 12px',
                                      fontSize: 12,
                                    }}
                                  >
                                    <span>Gỡ phân công</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </dd>
                        </div>

                        {canAssignReviewer && activeInlineAction === 'assign_reviewer_top' && (
                          <ReviewerAssignForm
                            reviewers={reviewers}
                            loadingReviewers={loadingReviewers}
                            selectedReviewerId={selectedReviewerId}
                            onChangeReviewerId={setSelectedReviewerId}
                            onConfirmAssign={handleConfirmAssignReviewer}
                            onCancel={() => handleToggleAssignReviewer('assign_reviewer_top')}
                            conflictIds={conflictIds}
                            actionLoading={actionLoading}
                            marginTop={4}
                            marginBottom={10}
                          />
                        )}
                      </>
                    )}

                    <Row label="Trạng thái hiện tại">
                      <span className={`ut-state ${currentStatusCfg.tone || ''}`}>
                        {currentStatusCfg.label}
                      </span>
                    </Row>
                  </dl>
                </section>

                {/* CỘT 2: NGƯỜI GỬI & ĐỐI TƯỢNG LIÊN QUAN */}
                <section className="ud-section">
                  <h3>Người gửi & Đối tượng</h3>
                  <dl className="ud-list">
                    <Row label="Người khiếu nại">
                      <strong>{reporter.fullName}</strong>
                    </Row>
                    <Row label="Số điện thoại">{reporter.phone}</Row>
                    <Row label="Email">{reporter.email}</Row>
                    <Row label="Vai trò người gửi">{reporter.role}</Row>
                    <Row label="Thời gian gửi">{formatDateTime(data.created_at)}</Row>
                    {(pharmacistName || data.target_pharmacist_id) && (
                      <Row label="Dược sĩ liên quan">
                        <strong style={{ color: 'var(--forest)' }}>
                          {pharmacistName || `DS (${String(data.target_pharmacist_id).slice(0, 8)})`}
                        </strong>
                      </Row>
                    )}
                    {(consultationTopic || data.topic === 'CONSULTATION') && (
                      <Row label="Phiên tư vấn">
                        <span>{consultationTopic || 'Tư vấn sử dụng thuốc'}</span>
                      </Row>
                    )}
                  </dl>
                </section>

              {/* KHỐI 3: NỘI DUNG PHẢN ÁNH */}
              <section className="ud-section">
                <h3 style={{ marginBottom: 10 }}>Nội dung phản ánh</h3>
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: 8,
                    background: '#fafbf9',
                    border: '1px solid var(--line)',
                    fontSize: 13.5,
                    lineHeight: 1.65,
                    color: 'var(--ink)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {data.reason || data.content || data.description || 'Không có nội dung phản ánh cụ thể.'}
                </div>
              </section>

              {/* KHỐI 4: ĐÁNH GIÁ CHUYÊN MÔN (UC-93, UC-94) */}
              {showClinicalAssessment && (
                <ClinicalAssessmentCard
                  assessment={clinicalAssessment}
                  userMap={mergedUserMap}
                  canAssignReviewer={canAssignReviewer}
                  assignOpen={activeInlineAction === 'assign_reviewer'}
                  onToggleAssign={handleToggleAssignReviewer}
                  onUnassignReviewer={handleUnassignReviewer}
                  reviewers={reviewers}
                  loadingReviewers={loadingReviewers}
                  selectedReviewerId={selectedReviewerId}
                  onChangeReviewerId={setSelectedReviewerId}
                  onConfirmAssign={handleConfirmAssignReviewer}
                  conflictIds={conflictIds}
                  actionLoading={actionLoading}
                />
              )}

              {/* KHỐI 5: LỊCH SỬ SỰ KIỆN ĐỊNH TUYẾN & PHÂN CÔNG */}
              <section className="ud-section">
                <h3 style={{ marginBottom: 10 }}>Lịch sử sự kiện ({events.length})</h3>
                {events.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
                    Chưa có lịch sử sự kiện định tuyến hoặc phân công.
                  </p>
                ) : (
                  <div
                    style={{
                      background: '#fafbf9',
                      border: '1px solid var(--line)',
                      borderRadius: 8,
                      padding: '2px 16px',
                    }}
                  >
                    {events.map((ev, idx) => {
                      const logMsg = getEventLogMessage(ev, mergedUserMap)
                      const timeStr = formatDateTime(ev.created_at || ev.createdAt)
                      const isLast = idx === events.length - 1

                      return (
                        <div
                          key={ev.id || idx}
                          style={{
                            padding: '11px 0',
                            borderBottom: isLast ? 'none' : '1px solid var(--line)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'baseline',
                              justifyContent: 'space-between',
                              gap: 16,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span style={{ fontSize: 13, color: 'var(--ink)', lineHeight: 1.55 }}>
                              {logMsg}
                            </span>
                            <span
                              style={{
                                fontSize: 12,
                                color: 'var(--muted)',
                                whiteSpace: 'nowrap',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {timeStr}
                            </span>
                          </div>

                          {(ev.reason || ev.note || ev.notes) && (
                            <div style={{ fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.5 }}>
                              Ghi chú: {ev.reason || ev.note || ev.notes}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              {/* KHỐI 7: PHÁN QUYẾT & PHẢN HỒI TỪ QUẢN TRỊ VIÊN */}
              <form id="report-action-form" onSubmit={handleSubmit} className="ud-section">
                <h3 style={{ margin: '0 0 12px', color: 'var(--forest)' }}>
                  Xử lý & Phản hồi từ Quản trị viên
                </h3>

                <div style={{ marginBottom: 14 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12.5,
                      fontWeight: 500,
                      color: 'var(--muted)',
                      marginBottom: 8,
                    }}
                  >
                    Trạng thái khiếu nại
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {[
                      { key: 'OPEN', label: 'Mới tiếp nhận' },
                      { key: 'IN_PROGRESS', label: 'Đang xử lý' },
                      { key: 'RESOLVED', label: 'Đã giải quyết' },
                    ].map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setNewStatus(st.key)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 6,
                          fontSize: 12.5,
                          fontWeight: newStatus === st.key ? 600 : 400,
                          border: `1px solid ${newStatus === st.key ? 'var(--forest)' : 'var(--line)'}`,
                          backgroundColor: newStatus === st.key ? '#f4f8f4' : '#ffffff',
                          color: newStatus === st.key ? 'var(--forest)' : 'var(--ink)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  {canRefund && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12.5 }}>
                      <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} />
                      Hoàn tiền phiên tư vấn cho người khiếu nại (hoàn toàn bộ, không huỷ được)
                    </label>
                  )}
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 500,
                      color: 'var(--muted)',
                      marginBottom: 6,
                    }}
                  >
                    Mẫu phản hồi nhanh
                  </label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {QUICK_TEMPLATES.map((tmpl) => (
                      <button
                        key={tmpl}
                        type="button"
                        onClick={() => handleApplyTemplate(tmpl)}
                        style={{
                          padding: '4px 10px',
                          fontSize: 12,
                          borderRadius: 4,
                          border: '1px solid var(--line)',
                          backgroundColor: '#f9fafb',
                          color: 'var(--ink)',
                          cursor: 'pointer',
                          transition: 'background-color 0.15s',
                        }}
                      >
                        + {tmpl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <label
                      htmlFor="admin-notes-textarea"
                      style={{
                        fontSize: 12.5,
                        fontWeight: 500,
                        color: 'var(--ink)',
                      }}
                    >
                      Nội dung ghi chú & phản hồi
                    </label>
                    <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {adminNotes.length} / 2000 ký tự
                    </span>
                  </div>
                  <textarea
                    id="admin-notes-textarea"
                    rows={4}
                    maxLength={2000}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Nhập kết quả xử lý, kết luận hoặc phản hồi cho người khiếu nại..."
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 6,
                      border: '1px solid var(--line)',
                      fontSize: 13,
                      lineHeight: 1.5,
                      resize: 'vertical',
                      boxSizing: 'border-box',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>
              </form>
            </div>
          )}

          {/* ════ TAB 2: BẰNG CHỨNG ĐÍNH KÈM ════ */}
          {activeTab === 'evidence' && (
            <section className="ud-section">
              <h3 style={{ margin: '0 0 12px' }}>
                Danh sách tin nhắn đính kèm ({attachments.length})
              </h3>

              {attachments.length === 0 ? (
                <div
                  style={{
                    padding: '36px 16px',
                    textAlign: 'center',
                    color: 'var(--muted)',
                    fontSize: 13,
                    border: '1px dashed var(--line)',
                    borderRadius: 6,
                  }}
                >
                  Không có tin nhắn đính kèm trong khiếu nại này.
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    maxHeight: 400,
                    overflowY: 'auto',
                    paddingRight: 4,
                  }}
                >
                  {attachments.map((msg, idx) => {
                    const isUser =
                      msg.sender_type === 'USER' ||
                      msg.sender_type === 'PATIENT' ||
                      msg.from === 'user' ||
                      msg.is_user
                    const senderName =
                      msg.sender_name || (isUser ? reporter.fullName : pharmacistName || 'Dược sĩ')
                    const senderRoleName = isUser ? reporter.role : 'Dược sĩ phụ trách'
                    const sendTime = msg.sent_at || msg.created_at || msg.time
                    const content = msg.content || msg.message || msg.text || ''

                    return (
                      <div
                        key={msg.id || idx}
                        style={{
                          padding: '12px 15px',
                          borderRadius: 6,
                          backgroundColor: isUser ? '#fbfcfb' : '#ffffff',
                          border: '1px solid var(--line)',
                          borderLeft: `3px solid ${isUser ? '#3b82f6' : 'var(--forest)'}`,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: 6,
                            fontSize: 12,
                          }}
                        >
                          <strong style={{ color: 'var(--ink)' }}>
                            {senderName}{' '}
                            <span style={{ fontWeight: 400, color: 'var(--muted)' }}>
                              · {senderRoleName}
                            </span>
                          </strong>
                          <span style={{ color: 'var(--muted)', fontSize: 11.5 }}>
                            {formatDateTime(sendTime)}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            color: 'var(--ink)',
                            lineHeight: 1.5,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {content}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )}

          {/* ════ TAB 3: GIAO DỊCH LIÊN QUAN ════ */}
          {activeTab === 'payments' && (
            <section className="ud-section">
              <h3 style={{ margin: '0 0 12px' }}>
                Giao dịch thanh toán liên quan ({payments.length})
              </h3>

              {payments.length === 0 ? (
                <div
                  style={{
                    padding: '36px 16px',
                    textAlign: 'center',
                    color: 'var(--muted)',
                    fontSize: 13,
                    border: '1px dashed var(--line)',
                    borderRadius: 6,
                  }}
                >
                  Không có giao dịch thanh toán liên quan cho khiếu nại này.
                </div>
              ) : (
                <div
                  className="table-wrap"
                  style={{
                    overflowX: 'auto',
                    border: '1px solid var(--line)',
                    borderRadius: 6,
                  }}
                >
                  <table style={{ width: '100%', fontSize: 12.5, margin: 0 }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '8px 12px' }}>MÃ GIAO DỊCH</th>
                        <th style={{ padding: '8px 12px' }}>SỐ TIỀN</th>
                        <th style={{ padding: '8px 12px' }}>CỔNG THANH TOÁN</th>
                        <th style={{ padding: '8px 12px' }}>TRẠNG THÁI</th>
                        <th style={{ padding: '8px 12px' }}>THỜI GIAN</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p, idx) => {
                        const pRef = p.reference || p.code || p.id || `GD-${idx + 1}`
                        const amount = p.amount_vnd ?? p.amount ?? 0
                        const gateway = p.gateway || p.payment_method || 'VNPAY'
                        const status = p.status || 'PAID'
                        const isPaid = status === 'PAID' || status === 'SUCCESS'

                        return (
                          <tr key={p.id || idx}>
                            <td style={{ padding: '9px 12px', fontWeight: 600 }}>
                              {pRef}
                            </td>
                            <td
                              style={{
                                padding: '9px 12px',
                                fontWeight: 600,
                                color: 'var(--forest)',
                              }}
                            >
                              {formatVnd(amount)}
                            </td>
                            <td style={{ padding: '9px 12px' }}>{gateway}</td>
                            <td style={{ padding: '9px 12px' }}>
                              <span className={`ud-state ${isPaid ? 'positive' : 'warn'}`}>
                                {isPaid ? 'Thành công' : 'Đang xử lý'}
                              </span>
                            </td>
                            <td style={{ padding: '9px 12px', color: 'var(--muted)' }}>
                              {formatDateTime(p.created_at || p.payment_time)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>

        {/* ── 4. MODAL FOOTER ── */}
        <footer
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fff',
          }}
        >
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            {activeTab !== 'general' && (
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--forest)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ← Quay lại Hồ sơ & Xử lý
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              disabled={submitting}
              style={{ padding: '7px 16px', fontSize: 13 }}
            >
              Đóng
            </button>

            <button
              type="button"
              className="btn"
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                padding: '7px 20px',
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {submitting ? (
                <>
                  <Loader2 style={{ width: 14, height: 14, animation: 'spin 1s linear infinite' }} />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <span>Cập nhật & Phản hồi</span>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
