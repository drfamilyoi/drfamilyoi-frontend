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

// Dữ liệu mẫu chuẩn bị sẵn phòng trường hợp backend đang khởi động hoặc chưa có bản ghi thuốc
const SEED_DRUGS = [
  {
    id: 'drug-001',
    ten_thuoc: 'Hapacol 650 Extra',
    so_dang_ky: 'VD-28456-17',
    hoat_chat_chinh: 'Paracetamol, Cafein',
    ham_luong: '650mg + 65mg',
    dang_bao_che: 'Viên nén bao phim',
    cong_ty_dang_ky: 'Công ty Cổ phần Dược Hậu Giang',
    cong_ty_san_xuat: 'Công ty Cổ phần Dược Hậu Giang',
    nuoc_san_xuat: 'Việt Nam',
    phan_loai_thuoc_enum: 'OTC',
    is_active: true,
    is_het_han: false,
    is_da_rut_so_dang_ky: false,
    ngay_cap_so_dang_ky: '2017-09-15',
    ngay_het_han_so_dang_ky: '2027-09-15',
    created_at: '2025-01-10T08:00:00Z',
    details: {
      indications: 'Giảm đau từ nhẹ đến vừa: đau đầu, đau nửa đầu, đau cơ, đau nhức do cảm cúm, đau họng, sốt sau tiêm vắc xin.',
      dosage_instructions: 'Người lớn và trẻ em từ 12 tuổi trở lên: Uống 1 viên mỗi 4-6 giờ khi cần. Không quá 6 viên/ngày.',
      contraindications: 'Quá mẫn với paracetamol hoặc cafein. Thiếu hụt G6PD. Suy gan nặng.',
      side_effects: 'Ban da, mày đay, buồn nôn, mất ngủ, hồi hộp do cafein liều cao.',
      interactions: 'Rượu làm tăng độc tính trên gan. Dùng chung thuốc chống đông máu coumarin liều kéo dài làm tăng nhẹ tác dụng kháng đông.',
      precautions: 'Thận trọng ở bệnh nhân suy gan, suy thận, thiếu máu mạn tính.',
      storage_conditions: 'Nơi khô ráo, nhiệt độ dưới 30°C, tránh ánh nắng trực tiếp.',
      packaging_spec: 'Hộp 10 vỉ x 10 viên nén',
      source_name: 'Dược thư Quốc gia Việt Nam',
    },
  },
  {
    id: 'drug-002',
    ten_thuoc: 'Augmentin 1g',
    so_dang_ky: 'VN-18234-14',
    hoat_chat_chinh: 'Amoxicillin, Acid Clavulanic',
    ham_luong: '875mg + 125mg',
    dang_bao_che: 'Viên nén bao phim',
    cong_ty_dang_ky: 'GlaxoSmithKline Pte Ltd',
    cong_ty_san_xuat: 'Glaxo Wellcome Production',
    nuoc_san_xuat: 'Pháp',
    phan_loai_thuoc_enum: 'ETC',
    is_active: true,
    is_het_han: false,
    is_da_rut_so_dang_ky: false,
    ngay_cap_so_dang_ky: '2019-04-12',
    ngay_het_han_so_dang_ky: '2029-04-12',
    created_at: '2025-01-15T09:30:00Z',
    details: {
      indications: 'Nhiễm khuẩn đường hô hấp trên và dưới (viêm xoang, viêm tai giữa, viêm phế quản), nhiễm khuẩn tiết niệu, nhiễm khuẩn da và mô mềm.',
      dosage_instructions: 'Người lớn: 1 viên mỗi 12 giờ. Dùng vào đầu bữa ăn để giảm thiểu tác dụng phụ trên đường tiêu hóa.',
      contraindications: 'Tiền sử dị ứng với beta-lactam (penicillin, cephalosporin). Tiền sử vàng da/rối loạn chức năng gan liên quan amoxicillin-clavulanat.',
      side_effects: 'Tiêu chảy, buồn nôn, nấm candida niêm mạc, nổi mày đay.',
      interactions: 'Giảm bài tiết khi dùng chung với Probenecid. Giảm hiệu quả của thuốc tránh thai đường uống.',
      precautions: 'Cần điều chỉnh liều ở bệnh nhân suy thận nặng. Theo dõi chức năng gan khi dùng kéo dài.',
      storage_conditions: 'Bảo quản dưới 25°C, nơi khô ráo trong bao bì gốc.',
      packaging_spec: 'Hộp 2 vỉ x 7 viên',
      source_name: 'Cục Quản lý Dược',
    },
  },
  {
    id: 'drug-003',
    ten_thuoc: 'Panadol Extra Đỏ',
    so_dang_ky: 'VD-21390-14',
    hoat_chat_chinh: 'Paracetamol, Caffeine',
    ham_luong: '500mg + 65mg',
    dang_bao_che: 'Viên nén',
    cong_ty_dang_ky: 'GlaxoSmithKline Pte Ltd',
    cong_ty_san_xuat: 'Công ty TNHH Sanofi-Aventis Việt Nam',
    nuoc_san_xuat: 'Việt Nam',
    phan_loai_thuoc_enum: 'OTC',
    is_active: true,
    is_het_han: false,
    is_da_rut_so_dang_ky: false,
    ngay_cap_so_dang_ky: '2018-06-20',
    ngay_het_han_so_dang_ky: '2028-06-20',
    created_at: '2025-02-01T10:15:00Z',
    details: {
      indications: 'Giảm đau hạ sốt, điều trị đau đầu, đau cơ, đau khớp, đau bụng kinh.',
      dosage_instructions: 'Người lớn: 1-2 viên mỗi 4-6 giờ khi cần. Không vượt quá 8 viên trong 24 giờ.',
      contraindications: 'Dị ứng paracetamol, caffeine. Suy gan nặng.',
      side_effects: 'Mất ngủ, bồn chồn nếu uống gần giờ đi ngủ.',
      interactions: 'Không phối hợp với các thuốc khác chứa paracetamol.',
      precautions: 'Hạn chế sử dụng quá nhiều trà, cà phê trong thời gian dùng thuốc.',
      storage_conditions: 'Bảo quản nhiệt độ phòng dưới 30°C.',
      packaging_spec: 'Hộp 15 vỉ x 12 viên',
      source_name: 'Nhãn thuốc được duyệt',
    },
  },
  {
    id: 'drug-004',
    ten_thuoc: 'Cefixim 200mg DHG',
    so_dang_ky: 'VD-30512-18',
    hoat_chat_chinh: 'Cefixim trihydrat',
    ham_luong: '200mg',
    dang_bao_che: 'Viên nang cứng',
    cong_ty_dang_ky: 'Công ty Cổ phần Dược Hậu Giang',
    cong_ty_san_xuat: 'Công ty Cổ phần Dược Hậu Giang',
    nuoc_san_xuat: 'Việt Nam',
    phan_loai_thuoc_enum: 'ETC',
    is_active: false,
    is_het_han: false,
    is_da_rut_so_dang_ky: false,
    ngay_cap_so_dang_ky: '2018-11-05',
    ngay_het_han_so_dang_ky: '2028-11-05',
    created_at: '2025-02-10T14:20:00Z',
    details: {
      indications: 'Nhiễm khuẩn tiết niệu không biến chứng, viêm tai giữa, viêm họng và amidan, viêm phế quản cấp và mạn.',
      dosage_instructions: 'Người lớn và trẻ em trên 12 tuổi: 400mg/ngày, có thể dùng 1 lần hoặc chia làm 2 lần.',
      contraindications: 'Bệnh nhân có tiền sử sốc phản vệ do penicillin hoặc dị ứng với cephalosporin.',
      side_effects: 'Rối loạn tiêu hóa (tiêu chảy, nôn), phát ban, tăng men gan thoáng qua.',
      interactions: 'Làm tăng nồng độ carbamazepin trong huyết tương khi dùng đồng thời.',
      precautions: 'Thận trọng ở người có tiền sử bệnh tiêu hóa và viêm đại tràng.',
      storage_conditions: 'Nơi khô, nhiệt độ không quá 30°C, tránh ánh sáng.',
      packaging_spec: 'Hộp 2 vỉ x 10 viên nang',
      source_name: 'Dược thư Quốc gia',
    },
  },
  {
    id: 'drug-005',
    ten_thuoc: 'Nexium mups 40mg',
    so_dang_ky: 'VN-19876-16',
    hoat_chat_chinh: 'Esomeprazole magnesium trihydrate',
    ham_luong: '40mg',
    dang_bao_che: 'Viên nén kháng dịch dạ dày',
    cong_ty_dang_ky: 'AstraZeneca Singapore Pte Ltd',
    cong_ty_san_xuat: 'AstraZeneca AB',
    nuoc_san_xuat: 'Thụy Điển',
    phan_loai_thuoc_enum: 'ETC',
    is_active: true,
    is_het_han: true,
    is_da_rut_so_dang_ky: false,
    ngay_cap_so_dang_ky: '2016-01-20',
    ngay_het_han_so_dang_ky: '2024-01-20',
    created_at: '2025-02-25T11:00:00Z',
    details: {
      indications: 'Bệnh trào ngược dạ dày - thực quản (GERD), loét dạ dày - tá tràng do dùng NSAID, phối hợp kháng sinh diệt Helicobacter pylori.',
      dosage_instructions: 'Uống nguyên viên cùng với chất lỏng, không nên nhai hoặc nghiền nát viên. Uống trước bữa ăn 1 giờ.',
      contraindications: 'Tiền sử quá mẫn với esomeprazole, phân nhóm benzimidazole hoặc bất kỳ tá dược nào. Không dùng đồng thời với nelfinavir.',
      side_effects: 'Nhức đầu, đau bụng, táo bón, tiêu chảy, đầy hơi, buồn nôn.',
      interactions: 'Làm giảm hấp thu của ketoconazol, itraconazol. Tăng nồng độ diazepam, citalopram.',
      precautions: 'Cần loại trừ bệnh lý ác tính ở dạ dày trước khi điều trị.',
      storage_conditions: 'Bảo quản dưới 30°C trong bao bì gốc để tránh ẩm.',
      packaging_spec: 'Hộp 2 vỉ x 7 viên nén',
      source_name: 'AstraZeneca Monograph',
    },
  },
  {
    id: 'drug-006',
    ten_thuoc: 'Singulair 10mg',
    so_dang_ky: 'VN-17654-13',
    hoat_chat_chinh: 'Montelukast natri',
    ham_luong: '10mg',
    dang_bao_che: 'Viên nén bao phim',
    cong_ty_dang_ky: 'Merck Sharp & Dohme (Asia) Ltd',
    cong_ty_san_xuat: 'Merck Sharp & Dohme Corp',
    nuoc_san_xuat: 'Mỹ',
    phan_loai_thuoc_enum: 'ETC',
    is_active: false,
    is_het_han: true,
    is_da_rut_so_dang_ky: true,
    ngay_cap_so_dang_ky: '2013-05-10',
    ngay_het_han_so_dang_ky: '2023-05-10',
    created_at: '2025-03-01T08:45:00Z',
    details: {
      indications: 'Dự phòng và điều trị hen phế quản mạn tính cho người lớn và trẻ từ 15 tuổi, giảm triệu chứng viêm mũi dị ứng.',
      dosage_instructions: 'Mỗi ngày uống 1 viên vào buổi tối.',
      contraindications: 'Mẫn cảm với bất kỳ thành phần nào của thuốc.',
      side_effects: 'Nhiễm khuẩn đường hô hấp trên, tiêu chảy, sốt, phát ban, rối loạn tâm thần kinh (ác mộng, kích động).',
      interactions: 'Phenobarbital làm giảm AUC của montelukast khoảng 40%.',
      precautions: 'Không dùng để điều trị cơn hen cấp tính. Theo dõi các biến cố tâm thần kinh.',
      storage_conditions: 'Nhiệt độ 15-30°C, tránh ánh sáng và độ ẩm.',
      packaging_spec: 'Hộp 4 vỉ x 7 viên',
      source_name: 'FDA Drug Database',
    },
  },
]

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
  const expiredOrWithdrawn = arr.filter(
    (d) => Boolean(d && (d.is_het_han || d.is_da_rut_so_dang_ky))
  ).length
  return { total, active, inactive, expired_or_withdrawn: expiredOrWithdrawn }
}

