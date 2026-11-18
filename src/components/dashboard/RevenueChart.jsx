import { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'
import { vnd } from '../finance/finance'
import { formatVnMonthLabel } from './timeFilterUtils'

Chart.register(...registerables)

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  )
}

function fmtShortDate(iso) {
  if (!iso || typeof iso !== 'string') return '—'
  const parts = iso.slice(0, 10).split('-')
  if (parts.length !== 3) return iso
  return `${parts[2]}/${parts[1]}`
}

function fmtFullDate(iso) {
  if (!iso || typeof iso !== 'string') return '—'
  const parts = iso.slice(0, 10).split('-')
  if (parts.length !== 3) return iso
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

function fmtCompactVnd(n) {
  const v = Number(n || 0)
  if (v === 0) return '0₫'
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tỷ`
  if (v >= 1_000_000) return `${(v / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`
  if (v >= 1_000) return `${(v / 1_000).toLocaleString('vi-VN', { maximumFractionDigits: 0 })}k`
  return `${v.toLocaleString('vi-VN')}₫`
}

/**
 * DailySeriesChart (RevenueChart.jsx)
 * Biểu đồ đường kép thể hiện số phiên tư vấn (sessions) và doanh thu (revenue) theo ngày trong tháng.
 */
export function DailySeriesChart({ series, loading, onRetry, granularity = 'month' }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  const styleVersion = 'dashed-line-v1'

  const isError = !loading && series === null
  const isEmpty =
    !loading &&
    Array.isArray(series) &&
    (series.length === 0 ||
      series.every((d) => Number(d?.sessions || 0) === 0 && Number(d?.revenue || 0) === 0))

  useEffect(() => {
    if (loading || isError || isEmpty || !Array.isArray(series) || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')

    if (chartRef.current) {
      chartRef.current.destroy()
    }

    const labels = series.map((d) => {
      if (granularity === 'month') {
        return formatVnMonthLabel(d.label || d.date || d.start)
      }
      return formatVnMonthLabel(d.label || fmtShortDate(d.date))
    })
    const hasRevenueSeries = series.some((d) => d.revenue !== null && d.revenue !== undefined)
    const hasPlatformSeries = series.some(
      (d) => d.platform !== null && d.platform !== undefined && Number(d.platform) > 0
    )
    const hasSessionsSeries = series.some(
      (d) => d.sessions !== null && d.sessions !== undefined && Number(d.sessions) > 0
    )

    const revenueData = series.map((d) => Number(d.revenue || 0))
    const secondLineData = hasSessionsSeries
      ? series.map((d) => Number(d.sessions || 0))
      : series.map((d) => Number(d.platform || 0))
    const secondLineLabel = hasSessionsSeries ? 'Phiên tư vấn' : 'Thực nhận nền tảng'
    const animDuration = prefersReducedMotion() ? 0 : 240

    const datasets = []
    if (hasRevenueSeries) {
      datasets.push({
        label: 'Doanh thu (VNĐ)',
        data: revenueData,
        yAxisID: 'yRevenue',
        borderColor: '#1a391a',
        backgroundColor: '#1a391a',
        borderWidth: 2,
        pointRadius: 2.5,
        pointHoverRadius: 4.5,
        tension: 0.25,
      })
    }

    if (hasSessionsSeries || hasPlatformSeries) {
      datasets.push({
        label: secondLineLabel,
        data: secondLineData,
        yAxisID: hasSessionsSeries ? 'ySessions' : 'yRevenue',
        borderColor: '#5c8a5e',
        backgroundColor: '#5c8a5e',
        borderDash: [4, 3],
        borderWidth: 2,
        pointRadius: 2.5,
        pointHoverRadius: 4.5,
        tension: 0.25,
      })
    }

    const scales = {
      x: {
        grid: { display: false },
        ticks: {
          color: '#6b746a',
          maxTicksLimit: 12,
          font: { size: 11, family: "'Be Vietnam Pro', 'Plus Jakarta Sans', sans-serif" },
        },
        border: { color: '#d8ddd6' },
      },
    }

    if (hasRevenueSeries || hasPlatformSeries) {
      scales.yRevenue = {
        type: 'linear',
        position: 'left',
        beginAtZero: true,
        grid: { color: '#eef1ee' },
        ticks: {
          color: '#1a391a',
          maxTicksLimit: 5,
          font: { size: 11, family: "'Be Vietnam Pro', 'Plus Jakarta Sans', sans-serif" },
          callback: (v) => fmtCompactVnd(v),
        },
        border: { display: false },
      }
    }

    if (hasSessionsSeries && hasRevenueSeries) {
      scales.ySessions = {
        type: 'linear',
        position: 'right',
        beginAtZero: true,
        grid: { drawOnChartArea: false },
        ticks: {
          color: '#4c754d',
          maxTicksLimit: 5,
          precision: 0,
          font: { size: 11, family: "'Be Vietnam Pro', 'Plus Jakarta Sans', sans-serif" },
          callback: (v) => `${v}`,
        },
        border: { display: false },
      }
    }

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: animDuration },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            align: 'end',
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              color: '#182018',
              font: { size: 12, family: "'Be Vietnam Pro', 'Plus Jakarta Sans', sans-serif" },
            },
          },
          tooltip: {
            backgroundColor: '#1a391a',
            titleColor: '#e8eee7',
            bodyColor: '#ffffff',
            padding: 10,
            cornerRadius: 4,
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex
                const item = series[idx]
                if (granularity === 'month') {
                  return formatVnMonthLabel(item?.fullLabel || item?.label || item?.date || item?.start)
                }
                return formatVnMonthLabel(item?.fullLabel || fmtFullDate(item?.date || item?.start))
              },
              label: (context) => {
                const idx = context.dataIndex
                const item = series[idx]
                if (context.datasetIndex === 0) {
                  const lines = [` Doanh thu: ${vnd(context.parsed.y)}`]
                  if (item?.subscription !== undefined && item?.consultationGross !== undefined) {
                    lines.push(
                      `   · Gói: ${vnd(item.subscription)} | Tư vấn: ${vnd(item.consultationGross)}`
                    )
                  }
                  return lines
                }
                if (hasSessionsSeries) {
                  const lines = [
                    ` Phiên tư vấn: ${Number(context.parsed.y || 0).toLocaleString('vi-VN')} phiên`,
                  ]
                  if (item?.completed !== undefined && item?.completed !== null) {
                    lines.push(
                      `   · Hoàn thành: ${item.completed ?? 0} | Đang diễn ra: ${item.active ?? 0} | Hủy/Hết hạn: ${(item.cancelled ?? 0) + (item.expired ?? 0)}`
                    )
                  }
                  return lines
                }
                return [` Thực nhận nền tảng: ${vnd(context.parsed.y)}`]
              },
            },
          },
        },
        scales,
      },
    })

    return () => {
      chartRef.current?.destroy()
    }
  }, [series, loading, isError, isEmpty, styleVersion, granularity])

  if (loading) {
    return <div className="chart-skeleton dash-chart-box" aria-label="Đang tải biểu đồ theo ngày" />
  }

  if (isError) {
    return (
      <div className="dash-block-state dash-block-error" role="alert">
        <p>Không tải được dữ liệu biểu đồ theo ngày.</p>
        {onRetry && (
          <button type="button" className="btn secondary" onClick={onRetry}>
            Thử lại
          </button>
        )}
      </div>
    )
  }

  if (isEmpty) {
    return (
      <div className="dash-block-state">
        <p>Chưa có phiên tư vấn hoặc doanh thu phát sinh trong tháng này.</p>
      </div>
    )
  }

  const totalSessions = series.reduce((acc, d) => acc + Number(d.sessions || 0), 0)
  const totalRev = series.reduce((acc, d) => acc + Number(d.revenue || 0), 0)
  const summaryText = `Biểu đồ đường theo ngày từ ${fmtFullDate(series[0]?.date)} đến ${fmtFullDate(
    series[series.length - 1]?.date
  )}: tổng ${totalSessions.toLocaleString('vi-VN')} phiên tư vấn và ${vnd(totalRev)} doanh thu.`

  return (
    <div className="dash-chart-box">
      <p className="sr-only">{summaryText}</p>
      <canvas ref={canvasRef} role="img" aria-label={summaryText} />
    </div>
  )
}

const METHOD_NAMES = {
  VNPAY: 'VNPay',
  MOMO: 'MoMo',
  PAYOS: 'PayOS (VietQR)',
  VIETQR: 'VietQR',
  BANK_TRANSFER: 'Chuyển khoản',
  WALLET: 'Ví nội bộ',
  UNKNOWN: 'Khác',
}

const PIE_PALETTE = ['#1a391a', '#39713b', '#6d9b6f', '#9fc0a0', '#c4d8c5']

function computeMethodPercentages(items, totalAmount, totalCount) {
  if (!Array.isArray(items) || items.length === 0) return []
  if (items.length === 1) return ['100']

  const rawPcts = items.map((m) => {
    const amt = Number(m?.amount || 0)
    const cnt = Number(m?.count || 0)
    if (totalAmount > 0) return (amt / totalAmount) * 100
    if (totalCount > 0) return (cnt / totalCount) * 100
    return 0
  })

  // Tính theo đơn vị 0.1% (tổng = 1000). Mỗi cổng có phát sinh đều tối thiểu 0.1% (1 đơn vị)
  // và không cổng nào hiển thị 100% khi có từ 2 cổng trở lên.
  const tenths = rawPcts.map((p) => (p > 0 ? Math.max(1, Math.round(p * 10)) : 0))
  let diff = 1000 - tenths.reduce((a, b) => a + b, 0)

  let guard = 0
  while (diff !== 0 && guard < 1000) {
    guard++
    if (diff < 0) {
      let maxIdx = -1
      for (let i = 0; i < tenths.length; i++) {
        if (tenths[i] > 1 && (maxIdx === -1 || tenths[i] > tenths[maxIdx])) {
          maxIdx = i
        }
      }
      if (maxIdx === -1) break
      tenths[maxIdx] -= 1
      diff += 1
    } else {
      let bestIdx = 0
      let bestRem = -Infinity
      for (let i = 0; i < tenths.length; i++) {
        const rem = rawPcts[i] * 10 - tenths[i]
        if (rem > bestRem) {
          bestRem = rem
          bestIdx = i
        }
      }
      tenths[bestIdx] += 1
      diff -= 1
    }
  }

  return tenths.map((t) => (t / 10).toFixed(1))
}

/**
 * PaymentMethodsChart
 * Biểu đồ tròn (doughnut) thể hiện tỷ trọng phương thức thanh toán theo cổng thanh toán.
 */
export function PaymentMethodsChart({ methods, loading, onRetry, monthLabel }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  const isError = !loading && methods === null
  const validMethods = Array.isArray(methods)
    ? methods.filter((m) => Number(m?.amount || 0) > 0 || (Number(m?.amount || 0) === 0 && Number(m?.count || 0) > 0))
    : []
  const hasPositiveAmount = validMethods.some((m) => Number(m?.amount || 0) > 0)
  const displayMethods = hasPositiveAmount
    ? validMethods.filter((m) => Number(m?.amount || 0) > 0)
    : validMethods

  const totalCount = displayMethods.reduce((sum, m) => sum + Number(m?.count || 0), 0)
  const totalAmount = displayMethods.reduce((sum, m) => sum + Number(m?.amount || 0), 0)
  const pctList = computeMethodPercentages(displayMethods, totalAmount, totalCount)

  const isEmpty =
    !loading &&
    Array.isArray(methods) &&
    (displayMethods.length === 0 || (totalCount === 0 && totalAmount === 0))

  useEffect(() => {
    if (loading || isError || isEmpty || displayMethods.length === 0 || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')

    if (chartRef.current) {
      chartRef.current.destroy()
    }

    const labels = displayMethods.map((m) => METHOD_NAMES[m.method] || m.method || 'Khác')
    const sliceValues = displayMethods.map((m) =>
      totalAmount > 0 ? Number(m.amount || 0) : Number(m.count || 0)
    )
    const bgColors = displayMethods.map((_, idx) => PIE_PALETTE[idx % PIE_PALETTE.length])
    const animDuration = prefersReducedMotion() ? 0 : 240

    chartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: sliceValues,
            backgroundColor: bgColors,
            borderColor: '#ffffff',
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        animation: { duration: animDuration },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1a391a',
            titleColor: '#e8eee7',
            bodyColor: '#ffffff',
            padding: 10,
            cornerRadius: 4,
            callbacks: {
              title: (items) => {
                const name = items[0]?.label || 'Phương thức'
                return monthLabel ? `${name} (${monthLabel})` : name
              },
              label: (context) => {
                const idx = context.dataIndex
                const item = displayMethods[idx]
                const amount = Number(item?.amount || 0)
                const pct = pctList[idx] || '0.0'
                return ` ${vnd(amount)} (${pct}%)`
              },
            },
          },
        },
      },
    })

    return () => {
      chartRef.current?.destroy()
    }
  }, [displayMethods, pctList, loading, isError, isEmpty, totalCount, totalAmount, monthLabel])

  if (loading) {
    return <div className="chart-skeleton dash-chart-box" aria-label="Đang tải biểu đồ phương thức thanh toán" />
  }

  if (isError) {
    return (
      <div className="dash-block-state dash-block-error" role="alert">
        <p>Không tải được phương thức thanh toán.</p>
        {onRetry && (
          <button type="button" className="btn secondary" onClick={onRetry}>
            Thử lại
          </button>
        )}
      </div>
    )
  }

  if (isEmpty) {
    return (
      <div className="dash-block-state">
        <p>
          Chưa có giao dịch thanh toán thành công trong {monthLabel || 'kỳ này'}.
        </p>
      </div>
    )
  }

  const summaryText = `Biểu đồ phương thức thanh toán trong ${monthLabel || 'kỳ này'} (${vnd(totalAmount)}): ${displayMethods
    .map((m, idx) => {
      const name = METHOD_NAMES[m.method] || m.method
      const amount = Number(m.amount || 0)
      const pct = pctList[idx] || '0.0'
      return `${name} ${vnd(amount)} (${pct}%)`
    })
    .join(', ')}.`

  return (
    <div className="dash-pie-layout">
      <p className="sr-only">{summaryText}</p>
      <div className="dash-pie-canvas">
        <canvas ref={canvasRef} role="img" aria-label={summaryText} />
      </div>
      <ul className="dash-pie-legend" aria-label="Chú giải phương thức thanh toán">
        {displayMethods.map((m, idx) => {
          const name = METHOD_NAMES[m.method] || m.method || 'Khác'
          const amount = Number(m.amount || 0)
          const pct = pctList[idx] || '0.0'
          const color = PIE_PALETTE[idx % PIE_PALETTE.length]
          return (
            <li key={m.method || idx} className="dash-pie-legend-item">
              <span className="dash-pie-dot" style={{ backgroundColor: color }} aria-hidden="true" />
              <div className="dash-pie-meta">
                <div className="dash-pie-row">
                  <strong>{name}</strong>
                  <span>{pct}%</span>
                </div>
                <small>{vnd(amount)}</small>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * WeekdaySessionsChart
 * Biểu đồ cột thể hiện số phiên tư vấn theo thứ trong tuần (T2 - CN) kèm khoảng ngày cụ thể.
 */
export function WeekdaySessionsChart({ data, loading, onRetry, dateRangeLabel, granularity = 'week' }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  const isError = !loading && data === null
  const isEmpty =
    !loading &&
    Array.isArray(data) &&
    (data.length === 0 ||
      data.every((d) => Number(d?.sessions ?? d?.total ?? d?.completed ?? 0) === 0))

  useEffect(() => {
    if (loading || isError || isEmpty || !Array.isArray(data) || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')

    if (chartRef.current) {
      chartRef.current.destroy()
    }

    const labels = data.map((d) => {
      if (granularity === 'month') {
        return formatVnMonthLabel(d.label || d.start || d.weekday)
      }
      return formatVnMonthLabel(d.label || d.weekday)
    })
    const values = data.map((d) => Number(d.total ?? d.sessions ?? d.completed ?? 0))
    const animDuration = prefersReducedMotion() ? 0 : 240

    const weekdayFullNames = {
      T2: 'Thứ hai (T2)',
      T3: 'Thứ ba (T3)',
      T4: 'Thứ tư (T4)',
      T5: 'Thứ năm (T5)',
      T6: 'Thứ sáu (T6)',
      T7: 'Thứ bảy (T7)',
      CN: 'Chủ nhật (CN)',
    }

    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Số phiên tư vấn',
            data: values,
            backgroundColor: '#1a391a',
            hoverBackgroundColor: '#285329',
            borderRadius: 3,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: animDuration },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1a391a',
            titleColor: '#e8eee7',
            bodyColor: '#ffffff',
            padding: 10,
            cornerRadius: 4,
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex
                const item = data[idx]
                const raw = item?.label || item?.weekday || items[0]?.label
                if (granularity === 'month') {
                  return formatVnMonthLabel(raw || item?.start)
                }
                const name =
                  weekdayFullNames[raw] ||
                  (item?.start
                    ? `${formatVnMonthLabel(raw)} (${fmtFullDate(item.start)})`
                    : formatVnMonthLabel(raw))
                return dateRangeLabel ? `${name} · ${dateRangeLabel}` : name
              },
              label: (context) => {
                const idx = context.dataIndex
                const item = data[idx]
                const total = Number(context.parsed.y || 0)
                if (item?.completed !== undefined && item?.completed !== null) {
                  return [
                    ` Tổng số phiên: ${total.toLocaleString('vi-VN')} phiên`,
                    `   · Hoàn thành: ${item.completed ?? 0} | Đang diễn ra: ${item.active ?? 0}`,
                    `   · Đã hủy: ${item.cancelled ?? 0} | Hết hạn: ${item.expired ?? 0}`,
                  ]
                }
                return ` Số phiên tư vấn: ${total.toLocaleString('vi-VN')} phiên`
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#182018',
              autoSkip: true,
              maxTicksLimit: 12,
              font: { size: 11.5, family: "'Be Vietnam Pro', 'Plus Jakarta Sans', sans-serif", weight: '500' },
            },
            border: { color: '#d8ddd6' },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#eef1ee' },
            ticks: {
              color: '#6b746a',
              precision: 0,
              maxTicksLimit: 5,
              font: { size: 11, family: "'Be Vietnam Pro', 'Plus Jakarta Sans', sans-serif" },
            },
            border: { display: false },
          },
        },
      },
    })

    return () => {
      chartRef.current?.destroy()
    }
  }, [data, loading, isError, isEmpty, dateRangeLabel, granularity])

  if (loading) {
    return <div className="chart-skeleton dash-chart-box" aria-label="Đang tải biểu đồ phiên theo thứ" />
  }

  if (isError) {
    return (
      <div className="dash-block-state dash-block-error" role="alert">
        <p>Không tải được dữ liệu phiên tư vấn theo thứ.</p>
        {onRetry && (
          <button type="button" className="btn secondary" onClick={onRetry}>
            Thử lại
          </button>
        )}
      </div>
    )
  }

  if (isEmpty) {
    return (
      <div className="dash-block-state">
        <p>
          Chưa có phiên tư vấn nào trong khoảng {dateRangeLabel || 'tháng này'} để phân bổ theo thứ.
        </p>
      </div>
    )
  }

  const summaryText = `Biểu đồ cột số phiên tư vấn (${dateRangeLabel || 'trong kỳ'}): ${data
    .map((d) => `${d.label || d.weekday} (${d.total ?? d.sessions ?? 0} phiên)`)
    .join(', ')}.`

  return (
    <div className="dash-chart-box">
      <p className="sr-only">{summaryText}</p>
      <canvas ref={canvasRef} role="img" aria-label={summaryText} />
    </div>
  )
}

export default DailySeriesChart

