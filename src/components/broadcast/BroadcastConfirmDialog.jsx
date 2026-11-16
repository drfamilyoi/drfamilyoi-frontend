import { useEffect } from 'react'
import { Clock, Info, RefreshCw, Send, X } from 'lucide-react'
import { AUDIENCE_MAP, formatVnDateTime } from './broadcastUtils'

/**
 * BroadcastConfirmDialog
 * Hộp thoại xác nhận phát thông báo đồng bộ theo ngôn ngữ thiết kế dự án (ud-head / ud-list / ud-row)
 */
export default function BroadcastConfirmDialog({
  open = false,
  formValues = {},
  sendMode = 'now',
  scheduledAtIso = null,
  previewData = null,
  previewLoading = false,
  submitting = false,
  confirmSafetyCheck = false,
  onToggleSafetyCheck,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, submitting, onClose])

  if (!open) return null

  const audienceMeta = AUDIENCE_MAP[formValues.audience] || AUDIENCE_MAP.ALL
  const totalTargets = Number(previewData?.total_targets ?? 0)
  const withToken = Number(previewData?.with_token ?? 0)
  const withoutToken = Number(previewData?.without_token ?? 0)
  const isTargetAll = formValues.audience === 'ALL'
  const isSchedule = sendMode === 'schedule'
  const isSendDisabled = submitting || (isTargetAll && !confirmSafetyCheck)

  return (
    <div
      className="backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(12, 24, 14, 0.65)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
      onClick={() => !submitting && onClose()}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 12,
          border: '1px solid var(--line)',
          borderTop: '4px solid var(--forest)',
          width: 'min(520px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header chuẩn dự án */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2
            id="confirm-dialog-title"
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: 'var(--forest)',
              margin: 0,
            }}
          >
            {isSchedule ? 'Xác nhận lên lịch gửi thông báo' : 'Xác nhận gửi thông báo'}
          </h2>

          <button
            type="button"
            className="ud-head-close"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        {/* Body */}
        <div
          style={{
            padding: '20px 22px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <section className="ud-section" style={{ margin: 0 }}>
            <dl className="ud-list">
              <div className="ud-row">
                <dt>Đối tượng nhận</dt>
                <dd style={{ fontWeight: 600 }}>{audienceMeta.fullLabel}</dd>
              </div>
              <div className="ud-row">
                <dt style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span>Thiết bị đăng ký thông báo</span>
                  <span
                    title="Số lượng người dùng có thiết bị đăng ký nhận thông báo đẩy. Người dùng chưa đăng ký thiết bị vẫn nhận được thông báo trong hộp thông báo trên ứng dụng."
                    style={{ display: 'inline-flex', color: 'var(--muted)', cursor: 'help' }}
                  >
                    <Info style={{ width: 13, height: 13 }} />
                  </span>
                </dt>
                <dd>
                  {previewLoading ? (
                    <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                      Đang kiểm tra số lượng…
                    </span>
                  ) : (
                    <strong style={{ color: 'var(--forest)', fontSize: 14 }}>
                      {withToken.toLocaleString('vi-VN')} / {totalTargets.toLocaleString('vi-VN')} tài khoản
                    </strong>
                  )}
                </dd>
              </div>
              {isSchedule && (
                <div className="ud-row">
                  <dt>Thời gian gửi</dt>
                  <dd style={{ fontWeight: 600, color: 'var(--forest)' }}>
                    {formatVnDateTime(scheduledAtIso)}
                  </dd>
                </div>
              )}
              {withoutToken > 0 && !previewLoading && (
                <div className="ud-row">
                  <dt>Chưa đăng ký thiết bị</dt>
                  <dd style={{ color: 'var(--muted)' }}>
                    {withoutToken.toLocaleString('vi-VN')} (vẫn nhận trong hộp thông báo ứng dụng)
                  </dd>
                </div>
              )}
              <div className="ud-row">
                <dt>Tiêu đề</dt>
                <dd style={{ fontWeight: 600 }}>{formValues.title}</dd>
              </div>
            </dl>
          </section>

          <div>
            <span
              style={{
                display: 'block',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: 6,
              }}
            >
              Nội dung thông báo
            </span>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 6,
                backgroundColor: '#f9fafb',
                border: '1px solid var(--line)',
                fontSize: 14,
                lineHeight: 1.55,
                color: 'var(--ink)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {formValues.body}
            </div>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: 13,
              color: 'var(--muted)',
              lineHeight: 1.5,
            }}
          >
            {isSchedule
              ? 'Lưu ý: Danh sách người nhận thực tế sẽ được lấy tại thời điểm gửi. Bạn vẫn có thể chỉnh sửa hoặc huỷ lịch trước khi chiến dịch bắt đầu gửi.'
              : 'Lưu ý: Thông báo sẽ được phát đến các thiết bị đã đăng ký và hộp thông báo trên app của tất cả người dùng thuộc đối tượng ngay sau khi xác nhận.'}
          </p>

          {isTargetAll && (
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '11px 14px',
                borderRadius: 6,
                background: '#f4f7f3',
                border: '1px solid #d4dfd2',
                fontSize: 13.5,
                lineHeight: 1.45,
                color: 'var(--ink)',
                cursor: submitting ? 'default' : 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={confirmSafetyCheck}
                disabled={submitting}
                onChange={(e) => onToggleSafetyCheck?.(e.target.checked)}
                style={{ marginTop: 3 }}
              />
              <span>
                Tôi xác nhận gửi thông báo này tới <strong>tất cả người dùng</strong> đang hoạt động trên hệ thống.
              </span>
            </label>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid var(--line)',
            background: '#fafbfa',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
          }}
        >
          <button
            type="button"
            className="btn secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Hủy
          </button>
          <button
            type="button"
            className="btn primary-forest"
            disabled={isSendDisabled}
            onClick={onConfirm}
          >
            {submitting ? (
              <>
                <RefreshCw className="spin-icon" style={{ width: 15, height: 15 }} />
                <span>
                  {isSchedule
                    ? 'Đang lên lịch…'
                    : `Đang gửi (${totalTargets.toLocaleString('vi-VN')} người dùng)…`}
                </span>
              </>
            ) : (
              <>
                {isSchedule ? (
                  <Clock style={{ width: 15, height: 15 }} />
                ) : (
                  <Send style={{ width: 15, height: 15 }} />
                )}
                <span>{isSchedule ? 'Lên lịch gửi' : 'Xác nhận gửi'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
