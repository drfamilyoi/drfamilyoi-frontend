import { useState, useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import {
  BellRing,
  BookOpen,
  Bot,
  CreditCard,
  Database,
  LayoutDashboard,
  MessageSquareWarning,
  ShieldCheck,
  Stethoscope,
  UsersRound,
  WalletCards,
} from 'lucide-react'
import './App.css'
import { supabase } from './services/supabase'

// ── Components & Pages ──────────────────────────────────────────
import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import UnderDevelopment from './components/common/UnderDevelopment'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import PharmacistApproval from './pages/PharmacistApproval'

// ── Cấu hình danh mục điều hướng ────────────────────────────────
const navGroups = [
  ['TỔNG QUAN', [
    ['/dashboard', 'Dashboard', LayoutDashboard],
  ]],
  ['CON NGƯỜI', [
    ['/users', 'Người dùng', UsersRound],
    ['/pharmacists/approval', 'Duyệt dược sĩ', ShieldCheck],
    ['/pharmacists/suspension', 'Quản lý dược sĩ', Stethoscope],
  ]],
  ['TÀI CHÍNH', [
    ['/payments', 'Thanh toán', CreditCard],
    ['/withdrawals', 'Duyệt rút tiền', WalletCards],
  ]],
  ['AI & DỮ LIỆU', [
    ['/ai/rag', 'Kho tri thức AI', Database],
    ['/ai/config', 'Cấu hình AI', Bot],
    ['/drugs', 'Dược thư', BookOpen],
  ]],
  ['VẬN HÀNH', [
    ['/tickets', 'Khiếu nại', MessageSquareWarning],
    ['/broadcast', 'Thông báo', BellRing],
  ]],
]

// ── Shell Layout (Sidebar + Topbar + Content Area) ──────────────
function Shell({ user, onLogout }) {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  // Tìm tên hiển thị của trang hiện tại từ navGroups
  const currentItem = navGroups
    .flatMap((x) => x[1])
    .find((x) => x[0] === location.pathname)
  const currentTitle = currentItem ? currentItem[1] : 'Dashboard'

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        user={user}
        onLogout={onLogout}
        navGroups={navGroups}
      />

      <section className="workspace">
        <Topbar
          currentTitle={currentTitle}
          onToggleSidebar={() => setCollapsed((v) => !v)}
        />

        <main className="content">
          <Routes>
            <Route path="/dashboard" element={<Dashboard navigate={navigate} />} />
            <Route
              path="/users"
              element={
                <UnderDevelopment
                  title="Quản lý người dùng"
                  kicker="HỆ SINH THÁI · NGƯỜI DÙNG"
                  description="Quản lý tài khoản Bệnh nhân và Người nhà trong hệ sinh thái DrFamilyOi."
                  icon={UsersRound}
                />
              }
            />
            <Route
              path="/pharmacists/approval"
              element={<PharmacistApproval />}
            />
            <Route
              path="/pharmacists/suspension"
              element={
                <UnderDevelopment
                  title="Quản lý dược sĩ"
                  kicker="GIÁM SÁT · HÀNH NGHỀ"
                  description="Theo dõi hiệu suất và trạng thái hành nghề của Dược sĩ DrFamilyOi."
                  icon={Stethoscope}
                />
              }
            />
            <Route
              path="/payments"
              element={
                <UnderDevelopment
                  title="Quản lý thanh toán"
                  kicker="TÀI CHÍNH · ĐỐI SOÁT"
                  description="Đối soát toàn bộ giao dịch giữa Bệnh nhân, Người nhà và Dược sĩ."
                  icon={CreditCard}
                />
              }
            />
            <Route
              path="/withdrawals"
              element={
                <UnderDevelopment
                  title="Duyệt rút tiền"
                  kicker="VÍ ĐIỆN TỬ · RÚT TIỀN"
                  description="Kiểm tra số dư và phê duyệt giao dịch rút tiền của Dược sĩ."
                  icon={WalletCards}
                />
              }
            />
            <Route
              path="/ai/rag"
              element={
                <UnderDevelopment
                  title="Kho tri thức AI (RAG)"
                  kicker="TRÍ TUỆ NHÂN TẠO · RAG"
                  description="Quản lý tài liệu nền cho trợ lý AI và cảnh báo tương tác thuốc."
                  icon={Database}
                />
              }
            />
            <Route
              path="/ai/config"
              element={
                <UnderDevelopment
                  title="Cấu hình AI"
                  kicker="MÔ HÌNH · CẤU HÌNH"
                  description="Điều chỉnh mô hình suy luận và nguyên tắc phản hồi an toàn y khoa."
                  icon={Bot}
                />
              }
            />
            <Route
              path="/tickets"
              element={
                <UnderDevelopment
                  title="Khiếu nại & Hỗ trợ"
                  kicker="CHĂM SÓC KHÁCH HÀNG"
                  description="Tiếp nhận, phân loại và phản hồi yêu cầu khiếu nại từ người dùng."
                  icon={MessageSquareWarning}
                />
              }
            />
            <Route
              path="/drugs"
              element={
                <UnderDevelopment
                  title="Dược thư quốc gia"
                  kicker="CƠ SỞ DỮ LIỆU Y TẾ"
                  description="Quản lý cơ sở dữ liệu chuyên luận thuốc và hoạt chất."
                  icon={BookOpen}
                />
              }
            />
            <Route
              path="/broadcast"
              element={
                <UnderDevelopment
                  title="Gửi thông báo hệ thống"
                  kicker="TRUYỀN THÔNG NỘI BỘ"
                  description="Phát thông báo đẩy (FCM) đến Bệnh nhân, Người nhà hoặc Dược sĩ."
                  icon={BellRing}
                />
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </section>
    </div>
  )
}

// ── Root App Component ──────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('drfamilyoi-user'))
    } catch {
      return null
    }
  })
  const [logged, setLogged] = useState(
    () => sessionStorage.getItem('drfamilyoi-admin') === 'yes'
  )

