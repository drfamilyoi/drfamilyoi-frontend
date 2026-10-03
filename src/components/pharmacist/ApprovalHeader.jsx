import { RefreshCcw } from 'lucide-react'

export default function ApprovalHeader({ filter, onTabChange, counts, onRefresh }) {
  const tabs = [
    ['ALL', 'Tất cả', counts.ALL],
    ['PENDING', 'Chờ duyệt', counts.PENDING],
    ['CHANGES_REQUESTED', 'Cần bổ sung', counts.CHANGES_REQUESTED],
    ['APPROVED', 'Đã duyệt', counts.APPROVED],
    ['REJECTED', 'Từ chối', counts.REJECTED],
  ]

  return (
    <header className="page-header">
      <div>
        <h1>Duyệt hồ sơ dược sĩ</h1>
        <p>Thẩm định chứng chỉ hành nghề, kinh nghiệm thực tế và tài khoản thụ hưởng.</p>
      </div>
      <div className="header-actions">
        {/* Status Tabs */}
        <div className="pa-tabs">
          {tabs.map(([val, label, count]) => (
            <button
              key={val}
              type="button"
              className={`pa-tab ${filter === val ? 'active' : ''}`}
              onClick={() => onTabChange(val)}
            >
              {label}
              <span className="pa-tab-badge">{count}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn secondary"
          onClick={onRefresh}
          title="Tải lại danh sách"
        >
          <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
        </button>
      </div>
    </header>
  )
}
