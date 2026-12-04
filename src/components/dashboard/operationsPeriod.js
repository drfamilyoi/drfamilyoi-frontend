import { TIME_ZONE } from './operationsFormat.js'

export class OperationsPeriodError extends Error {
  constructor(granularity) {
    super(`Máy chủ trả sai khoảng ngày của ${granularity === 'year' ? 'năm' : 'tháng'} đã chọn. Vui lòng thử lại.`)
    this.name = 'OperationsPeriodError'
  }
}

const vietnamDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const pad = (part) => String(part).padStart(2, '0')
const daysIn = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate()

export function validateOperationsPeriod(data, { granularity, anchor } = {}) {
  if (granularity !== 'year' && granularity !== 'month') return data

  const asOf = new Date(data?.asOf)
  if (Number.isNaN(asOf.getTime())) throw new OperationsPeriodError(granularity)
  const today = vietnamDate.format(asOf)
  const currentMonth = today.slice(0, 7)
  const requestedMonth = granularity === 'year'
    ? `${anchor?.slice(0, 4) ?? today.slice(0, 4)}-01`
    : anchor?.slice(0, 7) ?? currentMonth
  const month = requestedMonth > currentMonth ? currentMonth : requestedMonth
  const [year, monthNumber] = month.split('-').map(Number)
  const isYear = granularity === 'year'
  const inProgress = isYear ? year === Number(today.slice(0, 4)) : month === currentMonth
  const from = isYear ? `${year}-01-01` : `${month}-01`
  const to = inProgress ? today : isYear ? `${year}-12-31` : `${month}-${daysIn(year, monthNumber)}`
  const bucketCount = isYear ? Number(to.slice(5, 7)) : Number(to.slice(8))

  const valid = data.from === from && data.to === to
    && Array.isArray(data.buckets) && data.buckets.length === bucketCount
    && data.buckets.every((bucket, index) => {
      const part = index + 1
      if (!isYear) {
        const date = `${month}-${pad(part)}`
        return bucket?.from === date && bucket.to === date
      }
      const bucketMonth = `${year}-${pad(part)}`
      return bucket?.from === `${bucketMonth}-01`
        && bucket.to === (part === bucketCount ? to : `${bucketMonth}-${daysIn(year, part)}`)
    })

  if (!valid) throw new OperationsPeriodError(granularity)
  return data
}
