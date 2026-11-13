import { AlertCircle, CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { fmtDate, getPrecheckMeta } from './approvalUtils'

const ICON = { PASSED: CheckCircle2, NEEDS_REVIEW: AlertCircle, FAILED: XCircle }
const COLOR = { PASSED: '#39713b', NEEDS_REVIEW: '#b45309', FAILED: 'var(--red)' }
const CELL = { padding: '6px 4px', wordBreak: 'break-word' }

// DFOI-336: kết quả kiểm tra tự động — từng mục, giá trị đối chiếu ↔ giá trị đọc được.
export default function PrecheckPanel({ app, rechecking, onRecheck, acknowledged, onAcknowledge }) {
  const skipped = app.status !== 'PENDING' && !['PASSED', 'NEEDS_REVIEW', 'FAILED'].includes(app.precheck_status)
  const meta = skipped ? { ...getPrecheckMeta(app.precheck_status), label: 'Chưa kiểm tra' } : getPrecheckMeta(app.precheck_status)
  const MetaIcon = meta.Icon
  const checks = app.precheck_detail?.checks || []
  const done = ['PASSED', 'NEEDS_REVIEW', 'FAILED'].includes(app.precheck_status)

  return (
    <div className="pa-docs-section">
      <div className="pa-box-title" style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <MetaIcon style={{ width: 15, height: 15 }} />
        <span>Kiểm tra tự động</span>
        <span className={`status ${meta.cls}`} style={{ fontSize: 10 }}>
          <i aria-hidden="true"></i> {meta.label}
        </span>
        {app.status === 'PENDING' && (
          <button
            type="button"
            className="btn secondary"
            style={{ marginLeft: 'auto', height: 28, fontSize: 11, padding: '4px 8px' }}
            disabled={rechecking}
            onClick={onRecheck}
          >
            <RefreshCw style={{ width: 12, height: 12 }} /> {rechecking ? 'Đang kiểm tra…' : 'Chạy lại'}
          </button>
        )}
      </div>

      {!done ? (
        <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>
          {skipped
            ? 'Hồ sơ này không qua kiểm tra tự động.'
            : 'Hệ thống đang kiểm tra hồ sơ này (thường dưới 1 phút). Bấm “Chạy lại” để kiểm ngay.'}
        </p>
      ) : (
        <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ color: 'var(--muted)', textAlign: 'left' }}>
              <th style={CELL}>Mục</th>
              <th style={CELL}>Đối chiếu</th>
              <th style={CELL}>Đọc được</th>
              <th style={CELL}>Kết quả</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => {
              const Icon = ICON[c.status] || AlertCircle
              return (
                <tr key={c.key} style={{ borderTop: '1px solid var(--line)', verticalAlign: 'top' }}>
                  <td style={{ ...CELL, fontWeight: 500 }}>{c.label}</td>
                  <td style={CELL}>{c.entered || '—'}</td>
                  <td style={CELL}>{c.extracted || '—'}</td>
                  <td style={{ ...CELL, color: COLOR[c.status] }}>
                    <Icon style={{ width: 13, height: 13, verticalAlign: -2 }} /> {c.reason || 'Đạt'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {app.precheck_at && (
        <small style={{ color: 'var(--muted)' }}>Kiểm lúc {fmtDate(app.precheck_at)}</small>
      )}

      {app.status === 'PENDING' && app.precheck_status === 'NEEDS_REVIEW' && (
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, marginTop: 8 }}>
          <input type="checkbox" checked={acknowledged} onChange={(e) => onAcknowledge(e.target.checked)} />
          Tôi đã tự đối chiếu các mục “Cần xem tay” (vd tra số CCHN trên trang Cục Quản lý Dược).
        </label>
      )}
    </div>
  )
}
