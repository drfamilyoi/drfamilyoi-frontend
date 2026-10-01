export default function ReviewModal({
  modalState,
  applicantName,
  onChangeNotes,
  onSubmit,
  onClose,
}) {
  if (!modalState.open) return null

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
          maxWidth: 480,
          width: '100%',
          background: '#fff',
          borderRadius: 10,
          padding: 24,
          boxShadow: '0 24px 48px rgba(0,0,0,0.25)',
        }}
      >
        <div className="kicker" style={{ color: modalState.approve ? '#39713b' : 'var(--red)' }}>
          {modalState.approve ? 'XÁC NHẬN PHÊ DUYỆT' : 'XÁC NHẬN TỪ CHỐI'}
        </div>
        <h2 style={{ fontSize: 18, margin: '6px 0 10px', color: 'var(--forest)' }}>
          {modalState.approve ? 'Phê duyệt hồ sơ Dược sĩ?' : 'Từ chối hồ sơ Dược sĩ?'}
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 16px' }}>
          Dược sĩ: <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{applicantName}</span>
        </p>

        <label style={{ display: 'block', marginBottom: 16 }}>
          <span style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>
            Ghi chú thẩm định {modalState.approve ? '(tùy chọn)' : '(bắt buộc)'}:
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
            placeholder={
              modalState.approve
                ? 'Ví dụ: Đã đối chiếu CCHN hợp lệ trên hệ thống Sở Y tế.'
                : 'Ví dụ: CCHN không hợp lệ hoặc ảnh chụp mờ không rõ số.'
            }
            value={modalState.notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            required={!modalState.approve}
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
              background: modalState.approve ? '#39713b' : 'var(--red)',
              borderColor: modalState.approve ? '#39713b' : 'var(--red)',
              color: '#fff',
            }}
          >
            {modalState.submitting
              ? 'Đang xử lý...'
              : modalState.approve
              ? 'Xác nhận duyệt'
              : 'Xác nhận từ chối'}
          </button>
        </div>
      </form>
    </div>
  )
}
