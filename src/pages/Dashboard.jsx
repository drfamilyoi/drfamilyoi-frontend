import { useReducer, useState } from 'react'
import { Banknote, MessagesSquare, RefreshCcw, ShieldCheck, Users } from 'lucide-react'
import './Dashboard.css'
import {
  getOperationsConsultationTypes,
  getOperationsRevenue,
  getOperationsSessions,
  getOperationsSnapshot,
} from '../services/api'
import { ErrorStrip } from '../components/finance/financeUi'
import { GatewayBreakdown, OperationsSeries } from '../components/dashboard/RevenueChart'
import PriorityTasks from '../components/dashboard/PriorityTasks'
import OperationsLoading from '../components/dashboard/OperationsLoading'
import { formatDate, formatTime, money, number, periodText } from '../components/dashboard/operationsFormat'
import { getVnTodayString } from '../components/dashboard/timeFilterUtils'
import { OperationsPeriodError } from '../components/dashboard/operationsPeriod'
import useOperationsResource from '../components/dashboard/useOperationsResource'

const PERIODS = { day: 'Ngày', week: 'Tuần', month: 'Tháng', year: 'Năm', all: 'Tất cả' }
const SERIES_GROUPING = { day: 'ngày', week: 'tuần', month: 'ngày', year: 'tháng', all: 'năm' }
const REVENUE_TOTAL_TITLES = { month: 'Tổng tiền thu tháng', year: 'Tổng tiền thu năm', all: 'Tổng tiền thu lũy kế' }
const SESSION_MODES = ['day', 'week', 'month', 'year', 'all']
const REVENUE_MODES = ['month', 'year', 'all']

function usePeriod(initialMode) {
  const [filter, setFilter] = useState({ granularity: initialMode, anchors: {}, version: 0 })
  function select(granularity, anchor, sameMode = false) {
    setFilter((previous) => {
      if (sameMode && previous.granularity !== granularity) return previous
      return {
        granularity,
        anchors: anchor ? { ...previous.anchors, [granularity]: anchor } : previous.anchors,
        version: previous.version + 1,
      }
    })
  }
  return [{
    params: { granularity: filter.granularity, anchor: filter.anchors[filter.granularity] },
    version: filter.version,
  }, select]
}

function lastDayOfMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function padDatePart(part) {
  return String(part).padStart(2, '0')
}

function DateControls({ granularity, anchor, onChange, today }) {
  const [currentYear, currentMonth, currentDay] = today.split('-').map(Number)
  const [year, month = currentMonth, day = currentDay] = (anchor ?? today).split('-').map(Number)
  const lastMonth = year === currentYear ? currentMonth : 12
  const lastDay = year === currentYear && month === currentMonth
    ? currentDay
    : lastDayOfMonth(year, month)
  const includeDay = granularity === 'day' || granularity === 'week'
  const includeMonth = granularity !== 'year'

  function pick(nextYear, nextMonth, nextDay) {
    const sameYear = nextYear === currentYear
    const validMonth = Math.min(nextMonth, sameYear ? currentMonth : 12)
    const monthText = `${nextYear}-${padDatePart(validMonth)}`
    if (granularity === 'year') onChange(String(nextYear))
    else if (granularity === 'month') onChange(monthText)
    else {
      const maxDay = sameYear && validMonth === currentMonth
        ? currentDay
        : lastDayOfMonth(nextYear, validMonth)
      onChange(`${monthText}-${padDatePart(Math.min(nextDay, maxDay))}`)
    }
  }

  const label = {
    day: 'Ngày kết thúc',
    week: 'Ngày thuộc tuần kết thúc',
    month: 'Tháng xem báo cáo',
    year: 'Năm xem báo cáo',
  }[granularity]

  return (
    <div className="operations-anchor" role="group" aria-label={label}>
      {includeDay && (
        <select aria-label="Ngày" value={day} onChange={(event) => pick(year, month, Number(event.target.value))}>
          {Array.from({ length: lastDay }, (_, index) => index + 1).map((value) => (
            <option key={value} value={value}>Ngày {padDatePart(value)}</option>
          ))}
        </select>
      )}
      {includeMonth && (
        <select aria-label="Tháng" value={month} onChange={(event) => pick(year, Number(event.target.value), day)}>
          {Array.from({ length: lastMonth }, (_, index) => index + 1).map((value) => (
            <option key={value} value={value}>Tháng {value}</option>
          ))}
        </select>
      )}
      <select aria-label={includeMonth ? 'Năm' : label} value={year} onChange={(event) => pick(Number(event.target.value), month, day)}>
        {Array.from({ length: currentYear - 1899 }, (_, index) => currentYear - index).map((value) => (
          <option key={value} value={value}>Năm {value}</option>
        ))}
      </select>
    </div>
  )
}

