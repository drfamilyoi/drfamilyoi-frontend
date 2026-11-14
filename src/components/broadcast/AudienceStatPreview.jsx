import { AlertCircle, Info, RefreshCw } from 'lucide-react'

const TOKEN_TOOLTIP =
  'Số lượng người dùng có thiết bị đăng ký nhận thông báo đẩy. Người dùng chưa đăng ký thiết bị vẫn nhận được thông báo trong hộp thông báo trên ứng dụng.'

/**
 * AudienceStatPreview
 * Hiển thị số liệu dự kiến từ API /admin/broadcasts/preview:
 * - Tổng mục tiêu (total_targets)
 * - Thiết bị đăng ký thông báo (with_token) kèm tooltip (i)
 * - Chưa có token (without_token)
 */
export default function AudienceStatPreview({
  previewData,
  loading = false,
  error = null,
  isScheduled = false,
  onRetry,
}) {
  const hasAudience = Boolean(previewData) || loading || Boolean(error)
  const total = Number(previewData?.total_targets || 0)
  const withToken = Number(previewData?.with_token || 0)
  const withoutToken = Number(previewData?.without_token || 0)

  const percentReceive = total > 0 ? Math.round((withToken / total) * 100) : 0

  return (
    <div className="panel dash-panel recipient-stat-panel">
      <div className="panel-header-simple">
        <div>
          <h2 className="section-title">Số liệu dự kiến người nhận</h2>
          <p className="section-sub">
            {hasAudience
              ? 'Thống kê tài khoản và thiết bị tại thời điểm hiện tại'
              : 'Chọn đối tượng nhận bên dưới để xem số liệu dự kiến'}
          </p>
        </div>
        {loading && (
          <span className="loading-badge">
            <RefreshCw className="spin-icon" style={{ width: 13, height: 13 }} /> Đang tải…
          </span>
        )}
      </div>

      {error ? (
        <div className="recipient-error-strip" role="alert">
          <AlertCircle className="icon-sm" />
          <span>{error}</span>
          {onRetry && (
            <button type="button" className="btn secondary sm" onClick={onRetry} style={{ marginLeft: 'auto' }}>
              Thử lại
            </button>
          )}
        </div>
      ) : loading ? (
        <div className="recipient-skeleton-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : (
        <>
          <div className="recipient-stats-grid">
            <div className="recipient-card">
              <span className="stat-label">Tổng mục tiêu</span>
              <strong className="stat-val">{hasAudience ? total.toLocaleString('vi-VN') : '—'}</strong>
              <small className="stat-desc">Tài khoản thuộc đối tượng</small>
            </div>

            <div className="recipient-card highlight-success">
              <span
                className="stat-label"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                title={TOKEN_TOOLTIP}
              >
                <span>Thiết bị đăng ký thông báo</span>
                <Info
                  aria-label={TOKEN_TOOLTIP}
                  style={{ width: 13, height: 13, color: 'var(--forest)', cursor: 'help', flexShrink: 0 }}
                />
              </span>
              <strong className="stat-val text-forest">
                {hasAudience ? withToken.toLocaleString('vi-VN') : '—'}
              </strong>
              <small className="stat-desc">
                {hasAudience ? `${percentReceive}% đã bật thông báo` : 'Đã bật thông báo'}
              </small>
            </div>

            <div
              className="recipient-card"
              title="Người dùng chưa đăng ký thiết bị vẫn nhận được thông báo trong Hộp thông báo trên ứng dụng"
            >
              <span className="stat-label">Chưa đăng ký thiết bị</span>
              <strong className="stat-val text-muted">
                {hasAudience ? withoutToken.toLocaleString('vi-VN') : '—'}
              </strong>
              <small className="stat-desc">Nhận qua Hộp thông báo</small>
            </div>
          </div>

          {hasAudience && (
            <div className="delivery-rate-bar" aria-label={`Tỷ lệ thiết bị đăng ký thông báo: ${percentReceive}%`}>
              <div className="bar-track">
                <div
                  className="bar-fill-received"
                  style={{ width: `${percentReceive}%` }}
                />
              </div>
              <div className="bar-meta">
                <span>
                  Thiết bị đăng ký thông báo: <strong>{percentReceive}%</strong> ({withToken.toLocaleString('vi-VN')} / {total.toLocaleString('vi-VN')})
                </span>
              </div>
            </div>
          )}

          <div
            style={{
              marginTop: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--line)',
              fontSize: 12,
              color: 'var(--muted)',
              lineHeight: 1.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
            }}
          >
            {isScheduled && (
              <span>
                • Với lịch hẹn giờ: danh sách người nhận thực tế sẽ được lấy <strong>tại thời điểm gửi</strong>.
              </span>
            )}
            <span>
              • Mọi người dùng thuộc đối tượng (kể cả chưa bật thông báo trên thiết bị) đều nhận được thông báo trong{' '}
              <strong>Hộp thông báo (mục Chung)</strong> của ứng dụng.
            </span>
          </div>
        </>
      )}
    </div>
  )
}
