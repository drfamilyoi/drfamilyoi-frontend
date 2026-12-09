import { useState } from 'react'
import { AlertCircle, CheckCircle2, ChevronDown, RefreshCw, XCircle } from 'lucide-react'
import { fmtDate, getDisplayPrecheckStatus, getPrecheckMeta, getVisiblePrecheckChecks } from './approvalUtils'

const ICON = { PASSED: CheckCircle2, NEEDS_REVIEW: AlertCircle, FAILED: XCircle }
const ORDER = { FAILED: 0, NEEDS_REVIEW: 1, PASSED: 2 }

// DFOI-336: kết quả kiểm tra tự động — checklist gọn, lỗi xếp trước, chi tiết đối chiếu mở rộng khi cần.
export default function PrecheckPanel({ app, rechecking, onRecheck }) {
  const [openKeys, setOpenKeys] = useState({})

  const skipped = app.status !== 'PENDING' && !['PASSED', 'NEEDS_REVIEW', 'FAILED'].includes(app.precheck_status)
  const checks = getVisiblePrecheckChecks(app).sort(
    (a, b) => (ORDER[a.status] ?? 3) - (ORDER[b.status] ?? 3)
  )
  const status = getDisplayPrecheckStatus(app, checks)
  const meta = skipped ? { ...getPrecheckMeta(status), label: 'Chưa kiểm tra' } : getPrecheckMeta(status)
  const done = ['PASSED', 'NEEDS_REVIEW', 'FAILED'].includes(app.precheck_status)
  const registryCheck = checks.find((check) => check.key === 'hanoiRegistry')
  const issuer = (app.licence_issuer || '').normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const hanoiIssuer = /^(?:(?:so y te|syt) )?(?:(?:tp|thanh pho) )?ha noi$/.test(issuer)

  const toggle = (key) => setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <section className="pa-section" aria-label="Kiểm tra tự động">
      <div className="pa-section-head">
        <h3>Kiểm tra tự động</h3>
        <span className={`status ${meta.cls}`}>
          <i aria-hidden="true"></i> {meta.label}
        </span>
        {app.status === 'PENDING' && (
          <button type="button" className="pa-link-btn" disabled={rechecking} onClick={onRecheck}>
            <RefreshCw aria-hidden="true" /> {rechecking ? 'Đang kiểm tra…' : 'Chạy lại'}
          </button>
        )}
      </div>

      {!done ? (
        <p className="pa-muted-note">
          {skipped
            ? 'Hồ sơ này không qua kiểm tra tự động.'
            : 'Hệ thống đang kiểm tra hồ sơ này (thường dưới 1 phút). Bấm “Chạy lại” để kiểm ngay.'}
        </p>
      ) : (
        <ul className="pa-checklist">
          {checks.map((c) => {
            const Icon = ICON[c.status] || AlertCircle
            const hasDetail = Boolean(c.entered || c.extracted)
            const open = Boolean(openKeys[c.key])
            return (
              <li key={c.key} className={`pa-check ${c.status === 'PASSED' ? 'ok' : c.status === 'FAILED' ? 'fail' : 'warn'}`}>
                <button
                  type="button"
                  className="pa-check-row"
                  onClick={() => hasDetail && toggle(c.key)}
                  aria-expanded={hasDetail ? open : undefined}
                  disabled={!hasDetail}
                >
                  <Icon className="pa-check-icon" aria-hidden="true" />
                  <span className="pa-check-label">{c.label}</span>
                  <span className="pa-check-result">{c.reason || 'Đạt'}</span>
                  {hasDetail && <ChevronDown className={`pa-check-caret ${open ? 'open' : ''}`} aria-hidden="true" />}
                </button>
                {hasDetail && open && (
                  <dl className="pa-check-detail">
                    <div>
                      <dt>Đối chiếu</dt>
                      <dd>{c.entered || '—'}</dd>
                    </div>
                    <div>
                      <dt>{c.key === 'hanoiRegistry' ? 'Bản ghi trên cổng Hà Nội' : 'Đọc được'}</dt>
                      <dd>{c.extracted || '—'}</dd>
                    </div>
                  </dl>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {app.precheck_at && <p className="pa-foot-note">Kiểm lúc {fmtDate(app.precheck_at)}</p>}
      {(registryCheck || hanoiIssuer) && (
        <div>
          {!registryCheck && <p className="pa-muted-note">Chưa có kết quả đối chiếu với danh mục CCHN Hà Nội.</p>}
          <a className="pa-link-btn" href="https://suckhoethudo.vn/data-lookup" target="_blank" rel="noopener noreferrer">
            Mở cổng Hà Nội để đối chiếu CCHN
          </a>
        </div>
      )}

    </section>
  )
}
