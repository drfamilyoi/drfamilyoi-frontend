import { useState, useEffect, useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCcw } from 'lucide-react'
import { getAdminReports } from '../services/api'
import ReportStats from '../components/report-mgmt/ReportStats'
import ReportTable, { formatWaitingTime } from '../components/report-mgmt/ReportTable'
import ReportDetailModal from '../components/report-mgmt/ReportDetailModal'

// Dữ liệu mẫu khởi đầu phòng trường hợp backend đang khởi động
const SEED_REPORTS = [
  {
    id: '1',
    reference: 'KN000001',
    topic: 'CONSULTATION',
    status: 'OPEN',
    priority: 'HIGH',
    // Tạo từ 2 ngày trước -> Quá hạn SLA cần ưu tiên xử lý trước!
    created_at: new Date(Date.now() - 3600000 * 52).toISOString(),
    reporter: {
      full_name: 'Nguyễn Thị Lan',
      phone: '0903123456',
      email: 'lan.nguyen@gmail.com',
      role: 'Bệnh nhân',
    },
    session_id: 'SS-0921',
    pharmacist_name: 'Lê Hải Yến',
    consultation: {
      id: 'SS-0921',
      pharmacist_name: 'DS. Lê Hải Yến',
      topic: 'Tư vấn sử dụng thuốc kháng sinh Cefixime',
      start_time: new Date(Date.now() - 3600000 * 53).toISOString(),
    },
    reason: 'Dược sĩ tư vấn sai liều dùng thuốc kháng sinh cho mẹ tôi có tiền sử suy thận.',
    clinical_assessment: {
      id: 'ass-1',
      finding: 'UNSAFE',
      rationale: 'Chỉ định liều vượt ngưỡng an toàn đối với bệnh nhân có tiền sử suy thận.',
      status: 'COMPLETED',
      request_info_notes: 'Đề nghị Admin hỏi thêm bệnh nhân ảnh chụp toa thuốc cũ.',
      created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
      completed_at: new Date(Date.now() - 3600000 * 47.5).toISOString(),
      locked_at: null,
      label: 'Đánh giá chuyên môn (Tham vấn)',
      reviewer: {
        id: 'rev-1',
        full_name: 'DS. Lê Văn C',
        email: 'levanc@drfamilyoi.vn',
        avatar_url: null,
      },
    },
    attachments: [
      {
        id: 'msg-1',
        sender_type: 'USER',
        sender_name: 'Nguyễn Thị Lan',
        content: 'Chào dược sĩ, mẹ tôi 65 tuổi uống liều này có bị ảnh hưởng dạ dày không?',
        sent_at: new Date(Date.now() - 3600000 * 52.8).toISOString(),
      },
      {
        id: 'msg-2',
        sender_type: 'PHARMACIST',
        sender_name: 'DS. Lê Hải Yến',
        content: 'Bác nên uống sau ăn 30 phút nhé ạ.',
        sent_at: new Date(Date.now() - 3600000 * 52.7).toISOString(),
      },
      {
        id: 'msg-3',
        sender_type: 'USER',
        sender_name: 'Nguyễn Thị Lan',
        content: 'Còn nếu bị đau bụng thì ngưng hay uống tiếp ạ?',
        sent_at: new Date(Date.now() - 3600000 * 52.5).toISOString(),
      },
    ],
    related_payments: [
      {
        id: 'pay-1',
        reference: 'VNPAY_CS_0921',
        amount_vnd: 50000,
        gateway: 'VNPAY',
        status: 'PAID',
        created_at: new Date(Date.now() - 3600000 * 53.5).toISOString(),
      },
    ],
    admin_notes: '',
  },
  {
    id: '2',
    reference: 'KN000002',
    topic: 'PAYMENT',
    status: 'IN_PROGRESS',
    priority: 'NORMAL',
    clinical_assessment: null,
    // Tạo 8 giờ trước
    created_at: new Date(Date.now() - 3600000 * 8).toISOString(),
    reporter: {
      full_name: 'Trần Minh Hoàng',
      phone: '0912345678',
      email: 'hoang.tran@outlook.com',
      role: 'Chủ hộ gia đình',
    },
    session_id: null,
    pharmacist_name: null,
    consultation: null,
    reason: 'Tôi đã thanh toán gói Gia Đình qua MoMo nhưng tài khoản chưa được nâng cấp và số dư vẫn trừ.',
    attachments: [],
    related_payments: [
      {
        id: 'pay-2',
        reference: 'MOMO_PKG_3382',
        amount_vnd: 199000,
        gateway: 'MOMO',
        status: 'PAID',
        created_at: new Date(Date.now() - 3600000 * 8.5).toISOString(),
      },
    ],
    admin_notes: 'Đã liên hệ đối tác MoMo đối soát giao dịch mã MOMO_PKG_3382.',
  },
  {
    id: '3',
    reference: 'KN000003',
    topic: 'TECHNICAL',
    status: 'RESOLVED',
    priority: 'LOW',
    clinical_assessment: null,
    // Tạo 3 ngày trước, đã giải quyết
    created_at: new Date(Date.now() - 3600000 * 72).toISOString(),
    reporter: {
      full_name: 'Phạm Thu Hà',
      phone: '0988776655',
      email: 'thuha.pham@gmail.com',
      role: 'Người chăm sóc',
    },
    session_id: null,
    pharmacist_name: null,
    consultation: null,
    reason: 'Ứng dụng bị văng khi bấm mở camera quét mã đơn thuốc tại màn hình tạo lịch nhắc.',
    attachments: [],
    related_payments: [],
    admin_notes: 'Đã hướng dẫn người dùng cấp quyền camera trong Cài đặt iOS.',
  },
]

