import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCcw } from 'lucide-react'
import {
  getAdminDrugs,
  getAdminReports,
  getDashboard,
  getPharmacistApplications,
  getPharmacists,
} from '../services/api'
import { vnd } from '../components/finance/finance'
import { ErrorStrip } from '../components/finance/financeUi'
import StatCard from '../components/dashboard/StatCard'
import {
  DailySeriesChart,
  PaymentMethodsChart,
  WeekdaySessionsChart,
} from '../components/dashboard/RevenueChart'
import NeedsAttentionTable from '../components/dashboard/PriorityTasks'

function fmtNumber(n) {
  if (n === null || n === undefined) return '—'
  return Number(n).toLocaleString('vi-VN')
}

function fmtGrowthShort(pct) {
  if (pct === null || pct === undefined) return '—'
  const num = Number(pct)
  if (Number.isNaN(num)) return '—'
  const sign = num >= 0 ? '+' : '−'
  return `${sign}${Math.abs(num).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`
}

function fmtUtcDate(d) {
  const dd = String(d.getUTCDate()).padStart(2, '0')
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  const yyyy = d.getUTCFullYear()
  return `${dd}/${mm}/${yyyy}`
}

function getVnPeriodMeta(dailySeries, updatedAt) {
  const refDate = updatedAt || new Date()
  const vnParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(refDate)
    .split('-')

  let year = vnParts[0] || String(refDate.getFullYear())
  let month = vnParts[1] || String(refDate.getMonth() + 1).padStart(2, '0')
  let day = vnParts[2] || String(refDate.getDate()).padStart(2, '0')

  if (Array.isArray(dailySeries) && dailySeries.length > 0) {
    const rawLast = String(dailySeries[dailySeries.length - 1]?.date || '').split('-')
    if (rawLast.length === 3) {
      year = rawLast[0]
      month = rawLast[1]
      day = rawLast[2]
    }
  }

  const start = `01/${month}/${year}`
  const end = `${day}/${month}/${year}`
  const monthNum = Number(month)

  // Tính khoảng thời gian 1 tuần hiện tại (Thứ hai -> Chủ nhật)
  const anchorUtc = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  const dow = anchorUtc.getUTCDay() // 0 = CN, 1 = T2, ..., 6 = T7
  const diffToMonday = dow === 0 ? -6 : 1 - dow
  const mondayUtc = new Date(anchorUtc)
  mondayUtc.setUTCDate(anchorUtc.getUTCDate() + diffToMonday)
  const sundayUtc = new Date(mondayUtc)
  sundayUtc.setUTCDate(mondayUtc.getUTCDate() + 6)

  const weekStart = fmtUtcDate(mondayUtc)
  const weekEnd = fmtUtcDate(sundayUtc)

  return {
    start,
    end,
    rangeLabel: `${start} – ${end}`,
    weekStart,
    weekEnd,
    weekRangeLabel: `${weekStart} – ${weekEnd}`,
    monthText: `tháng ${monthNum}/${year}`,
    monthBadge: `Tháng ${monthNum}/${year}`,
  }
}

function fmtVnHeaderDate(updatedAt) {
  const now = updatedAt || new Date()
  const datePart = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(now)
  const timePart = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now)
  return `${datePart} · Cập nhật lúc ${timePart}`
}

function extractList(res, key) {
  if (!res) return []
  if (Array.isArray(res)) return res
  if (key && Array.isArray(res[key])) return res[key]
  if (Array.isArray(res.items)) return res.items
  if (Array.isArray(res.content)) return res.content
  if (Array.isArray(res.data)) return res.data
  if (Array.isArray(res.reports)) return res.reports
  return []
}

// Cache trong bộ nhớ giúp hiển thị tức thì (0ms) khi quay lại trang Tổng quan
let cachedDashboardState = null

async function fetchQueueSources() {
  const [drugsRes, reportsRes, appsRes, pharmacistsRes] = await Promise.all([
    getAdminDrugs({ page: 1, size: 100 }).catch(() => null),
    getAdminReports({ page: 1, size: 100 }).catch(() => null),
    getPharmacistApplications({ status: 'ALL' }).catch(() => null),
    getPharmacists().catch(() => null),
  ])

  return {
    drugs: drugsRes ? extractList(drugsRes) : null,
    reports: reportsRes ? extractList(reportsRes, 'reports') : null,
    pharmacistApps: appsRes ? extractList(appsRes) : null,
    pharmacists: pharmacistsRes ? extractList(pharmacistsRes, 'data') : null,
  }
}