function PeriodControls({ filter, select, modes, label, today, className = '' }) {
  const { granularity, anchor } = filter.params
  return (
    <div className={`operations-filter ${className}`}>
      <div className="dash-seg-control" role="group" aria-label={label}>
        {modes.map((mode) => (
          <button
            type="button"
            key={mode}
            className={`dash-seg-btn ${mode === granularity ? 'active' : ''}`}
            aria-pressed={mode === granularity}
            onClick={() => { if (mode !== granularity) select(mode) }}
          >
            {PERIODS[mode]}
          </button>
        ))}
      </div>
      {granularity !== 'all' && (
        <DateControls
          granularity={granularity}
          anchor={anchor}
          onChange={(value) => select(granularity, value, true)}
          today={today}
        />
      )}
    </div>
  )
}

function PeriodFilter(props) {
  return <PeriodControls {...props} modes={REVENUE_MODES} className="operations-period-filter" />
}

function Stat({ label, icon: Icon, subtitle, value, loading, detail, warning = false, controls, children, className = '' }) {
  return (
    <article className={`panel operations-stat ${className}`}>
      {controls && <div className="operations-stat-controls">{controls}</div>}
      <div className="operations-stat-main">
        <div className="operations-stat-heading">
          <span className="operations-stat-icon"><Icon size={16} aria-hidden="true" /></span>
          <div>
            <h2>{label}</h2>
            {subtitle && <p className="dash-panel-sub">{subtitle}</p>}
            {detail && <p className={warning ? 'operations-stat-detail operations-stat-warning' : 'operations-stat-detail'}>{detail}</p>}
          </div>
        </div>
        <strong className={value == null ? 'operations-stat-status' : undefined}>
          {loading ? <OperationsLoading label={`Đang tải ${label.toLowerCase()}`} /> : value ?? 'Lỗi tải dữ liệu'}
        </strong>
      </div>
      {children}
    </article>
  )
}

function RequestState({ resource }) {
  if (resource.loading) return <OperationsLoading label="Đang tải biểu đồ" block />
  const message = resource.error instanceof OperationsPeriodError
    ? resource.error.message
    : 'Không tải được dữ liệu trong kỳ đã chọn.'
  return <ErrorStrip error={message} onRetry={resource.retry} />
}

function describePeriod({ granularity, anchor }, today, data) {
  const date = anchor ?? today
  const [year, month] = date.split('-')
  const labels = {
    day: 'Ngày',
    week: 'Tuần',
    month: `Tháng ${Number(month)}/${year}`,
    year: `Năm ${year}`,
    all: 'Tất cả thời gian',
  }
  const range = data?.from && data?.to ? periodText(data) : ''
  if (range) return `${labels[granularity]} · ${range}`
  if (granularity === 'day' || granularity === 'week') {
    return `${labels[granularity]} · ${formatDate(date)}`
  }
  return labels[granularity]
}

function SeriesPanel({ refresh, today, revenue = false }) {
  const [filter, select] = usePeriod(revenue ? 'month' : 'day')
  const resource = useOperationsResource(revenue ? getOperationsRevenue : getOperationsSessions, filter, refresh)
  const mode = filter.params.granularity
  const grouping = SERIES_GROUPING[mode]
  const subject = revenue ? 'Tiền thu' : 'Phiên tư vấn hoàn thành'
  const title = mode === 'day'
    ? 'Diễn biến phiên tư vấn hoàn thành'
    : `${subject} theo ${grouping}`
  const caption = revenue
    ? `Mỗi điểm là tổng tiền gói đã thanh toán và phí tư vấn đã quyết toán trong một ${grouping}.`
    : `Mỗi cột là số phiên tư vấn đã hoàn thành, nhóm theo ${grouping} tạo phiên.`

  return (
    <article className={`panel dash-panel operations-panel${revenue ? ' operations-receipt-panel' : ''}`}>
      <header className="dash-panel-head">
        <div>
          <h2>{title}</h2>
          <p className="dash-panel-sub">{describePeriod(filter.params, today, resource.data)}</p>
        </div>
        {revenue ? (
          <PeriodFilter filter={filter} select={select} today={today} label="Chọn kỳ tiền thu" />
        ) : (
          <PeriodControls filter={filter} select={select} today={today}
            modes={SESSION_MODES} label="Chọn kỳ phiên tư vấn" />
        )}
      </header>
      {resource.data ? <OperationsSeries data={resource.data} revenue={revenue} />
        : <RequestState resource={resource} />}
      <p className="operations-chart-caption">{caption}</p>
    </article>
  )
}

