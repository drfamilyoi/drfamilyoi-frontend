import { useState, useEffect } from 'react'
import {
  AlertTriangle,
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

export const PRIORITIES = {
  HIGH: {
    label: 'Ưu tiên cao',
    bg: '#fef2f2',
    border: '#fecaca',
    color: '#b91c1c',
    isHigh: true,
  },
  NORMAL: {
    label: 'Bình thường',
    bg: '#f8faf9',
    border: '#d6dfd4',
    color: '#3f5243',
    isHigh: false,
  },
  LOW: {
    label: 'Thấp',
    bg: '#f1f5f9',
    border: '#e2e8f0',
    color: '#64748b',
    isHigh: false,
  },
}

export function PriorityBadge({ priority = 'NORMAL', size = 'sm', minimal = false }) {
  const key = String(priority || 'NORMAL').toUpperCase().trim()
  const cfg = PRIORITIES[key] || PRIORITIES.NORMAL
  const isSm = size === 'sm'

  if (minimal && !cfg.isHigh) {
    return (
      <span
        title={`Mức độ ưu tiên: ${cfg.label}`}
        style={{
          fontSize: 12,
          fontWeight: 500,
          color: key === 'LOW' ? '#94a3b8' : '#475569',
          whiteSpace: 'nowrap',
        }}
      >
        {cfg.label}
      </span>
    )
  }

  return (
    <span
      title={cfg.isHigh ? 'Mức độ ưu tiên cao / Nguy cấp' : `Mức độ ưu tiên: ${cfg.label}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: isSm ? '2px 8px' : '3px 10px',
        borderRadius: 9999,
        fontSize: isSm ? 11.5 : 12,
        fontWeight: cfg.isHigh ? 700 : 500,
        backgroundColor: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.isHigh && (
        <AlertTriangle
          aria-hidden="true"
          style={{ width: isSm ? 12 : 13, height: isSm ? 12 : 13, color: '#dc2626', flexShrink: 0 }}
        />
      )}
      <span>{cfg.label}</span>
    </span>
  )
}

export function getClinicalSummary(report) {
  const assessment = report?.clinical_assessment ?? report?.clinicalAssessment ?? null
  if (report?.topic !== 'CONSULTATION' && !assessment) {
    return {
      state: 'NONE',
      label: '—',
      sub: '',
      color: '#94a3b8',
      dot: '#cbd5e1',
      isDanger: false,
    }
  }
  if (!assessment) {
    return {
      state: 'PENDING',
      label: 'Chưa nhận ca',
      sub: 'Chờ dược sĩ thẩm định',
      color: '#64748b',
      dot: '#cbd5e1',
      isDanger: false,
    }
  }

  const status = String(assessment.status || '').toUpperCase().trim()
  const reviewerName =
    assessment.reviewer?.full_name ||
    assessment.reviewer?.fullName ||
    assessment.reviewer_name ||
    'DS kiểm duyệt'
  const hasRequestInfo = Boolean((assessment.request_info_notes || '').trim())

  if (status === 'CLAIMED') {
    if (hasRequestInfo) {
      return {
        state: 'CLAIMED_INFO',
        label: 'Đề nghị hỏi thêm',
        sub: reviewerName,
        color: '#b45309',
        dot: '#f59e0b',
        isDanger: false,
        isBold: true,
      }
    }
    return {
      state: 'CLAIMED',
      label: 'Đang thẩm định',
      sub: reviewerName,
      color: '#1e40af',
      dot: '#3b82f6',
      isDanger: false,
    }
  }

  const finding = String(assessment.finding || '').toUpperCase().trim()
  const map = {
    UNSAFE: {
      state: 'COMPLETED',
      label: 'Nguy hiểm (UNSAFE)',
      color: '#b91c1c',
      dot: '#dc2626',
      isDanger: true,
      isBold: true,
    },
    INAPPROPRIATE: {
      state: 'COMPLETED',
      label: 'Chưa phù hợp',
      color: '#c2410c',
      dot: '#ea580c',
      isDanger: false,
      isBold: true,
    },
    MINOR_ISSUE: {
      state: 'COMPLETED',
      label: 'Có sơ suất nhỏ',
      color: '#b45309',
      dot: '#d97706',
      isDanger: false,
    },
    APPROPRIATE: {
      state: 'COMPLETED',
      label: 'Phù hợp chuyên môn',
      color: '#15803d',
      dot: '#16a34a',
      isDanger: false,
    },
    INSUFFICIENT_EVIDENCE: {
      state: 'COMPLETED',
      label: 'Chưa đủ bằng chứng',
      color: '#475569',
      dot: '#64748b',
      isDanger: false,
    },
  }
  const cfg = map[finding] || {
    state: 'COMPLETED',
    label: 'Đã thẩm định',
    color: '#334155',
    dot: '#64748b',
    isDanger: false,
  }

  return {
    ...cfg,
    sub: reviewerName,
  }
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
  if (isResolved) {
    return { text: 'Đã hoàn tất', isOverdue: false, isWarning: false }
  }
  if (!createdAt) {
    return { text: '—', isOverdue: false, isWarning: false }
  }

  const created = new Date(createdAt).getTime()
  if (isNaN(created)) return { text: '—', isOverdue: false, isWarning: false }

  const diffMs = Math.max(0, Date.now() - created)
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
    const nameStr = String(pharmacistName)
    const sessionRef = consultation?.id || report?.session_id
    return {
      title: nameStr.startsWith('DS.') ? nameStr : `DS. ${nameStr}`,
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

        {/* Sắp xếp theo mức độ ưu tiên (sortBy: priority) */}
        <select
          value={filters.sortBy || ''}
          onChange={(e) => onFilterChange({ ...filters, sortBy: e.target.value })}
          aria-label="Sắp xếp khiếu nại"
          style={{ minWidth: 165, borderRadius: 6 }}
        >
          <option value="">Sắp xếp: Thời gian chờ</option>
          <option value="priority">Sắp xếp: Ưu tiên cao trước</option>
        </select>
      </div>

      {/* ── BẢNG DỮ LIỆU (7 CỘT CÂN ĐỐI · TRÁNH DÀN TRẢI & AI-SLOP) ── */}
      <div className="table-wrap" style={{ overflowX: 'auto', minHeight: 280 }}>
        <table
          style={{
            width: '100%',
            minWidth: 960,
            tableLayout: 'fixed',
            borderCollapse: 'collapse',
            textAlign: 'left',
          }}
        >
          <colgroup>
            <col style={{ width: '15%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '27%' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '7%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>NGƯỜI GỬI</th>
              <th>LIÊN QUAN ĐẾN</th>
              <th>NỘI DUNG PHẢN ÁNH</th>
              <th>THẨM ĐỊNH Y KHOA</th>
              <th>ƯU TIÊN & ĐÃ CHỜ</th>
              <th>TRẠNG THÁI</th>
              <th style={{ textAlign: 'right' }}>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skel-${i}`}>
                  <td><div style={{ width: '85%', height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: '85%', height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: '92%', height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: '80%', height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: '72%', height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td><div style={{ width: 80, height: 16, background: '#f1f5f9', borderRadius: 4 }} /></td>
                  <td style={{ textAlign: 'right' }}><div style={{ width: 52, height: 26, background: '#f1f5f9', borderRadius: 4, marginLeft: 'auto' }} /></td>
                </tr>
              ))
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center' }}>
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
                const clinical = getClinicalSummary(report)
                const reason = report.reason || report.content || report.description || 'Không có mô tả chi tiết'
                const isPharmacistFlagged = Boolean(
                  report.pharmacist_flagged ||
                  report.session?.pharmacist?.flagged ||
                  report.consultation?.pharmacist?.flagged ||
                  report.consultation_session?.pharmacist?.flagged
                )

                return (
                  <tr
                    key={report.id || refCode}
                    onClick={() => onSelectReport(report)}
                    style={{ cursor: 'pointer', transition: 'background-color 0.12s ease' }}
                  >
                    {/* 1. Người gửi */}
                    <td>
                      <div className="ut-person-text" style={{ lineHeight: 1.35, minWidth: 0 }}>
                        <strong
                          title={fullName}
                          style={{
                            fontSize: 13,
                            color: 'var(--ink)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {fullName}
                        </strong>
                        <span
                          title={phone || email || ''}
                          style={{
                            fontSize: 11.5,
                            color: 'var(--muted)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {phone || email || '—'}
                        </span>
                      </div>
                    </td>

                    {/* 2. Liên quan đến (Dược sĩ hoặc phiên tư vấn) */}
                    <td>
                      <div className="ut-person-text" style={{ lineHeight: 1.35, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong
                            title={target.title}
                            style={{
                              fontSize: 13,
                              color: target.isPharmacist ? 'var(--forest)' : 'var(--ink)',
                              fontWeight: 500,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {target.title}
                          </strong>
                          {isPharmacistFlagged && (
                            <span
                              className="status-pill warn"
                              style={{
                                fontSize: 10.5,
                                padding: '1px 6px',
                                lineHeight: 1.2,
                              }}
                              title="Dược sĩ này đang có cờ cảnh báo khiếu nại"
                            >
                              Cần chú ý
                            </span>
                          )}
                        </div>
                        <span
                          title={target.sub}
                          style={{
                            fontSize: 11.5,
                            color: 'var(--muted)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {target.sub}
                        </span>
                      </div>
                    </td>

                    {/* 3. Nội dung phản ánh (Gộp Chủ đề & Đính kèm thành dòng phụ chú tinh gọn) */}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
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
                            wordBreak: 'break-word',
                          }}
                        >
                          {reason}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 11.5,
                            color: 'var(--muted)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span>{topicCfg.label}</span>
                          {attachCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3.5,
                                  color: 'var(--forest)',
                                  fontWeight: 500,
                                }}
                              >
                                <MessageSquare style={{ width: 11.5, height: 11.5 }} />
                                {attachCount} tin nhắn
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* 4. Thẩm định y khoa (UC-93, UC-94) */}
                    <td>
                      {!clinical || clinical.state === 'NONE' ? (
                        <span style={{ fontSize: 12, color: '#94a3b8' }}>—</span>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, lineHeight: 1.35 }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              fontSize: 12,
                              fontWeight: clinical.isDanger ? 700 : 500,
                              color: clinical.color,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: '50%',
                                backgroundColor: clinical.dot,
                                flexShrink: 0,
                              }}
                            />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {clinical.label}
                            </span>
                          </div>
                          {clinical.sub && (
                            <span
                              title={clinical.sub}
                              style={{
                                fontSize: 11,
                                color: 'var(--muted)',
                                paddingLeft: 12,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {clinical.sub}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* 5. Ưu tiên & Đã chờ */}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, lineHeight: 1.35 }}>
                        <PriorityBadge priority={report.priority || 'NORMAL'} minimal />
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: waiting.isOverdue ? 600 : 400,
                            color: waiting.isOverdue
                              ? '#dc2626'
                              : waiting.isWarning
                              ? '#b45309'
                              : 'var(--muted)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isResolved || waiting.text === '—' ? waiting.text : `Đã chờ ${waiting.text}`}
                        </span>
                      </div>
                    </td>

                    {/* 6. Trạng thái */}
                    <td>
                      <span className={`status ${statusCfg.tone}`}>
                        <i aria-hidden="true" />
                        {statusCfg.label}
                      </span>
                    </td>

                    {/* 7. Thao tác */}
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
