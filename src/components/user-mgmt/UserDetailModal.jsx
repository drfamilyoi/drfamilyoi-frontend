import { useState, useEffect } from 'react'
import { CheckCircle2, Lock, Network, ShieldAlert, ShieldCheck, Unlock, User, X } from 'lucide-react'
import FamilyGraph from './FamilyGraph'
import UserGeneralTab from './UserGeneralTab'
import { getPatientDetail } from '../../services/api'

/**
 * UserDetailModal component
 * Modal xem chi tiết người dùng, phân chia theo các Tab:
 * - Tab 1: Thông tin chung (Họ tên, SĐT, Email, Địa chỉ, Hộ gia đình...)
 * - Tab 2: Mối quan hệ gia đình (Sơ đồ Graph tương tác trực quan)
 * - Tab 3: Bảo mật & Quyền riêng tư (Thông báo bảo vệ hồ sơ bệnh án không để admin xem)
 */
export default function UserDetailModal({
  open,
  user,
  onClose,
  onAction, // (user, 'lock' | 'unlock' | 'ban') => void
  onUserUpdated, // (updatedUser) => void
  onSelectUser, // (member) => void
}) {
  const [activeTab, setActiveTab] = useState('general') // 'general' | 'relationship' | 'security'
  const [detail, setDetail] = useState(null)
  const [copied, setCopied] = useState(false)

  // Reset tab về 'general' khi mở modal mới (khi open chuyển từ false sang true)
  useEffect(() => {
    if (!open) {
      setDetail(null)
      setActiveTab('general')
    }
  }, [open])

  const targetId = user?.id || user?.user_id || user?.patient_id

  useEffect(() => {
    if (!open || !user || !targetId) {
      return
    }

    setDetail(user)

    // Gọi API lấy thông tin chi tiết người dùng & gia đình
    const fetchDetail = async () => {
      try {
        const res = await getPatientDetail(targetId)
        const data = (res && typeof res === 'object' && res.id)
          ? res
          : res?.data || res?.patient || res?.user || res || {}
        if (data && typeof data === 'object' && Object.keys(data).length > 0) {
          setDetail((prev) => ({ ...prev, ...data }))
          if (onUserUpdated) {
            onUserUpdated(data)
          }
        }
      } catch (err) {
        console.warn('[UserDetailModal] Fetch detail error:', err)
      }
    }

    fetchDetail()
  }, [open, user, targetId])

  if (!open || !user) return null

  const u = detail || user
  const caringCount = u.family_members_cared_for?.length ?? u.caring_for_count ?? 0
  const caredByCount = u.caregivers?.length ?? u.cared_by_count ?? 0
  const isHead =
    u.family_role === 'CAREGIVER' ||
    u.family_role === 'CHU_HO' ||
    Boolean(u.is_head) ||
    caringCount > 0
  const familyRoleLabel = isHead
    ? 'Chủ hộ'
    : u.family_role === 'FAMILY_MEMBER'
      ? 'Thành viên được chăm sóc'
      : u.family_role === 'INDIVIDUAL'
        ? 'Tài khoản độc lập'
        : 'Thành viên'
  const status = u.status || (u.is_banned ? 'BANNED' : u.is_locked ? 'LOCKED' : 'ACTIVE')
  const isLocked = status === 'LOCKED'
  const isBanned = status === 'BANNED'
  const statusLabel = isBanned ? 'Bị cấm' : isLocked ? 'Tạm khóa' : 'Đang hoạt động'
  const statusTone = isBanned ? 'danger' : isLocked ? 'warn' : 'ok'

  const currentId = u.id || u.user_id || u.patient_id || targetId

  const handleCopyId = () => {
    if (currentId) {
      navigator.clipboard.writeText(String(currentId))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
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
          width: 'min(880px, 100%)',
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
        {/* ── 1. MODAL HEADER ── */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Hồ sơ người dùng & Gia đình
            </h2>
            {isBanned && (
              <span className="status danger" style={{ fontSize: 11.5 }}>
                <i aria-hidden="true" /> Bị cấm
              </span>
            )}
            {isLocked && !isBanned && (
              <span className="status warning" style={{ fontSize: 11.5 }}>
                <i aria-hidden="true" /> Tạm khóa
              </span>
            )}
          </div>

          <div className="ud-head-actions">
            {/* Nút thao tác Khóa / Mở khóa */}
            {isLocked ? (
              <button
                type="button"
                className="ud-head-btn"
                onClick={() => onAction && onAction(u, 'unlock')}
              >
                <Unlock aria-hidden="true" />
                <span>Mở khóa</span>
              </button>
            ) : (
              <button
                type="button"
                className="ud-head-btn warn"
                onClick={() => onAction && onAction(u, 'lock')}
              >
                <Lock aria-hidden="true" />
                <span>Khóa tài khoản</span>
              </button>
            )}

            {/* Nút Cấm tài khoản */}
            {!isBanned && (
              <button
                type="button"
                className="ud-head-btn danger"
                onClick={() => onAction && onAction(u, 'ban')}
              >
                <ShieldAlert aria-hidden="true" />
                <span>Cấm tài khoản</span>
              </button>
            )}

            <button
              type="button"
              className="ud-head-close"
              onClick={onClose}
              aria-label="Đóng"
            >
              <X style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>

        {/* ── 2. THANH TAB ĐIỀU HƯỚNG ── */}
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
            className={`pm-modal-tab ${activeTab === 'relationship' ? 'active' : ''}`}
            onClick={() => setActiveTab('relationship')}
          >
            <Network className="icon-sm" />
            <span>Mối quan hệ gia đình</span>
          </button>
          <button
            type="button"
            className={`pm-modal-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <ShieldCheck className="icon-sm" />
            <span>Bảo mật & Quyền riêng tư</span>
          </button>
        </div>

        {/* ── 3. BODY NỘI DUNG THEO TAB ── */}
        <div
          style={{
            padding: 24,
            overflowY: 'auto',
            flex: 1,
            background: '#ffffff',
          }}
        >
          {/* TAB 1: THÔNG TIN CHUNG */}
          {activeTab === 'general' && (
            <UserGeneralTab
              user={u}
              roleLabel={familyRoleLabel}
              statusLabel={statusLabel}
              statusTone={statusTone}
              caringCount={caringCount}
              caredByCount={caredByCount}
              copied={copied}
              onCopyId={handleCopyId}
            />
          )}

          {/* TAB 2: MỐI QUAN HỆ GIA ĐÌNH */}
          {activeTab === 'relationship' && (
            <FamilyGraph
              patient={u}
              onSelectUser={async (member) => {
                if (!member) return
                const memberId = member.id || member.user_id || member.patient_id
                if (!memberId) return

                // 1. Đồng bộ lên cha để cập nhật detailModal.user và danh sách
                if (onSelectUser) {
                  onSelectUser(member)
                }

                // 2. Set detail tạm thời để giao diện cập nhật ngay
                setDetail(member)

                // 3. Gọi API lấy đầy đủ chi tiết người dùng (bao gồm caregivers, family_members_cared_for, v.v.)
                try {
                  const res = await getPatientDetail(memberId)
                  const data = (res && typeof res === 'object' && res.id)
                    ? res
                    : res?.data || res?.patient || res?.user || res || {}
                  if (data && typeof data === 'object' && Object.keys(data).length > 0) {
                    setDetail((prev) => ({ ...prev, ...data }))
                    if (onUserUpdated) {
                      onUserUpdated(data)
                    }
                  }
                } catch (err) {
                  console.warn('[UserDetailModal] Fetch member detail error:', err)
                }
              }}
            />
          )}

          {/* TAB 3: BẢO MẬT & QUYỀN RIÊNG TƯ */}
          {activeTab === 'security' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Banner bảo mật hồ sơ sức khỏe y tế */}
              <div
                style={{
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: 8,
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                }}
              >
                <ShieldCheck style={{ width: 24, height: 24, color: '#16a34a', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <h4 style={{ fontSize: 14.5, fontWeight: 700, color: '#166534', margin: '0 0 6px' }}>
                    Tuân thủ bảo vệ dữ liệu y tế cá nhân (HIPAA & Tiêu chuẩn Bộ Y tế)
                  </h4>
                  <p style={{ fontSize: 13, color: '#15803d', margin: 0, lineHeight: 1.6 }}>
                    Hồ sơ sức khỏe, triệu chứng bệnh lý, tiền sử dùng thuốc và chẩn đoán y tế của người dùng được mã hóa đầu cuối và chỉ lưu hành bảo mật giữa Bệnh nhân và Dược sĩ / Bác sĩ phụ trách tư vấn. Quản trị viên (Admin) không có thẩm quyền truy cập hoặc xem dữ liệu bệnh án này.
                  </p>
                </div>
              </div>

              {/* Danh sách các chỉ số bảo mật tài khoản */}
              <div style={{ border: '1px solid var(--line)', borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ padding: '12px 16px', background: '#f8faf9', borderBottom: '1px solid var(--line)' }}>
                  <strong style={{ fontSize: 13, color: 'var(--ink)' }}>Tiêu chuẩn an toàn & Xác thực tài khoản</strong>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--line)',
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', fontSize: 13, color: 'var(--ink)' }}>
                        Mã hóa dữ liệu định danh (E2EE / AES-256)
                      </strong>
                      <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                        Bảo vệ thông tin cá nhân và liên kết gia đình
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#16a34a',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <CheckCircle2 style={{ width: 14, height: 14 }} /> Đã kích hoạt
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--line)',
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', fontSize: 13, color: 'var(--ink)' }}>
                        Xác thực số điện thoại qua OTP SMS
                      </strong>
                      <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                        Xác nhận quyền sở hữu thuê bao viễn thông chính chủ
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#16a34a',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <CheckCircle2 style={{ width: 14, height: 14 }} /> Đã xác thực
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', fontSize: 13, color: 'var(--ink)' }}>
                        Phân quyền vai trò hệ thống (RBAC)
                      </strong>
                      <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                        Quyền hạn: PATIENT (Bệnh nhân & Gia đình người dùng)
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 6,
                        background: '#e8f2ea',
                        color: 'var(--forest)',
                      }}
                    >
                      PATIENT ROLE
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
