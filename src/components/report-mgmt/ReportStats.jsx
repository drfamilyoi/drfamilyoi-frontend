import { AlertTriangle, CheckCircle2, FileText } from 'lucide-react'

/**
 * ReportStats component
 * 3 thẻ chỉ số nhanh: Tổng khiếu nại, Cần xử lý, Đã giải quyết
 * Cố định, không thể bấm/press, đồng bộ hoàn toàn với PharmacistStats & UserStats.
 */
export default function ReportStats({ stats = {} }) {
  const total = Number(stats.total ?? stats.total_reports ?? 0)
  const openCount = Number(stats.open ?? stats.open_count ?? stats.OPEN ?? 0)
  const inProgress = Number(stats.in_progress ?? stats.inProgress ?? stats.IN_PROGRESS ?? 0)
  const resolved = Number(stats.resolved ?? stats.resolved_count ?? stats.RESOLVED ?? 0)
  const safetyCount = Number(stats.safety ?? stats.safety_count ?? 0)
  const highPriorityCount = Number(stats.high_priority ?? stats.highPriority ?? 0)

  const pendingTotal = openCount + inProgress
  const resolveRate = total > 0 ? Math.round((resolved / total) * 100) : 100

  let pendingDetail = `${openCount} mới tiếp nhận · ${inProgress} đang xử lý`
  if (safetyCount > 0 && highPriorityCount > 0) {
    pendingDetail = `${safetyCount} ca khẩn cấp (An toàn) · ${highPriorityCount} ca ưu tiên cao`
  } else if (safetyCount > 0) {
    pendingDetail = `${safetyCount} ca khẩn cấp (An toàn) cần xử lý`
  } else if (highPriorityCount > 0) {
    pendingDetail = `${highPriorityCount} ca ưu tiên cao · ${openCount} mới tiếp nhận`
  }

  const items = [
    {
      label: 'TỔNG KHIẾU NẠI',
      value: total,
      detail: `${pendingTotal} yêu cầu đang trong tiến trình xử lý`,
      icon: FileText,
      danger: false,
    },
    {
      label: 'CẦN XỬ LÝ',
      value: pendingTotal,
      detail: pendingDetail,
      icon: AlertTriangle,
      danger: safetyCount > 0 || highPriorityCount > 0,
    },
    {
      label: 'ĐÃ GIẢI QUYẾT',
      value: resolved,
      detail: `${resolveRate}% tỷ lệ hoàn tất phản hồi`,
      icon: CheckCircle2,
      danger: false,
    },
  ]

  return (
    <section className="stats three" aria-label="Thống kê tổng quan khiếu nại">
      {items.map((it) => {
        const Icon = it.icon
        return (
          <article
            key={it.label}
            className={`stat ${it.danger ? 'danger' : ''}`}
            style={{ borderRadius: 6 }}
          >
            <div className="stat-icon" aria-hidden="true">
              <Icon style={{ width: 17, height: 17 }} />
            </div>
            <small style={{ fontWeight: 600, letterSpacing: '0.08em' }}>{it.label}</small>
            <strong style={{ fontSize: 28, margin: '14px 0 6px' }}>{it.value}</strong>
            <p style={{ fontSize: 12 }}>{it.detail}</p>
          </article>
        )
      })}
    </section>
  )
}
