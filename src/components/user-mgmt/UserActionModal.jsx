import { useState, useEffect } from 'react'
import { ShieldAlert, ShieldCheck, X } from 'lucide-react'

/**
 * UserActionModal Component
 * Modal xác nhận hành động Cấm (Ban) hoặc Gỡ cấm (Unban) tài khoản người dùng (UC-81)
 */
export default function UserActionModal({
  open,
  type = 'ban', // 'ban' | 'unban'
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

  const isBan = type === 'ban'
  const fullName = user.full_name || user.fullName || user.name || 'Người dùng'

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm(reason)
  }

  const presets = isBan
    ? [
        'Vi phạm nghiêm trọng điều khoản sử dụng',
        'Lạm dụng hệ thống / Spam đơn tư vấn',
        'Gian lận thông tin định danh',
        'Hành vi quấy rối, thiếu chuẩn mực',
      ]
    : [
        'Đã xác minh và giải quyết vi phạm',
        'Người dùng khiếu nại thành công',
        'Khôi phục theo yêu cầu hỗ trợ',
      ]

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
            background: isBan ? '#fee2e2' : '#dcfce7',
            color: isBan ? '#dc2626' : '#16a34a',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 16px',
          }}
        >
          {isBan ? (
            <ShieldAlert style={{ width: 28, height: 28 }} />
          ) : (
            <ShieldCheck style={{ width: 28, height: 28 }} />
          )}
        </div>

        {/* Kicker & Title */}
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: isBan ? '#b91c1c' : '#15803d',
            textTransform: 'uppercase',
            marginBottom: 6,
          }}
        >
          {isBan ? 'CẤM TÀI KHOẢN (BAN)' : 'GỠ CẤM TÀI KHOẢN (UNBAN)'}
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
            : `Gỡ cấm tài khoản ${fullName}?`}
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
            ? 'Người dùng sẽ bị cấm đăng nhập và truy cập toàn bộ dịch vụ của hệ thống. Mọi phiên tư vấn đang chờ hoặc đang diễn ra sẽ tự động bị hủy.'
            : 'Tài khoản người dùng sẽ được khôi phục quyền truy cập, có thể đăng nhập và sử dụng dịch vụ bình thường.'}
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
            {isBan ? 'Lý do cấm (khuyến nghị):' : 'Ghi chú gỡ cấm (tùy chọn):'}
          </label>

          <textarea
            id="user-action-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isBan
                ? 'Nhập lý do cấm tài khoản (ví dụ: vi phạm điều khoản nghiêm trọng)...'
                : 'Nhập ghi chú khi gỡ cấm (tùy chọn)...'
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
              className={`btn ${isBan ? 'danger' : 'primary'}`}
              style={{
                fontSize: 13,
                padding: '8px 18px',
                background: isBan ? '#dc2626' : 'var(--forest)',
                borderColor: isBan ? '#b91c1c' : 'var(--forest)',
                color: '#fff',
              }}
            >
              {submitting
                ? 'Đang xử lý…'
                : isBan
                ? 'Xác nhận Cấm'
                : 'Xác nhận Gỡ cấm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