const PRIORITY_WEIGHT = {
  HIGH: 3,
  NORMAL: 2,
  LOW: 1,
}

/**
 * Sắp xếp mặc định chuẩn LILO (Last In, Last Out) hoặc theo priority:
 * Cũ nhất lên đầu (created_at asc), mới nhất ở cuối danh sách.
 * Tie-breaker theo id/reference để đảm bảo thứ tự xác định 100%.
 * Chỉ dùng cho fallback seed data khi gọi API thất bại.
 */
function sortReportsLilo(list = [], sortBy = '') {
  return [...list].sort((a, b) => {
    if (sortBy === 'priority') {
      const pA = PRIORITY_WEIGHT[String(a.priority || 'NORMAL').toUpperCase()] || 2
      const pB = PRIORITY_WEIGHT[String(b.priority || 'NORMAL').toUpperCase()] || 2
      if (pA !== pB) return pB - pA
    }
    const timeA = new Date(a.created_at || 0).getTime()
    const timeB = new Date(b.created_at || 0).getTime()
    if (timeA !== timeB) return timeA - timeB
    const idA = String(a.id || a.reference || '')
    const idB = String(b.id || b.reference || '')
    return idA.localeCompare(idB)
  })
}

/**
 * ReportManagement Page
 * Quản lý Khiếu nại & Hỗ trợ dành cho Admin (route `/tickets`).
 * Tiêu đề cỡ lớn chuẩn var(--serif) 41px đồng bộ với các trang khác.
 * 3 thẻ thống kê chỉ số rõ ràng, lọc nhanh, không lặp lại ý nghĩa.
 */
