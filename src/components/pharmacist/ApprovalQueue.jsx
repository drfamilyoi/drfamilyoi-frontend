import { Search, ShieldCheck } from 'lucide-react'
import {
  fmtShortDate,
  getAppName,
  getStatusMeta,
  getAppWorkplace,
  initials,
  countMissingDocs,
  getPrecheckMeta,
} from './approvalUtils'

export default function ApprovalQueue({
  visible,
  loading,
  hasLoadedApps,
  selectedId,
  onSelect,
  search,
  onSearchChange,
  readyOnly,
  onReadyOnlyChange,
}) {
  return (
    <aside className="pa-queue">
      <div className="pa-queue-search">
        <div className="search">
          <Search style={{ width: 14, height: 14 }} aria-hidden="true" />
          <input
            type="text"
            placeholder="Tìm tên hoặc nơi làm việc..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, marginTop: 6 }}>
          <input type="checkbox" checked={readyOnly} onChange={(e) => onReadyOnlyChange(e.target.checked)} />
          Chỉ hồ sơ sẵn sàng duyệt
        </label>
      </div>

      <div className="pa-queue-list">
        {loading && !hasLoadedApps ? (
          <div className="empty" style={{ minHeight: 200 }}>
            <span>Đang tải danh sách...</span>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty" style={{ minHeight: 220 }}>
            <ShieldCheck style={{ width: 32, height: 32, color: 'var(--line)' }} />
            <p style={{ fontSize: 13, color: 'var(--muted)', margin: '6px 0 0' }}>
              {search ? 'Không có kết quả phù hợp' : 'Không có hồ sơ trong mục này'}
            </p>
          </div>
        ) : (
          visible.map((app) => {
            const m = getStatusMeta(app.status)
            const name = getAppName(app)
            const workplace = getAppWorkplace(app)
            const shortDate = fmtShortDate(app.created_at || app.submittedAt)
            const isActive = selectedId === app.id

            return (
              <button
                key={app.id}
                type="button"
                className={`pa-queue-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelect(app)}
              >
                <div className="pa-queue-avatar" aria-hidden="true">
                  {initials(name)}
                </div>
                <div className="pa-queue-info">
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}>
                    {name}
                  </span>
                  <small>{workplace !== '—' ? workplace : 'Dược sĩ tự do'}</small>
                  {app.status === 'PENDING' && (
                    <small style={{ display: 'block' }}>
                      <span className={`status ${getPrecheckMeta(app.precheck_status).cls}`} style={{ fontSize: 10 }}>
                        <i aria-hidden="true"></i> {getPrecheckMeta(app.precheck_status).label}
                      </span>
                      {countMissingDocs(app) > 0 && (
                        <span style={{ color: 'var(--red)', marginLeft: 6 }}>Thiếu {countMissingDocs(app)} tệp</span>
                      )}
                    </small>
                  )}
                </div>
                <div className="pa-queue-meta-col">
                  <span className={`status ${m.cls}`} style={{ fontSize: 10 }}>
                    <i aria-hidden="true"></i> {m.label}
                  </span>
                  {shortDate && <span className="pa-queue-time">{shortDate}</span>}
                </div>
              </button>
            )
          })
        )}
      </div>
    </aside>
  )
}
