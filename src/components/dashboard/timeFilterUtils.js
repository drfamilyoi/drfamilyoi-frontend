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

/**
 * Tạo dữ liệu mẫu khớp 100% schema backend để hỗ trợ preview khi backend đang khởi động / offline
 */
export function generateMockSessionsData(granularity = 'day', anchor = getVnTodayString()) {
  const buckets = []
  let count = 30
  if (granularity === 'week') count = 12
  else if (granularity === 'month') count = 12
  else if (granularity === 'year') count = 5

  const anchorDate = new Date(anchor || Date.now())

  for (let i = count - 1; i >= 0; i--) {
    let label
    let start
    if (granularity === 'day') {
      const d = new Date(anchorDate)
      d.setDate(anchorDate.getDate() - i)
      const dd = String(d.getDate()).padStart(2, '0')
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      label = `${dd}/${mm}`
      start = `${d.getFullYear()}-${mm}-${dd}`
    } else if (granularity === 'week') {
      label = `T${count - i}`
      const d = new Date(anchorDate)
      d.setDate(anchorDate.getDate() - i * 7)
      const dd = String(d.getDate()).padStart(2, '0')
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      start = `${d.getFullYear()}-${mm}-${dd}`
    } else if (granularity === 'month') {
      const d = new Date(anchorDate)
      d.setMonth(anchorDate.getMonth() - i)
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const yyyy = d.getFullYear()
      label = `${mm}/${yyyy}`
      start = `${yyyy}-${mm}-01`
    } else {
      const yyyy = anchorDate.getFullYear() - i
      label = `${yyyy}`
      start = `${yyyy}-01-01`
    }

    const completed = Math.floor(Math.random() * 8) + 2
    const cancelled = Math.floor(Math.random() * 2)
    const expired = Math.floor(Math.random() * 2)
    const active = Math.floor(Math.random() * 3)
    const total = completed + cancelled + expired + active

    buckets.push({
      start,
      label,
      completed,
      cancelled,
      expired,
      active,
      total,
    })
  }

  const completedTotal = buckets.reduce((s, b) => s + b.completed, 0)
  const previousTotal = Math.max(1, Math.floor(completedTotal * 0.8))
  const growthPercent = Number((((completedTotal - previousTotal) / previousTotal) * 100).toFixed(1))

  return {
    granularity,
    from: buckets[0]?.start || anchor,
    to: buckets[buckets.length - 1]?.start || anchor,
    buckets,
    total: completedTotal,
    previousTotal,
    growthPercent,
    _isMock: true,
  }
}

export function generateMockRevenueData(granularity = 'month', anchor = getVnYearMonthString()) {
  const buckets = []
  const count = granularity === 'year' ? 5 : 12

  const [yearStr, monthStr] = String(anchor || '').split('-')
  const anchorYear = Number(yearStr) || new Date().getFullYear()
  const anchorMonth = Number(monthStr) || new Date().getMonth() + 1

  for (let i = count - 1; i >= 0; i--) {
    let label
    let start

    if (granularity === 'month') {
      const d = new Date(anchorYear, anchorMonth - 1 - i, 1)
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const yyyy = d.getFullYear()
      label = `${mm}/${yyyy}`
      start = `${yyyy}-${mm}-01`
    } else {
      const yyyy = anchorYear - i
      label = `${yyyy}`
      start = `${yyyy}-01-01`
    }

    const subscription = (Math.floor(Math.random() * 20) + 10) * 199000
    const consultationGross = (Math.floor(Math.random() * 30) + 15) * 100000
    const commissionRate = 0.3
    const consultationCommission = consultationGross * commissionRate
    const total = subscription + consultationGross
    const platform = subscription + consultationCommission

    buckets.push({
      start,
      label,
      subscription,
      consultationGross,
      consultationCommission,
      total,
      platform,
    })
  }

  const currentTotal = buckets.reduce((s, b) => s + b.total, 0)
  const previousTotal = Math.floor(currentTotal * 0.85)
  const growthPercent = Number((((currentTotal - previousTotal) / previousTotal) * 100).toFixed(1))

  return {
    granularity,
    from: buckets[0]?.start || anchor,
    to: buckets[buckets.length - 1]?.start || anchor,
    buckets,
    total: currentTotal,
    previousTotal,
    growthPercent,
    _isMock: true,
  }
}
