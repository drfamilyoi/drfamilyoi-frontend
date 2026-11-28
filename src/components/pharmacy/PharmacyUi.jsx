import { useEffect, useId, useRef } from 'react'
import { ChevronRight, RefreshCcw, X } from 'lucide-react'
import { EmptyRow, ErrorStrip, LoadingRow, Pager } from '../finance/financeUi'
import { useToast } from '../../hooks/useToast'
import './pharmacy.css'

export const PAGE_SIZE = 20

export function PharmacyPageHeader({ title, description, onRefresh, loading }) {
  return (
    <header className="page-header pharmacy-page-header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="header-actions">
        <button type="button" className="btn secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
        </button>
      </div>
    </header>
  )
}

export function PharmacySummary({ label, cards, result, onRetry }) {
  return (
    <>
      {result.error && <ErrorStrip error={result.error} onRetry={onRetry} />}
      <section className="stats pharmacy-summary" aria-label={label} aria-busy={!!result.loading}>
        {cards.map(({ key, title, detail, icon: Icon, tone }) => {
          const value = result.data?.[key]
          return (
            <article key={key} className={`stat ${value > 0 ? tone ?? '' : ''}`}>
              <div className="stat-icon" aria-hidden="true"><Icon /></div>
              <small>{title}</small>
              <strong>{value == null ? '—' : value.toLocaleString('vi-VN')}</strong>
              <p>{detail}</p>
            </article>
          )
        })}
      </section>
    </>
  )
}

export function PharmacyTable({
  headings, result, page, onPage, onRetry, unit, emptyIcon, emptyTitle, emptyText, children,
}) {
  const { data, error, loading } = result
  return (
    <>
      {error && <div className="pharmacy-feedback"><ErrorStrip error={error} onRetry={onRetry} /></div>}
      <div className="table-wrap" role="region" aria-label={`Danh sách ${unit}`} tabIndex={0} aria-busy={!!loading}>
        <table className="pharmacy-list-table">
          <thead>
            <tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
          </thead>
          <tbody>
            {loading && <LoadingRow colSpan={headings.length} text={`Đang tải danh sách ${unit}…`} />}
            {!loading && !error && (
              data?.content?.length ? children : (
                <EmptyRow colSpan={headings.length} icon={emptyIcon} title={emptyTitle} text={emptyText} />
              )
            )}
          </tbody>
        </table>
      </div>
      {data && (
        <Pager page={page} total={data.total} totalPages={Math.ceil(data.total / PAGE_SIZE)} onPage={onPage} unit={unit} />
      )}
    </>
  )
}

export function ViewButton({ onClick, label }) {
  return (
    <button type="button" className="user-row-expand-btn" onClick={onClick} aria-label={label} title="Xem chi tiết">
      <ChevronRight className="user-row-expand-icon" aria-hidden="true" />
    </button>
  )
}

export function PharmacyRows({ rows }) {
  return (
    <dl className="ud-list">
      {rows.filter(Boolean).map(([label, value]) => (
        <div className="ud-row" key={label}>
          <dt>{label}</dt>
          <dd>{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

export function PharmacyDialog({
  title, status, navigation, bodyRef, onClose, children, confirmation, busy = false, className = '',
}) {
  const dialog = useRef(null)
  const titleId = useId()
  const { mountTarget } = useToast()
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    const unmountToastTarget = mountTarget(node)
    return () => {
      node.close()
      unmountToastTarget()
    }
  }, [mountTarget])

  function close() {
    if (busy) return
    dialog.current.close()
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      className={`pharmacy-dialog ${className}`}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <header className="pharmacy-dialog-heading">
        <div>
          <h2 id={titleId}>{title}</h2>
          {status}
        </div>
        <button type="button" className="ud-head-close" onClick={close} disabled={busy} aria-label="Đóng">
          <X className="icon-sm" aria-hidden="true" />
        </button>
      </header>
      {navigation}
      <div ref={bodyRef} className="pharmacy-dialog-body">
        {children}
        {confirmation && (
          <div className="pharmacy-actions">
            <button type="button" className="btn secondary" onClick={close} disabled={busy}>Quay lại</button>
            <button type="button" className="btn red-btn" onClick={confirmation.onConfirm} disabled={busy}>
              {busy ? 'Đang xử lý…' : confirmation.label}
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}
