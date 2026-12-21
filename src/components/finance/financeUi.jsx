import { useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

/** Shared bits of the two finance pages (DFOI-16, DFOI-17). */

const STATUS = {
  // thanh toán gói
  PAID: ['Thành công', 'positive'],
  PENDING: ['Đang chờ', 'warning'],
  FAILED: ['Thất bại', 'danger'],
  CANCELLED: ['Đã huỷ', 'neutral'],
  // thanh toán tư vấn (082)
  SETTLED: ['Đã chốt', 'positive'],
  REFUND_PENDING: ['Chờ hoàn', 'warning'],
  REFUNDED: ['Đã hoàn', 'neutral'],
}
const PAYOUT_STATUS = {
  PENDING_APPROVAL: ['Chờ duyệt', 'warning'],
  PROCESSING: ['Đang chuyển', 'warning'],
  FAILED: ['Lỗi chuyển', 'danger'],
  PENDING: ['Chờ trả', 'warning'],
  OVERDUE: ['Quá hạn', 'danger'],
  PAID: ['Đã trả', 'positive'],
}
// Tông của `.status` → tông của chấm `.ut-state` / `.ud-state` (bảng và modal của các trang quản lý).
const DOT = { positive: 'ok', warning: 'warn', danger: 'danger', neutral: 'neutral' }

const statusOf = (value, payout) => (payout ? PAYOUT_STATUS : STATUS)[value] || [value || '—', 'neutral']

export function Status({ value, payout = false }) {
  const [label, tone] = statusOf(value, payout)
  return (
    <span className={`status ${tone}`}>
      <i />
      {label}
    </span>
  )
}

/** Trạng thái dạng chấm màu như cột TRẠNG THÁI của Người dùng / Dược sĩ. `ud-state` cho modal chi tiết. */
export function StatusDot({ value, payout = false, className = 'ut-state', simulated = false }) {
  if (simulated && (value === 'REFUNDED' || (payout && value === 'PAID'))) {
    return <span className="ut-state neutral">{payout ? 'Chi trả mô phỏng' : 'Hoàn tiền mô phỏng'}</span>
  }
  const [label, tone] = statusOf(value, payout)
  return <span className={`${className} ${DOT[tone]}`}>{label}</span>
}

function initials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '—'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/**
 * Ô người dùng: avatar + tên + dòng phụ, cùng khuôn `ut-person` của UserTable.
 * Không có ảnh hoặc ảnh lỗi thì hiện chữ cái đầu, như `TableUserAvatar`.
 */
export function Person({ name, sub, avatar, prefix = '' }) {
  const label = name ? `${prefix}${name}` : '—'
  // Nhớ URL đã lỗi thay vì cờ boolean: đổi sang ảnh khác thì tự thử tải lại.
  const [failedSrc, setFailedSrc] = useState(null)
  return (
    <div className="ut-person">
      <span className="ut-avatar" aria-hidden="true">
        {avatar && failedSrc !== avatar ? (
          <img src={avatar} alt="" onError={() => setFailedSrc(avatar)} />
        ) : (
          initials(name)
        )}
      </span>
      <div className="ut-person-text">
        <strong title={label}>{label}</strong>
        <span title={sub || ''}>{sub || '—'}</span>
      </div>
    </div>
  )
}

export function LoadingRow({ colSpan, text }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
        {text}
      </td>
    </tr>
  )
}

export function EmptyRow({ colSpan, icon: Icon, title, text }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ textAlign: 'center', padding: '48px 0' }}>
        <div className="empty" style={{ height: 'auto', padding: 20 }}>
          {Icon && <Icon style={{ width: 36, height: 36, color: 'var(--muted)', opacity: 0.6 }} />}
          <strong style={{ fontSize: 16, margin: '8px 0 4px' }}>{title}</strong>
          {text && <span style={{ fontSize: 13, color: 'var(--muted)' }}>{text}</span>}
        </div>
      </td>
    </tr>
  )
}

const pagerBtn = { padding: '5px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }

export function Pager({ page, totalPages, total, onPage, unit = 'kết quả', disabled = false }) {
  if (total <= 0) return null
  return (
    <div
      className="toolbar"
      style={{ justifyContent: 'space-between', alignItems: 'center', padding: '11px 16px', borderTop: '1px solid var(--line)' }}
    >
      <span className="muted" style={{ fontSize: 12 }}>
        Tổng số <strong>{total}</strong> {unit} · Trang <strong>{page + 1}</strong> / {Math.max(totalPages, 1)}
      </span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          type="button"
          className="btn secondary"
          style={pagerBtn}
          disabled={disabled || page <= 0}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft style={{ width: 14, height: 14 }} aria-hidden="true" /> Trước
        </button>
        <button
          type="button"
          className="btn secondary"
          style={pagerBtn}
          disabled={disabled || page + 1 >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Sau <ChevronRight style={{ width: 14, height: 14 }} aria-hidden="true" />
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
