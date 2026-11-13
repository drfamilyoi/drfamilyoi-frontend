import { useEffect, useState } from 'react'
import { RefreshCcw } from 'lucide-react'
import { getConsultationPricing, updateConsultationPricing } from '../services/api'
import { ErrorStrip } from '../components/finance/financeUi'
import { vnd } from '../components/finance/finance'

/**
 * Phí & hoa hồng (DFOI-328 mục 1). Chỉ hai số của `platform_settings` mà BE mở:
 * hoa hồng nền tảng (khấu trừ trên bảng lương, 083/101) và phí tối thiểu dược sĩ được đề xuất (086).
 * Giá tư vấn bệnh nhân trả là cố định 50.000₫ (106), không sửa ở đây.
 */
export default function ConsultationPricing() {
  const [saved, setSaved] = useState(null)
  const [form, setForm] = useState({ rate: '', fee: '' })
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let live = true
    getConsultationPricing()
      .then((p) => {
        if (!live) return
        setSaved(p)
        setForm({ rate: String(Math.round(Number(p.commissionRate) * 1000) / 10), fee: String(p.minConsultationFeeVnd ?? '') })
        setError(null)
      })
      .catch((e) => live && setError(e.message || 'Không tải được cấu hình phí.'))
    return () => {
      live = false
    }
  }, [reload])

  const rate = Number(form.rate)
  const fee = Number(form.fee)
  // Cùng luật với admin_update_platform_pricing (086): 0 ≤ tỉ lệ ≤ 1; phí > 0, bội số 1.000.
  const rateError = form.rate === '' || !Number.isFinite(rate) || rate < 0 || rate >= 100 ? 'Hoa hồng từ 0 đến dưới 100%.' : null
  const feeError =
    form.fee === '' || !Number.isInteger(fee) || fee <= 0 || fee % 1000 !== 0 ? 'Phí phải lớn hơn 0 và là bội số của 1.000₫.' : null
  const changed =
    saved && (Math.abs(rate / 100 - Number(saved.commissionRate)) > 1e-9 || fee !== Number(saved.minConsultationFeeVnd))

  const save = async () => {
    setBusy(true)
    try {
      await updateConsultationPricing({ commissionRate: Math.round(rate * 10) / 1000, minConsultationFeeVnd: fee })
      setToast('Đã lưu cấu hình phí.')
      setConfirming(false)
      setReload((n) => n + 1)
    } catch (e) {
      setError(e.message || 'Lưu không thành công.')
      setConfirming(false)
    } finally {
      setBusy(false)
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Phí & hoa hồng</h1>
          <p>Hoa hồng nền tảng khấu trừ trên bảng lương dược sĩ và phí tối thiểu khi dược sĩ đề xuất giá.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn secondary" onClick={() => setReload((n) => n + 1)}>
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
        </div>
      </header>

      {toast && (
        <div className="pa-toast" role="status" style={{ marginBottom: 16 }}>
          <span>✓ {toast}</span>
          <button type="button" onClick={() => setToast(null)} style={{ background: 'transparent', border: 0, color: 'inherit' }}>
            ✕
          </button>
        </div>
      )}
      <ErrorStrip error={error} onRetry={() => setReload((n) => n + 1)} />

      <section className="panel" style={{ borderRadius: 8, padding: 20, maxWidth: 560 }}>
        <label className="field-label required" htmlFor="commission">
          Hoa hồng nền tảng (%)
        </label>
        <input
          id="commission"
          className={`field-input ${rateError ? 'is-error' : ''}`}
          type="number"
          min="0"
          max="99.9"
          step="0.1"
          value={form.rate}
          onChange={set('rate')}
          disabled={!saved}
        />
        {rateError && <div className="field-error-msg">{rateError}</div>}
        <p className="muted" style={{ fontSize: 12, margin: '6px 0 18px' }}>
          Áp dụng cho bảng lương lập sau khi lưu; bảng lương đã lập giữ tỉ lệ cũ.
        </p>

        <label className="field-label required" htmlFor="minfee">
          Phí tư vấn tối thiểu (₫)
        </label>
        <input
          id="minfee"
          className={`field-input ${feeError ? 'is-error' : ''}`}
          type="number"
          min="1000"
          step="1000"
          value={form.fee}
          onChange={set('fee')}
          disabled={!saved}
        />
        {feeError && <div className="field-error-msg">{feeError}</div>}
        <p className="muted" style={{ fontSize: 12, margin: '6px 0 18px' }}>
          Mức sàn khi dược sĩ đề xuất phí. Giá bệnh nhân trả hiện cố định 50.000₫ mỗi phiên.
        </p>

        <button type="button" className="btn" disabled={!changed || rateError || feeError || busy} onClick={() => setConfirming(true)}>
          Lưu thay đổi
        </button>
      </section>

      {confirming && (
        <div className="backdrop" onClick={() => !busy && setConfirming(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Lưu cấu hình phí?</h3>
            <p>
              Hoa hồng {Math.round(Number(saved.commissionRate) * 1000) / 10}% → {rate}% · Phí tối thiểu{' '}
              {vnd(saved.minConsultationFeeVnd)} → {vnd(fee)}
            </p>
            <div>
              <button type="button" className="btn secondary" onClick={() => setConfirming(false)} disabled={busy}>
                Huỷ
              </button>
              <button type="button" className="btn" onClick={save} disabled={busy}>
                {busy ? 'Đang lưu…' : 'Lưu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
