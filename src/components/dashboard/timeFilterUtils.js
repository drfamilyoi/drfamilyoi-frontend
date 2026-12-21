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
  const trimmed = str.trim()

  // If already starts with "Tháng " or "tháng ", e.g. "Tháng 12/2026" -> "12/2026"
  const thMatch = trimmed.match(/^th[áa]ng\s+(\d{1,2})(?:[/-](\d{4}))?$/i)
  if (thMatch) {
    const m = thMatch[1].padStart(2, '0')
    return thMatch[2] ? `${m}/${thMatch[2]}` : m
  }

  // If format is MM/YYYY or M/YYYY, e.g. "12/2026", "1/2026"
  const mmYyyy = trimmed.match(/^(\d{1,2})\/(\d{4})$/)
  if (mmYyyy) {
    return `${mmYyyy[1].padStart(2, '0')}/${mmYyyy[2]}`
  }

  // If format is YYYY-MM, e.g. "2026-12"
  const yyyyMm = trimmed.match(/^(\d{4})-(\d{1,2})$/)
  if (yyyyMm) {
    return `${yyyyMm[2].padStart(2, '0')}/${yyyyMm[1]}`
  }

  // If contains English month with year e.g. "Dec 2026", "Dec/2026"
  const engMonthYear = trimmed.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b[,\s/-]+(\d{4})/i
  )
  if (engMonthYear) {
    const monthMap = {
      jan: '01',
      feb: '02',
      mar: '03',
      apr: '04',
      may: '05',
      jun: '06',
      jul: '07',
      aug: '08',
      sep: '09',
      oct: '10',
      nov: '11',
      dec: '12',
    }
    const m = monthMap[engMonthYear[1].slice(0, 3).toLowerCase()]
    if (m) {
      return `${m}/${engMonthYear[2]}`
    }
  }

  // If format is "T12/2026" or "T12"
  const tMatch = trimmed.match(/^T(\d{1,2})\/(\d{4})$/i)
  if (tMatch) {
    return `${tMatch[1].padStart(2, '0')}/${tMatch[2]}`
  }

  return trimmed
}

export function formatVnDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '—'
  const parts = dateStr.slice(0, 10).split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
  if (parts.length === 2) return `${parts[1].padStart(2, '0')}/${parts[0]}`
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
