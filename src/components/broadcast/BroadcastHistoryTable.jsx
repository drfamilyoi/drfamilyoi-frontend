import { useMemo, useState } from 'react'
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
} from 'lucide-react'
import {
  AUDIENCE_MAP,
  STATUS_MAP,
  formatVnDateTime,
} from './broadcastUtils'

const STATUS_DOT_TONE = {
  COMPLETED: 'positive',
  SENDING: 'warning',
  FAILED: 'danger',
}

/**
 * BroadcastHistoryTable
 * Bảng lịch sử các đợt phát thông báo đồng bộ theo chuẩn thiết kế của ReportTable & DrugTable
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
        if (!t.includes(q) && !b.includes(q)) return false
      }
      return true
    })
  }, [items, audienceFilter, statusFilter, searchQuery])

  return (
    <section className="panel" style={{ borderRadius: 18, overflow: 'hidden' }}>
      {/* ── Toolbar tìm kiếm & bộ lọc ── */}
      <div
        className="toolbar"
        style={{
          flexWrap: 'wrap',
          gap: 10,
          padding: '14px 18px',
          borderBottom: '1px solid var(--line)',
          backgroundColor: '#fff',
        }}
      >
        <div className="search" style={{ flex: '1 1 260px', minWidth: 220, borderRadius: 'var(--radius-pill)' }}>
          <Search aria-hidden="true" style={{ width: 15, height: 15, color: 'var(--muted)' }} />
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
          style={{ minWidth: 165, borderRadius: 12 }}
        >
          <option value="ANY">Tất cả đối tượng</option>
          <option value="ALL">Tất cả người dùng</option>
          <option value="PATIENT">Bệnh nhân & Gia đình</option>
          <option value="PHARMACIST">Dược sĩ</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Lọc theo trạng thái"
          style={{ minWidth: 155, borderRadius: 12 }}
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="COMPLETED">Hoàn tất</option>
          <option value="SENDING">Đang gửi</option>
          <option value="FAILED">Thất bại</option>
        </select>

        <button
          type="button"
          className="btn secondary"
          disabled={loading}
          onClick={onRefresh}
          title="Tải lại danh sách"
          style={{ borderRadius: 12 }}
        >
          <RefreshCw className={`icon-sm ${loading ? 'spin-icon' : ''}`} aria-hidden="true" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* ── Nội dung bảng ── */}
      {error ? (
        <div className="dash-block-state dash-block-error" role="alert" style={{ padding: '40px 20px' }}>
          <p>{error}</p>
          <button type="button" className="btn secondary" onClick={onRefresh}>
            Thử lại
          </button>
        </div>
      ) : (
        <div className="table-wrap" style={{ overflowX: 'auto', minHeight: 280 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr>
                <th style={{ minWidth: 280 }}>THÔNG BÁO</th>
                <th style={{ width: 160 }}>ĐỐI TƯỢNG</th>
                <th style={{ width: 210 }}>KẾT QUẢ PHÂN PHÁT</th>
                <th style={{ width: 165 }}>THỜI GIAN GỬI</th>
                <th style={{ width: 130 }}>TRẠNG THÁI</th>
                <th style={{ width: 95, textAlign: 'right' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`skel-${i}`}>
                    <td><div style={{ width: '85%', height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 100, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 140, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 120, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td><div style={{ width: 85, height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ width: 64, height: 26, background: '#f1f5f9', borderRadius: 4, marginLeft: 'auto' }} />
                    </td>
                  </tr>
                ))
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '52px 20px', textAlign: 'center' }}>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--muted)',
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: '50%',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          display: 'grid',
                          placeItems: 'center',
                          marginBottom: 10,
                          color: 'var(--muted)',
                        }}
                      >
                        <BellRing style={{ width: 20, height: 20 }} />
                      </div>
                      <strong style={{ fontSize: 15, color: 'var(--ink)', marginBottom: 4 }}>
                        {items.length === 0 ? 'Chưa có đợt thông báo nào' : 'Không tìm thấy đợt thông báo phù hợp'}
                      </strong>
                      <span style={{ fontSize: 13, maxWidth: 380 }}>
                        {items.length === 0
                          ? 'Các đợt gửi thông báo đẩy qua hệ thống sẽ được lưu lại tại đây.'
                          : 'Không có bản ghi nào khớp với từ khóa hoặc bộ lọc hiện tại.'}
                      </span>
                      {items.length === 0 && onSwitchToCompose && (
                        <button
                          type="button"
                          className="btn primary-forest"
                          onClick={onSwitchToCompose}
                          style={{ marginTop: 14 }}
                        >
                          Soạn thông báo mới
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((row) => {
                  const audienceMeta = AUDIENCE_MAP[row.target_audience] || AUDIENCE_MAP.ALL
                  const statusMeta = STATUS_MAP[row.status] || STATUS_MAP.COMPLETED
                  const dotTone = STATUS_DOT_TONE[row.status] || 'positive'

                  const total = Number(row.total_targets || 0)
                  const success = Number(row.success_count || 0)
                  const failure = Number(row.failure_count || 0)
                  const skipped = Number(row.skipped_count || 0)

                  return (
                    <tr
                      key={row.id}
                      onClick={() => onViewDetail?.(row.id)}
                      style={{ cursor: 'pointer', transition: 'background-color 0.12s ease' }}
                    >
                      {/* 1. Thông báo (Tiêu đề + Nội dung) */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxWidth: 420 }}>
                          <strong style={{ fontSize: 14, color: 'var(--ink)', fontWeight: 600 }}>
                            {row.title}
                          </strong>
                          <span
                            title={row.body}
                            style={{
                              fontSize: 13,
                              color: 'var(--muted)',
                              display: '-webkit-box',
                              WebkitLineClamp: 1,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              lineHeight: 1.4,
                            }}
                          >
                            {row.body}
                          </span>
                        </div>
                      </td>

                      {/* 2. Đối tượng */}
                      <td style={{ fontSize: 13.5, color: 'var(--ink)' }}>
                        {audienceMeta.fullLabel}
                      </td>

                      {/* 3. Kết quả phân phát */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, lineHeight: 1.35 }}>
                          <strong style={{ fontSize: 13.5, color: 'var(--forest)', fontWeight: 600 }}>
                            {success.toLocaleString('vi-VN')} / {total.toLocaleString('vi-VN')} thiết bị
                          </strong>
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                            {failure > 0 ? `${failure.toLocaleString('vi-VN')} lỗi · ` : ''}
                            {skipped > 0 ? `${skipped.toLocaleString('vi-VN')} bỏ qua` : 'Không có lỗi'}
                          </span>
                        </div>
                      </td>

                      {/* 4. Thời gian gửi */}
                      <td style={{ fontSize: 13, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
                        {formatVnDateTime(row.sent_at || row.created_at)}
                      </td>

                      {/* 5. Trạng thái */}
                      <td>
                        <span className={`status ${dotTone}`}>
                          <i aria-hidden="true" />
                          {statusMeta.label}
                        </span>
                      </td>

                      {/* 6. Thao tác */}
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn secondary"
                          onClick={(e) => {
                            e.stopPropagation()
                            onViewDetail?.(row.id)
                          }}
                          style={{
                            padding: '6px 14px',
                            fontSize: 12.5,
                            fontWeight: 600,
                            borderRadius: 'var(--radius-pill)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Chi tiết
                        </button>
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
            padding: '11px 16px',
            borderTop: '1px solid var(--line)',
            backgroundColor: '#fff',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="muted" style={{ fontSize: 12.5 }}>
              Tổng số <strong>{pagination.totalItems}</strong> đợt thông báo · Trang{' '}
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
              style={{ padding: '6px 14px', fontSize: 12.5, borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <ChevronLeft style={{ width: 14, height: 14 }} aria-hidden="true" />
              <span>Trước</span>
            </button>
            <span style={{ fontSize: 12.5, fontWeight: 600, padding: '0 6px', color: 'var(--forest)' }}>
              {pagination.page || 1}
            </span>
            <button
              type="button"
              className="btn secondary"
              disabled={(pagination.page || 1) >= (pagination.totalPages || 1) || loading}
              onClick={() => onPageChange?.((pagination.page || 1) + 1)}
              style={{ padding: '6px 14px', fontSize: 12.5, borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}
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
