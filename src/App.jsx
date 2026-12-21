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
  Lightbulb,
  MessageSquareWarning,
  Percent,
  PillBottle,
  ShoppingBag,
  ShieldCheck,
  Stethoscope,
  UsersRound,
  WalletCards,
} from 'lucide-react'
import './App.css'
import { supabase } from './services/supabase'
import Sentry from './sentry.js'

// ── Components & Pages ──────────────────────────────────────────
import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import UnderDevelopment from './components/common/UnderDevelopment'
import ErrorBoundary from './components/common/ErrorBoundary'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import PharmacistApproval from './pages/PharmacistApproval'
import PharmacistManagement from './pages/PharmacistManagement'
import UserManagement from './pages/UserManagement'
import DailyHealthTips from './pages/DailyHealthTips'
import Payments from './pages/Payments'
import Payouts from './pages/Payouts'
import ConsultationPricing from './pages/ConsultationPricing'
import ReportManagement from './pages/ReportManagement'
import DrugManagement from './pages/DrugManagement'
import BroadcastNotification from './pages/BroadcastNotification'
import InviteLanding from './pages/InviteLanding'
import PharmacyManagement from './pages/PharmacyManagement'
import OrderManagement from './pages/OrderManagement'

// ── Cấu hình danh mục điều hướng ────────────────────────────────
const navGroups = [
  ['TỔNG QUAN', [
    ['/dashboard', 'Tổng quan', LayoutDashboard],
  ]],
  ['CON NGƯỜI', [
    ['/users', 'Người dùng', UsersRound],
    ['/pharmacists/approval', 'Duyệt dược sĩ', ShieldCheck],
    ['/pharmacists/suspension', 'Quản lý dược sĩ', Stethoscope],
  ]],
  ['TÀI CHÍNH', [
    ['/payments', 'Thanh toán', CreditCard],
    ['/payouts', 'Chi trả dược sĩ', WalletCards],
    ['/pricing', 'Phí & hoa hồng', Percent],
  ]],
  ['AI & DỮ LIỆU', [
    ['/drugs', 'Dược thư', BookOpen],
  ]],
  ['NỘI DUNG', [
    ['/health-tips', 'Mẹo sức khỏe', Lightbulb],
  ]],
  ['VẬN HÀNH', [
    ['/pharmacies', 'Nhà thuốc', PillBottle],
    ['/orders', 'Đơn thuốc', ShoppingBag],
    ['/tickets', 'Khiếu nại', MessageSquareWarning],
    ['/broadcast', 'Thông báo', BellRing],
  ]],
]

// ── Shell Layout (Sidebar + Topbar + Content Area) ──────────────
function Shell({ user, onLogout }) {
  const [collapsed, setCollapsed] = useState(false)
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(false)
  const location = useLocation()
  const onDashboard = location.pathname === '/dashboard'
  const navigate = useNavigate()

  // Tìm tab cha (parentGroup) và tab con (currentTitle) của trang hiện tại
  let parentGroup = 'TỔNG QUAN'
  let currentTitle = 'Tổng quan'
  for (const [groupName, items] of navGroups) {
    const found = items.find((x) => x[0] === location.pathname)
    if (found) {
      parentGroup = groupName
      currentTitle = found[1]
      break
    }
  }

  return (
    <div className={[
      'app',
      collapsed && 'collapsed',
      onDashboard && 'dashboard-shell',
      onDashboard && dashboardMenuOpen && 'dashboard-menu-open',
    ].filter(Boolean).join(' ')}>
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        user={user}
        onLogout={onLogout}
        navGroups={navGroups}
        onNavigate={() => setDashboardMenuOpen(false)}
      />
      {onDashboard && dashboardMenuOpen && (
        <button className="dashboard-menu-backdrop" type="button"
          aria-label="Đóng menu điều hướng" onClick={() => setDashboardMenuOpen(false)} />
      )}

      <section className="workspace">
        <Topbar
          parentGroup={onDashboard ? undefined : parentGroup}
          currentTitle={currentTitle}
          onToggleSidebar={onDashboard
            ? () => setDashboardMenuOpen((open) => !open)
            : () => setCollapsed((value) => !value)}
          mobileMenuOpen={onDashboard ? dashboardMenuOpen : undefined}
        />

        <main className="content">
          <Routes>
            <Route path="/dashboard" element={<Dashboard navigate={navigate} />} />
            <Route path="/users" element={<UserManagement />} />
            <Route
              path="/pharmacists/approval"
              element={<PharmacistApproval />}
            />
            <Route
              path="/pharmacists/suspension"
              element={<PharmacistManagement />}
            />
            <Route path="/pharmacies" element={<PharmacyManagement />} />
            <Route path="/orders" element={<OrderManagement />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/payouts" element={<Payouts />} />
            <Route path="/pricing" element={<ConsultationPricing />} />
            <Route
              path="/ai/rag"
              element={
                <UnderDevelopment
                  title="Kho tri thức AI (RAG)"
                  scopeNote="Bản demo chưa có thao tác cập nhật và duyệt tài liệu AI qua web."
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
                  scopeNote="Bản demo chưa có thao tác chỉnh sửa, phát hành và khôi phục cấu hình AI qua web."
                  description="Điều chỉnh mô hình suy luận và nguyên tắc phản hồi an toàn y khoa."
                  icon={Bot}
                />
              }
            />
            <Route path="/tickets" element={<ReportManagement />} />
            <Route
              path="/drugs"
              element={
                <ErrorBoundary>
                  <DrugManagement />
                </ErrorBoundary>
              }
            />
            <Route path="/health-tips" element={<DailyHealthTips />} />
            <Route path="/broadcast" element={<BroadcastNotification />} />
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
          Sentry.setUser({ id: session.user.id, role: 'ADMIN' })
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
            Sentry.setUser({ id: session.user.id, role: 'ADMIN' })
          }
        }
      } else if (event === 'SIGNED_OUT') {
        sessionStorage.removeItem('drfamilyoi-token')
        sessionStorage.removeItem('drfamilyoi-admin')
        sessionStorage.removeItem('drfamilyoi-user')
        setUser(null)
        setLogged(false)
        Sentry.setUser(null)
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
        <Route path="/invite/:token" element={<InviteLanding />} />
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