export default function DrugManagement() {
  const location = useLocation()
  const [drugs, setDrugs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  // 4 Thẻ chỉ số tổng quan hệ thống (cố định, không đổi theo từ khóa tìm kiếm)
  const [stats, setStats] = useState(() => calculateStats(SEED_DRUGS))

  // Filters & Search
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'WITHDRAWN'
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

  // Fetch Drugs from Server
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
        }

        const res = await getAdminDrugs(params)
        // Nếu có request mới hơn đang chạy, bỏ qua kết quả cũ này
        if (currentReqId !== requestIdRef.current) return

        const rawList = ensureArray(res?.items || res?.content || res?.data || res)
        const totalItems = Number(res?.total_items ?? res?.totalElements ?? rawList.length) || rawList.length
        const totalPages = Number(res?.total_pages ?? res?.totalPages ?? Math.max(1, Math.ceil(totalItems / currentSize))) || 1

        // Client-side filter fallback for specific criteria (EXPIRED, WITHDRAWN, ETC, OTC)
        let filteredItems = rawList
        if (statusFilter === 'EXPIRED') {
          filteredItems = filteredItems.filter((d) => Boolean(d?.is_het_han))
        } else if (statusFilter === 'WITHDRAWN') {
          filteredItems = filteredItems.filter((d) => Boolean(d?.is_da_rut_so_dang_ky))
        }

        if (typeFilter !== 'ALL') {
          filteredItems = filteredItems.filter(
            (d) => String(d?.phan_loai_thuoc_enum || '').toUpperCase() === typeFilter
          )
        }

        setDrugs(filteredItems)
        setPagination({
          page: Number(res?.page) || currentPage,
          size: Number(res?.size) || currentSize,
          totalItems,
          totalPages,
        })

        // Chỉ cập nhật 4 ô card tổng quan khi đang xem toàn bộ danh mục (không search và không lọc)
        if (!queryTerm && statusFilter === 'ALL' && typeFilter === 'ALL') {
          setStats({
            total: totalItems,
            active: rawList.filter((d) => Boolean(d && (d.is_active ?? d.isActive))).length,
            inactive: rawList.filter((d) => Boolean(d && (d.is_active === false || d.isActive === false))).length,
            expired_or_withdrawn: rawList.filter((d) => Boolean(d && (d.is_het_han || d.is_da_rut_so_dang_ky))).length,
          })
        }
      } catch (err) {
        if (currentReqId !== requestIdRef.current) return
        console.warn('[DrugManagement] Không thể tải từ backend, sử dụng SEED_DRUGS:', err)
        setError(`Đang ở chế độ dự phòng dữ liệu mẫu: ${err.message}`)

        const queryTerm = activeSearch.trim()
        let filteredSeed = [...SEED_DRUGS]
        if (queryTerm) {
          const q = queryTerm.toLowerCase()
          filteredSeed = filteredSeed.filter(
            (d) =>
              (d?.ten_thuoc || '').toLowerCase().includes(q) ||
              (d?.so_dang_ky || '').toLowerCase().includes(q) ||
              (d?.hoat_chat_chinh || '').toLowerCase().includes(q) ||
              (d?.cong_ty_san_xuat || '').toLowerCase().includes(q)
          )
        }

        if (statusFilter === 'ACTIVE') {
          filteredSeed = filteredSeed.filter((d) => Boolean(d?.is_active))
        } else if (statusFilter === 'INACTIVE') {
          filteredSeed = filteredSeed.filter((d) => !d?.is_active)
        } else if (statusFilter === 'EXPIRED') {
          filteredSeed = filteredSeed.filter((d) => Boolean(d?.is_het_han))
        } else if (statusFilter === 'WITHDRAWN') {
          filteredSeed = filteredSeed.filter((d) => Boolean(d?.is_da_rut_so_dang_ky))
        }

        if (typeFilter !== 'ALL') {
          filteredSeed = filteredSeed.filter(
            (d) => String(d?.phan_loai_thuoc_enum || '').toUpperCase() === typeFilter
          )
        }

        setDrugs(filteredSeed)
        setPagination({
          page: 1,
          size: currentSize,
          totalItems: filteredSeed.length,
          totalPages: 1,
        })

        if (!queryTerm && statusFilter === 'ALL' && typeFilter === 'ALL') {
          setStats(calculateStats(SEED_DRUGS))
        }
      } finally {
        if (currentReqId === requestIdRef.current) {
          setLoading(false)
        }
      }
    },
    [search, statusFilter, typeFilter]
  )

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
      // Cập nhật thẻ chỉ số tổng quan
      setStats((prev) => ({
        ...prev,
        active: nextActive ? prev.active + 1 : Math.max(0, prev.active - 1),
        inactive: nextActive ? Math.max(0, prev.inactive - 1) : prev.inactive + 1,
      }))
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
        onStatusFilterChange={(val) => setStatusFilter(val)}
        typeFilter={typeFilter}
        onTypeFilterChange={(val) => setTypeFilter(val)}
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
