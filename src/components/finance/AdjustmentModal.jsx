import { useEffect, useState } from 'react'
import { addEarningAdjustment, getPharmacists } from '../../services/api'
import { vnd } from './finance'

/**
 * Điều chỉnh thu nhập (DFOI-328 mục 6, 083 `admin_add_adjustment`): một dòng ADJUSTMENT có dấu trong thu nhập
 * tháng này của dược sĩ, vào bảng lương kế tiếp. Số tiền ≠ 0 (âm = trừ), lý do 1–500 ký tự.
 */
export default function AdjustmentModal({ onClose, onDone }) {
  const [pharmacists, setPharmacists] = useState(null)
  const [form, setForm] = useState({ pharmacistId: '', amount: '', reason: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let live = true
    getPharmacists()
      .then((res) => {
        const list = [res?.data, res, res?.content].find(Array.isArray) || []
        if (live)
          setPharmacists(
            list
              .map((p) => ({ id: p.user_id || p.users?.id || p.id, name: p.users?.full_name || p.fullName || p.users?.email }))
              .filter((p) => p.id)
          )
      })
      .catch((e) => live && setError(e.message || 'Không tải được danh sách dược sĩ.'))
    return () => {
      live = false
    }
  }, [])

  const amount = Number(form.amount)
  const reason = form.reason.trim()
  const ok = form.pharmacistId && Number.isInteger(amount) && amount !== 0 && reason.length >= 1 && reason.length <= 500

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      await addEarningAdjustment({ pharmacistId: form.pharmacistId, amountVnd: amount, reason })
      onDone(`Đã ghi điều chỉnh ${vnd(amount)} vào thu nhập tháng này.`)
    } catch (e) {
      setError(e.message || 'Ghi điều chỉnh không thành công.')
    } finally {
      setBusy(false)
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div className="backdrop" onClick={() => !busy && onClose()}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Điều chỉnh thu nhập</h3>
        <p>Ghi vào thu nhập tháng này, tính vào bảng lương kế tiếp. Số âm để trừ.</p>
        {error && <div className="error-strip">⚠ {error}</div>}

        <label className="field-label required" htmlFor="adj-pharmacist">
          Dược sĩ
        </label>
        <select id="adj-pharmacist" className="field-input" value={form.pharmacistId} onChange={set('pharmacistId')} disabled={!pharmacists}>
          <option value="">{pharmacists ? 'Chọn dược sĩ' : 'Đang tải…'}</option>
          {(pharmacists || []).map((p) => (
            <option key={p.id} value={p.id}>
              DS. {p.name}
            </option>
          ))}
        </select>

        <label className="field-label required" htmlFor="adj-amount" style={{ marginTop: 12 }}>
          Số tiền (₫)
        </label>
        <input
          id="adj-amount"
          className="field-input"
          type="number"
          step="1000"
          value={form.amount}
          onChange={set('amount')}
          placeholder="Ví dụ 50000 hoặc -20000"
        />

        <label className="field-label required" htmlFor="adj-reason" style={{ marginTop: 12 }}>
          Lý do
        </label>
        <textarea
          id="adj-reason"
          className="field-textarea"
          rows={3}
          maxLength={500}
          value={form.reason}
          onChange={set('reason')}
          placeholder="Dược sĩ thấy lý do này trên bảng lương"
        />

        <div>
          <button type="button" className="btn secondary" onClick={onClose} disabled={busy}>
            Huỷ
          </button>
          <button type="button" className="btn" onClick={save} disabled={!ok || busy}>
            {busy ? 'Đang ghi…' : 'Ghi điều chỉnh'}
          </button>
        </div>
      </div>
    </div>
  )
}
