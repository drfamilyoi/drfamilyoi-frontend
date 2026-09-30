import { useEffect, useState } from 'react'
import {
  ArrowDownToLine,
  CircleDollarSign,
  MessageSquareWarning,
  RefreshCcw,
  Stethoscope,
  UsersRound,
} from 'lucide-react'
import { getDashboardStats } from '../services/api'
import StatCard from '../components/dashboard/StatCard'
import RevenueChart from '../components/dashboard/RevenueChart'
import RecentActivity from '../components/dashboard/RecentActivity'
import PriorityTasks from '../components/dashboard/PriorityTasks'

function fmtCurrency(n) {
  if (!n && n !== 0) return '—'
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + ' tỷ₫'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'tr₫'
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'k₫'
  return n + '₫'
}

function fmtGrowth(pct) {
  if (pct === null || pct === undefined) return 'Chưa có dữ liệu kỳ trước'
  const sign = pct >= 0 ? '↑' : '↓'
  return `${sign} ${Math.abs(pct).toFixed(1)}% so với tháng trước`
}

function fmtDate() {
  const d = new Date()
  const days = [
    'Chủ nhật',
    'Thứ hai',
    'Thứ ba',
    'Thứ tư',
    'Thứ năm',
    'Thứ sáu',
    'Thứ bảy',
  ]
  return `${days[d.getDay()]}, ${String(d.getDate()).padStart(2, '0')} tháng ${String(d.getMonth() + 1).padStart(2, '0')} · Cập nhật lúc ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Fallback data dùng khi chưa kết nối backend hoặc mất mạng
const MOCK_STATS = {
  active_users: null,
  active_users_growth_pct: null,
  verified_pharmacists: null,
  gmv_current_month: null,
  gmv_growth_pct: null,
  unresolved_reports: null,
  pending_pharmacists_app: null,
  pending_withdraw_requests: null,
  pending_withdraw_amount: null,
  revenue_last_7_days: (() => {
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      days.push({ date: d.toISOString().slice(0, 10), revenue: 0 })
    }
    return days
  })(),
}

/**
 * Dashboard page
 * Trang tổng quan điều hành trung tâm của DrFamilyOi kết nối API Spring Boot localhost:8080.
 */
export default function Dashboard({ navigate }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadStats = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getDashboardStats()
      setStats(data)
    } catch (e) {
      setError('Không thể tải dữ liệu mới từ máy chủ backend.')
      setStats(MOCK_STATS)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  // Tổng doanh thu 7 ngày tính từ dữ liệu backend
  const totalRevenue7d =
    stats?.revenue_last_7_days?.reduce((s, d) => s + d.revenue, 0) ?? 0

  return (
    <>
      {/* ── Tiêu đề trang ── */}
      <header className="page-header">
        <div>
          <div className="kicker">TỔNG QUAN HỆ THỐNG</div>
          <h1>Tổng quan vận hành</h1>
          <p>{fmtDate()}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={loadStats}
            title="Làm mới dữ liệu từ backend"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
          <button type="button" className="btn secondary">
            <ArrowDownToLine aria-hidden="true" /> Xuất báo cáo
          </button>
        </div>
      </header>

      {/* ── Thông báo lỗi (nếu có) ── */}
      {error && (
        <div className="error-strip" role="alert">
          <span>⚠ {error} — Vui lòng kiểm tra kết nối API backend Spring Boot.</span>
        </div>
      )}

      {/* ── 4 Thẻ chỉ số chính (StatCards) ── */}
      <section className="stats" aria-label="Các chỉ số chính">
        <StatCard
          loading={loading}
          icon={UsersRound}
          label="Người dùng hoạt động"
          value={stats?.active_users?.toLocaleString('vi-VN') ?? '—'}
          detail={fmtGrowth(stats?.active_users_growth_pct)}
        />
        <StatCard
          loading={loading}
          icon={Stethoscope}
          label="Dược sĩ đã xác thực"
          value={stats?.verified_pharmacists?.toLocaleString('vi-VN') ?? '—'}
          detail={
            stats?.pending_pharmacists_app
              ? `${stats.pending_pharmacists_app} hồ sơ đang chờ duyệt`
              : 'Không có hồ sơ chờ'
          }
        />
        <StatCard
          loading={loading}
          icon={CircleDollarSign}
          label="GMV tháng này"
          value={fmtCurrency(stats?.gmv_current_month)}
          detail={fmtGrowth(stats?.gmv_growth_pct)}
        />
        <StatCard
          loading={loading}
          icon={MessageSquareWarning}
          label="Khiếu nại chưa xử lý"
          value={stats?.unresolved_reports?.toLocaleString('vi-VN') ?? '—'}
          detail={
            stats?.unresolved_reports > 0
              ? `${stats.unresolved_reports} yêu cầu cần giải quyết`
              : 'Không có khiếu nại tồn đọng'
          }
          danger={stats?.unresolved_reports > 0}
        />
      </section>

      {/* ── Lưới chính: Biểu đồ doanh thu + Hoạt động gần đây ── */}
      <section className="dashboard-grid">
        {/* Biểu đồ doanh thu 7 ngày */}
        <article className="panel chart-panel">
          <div className="panel-title">
            <div>
              <div className="eyebrow">DÒNG TIỀN · 7 NGÀY</div>
              <h2>Doanh thu tư vấn</h2>
            </div>
          </div>
          <div className="chart-total">
            <strong>{fmtCurrency(totalRevenue7d)}</strong>
            {totalRevenue7d > 0 && <span>7 ngày gần nhất</span>}
          </div>
          <RevenueChart data={stats?.revenue_last_7_days} loading={loading} />
        </article>

        {/* Nhật ký hoạt động gần đây */}
        <RecentActivity />
      </section>

      {/* ── Tác vụ ưu tiên ── */}
      <PriorityTasks stats={stats} navigate={navigate} />
    </>
  )
}
