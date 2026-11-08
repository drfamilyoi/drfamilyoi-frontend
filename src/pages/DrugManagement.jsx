import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Download,
  FileSpreadsheet,
  Plus,
  RefreshCcw,
  UploadCloud,
} from 'lucide-react'
import {
  getAdminDrugs,
  getAdminDrugStats,
  setAdminDrugActive,
  downloadDrugImportTemplate,
} from '../services/api'
import DrugStats from '../components/drug-mgmt/DrugStats'
import DrugTable from '../components/drug-mgmt/DrugTable'
import DrugDetailModal from '../components/drug-mgmt/DrugDetailModal'
import DrugImportModal from '../components/drug-mgmt/DrugImportModal'

function getShortDrugName(name = '', maxLength = 35) {
  if (!name) return 'thuốc'
  const trimmed = String(name).trim()
  if (trimmed.length <= maxLength) return trimmed
  return trimmed.slice(0, maxLength) + '…'
}

function ensureArray(val) {
  if (Array.isArray(val)) return val
  if (!val) return []
  if (typeof val === 'object') {
    if (Array.isArray(val.items)) return val.items
    if (Array.isArray(val.content)) return val.content
    if (Array.isArray(val.data)) return val.data
    const values = Object.values(val)
    if (values.length > 0 && typeof values[0] === 'object' && values[0] !== null) {
      return values
    }
  }
  return []
}

function calculateStats(list) {
  const arr = Array.isArray(list) ? list : []
  const total = arr.length
  const active = arr.filter((d) => Boolean(d && (d.is_active ?? d.isActive))).length
  const inactive = arr.filter((d) => Boolean(d && (d.is_active === false || d.isActive === false))).length
  const expired = arr.filter((d) => Boolean(d && d.is_het_han)).length
  return { total, active, inactive, expired, expired_or_withdrawn: expired }
}

