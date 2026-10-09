import { HeartHandshake, Home, ShieldAlert, UsersRound } from 'lucide-react'

/**
  * UserStats component
  * 4 thẻ thống kê tổng quan: Tổng người dùng, Chủ hộ gia đình, Thành viên gia đình, Tài khoản bị khóa/cấm
  */
export default function UserStats({ stats = {} }) {
  const totalUsers = stats.total_patients ?? stats.total_users ?? stats.total ?? 0
  const totalHeads = stats.total_caregivers ?? stats.total_heads ?? stats.total_head_of_household ?? 0
  const totalMembers = stats.connected_members ?? stats.total_members ?? stats.total_family_members ?? 0
  const totalLockedBanned = stats.total_locked_banned ?? stats.locked ?? 0
  const activeUsers = Math.max(0, totalUsers - totalLockedBanned)

  const items = [
    {
      label: 'TỔNG SỐ NGƯỜI DÙNG',
      value: totalUsers,
      detail: `${activeUsers} tài khoản đã đăng ký trên hệ thống`,
      icon: UsersRound,
      danger: false,
    },
    {
      label: 'CHỦ HỘ & CHĂM SÓC',
      value: totalHeads,
      detail: 'Đại diện quản lý hồ sơ sức khỏe gia đình',
      icon: Home,
      danger: false,
    },
    {
      label: 'THÀNH VIÊN ĐƯỢC CHĂM SÓC',
      value: totalMembers,
      detail: 'Người thân liên kết theo dõi y tế',
      icon: HeartHandshake,
      danger: false,
    },
    {
      label: 'TỔNG SỐ TÀI KHOẢN HẠN CHẾ',
      value: totalLockedBanned,
      detail:
        totalLockedBanned > 0
          ? `${totalLockedBanned} tài khoản tạm khóa hoặc cấm`
          : 'Không có tài khoản bị hạn chế',
      icon: ShieldAlert,
      danger: totalLockedBanned > 0,
    },
  ]

  return (
    <section className="stats" aria-label="Thống kê tổng quan người dùng">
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
