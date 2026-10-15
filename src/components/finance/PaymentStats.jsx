import { AlertTriangle, CheckCircle2, Clock, CreditCard } from 'lucide-react'

/**
 * PaymentStats component
 * 3 thẻ chỉ số của trang Thanh toán, đồng bộ với PharmacistStats & ReportStats.
 * `counts` là số dòng theo trạng thái (lấy từ `total` của máy chủ), null khi đang tải.
 */
export default function PaymentStats({ tab, counts }) {
  const items = tab === 'payouts' ? payoutItems(counts) : subscriptionItems(counts)

  return (
    <section className="stats three" aria-label="Thống kê tổng quan thanh toán">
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
            <strong style={{ fontSize: 28, margin: '14px 0 6px' }}>{counts ? it.value : '—'}</strong>
            <p style={{ fontSize: 12 }}>{counts ? it.detail : 'Đang tải…'}</p>
          </article>
        )
      })}
    </section>
  )
}

function subscriptionItems(c) {
  const paid = c?.PAID ?? 0
  const pending = c?.PENDING ?? 0
  const failed = c?.FAILED ?? 0
  const cancelled = c?.CANCELLED ?? 0
  const total = paid + pending + failed + cancelled
  const rate = total > 0 ? Math.round((paid / total) * 100) : 0

  return [
    {
      label: 'TỔNG GIAO DỊCH',
      value: total,
      detail: `${paid} thành công · ${rate}% tỷ lệ thành công`,
      icon: CreditCard,
      danger: false,
    },
    {
      label: 'ĐANG CHỜ',
      value: pending,
      detail: pending > 0 ? 'Chờ cổng thanh toán xác nhận' : 'Không có giao dịch treo',
      icon: Clock,
      danger: false,
    },
    {
      label: 'THẤT BẠI / ĐÃ HUỶ',
      value: failed + cancelled,
      detail: `${failed} thất bại · ${cancelled} đã huỷ`,
      icon: AlertTriangle,
      danger: failed > 0,
    },
  ]
}

function payoutItems(c) {
  const paid = c?.PAID ?? 0
  const pending = c?.PENDING ?? 0
  const overdue = c?.OVERDUE ?? 0

  return [
    {
      label: 'ĐÃ CHI TRẢ',
      value: paid,
      detail: 'Khoản đã ghi nhận chuyển khoản',
      icon: CheckCircle2,
      danger: false,
    },
    {
      label: 'CHỜ TRẢ',
      value: pending,
      detail: pending > 0 ? 'Trong hạn trả ngày 05' : 'Không có khoản chờ trả',
      icon: Clock,
      danger: false,
    },
    {
      label: 'QUÁ HẠN',
      value: overdue,
      detail: overdue > 0 ? 'Ghi nhận ở trang Chi trả dược sĩ' : 'Không có khoản quá hạn',
      icon: AlertTriangle,
      danger: overdue > 0,
    },
  ]
}
