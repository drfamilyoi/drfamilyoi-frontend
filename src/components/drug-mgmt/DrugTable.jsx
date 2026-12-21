import { useState, useEffect } from 'react'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react'

function formatDateOnly(val) {
  if (!val) return '—'
  const d = new Date(val)
  if (isNaN(d.getTime())) return String(val)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function getExpiryStatus(val, isHetHanFlag) {
  if (!val) {
    return isHetHanFlag ? { status: 'expired', label: 'Hết hạn SĐK', detail: 'Đã hết hạn' } : { status: 'valid', label: 'Còn hiệu lực', detail: 'Số đăng ký còn hiệu lực' }
  }
  const exp = new Date(val)
  if (isNaN(exp.getTime())) {
    return isHetHanFlag ? { status: 'expired', label: 'Hết hạn SĐK', detail: 'Đã hết hạn' } : { status: 'valid', label: 'Còn hiệu lực', detail: 'Số đăng ký còn hiệu lực' }
  }
  const now = new Date()
  const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (isHetHanFlag || diffDays < 0) {
    return { status: 'expired', label: 'Hết hạn SĐK', detail: `Đã hết hạn ngày ${formatDateOnly(val)}` }
  }
  if (diffDays <= 90) {
    return { status: 'expiring_soon', label: 'Sắp hết hạn', detail: `Hạn ${formatDateOnly(val)} (còn ${diffDays} ngày)` }
  }
  const months = Math.max(1, Math.round(diffDays / 30.44))
  return { status: 'valid', label: 'Còn hiệu lực', detail: `Hạn ${formatDateOnly(val)} (còn khoảng ${months} tháng)` }
}

export default function DrugTable({
  drugs = [],
  loading = false,
  searchTerm = '',
  onSearchChange,
  statusFilter = 'ALL',
  onStatusFilterChange,
  typeFilter = 'ALL',
  onTypeFilterChange,
  pagination = { page: 1, totalPages: 1, totalItems: 0, size: 20 },
  onPageChange,
  onSizeChange,
  onViewDetail,
}) {
  const [localSearch, setLocalSearch] = useState(searchTerm)
  const drugList = Array.isArray(drugs) ? drugs : []

  // Đồng bộ khi searchTerm từ bên ngoài thay đổi (ví dụ: làm mới hoặc xóa từ cha)
  useEffect(() => {
    setLocalSearch(searchTerm)
  }, [searchTerm])

  // Tự động tìm kiếm sau 250ms khi gõ, và xử lý ngay lập tức khi xóa rỗng
  useEffect(() => {
    if (localSearch === '') {
      if (searchTerm !== '') {
        onSearchChange && onSearchChange('')
      }
      return
    }

    const timer = setTimeout(() => {
      if (localSearch !== searchTerm) {
        onSearchChange && onSearchChange(localSearch)
      }
    }, 250)

    return () => clearTimeout(timer)
  }, [localSearch])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (onSearchChange) onSearchChange(localSearch.trim())
  }

  const handleInputChange = (e) => {
    const val = e.target.value
    setLocalSearch(val)
    if (val === '') {
      onSearchChange && onSearchChange('')
    }
  }

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      {/* ── Toolbar: Tìm kiếm & Lọc ── */}
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flex: '1 1 300px', minWidth: 260 }}>
          <div className="search" style={{ width: '100%', borderRadius: 6 }}>
            <Search aria-hidden="true" />
            <input
              type="search"
              value={localSearch}
              onChange={handleInputChange}
              placeholder="Tìm theo tên thuốc, số đăng ký, hoạt chất, nhà sản xuất…"
              aria-label="Tìm kiếm thuốc"
            />
          </div>
        </form>

        {/* Lọc trạng thái hiệu lực */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange && onStatusFilterChange(e.target.value)}
          style={{ borderRadius: 6 }}
          aria-label="Lọc theo trạng thái"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Còn hiệu lực</option>
          <option value="INACTIVE">Đã ẩn khỏi người dùng</option>
          <option value="EXPIRED">Đã hết hạn SĐK</option>
        </select>

        {/* Lọc phân loại ETC / OTC */}
        <select
          value={typeFilter}
          onChange={(e) => onTypeFilterChange && onTypeFilterChange(e.target.value)}
          style={{ borderRadius: 6 }}
          aria-label="Lọc theo phân loại thuốc"
        >
          <option value="ALL">Tất cả phân loại</option>
          <option value="ETC">Thuốc kê đơn (ETC)</option>
          <option value="OTC">Thuốc không kê đơn (OTC)</option>
        </select>
      </div>

      {/* ── Bảng dữ liệu thuốc ── */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: '28%' }}>TÊN THUỐC</th>
              <th style={{ width: '16%' }}>SỐ ĐĂNG KÝ</th>
              <th style={{ width: '16%' }}>DẠNG BÀO CHẾ</th>
              <th style={{ width: '20%' }}>CƠ SỞ SẢN XUẤT</th>
              <th style={{ width: '12%', textAlign: 'center' }}>HIỆU LỰC</th>
              <th style={{ width: '8%', textAlign: 'center' }}>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '42px 0', color: 'var(--muted)' }}>
                  Đang tải danh mục dữ liệu thuốc từ máy chủ…
                </td>
              </tr>
            ) : drugList.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                  <div className="empty" style={{ height: 'auto', padding: 20 }}>
                    <BookOpen style={{ width: 36, height: 36, color: 'var(--muted)', opacity: 0.6 }} />
                    <strong style={{ fontSize: 16, margin: '8px 0 4px' }}>Không tìm thấy thuốc</strong>
                    <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                      Không có bản ghi thuốc nào khớp với tiêu chí tìm kiếm hoặc bộ lọc hiện tại.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              drugList.map((drug, index) => {
                if (!drug || typeof drug !== 'object') return null
                const id = drug.id || drug._id || drug.so_dang_ky || `drug-${index}`
                const tenThuoc = drug.ten_thuoc || drug.name || 'Chưa đặt tên'
                const soDangKy = drug.so_dang_ky || drug.registration_number || '—'
                const dangBaoChe = drug.dang_bao_che || drug.dosage_form || '—'
                const sanXuat = drug.cong_ty_san_xuat || drug.manufacturer || '—'
                const nuocSanXuat = drug.nuoc_san_xuat || drug.country || ''

                // Chuẩn hoá huy hiệu phân loại (1 / ETC -> Kê đơn, 2 / OTC -> Không kê đơn)
                const rawPhanLoai = String(drug.phan_loai_thuoc_enum || drug.phan_loai || drug.classification || '').toUpperCase().trim()
                let badgeLabel = null
                let badgeTooltip = null
                let badgeColors = { bg: '#e0e7ff', color: '#3730a3' }
                if (rawPhanLoai === 'ETC' || rawPhanLoai === '1') {
                  badgeLabel = 'ETC'
                  badgeTooltip = 'Thuốc kê đơn (ETC)'
                  badgeColors = { bg: '#fee2e2', color: '#b91c1c' }
                } else if (rawPhanLoai === 'OTC' || rawPhanLoai === '2') {
                  badgeLabel = 'OTC'
                  badgeTooltip = 'Thuốc không kê đơn (OTC)'
                  badgeColors = { bg: '#e0e7ff', color: '#3730a3' }
                }

                const isHetHan = Boolean(drug.is_het_han ?? drug.isExpired)
                const ngayHetHan = drug.ngay_het_han_so_dang_ky || drug.expiry_date
                const expStatus = getExpiryStatus(ngayHetHan, isHetHan)

                return (
                  <tr key={id}>
                    {/* Tên thuốc & Phân loại: giới hạn 2 dòng kèm dấu "...", font vừa phải */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                        <span
                          style={{
                            fontWeight: 500,
                            fontSize: 13,
                            color: 'var(--ink)',
                            cursor: 'pointer',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            lineHeight: 1.4,
                            wordBreak: 'break-word',
                          }}
                          onClick={() => onViewDetail && onViewDetail(drug)}
                          title={tenThuoc}
                        >
                          {tenThuoc}
                        </span>
                        {badgeLabel && (
                          <span
                            title={badgeTooltip}
                            style={{
                              fontSize: 10,
                              fontWeight: 600,
                              padding: '1px 5px',
                              borderRadius: 4,
                              backgroundColor: badgeColors.bg,
                              color: badgeColors.color,
                              letterSpacing: '0.02em',
                              flexShrink: 0,
                              marginTop: 2,
                            }}
                          >
                            {badgeLabel}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Số đăng ký: chỉ hiện SĐK, không lặp lại dòng ngày hết hạn */}
                    <td>
                      <span style={{ fontSize: 12.5, color: 'var(--ink)' }}>
                        {soDangKy}
                      </span>
                    </td>

                    {/* Dạng bào chế */}
                    <td className="ut-cell-text" style={{ fontSize: 12.5 }}>
                      {dangBaoChe}
                    </td>

                    {/* Cơ sở sản xuất */}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 12, lineHeight: 1.35 }} title={sanXuat}>
                          {sanXuat}
                        </span>
                        {nuocSanXuat && (
                          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                            {nuocSanXuat}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Hiệu lực SĐK (chỉ hiển thị hiệu lực pháp lý) */}
                    <td style={{ textAlign: 'center' }}>
                      {expStatus.status === 'expired' ? (
                        <span className="ut-state danger" title={expStatus.detail}>
                          Hết hạn SĐK
                        </span>
                      ) : expStatus.status === 'expiring_soon' ? (
                        <span
                          className="ut-state"
                          title={expStatus.detail}
                          style={{
                            background: '#fef3c7',
                            color: '#b45309',
                            border: '1px solid #fde68a',
                          }}
                        >
                          Sắp hết hạn
                        </span>
                      ) : (
                        <span className="ut-state ok" title={expStatus.detail}>
                          Còn hiệu lực
                        </span>
                      )}
                    </td>

                    {/* Thao tác: Nút tròn mở chi tiết thuốc */}
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="user-row-expand-btn"
                        onClick={() => onViewDetail && onViewDetail(drug)}
                        title="Xem chi tiết thuốc"
                        aria-label={`Xem chi tiết ${tenThuoc}`}
                      >
                        <ChevronRight className="user-row-expand-icon" />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Phân trang & Ô chọn số dòng / trang ── */}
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
            <span className="muted" style={{ fontSize: 12 }}>
              Tổng số <strong>{pagination?.totalItems || 0}</strong> thuốc · Trang{' '}
              <strong>{pagination?.page || 1}</strong> / {Math.max(Number(pagination?.totalPages || 1), 1)}
            </span>

            {/* Ô chọn số dòng / trang chuyển xuống chân bảng */}
            {onSizeChange && (
              <select
                value={pagination.size || 20}
                onChange={(e) => onSizeChange(Number(e.target.value))}
                style={{
                  borderRadius: 6,
                  fontSize: 12,
                  padding: '3px 8px',
                  border: '1px solid var(--line)',
                  background: '#fff',
                }}
                aria-label="Số bản ghi mỗi trang"
              >
                <option value={10}>10 dòng / trang</option>
                <option value={20}>20 dòng / trang</option>
                <option value={50}>50 dòng / trang</option>
                <option value={100}>100 dòng / trang</option>
              </select>
            )}
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="btn secondary"
              disabled={(pagination?.page || 1) <= 1 || loading}
              onClick={() => onPageChange && onPageChange((pagination?.page || 1) - 1)}
              style={{ padding: '5px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <ChevronLeft style={{ width: 14, height: 14 }} aria-hidden="true" />
              <span>Trước</span>
            </button>
            <span style={{ fontSize: 12, fontWeight: 600, padding: '0 4px', color: 'var(--forest)' }}>
              {pagination?.page || 1}
            </span>
            <button
              type="button"
              className="btn secondary"
              disabled={(pagination?.page || 1) >= (pagination?.totalPages || 1) || loading}
              onClick={() => onPageChange && onPageChange((pagination?.page || 1) + 1)}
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
