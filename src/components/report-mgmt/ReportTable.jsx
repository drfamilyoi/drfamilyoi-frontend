import { useState, useEffect } from 'react'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Search,
} from 'lucide-react'
import {
  PRIORITIES,
  ALL_CATEGORIES,
  QueueBadge,
  getCategoryLabel,
  resolveAdminName,
  formatAdminLabel,
  isClinicalReportScope,
  resolveClinicalReviewerName,
} from './reportConstants'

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
  OPEN: { label: 'Mới tiếp nhận', tone: 'danger' },
  IN_PROGRESS: { label: 'Đang xử lý', tone: 'warn' },
  RESOLVED: { label: 'Đã giải quyết', tone: 'ok' },
}

export { PRIORITIES }

export function PriorityBadge({ priority = 'NORMAL' }) {
  const key = String(priority || 'NORMAL').toUpperCase().trim()
  if (key === 'HIGH') {
    return <span style={{ color: '#b91c1c', fontWeight: 600 }}>Cao</span>
  }
  if (key === 'LOW') {
    return <span className="ut-cell-muted">Thấp</span>
  }
  return <span>Bình thường</span>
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

export function getRelatedTarget(report) {
  if (!report) return { title: 'Hệ thống', sub: null, isPharmacist: false }

  const consultation = report?.consultation || report?.consultation_session || report?.session
  const pharmacist = consultation?.pharmacist || report?.pharmacist || report?.target_pharmacist
  const pharmacistName =
    consultation?.pharmacist_name ||
    consultation?.pharmacist?.full_name ||
    consultation?.pharmacist?.fullName ||
    pharmacist?.full_name ||
    pharmacist?.fullName ||
    report?.pharmacist_name ||
    report?.target_pharmacist_name ||
    null

  const sessionRef =
    consultation?.id ||
    report?.session_id ||
    report?.consultation_id ||
    report?.consultation_session_id

  if (pharmacistName) {
    const nameStr = String(pharmacistName).trim()
    return {
      title: nameStr.startsWith('DS.') ? nameStr : `DS. ${nameStr}`,
      sub: sessionRef ? `Phiên #${String(sessionRef).slice(0, 6)}` : 'Phiên tư vấn',
      isPharmacist: true,
    }
  }

  if (report?.target_pharmacist_id || report?.pharmacist_id) {
    const rawId = String(report.target_pharmacist_id || report.pharmacist_id)
    return {
      title: `Dược sĩ (${rawId.slice(0, 8)})`,
      sub: sessionRef ? `Phiên #${String(sessionRef).slice(0, 6)}` : 'Phiên tư vấn',
      isPharmacist: true,
    }
  }

  // Nếu người bị phản ánh là Bệnh nhân (ví dụ: Dược sĩ khiếu nại bệnh nhân)
  const targetUser = report?.target_user || report?.reported_user
  const targetUserName = targetUser?.full_name || targetUser?.fullName || report?.target_user_name
  if (targetUserName) {
    return {
      title: String(targetUserName).trim(),
      sub: 'Bệnh nhân',
      isPharmacist: false,
    }
  }

  const cat = String(report?.category || '').toUpperCase().trim()
  const topic = String(report?.topic || '').toUpperCase().trim()

  if (
    cat === 'CONSULTATION_QUALITY' ||
    cat === 'PHARMACIST_CONDUCT' ||
    cat === 'SAFETY' ||
    topic === 'CONSULTATION' ||
    sessionRef
  ) {
    return {
      title: 'Phiên tư vấn',
      sub: sessionRef ? `Phiên #${String(sessionRef).slice(0, 6)}` : 'Dược sĩ phụ trách',
      isPharmacist: true,
    }
  }

  if (cat === 'PAYMENT' || cat === 'PAYOUT' || topic === 'PAYMENT') {
    const pay = report?.related_payments?.[0] || report?.payments?.[0]
    return {
      title: cat === 'PAYOUT' ? 'Đối soát thu nhập' : pay?.gateway ? `Cổng ${pay.gateway}` : 'Thanh toán dịch vụ',
      sub: pay?.reference || (cat === 'PAYOUT' ? 'Thu nhập dược sĩ' : 'Gói dịch vụ'),
      isPharmacist: false,
    }
  }

  if (cat === 'TECHNICAL' || topic === 'TECHNICAL') {
    return {
      title: 'Ứng dụng DrFamilyOi',
      sub: 'Tính năng hệ thống',
      isPharmacist: false,
    }
  }

  return {
    title: 'Hệ thống',
    sub: null,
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

export function formatAssigneeLabel(report, adminMap = {}) {
  const assignee = report?.assignee || report?.assigned_user || report?.assigned_to_user
  if (assignee) {
    return formatAdminLabel(assignee)
  }
  if (report?.assigned_to_name) {
    const name = String(report.assigned_to_name).trim()
    return /^qtv(\.|\s|$)/i.test(name) ? name : `QTV. ${name}`
  }
  if (report?.assigned_to) {
    return resolveAdminName(report.assigned_to, adminMap)
  }
  return null
}

/**
 * ReportTable Component
 */
export default function ReportTable({
  reports = [],
  loading = false,
  pagination = { page: 0, totalPages: 1, totalItems: 0, size: 10 },
  filters = {
    search: '',
    status: 'ALL',
    topic: 'ALL',
    queue: 'ALL',
    priority: 'ALL',
    category: 'ALL',
    assignee: 'ALL',
  },
  onFilterChange,
  onPageChange,
  onSelectReport,
  onClaimReport,
  claimingId = null,
  adminList = [],
  adminMap = {},
  userMap = {},
  routingRules = null,
}) {
  const [searchInput, setSearchInput] = useState(filters.search || '')

  useEffect(() => {
    setSearchInput(filters.search || '')
  }, [filters.search])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== (filters.search || '')) {
        onFilterChange({ ...filters, search: searchInput })
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const handleQueueChange = (queueVal) => {
    onFilterChange({ ...filters, queue: queueVal })
  }

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      {/* ── THANH TAB LỌC HÀNG CHỜ (QUEUE TABS ĐỒNG BỘ DESIGN SYSTEM) ── */}
      <div className="pm-modal-tabs" style={{ padding: '0 16px' }}>
        {[
          { key: 'ALL', label: 'Tất cả hàng chờ' },
          { key: 'SAFETY', label: 'An toàn' },
          { key: 'CLINICAL', label: 'Chuyên môn' },
          { key: 'FINANCE', label: 'Tài chính' },
          { key: 'SUPPORT', label: 'Hỗ trợ' },
        ].map((q) => {
          const isActive = (filters.queue || 'ALL') === q.key
          return (
            <button
              key={q.key}
              type="button"
              className={`pm-modal-tab ${isActive ? 'active' : ''}`}
              onClick={() => handleQueueChange(q.key)}
            >
              <span>{q.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── TOOLBAR TÌM KIẾM & BỘ LỌC ── */}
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
        <div className="search" style={{ flex: '1 1 240px', minWidth: 200 }}>
          <Search aria-hidden="true" style={{ width: 15, height: 15, color: 'var(--muted)' }} />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm theo tên người gửi, dược sĩ, số điện thoại, nội dung..."
            aria-label="Tìm kiếm khiếu nại"
          />
        </div>

        {/* Lọc theo Danh mục */}
        <select
          value={filters.category || 'ALL'}
          onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
          aria-label="Lọc theo danh mục"
          style={{ minWidth: 150, borderRadius: 6 }}
        >
          <option value="ALL">Tất cả danh mục</option>
          {ALL_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        {/* Lọc theo Mức ưu tiên */}
        <select
          value={filters.priority || 'ALL'}
          onChange={(e) => onFilterChange({ ...filters, priority: e.target.value })}
          aria-label="Lọc theo mức ưu tiên"
          style={{ minWidth: 135, borderRadius: 6 }}
        >
          <option value="ALL">Tất cả ưu tiên</option>
          <option value="HIGH">Cao</option>
          <option value="NORMAL">Bình thường</option>
          <option value="LOW">Thấp</option>
        </select>

        {/* Lọc theo Trạng thái */}
        <select
          value={filters.status || 'ALL'}
          onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
          aria-label="Lọc theo trạng thái"
          style={{ minWidth: 145, borderRadius: 6 }}
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="PENDING">Cần xử lý (Tồn đọng)</option>
          <option value="OPEN">Mới tiếp nhận</option>
          <option value="IN_PROGRESS">Đang xử lý</option>
          <option value="RESOLVED">Đã giải quyết</option>
        </select>
      </div>

      {/* ── BẢNG DỮ LIỆU ── */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: '18%' }}>NGƯỜI GỬI</th>
              <th style={{ width: '18%' }}>ĐỐI TƯỢNG</th>
              <th style={{ width: '22%' }}>DANH MỤC</th>
              <th style={{ width: '10%' }}>ƯU TIÊN</th>
              <th style={{ width: '15%' }}>NGƯỜI PHỤ TRÁCH</th>
              <th style={{ width: '12%' }}>TRẠNG THÁI</th>
              <th style={{ textAlign: 'right', width: '5%', minWidth: 90 }}>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                  Đang tải danh sách khiếu nại từ máy chủ…
                </td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                  Không tìm thấy khiếu nại phù hợp.
                </td>
              </tr>
            ) : (
              reports.map((report) => {
                const refCode = getReferenceCode(report)
                const { fullName, email, phone } = getReporterInfo(report)
                const target = getRelatedTarget(report)
                const isResolved = report.status === 'RESOLVED'
                const statusCfg = STATUSES[report.status] || { label: report.status || 'Chưa rõ', tone: '' }
                const isClinicalScope = isClinicalReportScope(report, routingRules)
                const clinicalReviewerName = isClinicalScope
                  ? resolveClinicalReviewerName(report, { ...adminMap, ...userMap })
                  : ''
                const assigneeName = isClinicalScope
                  ? clinicalReviewerName || 'Chưa phân công'
                  : formatAssigneeLabel(report, adminMap)
                const isUnassigned =
                  !assigneeName || assigneeName === 'Chưa giao' || assigneeName === 'Chưa phân công'
                const canClaim = !isClinicalScope && !report.assigned_to && !isResolved
                const isClaiming = claimingId === (report.id || report._id)
                const catLabel = getCategoryLabel(report)

                return (
                  <tr
                    key={report.id || refCode}
                    onClick={() => onSelectReport(report)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* 1. Người gửi */}
                    <td>
                      <div className="ut-person-text">
                        <strong title={fullName}>{fullName}</strong>
                        <span title={phone || email || ''}>{phone || email || '—'}</span>
                      </div>
                    </td>

                    {/* 2. Đối tượng bị phản ánh */}
                    <td>
                      <div className="ut-person-text">
                        <strong
                          title={target.title}
                          style={{
                            color: target.isPharmacist ? 'var(--forest)' : 'inherit',
                            fontWeight: target.isPharmacist ? 600 : 400,
                          }}
                        >
                          {target.title}
                        </strong>
                        {target.sub && <span title={target.sub}>{target.sub}</span>}
                      </div>
                    </td>

                    {/* 3. Danh mục */}
                    <td className="ut-cell-text" title={catLabel}>
                      {catLabel}
                    </td>

                    {/* 4. Ưu tiên */}
                    <td className="ut-cell-text">
                      <PriorityBadge priority={report.priority || 'NORMAL'} />
                    </td>

                    {/* 5. Người phụ trách */}
                    <td className="ut-cell-text">
                      {!isUnassigned ? (
                        <span title={assigneeName}>{assigneeName}</span>
                      ) : (
                        <span className="ut-cell-muted">{assigneeName || 'Chưa giao'}</span>
                      )}
                    </td>

                    {/* 6. Trạng thái */}
                    <td>
                      <span className={`ut-state ${statusCfg.tone || ''}`}>
                        {statusCfg.label}
                      </span>
                    </td>

                    {/* 7. Thao tác */}
                    <td style={{ textAlign: 'right' }}>
                      <div className="ut-actions">
                        {canClaim && onClaimReport && (
                          <button
                            type="button"
                            className="btn"
                            disabled={isClaiming}
                            onClick={(e) => {
                              e.stopPropagation()
                              onClaimReport(report)
                            }}
                            title="Nhận xử lý ca khiếu nại này"
                            style={{
                              height: 28,
                              padding: '0 10px',
                              fontSize: 12,
                              fontWeight: 600,
                              borderRadius: 6,
                              whiteSpace: 'nowrap',
                              lineHeight: 1,
                            }}
                          >
                            <span>{isClaiming ? 'Đang nhận...' : 'Nhận ca'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="user-row-expand-btn"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectReport(report)
                          }}
                          title="Xem chi tiết khiếu nại"
                          aria-label={`Xem chi tiết khiếu nại ${refCode}`}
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
