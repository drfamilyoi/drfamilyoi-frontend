import { useEffect } from 'react'
import { RefreshCw, Send, X } from 'lucide-react'
import { AUDIENCE_MAP } from './broadcastUtils'

/**
 * BroadcastConfirmDialog
 * Hộp thoại xác nhận phát thông báo đồng bộ theo ngôn ngữ thiết kế dự án (ud-head / ud-list / ud-row)
 */
export default function BroadcastConfirmDialog({
  open = false,
  formValues = {},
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
  const isSendDisabled = submitting || (isTargetAll && !confirmSafetyCheck) || withToken === 0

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
          borderRadius: 24,
          border: '1px solid var(--line)',
          width: 'min(540px, 100%)',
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
            padding: '15px 22px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2
            id="confirm-dialog-title"
            style={{
              fontFamily: 'var(--serif)',
              fontSize: 18,
              fontWeight: 600,
              color: 'var(--forest)',
              margin: 0,
            }}
          >
            Xác nhận gửi thông báo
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
                <dt>Thiết bị sẽ nhận</dt>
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
              {withoutToken > 0 && !previewLoading && (
                <div className="ud-row">
                  <dt>Tài khoản bỏ qua</dt>
                  <dd style={{ color: 'var(--muted)' }}>
                    {withoutToken.toLocaleString('vi-VN')} (chưa đăng ký thiết bị)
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
            Lưu ý: Thông báo đẩy sẽ được phát trực tiếp đến thiết bị người dùng ngay sau khi xác nhận và không thể thu hồi.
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

          {withToken === 0 && !previewLoading && (
            <div
              role="alert"
              style={{
                padding: '10px 14px',
                background: 'var(--redp)',
                color: 'var(--red)',
                borderRadius: 6,
                fontSize: 13,
              }}
            >
              Nhóm đối tượng này hiện chưa có thiết bị nào đăng ký nhận thông báo.
            </div>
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
                <span>Đang gửi ({withToken.toLocaleString('vi-VN')} thiết bị)…</span>
              </>
            ) : (
              <>
                <Send style={{ width: 15, height: 15 }} />
                <span>Xác nhận gửi</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
