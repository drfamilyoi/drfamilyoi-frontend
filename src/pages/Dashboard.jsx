import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCcw } from 'lucide-react'
import {
  getAdminDrugs,
  getAdminReports,
  getDashboard,
  getDashboardRevenue,
  getDashboardSessions,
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
import {
  formatGrowthBadge,
  formatVnDisplayDate,
  getVnTodayString,
  getVnYearMonthString,
  getVnYearString,
} from '../components/dashboard/timeFilterUtils'
import NeedsAttentionTable from '../components/dashboard/PriorityTasks'
import FinanceSummary from '../components/dashboard/FinanceSummary'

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

function getToneStyle(tone) {
  if (tone === 'positive') {
    return {
      backgroundColor: '#edf7ee',
      color: '#1a591d',
      borderColor: '#c8e6c9',
    }
  }
  if (tone === 'negative') {
    return {
      backgroundColor: '#fef2f2',
      color: '#991b1b',
      borderColor: '#fecaca',
    }
  }
  return {
    backgroundColor: 'var(--pale)',
    color: 'var(--forest)',
    borderColor: 'var(--line)',
  }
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

  // Time filter states cho Phiên tư vấn (day | week | month | year) & Doanh thu (month | year)
  const todayVn = useMemo(() => getVnTodayString(), [])
  const currentYearMonth = useMemo(() => getVnYearMonthString(), [])
  const currentYear = useMemo(() => getVnYearString(), [])

  const [sessionGranularity, setSessionGranularity] = useState('day')
  const [sessionAnchor, setSessionAnchor] = useState(() => getVnTodayString())
  const [sessionsFiltered, setSessionsFiltered] = useState(null)
  const [sessionsFilterLoading, setSessionsFilterLoading] = useState(false)

  const [revenueGranularity, setRevenueGranularity] = useState('month')
  const [revenueAnchor, setRevenueAnchor] = useState(() => getVnYearMonthString())
  const [revenueFiltered, setRevenueFiltered] = useState(null)
  const [revenueFilterLoading, setRevenueFilterLoading] = useState(false)

  // Chuẩn hóa và bảo đảm anchor luôn hợp lệ YYYY-MM-DD theo quy định GET /admin/dashboard/sessions
  const cleanSessionAnchor = useMemo(() => {
    let a = sessionAnchor
    if (!a || typeof a !== 'string') return todayVn
    // Định dạng YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(a)) {
      return a > todayVn ? todayVn : a
    }
    // Định dạng YYYY-MM
    if (/^\d{4}-\d{2}$/.test(a)) {
      const clamped = a > currentYearMonth ? currentYearMonth : a
      return clamped === currentYearMonth ? todayVn : `${clamped}-01`
    }
    // Định dạng YYYY
    if (/^\d{4}$/.test(a)) {
      const clamped = a > currentYear ? currentYear : a
      return clamped === currentYear ? todayVn : `${clamped}-12-31`
    }
    return todayVn
  }, [sessionAnchor, todayVn, currentYearMonth, currentYear])

  // Chuẩn hóa anchor doanh thu (month -> YYYY-MM, year -> YYYY) theo GET /admin/dashboard/revenue
  const cleanRevenueAnchor = useMemo(() => {
    if (revenueGranularity === 'year') {
      const y = revenueAnchor?.slice(0, 4) || currentYear
      return y > currentYear ? currentYear : y
    }
    const ym = revenueAnchor?.slice(0, 7) || currentYearMonth
    return ym > currentYearMonth ? currentYearMonth : ym
  }, [revenueAnchor, revenueGranularity, currentYear, currentYearMonth])

  const handleSessionGranularityChange = useCallback((newGranularity) => {
    setSessionGranularity(newGranularity)
  }, [])

  const handleRevenueGranularityChange = useCallback(
    (newGranularity) => {
      setRevenueGranularity(newGranularity)
      if (newGranularity === 'year') {
        const y = revenueAnchor?.slice(0, 4) || currentYear
        setRevenueAnchor(y > currentYear ? currentYear : y)
      } else {
        const y = revenueAnchor?.slice(0, 4) || currentYear
        if (y === currentYear) {
          setRevenueAnchor(currentYearMonth)
        } else if (y < currentYear) {
          setRevenueAnchor(`${y}-12`)
        } else {
          setRevenueAnchor(currentYearMonth)
        }
      }
    },
    [revenueAnchor, currentYear, currentYearMonth]
  )

  // Gọi độc lập GET /admin/dashboard/sessions khi đổi bộ lọc phiên tư vấn
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (!active) return
      setSessionsFilterLoading(true)
      getDashboardSessions({
        granularity: sessionGranularity,
        anchor: cleanSessionAnchor,
      })
        .then((res) => {
          if (!active) return
          if (res && Array.isArray(res.buckets)) {
            setSessionsFiltered(res)
          }
        })
        .catch(() => {
          if (!active) return
          setSessionsFiltered(null)
        })
        .finally(() => {
          if (active) setSessionsFilterLoading(false)
        })
    })
    return () => {
      active = false
    }
  }, [sessionGranularity, cleanSessionAnchor])

  // Gọi độc lập GET /admin/dashboard/revenue khi đổi bộ lọc doanh thu
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (!active) return
      setRevenueFilterLoading(true)
      getDashboardRevenue({
        granularity: revenueGranularity,
        anchor: cleanRevenueAnchor,
      })
        .then((res) => {
          if (!active) return
          if (res && Array.isArray(res.buckets)) {
            setRevenueFiltered(res)
          }
        })
        .catch(() => {
          if (!active) return
          setRevenueFiltered(null)
        })
        .finally(() => {
          if (active) setRevenueFilterLoading(false)
        })
    })
    return () => {
      active = false
    }
  }, [revenueGranularity, cleanRevenueAnchor])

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

  const activeSessionsTotal = sessionsFiltered?.total ?? sessionsCard?.total
  const activeSessionsGrowth = fmtGrowthShort(
    sessionsFiltered ? sessionsFiltered.growthPercent : sessionsCard?.growthPercent
  )
  const sessionsDetail =
    activeSessionsGrowth !== '—'
      ? `${activeSessionsGrowth} so với kỳ trước`
      : sessionsFiltered?.previousTotal !== undefined
      ? `Kỳ trước: ${fmtNumber(sessionsFiltered.previousTotal)} phiên`
      : 'So với tháng trước: —'

  const activeRevenueTotal = revenueFiltered?.total ?? revenueCard?.total
  const activeRevenueGrowth = fmtGrowthShort(
    revenueFiltered ? revenueFiltered.growthPercent : revenueCard?.growthPercent
  )
  const revenueDetail =
    activeRevenueGrowth !== '—'
      ? `${activeRevenueGrowth} so với kỳ trước`
      : revenueFiltered?.previousTotal !== undefined
      ? `Kỳ trước: ${vnd(revenueFiltered.previousTotal)}`
      : 'So với tháng trước: —'

  const sessionsGrowthMeta = useMemo(() => {
    return formatGrowthBadge(
      sessionsFiltered ? sessionsFiltered.growthPercent : sessionsCard?.growthPercent
    )
  }, [sessionsFiltered, sessionsCard?.growthPercent])

  const revenueGrowthMeta = useMemo(() => {
    return formatGrowthBadge(
      revenueFiltered ? revenueFiltered.growthPercent : revenueCard?.growthPercent
    )
  }, [revenueFiltered, revenueCard?.growthPercent])

  // Dữ liệu cho biểu đồ Doanh thu (Hàng 2): ĐỘC LẬP HOÀN TOÀN, chỉ phụ thuộc vào revenueFiltered
  const revenueChartSeries = useMemo(() => {
    if (Array.isArray(revenueFiltered?.buckets) && revenueFiltered.buckets.length > 0) {
      return revenueFiltered.buckets.map((b) => ({
        date: b.start,
        start: b.start,
        label: b.label,
        fullLabel: b.label,
        revenue: Number(b.total || 0),
        platform: Number(b.platform || 0),
        subscription: Number(b.subscription || 0),
        consultationGross: Number(b.consultationGross || 0),
        consultationCommission: Number(b.consultationCommission || 0),
      }))
    }

    return Array.isArray(data?.dailySeries) ? data.dailySeries : null
  }, [data?.dailySeries, revenueFiltered])

  const yearOptions = useMemo(() => {
    const y = Number(currentYear) || new Date().getFullYear()
    return Array.from({ length: 5 }).map((_, i) => String(y - i))
  }, [currentYear])

  const monthOptions = useMemo(() => {
    const options = []
    const now = new Date()
    const curY = Number(currentYear) || now.getFullYear()
    const curM = Number(currentYearMonth.split('-')[1]) || now.getMonth() + 1

    for (let i = 0; i < 24; i++) {
      let m = curM - i
      let y = curY
      while (m <= 0) {
        m += 12
        y -= 1
      }
      const mm = String(m).padStart(2, '0')
      options.push({
        value: `${y}-${mm}`,
        label: `Tháng ${m}/${y}`,
      })
    }
    return options
  }, [currentYear, currentYearMonth])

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
          loading={loading && !sessionsFiltered}
          error={hasDataOrError || (!loading && sessionsCard === null && !sessionsFiltered)}
          label="Phiên tư vấn"
          value={fmtNumber(activeSessionsTotal)}
          detail={sessionsDetail}
        />

        <StatCard
          loading={loading && !revenueFiltered}
          error={hasDataOrError || (!loading && revenueCard === null && !revenueFiltered)}
          label="Doanh thu"
          value={vnd(activeRevenueTotal)}
          detail={revenueDetail}
        />
      </section>

      <FinanceSummary />

      {/* ── HÀNG 2: Biểu đồ đường (phiên & doanh thu) + Biểu đồ tròn (phương thức thanh toán) ── */}
      <section
        className="dashboard-grid dash-row-2"
        aria-label="Biểu đồ biến động doanh thu và phương thức thanh toán"
      >
        <article className="panel dash-panel">
          <div className="dash-panel-head" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2>Phiên tư vấn và doanh thu</h2>
              <p className="dash-panel-sub">
                Biến động số phiên và doanh thu thực thu theo kỳ
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div className="dash-seg-control" role="tablist" aria-label="Chọn kỳ doanh thu">
                {[
                  { key: 'month', label: 'Tháng', tip: 'Xem doanh thu theo từng tháng (cửa sổ 12 tháng gần nhất)' },
                  { key: 'year', label: 'Năm', tip: 'Xem doanh thu theo từng năm (cửa sổ 5 năm gần nhất)' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    title={opt.tip}
                    aria-selected={revenueGranularity === opt.key}
                    className={`dash-seg-btn ${revenueGranularity === opt.key ? 'active' : ''}`}
                    onClick={() => handleRevenueGranularityChange(opt.key)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="dash-anchor-picker">
                {revenueGranularity === 'month' ? (
                  <select
                    value={cleanRevenueAnchor}
                    title="Chọn tháng mốc kết thúc cửa sổ 12 tháng (tối đa tháng hiện tại)"
                    onChange={(e) => {
                      const v = e.target.value
                      if (v && v <= currentYearMonth) setRevenueAnchor(v)
                    }}
                    aria-label="Chọn tháng mốc doanh thu"
                  >
                    {monthOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={cleanRevenueAnchor}
                    title="Chọn năm mốc kết thúc cửa sổ 5 năm (tối đa năm hiện tại)"
                    onChange={(e) => {
                      const v = e.target.value
                      if (v && v <= currentYear) setRevenueAnchor(v)
                    }}
                    aria-label="Chọn năm mốc doanh thu"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        Năm {y}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {!loading && activeRevenueTotal !== undefined && activeRevenueTotal !== null && (
                <strong
                  className="dash-panel-kpi"
                  title={`Tổng doanh thu trong cửa sổ (${revenueGranularity === 'year' ? '5 năm' : '12 tháng'})`}
                >
                  {vnd(activeRevenueTotal)}
                </strong>
              )}
            </div>
          </div>

          <DailySeriesChart
            series={hasDataOrError && !revenueChartSeries ? null : revenueChartSeries ?? null}
            loading={loading && !revenueChartSeries && revenueFilterLoading}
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

      {/* ── HÀNG 3: Biểu đồ cột (phiên tư vấn) + Bảng Cần xử lý (Dược thư, Khiếu nại, Duyệt dược sĩ) ── */}
      <section
        className="dashboard-grid dash-row-3"
        aria-label="Phân bổ phiên tư vấn và danh sách việc cần xử lý"
      >
        <article className="panel dash-panel">
          <div className="dash-panel-head" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h2>Phiên tư vấn theo kỳ</h2>
              <p className="dash-panel-sub">Phân bổ số phiên tư vấn theo cửa sổ thời gian</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <div className="dash-seg-control" role="tablist" aria-label="Chọn kỳ phiên tư vấn">
                {[
                  { key: 'day', label: 'Ngày', tip: 'Xem phiên tư vấn theo từng ngày (cửa sổ 30 ngày gần nhất)' },
                  { key: 'week', label: 'Tuần', tip: 'Xem phiên tư vấn theo từng tuần (cửa sổ 12 tuần, Thứ 2 đến Chủ nhật)' },
                  { key: 'month', label: 'Tháng', tip: 'Xem phiên tư vấn theo từng tháng (cửa sổ 12 tháng gần nhất)' },
                  { key: 'year', label: 'Năm', tip: 'Xem phiên tư vấn theo từng năm (cửa sổ 5 năm gần nhất)' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    title={opt.tip}
                    aria-selected={sessionGranularity === opt.key}
                    className={`dash-seg-btn ${sessionGranularity === opt.key ? 'active' : ''}`}
                    onClick={() => handleSessionGranularityChange(opt.key)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="dash-anchor-picker">
                {sessionGranularity === 'day' || sessionGranularity === 'week' ? (
                  <input
                    type="date"
                    value={cleanSessionAnchor}
                    max={todayVn}
                    title={`Chọn ngày mốc kết thúc cửa sổ ${
                      sessionGranularity === 'week' ? '12 tuần' : '30 ngày'
                    } (tối đa hôm nay)`}
                    onChange={(e) => {
                      const v = e.target.value
                      if (v && v <= todayVn) setSessionAnchor(v)
                    }}
                    aria-label="Chọn ngày mốc phiên tư vấn"
                  />
                ) : sessionGranularity === 'month' ? (
                  <select
                    value={cleanSessionAnchor.slice(0, 7) || currentYearMonth}
                    title="Chọn tháng mốc kết thúc cửa sổ 12 tháng (tối đa tháng hiện tại)"
                    onChange={(e) => {
                      const v = e.target.value
                      if (v && v <= currentYearMonth) {
                        setSessionAnchor(v === currentYearMonth ? todayVn : `${v}-01`)
                      }
                    }}
                    aria-label="Chọn tháng mốc phiên tư vấn"
                  >
                    {monthOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={cleanSessionAnchor.slice(0, 4) || currentYear}
                    title="Chọn năm mốc kết thúc cửa sổ 5 năm (tối đa năm hiện tại)"
                    onChange={(e) => {
                      const y = e.target.value
                      if (y && y <= currentYear) {
                        setSessionAnchor(y === currentYear ? todayVn : `${y}-12-31`)
                      }
                    }}
                    aria-label="Chọn năm mốc phiên tư vấn"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        Năm {y}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          <WeekdaySessionsChart
            data={
              sessionsFiltered?.buckets && sessionsFiltered.buckets.length > 0
                ? sessionsFiltered.buckets
                : hasDataOrError
                ? null
                : data?.sessionsByWeekday ?? null
            }
            loading={loading && !sessionsFiltered && sessionsFilterLoading}
            onRetry={loadDashboard}
            dateRangeLabel={
              sessionsFiltered?.from && sessionsFiltered?.to
                ? `${formatVnDisplayDate(sessionsFiltered.from)} – ${formatVnDisplayDate(sessionsFiltered.to)}`
                : period.weekRangeLabel
            }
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
