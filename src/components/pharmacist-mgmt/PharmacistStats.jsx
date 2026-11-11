import { AlertTriangle, Clock, ShieldCheck, UserX } from 'lucide-react'

/**
 * PharmacistStats component
 * 4 thẻ chỉ số nhanh: Đã xác thực, Đang trực tuyến, Cần chú ý, Tạm ngưng
 */
export default function PharmacistStats({ stats = {} }) {
  const totalVerified = stats.total_verified ?? stats.total ?? 0
  const totalSuspended = stats.total_suspended ?? stats.suspended ?? 0
  const totalOnline = stats.total_online ?? stats.onDuty ?? 0
  const totalFlagged = stats.total_flagged ?? stats.flaggedCount ?? 0
  const onlinePct =
    stats.online_percentage !== undefined
      ? Number(stats.online_percentage).toFixed(1)
      : totalVerified > 0
      ? ((totalOnline / totalVerified) * 100).toFixed(0)
      : '0'
  const activeCount = Math.max(0, totalVerified - totalSuspended)

  const items = [
    {
      label: 'ĐÃ XÁC THỰC',
      value: totalVerified,
      detail: `${activeCount} dược sĩ đang hoạt động`,
      icon: ShieldCheck,
      danger: false,
      warn: false,
    },
    {
      label: 'ĐANG TRỰC TUYẾN',
      value: totalOnline,
      detail: `${onlinePct}% tỷ lệ trực tuyến`,
      icon: Clock,
      danger: false,
      warn: false,
    },
    {
      label: 'CẦN CHÚ Ý',
      value: totalFlagged,
      detail: totalFlagged > 0 ? `${totalFlagged} dược sĩ có cờ cảnh báo` : 'Không có cảnh báo khiếu nại',
      icon: AlertTriangle,
      danger: false,
      warn: totalFlagged > 0,
    },
    {
      label: 'TẠM NGƯNG',
      value: totalSuspended,
      detail: totalSuspended > 0 ? 'Cần xem xét hoặc hỗ trợ' : 'Không có tài khoản bị khóa',
      icon: UserX,
      danger: totalSuspended > 0,
      warn: false,
    },
  ]

  return (
    <section className="stats" aria-label="Thống kê tổng quan dược sĩ">
      {items.map((it) => {
        const Icon = it.icon
        return (
          <article
            key={it.label}
            className={`stat ${it.danger ? 'danger' : ''} ${it.warn ? 'warn' : ''}`}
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
