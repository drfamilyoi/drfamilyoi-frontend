import { useEffect, useState } from 'react'
import { AlertTriangle, Check, X } from 'lucide-react'

/**
 * PharmacistActionModal component
 * Hộp thoại xác nhận Tạm ngưng hoặc Kích hoạt tài khoản Dược sĩ
 * Chuẩn thiết kế theo Screen 21.1 & 21.2
 */
export default function PharmacistActionModal({
  open,
  type, // 'suspend' | 'activate'
  pharmacist,
  defaultReason = '',
  onConfirm,
  onClose,
  submitting = false,
}) {
  const [reason, setReason] = useState(defaultReason || '')

  useEffect(() => {
    if (open) {
      setReason(defaultReason || '')
    }
  }, [open, defaultReason])

  if (!open || !pharmacist) return null

  const isSuspend = type === 'suspend'
  const fullName = pharmacist?.users?.full_name || pharmacist?.fullName || 'Dược sĩ'
  const licenceNumber = pharmacist?.licence_number || pharmacist?.license || '—'

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm(reason)
  }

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
          padding: '32px 36px',
          width: 'min(460px, 100%)',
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
            width: 54,
            height: 54,
            borderRadius: '50%',
            background: isSuspend ? '#fee2e2' : '#dcfce7',
            color: isSuspend ? '#dc2626' : '#16a34a',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 16px',
          }}
        >
          {isSuspend ? (
            <AlertTriangle style={{ width: 26, height: 26 }} />
          ) : (
            <Check style={{ width: 26, height: 26 }} />
          )}
        </div>

        {/* Kicker & Title */}
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: isSuspend ? '#b91c1c' : '#15803d',
            textTransform: 'uppercase',
            marginBottom: 6,
          }}
        >
          XÁC NHẬN THAO TÁC
        </div>

        <h2
          style={{
            font: '600 22px/1.3 var(--serif)',
            color: 'var(--forest)',
            margin: '0 0 10px',
          }}
        >
          {isSuspend ? `Tạm ngưng DS. ${fullName}?` : `Kích hoạt lại DS. ${fullName}?`}
        </h2>

        <p
          style={{
            fontSize: 13.5,
            lineHeight: 1.55,
            color: 'var(--muted)',
            margin: '0 0 18px',
          }}
        >
          {isSuspend
            ? 'Dược sĩ sẽ không thể nhận ca mới. Các ca đang diễn ra không bị gián đoạn.'
            : 'Dược sĩ có thể trực tuyến và nhận ca tư vấn trở lại. Toàn bộ tài liệu cập nhật mới (nếu có) sẽ được chính thức phê duyệt và đồng bộ ngày hết hạn giấy phép.'}
        </p>

        {/* Ô nhập lý do nếu tạm ngưng */}
        {isSuspend && (
          <div style={{ textAlign: 'left', marginBottom: 20 }}>
            <label
              style={{
                display: 'block',
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--ink)',
                marginBottom: 6,
              }}
            >
              Lý do tạm ngưng (tùy chọn):
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Gián đoạn CCHN, khiếu nại chất lượng tư vấn…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{
                width: '100%',
                height: 40,
                padding: '0 12px',
                fontSize: 13,
                border: '1px solid var(--line)',
                borderRadius: 6,
                background: 'var(--paper)',
                outline: 'none',
              }}
            />
          </div>
        )}

        {/* Hai nút hành động */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button
            type="button"
            className="btn secondary"
            style={{
              flex: 1,
              height: 42,
              borderRadius: 6,
              fontSize: 13.5,
              fontWeight: 600,
            }}
            disabled={submitting}
            onClick={onClose}
          >
            Quay lại
          </button>

          <button
            type="button"
            className="btn"
            style={{
              flex: 1,
              height: 42,
              borderRadius: 6,
              fontSize: 13.5,
              fontWeight: 600,
              background: isSuspend ? '#dc2626' : '#1a391a',
              borderColor: isSuspend ? '#dc2626' : '#1a391a',
              color: '#fff',
            }}
            disabled={submitting}
            onClick={handleSubmit}
          >
            {submitting
              ? 'Đang xử lý…'
              : isSuspend
              ? 'Tạm ngưng tài khoản'
              : 'Kích hoạt lại'}
          </button>
        </div>
      </div>
    </div>
  )
}
