import { Smartphone, Bell, Clock } from 'lucide-react'

/**
 * DeviceNotificationPreview
 * Trực quan hóa thông báo đẩy chân thực theo 2 chế độ:
 * - Màn hình khóa (Lock Screen notification card)
 * - Thanh thông báo nổi (Heads-up banner)
 */
export default function DeviceNotificationPreview({
  title,
  body,
  previewMode = 'lockscreen', // 'lockscreen' | 'headsup'
  onModeChange,
}) {
  const displayTitle = title?.trim() || 'Tiêu đề thông báo'
  const displayBody = body?.trim() || 'Nội dung thông báo sẽ hiển thị trực quan tại đây trên thiết bị của người dùng…'
  const isPlaceholder = !title?.trim() && !body?.trim()

  return (
    <div className="dash-panel device-preview-box">
      <div className="device-preview-header">
        <div className="preview-label-group">
          <Smartphone className="icon-sm" aria-hidden="true" />
          <span className="preview-title">Mô phỏng hiển thị trên thiết bị</span>
        </div>
        <div className="preview-mode-switch" role="tablist" aria-label="Chế độ xem trước thông báo">
          <button
            type="button"
            role="tab"
            aria-selected={previewMode === 'lockscreen'}
            className={`mode-btn ${previewMode === 'lockscreen' ? 'active' : ''}`}
            onClick={() => onModeChange?.('lockscreen')}
          >
            Màn hình khóa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewMode === 'headsup'}
            className={`mode-btn ${previewMode === 'headsup' ? 'active' : ''}`}
            onClick={() => onModeChange?.('headsup')}
          >
            Biểu ngữ nổi
          </button>
        </div>
      </div>

      <div className={`phone-shell ${previewMode}`}>
        {previewMode === 'lockscreen' ? (
          <div className="phone-screen lockscreen-bg">
            <div className="phone-notch">
              <span className="notch-camera" />
              <span className="notch-speaker" />
            </div>

            <div className="phone-time-widget">
              <div className="phone-clock">09:41</div>
              <div className="phone-date">Thứ Sáu, 30 tháng 10</div>
            </div>

            {/* Notification Card on Lock Screen */}
            <div className={`phone-notification-card ${isPlaceholder ? 'is-placeholder' : ''}`}>
              <div className="notif-header">
                <div className="notif-brand">
                  <div className="app-icon-mini">
                    <img src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                    <Bell className="fallback-bell" aria-hidden="true" />
                  </div>
                  <strong className="app-name">DRFAMILYOI</strong>
                  <span className="notif-dot">•</span>
                  <span className="notif-time">vừa xong</span>
                </div>
              </div>
              <div className="notif-content">
                <h4 className="notif-title">{displayTitle}</h4>
                <p className="notif-body">{displayBody}</p>
              </div>
            </div>

            <div className="phone-bottom-bar">
              <div className="quick-actions">
                <span className="quick-circle" />
                <span className="quick-circle" />
              </div>
              <div className="home-indicator" />
            </div>
          </div>
        ) : (
          <div className="phone-screen app-bg">
            <div className="phone-notch">
              <span className="notch-camera" />
              <span className="notch-speaker" />
            </div>

            {/* Heads-up Banner */}
            <div className={`heads-up-banner ${isPlaceholder ? 'is-placeholder' : ''}`}>
              <div className="banner-icon-col">
                <div className="app-icon-headsup">
                  <img src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  <Bell className="fallback-bell" aria-hidden="true" />
                </div>
              </div>
              <div className="banner-text-col">
                <div className="banner-top-row">
                  <span className="banner-app-title">DrFamilyOi</span>
                  <span className="banner-time">
                    <Clock style={{ width: 10, height: 10, marginRight: 2 }} /> bây giờ
                  </span>
                </div>
                <div className="banner-title">{displayTitle}</div>
                <div className="banner-body">{displayBody}</div>
              </div>
            </div>

            <div className="app-mock-content">
              <div className="mock-card" />
              <div className="mock-card short" />
            </div>

            <div className="phone-bottom-bar">
              <div className="home-indicator" />
            </div>
          </div>
        )}
      </div>

      <p className="preview-disclaimer">
        * Hình ảnh hiển thị mô phỏng thực tế. Giao diện có thể thay đổi tùy thuộc vào hệ điều hành (Android / iOS) và kích cỡ màn hình thiết bị.
      </p>
    </div>
  )
}
