import { useState, useEffect } from 'react'
import { Lock, Unlock, ShieldAlert, X } from 'lucide-react'

/**
 * UserActionModal Component
 * Modal xác nhận hành động Khóa (Lock), Mở khóa (Unlock) hoặc Cấm (Ban) tài khoản người dùng
 * Tuân thủ UI/UX như bên phía Quản lý Dược sĩ (PharmacistActionModal)
 */
export default function UserActionModal({
  open,
  type = 'lock', // 'lock' | 'unlock' | 'ban'
  user,
  onConfirm,
  onClose,
  submitting = false,
}) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (open) {
      setReason('')
    }
  }, [open, type])

  if (!open || !user) return null

  const isLock = type === 'lock'
  const isBan = type === 'ban'

  const fullName = user.full_name || user.fullName || user.name || 'Người dùng'

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm(reason)
  }

  const presets = isLock
    ? ['Yêu cầu tạm khóa từ người dùng', 'Nghi vấn bảo mật tài khoản', 'Chưa hoàn tất xác thực thông tin']
    : isBan
    ? ['Vi phạm nghiêm trọng điều khoản sử dụng', 'Lạm dụng hệ thống / Spam đơn tư vấn', 'Gian lận thông tin định danh']
    : ['Đã xác thực và giải quyết yêu cầu', 'Mở khóa theo yêu cầu hỗ trợ']

  return (
    <div
      className="backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(12, 24, 14, 0.65)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        zIndex: 1000,
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
      onClick={() => !submitting && onClose()}
    >
      <div
        className="modal"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 12,
          padding: '32px 34px',
          width: 'min(480px, 100%)',
          textAlign: 'center',
          boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
          borderTop: 0,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Nút đóng góc phải */}
        <button
          type="button"
          className="icon-btn close"
          style={{
            position: 'absolute',
            right: 14,
            top: 14,
            width: 30,
            height: 30,
            border: 0,
            borderRadius: '50%',
            background: 'var(--paper)',
            color: 'var(--muted)',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
          }}
          disabled={submitting}
          onClick={onClose}
          aria-label="Đóng"
        >
          <X style={{ width: 16, height: 16 }} />
        </button>

        {/* Icon vòng tròn nổi bật */}
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: isBan ? '#fee2e2' : isLock ? '#fef3c7' : '#dcfce7',
            color: isBan ? '#dc2626' : isLock ? '#d97706' : '#16a34a',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 16px',
          }}
        >
          {isBan ? (
            <ShieldAlert style={{ width: 28, height: 28 }} />
          ) : isLock ? (
            <Lock style={{ width: 26, height: 26 }} />
          ) : (
            <Unlock style={{ width: 26, height: 26 }} />
          )}
        </div>

        {/* Kicker & Title */}
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: isBan ? '#b91c1c' : isLock ? '#b45309' : '#15803d',
            textTransform: 'uppercase',
            marginBottom: 6,
          }}
        >
          {isBan ? 'CẤM TÀI KHOẢN (BAN)' : isLock ? 'KHÓA TÀI KHOẢN (LOCK)' : 'MỞ KHÓA TÀI KHOẢN'}
        </div>

        <h2
          style={{
            font: '600 21px/1.3 var(--serif)',
            color: 'var(--forest)',
            margin: '0 0 10px',
          }}
        >
          {isBan
            ? `Cấm tài khoản ${fullName}?`
            : isLock
            ? `Tạm khóa tài khoản ${fullName}?`
            : `Mở khóa tài khoản ${fullName}?`}
        </h2>

        <p
          style={{
            fontSize: 13,
            lineHeight: 1.55,
            color: 'var(--muted)',
            margin: '0 0 16px',
          }}
        >
          {isBan
            ? 'Người dùng sẽ bị cấm vĩnh viễn khỏi toàn bộ dịch vụ của hệ thống. Thao tác này cần cân nhắc kỹ.'
            : isLock
            ? 'Người dùng sẽ tạm thời không thể đăng nhập. Thông tin tài khoản và nhóm gia đình vẫn được lưu giữ.'
            : 'Tài khoản người dùng sẽ được kích hoạt lại để đăng nhập và sử dụng dịch vụ bình thường.'}
        </p>

        {/* Form nhập lý do */}
        <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
          <label
            htmlFor="user-action-reason"
            style={{
              display: 'block',
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--ink)',
              marginBottom: 6,
            }}
          >
            Lý do thực hiện {isBan || isLock ? '(khuyến nghị)' : ''}:
          </label>

          <textarea
            id="user-action-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isBan
                ? 'Nhập lý do cấm tài khoản (ví dụ: vi phạm điều khoản nghiêm trọng)...'
                : isLock
                ? 'Nhập lý do tạm khóa tài khoản...'
                : 'Nhập ghi chú khi mở khóa (tùy chọn)...'
            }
            style={{
              width: '100%',
              borderRadius: 6,
              border: '1px solid var(--line)',
              padding: '8px 12px',
              fontSize: 13,
              fontFamily: 'inherit',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />

          {/* Gợi ý lý do nhanh */}
          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setReason(p)}
                style={{
                  fontSize: 11.5,
                  padding: '3px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--line)',
                  background: '#f9fafb',
                  color: 'var(--muted)',
                  cursor: 'pointer',
                }}
              >
                + {p}
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              gap: 10,
              marginTop: 22,
              justifyContent: 'flex-end',
            }}
          >
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              disabled={submitting}
              style={{ fontSize: 13, padding: '8px 16px' }}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`btn ${isBan ? 'danger' : isLock ? 'danger' : 'primary'}`}
              style={{
                fontSize: 13,
                padding: '8px 18px',
                background: isBan
                  ? '#dc2626'
                  : isLock
                  ? '#d97706'
                  : 'var(--forest)',
                borderColor: isBan
                  ? '#b91c1c'
                  : isLock
                  ? '#b45309'
                  : 'var(--forest)',
                color: '#fff',
              }}
            >
              {submitting
                ? 'Đang xử lý…'
                : isBan
                ? 'Xác nhận Cấm'
                : isLock
                ? 'Xác nhận Khóa'
                : 'Xác nhận Mở khóa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
