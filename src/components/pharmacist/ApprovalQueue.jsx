import { Search, ShieldCheck } from 'lucide-react'
import {
  fmtShortDate,
  getAppName,
  getStatusMeta,
  getAppWorkplace,
  initials,
  countMissingDocs,
  getPrecheckMeta,
  getDisplayPrecheckStatus,
} from './approvalUtils'

const STATUS_PRIORITY = { PENDING: 0, CHANGES_REQUESTED: 1, APPROVED: 2, REJECTED: 3 }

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
  // Hồ sơ cần xử lý (Chờ duyệt, Cần bổ sung) lên trước; giữ thứ tự gốc trong cùng nhóm.
  const sortedVisible = [...visible].sort(
    (a, b) => (STATUS_PRIORITY[a.status] ?? 4) - (STATUS_PRIORITY[b.status] ?? 4)
  )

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
        <label className="pa-queue-filter">
          <input type="checkbox" checked={readyOnly} onChange={(e) => onReadyOnlyChange(e.target.checked)} />
          Chỉ hồ sơ đã đạt kiểm tra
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
          sortedVisible.map((app) => {
            const m = getStatusMeta(app.status)
            const name = getAppName(app)
            const workplace = getAppWorkplace(app)
            const shortDate = fmtShortDate(app.created_at || app.submittedAt)
            const isActive = selectedId === app.id
            const missing = app.status === 'PENDING' ? countMissingDocs(app) : 0
            const precheck = app.status === 'PENDING' ? getPrecheckMeta(getDisplayPrecheckStatus(app)) : null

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
                  <strong>{name}</strong>
                  <small>{workplace !== '—' ? workplace : 'Dược sĩ tự do'}</small>
                  {precheck && (
                    <small className="pa-queue-flag">
                      {precheck.label}
                      {missing > 0 && ` · Thiếu ${missing} tệp`}
                    </small>
                  )}
                </div>
                <div className="pa-queue-meta-col">
                  <span className={`pa-dot ${m.cls}`} title={m.label} aria-label={m.label} />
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
