import { useEffect, useState } from 'react'
import { CreditCard, X } from 'lucide-react'
import { getPayment } from '../../services/api'
import { ErrorStrip, StatusDot } from './financeUi'
import { dateTime, day, GATEWAYS, PACKAGES, vnd } from './finance'

function Row({ label, children }) {
  return (
    <div className="ud-row">
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  )
}

/**
 * PaymentDetailModal Component
 * Chi tiết một giao dịch mua gói (chỉ đọc), cùng khuôn modal với UserDetailModal.
 * Mở ngay bằng dữ liệu của dòng trong bảng, rồi tải thêm kỳ gói từ `GET /admin/payments/{id}`.
 */
export default function PaymentDetailModal({ payment, onClose }) {
  const [result, setResult] = useState({ id: null, detail: null, error: null })

  useEffect(() => {
    let live = true
    getPayment(payment.id)
      .then((detail) => live && setResult({ id: payment.id, detail, error: null }))
      .catch((e) =>
        live && setResult({ id: payment.id, detail: null, error: e.message || 'Không tải được chi tiết giao dịch.' })
      )
    return () => {
      live = false
    }
  }, [payment.id])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const loaded = result.id === payment.id
  const detail = loaded ? result.detail : null
  const error = loaded ? result.error : null
  const p = detail || payment
  const pkg = PACKAGES[p.package] || p.package
  const gateway = GATEWAYS[p.gateway] || p.gateway
  const trialPrice = p.list_price_vnd != null && Number(p.list_price_vnd) !== Number(p.amount)
  const covered = !loaded
    ? 'Đang tải…'
    : detail?.coveredFrom
    ? `${day(detail.coveredFrom)} → ${day(detail.coveredTo)}`
    : '—'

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
      onClick={onClose}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pd-title"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 10,
          width: 'min(820px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
          borderTop: '4px solid var(--forest)',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── 1. MODAL HEADER ── */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 id="pd-title" style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Chi tiết giao dịch
            </h2>
            <span style={{ fontSize: 12 }}>
              <StatusDot value={p.status} className="ud-state" />
            </span>
          </div>

          <div className="ud-head-actions">
            <button type="button" className="ud-head-close" onClick={onClose} aria-label="Đóng">
              <X style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>

        {/* ── 2. BODY ── */}
        <div style={{ display: 'block', margin: 0, padding: 24, overflowY: 'auto', flex: 1, background: '#fff' }}>
          <div className="ud-stack">
            <header className="ud-hero">
              <span className="ud-hero-avatar" aria-hidden="true">
                <CreditCard style={{ width: 22, height: 22 }} />
              </span>
              <div className="ud-hero-text">
                <h3>#{p.reference}</h3>
                <p>
                  Gói {pkg} · {gateway}
                </p>
              </div>
              <strong style={{ flex: 'none', font: '600 24px var(--serif)', color: '#fff', whiteSpace: 'nowrap' }}>
                {vnd(p.amount)}
              </strong>
            </header>

            <ErrorStrip error={error} />

            <div className="ud-general">
              <section className="ud-section" aria-labelledby="pd-txn">
                <h3 id="pd-txn">Giao dịch</h3>
                <dl className="ud-list">
                  <Row label="Mã giao dịch">#{p.reference}</Row>
                  <Row label="Mã giao dịch cổng">{p.gateway_txn_id}</Row>
                  <Row label="Cổng thanh toán">{gateway}</Row>
                  <Row label="Số tiền thu">{vnd(p.amount)}</Row>
                  {trialPrice && <Row label="Giá gói">{`${vnd(p.list_price_vnd)} (thu thử nghiệm)`}</Row>}
                  <Row label="Trạng thái">
                    <StatusDot value={p.status} className="ud-state" />
                  </Row>
                  {p.failure_reason && <Row label="Lý do">{p.failure_reason}</Row>}
                </dl>
              </section>

              <section className="ud-section" aria-labelledby="pd-user">
                <h3 id="pd-user">Người dùng &amp; gói</h3>
                <dl className="ud-list">
                  <Row label="Họ và tên">{p.user?.full_name}</Row>
                  <Row label="Email">{p.user?.email}</Row>
                  <Row label="Gói">{pkg}</Row>
                  <Row label="Kỳ gói">{covered}</Row>
                  <Row label="Tạo lúc">{dateTime(p.created_at)}</Row>
                  <Row label="Thanh toán lúc">{dateTime(p.paid_at)}</Row>
                </dl>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