function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

  useEffect(() => {
    // Kiểm tra session Supabase khi khởi chạy ứng dụng
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        const payload = parseJwt(session.access_token)
        const role =
          payload?.app_metadata?.role ||
          session.user?.app_metadata?.role ||
          payload?.role ||
          session.user?.user_metadata?.role
        if (role === 'ADMIN' || role === 'admin') {
          sessionStorage.setItem('drfamilyoi-token', session.access_token)
          sessionStorage.setItem('drfamilyoi-admin', 'yes')
          const u = { email: session.user.email, role }
          sessionStorage.setItem('drfamilyoi-user', JSON.stringify(u))
          setUser(u)
          setLogged(true)
        }
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (session?.access_token) {
          sessionStorage.setItem('drfamilyoi-token', session.access_token)
          const payload = parseJwt(session.access_token)
          const role =
            payload?.app_metadata?.role ||
            session.user?.app_metadata?.role ||
            payload?.role ||
            session.user?.user_metadata?.role
          if (role === 'ADMIN' || role === 'admin') {
            sessionStorage.setItem('drfamilyoi-admin', 'yes')
            const u = { email: session.user.email, role }
            sessionStorage.setItem('drfamilyoi-user', JSON.stringify(u))
            setUser(u)
            setLogged(true)
          }
        }
      } else if (event === 'SIGNED_OUT') {
        sessionStorage.removeItem('drfamilyoi-token')
        sessionStorage.removeItem('drfamilyoi-admin')
        sessionStorage.removeItem('drfamilyoi-user')
        setUser(null)
        setLogged(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleLogin = (userData) => {
    setUser(userData)
    setLogged(true)
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.warn('Sign out error:', err)
    }
    sessionStorage.removeItem('drfamilyoi-token')
    sessionStorage.removeItem('drfamilyoi-admin')
    sessionStorage.removeItem('drfamilyoi-user')
    setUser(null)
    setLogged(false)
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            logged ? <Navigate to="/dashboard" replace /> : <Login onLogin={handleLogin} />
          }
        />
        <Route
          path="/*"
          element={
            logged ? (
              <Shell user={user} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
