import { BellRing, Menu, Search } from 'lucide-react'

function fmtCurrentDate() {
  return new Date()
    .toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    .replace(/\//g, '.')
}

/**
 * Topbar component
 * Thanh tiêu đề trên cùng chứa breadcrumb thương hiệu, tìm kiếm nhanh và thông báo.
 */
export default function Topbar({
  parentGroup = 'TỔNG QUAN',
  currentTitle = 'Dashboard',
  onToggleSidebar,
}) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-btn mobile-menu"
        onClick={onToggleSidebar}
        aria-label="Mở menu điều hướng"
      >
        <Menu aria-hidden="true" />
      </button>

      <div className="crumb" aria-label="Đường dẫn trang">
        <span>{parentGroup}</span>
        <b aria-hidden="true">/</b>
        <strong>{currentTitle}</strong>
      </div>

      <div className="top-actions">
        <div className="global-search" role="search">
          <Search aria-hidden="true" />
          <input
            type="search"
            placeholder="Tìm nhanh trong hệ thống…"
            aria-label="Tìm nhanh trong hệ thống"
          />
          <kbd>⌘ K</kbd>
        </div>

        <button
          type="button"
          className="bell"
          aria-label="3 thông báo mới chưa đọc"
        >
          <BellRing aria-hidden="true" />
          <i aria-hidden="true">3</i>
        </button>

        <span className="current-date">{fmtCurrentDate()}</span>
      </div>
    </header>
  )
}
