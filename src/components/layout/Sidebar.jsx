import { NavLink } from 'react-router-dom'
import {
  LogOut,
  Menu,
  ShieldCheck,
} from 'lucide-react'

/**
 * Sidebar component
 * Thanh điều hướng chính của hệ thống quản trị DrFamilyOi với nhận diện thương hiệu chuẩn.
 */
export default function Sidebar({
  collapsed,
  setCollapsed,
  user,
  onLogout,
  navGroups,
  onNavigate,
}) {
  const userEmail = user?.email || 'admin@drfamilyoi.vn'
  const userInitials = userEmail.slice(0, 2).toUpperCase()

  return (
    <aside id="admin-sidebar" className="sidebar" aria-label="Thanh điều hướng chính">
      {/* Brand logo & toggle */}
      <div className="sidebar-head">
        <div className="sidebar-brand">
          <img
            src="/logo.png"
            alt="DrFamilyOi logo"
            className="sidebar-logo"
          />
          <span className="brand-name">DrFamilyOi</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
        >
          <Menu aria-hidden="true" />
        </button>
      </div>

      <div className="admin-tag">
        <ShieldCheck aria-hidden="true" /> <span>TRUNG TÂM QUẢN TRỊ</span>
      </div>

      <nav aria-label="Các phân hệ quản trị">
        {navGroups.map(([group, items]) => (
          <div className="nav-group" key={group}>
            <label>{group}</label>
            {items.map(([to, label, Icon]) => (
              <NavLink onClick={onNavigate} to={to} key={to} title={label}>
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <footer>
        <div className="admin-user">
          <span aria-hidden="true">{userInitials}</span>
          <div>
            <strong>Quản trị viên</strong>
            <small>{userEmail}</small>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="Đăng xuất khỏi hệ thống"
            onClick={onLogout}
            aria-label="Đăng xuất"
          >
            <LogOut aria-hidden="true" />
          </button>
        </div>
        <p>DrFamilyOi 1.0</p>
      </footer>
    </aside>
  )
}
