import { useState, useEffect, useMemo, useCallback, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ErrorStrip, StatusDot } from '../finance/financeUi'
import { PharmacyDialog } from '../pharmacy/PharmacyUi'
import {
  CheckCircle2, CreditCard, FileText, History, MessageSquare,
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
  STATUSES,
  PriorityBadge,
  formatDateTime,
  getReporterInfo,
  formatAssigneeLabel,
} from './ReportTable'
import {
  QUEUES,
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
import './ReportDetailModal.css'

function formatVnd(amount) {
  if (amount == null || isNaN(Number(amount))) return '—'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount))
}

const REPORT_TABS = [
  { id: 'general', label: 'Hồ sơ và xử lý', icon: FileText },
  { id: 'evidence', label: 'Bằng chứng', icon: MessageSquare },
  { id: 'payments', label: 'Thanh toán', icon: CreditCard },
  { id: 'history', label: 'Lịch sử', icon: History },
]

function DetailField({ label, children }) {
  return <div className="report-detail-field"><dt>{label}</dt><dd>{children}</dd></div>
}

function InlineFormActions({ onCancel, disabled, busy, label }) {
  return (
    <div className="report-detail-actions">
      <button type="button" className="btn secondary" disabled={busy} onClick={onCancel}>Hủy</button>
      <button type="submit" className="btn" disabled={disabled || busy}>{busy ? 'Đang lưu…' : label}</button>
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

function getEventLogMessage(ev, adminMap = {}) {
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
  'Khiếu nại không hợp lệ',
]

const CLINICAL_FINDINGS = {
  APPROPRIATE: 'Tư vấn phù hợp chuyên môn',
  MINOR_ISSUE: 'Có sơ suất nhỏ',
  INAPPROPRIATE: 'Tư vấn chưa phù hợp',
  UNSAFE: 'Không an toàn',
  INSUFFICIENT_EVIDENCE: 'Chưa đủ bằng chứng kết luận',
}

function reviewerOptionId(reviewer) {
  return String(reviewer.user_id || reviewer.id || reviewer.users?.id || reviewer._id || '')
}

function formatReviewerOptionLabel(reviewer) {
  const name = reviewer.users?.full_name || reviewer.full_name || reviewer.name || 'Dược sĩ'
  const extra = reviewer.workplace || reviewer.users?.email || reviewer.email
  return extra ? `${name} · ${extra}` : name
}

export default function ReportDetailModal({ open = false, report, ...props }) {
  if (!open || !report) return null
  return <ReportDetail key={report.id || report._id || report.reference} report={report} {...props} />
}

function ReportDetail({
  report,
  onClose,
  onUpdated,
  adminList: propAdminList = [],
  adminMap: propAdminMap = {},
  userMap: propUserMap = {},
  routingRules = null,
}) {
  const [activeTab, setActiveTab] = useState('general')
  const [detail, setDetail] = useState(report)
  const [loadingDetail, setLoadingDetail] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const bodyRef = useRef(null)
  const requestVersion = useRef(0)
  const tabsId = useId()
  const reportId = report.id || report._id
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  // Form states
  const [newStatus, setNewStatus] = useState(report.status || 'OPEN')
  const [refund, setRefund] = useState(false)
  const [adminNotes, setAdminNotes] = useState(report.admin_notes || report.adminNotes || '')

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

  const fetchDetail = useCallback((silent = false, options = {}) => {
    if (!reportId) return
    const version = ++requestVersion.current
    return getAdminReportDetail(reportId)
      .then((res) => {
        if (version !== requestVersion.current) return
        const fresh = res?.data || res?.report || res || {}
        setDetail((previous) => {
          const next = { ...previous, ...fresh }
          if (options.preserveAssignedReviewerIfMissing && !extractClinicalAssessment(fresh)) {
            next.clinical_assessment = previous.clinical_assessment
          }
          return next
        })
        if (!silent) {
          setNewStatus(fresh.status || 'OPEN')
          setAdminNotes(fresh.admin_notes ?? fresh.adminNotes ?? '')
        }
        setLoadFailed(false)
      })
      .catch((error) => {
        if (version !== requestVersion.current) return
        setLoadFailed(true)
        setErrorMsg(error.message || 'Không tải được chi tiết khiếu nại.')
      })
      .finally(() => {
        if (version === requestVersion.current) setLoadingDetail(false)
      })
  }, [reportId])

  useEffect(() => {
    fetchDetail()
    return () => { requestVersion.current += 1 }
  }, [fetchDetail])

  function reloadDetail() {
    setErrorMsg(null)
    setLoadingDetail(true)
    fetchDetail(true)
  }

  function selectTab(id) {
    setActiveTab(id)
    bodyRef.current?.scrollTo({ top: 0 })
  }

  function handleTabKeys(event, index) {
    const last = REPORT_TABS.length - 1
    const nextIndex = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    }[event.key]
    if (nextIndex === undefined) return
    event.preventDefault()
    event.currentTarget.parentElement.children[nextIndex].focus()
    selectTab(REPORT_TABS[nextIndex].id)
  }

  const data = detail
  const reporter = getReporterInfo(data)
  const currentStatus = data.status === 'DISMISSED' ? { label: 'Đã bác bỏ', tone: 'neutral' }
    : STATUSES[data.status] || { label: data.status || 'Chưa rõ', tone: 'neutral' }
  const consultation = data.consultation || data.consultation_session || data.session
  const pharmacistName = consultation?.pharmacist?.full_name || consultation?.pharmacist_name
    || data.pharmacist_name || data.pharmacist?.full_name || data.target_pharmacist_name
  const consultationTopic = consultation?.topic || consultation?.title || consultation?.reason
  const refundablePayment = data.refundable_payment
  const canRefund = Boolean(refundablePayment) && newStatus === 'RESOLVED'
  const attachments = Array.isArray(data.attachments) ? data.attachments : []
  const payments = Array.isArray(data.related_payments) ? data.related_payments : Array.isArray(data.payments) ? data.payments : []
  const clinicalAssessment = extractClinicalAssessment(data)
  const isClinicalScope = data.requires_clinical_review ?? isClinicalReportScope(data, routingRules)
  const assessmentStatus = String(clinicalAssessment?.status || '').toUpperCase().trim()
  const clinicalComplete = assessmentStatus === 'COMPLETED'
  const closed = ['RESOLVED', 'DISMISSED'].includes(data.status)
  const hasReviewResult = clinicalComplete || Boolean(clinicalAssessment?.finding || clinicalAssessment?.completed_at)
  const canAssignReviewer = isClinicalScope && !closed && !hasReviewResult
  const ownerBlocked = loadFailed ? 'Cần tải lại chi tiết ca trước khi xử lý.'
    : loadingDetail ? 'Đang tải chi tiết khiếu nại.'
    : !data.viewer_id || !data.updated_at ? 'Chưa tải được quyền xử lý ca.'
    : !data.assigned_to ? 'Hãy nhận ca hoặc chuyển giao cho Admin khác.'
    : data.assigned_to !== data.viewer_id ? 'Ca đang do Admin khác phụ trách.' : ''
  const decisionBlocked = ownerBlocked || closed || (newStatus === 'RESOLVED' && (
    (isClinicalScope && !clinicalComplete) || !adminNotes.trim()
  ))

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
  const events = Array.isArray(data.events) ? [...data.events].reverse() : []

  // ── ACTION 1: Nhận xử lý ca (Claim - Atomic) ──
  const handleClaim = async () => {
    const reportId = data.id || data._id
    setActionLoading(true)
    setErrorMsg(null)
    try {
      const res = await claimAdminReport(reportId)
      const updated = res?.data || res?.report || res || {}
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
    try {
      const res = await unassignAdminReport(reportId)
      const updated = res?.data || res?.report || res || {}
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
    try {
      const res = await reassignAdminReport(reportId, targetAssignee)
      const updated = res?.data || res?.report || res || {}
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
  const handleToggleAssignReviewer = async () => {
    const targetKey = 'assign_reviewer'
    setErrorMsg(null)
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
    try {
      const res = await unassignReportReviewer(reportId)
      const updated = res?.data || res?.report || res || {}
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
    try {
      const res = await reclassifyAdminReport(reportId, {
        category: reclassifyCategory,
        reason: trimmedReclassifyReason,
      })
      const updated = res?.data || res?.report || res || {}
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
    if (decisionBlocked || submitting || actionLoading) return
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
        expectedUpdatedAt: data.updated_at,
      }
      const res = await updateAdminReport(reportId, payload)
      const updatedData = res?.data || res?.report || res || { ...data, ...payload }

      if (onUpdated) {
        onUpdated(
          updatedData,
          payload.refund
            ? 'Đã chốt khiếu nại và tạo lệnh hoàn tiền.'
            : `Đã cập nhật khiếu nại sang trạng thái "${STATUSES[newStatus]?.label || newStatus}".`
        )
      }
      onClose()
    } catch (err) {
      setErrorMsg(err.message || 'Cập nhật khiếu nại không thành công. Vui lòng thử lại.')
      if (err.status === 409) setLoadFailed(true)
    } finally {
      setSubmitting(false)
    }
  }

  const caseBusy = actionLoading || submitting
  const actionsUnavailable = caseBusy || loadingDetail || loadFailed
  const tabCounts = { evidence: attachments.length, payments: payments.length }
  const decisionActor = resolveAdminName(data.decision_by, mergedAdminMap)
  const decisionNotes = data.admin_notes || data.adminNotes
  const clinicalFinding = CLINICAL_FINDINGS[clinicalAssessment?.finding] || clinicalAssessment?.finding
  const effectiveAdmins = adminOptions.filter((admin) => (admin.id || admin.user_id || admin._id) !== data.assigned_to)
  const reviewerCandidates = reviewers.filter((reviewer) => reviewerOptionId(reviewer))
  const cancelInline = () => setActiveInlineAction(null)

  return (
    <PharmacyDialog
      title={data.reference ? `Khiếu nại #${data.reference}` : 'Chi tiết khiếu nại'}
      status={<span className={`ut-state ${currentStatus.tone}`}>{currentStatus.label}</span>}
      onClose={onClose}
      busy={caseBusy}
      bodyRef={bodyRef}
      className="report-detail-dialog"
      navigation={
        <div className="report-detail-tabs" role="tablist" aria-label="Chi tiết khiếu nại">
          {REPORT_TABS.map(({ id, label, icon: Icon }, index) => (
            <button
              key={id}
              type="button"
              id={`${tabsId}-tab-${id}`}
              role="tab"
              aria-selected={activeTab === id}
              aria-controls={`${tabsId}-panel-${id}`}
              tabIndex={activeTab === id ? 0 : -1}
              onClick={() => selectTab(id)}
              onKeyDown={(event) => handleTabKeys(event, index)}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {tabCounts[id] > 0 && <span className="report-detail-count">{tabCounts[id]}</span>}
            </button>
          ))}
        </div>
      }
    >
      {loadingDetail && <p role="status" className="report-detail-loading">Đang tải chi tiết khiếu nại…</p>}
      <ErrorStrip error={errorMsg} onRetry={loadFailed ? reloadDetail : undefined} />

      <section role="tabpanel" tabIndex={0} id={`${tabsId}-panel-general`} aria-labelledby={`${tabsId}-tab-general`} hidden={activeTab !== 'general'}>
        <div className="report-detail-workspace">
          <div className="report-detail-stack">
            <section className="report-detail-card">
              <h3>Nội dung khiếu nại</h3>
              <p className="report-detail-copy">{data.reason || data.content || data.description || 'Chưa có nội dung khiếu nại.'}</p>
              <div className="report-detail-case-meta">
                <h4>Thông tin hồ sơ</h4>
                <dl className="report-detail-metadata">
                  <DetailField label="Người gửi">
                    <strong>{reporter.fullName}</strong>
                    <span className="report-detail-muted">{reporter.role}</span>
                  </DetailField>
                  {(reporter.email || reporter.phone) && (
                    <DetailField label="Liên hệ">
                      {reporter.email && <a href={`mailto:${reporter.email}`}>{reporter.email}</a>}
                      {reporter.phone && <a href={`tel:${reporter.phone}`}>{reporter.phone}</a>}
                    </DetailField>
                  )}
                  {data.created_at && <DetailField label="Thời gian gửi">{formatDateTime(data.created_at)}</DetailField>}
                  {(pharmacistName || data.target_pharmacist_id) && (
                    <DetailField label="Dược sĩ liên quan">{pharmacistName || `Dược sĩ (${String(data.target_pharmacist_id).slice(0, 8)})`}</DetailField>
                  )}
                  {data.order_id
                    ? <DetailField label="Đơn thuốc"><Link to={`/orders?order=${data.order_id}`}>Mở đơn thuốc</Link></DetailField>
                    : consultationTopic && <DetailField label="Phiên tư vấn">{consultationTopic}</DetailField>}
                </dl>
              </div>
            </section>

            <section className="report-detail-card">
              <div className="report-detail-section-head">
                <h3>Phân luồng</h3>
                {!closed && (
                  <button type="button" className="btn secondary" disabled={actionsUnavailable} onClick={handleToggleReclassify}
                    aria-expanded={activeInlineAction === 'reclassify'}>
                    Phân loại lại
                  </button>
                )}
              </div>
              <dl className="report-detail-metadata report-detail-routing">
                <DetailField label="Danh mục">{getCategoryLabel(data)}</DetailField>
                <DetailField label="Hàng chờ">{QUEUES[resolveReportQueue(data, routingRules)]?.label || data.queue || '—'}</DetailField>
                <DetailField label="Ưu tiên"><PriorityBadge priority={resolveReportPriority(data, routingRules)} /></DetailField>
              </dl>
              {activeInlineAction === 'reclassify' && !closed && (
                <form className="report-detail-inline-form" onSubmit={handleConfirmReclassify}>
                  <label className="report-detail-control">
                    Danh mục mới
                    <select value={reclassifyCategory === data.category ? '' : reclassifyCategory} onChange={(event) => setReclassifyCategory(event.target.value)} required>
                      <option value="">Chọn danh mục</option>
                      {validCategoriesForRole.filter((category) => category.value !== data.category)
                        .map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
                    </select>
                  </label>
                  <label className="report-detail-control">
                    Lý do phân loại lại (10–500 ký tự)
                    <textarea value={reclassifyReason} onChange={(event) => setReclassifyReason(event.target.value)} rows={2} maxLength={500} required />
                  </label>
                  <InlineFormActions onCancel={cancelInline} disabled={!isReclassifyValid} busy={caseBusy} label="Lưu phân loại" />
                </form>
              )}
            </section>

          </div>

          <div className="report-detail-stack">
            <section className="report-detail-card">
              <div className="report-detail-section-head">
                <h3>Admin phụ trách</h3>
                {!closed && (
                  <div className="report-detail-actions">
                    {!data.assigned_to && <button type="button" className="btn" disabled={actionsUnavailable} onClick={handleClaim}>Nhận ca</button>}
                    {data.assigned_to && data.assigned_to === data.viewer_id && (
                      <button type="button" className="btn secondary" disabled={actionsUnavailable} onClick={handleUnassign}>Bỏ nhận</button>
                    )}
                    <button type="button" className="btn secondary" disabled={actionsUnavailable} onClick={handleToggleReassign}
                      aria-expanded={activeInlineAction === 'reassign'}>
                      {data.assigned_to ? 'Chuyển giao' : 'Phân công Admin'}
                    </button>
                  </div>
                )}
              </div>
              <p className="report-detail-assignee">{data.assigned_to ? assigneeName : 'Chưa có người phụ trách'}</p>
              {isClinicalScope && !closed && (
                <p className="report-detail-owner-note">
                  Dược sĩ thẩm định nội dung chuyên môn. Admin phụ trách theo dõi ca, phản hồi người gửi và chốt phương án sau thẩm định.
                </p>
              )}
              {activeInlineAction === 'reassign' && !closed && (
                <form className="report-detail-inline-form" onSubmit={handleConfirmReassign}>
                  <label className="report-detail-control">
                    Admin nhận ca
                    <select value={selectedAdminId} onChange={(event) => setSelectedAdminId(event.target.value)} required disabled={loadingAdmins || caseBusy}>
                      <option value="">{loadingAdmins ? 'Đang tải danh sách…' : 'Chọn Admin'}</option>
                      {effectiveAdmins.map((admin) => {
                        const id = admin.id || admin.user_id || admin._id
                        return <option key={id} value={id}>{formatAdminLabel(admin)}</option>
                      })}
                    </select>
                  </label>
                  <InlineFormActions onCancel={cancelInline} disabled={!selectedAdminId || loadingAdmins} busy={caseBusy} label="Xác nhận phân công" />
                </form>
              )}
            </section>

            {(isClinicalScope || clinicalAssessment) && (
              <section className="report-detail-card">
                <div className="report-detail-section-head">
                  <h3>Thẩm định chuyên môn</h3>
                  {canAssignReviewer && (
                    <div className="report-detail-actions">
                      <button type="button" className="btn secondary" disabled={actionsUnavailable} onClick={handleToggleAssignReviewer}
                        aria-expanded={activeInlineAction === 'assign_reviewer'}>
                        {clinicalReviewerLabel ? 'Đổi dược sĩ' : 'Phân công dược sĩ'}
                      </button>
                      {clinicalReviewerLabel && (
                        <button type="button" className="btn secondary" disabled={actionsUnavailable} onClick={handleUnassignReviewer}>Gỡ phân công</button>
                      )}
                    </div>
                  )}
                </div>
                {clinicalReviewerLabel ? (
                  <dl className="report-detail-metadata">
                    <DetailField label="Dược sĩ kiểm duyệt">
                      {clinicalReviewerLabel}
                      <span className="report-detail-muted">
                        {clinicalComplete ? 'Đã thẩm định' : assessmentStatus === 'CLAIMED' ? 'Đang thẩm định' : 'Đã phân công'}
                      </span>
                    </DetailField>
                    {clinicalAssessment?.created_at && (
                      <DetailField label="Bắt đầu thẩm định">{formatDateTime(clinicalAssessment.created_at)}</DetailField>
                    )}
                  </dl>
                ) : <p className="report-detail-muted">Chưa có dược sĩ thẩm định.</p>}
                {hasReviewResult && (
                  <div className="report-detail-review">
                    <strong className={clinicalAssessment?.finding === 'UNSAFE' ? 'report-detail-danger' : ''}>{clinicalFinding || 'Đã có kết luận'}</strong>
                    {clinicalAssessment?.rationale && <p className="report-detail-copy">{clinicalAssessment.rationale}</p>}
                    {clinicalAssessment?.completed_at && (
                      <p className="report-detail-muted">Hoàn thành {formatDateTime(clinicalAssessment.completed_at)}</p>
                    )}
                    {clinicalAssessment?.locked_at && (
                      <p className="report-detail-muted">Đã khóa {formatDateTime(clinicalAssessment.locked_at)}</p>
                    )}
                  </div>
                )}
                {clinicalAssessment?.request_info_notes && (
                  <div className="report-detail-review"><strong>Yêu cầu bổ sung thông tin</strong><p className="report-detail-copy">{clinicalAssessment.request_info_notes}</p></div>
                )}
                {canAssignReviewer && activeInlineAction === 'assign_reviewer' && (
                  <form className="report-detail-inline-form" onSubmit={handleConfirmAssignReviewer}>
                    <label className="report-detail-control">
                      Dược sĩ kiểm duyệt
                      <select value={selectedReviewerId} onChange={(event) => setSelectedReviewerId(event.target.value)}
                        required disabled={loadingReviewers || caseBusy}>
                        <option value="">{loadingReviewers ? 'Đang tải danh sách…' : 'Chọn dược sĩ'}</option>
                        {reviewerCandidates.map((reviewer) => {
                          const id = reviewerOptionId(reviewer)
                          const hasConflict = [id, reviewer.id, reviewer.users?.id].some((value) => conflictIds.has(String(value)))
                          return (
                            <option key={id} value={id} disabled={hasConflict}>
                              {formatReviewerOptionLabel(reviewer)}{hasConflict ? ' · Có xung đột lợi ích' : ''}
                            </option>
                          )
                        })}
                      </select>
                    </label>
                    {!loadingReviewers && reviewerCandidates.length === 0 && <p className="report-detail-muted">Chưa có dược sĩ kiểm duyệt khả dụng.</p>}
                    <InlineFormActions onCancel={cancelInline} disabled={!selectedReviewerId || loadingReviewers || !reviewerCandidates.length}
                      busy={caseBusy} label="Xác nhận phân công" />
                  </form>
                )}
              </section>
            )}

            <section className="report-detail-card">
              <h3>{closed ? 'Kết quả xử lý' : 'Kết luận và phản hồi'}</h3>
              {closed ? (
                <>
                  {data.decision_at && <p className="report-detail-muted">{[decisionActor, formatDateTime(data.decision_at)].filter(Boolean).join(' · ')}</p>}
                  <p className="report-detail-copy">{decisionNotes || 'Chưa có nội dung phản hồi.'}</p>
                </>
              ) : ownerBlocked ? (
                <p className="report-detail-notice" role="status">{ownerBlocked}</p>
              ) : (
                <form className="report-detail-form" onSubmit={handleSubmit}>
                  <label className="report-detail-control">
                    Trạng thái sau khi lưu
                    <select value={newStatus} onChange={(event) => setNewStatus(event.target.value)} disabled={caseBusy}>
                      {Object.entries(STATUSES).map(([status, config]) => <option key={status} value={status}>{config.label}</option>)}
                    </select>
                  </label>
                  {newStatus === 'RESOLVED' && isClinicalScope && !clinicalComplete && (
                    <p className="report-detail-notice" role="status">Đang chờ dược sĩ hoàn tất thẩm định.</p>
                  )}
                  {canRefund && (
                    <label className="report-detail-checkbox">
                      <input type="checkbox" checked={refund} onChange={(event) => setRefund(event.target.checked)} disabled={caseBusy} />
                      Hoàn toàn bộ {data.order_id ? 'tiền đơn thuốc' : 'phí tư vấn'} ({formatVnd(refundablePayment.amount)})
                    </label>
                  )}
                  <label className="report-detail-control">
                    <span className="report-detail-field-heading">Nội dung phản hồi <span>{adminNotes.length}/2000</span></span>
                    <textarea rows={4} maxLength={2000} value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)}
                      placeholder={newStatus === 'RESOLVED' ? 'Nhập kết luận để chốt khiếu nại' : 'Nhập phản hồi cho người gửi'}
                      disabled={caseBusy} required={newStatus === 'RESOLVED'} />
                  </label>
                  <details className="report-detail-templates">
                    <summary>Mẫu phản hồi</summary>
                    <div className="report-detail-actions">
                      {QUICK_TEMPLATES.map((template) => (
                        <button type="button" key={template} className="btn secondary" disabled={caseBusy} onClick={() => handleApplyTemplate(template)}>{template}</button>
                      ))}
                    </div>
                  </details>
                  <div className="report-detail-form-footer">
                    <button type="submit" className="btn" disabled={caseBusy || Boolean(decisionBlocked)}>
                      {submitting ? 'Đang lưu…' : newStatus === 'RESOLVED' ? 'Chốt kết quả' : 'Lưu phản hồi'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        </div>
      </section>

      <section role="tabpanel" tabIndex={0} id={`${tabsId}-panel-evidence`} aria-labelledby={`${tabsId}-tab-evidence`} hidden={activeTab !== 'evidence'}>
        {!loadingDetail && !loadFailed && !attachments.length && (
          <p className="report-detail-empty">Khiếu nại này chưa có tin nhắn đính kèm.</p>
        )}
        {attachments.length > 0 && (
          <ol className="report-detail-evidence" aria-label="Tin nhắn đính kèm">
            {attachments.map((message, index) => {
              const senderKind = String(message.sender_type || message.sender_role || message.from || '').toUpperCase()
              const fromUser = ['USER', 'PATIENT', 'CUSTOMER'].includes(senderKind) || message.is_user
              const sender = message.sender_name || (fromUser ? reporter.fullName : pharmacistName || 'Dược sĩ')
              const sentAt = message.sent_at || message.created_at || message.time
              return (
                <li className={`report-detail-card report-detail-evidence-item ${fromUser ? 'from-user' : ''}`} key={message.id || index}>
                  <div className="report-detail-event-head">
                    <strong>{sender}</strong>
                    {sentAt && <time dateTime={sentAt}>{formatDateTime(sentAt)}</time>}
                  </div>
                  <p className="report-detail-copy">{message.content || message.message || message.text || 'Tin nhắn không có nội dung văn bản.'}</p>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      <section role="tabpanel" tabIndex={0} id={`${tabsId}-panel-payments`} aria-labelledby={`${tabsId}-tab-payments`} hidden={activeTab !== 'payments'}>
        {!loadingDetail && !loadFailed && !payments.length && <p className="report-detail-empty">Khiếu nại này chưa có giao dịch liên quan.</p>}
        {payments.length > 0 && (
          <div className="report-detail-table" role="region" aria-label="Giao dịch liên quan" tabIndex={0}>
            <table>
              <thead><tr>{['Mã giao dịch', 'Số tiền', 'Cổng thanh toán', 'Trạng thái', 'Thời gian'].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead>
              <tbody>
                {payments.map((payment, index) => (
                  <tr key={payment.id || index}>
                    <td><strong>{payment.reference || payment.code || payment.id || '—'}</strong></td>
                    <td>{formatVnd(payment.amount_vnd ?? payment.amount)}</td>
                    <td>{payment.gateway || payment.payment_method || '—'}</td>
                    <td>
                      <StatusDot value={payment.status} />
                      {payment.refund_escalated_at && payment.status === 'REFUND_PENDING' && <div className="report-detail-danger">Hoàn tiền lỗi</div>}
                    </td>
                    <td>{formatDateTime(payment.created_at || payment.payment_time)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section role="tabpanel" tabIndex={0} id={`${tabsId}-panel-history`} aria-labelledby={`${tabsId}-tab-history`} hidden={activeTab !== 'history'}>
        {!loadingDetail && !loadFailed && !events.length && !data.decision_at && <p className="report-detail-empty">Chưa có hoạt động xử lý.</p>}
        {(events.length > 0 || data.decision_at) && (
          <ol className="report-detail-history" aria-label="Lịch sử xử lý">
            {data.decision_at && (
              <li>
                <div className="report-detail-event-head">
                  <strong><CheckCircle2 aria-hidden="true" /> {decisionActor ? `${decisionActor} đã chốt khiếu nại` : 'Đã chốt khiếu nại'}</strong>
                  <time dateTime={data.decision_at}>{formatDateTime(data.decision_at)}</time>
                </div>
              </li>
            )}
            {events.map((event, index) => {
              const createdAt = event.created_at || event.createdAt
              const note = event.reason || event.note || event.notes
              return (
                <li key={event.id || index}>
                  <div className="report-detail-event-head">
                    <strong>{getEventLogMessage(event, mergedUserMap)}</strong>
                    {createdAt && <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>}
                  </div>
                  {note && <p className="report-detail-copy report-detail-muted">{note}</p>}
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </PharmacyDialog>
  )
}
