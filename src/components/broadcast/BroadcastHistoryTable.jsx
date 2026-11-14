import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react'
import {
  AUDIENCE_MAP,
  STATUS_MAP,
  formatVnDateTime,
} from './broadcastUtils'

/**
 * BroadcastHistoryTable
 * Bảng lịch sử các đợt gửi & lên lịch thông báo — đồng bộ style dash-panel với tab Soạn thông báo
 */
export default function BroadcastHistoryTable({
  items = [],
  loading = false,
  error = null,
  pagination = { page: 1, size: 10, totalItems: 0, totalPages: 1 },
  onPageChange,
  onSizeChange,
  onRefresh,
  onViewDetail,
  onEdit,
  onCancelSchedule,
  onSwitchToCompose,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [audienceFilter, setAudienceFilter] = useState('ANY')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const filteredItems = useMemo(() => {
    const list = Array.isArray(items) ? items : []
    return list.filter((row) => {
      if (audienceFilter !== 'ANY' && row.target_audience !== audienceFilter) {
        return false
      }
      if (statusFilter !== 'ALL' && row.status !== statusFilter) {
        return false
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const t = String(row.title || '').toLowerCase()
        const b = String(row.body || '').toLowerCase()
        const idStr = String(row.id || '').toLowerCase()
        if (!t.includes(q) && !b.includes(q) && !idStr.includes(q)) return false
      }
      return true
    })
  }, [items, audienceFilter, statusFilter, searchQuery])

  return (
    <section
      className="panel dash-panel"
      style={{
        padding: 0,
        overflow: 'hidden',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--line)',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
      }}
    >
      {/* ── Header + Toolbar đồng bộ compose-card ── */}
      <div
        className="toolbar"
        style={{
          flexWrap: 'wrap',
          gap: 10,
          padding: '18px 22px',
          borderBottom: '1px solid var(--line)',
          backgroundColor: '#fff',
        }}
      >
        <div className="search" style={{ flex: '1 1 260px', minWidth: 220, borderRadius: 10 }}>
          <Search aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề hoặc nội dung thông báo…"
            aria-label="Tìm kiếm đợt thông báo"
          />
        </div>

        <select
          value={audienceFilter}
          onChange={(e) => setAudienceFilter(e.target.value)}
          aria-label="Lọc theo đối tượng nhận"
          style={{ minWidth: 155, borderRadius: 10 }}
        >
          <option value="ANY">Tất cả đối tượng</option>
          <option value="ALL">Tất cả người dùng</option>
          <option value="PATIENT">Bệnh nhân</option>
          <option value="PHARMACIST">Dược sĩ</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Lọc theo trạng thái"
          style={{ minWidth: 155, borderRadius: 10 }}
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="SCHEDULED">Đã lên lịch</option>
          <option value="SENDING">Đang gửi</option>
          <option value="COMPLETED">Hoàn thành</option>
          <option value="FAILED">Thất bại</option>
          <option value="CANCELLED">Đã huỷ</option>
        </select>

        <button
          type="button"
          className="btn secondary"
          disabled={loading}
          onClick={onRefresh}
          title="Tải lại danh sách"
          style={{ borderRadius: 10 }}
        >
          <RefreshCw className={`icon-sm ${loading ? 'spin-icon' : ''}`} aria-hidden="true" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* ── Bảng dữ liệu ── */}
      {error ? (
        <div className="dash-block-state dash-block-error" role="alert" style={{ padding: '40px 20px' }}>
          <p>{error}</p>
          <button type="button" className="btn secondary" onClick={onRefresh}>
            Thử lại
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: '34%' }}>THÔNG BÁO</th>
                <th style={{ width: '12%' }}>ĐỐI TƯỢNG</th>
                <th style={{ width: '16%' }}>PHÂN PHÁT</th>
                <th style={{ width: '15%' }}>THỜI GIAN</th>
                <th style={{ width: '12%' }}>TRẠNG THÁI</th>
                <th style={{ width: '11%', textAlign: 'center' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`skel-${i}`}>
                    <td><div style={{ width: '85%', height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 68, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 92, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 104, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 78, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ width: 56, height: 24, background: '#f1f5f9', borderRadius: 4, marginLeft: 'auto' }} />
                    </td>
                  </tr>
                ))
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '44px 20px', textAlign: 'center' }}>
                    <div style={{ color: 'var(--muted)', fontSize: 13.5 }}>
                      <strong style={{ display: 'block', color: 'var(--ink)', fontSize: 14, marginBottom: 4 }}>
                        {items.length === 0 ? 'Chưa có đợt thông báo nào' : 'Không tìm thấy đợt thông báo phù hợp'}
                      </strong>
                      <span>
                        {items.length === 0
                          ? 'Các thông báo gửi ngay hoặc hẹn giờ sẽ được lưu lại tại đây.'
                          : 'Thử thay đổi từ khóa hoặc bộ lọc trạng thái.'}
                      </span>
                      {items.length === 0 && onSwitchToCompose && (
                        <div style={{ marginTop: 14 }}>
                          <button
                            type="button"
                            className="btn primary-forest"
                            onClick={onSwitchToCompose}
                          >
                            Soạn thông báo mới
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((row) => {
                  const audienceMeta = AUDIENCE_MAP[row.target_audience] || AUDIENCE_MAP.ALL
                  const statusMeta = STATUS_MAP[row.status] || {
                    label: row.status,
                    dotTone: 'neutral',
                  }
                  const isScheduled = row.status === 'SCHEDULED'
                  const isCancelled = row.status === 'CANCELLED'
                  const hideStats = isScheduled || isCancelled
                  const timeValue = isScheduled
                    ? row.scheduled_at
                    : isCancelled
                      ? (row.cancelled_at || row.updated_at || row.created_at)
                      : (row.sent_at || row.created_at)
                  const timeCaption = isScheduled
                    ? 'Lịch hẹn gửi'
                    : isCancelled
                      ? 'Thời điểm huỷ'
                      : 'Thời điểm gửi'

                  const total = Number(row.total_targets || 0)
                  const success = Number(row.success_count || 0)
                  const failure = Number(row.failure_count || 0)
                  const skipped = Number(row.skipped_count || 0)

                  return (
                    <tr
                      key={row.id}
                      onClick={() => onViewDetail?.(row.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* 1. Thông báo */}
                      <td>
                        <div className="ut-person-text" style={{ maxWidth: 380 }}>
                          <strong title={row.title} style={{ fontSize: 13.5 }}>
                            {row.title}
                          </strong>
                          <span title={row.body}>
                            {row.body}
                          </span>
                        </div>
                      </td>

                      {/* 2. Đối tượng */}
                      <td className="ut-role">{audienceMeta.label}</td>

                      {/* 3. Phân phát */}
                      <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {hideStats ? (
                          <span className="ut-cell-muted">-</span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>
                              {success.toLocaleString('vi-VN')} / {total.toLocaleString('vi-VN')}
                            </span>
                            <span style={{ fontSize: 11.5, color: failure > 0 ? 'var(--red)' : 'var(--muted)' }}>
                              {failure > 0 ? `${failure.toLocaleString('vi-VN')} lỗi` : ''}
                              {failure > 0 && skipped > 0 ? ' · ' : ''}
                              {skipped > 0 ? `${skipped.toLocaleString('vi-VN')} chưa ĐK` : ''}
                              {failure === 0 && skipped === 0 ? 'Đã gửi tất cả' : ''}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* 4. Thời gian */}
                      <td style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          <span style={{ fontSize: 13, color: 'var(--ink)' }}>
                            {formatVnDateTime(timeValue)}
                          </span>
                          <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                            {timeCaption}
                          </span>
                        </div>
                      </td>

                      {/* 7. Trạng thái */}
                      <td>
                        <span
                          className={`status ${statusMeta.dotTone || 'neutral'}`}
                          style={{ fontSize: 12.5 }}
                        >
                          <i aria-hidden="true" />
                          {statusMeta.label}
                        </span>
                      </td>

                      {/* 6. Thao tác */}
                      <td style={{ textAlign: 'right' }}>
                        <div
                          className="ut-actions"
                          style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}
                        >
                          {isScheduled && (
                            <>
                              <button
                                type="button"
                                className="ut-act"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onEdit?.(row)
                                }}
                                title="Chỉnh sửa lịch gửi"
                              >
                                <Pencil aria-hidden="true" /> Sửa
                              </button>
                              <button
                                type="button"
                                className="ut-act danger"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onCancelSchedule?.(row)
                                }}
                                title="Huỷ lịch gửi"
                              >
                                <XCircle aria-hidden="true" /> Huỷ
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="user-row-expand-btn"
                            onClick={(e) => {
                              e.stopPropagation()
                              onViewDetail?.(row.id)
                            }}
                            title="Xem chi tiết"
                            aria-label={`Xem chi tiết ${row.title}`}
                          >
                            <ChevronRight className="user-row-expand-icon" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Chân bảng phân trang ── */}
      {Number(pagination?.totalItems || 0) > 0 && (
        <div
          className="toolbar"
          style={{
            justifyContent: 'space-between',
            padding: '14px 22px',
            borderTop: '1px solid var(--line)',
            backgroundColor: '#fff',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="muted" style={{ fontSize: 12.5 }}>
              Tổng <strong>{pagination.totalItems}</strong> chiến dịch · Trang{' '}
              <strong>{pagination.page}</strong> / {Math.max(Number(pagination.totalPages || 1), 1)}
            </span>

            {onSizeChange && (
              <select
                value={pagination.size || 10}
                onChange={(e) => onSizeChange(Number(e.target.value))}
                style={{
                  borderRadius: 10,
                  fontSize: 12.5,
                  padding: '4px 10px',
                  border: '1px solid var(--line)',
                  background: '#fff',
                }}
                aria-label="Số dòng mỗi trang"
              >
                <option value={10}>10 dòng / trang</option>
                <option value={20}>20 dòng / trang</option>
                <option value={50}>50 dòng / trang</option>
              </select>
            )}
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="btn secondary"
              disabled={(pagination.page || 1) <= 1 || loading}
              onClick={() => onPageChange?.((pagination.page || 1) - 1)}
              style={{ padding: '5px 12px', fontSize: 12.5, borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <ChevronLeft style={{ width: 14, height: 14 }} aria-hidden="true" />
              <span>Trước</span>
            </button>
            <span style={{ fontSize: 12.5, fontWeight: 600, padding: '0 6px', color: 'var(--ink)' }}>
              {pagination.page || 1}
            </span>
            <button
              type="button"
              className="btn secondary"
              disabled={(pagination.page || 1) >= (pagination.totalPages || 1) || loading}
              onClick={() => onPageChange?.((pagination.page || 1) + 1)}
              style={{ padding: '5px 12px', fontSize: 12.5, borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <span>Sau</span>
              <ChevronRight style={{ width: 14, height: 14 }} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
