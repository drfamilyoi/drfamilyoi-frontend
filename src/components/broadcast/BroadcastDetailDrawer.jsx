import { useState, useEffect, useCallback } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Users,
  X,
} from 'lucide-react'
import { getBroadcastDetail } from '../../services/api'
import {
  AUDIENCE_MAP,
  STATUS_MAP,
  FCM_ERROR_MAP,
  formatVnDateTime,
  getShortUserId,
} from './broadcastUtils'

const STATUS_DOT_TONE = {
  COMPLETED: 'positive',
  SUCCESS: 'positive',
  SENDING: 'warning',
  FAILED: 'danger',
  SKIPPED: 'neutral',
}

function Row({ label, children }) {
  return (
    <div className="ud-row">
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  )
}

/**
 * BroadcastDetailDrawer (Modal chi tiết đợt gửi thông báo)
 * Thiết kế đồng bộ 100% với ReportDetailModal & DrugDetailModal của dự án
 */
export default function BroadcastDetailDrawer({
  broadcastId,
  open = false,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'deliveries'
  const [data, setData] = useState(null)
  const [deliveries, setDeliveries] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copiedId, setCopiedId] = useState(false)
  const [copiedUserId, setCopiedUserId] = useState(null)

  const [statusFilter, setStatusFilter] = useState('ALL')
  const [pagination, setPagination] = useState({
    page: 1,
    size: 20,
    totalItems: 0,
    totalPages: 1,
  })

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const loadDetail = useCallback(
    async (page = 1, currentFilter = statusFilter) => {
      if (!broadcastId) return
      setLoading(true)
      setError(null)
      try {
        const res = await getBroadcastDetail(broadcastId, {
          status: currentFilter === 'ALL' ? undefined : currentFilter,
          page,
          size: pagination.size,
        })
        setData(res)
        const delivObj = res?.deliveries || {}
        setDeliveries(
          Array.isArray(delivObj?.items)
            ? delivObj.items
            : Array.isArray(delivObj)
            ? delivObj
            : []
        )
        setPagination({
          page: Number(delivObj?.page || page),
          size: Number(delivObj?.size || pagination.size),
          totalItems: Number(delivObj?.total_items || 0),
          totalPages: Number(delivObj?.total_pages || 1),
        })
      } catch (err) {
        const st = err.status || err.response?.status
        if (st === 404) {
          setError('Không tìm thấy đợt thông báo này.')
        } else {
          setError(err.message || 'Không thể tải thông tin chi tiết đợt thông báo.')
        }
      } finally {
        setLoading(false)
      }
    },
    [broadcastId, pagination.size, statusFilter]
  )

  useEffect(() => {
    let active = true
    if (!open || !broadcastId) return

    getBroadcastDetail(broadcastId, {
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      page: 1,
      size: pagination.size,
    })
      .then((res) => {
        if (!active) return
        setData(res)
        setError(null)
        const delivObj = res?.deliveries || {}
        setDeliveries(
          Array.isArray(delivObj?.items)
            ? delivObj.items
            : Array.isArray(delivObj)
            ? delivObj
            : []
        )
        setPagination({
          page: Number(delivObj?.page || 1),
          size: Number(delivObj?.size || pagination.size),
          totalItems: Number(delivObj?.total_items || 0),
          totalPages: Number(delivObj?.total_pages || 1),
        })
      })
      .catch((err) => {
        if (!active) return
        const st = err.status || err.response?.status
        setError(
          st === 404
            ? 'Không tìm thấy đợt thông báo này.'
            : err.message || 'Không thể tải thông tin chi tiết đợt thông báo.'
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [open, broadcastId, statusFilter, pagination.size])

  if (!open) return null

  const handleCopyBroadcastId = () => {
    if (!broadcastId) return
    navigator.clipboard?.writeText(String(broadcastId))
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
  }

  const handleCopyUser = (uid) => {
    if (!uid) return
    navigator.clipboard?.writeText(String(uid))
    setCopiedUserId(uid)
    setTimeout(() => setCopiedUserId(null), 2000)
  }

  const total = Number(data?.total_targets || 0)
  const successCount = Number(data?.success_count || 0)
  const failureCount = Number(data?.failure_count || 0)
  const skippedCount = Number(data?.skipped_count || 0)
  const pctSuccess = total > 0 ? Math.round((successCount / total) * 100) : 0

  const audience = AUDIENCE_MAP[data?.target_audience] || AUDIENCE_MAP.ALL
  const statusMeta = STATUS_MAP[data?.status] || {
    label: data?.status || '—',
    pillClass: 'neutral',
  }
  const hideStats = data?.status === 'SCHEDULED' || data?.status === 'CANCELLED'

  return (
    <div
      className="backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(10, 20, 12, 0.72)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        zIndex: 1000,
        display: 'grid',
        placeItems: 'center',
        padding: '20px 16px',
      }}
      onClick={onClose}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="broadcast-modal-title"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 12,
          border: '1px solid var(--line)',
          borderTop: '4px solid var(--forest)',
          width: 'min(740px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── 1. Header chuẩn dự án ── */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            background: '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <h2
              id="broadcast-modal-title"
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: 'var(--forest)',
                margin: 0,
              }}
            >
              Chi tiết đợt thông báo
            </h2>
            {data?.status && (
              <span
                className={`status ${statusMeta.dotTone || 'neutral'}`}
                style={{ fontSize: 12 }}
              >
                <i aria-hidden="true" />
                {statusMeta.label}
              </span>
            )}
          </div>

          <div className="ud-head-actions">
            <button
              type="button"
              className="ud-head-btn"
              onClick={handleCopyBroadcastId}
              title="Sao chép mã đợt thông báo"
            >
              {copiedId ? (
                <>
                  <Check style={{ width: 13, height: 13, color: 'var(--forest)' }} />
                  <span>Đã chép ID</span>
                </>
              ) : (
                <>
                  <Copy style={{ width: 13, height: 13 }} />
                  <span>Sao chép ID</span>
                </>
              )}
            </button>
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

        {/* ── 2. Thanh Tab điều hướng chuẩn dự án ── */}
        <div className="pm-modal-tabs">
          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            <FileText className="icon-sm" />
            <span>Thông tin đợt gửi</span>
          </button>

          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'deliveries' ? 'active' : ''}`}
            onClick={() => setActiveTab('deliveries')}
          >
            <Users className="icon-sm" />
            <span>Danh sách người nhận</span>
            {total > 0 && <span className="pa-tab-badge">{total}</span>}
          </button>
        </div>

        {/* ── 3. Nội dung theo từng Tab ── */}
        <div
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          {error ? (
            <div className="error-strip" role="alert">
              <span>⚠ {error}</span>
              <button
                type="button"
                className="btn secondary sm"
                onClick={() => loadDetail(pagination.page, statusFilter)}
                style={{ marginLeft: 'auto' }}
              >
                Thử lại
              </button>
            </div>
          ) : activeTab === 'general' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <section className="ud-section" style={{ margin: 0 }}>
                <h3>Thông tin chung</h3>
                <dl className="ud-list">
                  <Row label="Đối tượng nhận">{audience.fullLabel}</Row>
                  <Row label="Trạng thái">
                    <span
                      className={`status ${statusMeta.dotTone || 'neutral'}`}
                      style={{ fontSize: 12.5 }}
                    >
                      <i aria-hidden="true" />
                      {statusMeta.label}
                    </span>
                  </Row>
                  <Row label="Thời gian tạo">{formatVnDateTime(data?.created_at)}</Row>
                  {data?.scheduled_at && (
                    <Row label="Lịch hẹn gửi">{formatVnDateTime(data.scheduled_at)}</Row>
                  )}
                  {data?.sent_at && (
                    <Row label="Thời gian gửi">{formatVnDateTime(data.sent_at)}</Row>
                  )}
                  {data?.cancelled_at && (
                    <Row label="Thời gian huỷ">{formatVnDateTime(data.cancelled_at)}</Row>
                  )}
                  {data?.cancelled_by && (
                    <Row label="Người huỷ">{data.cancelled_by}</Row>
                  )}
                </dl>
              </section>

              <section className="ud-section" style={{ margin: 0 }}>
                <h3>Kết quả phân phát</h3>
                <dl className="ud-list">
                  <Row label="Tổng tài khoản đích">
                    {hideStats ? '—' : <strong>{total.toLocaleString('vi-VN')}</strong>}
                  </Row>
                  <Row label="Gửi thành công">
                    {hideStats ? (
                      '—'
                    ) : (
                      <strong style={{ color: 'var(--forest)' }}>
                        {successCount.toLocaleString('vi-VN')} ({pctSuccess}%)
                      </strong>
                    )}
                  </Row>
                  <Row label="Gửi thất bại">
                    {hideStats ? (
                      '—'
                    ) : (
                      <span style={{ color: failureCount > 0 ? 'var(--red)' : 'var(--ink)' }}>
                        {failureCount.toLocaleString('vi-VN')}
                      </span>
                    )}
                  </Row>
                  <Row label="Bỏ qua (chưa có thiết bị)">
                    {hideStats ? (
                      '—'
                    ) : (
                      <span style={{ color: 'var(--muted)' }}>
                        {skippedCount.toLocaleString('vi-VN')}
                      </span>
                    )}
                  </Row>
                </dl>
              </section>

              <section className="ud-section" style={{ margin: 0 }}>
                <h3>Nội dung thông báo</h3>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 6,
                    backgroundColor: '#f9fafb',
                    border: '1px solid var(--line)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: 15, color: 'var(--ink)' }}>
                    {data?.title || '—'}
                  </strong>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: '#334155',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {data?.body || '—'}
                  </p>
                </div>
              </section>
            </div>
          ) : (
            <section className="ud-section">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                <h3 style={{ margin: 0 }}>
                  Kết quả từng người nhận ({pagination.totalItems.toLocaleString('vi-VN')})
                </h3>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value)
                    setPagination((p) => ({ ...p, page: 1 }))
                  }}
                  aria-label="Lọc kết quả người nhận"
                  style={{
                    borderRadius: 12,
                    fontSize: 13,
                    padding: '6px 12px',
                    border: '1px solid var(--line)',
                    background: '#fff',
                  }}
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="SUCCESS">Thành công ({successCount})</option>
                  <option value="FAILED">Thất bại ({failureCount})</option>
                  <option value="SKIPPED">Bỏ qua ({skippedCount})</option>
                </select>
              </div>

              <div className="table-wrap" style={{ border: '1px solid var(--line)', borderRadius: 14 }}>
                <table>
                  <thead>
                    <tr>
                      <th>NGƯỜI NHẬN</th>
                      <th>TRẠNG THÁI</th>
                      <th>GHI CHÚ / MÃ LỖI</th>
                      <th style={{ textAlign: 'right' }}>THỜI GIAN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          <td colSpan={4}>
                            <div className="dash-row-skeleton" style={{ height: 24 }} />
                          </td>
                        </tr>
                      ))
                    ) : deliveries.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          style={{
                            textAlign: 'center',
                            padding: '32px 16px',
                            color: 'var(--muted)',
                            fontSize: 13.5,
                          }}
                        >
                          Không có bản ghi nào khớp với trạng thái đã chọn.
                        </td>
                      </tr>
                    ) : (
                      deliveries.map((item, idx) => {
                        const errMeta = FCM_ERROR_MAP[item.error_code]
                        const isCopied = copiedUserId === item.user_id
                        const rowTone = STATUS_DOT_TONE[item.status] || 'neutral'
                        return (
                          <tr key={item.id || `${item.user_id}-${idx}`}>
                            <td>
                              <div className="user-id-cell">
                                <code title={item.user_id}>{getShortUserId(item.user_id)}</code>
                                <button
                                  type="button"
                                  className="copy-mini-btn"
                                  onClick={() => handleCopyUser(item.user_id)}
                                  title="Sao chép mã người dùng"
                                >
                                  {isCopied ? (
                                    <Check style={{ width: 12, height: 12, color: 'var(--forest)' }} />
                                  ) : (
                                    <Copy style={{ width: 12, height: 12 }} />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td>
                              <span className={`status ${rowTone}`}>
                                <i aria-hidden="true" />
                                {STATUS_MAP[item.status]?.label || item.status}
                              </span>
                            </td>
                            <td style={{ fontSize: 13 }}>
                              {item.error_code ? (
                                <span
                                  title={errMeta?.detail || item.error_code}
                                  style={{
                                    color: 'var(--red)',
                                    borderBottom: '1px dotted var(--red)',
                                    cursor: 'help',
                                  }}
                                >
                                  {errMeta?.label || item.error_code}
                                </span>
                              ) : item.status === 'SKIPPED' ? (
                                <span style={{ color: 'var(--muted)' }}>Chưa đăng ký thiết bị</span>
                              ) : (
                                <span style={{ color: 'var(--muted)' }}>—</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap', fontSize: 12.5, color: 'var(--muted)' }}>
                              {formatVnDateTime(item.sent_at)}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 12,
                  }}
                >
                  <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    Trang <strong>{pagination.page}</strong> / {pagination.totalPages}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn secondary sm"
                      disabled={pagination.page <= 1 || loading}
                      onClick={() => loadDetail(pagination.page - 1, statusFilter)}
                    >
                      <ChevronLeft style={{ width: 14, height: 14 }} /> Trước
                    </button>
                    <button
                      type="button"
                      className="btn secondary sm"
                      disabled={pagination.page >= pagination.totalPages || loading}
                      onClick={() => loadDetail(pagination.page + 1, statusFilter)}
                    >
                      Sau <ChevronRight style={{ width: 14, height: 14 }} />
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
