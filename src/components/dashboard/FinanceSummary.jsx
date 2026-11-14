import { useEffect, useState } from 'react'
import { getFinanceSummary } from '../../services/api'
import { vnd } from '../finance/finance'
import StatCard from './StatCard'
import { getVnYearMonthString } from './timeFilterUtils'

/**
 * Tổng kết tài chính tháng (DFOI-328 mục 7, 083 `admin_finance_summary`): hoa hồng nền tảng (đã chốt + ước tính
 * phần chưa vào bảng lương), tiền đã chuyển cho dược sĩ, tiền đã hoàn cho bệnh nhân. Lỗi thì thẻ báo lỗi, không số giả.
 */
export default function FinanceSummary() {
  const [month, setMonth] = useState(getVnYearMonthString)
  const [result, setResult] = useState({ month: null, data: null, error: false })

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
  const picker = (
    <input
      type="month"
      value={month}
      max={getVnYearMonthString()}
      onChange={(e) => e.target.value && setMonth(e.target.value)}
      aria-label="Tháng tổng kết tài chính"
      style={{ fontSize: 11, padding: '2px 4px' }}
    />
  )

  return (
    <section className="stats" aria-label="Tổng kết tài chính tháng" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
      <StatCard
        loading={loading}
        error={!loading && result.error}
        label="Hoa hồng nền tảng"
        value={vnd(s.commissionVnd)}
        detail="Đã chốt + ước tính phần chưa lập bảng lương"
        headerRight={picker}
      />
      <StatCard
        loading={loading}
        error={!loading && result.error}
        label="Đã chi trả dược sĩ"
        value={vnd(s.payoutsNetVnd)}
        detail="Thực nhận các bảng lương đã chuyển của kỳ"
      />
      <StatCard
        loading={loading}
        error={!loading && result.error}
        label="Đã hoàn tiền tư vấn"
        value={vnd(s.refundsVnd)}
        detail="Hoàn cho bệnh nhân trong tháng"
      />
    </section>
  )
}
