import { useState, useEffect } from 'react'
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
import { getAdminReportDetail, updateAdminReport } from '../../services/api'
import {
  TOPICS,
  STATUSES,
  PriorityBadge,
  formatDateTime,
  getReporterInfo,
} from './ReportTable'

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
          {/* Mức kết luận (finding) — Badge lớn, rõ nét */}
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

          {/* Giải trình chuyên môn (rationale) */}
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

          {/* Đề nghị hỏi thêm (request_info_notes) nếu có dữ liệu */}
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

          {/* Thông tin kiểm toán (Audit Footer) */}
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
 * Modal chi tiết khiếu nại phân chia theo các Tab trực quan:
 * - Tab 1: Thông tin khiếu nại (Người gửi, phiên tư vấn, nội dung phản ánh)
 * - Tab 2: Bằng chứng đính kèm (Tin nhắn snapshot)
 * - Tab 3: Giao dịch liên quan (Đối soát thanh toán)
 * - Tab 4: Xử lý & Phản hồi (Cập nhật trạng thái & ghi chú admin)
 */
export default function ReportDetailModal({
  open = false,
  report = null,
  onClose,
  onUpdated,
}) {
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'evidence' | 'payments' | 'action'
  const [detail, setDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  // Form states
  const [newStatus, setNewStatus] = useState('OPEN')
  const [adminNotes, setAdminNotes] = useState('')

  useEffect(() => {
    if (!open || !report) {
      setDetail(null)
      setErrorMsg(null)
      setActiveTab('general')
      return
    }

    setDetail(report)
    setNewStatus(report.status || 'OPEN')
    setAdminNotes(report.admin_notes || report.adminNotes || '')
    setErrorMsg(null)
    setActiveTab('general')

    const fetchDetail = async () => {
      const reportId = report.id || report._id
      if (!reportId) return
      setLoadingDetail(true)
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
        setLoadingDetail(false)
      }
    }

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

  // Đính kèm & Giao dịch
  const attachments = Array.isArray(data.attachments) ? data.attachments : []
  const payments = Array.isArray(data.related_payments)
    ? data.related_payments
    : Array.isArray(data.payments)
    ? data.payments
    : []
  const clinicalAssessment = data.clinical_assessment ?? data.clinicalAssessment ?? null
  const showClinicalAssessment = data.topic === 'CONSULTATION' || clinicalAssessment != null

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
      }
      const res = await updateAdminReport(reportId, payload)
      const updatedData = res?.data || res?.report || res || { ...data, ...payload }

      if (onUpdated) {
        onUpdated(
          updatedData,
          `Đã cập nhật khiếu nại sang trạng thái "${STATUSES[newStatus]?.label || newStatus}".`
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
          width: 'min(880px, 100%)',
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
        <div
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
              Hồ sơ khiếu nại
            </h2>
            <span className={`ud-state ${statusToneMap[data.status] || 'warn'}`} style={{ fontSize: 12 }}>
              {currentStatusCfg.label}
            </span>
            <PriorityBadge priority={data.priority || 'NORMAL'} />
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
        </div>

        {/* ── 2. THANH TAB ĐIỀU HƯỚNG (3 TAB TRỰC QUAN · KHÔNG CHIA CẮT LUỒNG XỬ LÝ) ── */}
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

        {/* ── 3. MODAL CONTENT THEO TỪNG TAB ── */}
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
            <div
              style={{
                padding: '10px 14px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                borderRadius: 6,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <AlertCircle style={{ width: 15, height: 15, flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ════ TAB 1: HỒ SƠ KHIẾU NẠI, ĐÁNH GIÁ CHUYÊN MÔN & RA PHÁN QUYẾT ════ */}
          {activeTab === 'general' && (
            <>
              <div className="ud-general">
                <section className="ud-section">
                  <h3>Người khiếu nại</h3>
                  <dl className="ud-list">
                    <Row label="Họ và tên">{reporter.fullName}</Row>
                    <Row label="Số điện thoại">{reporter.phone}</Row>
                    <Row label="Email">{reporter.email}</Row>
                    <Row label="Vai trò">{reporter.role}</Row>
                    <Row label="Thời gian gửi">{formatDateTime(data.created_at)}</Row>
                  </dl>
                </section>

                <section className="ud-section">
                  <h3>
                    {data.topic === 'CONSULTATION' || pharmacistName
                      ? 'Phiên tư vấn liên quan'
                      : 'Chi tiết tiếp nhận'}
                  </h3>
                  <dl className="ud-list">
                    {data.topic === 'CONSULTATION' || pharmacistName ? (
                      <>
                        <Row label="Dược sĩ phụ trách">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span>{pharmacistName || 'Đang cập nhật'}</span>
                            {isPharmacistFlagged && (
                              <span
                                className="status-pill warn"
                                style={{ fontSize: 11, padding: '2px 8px', fontWeight: 600 }}
                                title="Dược sĩ này đang có cờ cảnh báo khiếu nại"
                              >
                                Cần chú ý
                              </span>
                            )}
                          </div>
                        </Row>
                        <Row label="Chủ đề tư vấn">{consultationTopic || 'Tư vấn sử dụng thuốc'}</Row>
                        <Row label="Thời gian thực hiện">{formatDateTime(consultationTime)}</Row>
                        <Row label="Chủ đề">{topicCfg.label}</Row>
                        <Row label="Mức độ ưu tiên">
                          <PriorityBadge priority={data.priority || 'NORMAL'} />
                        </Row>
                      </>
                    ) : (
                      <>
                        <Row label="Chủ đề khiếu nại">{topicCfg.label}</Row>
                        <Row label="Mức độ ưu tiên">
                          <PriorityBadge priority={data.priority || 'NORMAL'} />
                        </Row>
                        <Row label="Trạng thái hiện tại">
                          <span className={`ud-state ${statusToneMap[data.status] || 'warn'}`}>
                            {currentStatusCfg.label}
                          </span>
                        </Row>
                        <Row label="Tin nhắn đính kèm">{attachments.length > 0 ? `${attachments.length} tin nhắn` : 'Không có'}</Row>
                      </>
                    )}
                  </dl>
                </section>
              </div>

              {/* Nội dung phản ánh của người dùng */}
              <section className="ud-section">
                <h3>Nội dung phản ánh của người dùng</h3>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 6,
                    backgroundColor: '#f9fafb',
                    border: '1px solid var(--line)',
                    fontSize: 13.5,
                    lineHeight: 1.6,
                    color: 'var(--ink)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {data.reason || data.content || data.description || 'Không có nội dung phản ánh cụ thể.'}
                </div>
              </section>

              {/* Khu vực Đánh giá chuyên môn (UC-93, UC-94: AC4, AC5, AC6, AC7, AC9) */}
              {showClinicalAssessment && <ClinicalAssessmentCard assessment={clinicalAssessment} />}

              {/* Phán quyết & Phản hồi từ Quản trị viên (Nằm liền mạch ngay dưới Đánh giá chuyên môn) */}
              <form id="report-action-form" onSubmit={handleSubmit} className="ud-section">
                <h3 style={{ margin: '0 0 12px', color: 'var(--forest)' }}>
                  Xử lý & Phản hồi từ Quản trị viên
                </h3>

                {/* Trạng thái xử lý */}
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
                </div>

                {/* Mẫu phản hồi nhanh */}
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
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f1f5f9'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#f9fafb'
                        }}
                      >
                        + {tmpl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ghi chú phản hồi */}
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
            </>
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
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

        </div>

        {/* ── 4. MODAL FOOTER ── */}
        <div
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
        </div>
      </div>
    </div>
  )
}
