import { AlertTriangle, BookOpen, CheckCircle2 } from 'lucide-react'

/**
 * DrugStats component
 * 3 thẻ thống kê tổng quan:
 * 1. Tổng số thuốc trong hệ thống
 * 2. Đang lưu hành / hoạt động
 * 3. Hết hạn / Rút số đăng ký
 * Cố định, không thể click, đồng bộ với ReportStats.
 */
export default function DrugStats({ stats = {} }) {
  const total = Number(stats?.total ?? stats?.total_items ?? 0) || 0
  const active = Number(stats?.active ?? stats?.active_count ?? 0) || 0
  const expiredOrWithdrawn = Number(stats?.expired_or_withdrawn ?? stats?.expired ?? 0) || 0

  const items = [
    {
      label: 'TỔNG SỐ THUỐC',
      value: total,
      detail: `${active} thuốc sẵn sàng tra cứu trong hệ thống`,
      icon: BookOpen,
      danger: false,
    },
    {
      label: 'ĐANG LƯU HÀNH',
      value: active,
      detail: total > 0 ? `${Math.round((active / total) * 100)}% danh mục thuốc đang mở` : 'Đang hoạt động',
      icon: CheckCircle2,
      danger: false,
    },
    {
      label: 'HẾT HẠN / RÚT SĐK',
      value: expiredOrWithdrawn,
      detail:
        expiredOrWithdrawn > 0
          ? `${expiredOrWithdrawn} thuốc cần rà soát hạn pháp lý`
          : 'Tất cả SĐK còn hiệu lực',
      icon: AlertTriangle,
      danger: expiredOrWithdrawn > 0,
    },
  ]

  return (
    <section className="stats three" aria-label="Thống kê tổng quan dữ liệu thuốc">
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
