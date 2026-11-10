import { useMemo, useState } from 'react'

const ATTENTION_CATEGORIES = {
  DRUGS: {
    key: 'DRUGS',
    label: 'Dược thư',
    to: '/drugs',
    tone: 'neutral',
  },
  REPORTS: {
    key: 'REPORTS',
    label: 'Khiếu nại',
    to: '/tickets',
    tone: 'danger',
  },
  PHARMACIST_APPLICATIONS: {
    key: 'PHARMACIST_APPLICATIONS',
    label: 'Duyệt dược sĩ',
    to: '/pharmacists/approval',
    tone: 'neutral',
  },
}

const REPORT_TOPIC_LABELS = {
  CONSULTATION: 'Tư vấn',
  PAYMENT: 'Thanh toán',
  TECHNICAL: 'Lỗi kỹ thuật',
  OTHER: 'Khác',
}

function parseTimestamp(iso) {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

function formatVnDateTime(iso) {
  const d = parseTimestamp(iso)
  if (!d) return ''
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d)
}

function formatVnDateOnly(iso) {
  const d = parseTimestamp(iso)
  if (!d) return ''
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

function formatRelativeDuration(iso, refMs, prefix = '') {
  const d = parseTimestamp(iso)
  if (!d) return '—'
  const diffMs = Math.max(0, refMs - d.getTime())
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return prefix ? `${prefix} vừa xong` : 'Vừa phát sinh'
  if (mins < 60) return `${prefix ? `${prefix} ` : ''}${mins} phút`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${prefix ? `${prefix} ` : ''}${hours} giờ`
  const days = Math.floor(hours / 24)
  return `${prefix ? `${prefix} ` : ''}${days} ngày`
}

/**
 * Xây dựng danh sách việc cần xử lý từ 3 thành phần:
 * 1. Dược thư (DRUGS)
 * 2. Khiếu nại (REPORTS)
 * 3. Duyệt dược sĩ (PHARMACIST_APPLICATIONS)
 * Dựa trực tiếp vào status của từng object và trạng thái quá hạn (overdue / expired).
 */
function buildAttentionGroups({
  drugs = [],
  reports = [],
  pharmacistApps = [],
  pharmacists = [],
  fallbackNeedsAttention = [],
  refMs = 0,
}) {
  const fallbackMap = new Map()
  if (Array.isArray(fallbackNeedsAttention)) {
    fallbackNeedsAttention.forEach((g) => {
      if (g && g.type) fallbackMap.set(g.type, g)
    })
  }

  // ── 1. DƯỢC THƯ (DRUGS) ─────────────────────────────────────────
  const drugItems = []
  const seenDrugIds = new Set()

  if (Array.isArray(drugs)) {
    drugs.forEach((d, idx) => {
      if (!d || typeof d !== 'object') return
      const id = String(d.id || d._id || d.so_dang_ky || `drug-${idx}`)
      if (seenDrugIds.has(id)) return

      const rawStatus = String(d.status || '').toUpperCase().trim()
      const expRaw = d.ngay_het_han_so_dang_ky || d.expiry_date
      const expDate = parseTimestamp(expRaw)
      const isExpiredByDate = Boolean(expDate && refMs > 0 && expDate.getTime() < refMs)
      const isExpired = Boolean(d.is_het_han ?? d.isExpired ?? isExpiredByDate)
      const isWithdrawn = Boolean(d.is_da_rut_so_dang_ky ?? d.isWithdrawn)
      const isInactive = d.is_active === false || d.isActive === false
      const isPendingStatus = ['PENDING', 'WAITING', 'NEEDS_REVIEW', 'EXPIRED', 'OVERDUE', 'INACTIVE'].includes(
        rawStatus
      )

      if (!isExpired && !isWithdrawn && !isInactive && !isPendingStatus) return
      seenDrugIds.add(id)

      const tenThuoc = d.ten_thuoc || d.name || 'Thuốc chưa đặt tên'
      const label = tenThuoc

      let statusText = 'Chờ rà soát'
      let isOverdue = false
      let statusTone = 'neutral'

      if (isExpired) {
        statusText = 'Hết hạn SĐK'
        isOverdue = true
        statusTone = 'danger'
      } else if (isWithdrawn) {
        statusText = 'Đã rút SĐK'
        isOverdue = true
        statusTone = 'danger'
      } else if (rawStatus === 'PENDING' || rawStatus === 'NEEDS_REVIEW') {
        statusText = 'Chờ duyệt dược thư'
        statusTone = 'neutral'
      } else if (isInactive) {
        statusText = 'Tạm ngưng'
        statusTone = 'neutral'
      }

      const timestamp = isExpired
        ? expRaw || d.updated_at || d.created_at
        : d.updated_at || d.created_at || expRaw

      drugItems.push({
        key: `DRUGS-${id}`,
        id,
        category: 'DRUGS',
        categoryLabel: ATTENTION_CATEGORIES.DRUGS.label,
        to: ATTENTION_CATEGORIES.DRUGS.to,
        label,
        statusText,
        statusTone,
        isOverdue,
        timestamp,
        isExpiryTime: isExpired && Boolean(expRaw),
        rawItem: d,
      })
    })
  }

  // ── 2. KHIẾU NẠI (REPORTS) ──────────────────────────────────────
  const reportItems = []
  const seenReportIds = new Set()

  if (Array.isArray(reports)) {
    reports.forEach((r, idx) => {
      if (!r || typeof r !== 'object') return
      const id = String(r.id || r.reference || `report-${idx}`)
      if (seenReportIds.has(id)) return

      const rawStatus = String(r.status || 'OPEN').toUpperCase().trim()
      const isResolved = ['RESOLVED', 'CLOSED', 'DONE', 'COMPLETED'].includes(rawStatus)
      const createdAt = r.created_at || r.createdAt
      const createdDate = parseTimestamp(createdAt)
      const waitHours =
        createdDate && refMs > 0 ? Math.floor((refMs - createdDate.getTime()) / 3600000) : 0

      // Quá hạn khi chờ >= 48h mà chưa giải quyết hoặc có cờ quá hạn
      const isOverdue =
        !isResolved &&
        (Boolean(r.is_overdue ?? r.isOverdue) || rawStatus === 'OVERDUE' || waitHours >= 48)

      // Tính tất cả khiếu nại đang chờ: OPEN, IN_PROGRESS, PENDING, NEED_ACTION (cần xử lý) hoặc quá hạn
      const isWaitingStatus =
        !isResolved &&
        (['OPEN', 'IN_PROGRESS', 'PENDING', 'NEED_ACTION', 'WAITING', 'CẦN XỬ LÝ', 'OVERDUE'].includes(
          rawStatus
        ) ||
          !rawStatus ||
          isOverdue)

      if (!isWaitingStatus) return
      seenReportIds.add(id)

      const topicLabel = REPORT_TOPIC_LABELS[r.topic] || r.topic || 'Hỗ trợ'
      const reporterName =
        r.reporter?.full_name || r.reporter?.fullName || r.reporter_name || r.user_name || ''
      const label = reporterName ? `${topicLabel} — ${reporterName}` : topicLabel

      let baseStatus = 'Cần xử lý'
      if (rawStatus === 'OPEN') baseStatus = 'Mới tiếp nhận'
      else if (rawStatus === 'IN_PROGRESS') baseStatus = 'Đang xử lý'
      else if (rawStatus === 'PENDING' || rawStatus === 'NEED_ACTION') baseStatus = 'Cần xử lý'

      const statusText = baseStatus
      const statusTone = isOverdue ? 'danger' : 'neutral'

      reportItems.push({
        key: `REPORTS-${id}`,
        id,
        category: 'REPORTS',
        categoryLabel: ATTENTION_CATEGORIES.REPORTS.label,
        to: ATTENTION_CATEGORIES.REPORTS.to,
        label,
        statusText,
        statusTone,
        isOverdue,
        timestamp: createdAt,
        isExpiryTime: false,
        rawItem: r,
      })
    })
  }

  // Bổ sung từ fallback needsAttention.REPORTS nếu danh sách chi tiết chưa có
  const fallbackReports = fallbackMap.get('REPORTS')
  if (reportItems.length === 0 && Array.isArray(fallbackReports?.items)) {
    fallbackReports.items.forEach((item, idx) => {
      if (!item) return
      const id = String(item.id || `fb-rep-${idx}`)
      if (seenReportIds.has(id)) return
      seenReportIds.add(id)
      const createdDate = parseTimestamp(item.createdAt)
      const waitHours =
        createdDate && refMs > 0 ? Math.floor((refMs - createdDate.getTime()) / 3600000) : 0
      const isOverdue = waitHours >= 48
      const rawLabel = String(item.label || 'Khiếu nại cần xử lý').replace(/^KN\w+\s*[-·]\s*/i, '')
      reportItems.push({
        key: `REPORTS-${id}`,
        id,
        category: 'REPORTS',
        categoryLabel: ATTENTION_CATEGORIES.REPORTS.label,
        to: ATTENTION_CATEGORIES.REPORTS.to,
        label: rawLabel,
        statusText: 'Cần xử lý',
        statusTone: isOverdue ? 'danger' : 'neutral',
        isOverdue,
        timestamp: item.createdAt,
        isExpiryTime: false,
        rawItem: { id: item.id, status: 'OPEN', created_at: item.createdAt },
      })
    })
  }

  // ── 3. DUYỆT DƯỢC SĨ (PHARMACIST_APPLICATIONS) ──────────────────
  const pharmacistItems = []
  const seenPharmIds = new Set()
  const pharmacistByUserId = new Map()

  if (Array.isArray(pharmacists)) {
    pharmacists.forEach((p) => {
      if (!p || typeof p !== 'object') return
      const uid = p.user_id || p.id || p.users?.id
      if (uid) pharmacistByUserId.set(String(uid), p)
    })
  }

  if (Array.isArray(pharmacistApps)) {
    pharmacistApps.forEach((app, idx) => {
      if (!app || typeof app !== 'object') return
      const id = String(app.id || app.user_id || `app-${idx}`)
      if (seenPharmIds.has(id)) return

      const rawStatus = String(app.status || 'PENDING').toUpperCase().trim()
      const isFinalized = ['APPROVED', 'REJECTED'].includes(rawStatus)

      const createdAt = app.created_at || app.submittedAt || app.createdAt
      const createdDate = parseTimestamp(createdAt)
      const waitHours =
        createdDate && refMs > 0 ? Math.floor((refMs - createdDate.getTime()) / 3600000) : 0
      const isOverdueWait = !isFinalized && waitHours >= 48

      const isWaitingStatus =
        ['PENDING', 'CHANGES_REQUESTED', 'WAITING', 'OVERDUE'].includes(rawStatus) ||
        isOverdueWait

      if (!isWaitingStatus) return
      seenPharmIds.add(id)

      const rawName =
        app.users?.full_name || app.fullName || app.name || app.username || 'Hồ sơ dược sĩ'
      const displayName = rawName.startsWith('DS.') ? rawName : `DS. ${rawName}`
      const label = displayName

      const statusText = rawStatus === 'CHANGES_REQUESTED' ? 'Cần bổ sung hồ sơ' : 'Chờ duyệt'
      const isOverdue = isOverdueWait
      const statusTone = isOverdue ? 'danger' : 'neutral'

      const uid = String(app.user_id || app.users?.id || app.id || '')
      const matchedPharm = pharmacistByUserId.get(uid) || null
      const mergedPharm = matchedPharm
        ? { ...app, ...matchedPharm, user_id: matchedPharm.user_id || app.user_id || app.id }
        : { ...app, user_id: app.user_id || app.users?.id || app.id }

      pharmacistItems.push({
        key: `PHARMACIST_APPLICATIONS-${id}`,
        id,
        category: 'PHARMACIST_APPLICATIONS',
        categoryLabel: ATTENTION_CATEGORIES.PHARMACIST_APPLICATIONS.label,
        to: ATTENTION_CATEGORIES.PHARMACIST_APPLICATIONS.to,
        label,
        statusText,
        statusTone,
        isOverdue,
        timestamp: createdAt,
        isExpiryTime: false,
        rawItem: mergedPharm,
      })
    })
  }

  // Fallback từ needsAttention.PHARMACIST_APPLICATIONS nếu danh sách đơn rỗng
  if (pharmacistItems.length === 0) {
    const fbApps = fallbackMap.get('PHARMACIST_APPLICATIONS')
    if (Array.isArray(fbApps?.items)) {
      fbApps.items.forEach((item, idx) => {
        if (!item) return
        const id = String(item.id || `PHARMACIST_APPLICATIONS-${idx}`)
        if (seenPharmIds.has(id)) return
        seenPharmIds.add(id)
        const createdDate = parseTimestamp(item.createdAt)
        const waitHours =
          createdDate && refMs > 0 ? Math.floor((refMs - createdDate.getTime()) / 3600000) : 0
        const isOverdue = waitHours >= 48

        pharmacistItems.push({
          key: `PHARMACIST_APPLICATIONS-${id}`,
          id,
          category: 'PHARMACIST_APPLICATIONS',
          categoryLabel: ATTENTION_CATEGORIES.PHARMACIST_APPLICATIONS.label,
          to: ATTENTION_CATEGORIES.PHARMACIST_APPLICATIONS.to,
          label: item.label || 'Hồ sơ dược sĩ chờ duyệt',
          statusText: 'Chờ duyệt',
          statusTone: isOverdue ? 'danger' : 'neutral',
          isOverdue,
          timestamp: item.createdAt,
          isExpiryTime: false,
          rawItem: { id: item.id, user_id: item.id, fullName: item.label },
        })
      })
    }
  }

  // Kiểm tra thêm dược sĩ có chứng chỉ bổ trợ/CME quá hạn (kind != 'CCHN') từ danh sách dược sĩ
  if (Array.isArray(pharmacists)) {
    pharmacists.forEach((p, idx) => {
      if (!p || typeof p !== 'object') return
      const id = String(p.user_id || p.id || `pharm-${idx}`)
      if (seenPharmIds.has(id)) return

      const nonCchnCreds = Array.isArray(p.pharmacist_credentials)
        ? p.pharmacist_credentials.filter((c) => String(c?.kind || '').toUpperCase() !== 'CCHN')
        : []
      const expiredCred = nonCchnCreds.find((c) => {
        if (c?.expired === true) return true
        const d = parseTimestamp(c?.expires_on)
        return Boolean(d && refMs > 0 && d.getTime() < refMs)
      })
      if (!expiredCred) return

      seenPharmIds.add(id)
      const rawName = p.users?.full_name || p.fullName || p.name || 'Dược sĩ'
      const displayName = rawName.startsWith('DS.') ? rawName : `DS. ${rawName}`
      const label = displayName

      pharmacistItems.push({
        key: `EXPIRED_LICENCES-${id}`,
        id,
        category: 'PHARMACIST_APPLICATIONS',
        categoryLabel: 'Chứng chỉ / CME quá hạn',
        to: '/pharmacists/suspension',
        label,
        statusText: 'Chứng chỉ / CME quá hạn',
        statusTone: 'danger',
        isOverdue: true,
        timestamp: expiredCred.expires_on || p.created_at,
        isExpiryTime: Boolean(expiredCred.expires_on),
        rawItem: p,
      })
    })
  }

  // Luôn gộp nhóm needsAttention.EXPIRED_LICENCES (chứng chỉ bổ trợ / CME quá hạn, kind != 'CCHN')
  const fbExpiredLicences = fallbackMap.get('EXPIRED_LICENCES')
  if (Array.isArray(fbExpiredLicences?.items)) {
    fbExpiredLicences.items.forEach((item, idx) => {
      if (!item) return
      const id = String(item.id || `EXPIRED_LICENCES-${idx}`)
      if (seenPharmIds.has(id)) return
      seenPharmIds.add(id)

      const matchedPharm = pharmacistByUserId.get(id) || null
      pharmacistItems.push({
        key: `EXPIRED_LICENCES-${id}`,
        id,
        category: 'PHARMACIST_APPLICATIONS',
        categoryLabel: 'Chứng chỉ / CME quá hạn',
        to: '/pharmacists/suspension',
        label: item.label || 'Chứng chỉ / CME quá hạn',
        statusText: 'Chứng chỉ / CME quá hạn',
        statusTone: 'danger',
        isOverdue: true,
        timestamp: item.createdAt,
        isExpiryTime: false,
        rawItem: matchedPharm || { id: item.id, user_id: item.id, fullName: item.label },
      })
    })
  }

  const fbFeeChanges = fallbackMap.get('FEE_CHANGE_REQUESTS')
  if (Array.isArray(fbFeeChanges?.items)) {
    fbFeeChanges.items.forEach((item, idx) => {
      if (!item) return
      const id = String(item.id || `FEE_CHANGE_REQUESTS-${idx}`)
      if (seenPharmIds.has(id)) return
      seenPharmIds.add(id)
      const createdDate = parseTimestamp(item.createdAt)
      const waitHours =
        createdDate && refMs > 0 ? Math.floor((refMs - createdDate.getTime()) / 3600000) : 0
      const isOverdue = waitHours >= 48

      pharmacistItems.push({
        key: `FEE_CHANGE_REQUESTS-${id}`,
        id,
        category: 'PHARMACIST_APPLICATIONS',
        categoryLabel: 'Đề nghị đổi giá',
        to: '/pharmacists/suspension?tab=fees',
        label: item.label || 'Đề nghị đổi giá',
        statusText: 'Chờ duyệt',
        statusTone: isOverdue ? 'danger' : 'neutral',
        isOverdue,
        timestamp: item.createdAt,
        isExpiryTime: false,
        rawItem: item,
      })
    })
  }

  // Sắp xếp ưu tiên mục quá hạn (isOverdue) lên đầu, sau đó theo thời gian cũ nhất trước (LILO)
  const sortQueue = (list) =>
    [...list].sort((a, b) => {
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1
      const tA = parseTimestamp(a.timestamp)?.getTime() ?? Number.MAX_SAFE_INTEGER
      const tB = parseTimestamp(b.timestamp)?.getTime() ?? Number.MAX_SAFE_INTEGER
      return tA - tB
    })

  const sortedDrugs = sortQueue(drugItems)
  const sortedReports = sortQueue(reportItems)
  const sortedPharmacists = sortQueue(pharmacistItems)

  return [
    {
      ...ATTENTION_CATEGORIES.DRUGS,
      count: sortedDrugs.length,
      overdueCount: sortedDrugs.filter((i) => i.isOverdue).length,
      items: sortedDrugs,
    },
    {
      ...ATTENTION_CATEGORIES.REPORTS,
      count: sortedReports.length,
      overdueCount: sortedReports.filter((i) => i.isOverdue).length,
      items: sortedReports,
    },
    {
      ...ATTENTION_CATEGORIES.PHARMACIST_APPLICATIONS,
      count: sortedPharmacists.length,
      overdueCount: sortedPharmacists.filter((i) => i.isOverdue).length,
      items: sortedPharmacists,
    },
  ]
}

/**
 * NeedsAttentionTable (PriorityTasks.jsx)
 * Bảng "Cần xử lý" gồm 3 thành phần: Dược thư, Khiếu nại, và Duyệt dược sĩ.
 * Các việc đang chờ được tính dựa trên status của object và bao gồm cả các mục đã quá hạn.
 */
export default function NeedsAttentionTable({
  queueSources = {},
  fallbackNeedsAttention = null,
  hasError = false,
  loading = false,
  onRetry,
  navigate,
  refMs = 0,
}) {
  const [activeCategory, setActiveCategory] = useState('ALL')

  const handleOpenRow = (row) => {
    if (!row) return
    navigate?.(row.to, {
      state: {
        openId: row.id,
        openItem: row.rawItem || { id: row.id },
      },
    })
  }

  const groups = useMemo(() => {
    if (hasError) return null
    const allSourcesFailed =
      fallbackNeedsAttention === null &&
      queueSources?.drugs === null &&
      queueSources?.reports === null &&
      queueSources?.pharmacistApps === null
    if (!loading && allSourcesFailed) return null

    return buildAttentionGroups({
      drugs: queueSources?.drugs || [],
      reports: queueSources?.reports || [],
      pharmacistApps: queueSources?.pharmacistApps || [],
      pharmacists: queueSources?.pharmacists || [],
      fallbackNeedsAttention: fallbackNeedsAttention || [],
      refMs,
    })
  }, [hasError, loading, fallbackNeedsAttention, queueSources, refMs])

  const isError = !loading && groups === null
  const safeGroups = Array.isArray(groups) ? groups : []

  const totalCount = safeGroups.reduce((acc, g) => acc + Number(g?.count || 0), 0)

  const allRows = safeGroups.flatMap((g) => (Array.isArray(g?.items) ? g.items : []))
  const visibleRows =
    activeCategory === 'ALL'
      ? allRows
      : allRows.filter((r) => r.category === activeCategory)

  // Mặc định chỉ hiển thị tối đa 4 mục ưu tiên nhất để gọn bảng
  const displayedRows = visibleRows.slice(0, 4)

  return (
    <article className="panel dash-panel dash-attention-panel">
      <div className="dash-panel-head">
        <div>
          <h2>Cần xử lý</h2>
          <p className="dash-panel-sub">
            Việc đang chờ hoặc quá hạn ở Dược thư, Khiếu nại và Duyệt dược sĩ
          </p>
        </div>
      </div>

      {/* Bộ chọn lọc 3 thành phần: Dược thư, Khiếu nại, Duyệt dược sĩ */}
      {!loading && !isError && safeGroups.length > 0 && (
        <div className="dash-attention-chips" role="tablist" aria-label="Phân loại việc cần xử lý">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'ALL'}
            className={`dash-attention-chip ${activeCategory === 'ALL' ? 'selected' : ''} ${
              totalCount > 0 ? 'active' : ''
            }`}
            onClick={() => setActiveCategory('ALL')}
          >
            <span>Tất cả</span>
            <strong>{totalCount.toLocaleString('vi-VN')}</strong>
          </button>

          {safeGroups.map((g) => {
            const c = Number(g?.count || 0)
            const isSelected = activeCategory === g.key
            return (
              <button
                key={g.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`dash-attention-chip ${isSelected ? 'selected' : ''} ${
                  c > 0 ? 'active' : ''
                }`}
                onClick={() => setActiveCategory(isSelected ? 'ALL' : g.key)}
                title={`Lọc danh sách ${g.label} (${c} việc đang chờ)`}
              >
                <span>{g.label}</span>
                <strong>{c.toLocaleString('vi-VN')}</strong>
              </button>
            )
          })}
        </div>
      )}

      {loading ? (
        <div className="table-wrap">
          <table aria-label="Đang tải danh sách việc cần xử lý">
            <thead>
              <tr>
                <th>Hạng mục</th>
                <th>Đối tượng</th>
                <th>Trạng thái</th>
                <th>Thời gian chờ / hạn</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4].map((n) => (
                <tr key={n}>
                  <td colSpan={5}>
                    <div className="dash-row-skeleton" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : isError ? (
        <div className="dash-block-state dash-block-error" role="alert">
          <p>Không tải được danh sách việc cần xử lý.</p>
          {onRetry && (
            <button type="button" className="btn secondary" onClick={onRetry}>
              Thử lại
            </button>
          )}
        </div>
      ) : displayedRows.length === 0 ? (
        <div className="dash-block-state">
          <p>
            {activeCategory === 'ALL'
              ? 'Hiện không có công việc đang chờ hoặc quá hạn ở Dược thư, Khiếu nại và Duyệt dược sĩ.'
              : `Hiện không có mục nào đang chờ xử lý trong nhóm ${
                  ATTENTION_CATEGORIES[activeCategory]?.label || ''
                }.`}
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Hạng mục</th>
                <th>Đối tượng</th>
                <th>Trạng thái</th>
                <th>Thời gian chờ / hạn</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {displayedRows.map((r) => {
                const exactTime = r.isExpiryTime
                  ? formatVnDateOnly(r.timestamp)
                  : formatVnDateTime(r.timestamp)
                const waitText = r.isExpiryTime
                  ? formatRelativeDuration(r.timestamp, refMs, 'Quá hạn')
                  : formatRelativeDuration(r.timestamp, refMs, 'Đã chờ')

                return (
                  <tr
                    key={r.key}
                    className="dash-attention-row"
                    tabIndex={0}
                    role="link"
                    aria-label={`${r.categoryLabel}: ${r.label}, trạng thái ${r.statusText}, ${waitText}. Bấm để chuyển trang và mở chi tiết.`}
                    onClick={() => handleOpenRow(r)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleOpenRow(r)
                      }
                    }}
                  >
                    <td>
                      <span className="dash-cat-tag">{r.categoryLabel}</span>
                    </td>
                    <td>
                      <strong className="dash-attention-label">{r.label}</strong>
                    </td>
                    <td>
                      <span className="dash-status-text">{r.statusText}</span>
                    </td>
                    <td>
                      <span
                        className={`dash-wait-time ${r.isOverdue ? 'overdue' : ''}`}
                        title={
                          exactTime
                            ? r.isExpiryTime
                              ? `Hạn SĐK / Chứng chỉ: ${exactTime}`
                              : `Thời điểm tạo: ${exactTime}`
                            : undefined
                        }
                      >
                        {waitText}
                      </span>
                      {exactTime && (
                        <small className="block">
                          {r.isExpiryTime ? `Hạn: ${exactTime}` : exactTime}
                        </small>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="link green"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleOpenRow(r)
                        }}
                      >
                        Xử lý
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </article>
  )
}
