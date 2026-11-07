/**
 * timeFilterUtils.js
 * Tiện ích xử lý thời gian theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
 * và định dạng số liệu, nhãn tăng trưởng cho Dashboard Time Filters.
 */

export function getVnTodayString() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .split('-')
  return `${parts[0]}-${parts[1]}-${parts[2]}`
}

export function getVnYearMonthString() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
  })
    .format(new Date())
    .split('-')
  return `${parts[0]}-${parts[1]}`
}

export function getVnYearString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
  }).format(new Date())
}

export function formatVnMonthLabel(str) {
  if (!str || typeof str !== 'string') return str
  // If format is MM/YYYY, e.g. "11/2026"
  const mmYyyy = str.match(/^(\d{1,2})\/(\d{4})$/)
  if (mmYyyy) {
    return `Tháng ${Number(mmYyyy[1])}/${mmYyyy[2]}`
  }
  // If format is YYYY-MM
  const yyyyMm = str.match(/^(\d{4})-(\d{1,2})$/)
  if (yyyyMm) {
    return `Tháng ${Number(yyyyMm[2])}/${yyyyMm[1]}`
  }
  // If contains English month (Jan, January, Nov, November, etc.)
  return str.replace(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b/gi,
    (match) => {
      const lower = match.slice(0, 3).toLowerCase()
      const map = {
        jan: 'Tháng 1',
        feb: 'Tháng 2',
        mar: 'Tháng 3',
        apr: 'Tháng 4',
        may: 'Tháng 5',
        jun: 'Tháng 6',
        jul: 'Tháng 7',
        aug: 'Tháng 8',
        sep: 'Tháng 9',
        oct: 'Tháng 10',
        nov: 'Tháng 11',
        dec: 'Tháng 12',
      }
      return map[lower] || match
    }
  )
}

export function formatVnDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '—'
  const parts = dateStr.slice(0, 10).split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
  if (parts.length === 2) return `Tháng ${Number(parts[1])}/${parts[0]}`
  return formatVnMonthLabel(dateStr)
}

export function formatGrowthBadge(pct) {
  if (pct === null || pct === undefined) {
    return { text: '—', tone: 'neutral', label: 'Không có dữ liệu kỳ trước để so sánh' }
  }
  const num = Number(pct)
  if (Number.isNaN(num)) {
    return { text: '—', tone: 'neutral', label: 'Không có dữ liệu kỳ trước để so sánh' }
  }
  if (num > 0) {
    return {
      text: `+${num.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`,
      tone: 'positive',
      label: 'Tăng so với kỳ liền trước',
    }
  }
  if (num < 0) {
    return {
      text: `${num.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`,
      tone: 'negative',
      label: 'Giảm so với kỳ liền trước',
    }
  }
  return {
    text: '0.0%',
    tone: 'neutral',
    label: 'Không thay đổi so với kỳ liền trước',
  }
}
