import { BellRing, Menu, Search } from 'lucide-react'

function fmtCurrentDate(operations) {
  const date = new Date()
    .toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Ho_Chi_Minh',
    })
  return operations ? date : date.replace(/\//g, '.')
}

/**
 * Topbar component
 * Thanh tiêu đề trên cùng chứa breadcrumb thương hiệu, tìm kiếm nhanh và thông báo.
 */
export default function Topbar({
  parentGroup,
  currentTitle = 'Tổng quan',
  onToggleSidebar,
  mobileMenuOpen,
  unreadCount = 0,
}) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-btn mobile-menu"
        onClick={onToggleSidebar}
        aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
        aria-expanded={mobileMenuOpen}
        aria-controls={mobileMenuOpen === undefined ? undefined : 'admin-sidebar'}
      >
        <Menu aria-hidden="true" />
      </button>

      <div className="crumb" aria-label="Đường dẫn trang">
        {parentGroup && (
          <>
            <span>{parentGroup}</span>
            <b aria-hidden="true">/</b>
          </>
        )}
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
          aria-label={unreadCount ? `${unreadCount} thông báo mới` : 'Thông báo'}
        >
          <BellRing aria-hidden="true" />
          {unreadCount > 0 && <i aria-hidden="true">{unreadCount}</i>}
        </button>

        <span className="current-date">{fmtCurrentDate(mobileMenuOpen !== undefined)}</span>
      </div>
    </header>
  )
}
