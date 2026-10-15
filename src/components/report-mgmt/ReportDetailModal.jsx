import { useState, useEffect } from 'react'
import {
  AlertCircle,
  CreditCard,
  FileText,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Stethoscope,
  User,
  X,
} from 'lucide-react'
import { getAdminReportDetail, updateAdminReport } from '../../services/api'
import {
  TOPICS,
  STATUSES,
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

  // Đính kèm & Giao dịch
  const attachments = Array.isArray(data.attachments) ? data.attachments : []
  const payments = Array.isArray(data.related_payments)
    ? data.related_payments
    : Array.isArray(data.payments)
    ? data.payments
    : []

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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Hồ sơ khiếu nại
            </h2>
            <span className={`ud-state ${statusToneMap[data.status] || 'warn'}`} style={{ fontSize: 12 }}>
              {currentStatusCfg.label}
            </span>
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

        {/* ── 2. THANH TAB ĐIỀU HƯỚNG (PHÂN CHIA TỪNG TAB DỄ NHÌN) ── */}
        <div className="pm-modal-tabs">
          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            <FileText className="icon-sm" />
            <span>Thông tin khiếu nại</span>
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

          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'action' ? 'active' : ''}`}
            onClick={() => setActiveTab('action')}
          >
            <ShieldCheck className="icon-sm" />
            <span>Xử lý & Phản hồi</span>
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

          {/* ════ TAB 1: THÔNG TIN KHIẾU NẠI ════ */}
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
                        <Row label="Dược sĩ phụ trách">{pharmacistName || 'Đang cập nhật'}</Row>
                        <Row label="Chủ đề tư vấn">{consultationTopic || 'Tư vấn sử dụng thuốc'}</Row>
                        <Row label="Thời gian thực hiện">{formatDateTime(consultationTime)}</Row>
                        <Row label="Chủ đề">{topicCfg.label}</Row>
                      </>
                    ) : (
                      <>
                        <Row label="Chủ đề khiếu nại">{topicCfg.label}</Row>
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
                            <td style={{ padding: '9px 12px', fontFamily: 'monospace' }}>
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

          {/* ════ TAB 4: XỬ LÝ & PHẢN HỒI ════ */}
          {activeTab === 'action' && (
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
                  rows={5}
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
          <div />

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

            {activeTab !== 'action' ? (
              <button
                type="button"
                className="btn"
                onClick={() => setActiveTab('action')}
                style={{
                  padding: '7px 16px',
                  fontSize: 13,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>Xử lý khiếu nại →</span>
              </button>
            ) : (
              <button
                type="submit"
                form="report-action-form"
                className="btn"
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
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