export default function ReportManagement() {
  const location = useLocation()
  const [reports, setReports] = useState([])
  const [allRawReports, setAllRawReports] = useState([])
  const [pagination, setPagination] = useState({ page: 0, totalPages: 1, totalItems: 0, size: 10 })
  const [filters, setFilters] = useState({ search: '', status: 'ALL', topic: 'ALL', sortBy: '' })

  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [selectedReport, setSelectedReport] = useState(() => {
    const openItem = location.state?.openItem
    const openId = location.state?.openId
    if (openItem || openId) {
      return openItem || { id: openId, status: 'OPEN' }
    }
    return null
  })

  useEffect(() => {
    if (location.state?.openId || location.state?.openItem) {
      window.history.replaceState({}, '')
    }
  }, [location.state])

  // Auto dismiss toast sau 4 giây
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const fetchReports = useCallback(
    async (currentPage = pagination.page, currentFilters = filters) => {
      setLoading(true)
      try {
        const params = {
          page: currentPage + 1,
          size: pagination.size || 10,
          search: currentFilters.search?.trim() || undefined,
          status:
            currentFilters.status !== 'ALL' && currentFilters.status !== 'PENDING'
              ? currentFilters.status
              : undefined,
          topic: currentFilters.topic !== 'ALL' ? currentFilters.topic : undefined,
          sortBy: currentFilters.sortBy || undefined,
        }

        const res = await getAdminReports(params)
        const items = Array.isArray(res)
          ? res
          : res?.reports || res?.content || res?.items || res?.data || []
        const totalItems = res?.total_items ?? res?.totalElements ?? res?.total ?? items.length
        const totalPages =
          res?.total_pages ?? res?.totalPages ?? Math.max(1, Math.ceil(totalItems / (pagination.size || 10)))

        // Giữ nguyên 100% thứ tự LILO (created_at.asc,id.asc) hoặc sortBy do Backend đã sắp xếp và phân trang
        const finalItems =
          currentFilters.status === 'PENDING'
            ? items.filter((r) => r?.status !== 'RESOLVED')
            : items

        setReports(finalItems)
        setAllRawReports(items)
        setPagination((prev) => ({
          ...prev,
          page: currentPage,
          totalItems,
          totalPages,
        }))
      } catch (err) {
        console.warn('[ReportManagement] Lỗi gọi API getAdminReports, dùng seed data:', err)

        const sortedSeed = sortReportsLilo(SEED_REPORTS, currentFilters.sortBy)
        setAllRawReports(sortedSeed)

        const filteredSeed = sortedSeed.filter((item) => {
          if (currentFilters.status !== 'ALL') {
            if (currentFilters.status === 'PENDING') {
              if (item.status === 'RESOLVED') return false
            } else if (item.status !== currentFilters.status) {
              return false
            }
          }
          if (currentFilters.topic !== 'ALL' && item.topic !== currentFilters.topic) return false
          if (currentFilters.search) {
            const q = currentFilters.search.toLowerCase()
            const match =
              (item.reporter?.full_name || '').toLowerCase().includes(q) ||
              (item.pharmacist_name && item.pharmacist_name.toLowerCase().includes(q)) ||
              (item.reason || '').toLowerCase().includes(q)
            if (!match) return false
          }
          return true
        })

        setReports(filteredSeed)
        setPagination({ page: 0, totalPages: 1, totalItems: filteredSeed.length, size: 10 })
      } finally {
        setLoading(false)
      }
    },
    [pagination.size, pagination.page, filters]
  )

  useEffect(() => {
    fetchReports(0, filters)
  }, [filters])

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters)
    setPagination((prev) => ({ ...prev, page: 0 }))
  }

  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }))
    fetchReports(newPage, filters)
  }

  const handleReportUpdated = (updatedReport, message) => {
    if (message) setToast(message)

    setReports((prev) =>
      prev.map((r) => {
        const idA = r.id || r._id || r.reference
        const idB = updatedReport.id || updatedReport._id || updatedReport.reference
        return idA === idB ? { ...r, ...updatedReport } : r
      })
    )

    fetchReports(pagination.page, filters)
  }

  // Tính số liệu cho 3 thẻ thống kê
  const stats = useMemo(() => {
    const list = Array.isArray(allRawReports) && allRawReports.length > 0 ? allRawReports : reports || []
    return {
      total: list.length,
      open: list.filter((r) => r?.status === 'OPEN').length,
      in_progress: list.filter((r) => r?.status === 'IN_PROGRESS').length,
      resolved: list.filter((r) => r?.status === 'RESOLVED').length,
      overdue: list.filter((r) => r?.status !== 'RESOLVED' && formatWaitingTime(r?.created_at)?.isOverdue).length,
      high_priority: list.filter(
        (r) => r?.status !== 'RESOLVED' && String(r?.priority || '').toUpperCase() === 'HIGH'
      ).length,
    }
  }, [allRawReports, reports])

  return (
    <>
      {/* ── HEADER TIÊU ĐỀ LỚN CHUẨN VAR(--SERIF) ĐỒNG BỘ TUYỆT ĐỐI VỚI CÁC TRANG QUẢN LÝ ── */}
      <header className="page-header">
        <div>
          <h1>Khiếu nại & Hỗ trợ</h1>
          <p>Tiếp nhận, đối soát bằng chứng và xử lý phản ánh từ người dùng.</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={() => fetchReports(pagination.page, filters)}
            disabled={loading}
            title="Tải lại dữ liệu"
          >
            <RefreshCcw
              className="icon-sm"
              style={{
                width: 14,
                height: 14,
                animation: loading ? 'spin 1s linear infinite' : 'none',
              }}
              aria-hidden="true"
            />
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      {/* ── TOAST THÔNG BÁO ── */}
      {toast && (
        <div className="pa-toast" role="status" style={{ marginBottom: 14 }}>
          <span>✓ {toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{
              background: 'transparent',
              border: 0,
              cursor: 'pointer',
              color: 'inherit',
              padding: '0 4px',
              fontSize: 14,
            }}
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── 3 THẺ CHỈ SỐ TỔNG QUAN (CỐ ĐỊNH, KHÔNG BẤM ĐƯỢC) ── */}
      <ReportStats stats={stats} />

      {/* ── BẢNG DANH SÁCH & BỘ LỌC ── */}
      <ReportTable
        reports={reports}
        loading={loading}
        pagination={pagination}
        filters={filters}
        onFilterChange={handleFilterChange}
        onPageChange={handlePageChange}
        onSelectReport={(rep) => setSelectedReport(rep)}
      />

      {/* ── MODAL CHI TIẾT & XỬ LÝ (CHIA TAB) ── */}
      <ReportDetailModal
        open={Boolean(selectedReport)}
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
        onUpdated={handleReportUpdated}
      />
    </>
  )
}