function GatewayPanel({ refresh, today }) {
  const [filter, select] = usePeriod('month')
  const resource = useOperationsResource(getOperationsRevenue, filter, refresh)
  return (
    <article className="panel dash-panel operations-panel operations-receipt-panel operations-gateway-panel">
      <header className="dash-panel-head">
        <div>
          <h2>Tiền thu theo cổng thanh toán</h2>
          <p className="dash-panel-sub">{describePeriod(filter.params, today, resource.data)}</p>
        </div>
        <PeriodFilter filter={filter} select={select} today={today}
          label="Chọn kỳ phân bổ theo cổng" />
      </header>
      {resource.data ? <GatewayBreakdown data={resource.data} /> : <RequestState resource={resource} />}
      <p className="operations-chart-caption">
        Tỷ trọng cho biết mỗi cổng thanh toán chiếm bao nhiêu phần trăm tổng tiền thu trong kỳ.
      </p>
    </article>
  )
}

function SummaryPeriodFilter({ label, filter, select, today }) {
  const [currentYear, currentMonth] = today.split('-').map(Number)
  const [year, month] = (filter.params.anchor ?? today).split('-').map(Number)
  const all = filter.params.granularity === 'all'

  return (
    <div className="operations-anchor operations-stat-filter" role="group" aria-label={label}>
      <select aria-label="Tháng" value={all ? 'all' : month}
        onChange={(event) => {
          const value = event.target.value
          if (value === 'all') select('all')
          else select('month', `${year}-${padDatePart(value)}`)
        }}>
        <option value="all">Tất cả</option>
        {Array.from({ length: year === currentYear ? currentMonth : 12 }, (_, index) => index + 1).map((value) => (
          <option key={value} value={value}>Tháng {value}</option>
        ))}
      </select>
      {!all && (
        <select aria-label="Năm" value={year} onChange={(event) => {
          const nextYear = Number(event.target.value)
          const nextMonth = nextYear === currentYear ? Math.min(month, currentMonth) : month
          select('month', `${nextYear}-${padDatePart(nextMonth)}`)
        }}>
          {Array.from({ length: currentYear - 1899 }, (_, index) => currentYear - index).map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </select>
      )}
    </div>
  )
}

const CONSULTATION_TYPES = [['FREE', 'Miễn phí'], ['PLAN', 'Theo gói'], ['PAID', 'Trả phí']]
const HISTORICAL_CONSULTATION_TYPES = [
  ['PAYOUT_DEMO', 'Mẫu thử chi trả'],
  ['DEMO', 'Phiên demo'],
  ['LEGACY_CALL', 'Cuộc gọi luồng cũ'],
]

function FilteredStat({ refresh, today, revenue = false }) {
  const [filter, select] = usePeriod('month')
  const resource = useOperationsResource(revenue ? getOperationsRevenue : getOperationsConsultationTypes, filter, refresh)
  const mode = filter.params.granularity
  const title = revenue
    ? REVENUE_TOTAL_TITLES[mode]
    : mode === 'all' ? 'Tổng số phiên tư vấn đã hoàn thành' : 'Phiên tư vấn đã hoàn thành'
  const data = resource.data
  const consultationTypes = !revenue && data ? [
    ...CONSULTATION_TYPES,
    ...HISTORICAL_CONSULTATION_TYPES.filter(([key]) => (data.types[key] ?? 0) > 0),
  ] : []
  const classifiedCount = consultationTypes.reduce((sum, [key]) => sum + (data.types[key] ?? 0), 0)
  const detail = revenue ? 'Chỉ tính khoản đã thanh toán và đã đối soát'
    : data && classifiedCount < data.total ? `Phân bổ theo loại: ${number(classifiedCount)} phiên` : undefined
  return (
    <Stat
      label={title}
      icon={revenue ? Banknote : MessagesSquare}
      subtitle={describePeriod(filter.params, today, data)}
      className={revenue ? 'operations-receipt-stat' : undefined}
      loading={resource.loading}
      value={data && (revenue ? money(data.total) : number(data.total))}
      detail={detail}
      controls={revenue ? (
        <PeriodFilter filter={filter} select={select} today={today}
          label="Chọn kỳ tổng tiền thu" />
      ) : (
        <SummaryPeriodFilter label={`Lọc ${title.toLowerCase()}`} filter={filter} select={select} today={today} />
      )}
    >
      {data && !revenue && (
        <dl className="operations-consultation-types" aria-label="Theo loại tư vấn">
          {consultationTypes.map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{number(data.types[key] ?? 0)}</dd>
            </div>
          ))}
        </dl>
      )}
      {resource.error && (
        <button className="operations-stat-retry" type="button" onClick={resource.retry}>Thử lại</button>
      )}
    </Stat>
  )
}

