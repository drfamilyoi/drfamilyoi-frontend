import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, X } from 'lucide-react'
import { addEarningAdjustment, getPharmacists } from '../../services/api'
import { vnd } from './finance'

const QUICK_AMOUNTS = [20000, 50000, 100000, 200000, 500000]

/**
 * Điều chỉnh thu nhập (DFOI-328 mục 6, 083 `admin_add_adjustment`): một dòng ADJUSTMENT có dấu trong thu nhập
 * tháng này của dược sĩ, vào bảng lương kế tiếp. Số tiền ≠ 0 (âm = trừ), lý do 1–500 ký tự.
 */
export default function AdjustmentModal({ onClose, onDone }) {
  const [pharmacists, setPharmacists] = useState(null)
  const [mode, setMode] = useState('add') // 'add' | 'deduct'
  const [form, setForm] = useState({ pharmacistId: '', amount: '', reason: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let live = true
    getPharmacists()
      .then((res) => {
        const list = [res?.data, res, res?.content].find(Array.isArray) || []
        if (live) {
          setPharmacists(
            list
              .map((p) => ({
                id: p.user_id || p.users?.id || p.id,
                name: p.users?.full_name || p.fullName || p.users?.email,
                email: p.users?.email || p.email || '',
              }))
              .filter((p) => p.id)
          )
        }
      })
      .catch((e) => live && setError(e.message || 'Không tải được danh sách dược sĩ.'))
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const rawNum = Number(form.amount)
  const absAmount = Number.isFinite(rawNum) ? Math.abs(Math.trunc(rawNum)) : 0
  const signedAmount = mode === 'deduct' ? -absAmount : absAmount
  const reason = form.reason.trim()
  const ok =
    Boolean(form.pharmacistId) &&
    Number.isInteger(absAmount) &&
    absAmount > 0 &&
    reason.length >= 1 &&
    reason.length <= 500

  const selectedPharm = (pharmacists || []).find((p) => String(p.id) === String(form.pharmacistId))

  const handleAmountChange = (e) => {
    const val = e.target.value
    if (val.startsWith('-')) {
      setMode('deduct')
      setForm((f) => ({ ...f, amount: val.slice(1) }))
    } else {
      setForm((f) => ({ ...f, amount: val }))
    }
  }

  const save = async (e) => {
    if (e) e.preventDefault()
    if (!ok || busy) return
    setBusy(true)
    setError(null)
    try {
      await addEarningAdjustment({
        pharmacistId: form.pharmacistId,
        amountVnd: signedAmount,
        reason,
      })
      onDone(`Đã ghi điều chỉnh ${signedAmount > 0 ? `+${vnd(absAmount)}` : vnd(signedAmount)} vào thu nhập tháng này.`)
    } catch (err) {
      setError(err.message || 'Ghi điều chỉnh không thành công.')
    } finally {
      setBusy(false)
    }
  }

  const isDeduct = mode === 'deduct'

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
      onClick={() => !busy && onClose()}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adj-modal-title"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 10,
          width: 'min(520px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
          borderTop: `4px solid ${isDeduct ? 'var(--red)' : 'var(--forest)'}`,
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── 1. HEADER ── */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fff',
          }}
        >
          <div>
            <h2
              id="adj-modal-title"
              style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}
            >
              Điều chỉnh thu nhập dược sĩ
            </h2>
            <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: '3px 0 0' }}>
              Khoản điều chỉnh được ghi nhận vào thu nhập tháng này và kết chuyển kỳ lương kế tiếp.
            </p>
          </div>
          <button
            type="button"
            className="ud-head-close"
            disabled={busy}
            onClick={onClose}
            aria-label="Đóng"
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        {/* ── 2. BODY FORM ── */}
        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
          <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {error && (
              <div className="error-strip" style={{ margin: 0 }}>
                <span>⚠ {error}</span>
              </div>
            )}

            {/* Chọn loại điều chỉnh: Cộng vs Khấu trừ */}
            <div>
              <span className="field-label" style={{ display: 'block', marginBottom: 6 }}>
                Loại điều chỉnh
              </span>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  background: 'var(--paper)',
                  padding: 4,
                  borderRadius: 8,
                  border: '1px solid var(--line)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setMode('add')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: 0,
                    fontSize: 13,
                    fontWeight: mode === 'add' ? 600 : 500,
                    cursor: 'pointer',
                    background: mode === 'add' ? '#fff' : 'transparent',
                    color: mode === 'add' ? 'var(--forest)' : 'var(--muted)',
                    boxShadow: mode === 'add' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <ArrowUpRight style={{ width: 15, height: 15, color: '#16a34a' }} />
                  Cộng thu nhập (+)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('deduct')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: 0,
                    fontSize: 13,
                    fontWeight: mode === 'deduct' ? 600 : 500,
                    cursor: 'pointer',
                    background: mode === 'deduct' ? '#fff' : 'transparent',
                    color: mode === 'deduct' ? 'var(--red)' : 'var(--muted)',
                    boxShadow: mode === 'deduct' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <ArrowDownRight style={{ width: 15, height: 15, color: 'var(--red)' }} />
                  Khấu trừ thu nhập (−)
                </button>
              </div>
            </div>

            {/* Chọn dược sĩ */}
            <div>
              <label className="field-label required" htmlFor="adj-pharmacist">
                Dược sĩ áp dụng
              </label>
              <select
                id="adj-pharmacist"
                className="field-input"
                value={form.pharmacistId}
                onChange={(e) => setForm((f) => ({ ...f, pharmacistId: e.target.value }))}
                disabled={!pharmacists || busy}
              >
                <option value="">{pharmacists ? '— Chọn dược sĩ —' : 'Đang tải danh sách dược sĩ…'}</option>
                {(pharmacists || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    DS. {p.name} {p.email ? `(${p.email})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Số tiền + Mức chọn nhanh */}
            <div>
              <label className="field-label required" htmlFor="adj-amount">
                Số tiền điều chỉnh (₫)
              </label>
              <input
                id="adj-amount"
                className="field-input"
                type="number"
                min="1000"
                step="1000"
                value={form.amount}
                onChange={handleAmountChange}
                disabled={busy}
                placeholder="Nhập số tiền (ví dụ: 50000)"
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {QUICK_AMOUNTS.map((amt) => {
                  const active = absAmount === amt
                  return (
                    <button
                      key={amt}
                      type="button"
                      disabled={busy}
                      onClick={() => setForm((f) => ({ ...f, amount: String(amt) }))}
                      style={{
                        padding: '3px 9px',
                        fontSize: 11.5,
                        borderRadius: 4,
                        border: `1px solid ${active ? 'var(--forest)' : 'var(--line)'}`,
                        background: active ? 'var(--pale)' : '#fff',
                        color: active ? 'var(--forest)' : 'var(--muted)',
                        fontWeight: active ? 600 : 400,
                        cursor: 'pointer',
                      }}
                    >
                      {isDeduct ? '−' : '+'}
                      {amt.toLocaleString('vi-VN')}₫
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Lý do điều chỉnh */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <label className="field-label required" htmlFor="adj-reason">
                  Lý do điều chỉnh
                </label>
                <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{reason.length}/500</span>
              </div>
              <textarea
                id="adj-reason"
                className="field-textarea"
                rows={3}
                maxLength={500}
                value={form.reason}
                disabled={busy}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="Nhập lý do cụ thể (hiển thị minh bạch trên bảng lương của dược sĩ)…"
              />
            </div>

            {/* Khung tóm tắt trước khi lưu */}
            {absAmount > 0 && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 6,
                  background: isDeduct ? '#fdf5f4' : '#f3f9f3',
                  border: `1px solid ${isDeduct ? '#f0cfcc' : '#cfe5cf'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  fontSize: 13,
                }}
              >
                <span style={{ color: '#39413a' }}>
                  {selectedPharm ? `DS. ${selectedPharm.name}` : 'Chưa chọn dược sĩ'}
                </span>
                <strong style={{ color: isDeduct ? 'var(--red)' : '#2e5b30', fontSize: 14 }}>
                  {isDeduct ? `−${vnd(absAmount)}` : `+${vnd(absAmount)}`}
                </strong>
              </div>
            )}
          </div>

          {/* ── 3. FOOTER ── */}
          <div
            style={{
              padding: '14px 22px',
              borderTop: '1px solid var(--line)',
              background: '#f8faf9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 8,
            }}
          >
            <button type="button" className="btn secondary" onClick={onClose} disabled={busy}>
              Huỷ
            </button>
            <button
              type="submit"
              className="btn"
              disabled={!ok || busy}
              style={
                isDeduct
                  ? { background: 'var(--red)', borderColor: 'var(--red)', color: '#fff' }
                  : undefined
              }
            >
              {busy ? 'Đang ghi nhận…' : isDeduct ? 'Xác nhận khấu trừ' : 'Xác nhận cộng thu nhập'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
