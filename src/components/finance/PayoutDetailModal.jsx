import { useEffect } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCcw, X } from 'lucide-react'
import { StatusDot } from './financeUi'
import { dateTime, EARNING_KIND, formatEarningReason, monthLabel, vnd } from './finance'

function Row({ label, children }) {
  return (
    <div className="ud-row">
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  )
}

function initials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'DS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/**
 * PayoutDetailModal Component
 * Pop up modal hiển thị chi tiết bảng lương chi trả dược sĩ (DFOI-17, DFOI-309, DFOI-379),
 * đồng bộ thiết kế với PaymentDetailModal và UserDetailModal.
 */
export default function PayoutDetailModal({ payout, avatar, onClose, onApprove, onRetry, saving, actionError }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, saving])

  if (!payout) return null

  const pharm = payout.pharmacist || {}
  const pharmName = pharm.full_name || pharm.name || 'Dược sĩ'
  const bank = payout.bank_snapshot
  const earnings = payout.earnings || []
  const isPending = payout.status === 'PENDING_APPROVAL'
  const isFailed = payout.status === 'FAILED'
  const isPaid = payout.status === 'PAID'
  const simulated = payout.gateway_ref?.startsWith('SBPO-')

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
      onClick={() => !saving && onClose()}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payout-modal-title"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 10,
          width: 'min(860px, 100%)',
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
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 id="payout-modal-title" style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Chi tiết bảng lương
            </h2>
            <StatusDot value={payout.status} payout className="ud-state" />
          </div>

          <div className="ud-head-actions">
            {isPending && (
              <button
                type="button"
                className="ud-head-btn"
                style={{ color: 'var(--forest)', borderColor: 'var(--forest)' }}
                disabled={saving}
                onClick={onApprove}
                title="Duyệt bảng lương này"
              >
                <CheckCircle2 style={{ width: 14, height: 14, color: 'var(--forest)' }} />
                {saving ? 'Đang duyệt…' : 'Duyệt bảng lương'}
              </button>
            )}
            {isFailed && (
              <button
                type="button"
                className="ud-head-btn danger"
                disabled={saving}
                onClick={onRetry}
                title="Thử chuyển khoản lại"
              >
                <RefreshCcw style={{ width: 14, height: 14 }} />
                {saving ? 'Đang thử lại…' : 'Thử lại'}
              </button>
            )}
            <button
              type="button"
              className="ud-head-close"
              onClick={onClose}
              disabled={saving}
              aria-label="Đóng"
            >
              <X style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>

        {/* ── 2. MODAL BODY ── */}
        <div style={{ display: 'block', margin: 0, padding: 24, overflowY: 'auto', flex: 1, background: '#fff' }}>
          <div className="ud-stack">
            {actionError && (
              <div className="error-strip" role="alert" style={{ margin: 0 }}>
                <AlertTriangle className="icon-sm" aria-hidden="true" />
                <span>{actionError}</span>
              </div>
            )}
            {/* Hero banner */}
            <header className="ud-hero">
              <span className="ud-hero-avatar" aria-hidden="true">
                {avatar ? (
                  <img src={avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials(pharmName)
                )}
              </span>
              <div className="ud-hero-text">
                <h3>DS. {pharmName}</h3>
                <p>
                  {monthLabel(payout.period)} · {pharm.email || 'Chưa cập nhật email'}
                </p>
              </div>
              <div style={{ flex: 'none', textAlign: 'right' }}>
                <span
                  style={{
                    fontSize: 11,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'rgba(255,255,255,0.82)',
                    display: 'block',
                    marginBottom: 2,
                  }}
                >
                  Thực nhận (Net)
                </span>
                <strong style={{ font: '600 24px var(--serif)', color: '#fff', whiteSpace: 'nowrap' }}>
                  {vnd(payout.net_vnd)}
                </strong>
              </div>
            </header>

            {/* Cảnh báo nếu chuyển khoản thất bại */}
            {payout.failure_reason && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fee2e2',
                  borderRadius: 8,
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <AlertTriangle style={{ width: 18, height: 18, color: '#dc2626', flexShrink: 0, marginTop: 1 }} />
                <div style={{ fontSize: 13, color: '#991b1b' }}>
                  <strong style={{ display: 'block', marginBottom: 2 }}>
                    Lỗi chuyển khoản ({payout.attempts ? `${payout.attempts} lần thử` : 'Thất bại'})
                  </strong>
                  <span>{payout.failure_reason}</span>
                  {payout.next_attempt_at && (
                    <span style={{ display: 'block', marginTop: 4, color: '#b91c1c', fontSize: 12 }}>
                      Lịch tự động thử lại: {dateTime(payout.next_attempt_at)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* 2 khối thông tin */}
            <div className="ud-general">
              {/* Cột 1: Thông tin chi trả */}
              <section className="ud-section" aria-labelledby="po-info">
                <h3 id="po-info">Thông tin chi trả &amp; Khấu trừ</h3>
                <dl className="ud-list">
                  <Row label="Kỳ chi trả">{monthLabel(payout.period)}</Row>
                  <Row label="Tổng thu nhập">{vnd(payout.gross_vnd)}</Row>
                  <Row label="Khấu trừ nền tảng">
                    {payout.commission_rate != null
                      ? `${vnd(payout.commission_vnd)} (${Math.round(Number(payout.commission_rate) * 100)}%)`
                      : vnd(payout.commission_vnd)}
                  </Row>
                  <Row label="Thực nhận">
                    <strong style={{ color: 'var(--forest)' }}>{vnd(payout.net_vnd)}</strong>
                  </Row>
                  <Row label="Trạng thái">
                    <StatusDot value={payout.status} payout className="ud-state" />
                  </Row>
                  {isPaid && <Row label="Thời gian chuyển">{dateTime(payout.paid_at)}</Row>}
                  {payout.gateway_ref && <Row label={simulated ? 'Mã chi trả mô phỏng' : 'Mã tham chiếu cổng'}>{payout.gateway_ref}</Row>}
                </dl>
              </section>

              {/* Cột 2: Tài khoản thụ hưởng */}
              <section className="ud-section" aria-labelledby="po-bank">
                <h3 id="po-bank">Tài khoản thụ hưởng</h3>
                {bank ? (
                  <dl className="ud-list">
                    <Row label="Ngân hàng">{bank.bankName || bank.bank_name}</Row>
                    <Row label="Mã BIN / QR">{bank.bankBin || bank.bank_bin || '—'}</Row>
                    <Row label="Số tài khoản">
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {bank.accountNumber || bank.account_number}
                      </span>
                    </Row>
                    <Row label="Chủ tài khoản">
                      <span style={{ textTransform: 'uppercase' }}>
                        {bank.accountHolderName || bank.account_holder_name}
                      </span>
                    </Row>
                    <Row label="Thời điểm xác minh">
                      {dateTime(bank.verifiedAt || bank.verified_at)}
                    </Row>
                  </dl>
                ) : (
                  <div
                    style={{
                      padding: '16px',
                      background: '#fff9f8',
                      border: '1px solid #fed7d7',
                      borderRadius: 6,
                      fontSize: 13,
                      color: 'var(--red)',
                      lineHeight: 1.5,
                    }}
                  >
                    Dược sĩ chưa có tài khoản nhận tiền đã xác minh. Vui lòng kiểm tra đề nghị đổi tài khoản trước khi duyệt chi trả.
                  </div>
                )}
              </section>
            </div>

            {/* Khoản thu nhập cấu thành */}
            <section className="ud-section" style={{ marginTop: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>
                  Khoản thu nhập cấu thành ({earnings.length})
                </h3>
              </div>
              <div className="table-wrap" style={{ borderRadius: 6, border: '1px solid var(--line)' }}>
                <table style={{ margin: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ width: '28%' }}>THỜI GIAN</th>
                      <th style={{ width: '47%' }}>LOẠI KHOẢN THU</th>
                      <th style={{ width: '25%', textAlign: 'right' }}>SỐ TIỀN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {earnings.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          style={{ textAlign: 'center', padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}
                        >
                          Không có khoản thu nhập phát sinh nào trong kỳ.
                        </td>
                      </tr>
                    ) : (
                      earnings.map((e) => {
                        const reasonLabel = formatEarningReason(e.reason, e.kind)
                        return (
                          <tr key={e.id}>
                            <td className="ut-cell-muted" style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                              {dateTime(e.created_at)}
                            </td>
                            <td className="ut-cell-text">
                              <span style={{ fontWeight: 500 }}>{EARNING_KIND[e.kind] || e.kind}</span>
                              {reasonLabel ? (
                                <small className="block" style={{ color: 'var(--muted)', marginTop: 2, fontSize: 12 }}>
                                  {reasonLabel}
                                </small>
                              ) : null}
                            </td>
                            <td className="ut-cell-text" style={{ textAlign: 'right', fontWeight: 600 }}>
                              {vnd(e.amount_vnd)}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>

        {/* ── 3. MODAL FOOTER ── */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid var(--line)',
            background: '#f8faf9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
            {isPending && 'Bảng lương được hệ thống lập tự động, duyệt để giải ngân qua cổng thanh toán.'}
            {isFailed && 'Giao dịch chuyển khoản bị lỗi, kiểm tra thông tin và nhấn thử lại.'}
            {isPaid && (simulated ? 'Đã ghi nhận chi trả mô phỏng.' : 'Bảng lương đã chuyển khoản thành công đến tài khoản dược sĩ.')}
            {payout.status === 'PROCESSING' && 'Giao dịch đang được xử lý chuyển khoản.'}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="btn secondary" onClick={onClose} disabled={saving}>
              Đóng
            </button>
            {isPending && (
              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={onApprove}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <CheckCircle2 style={{ width: 14, height: 14 }} />
                {saving ? 'Đang duyệt…' : 'Duyệt bảng lương'}
              </button>
            )}
            {isFailed && (
              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={onRetry}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'var(--red)',
                  borderColor: 'var(--red)',
                }}
              >
                <RefreshCcw style={{ width: 14, height: 14 }} />
                {saving ? 'Đang thử lại…' : 'Thử lại'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
