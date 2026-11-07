import { useState, useEffect, useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCcw } from 'lucide-react'
import { getAdminReports } from '../services/api'
import ReportStats from '../components/report-mgmt/ReportStats'
import ReportTable, { formatWaitingTime } from '../components/report-mgmt/ReportTable'
import ReportDetailModal from '../components/report-mgmt/ReportDetailModal'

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
  const [error, setError] = useState(null)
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
      setError(null)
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
        const rawItems = Array.isArray(res)
          ? res
          : res?.reports || res?.content || res?.items || res?.data || []
        const items = Array.isArray(rawItems) ? rawItems : []
        const totalItems = Number(res?.total_items ?? res?.totalElements ?? res?.total ?? items.length) || 0
        const totalPages =
          Number(res?.total_pages ?? res?.totalPages ?? Math.max(1, Math.ceil(totalItems / (pagination.size || 10)))) || 1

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
        console.error('[ReportManagement] Lỗi gọi API getAdminReports:', err)
        setReports([])
        setAllRawReports([])
        setPagination((prev) => ({ ...prev, page: 0, totalPages: 1, totalItems: 0 }))
        setError(err?.message || 'Không thể tải danh sách khiếu nại từ máy chủ.')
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

      {/* ── ERROR STRIP / TOAST THÔNG BÁO ── */}
      {error && (
        <div className="error-strip" role="alert" style={{ marginBottom: 14 }}>
          <span>⚠ {error}</span>
        </div>
      )}

      {toast && (
        <div className="pa-toast" role="status" style={{ marginBottom: 14 }}>
          <span>✓ {typeof toast === 'string' ? toast : toast?.text || toast?.message || 'Thao tác thành công'}</span>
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
