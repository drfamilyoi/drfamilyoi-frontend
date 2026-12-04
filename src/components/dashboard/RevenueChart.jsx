import { useEffect, useRef } from 'react'
import Chart from 'chart.js/auto'
import { formatRange, money, number, percentage } from './operationsFormat'

const GATEWAY_NAMES = {
  VNPAY: 'VNPay',
  MOMO: 'MoMo',
  ZALOPAY: 'ZaloPay',
  PAYOS: 'payOS',
}
const COLORS = ['#527b51', '#315c45', '#8a734e', '#708078', '#aaa890', '#826483']

export function OperationsSeries({ data, revenue = false }) {
  const canvas = useRef(null)
  const field = revenue ? 'amount' : 'completed'
  const format = revenue ? money : number
  const label = revenue ? 'Tổng tiền thu' : 'Phiên đã hoàn thành'

  useEffect(() => {
    const font = { family: getComputedStyle(canvas.current).fontFamily }
    const chart = new Chart(canvas.current, {
      type: revenue ? 'line' : 'bar',
      data: {
        labels: data.buckets.map((bucket) => bucket.label),
        datasets: [{
          label,
          data: data.buckets.map((bucket) => bucket[field]),
          borderColor: '#315c45',
          backgroundColor: revenue ? '#315c45' : '#527b51',
          borderWidth: revenue ? 2 : 0,
          borderRadius: revenue ? 0 : 2,
          pointRadius: 3,
          maxBarThickness: 42,
          pointHoverRadius: 5,
        }],
      },
      options: {
        locale: 'vi-VN',
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { grid: { display: false }, ticks: { font, autoSkip: true, maxRotation: 0 } },
          y: { beginAtZero: true, ticks: { font, precision: 0, callback: (value) => format(value) } },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            titleFont: font,
            bodyFont: font,
            callbacks: {
              title: ([point]) => {
                const { from, to } = data.buckets[point.dataIndex]
                return formatRange(from, to)
              },
              label: ({ raw }) => `${label}: ${format(raw)}`,
            },
          },
        },
      },
    })
    return () => chart.destroy()
  }, [data, revenue, field, format, label])

  return (
    <div className="operations-chart">
      <canvas ref={canvas} role="img" aria-label={label} />
      <div className="sr-only operations-chart-data">
        <table>
          <caption>{label} theo kỳ</caption>
          <thead><tr><th scope="col">Kỳ dữ liệu</th><th scope="col">{label}</th></tr></thead>
          <tbody>
            {data.buckets.map((bucket) => (
              <tr key={bucket.from}>
                <td>{formatRange(bucket.from, bucket.to)}</td>
                <td>{format(bucket[field])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function gatewayLabel(gateway) {
  return gateway == null ? 'Chưa xác định cổng'
    : Object.hasOwn(GATEWAY_NAMES, gateway) ? GATEWAY_NAMES[gateway] : gateway
}

export function GatewayBreakdown({ data }) {
  const canvas = useRef(null)

  useEffect(() => {
    if (!canvas.current) return
    const font = { family: getComputedStyle(canvas.current).fontFamily }
    const chart = new Chart(canvas.current, {
      type: 'doughnut',
      data: {
        labels: data.gateways.map(({ gateway }) => gatewayLabel(gateway)),
        datasets: [{
          data: data.gateways.map(({ amount }) => amount),
          backgroundColor: data.gateways.map((_, index) => COLORS[index % COLORS.length]),
          borderWidth: 2,
        }],
      },
      options: {
        cutout: '72%',
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            titleFont: font,
            bodyFont: font,
            callbacks: {
              label: ({ label, raw }) => `${label}: ${money(raw)} (${percentage(raw, data.total)})`,
            },
          },
        },
      },
    })
    return () => chart.destroy()
  }, [data])

  if (data.total === 0) return <p className="dash-block-state">Không có tiền thu trong kỳ.</p>

  return (
    <>
      <div className="operations-doughnut"><canvas ref={canvas} aria-hidden="true" /></div>
      <table className="operations-gateways">
        <thead>
          <tr><th scope="col">Cổng thanh toán</th><th scope="col">Số tiền</th><th scope="col">Tỷ trọng</th></tr>
        </thead>
        <tbody>
          {data.gateways.map(({ gateway, amount }, index) => (
            <tr key={gateway ?? ''}>
              <th scope="row">
                <span className="operations-swatch" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                {gatewayLabel(gateway)}
              </th>
              <td>{money(amount)}</td>
              <td>{percentage(amount, data.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
