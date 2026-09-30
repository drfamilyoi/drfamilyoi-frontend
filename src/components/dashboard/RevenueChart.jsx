import { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)

function fmtCurrency(n) {
  if (!n && n !== 0) return '—'
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + ' tỷ₫'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'tr₫'
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'k₫'
  return n + '₫'
}

function fmtBarLabel(dateStr) {
  const d = new Date(dateStr)
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
  return days[d.getDay()]
}

/**
 * RevenueChart component
 * Biểu đồ cột thể hiện biến động doanh thu 7 ngày gần nhất sử dụng Chart.js.
 */
export default function RevenueChart({ data, loading }) {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)

  useEffect(() => {
    if (!data || loading || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')

    if (chartRef.current) {
      chartRef.current.destroy()
    }

    const labels = data.map((d) => fmtBarLabel(d.date))
    const values = data.map((d) => d.revenue)
    const allZero = values.every((v) => v === 0)

    // Cột cuối cùng (hôm nay) màu đỏ accent thương hiệu, các cột trước màu xanh rừng
    const bgColors = values.map((_, i) =>
      i === data.length - 1 ? '#c01813' : '#1a391a'
    )

    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: bgColors,
            hoverBackgroundColor: values.map((_, i) =>
              i === data.length - 1 ? '#d62822' : '#285329'
            ),
            borderWidth: 0,
            borderRadius: 2,
            barPercentage: 0.52,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex
                const originalDate = data[idx]?.date
                return originalDate ? `Ngày ${originalDate}` : items[0]?.label
              },
              label: (ctx) => ` Doanh thu: ${fmtCurrency(ctx.parsed.y)}`,
            },
            backgroundColor: '#1a391a',
            titleColor: '#b4d1b1',
            bodyColor: '#ffffff',
            padding: 10,
            cornerRadius: 4,
            borderColor: '#285329',
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#6b746a',
              font: { size: 10, family: "'Inter', sans-serif", weight: '500' },
            },
            border: { display: false },
          },
          y: {
            grid: { color: '#eef2ee', lineWidth: 1 },
            suggestedMax: allZero ? 100 : undefined,
            ticks: {
              color: '#6b746a',
              font: { size: 9, family: "'Inter', sans-serif" },
              callback: (v) => fmtCurrency(v),
              maxTicksLimit: 5,
            },
            border: { display: false },
          },
        },
      },
    })

    return () => {
      chartRef.current?.destroy()
    }
  }, [data, loading])

  if (loading) {
    return (
      <div className="chart-skeleton" aria-label="Đang dựng biểu đồ">
        <span />
      </div>
    )
  }

  return (
    <div className="chart-canvas-wrap">
      <canvas ref={canvasRef} />
    </div>
  )
}
