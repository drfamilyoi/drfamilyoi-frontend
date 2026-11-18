import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCcw } from 'lucide-react'
import {
  approveFeeChange,
  getConsultationPricing,
  getFeeChangeRequests,
  rejectFeeChange,
  updateConsultationPricing,
} from '../services/api'
import { ErrorStrip, Pager } from '../components/finance/financeUi'
import { vnd } from '../components/finance/finance'
import FeeChangeTable from '../components/pharmacist-mgmt/FeeChangeTable'
import FeeChangeModal from '../components/pharmacist-mgmt/FeeChangeModal'

const FEE_PAGE_SIZE = 20

/**
 * Phí & hoa hồng (DFOI-328 mục 1). Chỉ hai số của `platform_settings` mà BE mở:
 * hoa hồng nền tảng (khấu trừ trên bảng lương, 083/101) và phí tối thiểu dược sĩ được đề xuất (086).
 * Kèm bảng duyệt "Đề nghị đổi giá" của dược sĩ (DFOI-341): giá mới áp dụng cho lượt thanh toán sau khi duyệt.
 */
export default function ConsultationPricing() {
  const [saved, setSaved] = useState(null)
  const [form, setForm] = useState({ rate: '', fee: '' })
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  const location = useLocation()
  const [tab, setTab] = useState(() => (new URLSearchParams(location.search).get('tab') === 'fees' ? 'fees' : 'config'))

  // Đề nghị đổi giá của dược sĩ
  const [feeStatus, setFeeStatus] = useState('PENDING')
  const [feePage, setFeePage] = useState(0)
  const [fees, setFees] = useState(null)
  const [pendingCount, setPendingCount] = useState(0)
  const [reqError, setReqError] = useState(null)
  const [feeModal, setFeeModal] = useState({ request: null, mode: null })
  const [feeBusy, setFeeBusy] = useState(false)

  // Số đề nghị đang chờ duyệt hiển thị trên nhãn tab
  useEffect(() => {
    let live = true
    getFeeChangeRequests({ status: 'PENDING', page: 0, size: 1 })
      .then((r) => live && setPendingCount(r?.total || 0))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [reload])

  useEffect(() => {
    let live = true
    getFeeChangeRequests({ status: feeStatus, page: feePage, size: FEE_PAGE_SIZE })
      .then((r) => {
        if (!live) return
        setFees(r)
        setReqError(null)
      })
      .catch((e) => live && setReqError(e.message || 'Không tải được đề nghị đổi giá.'))
    return () => {
      live = false
    }
  }, [feeStatus, feePage, reload])

  const confirmFee = async (reason) => {
    setFeeBusy(true)
    try {
      const { request, mode } = feeModal
      if (mode === 'reject') await rejectFeeChange(request.id, reason)
      else await approveFeeChange(request.id)
      setToast(mode === 'reject' ? 'Đã từ chối đề nghị đổi giá.' : 'Đã duyệt, giá mới có hiệu lực cho lượt thanh toán sau.')
      setFeeModal({ request: null, mode: null })
    } catch (e) {
      // 409 = Admin khác vừa xử lý
      setReqError(e.status === 409 ? 'Đề nghị đã được xử lý bởi Admin khác.' : e.message || 'Thao tác không thành công.')
      setFeeModal({ request: null, mode: null })
    } finally {
      setFeeBusy(false)
      setReload((n) => n + 1)
    }
  }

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
          <p>
            {tab === 'fees'
              ? 'Xét duyệt đề nghị đổi giá tư vấn của dược sĩ. Giá mới chỉ áp dụng cho lượt thanh toán sau khi duyệt.'
              : 'Hoa hồng nền tảng khấu trừ trên bảng lương dược sĩ và phí tối thiểu khi dược sĩ đề xuất giá.'}
          </p>
        </div>
        <div className="header-actions">
          <div className="pa-tabs" role="tablist" aria-label="Phân loại nội dung">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'config'}
              className={`pa-tab ${tab === 'config' ? 'active' : ''}`}
              onClick={() => setTab('config')}
            >
              Cấu hình phí
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'fees'}
              className={`pa-tab ${tab === 'fees' ? 'active' : ''}`}
              onClick={() => setTab('fees')}
            >
              Đề nghị đổi giá
              {pendingCount > 0 && <span className="pa-tab-badge">{pendingCount}</span>}
            </button>
          </div>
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

      {tab === 'fees' ? (
        <>
          <ErrorStrip error={reqError} onRetry={() => setReload((n) => n + 1)} />
          <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
            <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
              <select
                value={feeStatus}
                onChange={(e) => {
                  setFeeStatus(e.target.value)
                  setFeePage(0)
                }}
                style={{ borderRadius: 6 }}
                aria-label="Lọc theo trạng thái đề nghị đổi giá"
              >
                <option value="PENDING">Chờ duyệt</option>
                <option value="APPROVED">Đã duyệt</option>
                <option value="REJECTED">Từ chối</option>
              </select>
            </div>
            {fees ? (
              <FeeChangeTable
                items={fees.items || []}
                onApprove={(r) => setFeeModal({ request: r, mode: 'approve' })}
                onReject={(r) => setFeeModal({ request: r, mode: 'reject' })}
              />
            ) : (
              !reqError && <p className="empty">Đang tải…</p>
            )}
            {fees && fees.totalPages > 1 && (
              <Pager page={fees.page ?? feePage} totalPages={fees.totalPages} total={fees.total} onPage={setFeePage} unit="đề nghị" />
            )}
          </section>
          <FeeChangeModal
            key={feeModal.request?.id || 'closed'}
            {...feeModal}
            busy={feeBusy}
            onClose={() => setFeeModal({ request: null, mode: null })}
            onConfirm={confirmFee}
          />
        </>
      ) : (
        <>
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
              Mức sàn khi dược sĩ đề xuất giá khi đăng ký hoặc đề nghị đổi giá (chia hết cho 1.000₫).
            </p>

            <button type="button" className="btn" disabled={!changed || rateError || feeError || busy} onClick={() => setConfirming(true)}>
              Lưu thay đổi
            </button>
          </section>
        </>
      )}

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
