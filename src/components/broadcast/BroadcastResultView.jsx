import { CheckCircle2, Clock, AlertOctagon, RotateCcw, FileText } from 'lucide-react'
import { AUDIENCE_MAP, STATUS_MAP, formatVnDateTime, getShortUserId } from './broadcastUtils'

/**
 * BroadcastResultView
 * Màn hình tóm tắt kết quả sau khi gửi hoặc lên lịch thông báo
 */
export default function BroadcastResultView({
  result,
  onReset,
  onViewHistoryItem,
}) {
  if (!result) return null

  const isScheduled = result.status === 'SCHEDULED'
  const isSending = result.status === 'SENDING'
  const isSuccess = result.status === 'COMPLETED'
  const isPositive = isSuccess || isScheduled || isSending
  const total = Number(result.total_targets || 0)
  const successCount = Number(result.success_count || 0)
  const failureCount = Number(result.failure_count || 0)
  const skippedCount = Number(result.skipped_count || 0)
  const audience = AUDIENCE_MAP[result.target_audience] || AUDIENCE_MAP.ALL
  const statusMeta = STATUS_MAP[result.status] || {
    label: result.status,
    dotTone: isPositive ? 'positive' : 'danger',
  }

  const heroTitle = isScheduled
    ? 'Đã lên lịch gửi thông báo'
    : isSending
      ? 'Đang gửi thông báo'
      : isSuccess
        ? 'Đã hoàn tất gửi thông báo'
        : 'Gửi thông báo không thành công'

  const heroSub = isScheduled
    ? 'Bạn có thể chỉnh sửa hoặc huỷ lịch trong mục Lịch sử gửi trước khi đến giờ phát.'
    : isSending
      ? `Hệ thống đang gửi thông báo tới ${audience.fullLabel}.`
      : isSuccess
        ? `Thông báo đã được gửi đến ${successCount.toLocaleString('vi-VN')} thiết bị và hộp thông báo trên ứng dụng.`
        : 'Đã có sự cố khi kết nối đến dịch vụ gửi thông báo.'

  const IconComp = isScheduled ? Clock : isPositive ? CheckCircle2 : AlertOctagon

  return (
    <div
      className="panel dash-panel"
      style={{
        maxWidth: 580,
        margin: '24px auto',
        padding: '32px 32px 28px',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--line)',
        boxShadow: '0 2px 12px rgba(26, 57, 26, 0.04)',
        background: '#fff',
      }}
    >
      {/* ── Phần đầu trạng thái ── */}
      <div style={{ textAlign: 'center', marginBottom: 22 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: '50%',
            margin: '0 auto 14px',
            display: 'grid',
            placeItems: 'center',
            background: isScheduled ? '#eff6ff' : isPositive ? '#eef5ee' : 'var(--redp)',
            color: isScheduled ? '#0369a1' : isPositive ? 'var(--forest)' : 'var(--red)',
          }}
        >
          <IconComp style={{ width: 22, height: 22 }} aria-hidden="true" />
        </div>
        <h2
          style={{
            margin: '0 0 6px',
            fontSize: 20,
            fontWeight: 600,
            color: 'var(--ink)',
          }}
        >
          {heroTitle}
        </h2>
        <p
          style={{
            margin: '0 auto',
            maxWidth: 440,
            fontSize: 13.5,
            lineHeight: 1.55,
            color: 'var(--muted)',
          }}
        >
          {heroSub}
        </p>
      </div>

      {/* ── Thống kê nhanh (nếu đã gửi) ── */}
      {!isScheduled && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 10,
            marginBottom: 18,
          }}
        >
          {[
            { label: 'Tổng cộng', val: total, color: 'var(--ink)' },
            { label: 'Thành công', val: successCount, color: 'var(--forest)' },
            { label: 'Thất bại', val: failureCount, color: failureCount > 0 ? 'var(--red)' : 'var(--ink)' },
            { label: 'Chưa ĐK', val: skippedCount, color: 'var(--muted)' },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--line)',
                background: '#fafbfa',
                textAlign: 'center',
              }}
            >
              <span style={{ display: 'block', fontSize: 11.5, color: 'var(--muted)', marginBottom: 2 }}>
                {stat.label}
              </span>
              <strong style={{ fontSize: 16, fontWeight: 700, color: stat.color, fontVariantNumeric: 'tabular-nums' }}>
                {stat.val.toLocaleString('vi-VN')}
              </strong>
            </div>
          ))}
        </div>
      )}

      {/* ── Bảng tóm tắt thông tin ── */}
      <dl
        style={{
          margin: '0 0 24px',
          padding: '2px 16px',
          borderRadius: 10,
          border: '1px solid var(--line)',
          background: '#fafbfa',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            padding: '10px 0',
            borderBottom: '1px solid #eef2ed',
            fontSize: 13.5,
          }}
        >
          <dt style={{ color: 'var(--muted)', flexShrink: 0 }}>Tiêu đề</dt>
          <dd style={{ margin: 0, fontWeight: 600, color: 'var(--ink)', textAlign: 'right' }}>
            {result.title}
          </dd>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            padding: '10px 0',
            borderBottom: '1px solid #eef2ed',
            fontSize: 13.5,
          }}
        >
          <dt style={{ color: 'var(--muted)', flexShrink: 0 }}>Đối tượng</dt>
          <dd style={{ margin: 0, color: 'var(--ink)', textAlign: 'right' }}>
            {audience.fullLabel}
          </dd>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            padding: '10px 0',
            borderBottom: '1px solid #eef2ed',
            fontSize: 13.5,
          }}
        >
          <dt style={{ color: 'var(--muted)', flexShrink: 0 }}>
            {isScheduled ? 'Thời gian hẹn gửi' : 'Thời điểm gửi'}
          </dt>
          <dd style={{ margin: 0, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
            {formatVnDateTime(isScheduled ? result.scheduled_at : (result.sent_at || result.created_at))}
          </dd>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            padding: '10px 0',
            borderBottom: '1px solid #eef2ed',
            fontSize: 13.5,
          }}
        >
          <dt style={{ color: 'var(--muted)', flexShrink: 0 }}>Trạng thái</dt>
          <dd style={{ margin: 0 }}>
            <span className={`status ${statusMeta.dotTone || 'neutral'}`} style={{ fontSize: 12.5 }}>
              <i aria-hidden="true" />
              {statusMeta.label}
            </span>
          </dd>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            padding: '10px 0',
            fontSize: 13,
          }}
        >
          <dt style={{ color: 'var(--muted)', flexShrink: 0 }}>Mã chiến dịch</dt>
          <dd style={{ margin: 0, color: 'var(--muted)' }} title={String(result.id)}>
            #{getShortUserId(result.id)}
          </dd>
        </div>
      </dl>

      {/* ── Nút hành động đồng bộ bo góc ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
        }}
      >
        <button
          type="button"
          className="btn secondary"
          onClick={onReset}
          style={{ borderRadius: 8, justifyContent: 'center' }}
        >
          <RotateCcw className="icon-sm" />
          <span>Soạn thông báo mới</span>
        </button>
        <button
          type="button"
          className="btn primary-forest"
          onClick={() => onViewHistoryItem?.(result.id)}
          style={{ borderRadius: 8, justifyContent: 'center' }}
        >
          <FileText className="icon-sm" />
          <span>Xem chi tiết</span>
        </button>
      </div>
    </div>
  )
}
