import { useState, useEffect, useMemo } from 'react'
import {
  AlertCircle,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Save,
  X,
} from 'lucide-react'
import { getAdminDrugDetail, updateAdminDrug, setAdminDrugActive } from '../../services/api'

function formatDateOnly(val) {
  if (!val) return null
  const d = new Date(val)
  if (isNaN(d.getTime())) return String(val)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function formatDateTime(val) {
  if (!val) return null
  const d = new Date(val)
  if (isNaN(d.getTime())) return String(val)
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}

function Row({ label, children, isEmphasized = false }) {
  const isEmpty =
    children === undefined ||
    children === null ||
    children === '' ||
    children === '—'

  return (
    <div className="ud-row">
      <dt style={{ fontWeight: 400, color: 'var(--muted)' }}>{label}</dt>
      <dd style={{ fontWeight: isEmphasized ? 600 : 400, color: 'var(--ink)' }}>
        {isEmpty ? (
          <span style={{ color: 'var(--muted)', opacity: 0.65 }}>Chưa có</span>
        ) : (
          children
        )}
      </dd>
    </div>
  )
}

function FormRow({ label, required = false, children }) {
  return (
    <div className="ud-row" style={{ alignItems: 'center' }}>
      <dt style={{ fontWeight: 400, color: 'var(--muted)' }}>
        {label} {required && <span style={{ color: '#dc2626' }}>*</span>}
      </dt>
      <dd style={{ fontWeight: 400 }}>{children}</dd>
    </div>
  )
}

const inputStyle = {
  width: '100%',
  padding: '6px 10px',
  fontSize: 13,
  fontFamily: 'inherit',
  color: 'var(--ink)',
  background: '#fff',
  borderRadius: 6,
  border: '1px solid var(--line)',
  outline: 'none',
}

const textareaStyle = {
  width: '100%',
  padding: '8px 10px',
  fontSize: 13,
  lineHeight: 1.5,
  fontFamily: 'inherit',
  color: 'var(--ink)',
  background: '#fff',
  borderRadius: 6,
  border: '1px solid var(--line)',
  resize: 'vertical',
  outline: 'none',
}

export default function DrugDetailModal({
  open = false,
  drug = null,
  onClose,
  onDrugUpdated,
}) {
  const [activeTab, setActiveTab] = useState('registration') // 'registration' | 'details' | 'monograph'
  const [data, setData] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [togglingActive, setTogglingActive] = useState(false)
  const [submittingEdit, setSubmittingEdit] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [initialEditForm, setInitialEditForm] = useState({})

  // Confirmation dialogs
  const [showActiveConfirm, setShowActiveConfirm] = useState(false)
  const [showConfirmDiscard, setShowConfirmDiscard] = useState(false)
  const [pendingAction, setPendingAction] = useState(null) // { type: 'close' } | { type: 'tab', tab: '...' }

  // Copy state
  const [copied, setCopied] = useState(false)

  const buildFormFromData = (item) => {
    const details = item?.details || {}
    return {
      ten_thuoc: item?.ten_thuoc || '',
      so_dang_ky: item?.so_dang_ky || '',
      hoat_chat_chinh: item?.hoat_chat_chinh || '',
      ham_luong: item?.ham_luong || '',
      dang_bao_che: item?.dang_bao_che || '',
      phan_loai_thuoc_enum: item?.phan_loai_thuoc_enum || 'OTC',
      packaging_spec: details?.packaging_spec || item?.dong_goi || '',
      cong_ty_san_xuat: item?.cong_ty_san_xuat || '',
      nuoc_san_xuat: item?.nuoc_san_xuat || '',
      cong_ty_dang_ky: item?.cong_ty_dang_ky || '',
      nuoc_dang_ky: item?.nuoc_dang_ky || '',
      ngay_cap_so_dang_ky: item?.ngay_cap_so_dang_ky
        ? String(item.ngay_cap_so_dang_ky).split('T')[0]
        : '',
      ngay_het_han_so_dang_ky: item?.ngay_het_han_so_dang_ky
        ? String(item.ngay_het_han_so_dang_ky).split('T')[0]
        : '',
      indications: details?.indications || item?.indications || '',
      dosage_instructions: details?.dosage_instructions || item?.dosage_instructions || '',
      contraindications: details?.contraindications || item?.contraindications || '',
      side_effects: details?.side_effects || item?.side_effects || '',
      interactions: details?.interactions || item?.interactions || '',
      precautions: details?.precautions || item?.precautions || '',
      storage_conditions: details?.storage_conditions || item?.storage_conditions || '',
    }
  }

  useEffect(() => {
    if (!open || !drug) {
      setData(null)
      setErrorMsg(null)
      setSuccessMsg(null)
      setIsEditing(false)
      setActiveTab('registration')
      setShowActiveConfirm(false)
      setShowConfirmDiscard(false)
      setPendingAction(null)
      return
    }

    setData(drug)
    setErrorMsg(null)
    setSuccessMsg(null)
    setIsEditing(false)
    setActiveTab('registration')

    const initial = buildFormFromData(drug)
    setEditForm(initial)
    setInitialEditForm(initial)

    const drugId = drug.id || drug._id || drug.so_dang_ky
    if (!drugId) return

    setLoadingDetail(true)
    getAdminDrugDetail(drugId)
      .then((res) => {
        const full = res?.data || res || {}
        setData((prev) => ({ ...prev, ...full }))
        const formUpdated = buildFormFromData({ ...drug, ...full })
        setEditForm(formUpdated)
        setInitialEditForm(formUpdated)
      })
      .catch((err) => {
        console.warn('[DrugDetailModal] Không thể tải chi tiết thuốc:', err)
      })
      .finally(() => {
        setLoadingDetail(false)
      })
  }, [open, drug])

  const isDirty = useMemo(() => {
    return JSON.stringify(editForm) !== JSON.stringify(initialEditForm)
  }, [editForm, initialEditForm])

  // Accessibility: Focus trap & Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showConfirmDiscard) {
          setShowConfirmDiscard(false)
          setPendingAction(null)
        } else if (showActiveConfirm) {
          setShowActiveConfirm(false)
        } else if (isEditing && isDirty) {
          setPendingAction({ type: 'close' })
          setShowConfirmDiscard(true)
        } else {
          onClose()
        }
      }
    }

    if (open) {
      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, isEditing, isDirty, showConfirmDiscard, showActiveConfirm, onClose])

  if (!open || !data) return null

  const isActive = Boolean(data.is_active ?? data.isActive ?? true)
  const isHetHan = Boolean(data.is_het_han ?? data.isExpired)
  const isDaRut = Boolean(data.is_da_rut_so_dang_ky ?? data.isWithdrawn)
  const details = data.details || {}
  const monograph = data.monograph || null
  const soDangKy = data.so_dang_ky || data.registration_number || ''
  const ngayHetHan = data.ngay_het_han_so_dang_ky || data.expiry_date

  // Ngày cập nhật cuối cùng nếu API trả về
  // TODO: Chờ backend bổ sung trường updated_at vào API chi tiết thuốc nếu chưa có
  const lastUpdatedAt = data.updated_at || data.updatedAt || data.modified_at

  const handleCopySdk = () => {
    if (!soDangKy) return
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(soDangKy)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  const handleToggleActiveConfirm = async () => {
    const drugId = data.id || data._id || data.so_dang_ky
    if (!drugId) return
    setTogglingActive(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    const nextState = !isActive
    try {
      await setAdminDrugActive(drugId, nextState)
      const updated = { ...data, is_active: nextState }
      setData(updated)
      setShowActiveConfirm(false)
      setSuccessMsg(
        nextState
          ? 'Đã hiển thị lại thuốc cho người dùng tra cứu.'
          : 'Đã ẩn thuốc khỏi danh mục người dùng.'
      )
      if (onDrugUpdated) onDrugUpdated(updated)
    } catch (err) {
      setErrorMsg(`Không thể cập nhật trạng thái: ${err.message}`)
    } finally {
      setTogglingActive(false)
    }
  }

  const handleStartEdit = () => {
    setIsEditing(true)
    setErrorMsg(null)
    setSuccessMsg(null)
  }

  const handleCancelEdit = () => {
    if (isDirty) {
      setPendingAction({ type: 'cancelEdit' })
      setShowConfirmDiscard(true)
    } else {
      setIsEditing(false)
      setEditForm(initialEditForm)
    }
  }

  const handleTabChange = (nextTab) => {
    if (nextTab === activeTab) return
    if (isEditing && isDirty) {
      setPendingAction({ type: 'tab', tab: nextTab })
      setShowConfirmDiscard(true)
    } else {
      setActiveTab(nextTab)
    }
  }

  const handleRequestClose = () => {
    if (isEditing && isDirty) {
      setPendingAction({ type: 'close' })
      setShowConfirmDiscard(true)
    } else {
      onClose()
    }
  }

  const handleConfirmDiscard = () => {
    setEditForm(initialEditForm)
    setIsEditing(false)
    setShowConfirmDiscard(false)

    if (pendingAction?.type === 'close') {
      onClose()
    } else if (pendingAction?.type === 'tab') {
      setActiveTab(pendingAction.tab)
    }
    setPendingAction(null)
  }

  const handleSaveEdit = async () => {
    const drugId = data.id || data._id || data.so_dang_ky
    if (!drugId) return
    setSubmittingEdit(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const res = await updateAdminDrug(drugId, editForm)
      const updatedData = res?.data || res || { ...data, ...editForm }
      setData((prev) => ({ ...prev, ...updatedData }))
      const nextInitial = buildFormFromData({ ...data, ...updatedData })
      setInitialEditForm(nextInitial)
      setEditForm(nextInitial)
      setIsEditing(false)
      setSuccessMsg('Đã lưu thay đổi thông tin thuốc thành công.')
      if (onDrugUpdated) onDrugUpdated({ ...data, ...editForm, ...updatedData })
    } catch (err) {
      setErrorMsg(`Lỗi khi lưu thông tin: ${err.message}`)
    } finally {
      setSubmittingEdit(false)
    }
  }

  return (
    <div
      className="drawer-bg"
      onClick={handleRequestClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drug-detail-title"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(24, 32, 24, 0.45)',
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="modal"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 8,
          width: 'min(880px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          boxShadow: '0 20px 48px rgba(0,0,0,0.18)',
          border: '1px solid var(--line)',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── 1. MODAL HEADER ── */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            background: '#fff',
            gap: 16,
          }}
        >
          {/* Cột trái: Tên thuốc & Trạng thái */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2
              id="drug-detail-title"
              style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink)', margin: 0 }}
            >
              {data.ten_thuoc || 'Chi tiết thuốc'}
            </h2>

            {/* Badge trạng thái lưu hành / ẩn */}
            {isActive ? (
              <span className="ud-state positive" style={{ fontSize: 11.5 }}>
                Đang lưu hành
              </span>
            ) : (
              <span
                className="ud-state"
                style={{ fontSize: 11.5, background: '#f3f4f6', color: '#6b7280' }}
              >
                Đã ẩn khỏi người dùng
              </span>
            )}
          </div>

          {/* Cột phải: Các nút thao tác Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Nút Ẩn / Hiển thị lại */}
            <button
              type="button"
              className={`btn ${isActive ? 'secondary' : 'primary'}`}
              onClick={() => setShowActiveConfirm(true)}
              disabled={togglingActive}
              style={{
                padding: '5px 12px',
                fontSize: 12.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              {isActive ? (
                <>
                  <EyeOff style={{ width: 13, height: 13 }} />
                  <span>Ẩn khỏi người dùng</span>
                </>
              ) : (
                <>
                  <Eye style={{ width: 13, height: 13 }} />
                  <span>Hiển thị lại</span>
                </>
              )}
            </button>

            {/* Nút Chỉnh sửa */}
            {!isEditing && (
              <button
                type="button"
                className="btn secondary"
                onClick={handleStartEdit}
                style={{
                  padding: '5px 12px',
                  fontSize: 12.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Edit3 style={{ width: 13, height: 13 }} />
                <span>Chỉnh sửa</span>
              </button>
            )}

            {/* Nút đóng X */}
            <button
              type="button"
              className="ud-head-close"
              onClick={handleRequestClose}
              aria-label="Đóng modal"
            >
              <X style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>

        {/* ── 2. THANH TAB ĐIỀU HƯỚNG (Bỏ icon) ── */}
        <div className="pm-modal-tabs">
          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'registration' ? 'active' : ''}`}
            onClick={() => handleTabChange('registration')}
          >
            <span>Thông tin đăng ký & sản xuất</span>
          </button>

          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'details' ? 'active' : ''}`}
            onClick={() => handleTabChange('details')}
          >
            <span>Hướng dẫn & Dược lý</span>
          </button>

          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'monograph' ? 'active' : ''}`}
            onClick={() => handleTabChange('monograph')}
          >
            <span>Chuyên luận lâm sàng</span>
            {monograph && <span className="pa-tab-badge">Có</span>}
          </button>
        </div>

        {/* ── 3. MODAL BODY ── */}
        <div
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            flex: 1,
          }}
        >
          {loadingDetail && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: 13 }}>
              <Loader2 className="spinner" style={{ width: 14, height: 14 }} />
              Đang tải dữ liệu chi tiết…
            </div>
          )}

          {errorMsg && (
            <div
              style={{
                padding: '9px 12px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                borderRadius: 6,
                fontSize: 12.5,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <AlertCircle style={{ width: 14, height: 14, flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              style={{
                padding: '9px 12px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#15803d',
                borderRadius: 6,
                fontSize: 12.5,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Check style={{ width: 14, height: 14, flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ════ TAB 1: THÔNG TIN ĐĂNG KÝ & SẢN XUẤT ════ */}
          {activeTab === 'registration' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Khối 1: Nhận diện & Quy cách */}
              <section className="ud-section">
                <h3>Nhận diện & Quy cách</h3>
                <dl className="ud-list">
                  {isEditing ? (
                    <>
                      <FormRow label="Tên thuốc thương mại" required>
                        <input
                          type="text"
                          required
                          value={editForm.ten_thuoc}
                          onChange={(e) => setEditForm({ ...editForm, ten_thuoc: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Số đăng ký (SĐK)" required>
                        <input
                          type="text"
                          required
                          value={editForm.so_dang_ky}
                          onChange={(e) => setEditForm({ ...editForm, so_dang_ky: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Hoạt chất chính">
                        <input
                          type="text"
                          value={editForm.hoat_chat_chinh}
                          onChange={(e) => setEditForm({ ...editForm, hoat_chat_chinh: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Hàm lượng / Nồng độ">
                        <input
                          type="text"
                          value={editForm.ham_luong}
                          onChange={(e) => setEditForm({ ...editForm, ham_luong: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Dạng bào chế">
                        <input
                          type="text"
                          value={editForm.dang_bao_che}
                          onChange={(e) => setEditForm({ ...editForm, dang_bao_che: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Phân loại">
                        <select
                          value={editForm.phan_loai_thuoc_enum}
                          onChange={(e) => setEditForm({ ...editForm, phan_loai_thuoc_enum: e.target.value })}
                          style={inputStyle}
                        >
                          <option value="OTC">Thuốc không kê đơn (OTC)</option>
                          <option value="ETC">Thuốc kê đơn (ETC)</option>
                        </select>
                      </FormRow>

                      <FormRow label="Quy cách đóng gói">
                        <input
                          type="text"
                          value={editForm.packaging_spec}
                          onChange={(e) => setEditForm({ ...editForm, packaging_spec: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>
                    </>
                  ) : (
                    <>
                      <Row label="Tên thuốc thương mại" isEmphasized>
                        {data.ten_thuoc}
                      </Row>
                      <div className="ud-row" style={{ alignItems: 'center' }}>
                        <dt style={{ fontWeight: 400, color: 'var(--muted)' }}>Số đăng ký (SĐK)</dt>
                        <dd
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            fontWeight: 400,
                            color: 'var(--ink)',
                            margin: 0,
                          }}
                        >
                          <span>{data.so_dang_ky || <span style={{ color: 'var(--muted)', opacity: 0.65 }}>Chưa có</span>}</span>
                          {data.so_dang_ky && (
                            <button
                              type="button"
                              onClick={handleCopySdk}
                              title="Sao chép số đăng ký"
                              aria-label="Sao chép số đăng ký"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '2px 8px',
                                background: '#fff',
                                border: '1px solid var(--line)',
                                borderRadius: 4,
                                fontSize: 11.5,
                                color: copied ? 'var(--forest)' : 'var(--muted)',
                                cursor: 'pointer',
                              }}
                            >
                              {copied ? (
                                <>
                                  <Check style={{ width: 12, height: 12 }} />
                                  <span>Đã chép</span>
                                </>
                              ) : (
                                <>
                                  <Copy style={{ width: 12, height: 12 }} />
                                  <span>Sao chép</span>
                                </>
                              )}
                            </button>
                          )}
                        </dd>
                      </div>
                      <Row label="Hoạt chất chính" isEmphasized>
                        {data.hoat_chat_chinh}
                      </Row>
                      <Row label="Hàm lượng / Nồng độ">{data.ham_luong}</Row>
                      <Row label="Dạng bào chế">{data.dang_bao_che}</Row>
                      <Row label="Phân loại">
                        {data.phan_loai_thuoc_enum === 'ETC'
                          ? 'Thuốc kê đơn (ETC)'
                          : data.phan_loai_thuoc_enum === 'OTC'
                          ? 'Thuốc không kê đơn (OTC)'
                          : data.phan_loai_thuoc_enum}
                      </Row>
                      <Row label="Quy cách đóng gói">
                        {details.packaging_spec || data.dong_goi}
                      </Row>
                    </>
                  )}
                </dl>
              </section>

              {/* Khối 2: Cơ sở & Sản xuất */}
              <section className="ud-section">
                <h3>Cơ sở & Sản xuất</h3>
                <dl className="ud-list">
                  {isEditing ? (
                    <>
                      <FormRow label="Cơ sở sản xuất">
                        <input
                          type="text"
                          value={editForm.cong_ty_san_xuat}
                          onChange={(e) => setEditForm({ ...editForm, cong_ty_san_xuat: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Nước sản xuất">
                        <input
                          type="text"
                          value={editForm.nuoc_san_xuat}
                          onChange={(e) => setEditForm({ ...editForm, nuoc_san_xuat: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Cơ sở đăng ký">
                        <input
                          type="text"
                          value={editForm.cong_ty_dang_ky}
                          onChange={(e) => setEditForm({ ...editForm, cong_ty_dang_ky: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Nước đăng ký">
                        <input
                          type="text"
                          value={editForm.nuoc_dang_ky}
                          onChange={(e) => setEditForm({ ...editForm, nuoc_dang_ky: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>
                    </>
                  ) : (
                    <>
                      <Row label="Cơ sở sản xuất">{data.cong_ty_san_xuat}</Row>
                      <Row label="Nước sản xuất">{data.nuoc_san_xuat}</Row>
                      <Row label="Cơ sở đăng ký">{data.cong_ty_dang_ky}</Row>
                      <Row label="Nước đăng ký">{data.nuoc_dang_ky}</Row>
                    </>
                  )}
                </dl>
              </section>

              {/* Khối 3: Hiệu lực pháp lý (Gom thành 1 khối theo yêu cầu) */}
              <section className="ud-section">
                <h3>Hiệu lực pháp lý</h3>
                <dl className="ud-list">
                  {isEditing ? (
                    <>
                      <FormRow label="Ngày cấp SĐK">
                        <input
                          type="date"
                          value={editForm.ngay_cap_so_dang_ky}
                          onChange={(e) => setEditForm({ ...editForm, ngay_cap_so_dang_ky: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <FormRow label="Hạn hiệu lực SĐK">
                        <input
                          type="date"
                          value={editForm.ngay_het_han_so_dang_ky}
                          onChange={(e) => setEditForm({ ...editForm, ngay_het_han_so_dang_ky: e.target.value })}
                          style={inputStyle}
                        />
                      </FormRow>

                      <Row label="Tình trạng rút giấy phép">
                        {isDaRut ? (
                          <span style={{ color: '#b91c1c' }}>Đã bị rút giấy phép lưu hành</span>
                        ) : (
                          'Chưa bị rút'
                        )}
                      </Row>
                    </>
                  ) : (
                    <>
                      <Row label="Ngày cấp SĐK">{formatDateOnly(data.ngay_cap_so_dang_ky)}</Row>

                      <Row label="Hạn hiệu lực SĐK">
                        {isHetHan && ngayHetHan ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: 4,
                              background: '#fee2e2',
                              color: '#b91c1c',
                              fontSize: 12,
                            }}
                          >
                            Đã hết hạn ngày {formatDateOnly(ngayHetHan)}
                          </span>
                        ) : (
                          formatDateOnly(data.ngay_het_han_so_dang_ky)
                        )}
                      </Row>

                      <Row label="Tình trạng rút giấy phép">
                        {isDaRut ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: 4,
                              background: '#fee2e2',
                              color: '#b91c1c',
                              fontSize: 12,
                            }}
                          >
                            Đã bị rút giấy phép lưu hành
                          </span>
                        ) : (
                          'Chưa bị rút'
                        )}
                      </Row>
                    </>
                  )}
                </dl>
              </section>
            </div>
          )}

          {/* ════ TAB 2: HƯỚNG DẪN & DƯỢC LÝ ════ */}
          {activeTab === 'details' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Chỉ định */}
              <section className="ud-section">
                <h3>Chỉ định điều trị</h3>
                {isEditing ? (
                  <textarea
                    rows={3}
                    value={editForm.indications}
                    onChange={(e) => setEditForm({ ...editForm, indications: e.target.value })}
                    style={textareaStyle}
                  />
                ) : (
                  <div
                    style={{
                      padding: '10px 12px',
                      background: '#f9fafb',
                      borderRadius: 6,
                      fontSize: 13,
                      lineHeight: 1.5,
                      border: '1px solid var(--line)',
                      color: details.indications ? 'var(--ink)' : 'var(--muted)',
                    }}
                  >
                    {details.indications || 'Chưa có'}
                  </div>
                )}
              </section>

              {/* Liều dùng */}
              <section className="ud-section">
                <h3>Liều lượng & Hướng dẫn sử dụng</h3>
                {isEditing ? (
                  <textarea
                    rows={3}
                    value={editForm.dosage_instructions}
                    onChange={(e) => setEditForm({ ...editForm, dosage_instructions: e.target.value })}
                    style={textareaStyle}
                  />
                ) : (
                  <div
                    style={{
                      padding: '10px 12px',
                      background: '#f9fafb',
                      borderRadius: 6,
                      fontSize: 13,
                      lineHeight: 1.5,
                      border: '1px solid var(--line)',
                      color: details.dosage_instructions ? 'var(--ink)' : 'var(--muted)',
                    }}
                  >
                    {details.dosage_instructions || 'Chưa có'}
                  </div>
                )}
              </section>

              {/* Chống chỉ định */}
              <section className="ud-section">
                <h3>Chống chỉ định</h3>
                {isEditing ? (
                  <textarea
                    rows={3}
                    value={editForm.contraindications}
                    onChange={(e) => setEditForm({ ...editForm, contraindications: e.target.value })}
                    style={textareaStyle}
                  />
                ) : (
                  <div
                    style={{
                      padding: '10px 12px',
                      background: details.contraindications ? '#fef2f2' : '#f9fafb',
                      borderRadius: 6,
                      fontSize: 13,
                      lineHeight: 1.5,
                      border: `1px solid ${details.contraindications ? '#fecaca' : 'var(--line)'}`,
                      color: details.contraindications ? '#991b1b' : 'var(--muted)',
                    }}
                  >
                    {details.contraindications || 'Chưa có'}
                  </div>
                )}
              </section>

              {/* Tác dụng phụ & Tương tác */}
              <div className="ud-general">
                <section className="ud-section">
                  <h3>Tác dụng không mong muốn (ADR)</h3>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={editForm.side_effects}
                      onChange={(e) => setEditForm({ ...editForm, side_effects: e.target.value })}
                      style={textareaStyle}
                    />
                  ) : (
                    <div
                      style={{
                        padding: '10px 12px',
                        background: '#f9fafb',
                        borderRadius: 6,
                        fontSize: 13,
                        lineHeight: 1.5,
                        border: '1px solid var(--line)',
                        color: details.side_effects ? 'var(--ink)' : 'var(--muted)',
                      }}
                    >
                      {details.side_effects || 'Chưa có'}
                    </div>
                  )}
                </section>

                <section className="ud-section">
                  <h3>Tương tác thuốc cần chú ý</h3>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={editForm.interactions}
                      onChange={(e) => setEditForm({ ...editForm, interactions: e.target.value })}
                      style={textareaStyle}
                    />
                  ) : (
                    <div
                      style={{
                        padding: '10px 12px',
                        background: '#f9fafb',
                        borderRadius: 6,
                        fontSize: 13,
                        lineHeight: 1.5,
                        border: '1px solid var(--line)',
                        color: details.interactions ? 'var(--ink)' : 'var(--muted)',
                      }}
                    >
                      {details.interactions || 'Chưa có'}
                    </div>
                  )}
                </section>
              </div>

              {/* Thận trọng & Bảo quản */}
              <div className="ud-general">
                <section className="ud-section">
                  <h3>Lưu ý & Thận trọng</h3>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={editForm.precautions}
                      onChange={(e) => setEditForm({ ...editForm, precautions: e.target.value })}
                      style={textareaStyle}
                    />
                  ) : (
                    <div
                      style={{
                        padding: '10px 12px',
                        background: '#f9fafb',
                        borderRadius: 6,
                        fontSize: 13,
                        lineHeight: 1.5,
                        border: '1px solid var(--line)',
                        color: details.precautions ? 'var(--ink)' : 'var(--muted)',
                      }}
                    >
                      {details.precautions || 'Chưa có'}
                    </div>
                  )}
                </section>

                <section className="ud-section">
                  <h3>Điều kiện bảo quản</h3>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={editForm.storage_conditions}
                      onChange={(e) => setEditForm({ ...editForm, storage_conditions: e.target.value })}
                      style={textareaStyle}
                    />
                  ) : (
                    <div
                      style={{
                        padding: '10px 12px',
                        background: '#f9fafb',
                        borderRadius: 6,
                        fontSize: 13,
                        lineHeight: 1.5,
                        border: '1px solid var(--line)',
                        color: details.storage_conditions ? 'var(--ink)' : 'var(--muted)',
                      }}
                    >
                      {details.storage_conditions || 'Chưa có'}
                    </div>
                  )}
                </section>
              </div>

              {/* Nguồn thông tin nếu có */}
              {(details.source_name || details.source_url) && (
                <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>Nguồn tài liệu: {details.source_name || 'Cục Quản lý Dược'}</span>
                  {details.source_url && (
                    <a
                      href={details.source_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--forest)', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                    >
                      Xem trang gốc <ExternalLink style={{ width: 11, height: 11 }} />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ════ TAB 3: CHUYÊN LUẬN LÂM SÀNG ════ */}
          {activeTab === 'monograph' && (
            <div>
              {monograph ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <section className="ud-section">
                    <h3>Chuyên luận hoạt chất: {monograph.generic_name || data.hoat_chat_chinh}</h3>
                    <dl className="ud-list">
                      <Row label="Nhóm dược lý">{monograph.pharmacological_class}</Row>
                      <Row label="Mã ATC">{monograph.atc_code}</Row>
                      <Row label="Phân loại thai kỳ">{monograph.pregnancy_category}</Row>
                    </dl>
                  </section>

                  {monograph.mechanism_of_action && (
                    <section className="ud-section">
                      <h3>Cơ chế tác dụng</h3>
                      <div style={{ padding: '10px 12px', background: '#f9fafb', borderRadius: 6, fontSize: 13, lineHeight: 1.5, border: '1px solid var(--line)' }}>
                        {monograph.mechanism_of_action}
                      </div>
                    </section>
                  )}

                  {monograph.pharmacokinetics && (
                    <section className="ud-section">
                      <h3>Dược động học</h3>
                      <div style={{ padding: '10px 12px', background: '#f9fafb', borderRadius: 6, fontSize: 13, lineHeight: 1.5, border: '1px solid var(--line)' }}>
                        {monograph.pharmacokinetics}
                      </div>
                    </section>
                  )}

                  {monograph.black_box_warning && (
                    <section className="ud-section">
                      <h3 style={{ color: '#b91c1c' }}>Cảnh báo an toàn quan trọng (Black Box)</h3>
                      <div style={{ padding: '10px 12px', background: '#fef2f2', borderRadius: 6, fontSize: 13, lineHeight: 1.5, border: '1px solid #fecaca', color: '#991b1b' }}>
                        {monograph.black_box_warning}
                      </div>
                    </section>
                  )}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--muted)', fontSize: 13 }}>
                  <p style={{ margin: 0, fontWeight: 500, color: 'var(--ink)' }}>Chưa có chuyên luận</p>
                  <p style={{ margin: '4px 0 0', fontSize: 12 }}>
                    Thuốc này hiện chưa liên kết với chuyên luận lâm sàng trong kho dữ liệu.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── 4. FOOTER CỐ ĐỊNH: THANH LƯU / HỦY KHI EDIT HOẶC DÒNG NGÀY CẬP NHẬT ── */}
        {isEditing ? (
          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--line)',
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: 12.5, color: isDirty ? 'var(--ink)' : 'var(--muted)' }}>
              {isDirty ? 'Có thay đổi chưa lưu' : 'Chế độ chỉnh sửa thông tin'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="btn ghost"
                onClick={handleCancelEdit}
                disabled={submittingEdit}
                style={{ fontSize: 13 }}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={handleSaveEdit}
                disabled={submittingEdit}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}
              >
                {submittingEdit ? (
                  <>
                    <Loader2 className="spinner" style={{ width: 14, height: 14 }} /> Đang lưu…
                  </>
                ) : (
                  <>
                    <Save style={{ width: 14, height: 14 }} /> Lưu thay đổi
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: '10px 20px',
              borderTop: '1px solid var(--line)',
              background: '#fbfcfb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              color: 'var(--muted)',
            }}
          >
            <div>
              {lastUpdatedAt ? (
                <span>Cập nhật lần cuối: {formatDateTime(lastUpdatedAt)}</span>
              ) : null}
            </div>
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              style={{ fontSize: 12, padding: '4px 10px' }}
            >
              Đóng
            </button>
          </div>
        )}
      </div>

      {/* ── DIALOG XÁC NHẬN: ẨN / HIỂN THỊ LẠI THUỐC ── */}
      {showActiveConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={(e) => {
            e.stopPropagation()
            if (!togglingActive) setShowActiveConfirm(false)
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 8,
              padding: '20px 22px',
              maxWidth: 440,
              width: '100%',
              boxShadow: '0 12px 32px rgba(0,0,0,0.2)',
              border: '1px solid var(--line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
              {isActive ? 'Ẩn thuốc khỏi người dùng' : 'Hiển thị lại thuốc'}
            </h3>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--muted)' }}>
              {isActive ? (
                <>
                  Thuốc sẽ không còn hiển thị với người dùng. Kế hoạch dùng thuốc hiện có không bị ảnh hưởng.
                </>
              ) : (
                <>
                  Thuốc sẽ được hiển thị trở lại cho người dùng tra cứu trong danh mục.
                </>
              )}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setShowActiveConfirm(false)}
                disabled={togglingActive}
                style={{ fontSize: 13 }}
              >
                Hủy
              </button>
              <button
                type="button"
                className={`btn ${isActive ? 'secondary' : 'primary'}`}
                onClick={handleToggleActiveConfirm}
                disabled={togglingActive}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}
              >
                {togglingActive && <Loader2 className="spinner" style={{ width: 14, height: 14 }} />}
                {isActive ? 'Xác nhận ẩn' : 'Xác nhận hiển thị'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DIALOG XÁC NHẬN: BỎ THAY ĐỔI CHƯA LƯU (DIRTY DISCARD) ── */}
      {showConfirmDiscard && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={(e) => {
            e.stopPropagation()
            setShowConfirmDiscard(false)
            setPendingAction(null)
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 8,
              padding: '20px 22px',
              maxWidth: 420,
              width: '100%',
              boxShadow: '0 12px 32px rgba(0,0,0,0.2)',
              border: '1px solid var(--line)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>
              Thay đổi chưa được lưu
            </h3>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--muted)' }}>
              Bạn đang có những thay đổi chưa lưu. Bạn có chắc chắn muốn bỏ qua các chỉnh sửa này?
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setShowConfirmDiscard(false)
                  setPendingAction(null)
                }}
                style={{ fontSize: 13 }}
              >
                Ở lại chỉnh sửa
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={handleConfirmDiscard}
                style={{ fontSize: 13 }}
              >
                Bỏ thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
