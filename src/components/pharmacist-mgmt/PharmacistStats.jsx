import { Award, Clock, ShieldCheck, UserX } from 'lucide-react'

/**
 * PharmacistStats component
 * 4 thẻ chỉ số nhanh: Đã xác thực, Đang trực tuyến, Kinh nghiệm trung bình, Tạm ngưng
 */
export default function PharmacistStats({ stats = {} }) {
  const totalVerified = stats.total_verified ?? stats.total ?? 0
  const totalSuspended = stats.total_suspended ?? stats.suspended ?? 0
  const totalOnline = stats.total_online ?? stats.onDuty ?? 0
  const onlinePct =
    stats.online_percentage !== undefined
      ? Number(stats.online_percentage).toFixed(1)
      : totalVerified > 0
      ? ((totalOnline / totalVerified) * 100).toFixed(0)
      : '0'
  const avgExp =
    stats.average_experience !== undefined
      ? Number(stats.average_experience).toFixed(1)
      : stats.avgExp !== null && stats.avgExp !== undefined
      ? stats.avgExp
      : '—'
  const activeCount = Math.max(0, totalVerified - totalSuspended)

  const items = [
    {
      label: 'ĐÃ XÁC THỰC',
      value: totalVerified,
      detail: `${activeCount} dược sĩ đang hoạt động`,
      icon: ShieldCheck,
      danger: false,
    },
    {
      label: 'ĐANG TRỰC TUYẾN',
      value: totalOnline,
      detail: `${onlinePct}% tỷ lệ trực tuyến`,
      icon: Clock,
      danger: false,
    },
    {
      label: 'KINH NGHIỆM TRUNG BÌNH',
      value: avgExp !== '—' ? `${avgExp} năm` : '—',
      detail: 'Chuyên môn dược lâm sàng',
      icon: Award,
      danger: false,
    },
    {
      label: 'TẠM NGƯNG',
      value: totalSuspended,
      detail: totalSuspended > 0 ? 'Cần xem xét hoặc hỗ trợ' : 'Không có tài khoản bị khóa',
      icon: UserX,
      danger: totalSuspended > 0,
    },
  ]

  return (
    <section className="stats" aria-label="Thống kê tổng quan dược sĩ">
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
