import { CheckCircle2, AlertOctagon, RotateCcw, FileText, ArrowRight } from 'lucide-react'
import { AUDIENCE_MAP, formatVnDateTime } from './broadcastUtils'

/**
 * BroadcastResultView
 * Màn hình tóm tắt kết quả sau khi hoàn tất lượt gửi thông báo:
 * - COMPLETED / FAILED
 * - Số thành công / thất bại / bỏ qua
 * - Nút xem chi tiết đợt gửi hoặc soạn thông báo mới
 */
export default function BroadcastResultView({
  result,
  onReset,
  onViewHistoryItem,
}) {
  if (!result) return null

  const isSuccess = result.status === 'COMPLETED'
  const total = Number(result.total_targets || 0)
  const successCount = Number(result.success_count || 0)
  const failureCount = Number(result.failure_count || 0)
  const skippedCount = Number(result.skipped_count || 0)
  const audience = AUDIENCE_MAP[result.target_audience] || AUDIENCE_MAP.ALL

  return (
    <div className="broadcast-result-card panel dash-panel">
      <div className={`result-hero-badge ${isSuccess ? 'success' : 'failure'}`}>
        {isSuccess ? (
          <CheckCircle2 className="hero-icon" aria-hidden="true" />
        ) : (
          <AlertOctagon className="hero-icon" aria-hidden="true" />
        )}
        <h2>{isSuccess ? 'Đã hoàn tất đợt phát thông báo!' : 'Đợt phát thông báo gặp sự cố!'}</h2>
        <p className="hero-sub">
          {isSuccess
            ? `Hệ thống đã gửi thông báo đến ${successCount.toLocaleString('vi-VN')} thiết bị của ${audience.fullLabel}.`
            : 'Đã có lỗi trong quá trình kết nối hoặc phát tin qua Google FCM.'}
        </p>
      </div>

      <div className="result-stats-summary">
        <div className="res-stat-col">
          <span className="res-stat-label">Tổng chỉ tiêu</span>
          <strong className="res-stat-num">{total.toLocaleString('vi-VN')}</strong>
        </div>
        <div className="res-stat-col success">
          <span className="res-stat-label">Thành công</span>
          <strong className="res-stat-num text-success">{successCount.toLocaleString('vi-VN')}</strong>
        </div>
        <div className="res-stat-col failure">
          <span className="res-stat-label">Thất bại</span>
          <strong className="res-stat-num text-danger">{failureCount.toLocaleString('vi-VN')}</strong>
        </div>
        <div className="res-stat-col skipped">
          <span className="res-stat-label">Bỏ qua</span>
          <strong className="res-stat-num text-muted">{skippedCount.toLocaleString('vi-VN')}</strong>
        </div>
      </div>

      <div className="result-details-box">
        <div className="detail-item">
          <span className="lbl">Mã đợt gửi:</span>
          <code className="val">#{result.id}</code>
        </div>
        <div className="detail-item">
          <span className="lbl">Tiêu đề:</span>
          <strong className="val">{result.title}</strong>
        </div>
        <div className="detail-item">
          <span className="lbl">Thời điểm gửi:</span>
          <span className="val">{formatVnDateTime(result.sent_at || result.created_at)}</span>
        </div>
      </div>

      <div className="result-actions-footer">
        <button
          type="button"
          className="btn secondary"
          onClick={onReset}
        >
          <RotateCcw className="icon-sm" /> Soạn thông báo mới
        </button>
        <button
          type="button"
          className="btn primary-forest"
          onClick={() => onViewHistoryItem?.(result.id)}
        >
          <FileText className="icon-sm" /> Xem chi tiết đợt gửi <ArrowRight className="icon-sm" />
        </button>
      </div>
    </div>
  )
}
