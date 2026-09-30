import {
  MessageSquareWarning,
  ShieldCheck,
  WalletCards,
  ArrowRight,
} from 'lucide-react'

function fmtCurrency(n) {
  if (!n && n !== 0) return '0₫'
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'tr₫'
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'k₫'
  return n + '₫'
}

/**
 * PriorityTasks component
 * Phím tắt điều hướng nhanh tới các tác vụ ưu tiên cần xử lý.
 */
export default function PriorityTasks({ stats, navigate }) {
  const tasks = [
    {
      to: '/pharmacists/approval',
      icon: ShieldCheck,
      title: `${stats?.pending_pharmacists_app ?? '—'} hồ sơ dược sĩ`,
      sub: 'Chờ xác thực chứng chỉ hành nghề',
    },
    {
      to: '/withdrawals',
      icon: WalletCards,
      title: `${stats?.pending_withdraw_requests ?? '—'} yêu cầu rút tiền`,
      sub: stats?.pending_withdraw_amount
        ? `Tổng cộng ${fmtCurrency(stats.pending_withdraw_amount)}`
        : 'Không có yêu cầu chờ xử lý',
    },
    {
      to: '/tickets',
      icon: MessageSquareWarning,
      title: `${stats?.unresolved_reports ?? '—'} khiếu nại người dùng`,
      sub: stats?.unresolved_reports > 0 ? 'Cần phản hồi sớm' : 'Đã xử lý tất cả',
    },
  ]

  return (
    <article className="panel priority-panel">
      <div className="panel-title">
        <div>
          <div className="eyebrow">TÁC VỤ QUẢN TRỊ</div>
          <h2>Công việc ưu tiên</h2>
        </div>
      </div>
      <div className="priority-grid">
        {tasks.map(({ to, icon: Icon, title, sub }) => (
          <button
            key={to}
            type="button"
            onClick={() => navigate?.(to)}
            className="priority-task-btn"
          >
            <Icon className="priority-task-icon" aria-hidden="true" />
            <div className="priority-task-text">
              <strong>{title}</strong>
              <small>{sub}</small>
            </div>
            <ArrowRight className="priority-task-arrow" aria-hidden="true" />
          </button>
        ))}
      </div>
    </article>
  )
}
