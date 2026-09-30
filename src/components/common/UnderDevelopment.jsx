import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, Sparkles } from 'lucide-react'

/**
 * UnderDevelopment component
 * Giao diện placeholder thông báo tính năng đang hoàn thiện, tránh gây nhầm lẫn với dữ liệu mẫu.
 */
export default function UnderDevelopment({
  title,
  kicker = 'HỆ THỐNG · LỘ TRÌNH',
  description = 'Phân hệ quản trị trong hệ sinh thái DrFamilyOi.',
  icon: Icon = Sparkles,
}) {
  const navigate = useNavigate()

  return (
    <>
      <header className="page-header">
        <div>
          <div className="kicker">{kicker}</div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </header>

      <section className="under-dev-panel">
        <div className="under-dev-icon-wrap" aria-hidden="true">
          <Icon />
        </div>
        <span className="under-dev-badge">Đang trong lộ trình phát triển</span>
        <h2>Hiện tại chưa phát triển tính năng</h2>
        <p>
          Phân hệ <strong>{title}</strong> hiện đang được đội ngũ kỹ thuật xây dựng và tích hợp với backend API của DrFamilyOi.
        </p>
        <p className="under-dev-hint">
          Trang sẽ tự động kết nối và hiển thị dữ liệu thực tế ngay khi endpoint API tương ứng sẵn sàng.
        </p>
        <div className="under-dev-actions">
          <button
            type="button"
            className="btn"
            onClick={() => navigate('/dashboard')}
          >
            <LayoutDashboard aria-hidden="true" /> Quay lại Dashboard
          </button>
        </div>
      </section>
    </>
  )
}
