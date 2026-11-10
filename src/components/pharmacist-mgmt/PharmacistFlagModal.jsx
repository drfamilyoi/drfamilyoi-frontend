import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import { getPharmacistFlag, dismissPharmacistFlag } from '../../services/api'

const DECISION_TYPE_MAP = {
  REFUND: 'Hoàn tiền khiếu nại',
  CLINICAL_INAPPROPRIATE: 'Kết luận chuyên môn: Không phù hợp',
  CLINICAL_UNSAFE: 'Kết luận chuyên môn: Không an toàn',
  REFUND_AND_INAPPROPRIATE: 'Hoàn tiền & Kết luận chuyên môn: Không phù hợp',
  REFUND_AND_UNSAFE: 'Hoàn tiền & Kết luận chuyên môn: Không an toàn',
}

const FINDING_MAP = {
  INAPPROPRIATE: 'Không phù hợp',
  UNSAFE: 'Không an toàn',
}

function formatVnDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return String(iso)
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  const date = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
  return `${time} ${date}`
}

function formatVnDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return String(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function formatDecisionLabel(report) {
  if (report?.decisionType && DECISION_TYPE_MAP[report.decisionType]) {
    return DECISION_TYPE_MAP[report.decisionType]
  }
  const parts = []
  if (report?.refunded) parts.push('Hoàn tiền khiếu nại')
  if (report?.finding) {
    parts.push(`Kết luận chuyên môn: ${FINDING_MAP[report.finding] || report.finding}`)
  }
  if (parts.length > 0) return parts.join(' & ')
  return report?.decisionType || 'Đã chấp nhận'
}

/**
 * PharmacistFlagPanel
 * Khối chi tiết cờ cảnh báo & thao tác Dismiss hiển thị trực tiếp bên dưới dòng (inline),
 * không mở thêm modal chồng chéo.
 */
export default function PharmacistFlagPanel({
  pharmacist = null,
  onClose,
  onDismissSuccess,
}) {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [flagData, setFlagData] = useState(null)
  const [fetchError, setFetchError] = useState(null)

  // Form dismiss state
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const userId = pharmacist?.user_id || pharmacist?.id

  const loadFlag = useCallback(
    async ({ silent = false, keepSubmitState = false } = {}) => {
      if (!userId) return
      if (!silent) setLoading(true)
      setFetchError(null)
      if (!keepSubmitState) {
        setSubmitError(null)
        setSubmitSuccess(false)
      }
      try {
        const res = await getPharmacistFlag(userId)
        setFlagData(res)
      } catch (err) {
        console.error('[PharmacistFlagPanel] fetch error:', err)
        if (!silent) {
          setFetchError(err.message || 'Không thể tải chi tiết cờ cảnh báo.')
        }
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [userId]
  )

  useEffect(() => {
    if (userId) {
      setReason('')
      setSubmitError(null)
      setSubmitSuccess(false)
      loadFlag()
    }
  }, [userId, loadFlag])

  if (!pharmacist) return null

  const trimmedReason = reason.trim()
  const isReasonValid = trimmedReason.length >= 10 && trimmedReason.length <= 500
  const flagStatus = flagData?.flagStatus || pharmacist?.flagStatus || 'NONE'
  const upheldCount = flagData?.upheldCount30d ?? pharmacist?.upheldCount30d ?? 0
  const threshold = flagData?.threshold
  const windowDays = flagData?.windowDays
  const upheldReports = Array.isArray(flagData?.upheldReports) ? flagData.upheldReports : []
  const events = Array.isArray(flagData?.events) ? flagData.events : []

  const handleDismissSubmit = async (e) => {
    e.preventDefault()
    if (!isReasonValid || submitting) return

    setSubmitting(true)
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      const res = await dismissPharmacistFlag(userId, trimmedReason)
      setSubmitSuccess(true)
      setReason('')
      setFlagData((prev) =>
        prev
          ? {
              ...prev,
              flagStatus: res?.flagStatus || 'DISMISSED',
              upheldCount30d: res?.upheldCount30d ?? prev.upheldCount30d,
            }
          : prev
      )
      if (onDismissSuccess) {
        onDismissSuccess(userId, res)
      }
      loadFlag({ silent: true, keepSubmitState: true })
    } catch (err) {
      console.error('[PharmacistFlagPanel] dismiss error:', err)
      if (err.status === 409 || err.response?.status === 409) {
        setSubmitError(
          'Dược sĩ hiện không ở trạng thái cần chú ý (đã được Admin khác xử lý trước đó). Dữ liệu đã được làm mới.'
        )
        loadFlag({ silent: true, keepSubmitState: true })
        if (onDismissSuccess) onDismissSuccess(userId)
      } else if (err.status === 400 || err.response?.status === 400) {
        setSubmitError('Lý do bỏ qua cờ không hợp lệ (bắt buộc từ 10 đến 500 ký tự).')
      } else {
        setSubmitError(err.message || 'Không thể bỏ qua cờ cảnh báo. Vui lòng thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleNavigateReport = (report) => {
    navigate('/tickets', {
      state: {
        openId: report.id,
        openItem: {
          id: report.id,
          reference: report.reference,
          topic: report.topic || 'CONSULTATION',
          status: 'RESOLVED',
        },
        search: report.reference,
      },
    })
  }

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid var(--line)',
        borderLeft: `4px solid ${flagStatus === 'FLAGGED' ? '#d97706' : 'var(--forest)'}`,
        borderRadius: 8,
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* ── Thông báo kết quả / lỗi Dismiss ── */}
      {submitError && (
        <div className="error-strip" role="alert" style={{ margin: 0 }}>
          <span>⚠ {submitError}</span>
        </div>
      )}

      {submitSuccess && (
        <div
          className="pa-toast"
          role="status"
          style={{ margin: 0, justifyContent: 'flex-start', gap: 8 }}
        >
          <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
          <span>Đã bỏ qua cờ cảnh báo thành công.</span>
        </div>
      )}

      {/* ── 2. Nội dung chi tiết ── */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 0', color: 'var(--muted)', fontSize: 13 }}>
          <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite', color: 'var(--forest)' }} />
          <span>Đang tải chi tiết cờ cảnh báo từ máy chủ…</span>
        </div>
      ) : fetchError ? (
        <div className="error-strip" role="alert" style={{ margin: 0 }}>
          <span>⚠ {fetchError}</span>
          <button
            type="button"
            className="btn secondary sm"
            onClick={() => loadFlag()}
            style={{ marginLeft: 'auto' }}
          >
            Thử lại
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          {/* Khối 1: Danh sách khiếu nại upheld */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 13, color: 'var(--ink)' }}>
                Khiếu nại được chấp nhận ({upheldReports.length})
              </strong>
              {windowDays != null && (
                <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  {windowDays} ngày gần nhất
                </span>
              )}
            </div>

            {upheldReports.length === 0 ? (
              <div
                style={{
                  padding: '12px 14px',
                  background: '#f8fafc',
                  borderRadius: 6,
                  border: '1px solid var(--line)',
                  fontSize: 12.5,
                  color: 'var(--muted)',
                }}
              >
                Không có khiếu nại được chấp nhận trong cửa sổ theo dõi.
              </div>
            ) : (
              <div className="table-wrap" style={{ border: '1px solid var(--line)', borderRadius: 6 }}>
                <table>
                  <thead>
                    <tr>
                      <th>MÃ KN</th>
                      <th>NGÀY QUYẾT ĐỊNH</th>
                      <th>LOẠI QUYẾT ĐỊNH</th>
                      <th style={{ textAlign: 'right' }}>CHI TIẾT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upheldReports.map((r, idx) => {
                      const dateDisplay = r.decisionAt
                        ? formatVnDateTime(r.decisionAt)
                        : r.decisionDate
                        ? formatVnDate(r.decisionDate)
                        : '—'
                      return (
                        <tr key={r.id || r.reference || idx}>
                          <td>
                            <strong style={{ color: 'var(--forest)', fontSize: 12.5, fontFamily: 'var(--mono)' }}>
                              {r.reference || `#${String(r.id || '').slice(0, 8)}`}
                            </strong>
                          </td>
                          <td className="ut-cell-muted" style={{ fontSize: 12 }}>{dateDisplay}</td>
                          <td className="ut-cell-text" style={{ fontSize: 12.5 }}>{formatDecisionLabel(r)}</td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="ut-act"
                              onClick={() => handleNavigateReport(r)}
                              title="Mở chi tiết khiếu nại"
                            >
                              <span>Mở</span>
                              <ExternalLink style={{ width: 12, height: 12 }} />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Khối phải: Lịch sử sự kiện cờ & Form Dismiss */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ fontSize: 13, color: 'var(--ink)' }}>
                Lịch sử sự kiện cờ ({events.length})
              </strong>

              {events.length === 0 ? (
                <div
                  style={{
                    padding: '12px 14px',
                    background: '#f8fafc',
                    borderRadius: 6,
                    border: '1px solid var(--line)',
                    fontSize: 12.5,
                    color: 'var(--muted)',
                  }}
                >
                  Chưa có lịch sử sự kiện cờ.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {events.map((ev, evIdx) => {
                    const isRaised = ev.type === 'RAISED'
                    const actorLabel = ev.actor?.full_name
                      ? `${ev.actor.full_name}${ev.actor.email ? ` (${ev.actor.email})` : ''}`
                      : ev.actor?.email || 'Quản trị viên'
                    return (
                      <div
                        key={ev.id || evIdx}
                        style={{
                          padding: '9px 12px',
                          background: '#f8fafc',
                          border: '1px solid var(--line)',
                          borderRadius: 6,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {isRaised ? (
                              <span className="status-pill warn" style={{ fontSize: 11, padding: '2px 7px' }}>
                                Hệ thống gắn cờ
                              </span>
                            ) : (
                              <span className="status-pill neutral" style={{ fontSize: 11, padding: '2px 7px' }}>
                                Admin bỏ qua
                              </span>
                            )}
                            {!isRaised && (
                              <span style={{ fontSize: 12, color: 'var(--ink)', fontWeight: 500 }}>
                                {actorLabel}
                              </span>
                            )}
                          </div>
                          <span
                            style={{
                              fontSize: 11.5,
                              color: 'var(--muted)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <Clock style={{ width: 11, height: 11 }} />
                            {formatVnDateTime(ev.createdAt)}
                          </span>
                        </div>

                        {ev.reason && (
                          <div style={{ fontSize: 12, color: 'var(--ink)', marginTop: 2 }}>
                            <span style={{ color: 'var(--muted)' }}>Lý do:</span> {ev.reason}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Form Bỏ qua cờ (Dismiss) - Chỉ hiển thị khi flagStatus === 'FLAGGED' */}
            {flagStatus === 'FLAGGED' && (
              <form
                onSubmit={handleDismissSubmit}
                style={{
                  background: '#f8fafc',
                  border: '1px solid var(--line)',
                  borderRadius: 6,
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <strong style={{ fontSize: 13, color: 'var(--ink)' }}>
                  Bỏ qua cờ cảnh báo (Dismiss)
                </strong>

                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Nhập lý do bỏ qua cờ cảnh báo (từ 10 đến 500 ký tự)…"
                  disabled={submitting}
                  maxLength={550}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    fontSize: 12.5,
                    fontFamily: 'inherit',
                    border: '1px solid var(--line)',
                    borderRadius: 6,
                    resize: 'vertical',
                    background: submitting ? '#f1f5f9' : '#fff',
                  }}
                />

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      fontSize: 11.5,
                      color:
                        (trimmedReason.length > 0 && trimmedReason.length < 10) ||
                        trimmedReason.length > 500
                          ? 'var(--red)'
                          : 'var(--muted)',
                    }}
                  >
                    {trimmedReason.length < 10
                      ? `Tối thiểu 10 ký tự (${trimmedReason.length}/500)`
                      : trimmedReason.length > 500
                      ? `Vượt quá 500 ký tự (${trimmedReason.length}/500)`
                      : `Hợp lệ (${trimmedReason.length}/500)`}
                  </span>

                  <button
                    type="submit"
                    className="btn sm"
                    disabled={!isReasonValid || submitting}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    {submitting && (
                      <Loader2 style={{ width: 13, height: 13, animation: 'spin 1s linear infinite' }} />
                    )}
                    <span>Xác nhận bỏ qua cờ</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
