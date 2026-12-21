import { useEffect, useMemo, useState } from 'react'
import { getFinanceSummary } from '../../services/api'
import { vnd } from '../finance/finance'
import StatCard from './StatCard'
import { getVnYearMonthString } from './timeFilterUtils'

/**
 * Tổng kết tài chính tháng (DFOI-328 mục 7, 083 `admin_finance_summary`): hoa hồng nền tảng (đã chốt + ước tính
 * phần chưa vào bảng lương), tiền đã chuyển cho dược sĩ, tiền đã hoàn cho bệnh nhân. Lỗi thì thẻ báo lỗi, không số giả.
 */
export default function FinanceSummary() {
  const currentYearMonth = useMemo(() => getVnYearMonthString(), [])
  const [month, setMonth] = useState(currentYearMonth)
  const [result, setResult] = useState({ month: null, data: null, error: false })

  const monthOptions = useMemo(() => {
    const options = []
    const [curYStr, curMStr] = String(currentYearMonth || '').split('-')
    const now = new Date()
    const curY = Number(curYStr) || now.getFullYear()
    const curM = Number(curMStr) || now.getMonth() + 1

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
        label: `Tháng ${mm}/${y}`,
      })
    }
    return options
  }, [currentYearMonth])

  useEffect(() => {
    let live = true
    getFinanceSummary(month)
      .then((data) => live && setResult({ month, data, error: false }))
      .catch(() => live && setResult({ month, data: null, error: true }))
    return () => {
      live = false
    }
  }, [month])

  const loading = result.month !== month
  const s = result.data || {}

  const [selYear, selMonth] = String(month || '').split('-')
  const monthNum = Number(selMonth)
  const monthText =
    selYear && monthNum ? `tháng ${monthNum}/${selYear}` : 'tháng này'

  const picker = (
    <div className="dash-anchor-picker">
      <select
        value={month}
        onChange={(e) => e.target.value && setMonth(e.target.value)}
        aria-label="Tháng tổng kết tài chính"
        title="Chọn tháng tổng kết tài chính"
      >
        {monthOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <section
      className="stats"
      aria-label="Tổng kết tài chính tháng"
      style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
    >
      <StatCard
        loading={loading}
        error={!loading && result.error}
        label="Hoa hồng nền tảng"
        value={vnd(s.commissionVnd)}
        detail={`Đã chốt và ước tính chưa lập bảng lương ${monthText}`}
        headerRight={picker}
      />
      <StatCard
        loading={loading}
        error={!loading && result.error}
        label="Đã chi trả dược sĩ"
        value={vnd(s.payoutsNetVnd)}
        detail={`Thực nhận các bảng lương đã chuyển của ${monthText}`}
      />
      <StatCard
        loading={loading}
        error={!loading && result.error}
        label="Đã hoàn tiền tư vấn"
        value={vnd(s.refundsVnd)}
        detail={`Hoàn cho bệnh nhân trong ${monthText}`}
      />
    </section>
  )
}