export default function DrugManagement() {
  const location = useLocation()
  const [drugs, setDrugs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  // 3 Thẻ chỉ số tổng quan hệ thống (lấy trực tiếp từ API statsRes)
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    expired: 0,
    expired_or_withdrawn: 0,
  })

  // Filters & Search
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'ACTIVE' | 'INACTIVE' | 'EXPIRED'
  const [typeFilter, setTypeFilter] = useState('ALL') // 'ALL' | 'ETC' | 'OTC'

  // Pagination
  const [pagination, setPagination] = useState({
    page: 1,
    size: 20,
    totalItems: 0,
    totalPages: 1,
  })

  // Modals — tự động mở modal chi tiết nếu điều hướng từ Dashboard qua kèm openId / openItem
  const [detailModal, setDetailModal] = useState(() => {
    const openItem = location.state?.openItem
    const openId = location.state?.openId
    if (openItem || openId) {
      return { open: true, drug: openItem || { id: openId } }
    }
    return { open: false, drug: null }
  })
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)

  useEffect(() => {
    if (location.state?.openId || location.state?.openItem) {
      window.history.replaceState({}, '')
    }
  }, [location.state])

  // Request ID để loại bỏ triệt để xung đột Race Condition khi gõ/xóa tìm kiếm
  const requestIdRef = useRef(0)

  // Fetch Drugs & Stats song song từ Server
  const fetchDrugs = useCallback(
    async (currentPage = 1, currentSize = 20, searchOverride = undefined) => {
      const activeSearch = searchOverride !== undefined ? searchOverride : search
      const currentReqId = ++requestIdRef.current
      setLoading(true)
      setError(null)

      try {
        const queryTerm = activeSearch.trim()
        const params = {
          page: currentPage,
          size: currentSize,
          search: queryTerm || undefined,
        }

        // Map status filter to backend params
        if (statusFilter === 'ACTIVE') {
          params.isActive = true
        } else if (statusFilter === 'INACTIVE') {
          params.isActive = false
        } else if (statusFilter === 'EXPIRED') {
          params.isHetHan = true
        }

        // Map classification filter to backend params
        if (typeFilter !== 'ALL') {
          params.phanLoaiThuoc = typeFilter
        }

        // Gọi song song với API danh sách thuốc
        const [drugsRes, statsRes] = await Promise.all([
          getAdminDrugs(params),
          getAdminDrugStats().catch((err) => {
            console.warn('[DrugManagement] Không thể tải stats:', err)
            return null
          }),
        ])

        // Nếu có request mới hơn đang chạy, bỏ qua kết quả cũ này
        if (currentReqId !== requestIdRef.current) return

        const rawList = ensureArray(drugsRes?.items || drugsRes?.content || drugsRes?.data || drugsRes)
        const totalItems = Number(drugsRes?.total_items ?? drugsRes?.totalElements ?? rawList.length) || 0
        const totalPages = Number(drugsRes?.total_pages ?? drugsRes?.totalPages ?? Math.max(1, Math.ceil(totalItems / currentSize))) || 1

        // Dữ liệu đã được lọc và phân trang từ server, gán trực tiếp vào bảng và pagination
        setDrugs(rawList)
        setPagination({
          page: Number(drugsRes?.page) || currentPage,
          size: Number(drugsRes?.size) || currentSize,
          totalItems,
          totalPages,
        })

        // Sử dụng trực tiếp dữ liệu từ statsRes để render các thẻ Card:
        // Card 1: statsRes.total
        // Card 2: statsRes.active (tỷ lệ: (statsRes.active / statsRes.total) * 100)
        // Card 3: statsRes.expired (hoặc statsRes.expired_or_withdrawn)
        if (statsRes) {
          const s = statsRes?.data || statsRes
          const expiredVal = Number(s.expired ?? s.expired_or_withdrawn) || 0
          setStats({
            total: Number(s.total) || totalItems,
            active: Number(s.active) || 0,
            inactive: Number(s.inactive) || 0,
            expired: expiredVal,
            expired_or_withdrawn: expiredVal,
          })
        } else {
          setStats((prev) => ({
            ...prev,
            total: totalItems || prev.total,
          }))
        }
      } catch (err) {
        if (currentReqId !== requestIdRef.current) return
        console.error('[DrugManagement] Không thể tải từ backend:', err)
        setError(err.message || 'Không thể tải danh sách thuốc từ máy chủ.')
        setDrugs([])
        setPagination({
          page: 1,
          size: currentSize,
          totalItems: 0,
          totalPages: 1,
        })
        setStats({
          total: 0,
          active: 0,
          inactive: 0,
          expired: 0,
          expired_or_withdrawn: 0,
        })
      } finally {
        if (currentReqId === requestIdRef.current) {
          setLoading(false)
        }
      }
    },
    [search, statusFilter, typeFilter]
  )

  // Tải danh sách thuốc và stats khi mount hoặc thay đổi filter/search
  useEffect(() => {
    fetchDrugs(1, pagination.size)
  }, [search, statusFilter, typeFilter])

  // Handle active toggling
  const handleToggleActive = async (drug, nextActive) => {
    const drugId = drug.id || drug._id || drug.so_dang_ky
    if (!drugId) return

    try {
      await setAdminDrugActive(drugId, nextActive)
      setDrugs((prev) =>
        prev.map((d) => {
          const id = d.id || d._id || d.so_dang_ky
          return id === drugId ? { ...d, is_active: nextActive } : d
        })
      )
      // Cập nhật lại chỉ số tổng quan và danh sách từ backend
      fetchDrugs(pagination.page, pagination.size)
      setToast(
        `Đã ${nextActive ? 'kích hoạt lưu hành' : 'tạm ngưng'} thuốc "${getShortDrugName(drug.ten_thuoc)}" thành công.`
      )
    } catch (err) {
      alert(`Không thể thay đổi trạng thái: ${err.message}`)
    }
  }

  // Handle template download directly from header
  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true)
    try {
      await downloadDrugImportTemplate()
      setToast('Tải file mẫu CSV thành công.')
    } catch (err) {
      alert(`Không thể tải file mẫu: ${err.message}`)
    } finally {
      setDownloadingTemplate(false)
    }
  }

  // Handle import success callback
  const handleImportSuccess = (report) => {
    setToast(
      `Nhập CSV hoàn tất: Đã tạo mới ${report.created || 0} thuốc, cập nhật ${report.updated || 0} thuốc.`
    )
    fetchDrugs(1, pagination.size)
  }

  // Handle drug updated from modal
  const handleDrugUpdated = (updated) => {
    const updatedId = updated.id || updated._id || updated.so_dang_ky
    setDrugs((prev) =>
      prev.map((d) => {
        const id = d.id || d._id || d.so_dang_ky
        return id === updatedId ? { ...d, ...updated } : d
      })
    )
    fetchDrugs(pagination.page, pagination.size)
    setToast(`Đã lưu thay đổi cho thuốc "${getShortDrugName(updated.ten_thuoc)}"`)
  }

  return (
    <>
      {/* ── Tiêu đề trang ── */}
      <header className="page-header">
        <div>
          <h1>Quản lý dữ liệu Dược thư</h1>
          <p>
            Quản lý danh mục thuốc thương mại, chuyên luận lâm sàng và dữ liệu tương tác trong hệ thống DrFamilyOi.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={handleDownloadTemplate}
            disabled={downloadingTemplate}
            title="Tải tệp CSV mẫu chuẩn cấu trúc 38 cột"
          >
            <Download className="icon-sm" aria-hidden="true" />
            <span>Tải file mẫu</span>
          </button>

          <button
            type="button"
            className="btn primary"
            onClick={() => setImportModalOpen(true)}
            title="Nhập danh mục thuốc hàng loạt từ tệp CSV"
          >
            <UploadCloud className="icon-sm" aria-hidden="true" />
            <span>Nhập từ CSV</span>
          </button>

          <button
            type="button"
            className="btn secondary"
            onClick={() => fetchDrugs(pagination.page, pagination.size)}
            title="Làm mới danh sách thuốc từ máy chủ"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" />
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      {/* ── Thông báo Toast ── */}
      {toast && (
        <div className="pa-toast" role="status" style={{ marginBottom: 16 }}>
          <span>✓ {toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'transparent', border: 0, cursor: 'pointer', color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Thông báo lỗi nếu có ── */}
      {error && (
        <div className="error-strip" role="alert" style={{ marginBottom: 16 }}>
          <span>⚠ {error}</span>
        </div>
      )}

      {/* ── 4 Thẻ chỉ số tổng quan ── */}
      <DrugStats stats={stats} />

      {/* ── Bảng danh mục thuốc & Bộ lọc ── */}
      <DrugTable
        drugs={drugs}
        loading={loading}
        searchTerm={search}
        onSearchChange={(val) => setSearch(val)}
        statusFilter={statusFilter}
        onStatusFilterChange={(val) => {
          setStatusFilter(val)
          setPagination((prev) => ({ ...prev, page: 1 }))
        }}
        typeFilter={typeFilter}
        onTypeFilterChange={(val) => {
          setTypeFilter(val)
          setPagination((prev) => ({ ...prev, page: 1 }))
        }}
        pagination={pagination}
        onPageChange={(newPage) => {
          setPagination((prev) => ({ ...prev, page: newPage }))
          fetchDrugs(newPage, pagination.size)
        }}
        onSizeChange={(newSize) => {
          setPagination((prev) => ({ ...prev, size: newSize, page: 1 }))
          fetchDrugs(1, newSize)
        }}
        onViewDetail={(item) => setDetailModal({ open: true, drug: item })}
      />

      {/* ── Modal Chi tiết & Cập nhật thuốc ── */}
      <DrugDetailModal
        open={detailModal.open}
        drug={detailModal.drug}
        onClose={() => setDetailModal({ open: false, drug: null })}
        onDrugUpdated={handleDrugUpdated}
      />

      {/* ── Modal Nhập dữ liệu CSV ── */}
      <DrugImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImportSuccess={handleImportSuccess}
      />
    </>
  )
}
