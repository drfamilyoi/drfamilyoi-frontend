export const TIME_ZONE = 'Asia/Ho_Chi_Minh'
export const number = new Intl.NumberFormat('vi-VN').format
export const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
}).format

const calendarDate = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const clockTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
})

export function formatClock(value) {
  return clockTime.format(new Date(value))
}

export function formatTime(value) {
  return value ? `${formatClock(value)}, ${calendarDate.format(new Date(value))}` : ''
}

export function formatDate(value) {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function formatRange(from, to) {
  return from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`
}

export function periodText(data) {
  return data ? formatRange(data.from, data.to) : ''
}

const percent = new Intl.NumberFormat('vi-VN', {
  style: 'percent',
  maximumFractionDigits: 1,
})

export function percentage(amount, total) {
  const share = amount / total
  return share > 0 && share < 0.001 ? '< 0,1%' : percent.format(share)
}
