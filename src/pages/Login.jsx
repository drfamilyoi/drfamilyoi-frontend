import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { supabase } from '../services/supabase'
import { useToast } from '../hooks/useToast'

// ── Helper giải mã payload JWT an toàn ──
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

/**
 * Login page component
 * Trang đăng nhập quản trị viên DrFamilyOi kết nối Supabase Auth và xác thực quyền ADMIN từ Auth Hook.
 */
export default function Login({ onLogin }) {
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Basic Security Validation
    if (!email || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Định dạng email không hợp lệ.')
      return
    }

    if (password.length < 6) {
      setError('Mật khẩu phải chứa ít nhất 6 ký tự.')
      return
    }

    setLoading(true)

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (authError) {
        if (authError.message?.toLowerCase().includes('invalid login credentials')) {
          throw new Error('Email hoặc mật khẩu không chính xác.')
        }
        throw new Error(authError.message || 'Đăng nhập không thành công.')
      }

      if (!data?.session) {
        throw new Error('Không nhận được phiên đăng nhập từ máy chủ.')
      }

      // Backend Auth Hook tự động nhúng role vào app_metadata hoặc JWT payload
      const token = data.session.access_token
      const payload = parseJwt(token)
      const role =
        payload?.app_metadata?.role ||
        data.user?.app_metadata?.role ||
        payload?.role

      if (role !== 'ADMIN' && role !== 'admin') {
        await supabase.auth.signOut()
        throw new Error(
          'Tài khoản này không có quyền truy cập hệ thống Quản trị viên (Admin).'
        )
      }

      const userData = {
        email: data.user.email,
        role: role || 'ADMIN',
      }

      sessionStorage.setItem('drfamilyoi-token', token)
      sessionStorage.setItem('drfamilyoi-admin', 'yes')
      sessionStorage.setItem('drfamilyoi-user', JSON.stringify(userData))

      onLogin?.(userData)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Đã xảy ra lỗi trong quá trình xác thực.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login">
      {/* Banner bên trái: Hình ảnh gia đình ấm áp + Thiết kế kính mờ tinh tế */}
      <section className="login-art" aria-label="Giới thiệu nền tảng DrFamilyOi">
        <img
          src="/login-banner.png"
          alt="Gia đình DrFamilyOi"
          className="login-art-bg"
        />
        <div className="login-art-overlay" aria-hidden="true" />

        <div className="login-art-top">
          <div className="login-logo-pill">
            <img
              src="/logo.png"
              alt="Logo DrFamilyOi"
              className="login-logo-img"
            />
            <div className="login-logo-text">
              <span className="login-brand">DrFamilyOi</span>
              <small>Hệ thống Quản trị Y tế</small>
            </div>
          </div>
        </div>

        <div className="login-editorial-card">
          <div className="editorial-pill">NỀN TẢNG Y TẾ GIA ĐÌNH TOÀN DIỆN</div>
          <h1>
            Vận hành an toàn.
            <br />
            Chăm sóc trọn vẹn.
          </h1>
          <p>
            Kết nối liền mạch Bệnh nhân, Người nhà và Dược sĩ chuyên môn với sự
            đồng hành của công nghệ y tế tiên tiến và an tâm tuyệt đối.
          </p>
          <div className="login-trust-badges">
            <div className="trust-badge">
              <ShieldCheck aria-hidden="true" />
              <span>Bảo mật y tế</span>
            </div>
            <div className="trust-badge">
              <Sparkles aria-hidden="true" />
              <span>Trợ lý AI chuyên sâu</span>
            </div>
          </div>
        </div>

        <div className="login-art-footer">
          <small>
            <LockKeyhole aria-hidden="true" /> Phiên bản 1.0 · Trung tâm Quản trị
            DrFamilyOi
          </small>
        </div>
      </section>

      {/* Form đăng nhập bên phải */}
      <section className="login-side">
        <form onSubmit={handleSubmit} noValidate>
          <div className="kicker">HỆ THỐNG QUẢN TRỊ NỘI BỘ</div>
          <h2>Đăng nhập quản trị</h2>
          <p>Sử dụng tài khoản Quản trị viên DrFamilyOi để tiếp tục.</p>

          {error && (
            <div className="login-error" role="alert">
              <AlertTriangle aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <label>
            Email quản trị
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@drfamilyoi.vn"
              required
              autoComplete="username"
            />
          </label>

          <label>
            Mật khẩu
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </label>

          <div className="remember">
            <label>
              <input type="checkbox" defaultChecked /> Ghi nhớ đăng nhập
            </label>
            <button
              type="button"
              onClick={() =>
                toast.info(
                  'Vui lòng liên hệ bộ phận IT Quản trị DrFamilyOi để thiết lập lại mật khẩu.'
                )
              }
            >
              Quên mật khẩu?
            </button>
          </div>

          <button
            type="submit"
            className="btn submit"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? 'Đang xác thực…' : 'Đăng nhập'}
            <span aria-hidden="true">→</span>
          </button>

          <small>
            <LockKeyhole aria-hidden="true" /> Xác thực qua Supabase Auth · Mã
            hóa và bảo mật chuẩn y tế.
          </small>
        </form>
      </section>
    </main>
  )
}
