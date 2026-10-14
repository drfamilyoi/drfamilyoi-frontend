import { useState, useEffect } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Search,
} from 'lucide-react'

export function translateRole(role = '') {
  const r = String(role || '').toUpperCase().trim()
  if (!r) return 'Người dùng'
  if (r === 'PATIENT' || r === 'BENH_NHAN') return 'Bệnh nhân'
  if (r === 'CAREGIVER' || r === 'CHU_HO' || r === 'HEAD_OF_HOUSEHOLD') return 'Chủ hộ & Chăm sóc'
  if (r === 'FAMILY_MEMBER' || r === 'THAN_NHAN' || r === 'MEMBER') return 'Thành viên gia đình'
  if (r === 'INDIVIDUAL' || r === 'CA_NHAN') return 'Cá nhân'
  if (r === 'PHARMACIST' || r === 'DUOC_SI') return 'Dược sĩ'
  if (r === 'ADMIN' || r === 'QUAN_TRI') return 'Quản trị viên'
  return 'Người dùng'
}

export const TOPICS = {
  CONSULTATION: { label: 'Tư vấn' },
  PAYMENT: { label: 'Thanh toán' },
  TECHNICAL: { label: 'Lỗi kỹ thuật' },
  OTHER: { label: 'Khác' },
}

