import { useState } from 'react'
import { vndText } from '../../services/api'

export default function FeeChangeModal({ request, mode, busy, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  if (!request) return null
  const reject = mode === 'reject'
  const ok = !reject || (reason.trim().length >= 10 && reason.trim().length <= 500)
  return (
    <div className="backdrop" onClick={() => !busy && onClose()}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{reject ? 'Từ chối đề nghị đổi giá' : 'Duyệt đề nghị đổi giá'}</h3>
        <p>{request.pharmacist?.fullName}: {vndText(request.currentFeeVnd)} → {vndText(request.requestedFeeVnd)}</p>
        {reject ? (
          <textarea
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Lý do (10–500 ký tự), dược sĩ sẽ thấy lý do này"
            style={{
              width: '100%',
              padding: 10,
              fontSize: 13,
              border: '1px solid var(--line)',
              borderRadius: 6,
              resize: 'vertical',
            }}
          />
        ) : (
          <p>Giá mới chỉ áp dụng cho lượt thanh toán sau khi duyệt.</p>
        )}
        <div>
          <button type="button" className="btn secondary" onClick={onClose} disabled={busy}>Huỷ</button>
          <button
            type="button"
            className={`btn${reject ? ' red-btn' : ''}`}
            disabled={!ok || busy}
            onClick={() => onConfirm(reason.trim())}
          >
            {reject ? 'Từ chối' : 'Duyệt'}
          </button>
        </div>
      </div>
    </div>
  )
}
