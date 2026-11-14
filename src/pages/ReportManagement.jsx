import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCcw } from 'lucide-react'
import {
  getAdminReports,
  claimAdminReport,
  getAdminUsers,
  getPharmacists,
  getClinicalReviewers,
  getReportRoutingRules,
} from '../services/api'
import { supabase } from '../services/supabase'
import ReportStats from '../components/report-mgmt/ReportStats'
import ReportTable from '../components/report-mgmt/ReportTable'
import ReportDetailModal from '../components/report-mgmt/ReportDetailModal'
import RoutingRulesModal from '../components/report-mgmt/RoutingRulesModal'
import {
  DEFAULT_ROUTING_RULES,
  resolveReportQueue,
  resolveReportPriority,
  sortReportsForQueue,
  extractClinicalAssessment,
} from '../components/report-mgmt/reportConstants'

/**
 * ReportManagement Page
 * Quản lý Khiếu nại & Hỗ trợ dành cho Admin (route `/tickets`).
 * Phân luồng hàng chờ (Routing queues), mức độ ưu tiên và gán người xử lý.
 */
export default function ReportManagement() {
  const location = useLocation()
  const [reports, setReports] = useState([])
  const [allRawReports, setAllRawReports] = useState([])
  const [adminList, setAdminList] = useState([])
  const [clinicalReviewers, setClinicalReviewers] = useState([])
  const [routingRules, setRoutingRules] = useState(DEFAULT_ROUTING_RULES)
  const clinicalCacheRef = useRef({})
  const [pagination, setPagination] = useState({ page: 0, totalPages: 1, totalItems: 0, size: 10 })
  const [filters, setFilters] = useState({
    search: '',
    status: 'ALL',
    topic: 'ALL',
    queue: 'ALL',
    priority: 'ALL',
    category: 'ALL',
    assignee: 'ALL',
    sortBy: '',
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [openRoutingRules, setOpenRoutingRules] = useState(false)
  const [claimingId, setClaimingId] = useState(null)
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

  // Tải danh sách Admin 1 lần để tra cứu tên người phụ trách & bộ lọc
  useEffect(() => {
    let mounted = true
    const loadAdmins = async () => {
      try {
        const list = await getAdminUsers()
        if (!mounted) return

        let currentAdmin = null
        try {
          const { data } = await supabase.auth.getUser()
          if (data?.user) {
            currentAdmin = {
              id: data.user.id,
              full_name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || 'Administrator',
              username: data.user.user_metadata?.username || (data.user.email ? data.user.email.split('@')[0] : 'admin'),
              email: data.user.email,
              role: 'ADMIN',
            }
          }
        } catch {}

        const merged = Array.isArray(list) ? [...list] : []
        if (currentAdmin && !merged.some((a) => String(a.id || a.user_id) === String(currentAdmin.id))) {
          merged.unshift(currentAdmin)
        }
        setAdminList(merged)
      } catch (err) {
        console.warn('[ReportManagement] Không thể tải danh sách Admin:', err)
      }
    }
    loadAdmins()
    return () => {
      mounted = false
    }
  }, [])

  const effectiveAdminList = useMemo(() => {
    const list = []
    const seen = new Set()

    const push = (adm) => {
      const id = adm?.id || adm?.user_id || adm?._id
      if (!id || seen.has(String(id))) return
      seen.add(String(id))
      list.push(adm)
    }

    adminList.forEach(push)

    allRawReports.forEach((r) => {
      const assignedId = r?.assigned_to
      if (assignedId && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(assignedId))) {
        push({
          id: String(assignedId),
          username: String(assignedId).toLowerCase().startsWith('8642e79a') ? 'lethanh' : 'admin',
          role: 'ADMIN',
        })
      }
    })

    return list
  }, [adminList, allRawReports])

  const adminMap = useMemo(() => {
    const map = {}
    effectiveAdminList.forEach((a) => {
      const id = a.id || a.user_id || a._id
      if (id) map[String(id)] = a
    })
    return map
  }, [effectiveAdminList])

  const userMap = useMemo(() => {
    const map = { ...adminMap }
    clinicalReviewers.forEach((rev) => {
      ;[rev?.user_id, rev?.id, rev?.users?.id, rev?._id].forEach((candidateId) => {
        if (candidateId) map[String(candidateId)] = rev
      })
    })
    return map
  }, [adminMap, clinicalReviewers])

  // Tải danh sách dược sĩ để bảng hiển thị tên kiểm duyệt viên đầy đủ
  useEffect(() => {
    let mounted = true
    const loadReviewers = async () => {
      try {
        const res = await getPharmacists({ size: 200 }).catch(() => null)
        const raw = Array.isArray(res)
          ? res
          : res?.items || res?.content || res?.pharmacists || res?.data || []
        const allList = Array.isArray(raw) && raw.length > 0 ? raw : await getClinicalReviewers()
        if (mounted && Array.isArray(allList)) {
          setClinicalReviewers(allList)
        }
      } catch (err) {
        console.warn('[ReportManagement] Không thể tải danh sách kiểm duyệt viên:', err)
      }
    }
    loadReviewers()
    return () => {
      mounted = false
    }
  }, [])

  // Tải bảng quy tắc định tuyến đang áp dụng khi vào trang
  useEffect(() => {
    let mounted = true
    const loadRules = async () => {
      try {
        const res = await getReportRoutingRules()
        if (!mounted) return
        const raw = res?.rules || res?.data?.rules || res?.data || (Array.isArray(res) ? res : null)
        if (Array.isArray(raw) && raw.length > 0) {
          setRoutingRules(raw)
        }
      } catch (err) {
        console.warn('[ReportManagement] Dùng quy tắc định tuyến mặc định:', err)
      }
    }
    loadRules()
    return () => {
      mounted = false
    }
  }, [])

  // Auto dismiss toast sau 4 giây
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const fetchReports = useCallback(
    async (
      currentPage = pagination.page,
      currentFilters = filters,
      rulesOverride = routingRules
    ) => {
      setLoading(true)
      setError(null)
      try {
        const activeRules =
          Array.isArray(rulesOverride) && rulesOverride.length > 0
            ? rulesOverride
            : routingRules
        const pageSize = pagination.size || 10
        const params = {
          page: 1,
          size: 100,
          search: currentFilters.search?.trim() || undefined,
          status:
            currentFilters.status !== 'ALL' && currentFilters.status !== 'PENDING'
              ? currentFilters.status
              : undefined,
          topic: currentFilters.topic !== 'ALL' ? currentFilters.topic : undefined,
          category: currentFilters.category !== 'ALL' ? currentFilters.category : undefined,
          sortBy: currentFilters.sortBy || undefined,
        }

        const res = await getAdminReports(params)
        const rawItems = Array.isArray(res)
          ? res
          : res?.reports || res?.content || res?.items || res?.data || []
        const rawList = Array.isArray(rawItems) ? rawItems : []

        // Kiểm tra & phân luồng toàn bộ danh sách theo bảng quy tắc định tuyến hiện hành
        const enrichedList = sortReportsForQueue(
          rawList.map((r) => {
            const reportKey = String(r?.id || r?._id || r?.reference || '')
            const serverAssessment = extractClinicalAssessment(r)
            if (serverAssessment && reportKey) {
              delete clinicalCacheRef.current[reportKey]
            }
            const cachedAssessment = reportKey ? clinicalCacheRef.current[reportKey] : undefined
            const shouldMergeCached = !serverAssessment && cachedAssessment
            return {
              ...r,
              ...(shouldMergeCached ? { clinical_assessment: cachedAssessment } : {}),
              queue: resolveReportQueue(r, activeRules),
              priority: resolveReportPriority(r, activeRules),
            }
          }),
          activeRules
        )

        // Lọc theo hàng chờ (Queue) nếu có chọn tab
        let filtered = enrichedList
        if (currentFilters.queue && currentFilters.queue !== 'ALL') {
          filtered = filtered.filter((r) => r.queue === currentFilters.queue)
        }

        // Lọc theo mức ưu tiên nếu có chọn
        if (currentFilters.priority && currentFilters.priority !== 'ALL') {
          filtered = filtered.filter((r) => r.priority === currentFilters.priority)
        }

        // Lọc theo trạng thái PENDING (Cần xử lý)
        if (currentFilters.status === 'PENDING') {
          filtered = filtered.filter((r) => r?.status !== 'RESOLVED')
        }

        const sortedFiltered = sortReportsForQueue(filtered, activeRules)
        const totalItems = sortedFiltered.length
        const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
        const safePage = Math.min(Math.max(0, currentPage), totalPages - 1)
        const pageItems = sortedFiltered.slice(safePage * pageSize, (safePage + 1) * pageSize)

        setReports(pageItems)
        setAllRawReports(enrichedList)
        setPagination((prev) => ({
          ...prev,
          page: safePage,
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
    [pagination.size, pagination.page, filters, routingRules]
  )

  useEffect(() => {
    fetchReports(0, filters, routingRules)
  }, [filters, routingRules])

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

    const idB = String(updatedReport?.id || updatedReport?._id || updatedReport?.reference || '')
    if (idB) {
      if ('clinical_assessment' in (updatedReport || {})) {
        if (updatedReport.clinical_assessment) {
          clinicalCacheRef.current[idB] = updatedReport.clinical_assessment
        } else {
          delete clinicalCacheRef.current[idB]
        }
      }
    }

    const patchRow = (r) => {
      const idA = String(r.id || r._id || r.reference || '')
      return idA && idA === idB ? { ...r, ...updatedReport } : r
    }

    setReports((prev) => prev.map(patchRow))
    setAllRawReports((prev) => prev.map(patchRow))

    fetchReports(pagination.page, filters)
  }

  // Thao tác nhận ca nhanh từ dòng bảng
  const handleClaimReport = async (rep) => {
    const reportId = rep.id || rep._id
    if (!reportId) return
    setClaimingId(reportId)
    setError(null)
    try {
      await claimAdminReport(reportId)
      setToast('Đã nhận xử lý ca khiếu nại thành công.')
      fetchReports(pagination.page, filters)
    } catch (err) {
      if (err?.response?.status === 409 || err?.status === 409) {
        setError('Ca khiếu nại đã có người nhận')
      } else {
        setError(err.message || 'Không thể nhận ca khiếu nại.')
      }
      fetchReports(pagination.page, filters)
    } finally {
      setClaimingId(null)
    }
  }

  // Tính số liệu cho 3 thẻ thống kê (không dùng SLA / quá hạn giờ)
  const stats = useMemo(() => {
    const list = Array.isArray(allRawReports) && allRawReports.length > 0 ? allRawReports : reports || []
    return {
      total: list.length,
      open: list.filter((r) => r?.status === 'OPEN').length,
      in_progress: list.filter((r) => r?.status === 'IN_PROGRESS').length,
      resolved: list.filter((r) => r?.status === 'RESOLVED').length,
      safety: list.filter(
        (r) =>
          r?.status !== 'RESOLVED' &&
          r?.status !== 'DISMISSED' &&
          String(r?.queue || '').toUpperCase() === 'SAFETY'
      ).length,
      high_priority: list.filter(
        (r) =>
          r?.status !== 'RESOLVED' &&
          r?.status !== 'DISMISSED' &&
          String(r?.priority || '').toUpperCase() === 'HIGH'
      ).length,
    }
  }, [allRawReports, reports])

  return (
    <>
      {/* ── HEADER TIÊU ĐỀ LỚN CHUẨN VAR(--SERIF) ── */}
      <header className="page-header">
        <div>
          <h1>Khiếu nại & Hỗ trợ</h1>
          <p>Hàng chờ định tuyến, phân công xử lý và giải quyết phản ánh người dùng.</p>
        </div>

        <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn secondary"
            onClick={() => setOpenRoutingRules(true)}
            title="Cấu hình quy tắc định tuyến tự động"
          >
            <span>Quy tắc định tuyến</span>
          </button>

          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              clinicalCacheRef.current = {}
              fetchReports(pagination.page, filters)
            }}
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

      {/* ── 3 THẺ CHỈ SỐ TỔNG QUAN ── */}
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
        onClaimReport={handleClaimReport}
        claimingId={claimingId}
        adminList={adminList}
        adminMap={adminMap}
        userMap={userMap}
        routingRules={routingRules}
      />

      {/* ── MODAL CHI TIẾT & XỬ LÝ (CHIA TAB & PHÂN LUỒNG) ── */}
      <ReportDetailModal
        open={Boolean(selectedReport)}
        report={selectedReport}
        onClose={() => setSelectedReport(null)}
        onUpdated={handleReportUpdated}
        adminList={adminList}
        adminMap={adminMap}
        userMap={userMap}
        routingRules={routingRules}
      />

      {/* ── MODAL CẤU HÌNH QUY TẮC ĐỊNH TUYẾN ── */}
      <RoutingRulesModal
        open={openRoutingRules}
        onClose={() => setOpenRoutingRules(false)}
        onSuccess={(updatedRules, savedRes) => {
          const nextRules =
            Array.isArray(updatedRules) && updatedRules.length > 0
              ? updatedRules
              : routingRules
          const localChangedCount = allRawReports.filter((r) => {
            const st = String(r?.status || '').toUpperCase().trim()
            if (st === 'RESOLVED' || st === 'DISMISSED') return false
            const nextQueue = resolveReportQueue(r, nextRules)
            const nextPriority = resolveReportPriority(r, nextRules)
            return nextQueue !== r.queue || nextPriority !== r.priority
          }).length
          const backendCount =
            savedRes?.rerouted_count ??
            savedRes?.reroutedCount ??
            savedRes?.updated_reports_count ??
            savedRes?.data?.rerouted_count ??
            null
          const finalCount = backendCount ?? localChangedCount

          setPagination((prev) => ({ ...prev, page: 0 }))
          setToast(
            finalCount > 0
              ? `Đã lưu quy tắc định tuyến, kiểm tra lại toàn bộ hàng chờ và cập nhật ${finalCount} khiếu nại.`
              : 'Đã lưu quy tắc định tuyến và kiểm tra, sắp xếp lại toàn bộ hàng chờ.'
          )
          if (nextRules !== routingRules) {
            setRoutingRules(nextRules)
          } else {
            fetchReports(0, filters, nextRules)
          }
        }}
      />
    </>
  )
}
