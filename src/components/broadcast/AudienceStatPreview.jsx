import { AlertCircle, RefreshCw } from 'lucide-react'

/**
 * AudienceStatPreview
 * Hiển thị số liệu ước tính người nhận từ API /admin/broadcasts/preview:
 * - Đủ điều kiện (total_targets)
 * - Sẽ nhận thông báo (with_token)
 * - Sẽ bị bỏ qua (without_token)
 */
export default function AudienceStatPreview({
  previewData,
  loading = false,
  error = null,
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
          <h2 className="section-title">Ước tính người nhận</h2>
          <p className="section-sub">
            {hasAudience
              ? 'Số lượng tài khoản và thiết bị đủ điều kiện nhận thông báo đẩy'
              : 'Chọn đối tượng nhận bên dưới để xem số lượng thiết bị thực tế'}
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
              <span className="stat-label">Đủ điều kiện</span>
              <strong className="stat-val">{hasAudience ? total.toLocaleString('vi-VN') : '—'}</strong>
              <small className="stat-desc">Tài khoản thuộc nhóm</small>
            </div>

            <div className="recipient-card highlight-success">
              <span className="stat-label">Sẽ nhận thông báo</span>
              <strong className="stat-val text-forest">
                {hasAudience ? withToken.toLocaleString('vi-VN') : '—'}
              </strong>
              <small className="stat-desc">
                {hasAudience ? `${percentReceive}% có thiết bị đăng ký` : 'Có token thiết bị'}
              </small>
            </div>

            <div
              className="recipient-card"
              title="Chưa đăng nhập hoặc chưa cấp quyền nhận thông báo trên thiết bị nào"
            >
              <span className="stat-label">Sẽ bị bỏ qua</span>
              <strong className="stat-val text-muted">
                {hasAudience ? withoutToken.toLocaleString('vi-VN') : '—'}
              </strong>
              <small className="stat-desc">Chưa đăng ký thiết bị</small>
            </div>
          </div>

          {hasAudience && (
            <div className="delivery-rate-bar" aria-label={`Độ phủ thông báo: ${percentReceive}%`}>
              <div className="bar-track">
                <div
                  className="bar-fill-received"
                  style={{ width: `${percentReceive}%` }}
                />
              </div>
              <div className="bar-meta">
                <span>
                  Độ phủ thiết bị: <strong>{percentReceive}%</strong> ({withToken.toLocaleString('vi-VN')} / {total.toLocaleString('vi-VN')})
                </span>
                {withToken === 0 && total > 0 && (
                  <span className="alert-zero-note">
                    Chưa có thiết bị nào đăng ký nhận thông báo
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
