import {
  MessageSquareWarning,
  ShieldCheck,
  UsersRound,
  WalletCards,
} from 'lucide-react'

const DEFAULT_ACTIVITY = [
  { tone: 'green', icon: ShieldCheck, text: 'DS. Lê Hải Yến gửi hồ sơ xác thực', time: '8 phút trước' },
  { tone: 'red', icon: MessageSquareWarning, text: 'Khiếu nại cần xử lý #RP-2294', time: '12 phút trước' },
  { tone: 'gold', icon: WalletCards, text: 'DS. Trần Minh yêu cầu rút 4.850.000₫', time: '35 phút trước' },
  { tone: 'green', icon: UsersRound, text: 'Tài khoản Bệnh nhân mới BN-1042', time: '42 phút trước' },
]

/**
 * RecentActivity component
 * Nhật ký hoạt động gần đây của hệ thống quản trị DrFamilyOi.
 */
export default function RecentActivity({ items = DEFAULT_ACTIVITY }) {
  return (
    <article className="panel activity">
      <div className="panel-title">
        <div>
          <div className="eyebrow">NHẬT KÝ HỆ THỐNG</div>
          <h2>Hoạt động gần đây</h2>
        </div>
      </div>
      <div className="activity-list" role="feed" aria-label="Hoạt động gần đây">
        {items.map(({ tone, icon: Icon, text, time }) => (
          <div className="activity-row" key={text}>
            <span className={tone} aria-hidden="true">
              <Icon />
            </span>
            <p>
              {text}
              <small>{time}</small>
            </p>
          </div>
        ))}
      </div>
    </article>
  )
}
