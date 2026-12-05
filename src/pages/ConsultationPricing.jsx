import { useEffect, useState } from 'react'
import { RefreshCcw } from 'lucide-react'
import { getConsultationPricing, updateConsultationPricing, getOrderCommission, updateOrderCommission } from '../services/api'
import { ErrorStrip } from '../components/finance/financeUi'
import { useToast } from '../hooks/useToast'

export default function ConsultationPricing() {
  const [reload, setReload] = useState(0)
  return (
    <>
      <header className="page-header">
        <div><h1>Phí & hoa hồng</h1><p>Cấu hình tỷ lệ cho tư vấn và bán thuốc.</p></div>
        <button type="button" className="btn secondary" onClick={() => setReload((n) => n + 1)}>
          <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
        </button>
      </header>
      <CommissionSettings key={`consultation-${reload}`} />
      <CommissionSettings key={`order-${reload}`} order />
    </>
  )
}

function CommissionSettings({ order = false }) {
  const toast = useToast()
  const [saved, setSaved] = useState(null)
  const [rateInput, setRateInput] = useState('')
  const [loadError, setLoadError] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let live = true
    const load = order ? getOrderCommission : getConsultationPricing
    load()
      .then((p) => {
        if (!live) return
        if (!Number.isFinite(p?.commissionRate)) {
          throw new Error('Máy chủ chưa trả về tỷ lệ hoa hồng.')
        }
        setSaved(p)
        setRateInput(String(Math.round(p.commissionRate * 10000) / 100))
      })
      .catch((error) => {
        if (!live) return
        const missingOrderEndpoint = order && error.status === 404 && error.message === 'Không tìm thấy dữ liệu yêu cầu.'
        setLoadError(missingOrderEndpoint
          ? 'Backend đang chạy chưa có API hoa hồng đơn thuốc. Hãy khởi động lại backend với phiên bản mới rồi thử lại.'
          : error.message || 'Không tải được cấu hình hoa hồng.')
      })
    return () => {
      live = false
    }
  }, [order, reload])

  const rate = Number(rateInput)
  const loading = !saved && !loadError
  const precision = order ? 100 : 10
  const invalidRate = rateInput === '' || !Number.isFinite(rate) || rate < 0 || rate >= 100
    || Math.abs(rate * precision - Math.round(rate * precision)) > 1e-7
  const rateError = saved && invalidRate ? `Nhập tỷ lệ từ 0% đến ${order ? '99,99%' : '99,9%'}.` : null
  const label = order ? 'Hoa hồng đơn thuốc' : 'Hoa hồng tư vấn'
  const inputId = order ? 'order-commission' : 'consultation-commission'
  const changed = saved && Math.abs(rate / 100 - saved.commissionRate) > 1e-9

  const refresh = () => {
    setSaved(null)
    setRateInput('')
    setLoadError(null)
    setReload((n) => n + 1)
  }

  const save = async () => {
    setBusy(true)
    try {
      const commissionRate = Math.round(rate * precision) / (100 * precision)
      if (order) await updateOrderCommission({ commissionRate })
      else await updateConsultationPricing({ commissionRate, minConsultationFeeVnd: saved.minConsultationFeeVnd })
      toast.success('Đã lưu cấu hình phí.')
      setConfirming(false)
      refresh()
    } catch (error) {
      toast.error(error.message || 'Không thể lưu cấu hình phí. Vui lòng thử lại.')
      setConfirming(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="panel" style={{ borderRadius: 8, padding: 20, maxWidth: 560, marginBottom: 16 }}>
        <label className="field-label required" htmlFor={inputId}>{label} (%)</label>
        <ErrorStrip error={loadError} onRetry={refresh} />
        {loading && <p className="muted" role="status">Đang tải tỷ lệ hoa hồng…</p>}
        <input
          id={inputId}
          className={rateError ? 'field-input is-error' : 'field-input'}
          type="number"
          min="0"
          max={order ? 99.99 : 99.9}
          step={order ? 0.01 : 0.1}
          value={rateInput}
          onChange={(event) => setRateInput(event.target.value)}
          disabled={!saved || busy}
          aria-invalid={Boolean(rateError)}
          aria-describedby={rateError ? `${inputId}-error` : `${inputId}-help`}
        />
        {rateError && <div id={`${inputId}-error`} className="field-error-msg" role="alert">{rateError}</div>}
        <p id={`${inputId}-help`} className="muted" style={{ fontSize: 12, margin: '6px 0 18px' }}>
          {order
            ? 'Áp dụng trên tổng tiền đơn, gồm phí giao hàng, khi thanh toán được xác nhận. Đơn đã ghi nhận hoa hồng giữ tỷ lệ cũ.'
            : 'Áp dụng cho bảng lương lập sau khi lưu. Bảng lương đã lập giữ tỷ lệ cũ.'}
        </p>
        <button type="button" className="btn" disabled={!changed || rateError || busy} onClick={() => setConfirming(true)}>
          Lưu thay đổi
        </button>
      </section>

      {confirming && (
        <div className="backdrop" onClick={() => !busy && setConfirming(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Lưu {label.toLowerCase()}?</h3>
            <p>
              Hoa hồng {Math.round(Number(saved.commissionRate) * 10000) / 100}% → {rate}%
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
