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
} from '../../services/api'
import {
  TOPICS,
  STATUSES,
  PriorityBadge,
  formatDateTime,
  getReporterInfo,
  formatAssigneeLabel,
} from './ReportTable'
import CallRecordingsSection from './CallRecordingsSection'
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

  const typeKey = String(ev?.type || '').toUpperCase().trim()
  const actorLabel =
    ev?.actor?.full_name ||
    ev?.actor?.fullName ||
    ev?.actor?.name ||
    ev?.actor?.email ||
    (ev?.actor_id ? resolveAdminName(ev.actor_id, adminMap) : null) ||
    'Quản trị viên'

  if (typeKey === 'ROUTED') {
    const queueName = QUEUES[ev?.to_value]?.label || ev?.to_value || 'hàng chờ mặc định'
    return `Hệ thống tự động định tuyến ca vào hàng chờ: ${queueName}`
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

function ClinicalAssessmentCard({ assessment }) {
  const status = String(assessment?.status || '').toUpperCase().trim()
  const reviewerName =
    assessment?.reviewer?.full_name ||
    assessment?.reviewer?.fullName ||
    assessment?.reviewer_name ||
    'Dược sĩ kiểm duyệt'
  const reviewerEmail = assessment?.reviewer?.email || assessment?.reviewer_email || ''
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
        border: findingCfg.isDanger && status === 'COMPLETED' ? '1px solid #fecaca' : '1px solid var(--line)',
        background: '#ffffff',
        borderRadius: 10,
        padding: '16px 18px',
      }}
    >
      {/* ── Header của Card (Bắt buộc theo AC7) ── */}
      <div style={{ marginBottom: 14 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Stethoscope style={{ width: 16, height: 16, color: 'var(--forest)', flexShrink: 0 }} />
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--forest)' }}>
              Đánh giá chuyên môn
            </h3>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 10px',
              borderRadius: 9999,
              fontSize: 11.5,
              fontWeight: 600,
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              border: '1px solid #bfdbfe',
            }}
          >
            Chỉ mang tính tham vấn (Advisory only)
          </span>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: 12,
            color: 'var(--muted)',
            lineHeight: 1.5,
          }}
        >
          Kết luận của dược sĩ kiểm duyệt chỉ dùng để tham khảo chuyên môn. Mọi quyết định hoàn tiền và xử lý kỷ luật thuộc toàn quyền của Quản trị viên.
        </p>
      </div>

      {/* ── Trường hợp 1: clinical_assessment === null (Chưa có người nhận ca - AC9) ── */}
      {!assessment && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 6,
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
            Chưa có dược sĩ kiểm duyệt nào nhận thẩm định ca này.
          </div>
          <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
            Admin vẫn có thể trực tiếp ra quyết định xử lý/đóng ca mà không cần chờ đánh giá chuyên môn.
          </div>
        </div>
      )}

      {/* ── Trường hợp 2: clinical_assessment.status === "CLAIMED" (Đang thẩm định) ── */}
      {assessment && status === 'CLAIMED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 8,
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 13,
              color: '#1e293b',
            }}
          >
            <Clock style={{ width: 16, height: 16, color: 'var(--forest)', flexShrink: 0 }} />
            <span>
              Đang được thẩm định bởi <strong>{reviewerName}</strong> (nhận ca lúc{' '}
              <strong>{formatDateTime(assessment.created_at)}</strong>).
            </span>
          </div>

          {requestInfoNotes && (
            <div
              style={{
                padding: '12px 15px',
                borderRadius: 8,
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                borderLeft: '4px solid #f59e0b',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
              }}
            >
              <AlertTriangle
                style={{ width: 17, height: 17, color: '#d97706', flexShrink: 0, marginTop: 2 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#92400e', marginBottom: 4 }}>
                  Dược sĩ kiểm duyệt đề nghị Admin hỏi thêm thông tin
                </div>
                <div
                  style={{
                    fontSize: 13,
                    color: '#78350f',
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {requestInfoNotes}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Trường hợp 3: clinical_assessment.status === "COMPLETED" (Đã có kết quả thẩm định - AC4, AC5, AC7) ── */}
      {assessment && status !== 'CLAIMED' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--muted)' }}>
              Mức kết luận:
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '6px 14px',
                borderRadius: 9999,
                fontSize: 13,
                fontWeight: 700,
                backgroundColor: findingCfg.bg,
                color: findingCfg.color,
                border: `1px solid ${findingCfg.border}`,
              }}
            >
              <FindingIcon style={{ width: 15, height: 15, flexShrink: 0 }} />
              <span>{findingCfg.label}</span>
            </span>
          </div>

          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--muted)',
                marginBottom: 6,
              }}
            >
              Giải trình chuyên môn
            </div>
            <blockquote
              style={{
                margin: 0,
                padding: '12px 16px',
                borderRadius: 8,
                backgroundColor: '#f8faf9',
                border: '1px solid var(--line)',
                borderLeft: `4px solid ${findingCfg.isDanger ? '#dc2626' : 'var(--forest)'}`,
                fontSize: 13.5,
                lineHeight: 1.6,
                color: 'var(--ink)',
                whiteSpace: 'pre-wrap',
              }}
            >
              {rationale || 'Không có giải trình chi tiết.'}
            </blockquote>
          </div>

          {requestInfoNotes && (
            <div
              style={{
                padding: '12px 15px',
                borderRadius: 8,
                backgroundColor: '#fffbeb',
                border: '1px solid #fde68a',
                borderLeft: '4px solid #f59e0b',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
              }}
            >
              <AlertTriangle
                style={{ width: 17, height: 17, color: '#d97706', flexShrink: 0, marginTop: 2 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#92400e', marginBottom: 4 }}>
                  Dược sĩ kiểm duyệt đề nghị Admin hỏi thêm thông tin
                </div>
                <div
                  style={{
                    fontSize: 13,
                    color: '#78350f',
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {requestInfoNotes}
                </div>
              </div>
            </div>
          )}

          <div
            style={{
              paddingTop: 12,
              borderTop: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 12,
              color: 'var(--muted)',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div>
                Người thẩm định:{' '}
                <strong style={{ color: 'var(--ink)' }}>{reviewerName}</strong>
                {reviewerEmail ? ` (${reviewerEmail})` : ''}
              </div>
              <div>
                Nhận ca: <strong style={{ color: 'var(--ink)' }}>{formatDateTime(assessment.created_at)}</strong>
                {' · '}
                Hoàn thành:{' '}
                <strong style={{ color: 'var(--ink)' }}>{formatDateTime(assessment.completed_at)}</strong>
              </div>
            </div>

            {assessment.locked_at != null && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 9999,
                  fontSize: 11.5,
                  fontWeight: 600,
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  border: '1px solid #cbd5e1',
                }}
              >
                <Lock style={{ width: 12, height: 12, flexShrink: 0 }} />
                <span>Đã khóa sau phán quyết của Admin ({formatDateTime(assessment.locked_at)})</span>
              </span>
            )}
          </div>
        </div>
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

  // Inline panel states (Reassign & Reclassify)
  const [activeInlineAction, setActiveInlineAction] = useState(null) // 'reassign' | 'reclassify' | null
  const [localAdmins, setLocalAdmins] = useState([])
  const [selectedAdminId, setSelectedAdminId] = useState('')
  const [loadingAdmins, setLoadingAdmins] = useState(false)

  const [reclassifyCategory, setReclassifyCategory] = useState('')
  const [reclassifyReason, setReclassifyReason] = useState('')

  const admins = propAdminList.length > 0 ? propAdminList : localAdmins
  const adminOptions = useMemo(() => {
    const list = []
    const seen = new Set()

    const pushAdmin = (adm) => {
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

  const fetchDetail = async (silent = false) => {
    const reportId = report?.id || report?._id
    if (!reportId) return
    if (!silent) setLoadingDetail(true)
    try {
      const res = await getAdminReportDetail(reportId)
      const fullData = res?.data || res?.report || res || {}
      if (fullData && typeof fullData === 'object') {
        setDetail((prev) => ({ ...prev, ...fullData }))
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
  const clinicalAssessment = data.clinical_assessment ?? data.clinicalAssessment ?? null
  const showClinicalAssessment = data.topic === 'CONSULTATION' || clinicalAssessment != null
  const assigneeName = formatAssigneeLabel(data, mergedAdminMap)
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
                      <span>{QUEUES[resolveReportQueue(data)]?.label || data.queue || '—'}</span>
                    </Row>

                    <Row label="Mức độ ưu tiên">
                      <PriorityBadge priority={resolveReportPriority(data)} />
                    </Row>

                    {/* Người phụ trách + nút Nhận xử lý / Bỏ nhận / Chuyển giao */}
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
                <h3>Nội dung phản ánh của người dùng</h3>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 6,
                    backgroundColor: '#fafbf9',
                    border: '1px solid var(--line)',
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: 'var(--ink)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {data.reason || data.content || data.description || 'Không có nội dung phản ánh cụ thể.'}
                </div>
              </section>

              {/* KHỐI 3: ĐÁNH GIÁ CHUYÊN MÔN (UC-93, UC-94) */}
              {showClinicalAssessment && <ClinicalAssessmentCard assessment={clinicalAssessment} />}

              {/* KHỐI 4: LỊCH SỬ SỰ KIỆN ĐỊNH TUYẾN & PHÂN CÔNG (Message Log như ban đầu) */}
              <section className="ud-section">
                <h3>Lịch sử sự kiện định tuyến & phân công ({events.length})</h3>
                {events.length === 0 ? (
                  <div
                    style={{
                      padding: '12px 14px',
                      background: '#fafbf9',
                      border: '1px solid var(--line)',
                      borderRadius: 6,
                      fontSize: 12.5,
                      color: 'var(--muted)',
                    }}
                  >
                    Chưa có lịch sử sự kiện định tuyến hoặc phân công.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {events.map((ev, idx) => {
                      const logMsg = getEventLogMessage(ev, mergedAdminMap)
                      const timeStr = formatDateTime(ev.created_at || ev.createdAt)

                      return (
                        <div
                          key={ev.id || idx}
                          style={{
                            padding: '10px 14px',
                            background: '#fafbf9',
                            border: '1px solid var(--line)',
                            borderRadius: 6,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'baseline',
                              justifyContent: 'space-between',
                              gap: 10,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500, lineHeight: 1.4 }}>
                              {logMsg}
                            </span>
                            <span style={{ fontSize: 11.5, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                              {timeStr}
                            </span>
                          </div>

                          {(ev.reason || ev.note || ev.notes) && (
                            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                              <span style={{ fontWeight: 500, color: 'var(--ink)' }}>Lý do / Ghi chú:</span>{' '}
                              {ev.reason || ev.note || ev.notes}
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
              <CallRecordingsSection
                reportId={data.id || data._id}
                hasSession={Boolean(data.session_id || data.sessionId || data.session?.id)}
              />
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
