import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Mail,
  Maximize2,
  Phone,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  User,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { getPharmacistApplications, getPharmacistDetail } from '../../services/api'
import { getDocumentSignedUrl } from '../pharmacist/approvalUtils'

export function isExpired(val) {
  if (val === null || val === undefined || val === '') return false
  if (typeof val === 'boolean') return val
  if (typeof val === 'object' && val !== null) {
    if (val.expired !== undefined) return Boolean(val.expired)
    if (val.is_expired !== undefined) return Boolean(val.is_expired)
  }
  const d = new Date(val)
  if (!isNaN(d.getTime())) {
    return d.getTime() < Date.now()
  }
  return false
}

function formatDateOnly(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return String(iso)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * PharmacistDetailModal component
 * Header hoàn toàn tối giản, toàn bộ thông tin Dược sĩ được đưa vào vùng body riêng biệt,
 * hiển thị theo các tab tiêu mục và liệt kê đơn giản, rõ ràng, dễ nhìn.
 */
export default function PharmacistDetailModal({
  open,
  pharmacist,
  onClose,
  onAction, // (pharmacist, 'suspend' | 'activate') => void
}) {
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'docs' | 'profile' | 'bank'
  const [detail, setDetail] = useState(null)
  const [application, setApplication] = useState(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [docList, setDocList] = useState([])
  const [docLoading, setDocLoading] = useState(false)
  const [zoomImage, setZoomImage] = useState(null)

  useEffect(() => {
    if (!open || !pharmacist) {
      setDetail(null)
      setApplication(null)
      setDocList([])
      setZoomImage(null)
      setActiveTab('general')
      return
    }

    const id = pharmacist.user_id || pharmacist.id
    setDetail(pharmacist)
    setLoading(true)
    let isMounted = true

    const loadAllData = async () => {
      let fullProfile = {}
      let matchedApp = null

      // 1. Gọi API getPharmacistDetail(id)
      try {
        const res = await getPharmacistDetail(id)
        fullProfile = res?.data || res || {}

        // Kiểm tra xem backend đã join pharmacist_applications chưa
        if (Array.isArray(fullProfile.pharmacist_applications) && fullProfile.pharmacist_applications.length > 0) {
          matchedApp = fullProfile.pharmacist_applications[0]
        } else if (fullProfile.pharmacist_applications && typeof fullProfile.pharmacist_applications === 'object') {
          matchedApp = fullProfile.pharmacist_applications
        } else if (fullProfile.application) {
          matchedApp = fullProfile.application
        }
      } catch (err) {
        console.warn('[PharmacistDetailModal] getPharmacistDetail error:', err)
      }

      // 2. Cơ chế fallback: Nếu chưa có đơn hoặc thiếu file tài liệu, lấy từ getPharmacistApplications
      if (!matchedApp || (!matchedApp.certificate_path && !matchedApp.id_document_paths)) {
        try {
          const allApps = await getPharmacistApplications({ status: 'ALL' })
          const list = Array.isArray(allApps) ? allApps : allApps?.content || []
          const found = list.find(
            (a) =>
              a.user_id === id ||
              a.users?.id === id ||
              (a.users?.email && a.users.email === (fullProfile.users?.email || pharmacist.users?.email))
          )
          if (found) {
            matchedApp = { ...found, ...(matchedApp || {}) }
          }
        } catch (err) {
          console.warn('[PharmacistDetailModal] Fallback getPharmacistApplications error:', err)
        }
      }

      const mergedProfile = { ...pharmacist, ...fullProfile }

      if (isMounted) {
        setDetail(mergedProfile)
        setApplication(matchedApp)
        resolveAndSetDocuments(mergedProfile, matchedApp)
        setLoading(false)
      }
    }

    loadAllData()

    return () => {
      isMounted = false
    }
  }, [open, pharmacist])

  // Trích xuất tất cả tệp tài liệu và lấy signed URL
  const resolveAndSetDocuments = async (profileData, appData) => {
    setDocLoading(true)
    const rawDocs = []

    // 1. CCHN (Chứng chỉ hành nghề)
    const certPath =
      appData?.certificate_path ||
      appData?.license_path ||
      profileData?.certificate_path ||
      profileData?.license_path
    if (certPath) {
      rawDocs.push({
        id: 'cert',
        title: 'Chứng chỉ hành nghề (CCHN)',
        category: 'Hồ sơ pháp lý',
        tag: 'Bắt buộc',
        tagColor: 'var(--forest)',
        path: certPath,
      })
    }

    // 2. Căn cước công dân (Mặt trước / Mặt sau)
    const idPaths = Array.isArray(appData?.id_document_paths)
      ? appData.id_document_paths
      : Array.isArray(profileData?.id_document_paths)
        ? profileData.id_document_paths
        : []
    idPaths.forEach((path, idx) => {
      rawDocs.push({
        id: `id_${idx}`,
        title: idx === 0 ? 'Căn cước công dân (Mặt trước)' : idx === 1 ? 'Căn cước công dân (Mặt sau)' : `CCCD Đính kèm #${idx + 1}`,
        category: 'Định danh cá nhân',
        tag: 'Định danh',
        tagColor: '#2563eb',
        path,
      })
    })

    // 3. Chứng chỉ đào tạo bổ sung
    const extraPaths = Array.isArray(appData?.extra_certificate_paths)
      ? appData.extra_certificate_paths
      : Array.isArray(profileData?.extra_certificate_paths)
        ? profileData.extra_certificate_paths
        : []
    extraPaths.forEach((path, idx) => {
      rawDocs.push({
        id: `extra_${idx}`,
        title: `Chứng chỉ đào tạo / Bổ sung #${idx + 1}`,
        category: 'Chuyên môn y dược',
        tag: 'Bổ sung',
        tagColor: '#d97706',
        path,
      })
    })

    // 4. Ảnh chân dung
    const portraitPath = appData?.portrait_path || profileData?.portrait_path
    if (portraitPath) {
      rawDocs.push({
        id: 'portrait',
        title: 'Ảnh chân dung Dược sĩ',
        category: 'Hồ sơ cá nhân',
        tag: 'Chân dung',
        tagColor: '#0891b2',
        path: portraitPath,
      })
    }

    // 5. Mã QR tài khoản nhận tiền
    const qrPath = appData?.payment_qr_path || profileData?.payment_qr_path
    if (qrPath) {
      rawDocs.push({
        id: 'payment_qr',
        title: 'Mã QR thanh toán ngân hàng',
        category: 'Thanh toán & Đối soát',
        tag: 'Thanh toán',
        tagColor: '#7c3aed',
        path: qrPath,
      })
    }

    // Tải đồng thời signed URL
    const resolved = await Promise.all(
      rawDocs.map(async (doc) => {
        if (!doc.path) return { ...doc, url: null, error: 'Không có đường dẫn tệp' }
        if (doc.path.startsWith('http://') || doc.path.startsWith('https://')) {
          return { ...doc, url: doc.path, error: null }
        }
        try {
          const signedUrl = await getDocumentSignedUrl(doc.path)
          return {
            ...doc,
            url: signedUrl,
            error: signedUrl ? null : 'Không thể lấy liên kết ảnh bảo mật',
          }
        } catch (err) {
          return { ...doc, url: null, error: err.message || 'Lỗi tải ảnh' }
        }
      })
    )

    setDocList(resolved)
    setDocLoading(false)
  }

  if (!open || !pharmacist) return null

  const p = detail || pharmacist
  const app = application || {}

  const fullName = p.users?.full_name || p.fullName || 'Dược sĩ'
  const email = p.users?.email || p.email || '—'
  const phone = p.users?.phone || p.phone || 'Chưa cập nhật'
  const licenceNumber = p.licence_number || app.licence_number || p.license || '—'
  const licenceIssuer = app.licence_issuer || p.licence_issuer || 'SO Y TE DA NANG - 2020'
  const licenceYear = app.licence_year || p.licence_year || '—'
  const workplace = p.workplace || app.workplace || 'Chưa cập nhật nơi công tác'
  const expYears = p.years_experience ?? app.years_experience ?? 0
  const isSuspended = Boolean(p.suspended)
  const isOnDuty = Boolean(p.on_duty)
  const specialties = Array.isArray(p.specialties) && p.specialties.length > 0 ? p.specialties : app.specialties || []
  const createdAt = p.created_at || p.users?.created_at
  const appCreatedAt = app.created_at || createdAt

  // ── Kiểm tra thời hạn giấy phép & CCHN (licence_expires_on & expires_on) ──
  const licenceExpiresOn =
    p.licence_expires_on ??
    app.licence_expires_on ??
    p.license_expires_on ??
    app.license_expires_on

  const expiresOn =
    p.expires_on ??
    app.expires_on

  const isLicenceExpired =
    Boolean(p.is_licence_expired || app.is_licence_expired || p.licence_expired || app.licence_expired) ||
    isExpired(licenceExpiresOn)

  const isExpiresOnExpired =
    Boolean(p.is_expired || app.is_expired || p.expired || app.expired) ||
    isExpired(expiresOn)

  const hasExpiredField = isLicenceExpired || isExpiresOnExpired

  const expiredReason = [
    isLicenceExpired
      ? `Chứng chỉ CCHN đã hết hạn${licenceExpiresOn && typeof licenceExpiresOn === 'string' ? ` (${formatDateOnly(licenceExpiresOn)})` : ''}`
      : '',
    isExpiresOnExpired
      ? `Hiệu lực giấy phép đã hết hạn${expiresOn && typeof expiresOn === 'string' ? ` (${formatDateOnly(expiresOn)})` : ''}`
      : '',
  ]
    .filter(Boolean)
    .join('; ') || 'Chứng chỉ/giấy phép đã hết hạn'

  // Thông tin ngân hàng lấy từ application hoặc profile
  const bankName = app.bank_name || p.bank_name || 'Chưa liên kết ngân hàng'
  const accountNumber = app.account_number || p.account_number || '—'
  const accountHolder = app.account_holder_name || p.account_holder_name || fullName

  const handleCopyLicence = () => {
    if (licenceNumber && licenceNumber !== '—') {
      navigator.clipboard.writeText(licenceNumber)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <>
      <div
        className="backdrop"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(10, 20, 12, 0.72)',
          backdropFilter: 'blur(5px)',
          WebkitBackdropFilter: 'blur(5px)',
          zIndex: 999,
          display: 'grid',
          placeItems: 'center',
          padding: '20px 16px',
        }}
        onClick={onClose}
      >
        <div
          className="modal"
          style={{
            position: 'relative',
            background: '#fff',
            borderRadius: 10,
            width: 'min(860px, 100%)',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            textAlign: 'left',
            boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
            borderTop: '4px solid var(--forest)',
            padding: 0,
            overflow: 'hidden',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* ── 1. MODAL HEADER (TỐI GIẢN HOÀN TOÀN, CHỈ CÓ TIÊU ĐỀ & NÚT ĐÓNG) ── */}
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#fff',
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Chi tiết Dược sĩ
            </h2>

            <button
              type="button"
              className="icon-btn close"
              style={{
                position: 'static',
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'var(--paper)',
                color: 'var(--muted)',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
                border: 0,
              }}
              onClick={onClose}
              aria-label="Đóng"
            >
              <X style={{ width: 15, height: 15 }} />
            </button>
          </div>

          {/* ── 2. THANH TAB ĐIỀU HƯỚNG NẰM NGAY ĐẦU BODY ── */}
          <div className="pm-modal-tabs">
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'general' ? 'active' : ''}`}
              onClick={() => setActiveTab('general')}
            >
              <User className="icon-sm" />
              <span>Thông tin chung</span>
            </button>
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'docs' ? 'active' : ''}`}
              onClick={() => setActiveTab('docs')}
            >
              <FileCheck className="icon-sm" />
              <span>Đơn đăng ký & Tệp ảnh ({docList.length})</span>
            </button>
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <Stethoscope className="icon-sm" />
              <span>Hành nghề & Chuyên môn</span>
              {hasExpiredField && (
                <span
                  style={{
                    marginLeft: 6,
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#fff',
                    background: 'var(--red)',
                    padding: '1px 6px',
                    borderRadius: 10,
                  }}
                >
                  HẾT HẠN
                </span>
              )}
            </button>
            <button
              type="button"
              className={`pm-modal-tab ${activeTab === 'bank' ? 'active' : ''}`}
              onClick={() => setActiveTab('bank')}
            >
              <CreditCard className="icon-sm" />
              <span>Tài khoản thụ hưởng</span>
            </button>
          </div>

          {/* ── 3. NỘI DUNG TỪNG TAB TRONG BODY (DANH SÁCH ĐƠN GIẢN, GỌN GÀNG) ── */}
          <div
            style={{
              padding: '20px 24px',
              overflowY: 'auto',
              flex: 1,
              background: '#fff',
            }}
          >
            {/* ── Cảnh báo Hết hạn CCHN / Giấy phép ── */}
            {hasExpiredField && (
              <div
                style={{
                  background: isSuspended ? '#fef2f2' : '#fff1f2',
                  border: '1px solid #fecdd3',
                  borderRadius: 8,
                  padding: '14px 18px',
                  marginBottom: 16,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: '#fee2e2',
                    color: 'var(--red)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  <AlertTriangle style={{ width: 18, height: 18 }} />
                </div>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 13.5, color: '#991b1b', display: 'block' }}>
                    Phát hiện giấy tờ / chứng chỉ đã hết hạn!
                  </strong>
                  <div style={{ fontSize: 12.5, color: '#b91c1c', marginTop: 4, lineHeight: 1.5 }}>
                    {isLicenceExpired && (
                      <div>
                        • <strong>Chứng chỉ hành nghề:</strong>{' '}
                        {licenceExpiresOn && typeof licenceExpiresOn === 'string'
                          ? `Hết hạn ngày ${formatDateOnly(licenceExpiresOn)}`
                          : 'Đã hết hạn'}
                      </div>
                    )}
                    {isExpiresOnExpired && (
                      <div>
                        • <strong>Hiệu lực giấy phép:</strong>{' '}
                        {expiresOn && typeof expiresOn === 'string'
                          ? `Hết hạn ngày ${formatDateOnly(expiresOn)}`
                          : 'Đã hết hạn'}
                      </div>
                    )}
                  </div>
                  {!isSuspended && (
                    <span style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4, display: 'block' }}>
                      Dược sĩ hiện vẫn đang hoạt động. Vui lòng sử dụng nút <strong>Tạm ngưng tài khoản</strong> ở góc dưới để bảo đảm an toàn tư vấn.
                    </span>
                  )}
                </div>
              </div>
            )}
            {/* ════════ TAB 1: THÔNG TIN CHUNG (DANH SÁCH ĐƠN GIẢN) ════════ */}
            {activeTab === 'general' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
                {isSuspended && (
                  <div
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: 6,
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12.5,
                      color: '#991b1b',
                    }}
                  >
                    <ShieldAlert style={{ width: 16, height: 16, color: 'var(--red)', flexShrink: 0 }} />
                    <span>
                      Lý do tạm ngưng: <strong>{p.suspension_reason || 'Chưa ghi nhận lý do chi tiết từ Admin'}</strong>
                    </span>
                  </div>
                )}

                <div
                  style={{
                    background: '#fcfdfc',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: '16px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    fontSize: 13,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Họ và tên Dược sĩ:</span>
                    <strong style={{ fontSize: 14, color: 'var(--forest)', fontWeight: 600 }}>DS. {fullName}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Email tài khoản:</span>
                    <span style={{ color: 'var(--ink)' }}>{email}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Số điện thoại:</span>
                    <span style={{ color: 'var(--ink)' }}>{phone}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Trạng thái tài khoản:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {isSuspended ? (
                        <span className="status danger">
                          <i aria-hidden="true" /> Tạm ngưng
                        </span>
                      ) : (
                        <span className="status positive">
                          <i aria-hidden="true" /> Đang hoạt động
                        </span>
                      )}
                    </div>
                  </div>



                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Trực tuyến tư vấn:</span>
                    {isOnDuty ? (
                      <span className="status positive">
                        <i aria-hidden="true" /> Đang trực
                      </span>
                    ) : (
                      <span className="status" style={{ color: 'var(--muted)' }}>
                        <i aria-hidden="true" style={{ background: '#94a3b8' }} /> Ngoại tuyến
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--muted)' }}>Thời gian tham gia:</span>
                    <span style={{ color: 'var(--ink)' }}>{formatDate(createdAt)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* ════════ TAB 2: ĐƠN ĐĂNG KÝ & TỆP ẢNH TÀI LIỆU ════════ */}
            {activeTab === 'docs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Application status strip */}
                <div
                  style={{
                    background: '#f8faf8',
                    border: '1px solid #dce6dc',
                    borderRadius: 8,
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 6,
                        background: '#eef7ee',
                        color: 'var(--forest)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <CheckCircle2 style={{ width: 16, height: 16 }} />
                    </div>
                    <div>
                      <strong style={{ fontSize: 13, color: 'var(--forest)', display: 'block' }}>
                        Hồ sơ đơn đăng ký Dược sĩ
                      </strong>
                      <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        Ngày nộp: {formatDate(appCreatedAt)}
                      </span>
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#2e5b30',
                      background: '#eef7ee',
                      padding: '3px 9px',
                      borderRadius: 6,
                      border: '1px solid #c2e2c2',
                    }}
                  >
                    ĐÃ PHÊ DUYỆT
                  </span>
                </div>

                {/* Direct Image Grid Gallery */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 12,
                    }}
                  >
                    <h3 style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
                      Tài liệu đính kèm ({docList.length})
                    </h3>
                    {docLoading && (
                      <span style={{ fontSize: 12, color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <RefreshCcw className="icon-sm" style={{ animation: 'spin 1s linear infinite' }} />
                        Đang lấy ảnh từ kho lưu trữ...
                      </span>
                    )}
                  </div>

                  {docList.length === 0 ? (
                    <div
                      style={{
                        padding: '36px 20px',
                        background: 'var(--paper)',
                        borderRadius: 8,
                        textAlign: 'center',
                        color: 'var(--muted)',
                      }}
                    >
                      <FileText style={{ width: 36, height: 36, margin: '0 auto 8px', opacity: 0.4 }} />
                      <p style={{ margin: 0, fontSize: 13 }}>
                        Dược sĩ chưa có tệp ảnh tài liệu nào được đính kèm trong hệ thống.
                      </p>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                        gap: 16,
                      }}
                    >
                      {docList.map((doc) => (
                        <div
                          key={doc.id}
                          style={{
                            border: '1px solid var(--line)',
                            borderRadius: 8,
                            background: '#fff',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {/* Card Header */}
                          <div
                            style={{
                              padding: '9px 12px',
                              borderBottom: '1px solid var(--line)',
                              background: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 600,
                                color: 'var(--ink)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: '72%',
                              }}
                              title={doc.title}
                            >
                              {doc.title}
                            </span>
                            <span
                              style={{
                                fontSize: 10.5,
                                padding: '1px 6px',
                                borderRadius: 4,
                                background: '#f0f4f0',
                                color: doc.tagColor || 'var(--forest)',
                                fontWeight: 600,
                              }}
                            >
                              {doc.tag}
                            </span>
                          </div>

                          {/* Image Display */}
                          <div
                            style={{
                              height: 175,
                              background: '#141a15',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              position: 'relative',
                              overflow: 'hidden',
                              cursor: doc.url ? 'pointer' : 'default',
                            }}
                            onClick={() => doc.url && setZoomImage(doc)}
                            title={doc.url ? 'Bấm để phóng to xem ảnh' : ''}
                          >
                            {doc.url ? (
                              <>
                                <img
                                  src={doc.url}
                                  alt={doc.title}
                                  loading="lazy"
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'contain',
                                  }}
                                />
                                <div
                                  style={{
                                    position: 'absolute',
                                    inset: 0,
                                    background: 'rgba(0,0,0,0.3)',
                                    opacity: 0,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                    color: '#fff',
                                    fontSize: 12,
                                    transition: 'opacity 0.15s ease',
                                  }}
                                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
                                >
                                  <Maximize2 style={{ width: 16, height: 16 }} />
                                  <span>Phóng to</span>
                                </div>
                              </>
                            ) : (
                              <div style={{ padding: 16, textAlign: 'center', color: '#94a3b8', fontSize: 11.5 }}>
                                <FileText style={{ width: 28, height: 28, margin: '0 auto 6px', opacity: 0.6 }} />
                                <span>{doc.error || 'Đang tải tệp...'}</span>
                              </div>
                            )}
                          </div>

                          {/* Card Footer */}
                          <div
                            style={{
                              padding: '8px 12px',
                              background: '#fff',
                              borderTop: '1px solid var(--line)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: 11.5,
                            }}
                          >
                            {doc.url ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setZoomImage(doc)}
                                  style={{
                                    border: 0,
                                    background: 'transparent',
                                    color: 'var(--forest)',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: 0,
                                    fontWeight: 500,
                                  }}
                                >
                                  <Eye style={{ width: 13, height: 13 }} /> Xem ảnh
                                </button>
                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    color: 'var(--muted)',
                                    textDecoration: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                  }}
                                >
                                  <ExternalLink style={{ width: 12, height: 12 }} /> Mở tab mới
                                </a>
                              </>
                            ) : (
                              <span style={{ color: 'var(--muted)' }}>Không khả dụng</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ════════ TAB 3: HÀNH NGHỀ & CHUYÊN MÔN ════════ */}
            {activeTab === 'profile' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
                {/* CCHN Highlight */}
                <div
                  style={{
                    background: isLicenceExpired ? '#fff1f2' : '#f8faf8',
                    border: `1px solid ${isLicenceExpired ? '#fca5a5' : '#c9dec8'}`,
                    padding: '14px 18px',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase' }}>
                        Số Chứng chỉ hành nghề (CCHN)
                      </span>
                      {isLicenceExpired ? (
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            color: '#991b1b',
                            background: '#fee2e2',
                            padding: '2px 7px',
                            borderRadius: 4,
                            border: '1px solid #fecaca',
                          }}
                        >
                          ĐÃ HẾT HẠN
                        </span>
                      ) : licenceExpiresOn ? (
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            color: '#15803d',
                            background: '#dcfce7',
                            padding: '2px 7px',
                            borderRadius: 4,
                          }}
                        >
                          CÒN HIỆU LỰC
                        </span>
                      ) : null}
                    </div>
                    <strong style={{ fontSize: 16, color: isLicenceExpired ? 'var(--red)' : 'var(--forest)', fontFamily: 'monospace', marginTop: 2, display: 'block' }}>
                      {licenceNumber}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyLicence}
                    style={{
                      border: '1px solid #c9dec8',
                      background: '#fff',
                      color: 'var(--forest)',
                      cursor: 'pointer',
                      fontSize: 12,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 12px',
                      borderRadius: 6,
                    }}
                    title="Sao chép số CCHN"
                  >
                    <Copy style={{ width: 13, height: 13 }} />
                    {copied ? 'Đã sao chép' : 'Sao chép'}
                  </button>
                </div>

                {/* Profile Details List */}
                <div
                  style={{
                    background: '#fff',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: '16px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    fontSize: 13,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Cơ quan cấp CCHN:</span>
                    <strong style={{ color: 'var(--ink)', fontWeight: 500 }}>{licenceIssuer}</strong>
                  </div>
                  {licenceYear !== '—' && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                      <span style={{ color: 'var(--muted)' }}>Năm cấp:</span>
                      <strong style={{ color: 'var(--ink)', fontWeight: 500 }}>{licenceYear}</strong>
                    </div>
                  )}
                  {licenceExpiresOn && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                      <span style={{ color: 'var(--muted)' }}>Ngày hết hạn CCHN:</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ color: isLicenceExpired ? 'var(--red)' : 'var(--ink)', fontWeight: 500 }}>
                          {formatDateOnly(licenceExpiresOn)}
                        </strong>
                        {isLicenceExpired ? (
                          <span className="status danger" style={{ fontSize: 11 }}>
                            <i aria-hidden="true" /> Đã hết hạn
                          </span>
                        ) : (
                          <span className="status positive" style={{ fontSize: 11 }}>
                            <i aria-hidden="true" /> Còn hiệu lực
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  {expiresOn && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                      <span style={{ color: 'var(--muted)' }}>Ngày hết hiệu lực:</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ color: isExpiresOnExpired ? 'var(--red)' : 'var(--ink)', fontWeight: 500 }}>
                          {formatDateOnly(expiresOn)}
                        </strong>
                        {isExpiresOnExpired ? (
                          <span className="status danger" style={{ fontSize: 11 }}>
                            <i aria-hidden="true" /> Đã hết hạn
                          </span>
                        ) : (
                          <span className="status positive" style={{ fontSize: 11 }}>
                            <i aria-hidden="true" /> Còn hiệu lực
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Nơi công tác / Đơn vị:</span>
                    <strong style={{ color: 'var(--ink)', fontWeight: 500, textAlign: 'right', maxWidth: '65%' }}>
                      {workplace}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid #f0f2ef' }}>
                    <span style={{ color: 'var(--muted)' }}>Kinh nghiệm hành nghề:</span>
                    <strong style={{ color: 'var(--ink)', fontWeight: 500 }}>
                      {expYears > 0 ? `${expYears} năm kinh nghiệm` : 'Dược sĩ mới tốt nghiệp'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                    <span style={{ color: 'var(--muted)', flexShrink: 0 }}>Danh mục chuyên môn:</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end', maxWidth: '68%' }}>
                      {specialties.length > 0 ? (
                        specialties.map((s, i) => (
                          <span
                            key={i}
                            style={{
                              fontSize: 12,
                              padding: '3px 9px',
                              background: '#f2f6f2',
                              border: '1px solid #d4e2d3',
                              color: 'var(--forest)',
                              borderRadius: 6,
                              fontWeight: 500,
                            }}
                          >
                            {s}
                          </span>
                        ))
                      ) : (
                        <strong style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 13 }}>Chưa cập nhật chuyên môn</strong>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ════════ TAB 4: TÀI KHOẢN THỤ HƯỞNG ════════ */}
            {activeTab === 'bank' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
                {/* Bank Account Card */}
                <div
                  style={{
                    background: '#fff',
                    border: '1px solid #d9e3d8',
                    borderRadius: 10,
                    padding: '20px',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CreditCard style={{ width: 18, height: 18, color: 'var(--forest)' }} />
                      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--forest)' }}>
                        {bankName}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 10.5,
                        textTransform: 'uppercase',
                        padding: '2px 8px',
                        background: '#eef7ee',
                        color: '#2e5b30',
                        borderRadius: 4,
                        fontWeight: 600,
                      }}
                    >
                      Tài khoản chính
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 600,
                      fontFamily: 'monospace',
                      letterSpacing: '0.05em',
                      color: 'var(--forest)',
                      padding: '12px 0',
                    }}
                  >
                    {accountNumber}
                  </div>

                  <div style={{ fontSize: 13, color: 'var(--muted)', borderTop: '1px solid #f0f2ef', paddingTop: 10 }}>
                    Chủ tài khoản: <strong style={{ color: 'var(--ink)' }}>{accountHolder}</strong>
                  </div>
                </div>

                <div
                  style={{
                    background: '#f9faf9',
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: '14px 16px',
                    fontSize: 12.5,
                    color: 'var(--muted)',
                    lineHeight: 1.6,
                  }}
                >
                  <p style={{ margin: 0 }}>
                    Thù lao từ các ca tư vấn dược lâm sàng sẽ được hệ thống DrFamilyOi đối soát định kỳ và tự động chuyển về tài khoản này.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ── 4. MODAL FOOTER ── */}
          <div
            style={{
              padding: '14px 24px',
              borderTop: '1px solid var(--line)',
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 8 }}>
              {hasExpiredField && !isSuspended ? (
                <span style={{ color: 'var(--red)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle style={{ width: 14, height: 14 }} /> Cần tạm ngưng (Phát hiện mục hết hạn)
                </span>
              ) : (
                <span style={{ color: 'var(--muted)' }}>
                  Trạng thái: <strong style={{ color: isSuspended ? 'var(--red)' : '#15803d' }}>{isSuspended ? 'Tạm ngưng' : 'Đang hoạt động'}</strong>
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {!isSuspended ? (
                <button
                  type="button"
                  className={hasExpiredField ? 'btn red-btn' : 'btn secondary'}
                  style={{
                    height: 35,
                    fontSize: 12.5,
                    ...(hasExpiredField
                      ? { background: 'var(--red)', borderColor: 'var(--red)', color: '#fff' }
                      : { color: 'var(--red)', borderColor: '#fca5a5' }),
                  }}
                  onClick={() => {
                    onClose()
                    onAction(p, 'suspend', expiredReason)
                  }}
                >
                  <UserX className="icon-sm" /> {hasExpiredField ? 'Tạm ngưng ngay (Hết hạn)' : 'Tạm ngưng tài khoản'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn"
                  style={{
                    height: 35,
                    fontSize: 12.5,
                    background: '#15803d',
                    borderColor: '#15803d',
                    color: '#fff',
                  }}
                  onClick={() => {
                    onClose()
                    onAction(p, 'activate')
                  }}
                >
                  <UserCheck className="icon-sm" /> Kích hoạt lại
                </button>
              )}

              <button
                type="button"
                className="btn secondary"
                style={{ height: 35, fontSize: 12.5, minWidth: 70 }}
                onClick={onClose}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Lightbox phóng to ảnh toàn màn hình ── */}
      {zoomImage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5, 10, 6, 0.9)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            zIndex: 1100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          onClick={() => setZoomImage(null)}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: '92vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: '#fff',
                marginBottom: 10,
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 500 }}>{zoomImage.title}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <a
                  href={zoomImage.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: '#cadac8',
                    textDecoration: 'none',
                    fontSize: 12,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <ExternalLink style={{ width: 14, height: 14 }} /> Xem kích thước gốc
                </a>
                <button
                  type="button"
                  onClick={() => setZoomImage(null)}
                  style={{
                    background: 'rgba(255,255,255,0.15)',
                    border: 0,
                    borderRadius: '50%',
                    color: '#fff',
                    width: 32,
                    height: 32,
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <X style={{ width: 18, height: 18 }} />
                </button>
              </div>
            </div>

            <img
              src={zoomImage.url}
              alt={zoomImage.title}
              style={{
                maxWidth: '100%',
                maxHeight: '82vh',
                objectFit: 'contain',
                borderRadius: 6,
                boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              }}
            />
          </div>
        </div>
      )}
    </>
  )
}