/**
 * Dashboard page
 * Trang tổng quan điều hành trung tâm của Admin dùng dữ liệu thật từ GET /admin/dashboard
 * và đồng bộ trạng thái việc đang chờ / quá hạn từ Dược thư, Khiếu nại, Duyệt dược sĩ.
 */
export default function Dashboard({ navigate }) {
  const [data, setData] = useState(() => cachedDashboardState?.data ?? null)
  const [queueSources, setQueueSources] = useState(
    () =>
      cachedDashboardState?.queueSources ?? {
        drugs: null,
        reports: null,
        pharmacistApps: null,
        pharmacists: null,
      }
  )
  const [loading, setLoading] = useState(() => !cachedDashboardState?.data)
  const [queueLoading, setQueueLoading] = useState(() => !cachedDashboardState?.queueSources)
  const [error, setError] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(() => cachedDashboardState?.updatedAt ?? null)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setQueueLoading(true)
    setError(null)

    const dashPromise = getDashboard()
      .then((dashRes) => {
        const now = new Date()
        setData(dashRes)
        setUpdatedAt(now)
        cachedDashboardState = {
          ...(cachedDashboardState || {}),
          data: dashRes,
          updatedAt: now,
        }
      })
      .catch((e) => {
        setError(e?.message || 'Không thể tải dữ liệu tổng quan từ máy chủ.')
      })
      .finally(() => {
        setLoading(false)
      })

    const queuePromise = fetchQueueSources()
      .then((sources) => {
        setQueueSources(sources)
        cachedDashboardState = {
          ...(cachedDashboardState || {}),
          queueSources: sources,
        }
      })
      .finally(() => {
        setQueueLoading(false)
      })

    await Promise.allSettled([dashPromise, queuePromise])
  }, [])

  useEffect(() => {
    let active = true

    getDashboard()
      .then((dashRes) => {
        if (!active) return
        const now = new Date()
        setData(dashRes)
        setUpdatedAt(now)
        setError(null)
        cachedDashboardState = {
          ...(cachedDashboardState || {}),
          data: dashRes,
          updatedAt: now,
        }
      })
      .catch((e) => {
        if (!active) return
        if (!cachedDashboardState?.data) {
          setError(e?.message || 'Không thể tải dữ liệu tổng quan từ máy chủ.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    fetchQueueSources()
      .then((sources) => {
        if (!active) return
        setQueueSources(sources)
        cachedDashboardState = {
          ...(cachedDashboardState || {}),
          queueSources: sources,
        }
      })
      .finally(() => {
        if (active) setQueueLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const cards = data?.cards || {}
  const patientsCard = cards.patients
  const pharmacistsCard = cards.pharmacists
  const sessionsCard = cards.sessions
  const revenueCard = cards.revenue

  const hasDataOrError = !loading && data === null && Boolean(error)
  const period = useMemo(
    () => getVnPeriodMeta(data?.dailySeries, updatedAt),
    [data?.dailySeries, updatedAt]
  )

  // Mô tả phụ (sub description) ngắn gọn, rõ nghĩa cho 4 thẻ số ở Hàng 1
  const patientsDetail =
    patientsCard?.newThisMonth !== undefined && patientsCard?.newThisMonth !== null
      ? `+${fmtNumber(patientsCard.newThisMonth)} đăng ký mới tháng này`
      : 'Đăng ký mới tháng này: —'

  const pharmacistsDetail =
    pharmacistsCard?.onDuty !== undefined && pharmacistsCard?.onDuty !== null
      ? `${fmtNumber(pharmacistsCard.onDuty)} dược sĩ đang trực tuyến`
      : 'Đang trực tuyến: —'

  const sessionsGrowth = fmtGrowthShort(sessionsCard?.growthPercent)
  const sessionsDetail =
    sessionsGrowth !== '—'
      ? `${sessionsGrowth} so với tháng trước`
      : 'So với tháng trước: —'

  const revenueGrowth = fmtGrowthShort(revenueCard?.growthPercent)
  const revenueDetail =
    revenueGrowth !== '—'
      ? `${revenueGrowth} so với tháng trước`
      : 'So với tháng trước: —'

  return (
    <div className="dash-page">
      {/* ── Tiêu đề trang ── */}
      <header className="page-header">
        <div>
          <h1>Tổng quan vận hành</h1>
          <p>{fmtVnHeaderDate(updatedAt)}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={loadDashboard}
            disabled={loading}
            title="Làm mới dữ liệu từ máy chủ"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" />
            <span>{loading ? 'Đang tải…' : 'Làm mới'}</span>
          </button>
          {/* TODO: Bổ sung nút "Xuất báo cáo" khi backend cung cấp API xuất báo cáo tổng quan (/admin/dashboard/export) */}
        </div>
      </header>

      {/* ── Thông báo lỗi kết nối kèm nút Thử lại ── */}
      <ErrorStrip error={error} onRetry={loadDashboard} />

      {/* ── HÀNG 1: 4 thẻ số (Bệnh nhân, Dược sĩ, Phiên tư vấn, Doanh thu) ── */}
      <section className="stats" aria-label="Các chỉ số tổng quan trong tháng">
        <StatCard
          loading={loading}
          error={hasDataOrError || (!loading && patientsCard === null)}
          label="Bệnh nhân"
          value={fmtNumber(patientsCard?.total)}
          detail={patientsDetail}
        />

        <StatCard
          loading={loading}
          error={hasDataOrError || (!loading && pharmacistsCard === null)}
          label="Dược sĩ"
          value={fmtNumber(pharmacistsCard?.total)}
          detail={pharmacistsDetail}
        />

        <StatCard
          loading={loading}
          error={hasDataOrError || (!loading && sessionsCard === null)}
          label="Phiên tư vấn"
          value={fmtNumber(sessionsCard?.total)}
          detail={sessionsDetail}
        />

        <StatCard
          loading={loading}
          error={hasDataOrError || (!loading && revenueCard === null)}
          label="Doanh thu"
          value={vnd(revenueCard?.total)}
          detail={revenueDetail}
        />
      </section>

      {/* ── HÀNG 2: Biểu đồ đường (phiên & doanh thu theo ngày) + Biểu đồ tròn (phương thức thanh toán) ── */}
      <section
        className="dashboard-grid dash-row-2"
        aria-label="Biểu đồ biến động theo ngày và phương thức thanh toán"
      >
        <article className="panel dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Phiên tư vấn và doanh thu theo ngày</h2>
              <p className="dash-panel-sub">
                Biến động số phiên và doanh thu thực thu theo ngày trong tháng
              </p>
            </div>
            {!loading && revenueCard?.total !== undefined && revenueCard?.total !== null && (
              <strong className="dash-panel-kpi">{vnd(revenueCard.total)}</strong>
            )}
          </div>
          <DailySeriesChart
            series={hasDataOrError ? null : data?.dailySeries ?? null}
            loading={loading}
            onRetry={loadDashboard}
          />
        </article>

        <article className="panel dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Phương thức thanh toán</h2>
              <p className="dash-panel-sub">Tỷ trọng giao dịch thành công theo cổng thanh toán</p>
            </div>
            <span className="dash-period-badge">{period.monthBadge}</span>
          </div>
          <PaymentMethodsChart
            methods={hasDataOrError ? null : data?.paymentMethods ?? null}
            loading={loading}
            onRetry={loadDashboard}
            monthLabel={period.monthText}
          />
        </article>
      </section>

      {/* ── HÀNG 3: Biểu đồ cột (phiên theo thứ) + Bảng Cần xử lý (Dược thư, Khiếu nại, Duyệt dược sĩ) ── */}
      <section
        className="dashboard-grid dash-row-3"
        aria-label="Phân bổ theo thứ và danh sách việc cần xử lý"
      >
        <article className="panel dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2>Phiên tư vấn theo thứ trong tuần</h2>
              <p className="dash-panel-sub">Phân bổ số phiên tư vấn từ Thứ hai đến Chủ nhật</p>
            </div>
            <span className="dash-period-badge">{period.weekRangeLabel}</span>
          </div>
          <WeekdaySessionsChart
            data={hasDataOrError ? null : data?.sessionsByWeekday ?? null}
            loading={loading}
            onRetry={loadDashboard}
            dateRangeLabel={period.weekRangeLabel}
          />
        </article>

        <NeedsAttentionTable
          queueSources={queueSources}
          fallbackNeedsAttention={data?.needsAttention ?? null}
          hasError={hasDataOrError}
          loading={queueLoading}
          onRetry={loadDashboard}
          navigate={navigate}
          refMs={updatedAt ? updatedAt.getTime() : 0}
        />
      </section>
    </div>
  )
}