export const STATUSES = {
  OPEN: { label: 'Mới tiếp nhận', tone: 'warning' },
  IN_PROGRESS: { label: 'Đang xử lý', tone: 'warning' },
  RESOLVED: { label: 'Đã giải quyết', tone: 'positive' },
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return String(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * Tính thời gian "Đã chờ" từ lúc tạo khiếu nại.
 * Nếu chưa xử lý mà quá 48h (2 ngày) thì đánh dấu quá hạn màu đỏ.
 */
export function formatWaitingTime(createdAt, isResolved = false) {
  if (isResolved || !createdAt) {
    return { text: '—', isOverdue: false, isWarning: false }
  }

  const created = new Date(createdAt).getTime()
  if (isNaN(created)) return { text: '—', isOverdue: false, isWarning: false }

  const diffMs = Date.now() - created
  const diffMinutes = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMinutes < 60) {
    return { text: `${Math.max(1, diffMinutes)} phút`, isOverdue: false, isWarning: false }
  }
  if (diffHours < 24) {
    return { text: `${diffHours} giờ`, isOverdue: false, isWarning: diffHours >= 12 }
  }
  return {
    text: `${diffDays} ngày`,
    isOverdue: diffDays >= 2,
    isWarning: diffDays >= 1,
  }
}

/**
 * Xác định đối tượng bị khiếu nại / liên quan (Dược sĩ, phiên tư vấn, giao dịch, ứng dụng)
 */
export function getRelatedTarget(report) {
  const consultation = report?.consultation || report?.consultation_session || report?.session
  const pharmacist = consultation?.pharmacist || report?.pharmacist
  const pharmacistName =
    consultation?.pharmacist_name ||
    pharmacist?.full_name ||
    report?.pharmacist_name ||
    null

  if (pharmacistName) {
    const sessionRef = consultation?.id || report?.session_id
    return {
      title: pharmacistName.startsWith('DS.') ? pharmacistName : `DS. ${pharmacistName}`,
      sub: sessionRef ? `Phiên #${String(sessionRef).slice(0, 6)}` : 'Phiên tư vấn',
      isPharmacist: true,
    }
  }

  if (report?.topic === 'CONSULTATION') {
    return {
      title: 'Phiên tư vấn',
      sub: report?.session_id ? `Phiên #${String(report.session_id).slice(0, 6)}` : 'Dược sĩ phụ trách',
      isPharmacist: true,
    }
  }

  if (report?.topic === 'PAYMENT') {
    const pay = report?.related_payments?.[0] || report?.payments?.[0]
    return {
      title: pay?.gateway ? `Cổng ${pay.gateway}` : 'Thanh toán dịch vụ',
      sub: pay?.reference || 'Gói dịch vụ',
      isPharmacist: false,
    }
  }

  if (report?.topic === 'TECHNICAL') {
    return {
      title: 'Ứng dụng DrFamilyOi',
      sub: 'Tính năng hệ thống',
      isPharmacist: false,
    }
  }

  return {
    title: 'Hệ thống',
    sub: 'Khiếu nại chung',
    isPharmacist: false,
  }
}

export function getReporterInfo(report) {
  const reporter = report?.reporter || {}
  const fullName =
    reporter?.full_name || reporter?.fullName || report?.reporter_name || report?.user_name || 'Người dùng'
  const email = reporter?.email || report?.reporter_email || ''
  const phone = reporter?.phone || report?.reporter_phone || ''
  const role = translateRole(reporter?.role || report?.reporter_role || report?.role)
  const avatarUrl = reporter?.avatar_url || report?.avatar_url || null
  return { fullName, email, phone, role, avatarUrl }
}

export function getReferenceCode(report) {
  return report?.reference || report?.code || (report?.id ? `KN${String(report.id).padStart(6, '0')}` : 'KN000000')
}

export function getAttachmentCount(report) {
  if (Array.isArray(report?.attachments)) return report.attachments.length
  if (typeof report?.attachments_count === 'number') return report.attachments_count
  if (typeof report?.attachment_count === 'number') return report.attachment_count
  return 0
}

/**
 * ReportTable Component
 * Bảng dữ liệu khiếu nại:
 * - Đã xóa cột "Mã khiếu nại" theo yêu cầu, tập trung trực tiếp vào Người gửi và Đối tượng liên quan.
 * - Cột "Liên quan đến" thể hiện dược sĩ / phiên tư vấn.
 * - Cột "Bằng chứng" hiển thị icon kèm số, trống khi không có.
 * - Cột "Đã chờ" tính toán thời gian và cảnh báo đỏ khi quá hạn SLA.
 * - Cả hàng có thể bấm được để mở chi tiết & xử lý.
 */
export default function ReportTable({
  reports = [],
  loading = false,
  pagination = { page: 0, totalPages: 1, totalItems: 0, size: 10 },
  filters = { search: '', status: 'ALL', topic: 'ALL' },
  onFilterChange,
  onPageChange,
  onSelectReport,
}) {
  const [searchInput, setSearchInput] = useState(filters.search || '')

  useEffect(() => {
    setSearchInput(filters.search || '')
  }, [filters.search])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        onFilterChange({ ...filters, search: searchInput })
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const handleTopicChange = (e) => {
    onFilterChange({ ...filters, topic: e.target.value })
  }

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      {/* ── TOOLBAR TÌM KIẾM & CHỦ ĐỀ ── */}
      <div
        className="toolbar"
        style={{
          flexWrap: 'wrap',
          gap: 10,
          padding: '12px 16px',
          borderBottom: '1px solid var(--line)',
          backgroundColor: '#fff',
        }}
      >
        <div className="search" style={{ flex: '1 1 260px', minWidth: 220 }}>
          <Search aria-hidden="true" style={{ width: 15, height: 15, color: 'var(--muted)' }} />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm theo tên người gửi, dược sĩ, số điện thoại, nội dung..."
            aria-label="Tìm kiếm khiếu nại"
          />
        </div>

        {/* Lọc theo chủ đề */}
        <select
          value={filters.topic}
          onChange={handleTopicChange}
          aria-label="Lọc theo chủ đề"
          style={{ minWidth: 145, borderRadius: 6 }}
        >
          <option value="ALL">Tất cả chủ đề</option>
          <option value="CONSULTATION">Tư vấn</option>
          <option value="PAYMENT">Thanh toán</option>
          <option value="TECHNICAL">Lỗi kỹ thuật</option>
          <option value="OTHER">Khác</option>
        </select>

        {/* Lọc theo trạng thái (đồng bộ với 3 ô card) */}
        <select
          value={filters.status || 'ALL'}
          onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
          aria-label="Lọc theo trạng thái"
          style={{ minWidth: 155, borderRadius: 6 }}
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="PENDING">Cần xử lý (Tồn đọng)</option>
          <option value="OPEN">Mới tiếp nhận</option>
          <option value="IN_PROGRESS">Đang xử lý</option>
          <option value="RESOLVED">Đã giải quyết</option>
        </select>
      </div>

      {/* ── BẢNG DỮ LIỆU (ĐÃ XÓA HOÀN TOÀN CỘT MÃ KHIẾU NẠI) ── */}
      <div className="table-wrap" style={{ overflowX: 'auto', minHeight: 280 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr>
              <th style={{ minWidth: 190 }}>NGƯỜI GỬI</th>
              <th style={{ minWidth: 190 }}>LIÊN QUAN ĐẾN</th>
              <th style={{ width: 110 }}>CHỦ ĐỀ</th>
              <th style={{ minWidth: 260 }}>NỘI DUNG</th>
              <th style={{ width: 95, textAlign: 'center' }}>BẰNG CHỨNG</th>
              <th style={{ width: 95 }}>ĐÃ CHỜ</th>
              <th style={{ width: 130 }}>TRẠNG THÁI</th>
              <th style={{ width: 85, textAlign: 'right' }}>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skel-${i}`}>
                  <td><div style={{ width: 130, height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: 130, height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: 60, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: '90%', height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td style={{ textAlign: 'center' }}><div style={{ width: 30, height: 14, background: '#f1f5f9', borderRadius: 4, margin: '0 auto' }} /></td>
                  <td><div style={{ width: 50, height: 14, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: 85, height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td style={{ textAlign: 'right' }}><div style={{ width: 55, height: 26, background: '#f1f5f9', borderRadius: 4, marginLeft: 'auto' }} /></td>
                </tr>
              ))
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '48px 20px', textAlign: 'center' }}>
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
                      <MessageSquare style={{ width: 20, height: 20 }} />
                    </div>
                    <strong style={{ fontSize: 14, color: 'var(--ink)', marginBottom: 4 }}>
                      Không có khiếu nại nào phù hợp
                    </strong>
                    <span style={{ fontSize: 12.5, maxWidth: 360 }}>
                      Hiện tại không có khiếu nại nào theo điều kiện lọc này.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              reports.map((report) => {
                const refCode = getReferenceCode(report)
                const { fullName, email, phone } = getReporterInfo(report)
                const target = getRelatedTarget(report)
                const topicCfg = TOPICS[report.topic] || TOPICS.OTHER
                const isResolved = report.status === 'RESOLVED'
                const statusCfg = STATUSES[report.status] || { label: report.status || 'Chưa rõ', tone: 'neutral' }
                const attachCount = getAttachmentCount(report)
                const waiting = formatWaitingTime(report.created_at, isResolved)
                const reason = report.reason || report.content || report.description || 'Không có mô tả chi tiết'

                return (
                  <tr
                    key={report.id || refCode}
                    onClick={() => onSelectReport(report)}
                    style={{ cursor: 'pointer', transition: 'background-color 0.12s ease' }}
                  >
                    {/* 1. Người gửi */}
                    <td>
                      <div className="ut-person-text" style={{ lineHeight: 1.35 }}>
                        <strong style={{ fontSize: 13, color: 'var(--ink)' }}>{fullName}</strong>
                        <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {phone || email || '—'}
                        </span>
                      </div>
                    </td>

                    {/* 2. Liên quan đến (Dược sĩ hoặc phiên tư vấn) */}
                    <td>
                      <div className="ut-person-text" style={{ lineHeight: 1.35 }}>
                        <strong
                          style={{
                            fontSize: 13,
                            color: target.isPharmacist ? 'var(--forest)' : 'var(--ink)',
                            fontWeight: 500,
                          }}
                        >
                          {target.title}
                        </strong>
                        <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{target.sub}</span>
                      </div>
                    </td>

                    {/* 3. Chủ đề */}
                    <td className="ut-cell-text" style={{ fontSize: 12.5 }}>
                      {topicCfg.label}
                    </td>

                    {/* 4. Nội dung phản ánh */}
                    <td>
                      <div
                        title={reason}
                        style={{
                          fontSize: 12.5,
                          color: 'var(--ink)',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.45,
                          maxWidth: 340,
                        }}
                      >
                        {reason}
                      </div>
                    </td>

                    {/* 5. Bằng chứng (Icon + số, trống khi không có) */}
                    <td style={{ textAlign: 'center' }}>
                      {attachCount > 0 ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 12,
                            fontWeight: 500,
                            color: 'var(--ink)',
                          }}
                        >
                          <MessageSquare style={{ width: 13, height: 13, color: 'var(--forest)' }} />
                          {attachCount}
                        </span>
                      ) : null}
                    </td>

                    {/* 6. Đã chờ (Tô đỏ khi quá hạn SLA >= 2 ngày) */}
                    <td>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: waiting.isOverdue ? 600 : 400,
                          color: waiting.isOverdue
                            ? '#dc2626'
                            : waiting.isWarning
                            ? '#b45309'
                            : 'var(--muted)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {waiting.text}
                      </span>
                    </td>

                    {/* 7. Trạng thái */}
                    <td>
                      <span className={`status ${statusCfg.tone}`}>
                        <i aria-hidden="true" />
                        {statusCfg.label}
                      </span>
                    </td>

                    {/* 8. Thao tác */}
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectReport(report)
                        }}
                        style={{
                          padding: '4px 10px',
                          fontSize: 12,
                          fontWeight: 500,
                          borderRadius: 5,
                          whiteSpace: 'nowrap',
                          minWidth: 54,
                          textAlign: 'center',
                        }}
                      >
                        {isResolved ? 'Xem' : 'Xử lý'}
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── PHÂN TRANG ── */}
      {pagination.totalItems > 0 && (
        <div
          className="toolbar"
          style={{
            justifyContent: 'space-between',
            padding: '11px 16px',
            borderTop: '1px solid var(--line)',
            backgroundColor: '#fff',
          }}
        >
          <span className="muted" style={{ fontSize: 12 }}>
            Tổng số <strong>{pagination.totalItems}</strong> khiếu nại · Trang{' '}
            <strong>{pagination.page + 1}</strong> / {Math.max(pagination.totalPages, 1)}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn secondary"
              disabled={pagination.page <= 0 || loading}
              onClick={() => onPageChange(pagination.page - 1)}
              style={{ padding: '5px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <ChevronLeft style={{ width: 14, height: 14 }} aria-hidden="true" />
              <span>Trước</span>
            </button>
            <button
              type="button"
              className="btn secondary"
              disabled={pagination.page + 1 >= pagination.totalPages || loading}
              onClick={() => onPageChange(pagination.page + 1)}
              style={{ padding: '5px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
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
