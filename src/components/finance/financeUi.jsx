import { ChevronLeft, ChevronRight, X } from 'lucide-react'

/** Shared bits of the two finance pages (DFOI-16, DFOI-17). */

const STATUS = {
  // thanh toán gói
  PAID: ['Thành công', 'positive'],
  PENDING: ['Đang chờ', 'warning'],
  FAILED: ['Thất bại', 'danger'],
  CANCELLED: ['Đã huỷ', 'neutral'],
}
const PAYOUT_STATUS = {
  PENDING: ['Chờ trả', 'warning'],
  OVERDUE: ['Quá hạn', 'danger'],
  PAID: ['Đã trả', 'positive'],
}

export function Status({ value, payout = false }) {
  const [label, tone] = (payout ? PAYOUT_STATUS : STATUS)[value] || [value || '—', 'neutral']
  return (
    <span className={`status ${tone}`}>
      <i />
      {label}
    </span>
  )
}

export function Pager({ page, totalPages, total, onPage }) {
  if (total <= 0) return null
  return (
    <div className="toolbar" style={{ justifyContent: 'space-between', padding: '10px 16px' }}>
      <span className="muted" style={{ fontSize: 12 }}>
        {total} kết quả · trang {page + 1}/{Math.max(totalPages, 1)}
      </span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="button" className="btn secondary" disabled={page <= 0} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="icon-sm" aria-hidden="true" /> Trước
        </button>
        <button
          type="button"
          className="btn secondary"
          disabled={page + 1 >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Sau <ChevronRight className="icon-sm" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

/** Right-hand drawer with a key/value body. */
export function Drawer({ kicker, title, onClose, children, actions }) {
  return (
    <div className="backdrop drawer-bg" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={(e) => e.stopPropagation()} aria-label={title}>
        <button type="button" className="icon-btn close" onClick={onClose} aria-label="Đóng">
          <X />
        </button>
        <div className="kicker">{kicker}</div>
        <h2>{title}</h2>
        {children}
        {actions && <div className="drawer-actions">{actions}</div>}
      </aside>
    </div>
  )
}

export function Rows({ rows }) {
  return (
    <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '10px 18px', margin: '18px 0', fontSize: 13 }}>
      {rows.filter(Boolean).map(([k, v]) => [
        <dt key={`${k}-k`} className="muted">
          {k}
        </dt>,
        <dd key={`${k}-v`} style={{ margin: 0, fontWeight: 500, wordBreak: 'break-word' }}>
          {v ?? '—'}
        </dd>,
      ])}
    </dl>
  )
}

export function ErrorStrip({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="error-strip" role="alert" style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
      <span>⚠ {error}</span>
      {onRetry && (
        <button type="button" className="link" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  )
}
