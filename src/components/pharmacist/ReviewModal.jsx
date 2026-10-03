import { X } from 'lucide-react'

export default function ReviewModal({
  modalState,
  applicantName,
  onChangeNotes,
  onSubmit,
  onClose,
}) {
  if (!modalState.open) return null

  const isChangesRequested = modalState.action === 'changes_requested'
  const isApprove = modalState.action === 'approve' || (!isChangesRequested && modalState.approve)
  const isReject = modalState.action === 'reject' || (!isChangesRequested && !modalState.approve)

  let kickerText = 'XÁC NHẬN PHÊ DUYỆT'
  let kickerColor = '#39713b'
  let titleText = 'Phê duyệt hồ sơ Dược sĩ?'
  let buttonText = 'Xác nhận duyệt'
  let buttonBg = '#39713b'
  let placeholderText = 'Ví dụ: Đã đối chiếu CCHN hợp lệ trên hệ thống Sở Y tế.'
  let isRequired = false

  if (isChangesRequested) {
    kickerText = 'YÊU CẦU BỔ SUNG HỒ SƠ'
    kickerColor = '#b45309'
    titleText = 'Yêu cầu Dược sĩ bổ sung hồ sơ?'
    buttonText = 'Gửi yêu cầu bổ sung'
    buttonBg = '#b45309'
    placeholderText = 'Ví dụ: Ảnh chụp mặt sau CCCD bị mờ không rõ số, vui lòng chụp lại rõ nét hơn.'
    isRequired = true
  } else if (isReject) {
    kickerText = 'XÁC NHẬN TỪ CHỐI'
    kickerColor = 'var(--red)'
    titleText = 'Từ chối hồ sơ Dược sĩ?'
    buttonText = 'Xác nhận từ chối'
    buttonBg = 'var(--red)'
    placeholderText = 'Ví dụ: CCHN không hợp lệ hoặc thông tin không trùng khớp.'
    isRequired = true
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(10, 20, 12, 0.7)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 20,
      }}
      onClick={() => !modalState.submitting && onClose()}
    >
      <form
        onSubmit={onSubmit}
        className="panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 490,
          width: '100%',
          background: '#fff',
          borderRadius: 10,
          padding: 24,
          boxShadow: '0 24px 48px rgba(0,0,0,0.25)',
          position: 'relative',
        }}
      >
        <button
          type="button"
          className="icon-btn close"
          style={{
            position: 'absolute',
            right: 14,
            top: 14,
            width: 28,
            height: 28,
            border: 0,
            borderRadius: '50%',
            background: 'var(--paper)',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--muted)',
          }}
          disabled={modalState.submitting}
          onClick={onClose}
          aria-label="Đóng"
        >
          <X style={{ width: 15, height: 15 }} />
        </button>

        <div className="kicker" style={{ color: kickerColor }}>
          {kickerText}
        </div>
        <h2 style={{ fontSize: 18, margin: '6px 0 8px', color: 'var(--forest)' }}>
          {titleText}
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 16px' }}>
          Dược sĩ: <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{applicantName}</span>
        </p>

        <label style={{ display: 'block', marginBottom: 16 }}>
          <span style={{ display: 'block', fontSize: 12.5, fontWeight: 500, marginBottom: 6 }}>
            {isChangesRequested
              ? 'Nội dung yêu cầu bổ sung (bắt buộc):'
              : isReject
              ? 'Lý do từ chối hồ sơ (bắt buộc):'
              : 'Ghi chú thẩm định (tùy chọn):'}
          </span>
          <textarea
            rows={3}
            style={{
              width: '100%',
              padding: 10,
              fontSize: 13,
              border: '1px solid var(--line)',
              borderRadius: 6,
              resize: 'vertical',
            }}
            placeholder={placeholderText}
            value={modalState.notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            required={isRequired}
          />
        </label>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn secondary"
            disabled={modalState.submitting}
            onClick={onClose}
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            className="btn"
            disabled={modalState.submitting}
            style={{
              background: buttonBg,
              borderColor: buttonBg,
              color: '#fff',
            }}
          >
            {modalState.submitting ? 'Đang xử lý...' : buttonText}
          </button>
        </div>
      </form>
    </div>
  )
}