export default function Dashboard({ navigate }) {
  const [refresh, reload] = useReducer((value) => value + 1, 0)
  const snapshot = useOperationsResource(getOperationsSnapshot, { params: {} }, refresh)
  const { patients, pharmacists, registrationTo, asOf } = snapshot.data ?? {}
  const today = registrationTo || getVnTodayString()

  return (
    <div className="dash-page operations-dashboard">
      <header className="page-header operations-header">
        <div>
          <h1>Tổng quan vận hành</h1>
          <p id="operations-snapshot-time">{asOf ? `Cập nhật lúc ${formatTime(asOf)} (giờ Việt Nam)` : 'Số liệu theo giờ Việt Nam'}</p>
        </div>
        <button
          className="btn secondary operations-refresh"
          type="button"
          onClick={reload}
          aria-busy={refresh > 0 && snapshot.loading}
        >
          <RefreshCcw
            className={refresh > 0 && snapshot.loading ? 'operations-spin' : undefined}
            size={16}
            aria-hidden="true"
          />
          Làm mới
        </button>
      </header>
      <section className="operations-stats" aria-label="Chỉ số vận hành">
        <div className="panel operations-snapshot" role="group" aria-label="Tài khoản và dược sĩ" aria-describedby="operations-snapshot-time">
          <Stat
            label="Tài khoản bệnh nhân" icon={Users} loading={snapshot.loading}
            value={patients && number(patients.total)}
            detail={patients && `+${number(patients.newThisMonth)} đăng ký mới trong tháng này`}
          />
          <Stat
            label="Dược sĩ đang hoạt động" icon={ShieldCheck} loading={snapshot.loading}
            value={pharmacists && number(pharmacists.total)}
            detail={pharmacists && `${number(pharmacists.onDuty)}/${number(pharmacists.total)} dược sĩ đang nhận tư vấn`}
            warning={pharmacists?.onDuty === 0}
          />
        </div>
        <FilteredStat refresh={refresh} today={today} />
        <FilteredStat refresh={refresh} today={today} revenue />
      </section>
      {snapshot.data && (patients == null || pharmacists == null) && (
        <ErrorStrip error="Không tải được một số chỉ số tài khoản và dược sĩ." onRetry={snapshot.retry} />
      )}
      {snapshot.error && <ErrorStrip error="Không tải được chỉ số tài khoản và dược sĩ." onRetry={snapshot.retry} />}

      <section className="operations-section" aria-labelledby="operations-receipts">
        <h2 id="operations-receipts">Tiền thu</h2>
        <div className="dashboard-grid operations-receipt-row">
          <SeriesPanel refresh={refresh} today={today} revenue />
          <GatewayPanel refresh={refresh} today={today} />
        </div>
      </section>

      <section className="operations-section" aria-labelledby="operations-activity">
        <h2 id="operations-activity">Tư vấn và việc cần xử lý</h2>
        <div className="dashboard-grid operations-activity-row">
          <SeriesPanel refresh={refresh} today={today} />
          <PriorityTasks refresh={refresh} navigate={navigate} />
        </div>
      </section>
    </div>
  )
}
