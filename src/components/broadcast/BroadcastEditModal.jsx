import { useEffect, useState } from 'react'
import { AlertCircle, RefreshCw, Save, X } from 'lucide-react'
import { updateBroadcast } from '../../services/api'
import BroadcastFormFields from './BroadcastFormFields'
import {
  extractApiErrorMessage,
  toVnDateTimeLocalValue,
  validateBroadcastForm,
  vnDateTimeLocalToIso,
} from './broadcastUtils'

/**
 * BroadcastEditModal
 * Modal chỉnh sửa chiến dịch đang ở trạng thái SCHEDULED (PUT /admin/broadcasts/{id}).
 * Dùng chung BroadcastFormFields & validateBroadcastForm với form tạo mới.
 */
export default function BroadcastEditModal({
  open = false,
  broadcast = null,
  onClose,
  onUpdated,
  onConflict,
}) {
  const [audience, setAudience] = useState(() => broadcast?.target_audience || 'ALL')
  const [title, setTitle] = useState(() => broadcast?.title || '')
  const [body, setBody] = useState(() => broadcast?.body || '')
  const [scheduledAtLocal, setScheduledAtLocal] = useState(() =>
    toVnDateTimeLocalValue(broadcast?.scheduled_at)
  )
  const [touched, setTouched] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, submitting, onClose])

  if (!open || !broadcast) return null

  const validation = validateBroadcastForm({
    title,
    body,
    audience,
    sendMode: 'schedule',
    scheduledAtLocal,
  })

  const visibleErrors = {
    title: touched.title ? validation.errors.title : '',
    body: touched.body ? validation.errors.body : '',
    scheduled_at: touched.scheduled_at ? validation.errors.scheduled_at : '',
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setTouched({ title: true, body: true, scheduled_at: true })
    setSubmitError('')

    if (!validation.valid) return

    const scheduledIso = vnDateTimeLocalToIso(scheduledAtLocal)
    if (!scheduledIso) return

    setSubmitting(true)
    try {
      const updated = await updateBroadcast(broadcast.id, {
        title: title.trim(),
        body: body.trim(),
        audience,
        scheduled_at: scheduledIso,
      })
      onUpdated?.(updated)
    } catch (err) {
      const status = err?.status || err?.response?.status
      const msg = extractApiErrorMessage(err, 'Không thể cập nhật lịch gửi thông báo.')
      if (status === 409 || status === 404) {
        onConflict?.(msg)
        onClose?.()
        return
      }
      setSubmitError(msg)
    } finally {
      setSubmitting(false)
    }
  }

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
      onClick={() => !submitting && onClose?.()}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-broadcast-title"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 12,
          border: '1px solid var(--line)',
          borderTop: '4px solid var(--forest)',
          width: 'min(580px, 100%)',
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
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2
              id="edit-broadcast-title"
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: 'var(--forest)',
                margin: 0,
              }}
            >
              Chỉnh sửa lịch gửi
            </h2>
          </div>
          <button
            type="button"
            className="ud-head-close"
            disabled={submitting}
            onClick={() => onClose?.()}
            aria-label="Đóng hộp thoại"
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            flex: 1,
          }}
        >
          <div
            style={{
              padding: '20px 22px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {submitError && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: 'var(--redp)',
                  color: 'var(--red)',
                  fontSize: 13.5,
                }}
              >
                <AlertCircle style={{ width: 16, height: 16, flexShrink: 0, marginTop: 2 }} />
                <span>{submitError}</span>
              </div>
            )}

            <BroadcastFormFields
              idPrefix={`edit-bc-${broadcast.id}`}
              audience={audience}
              title={title}
              body={body}
              sendMode="schedule"
              scheduledAtLocal={scheduledAtLocal}
              allowImmediateMode={false}
              errors={visibleErrors}
              disabled={submitting}
              onChangeAudience={setAudience}
              onChangeTitle={(val) => {
                setTitle(val)
                if (!touched.title) setTouched((prev) => ({ ...prev, title: true }))
              }}
              onChangeBody={(val) => {
                setBody(val)
                if (!touched.body) setTouched((prev) => ({ ...prev, body: true }))
              }}
              onChangeScheduledAt={(val) => {
                setScheduledAtLocal(val)
                if (!touched.scheduled_at) setTouched((prev) => ({ ...prev, scheduled_at: true }))
              }}
              onBlurTitle={() => setTouched((prev) => ({ ...prev, title: true }))}
              onBlurBody={() => setTouched((prev) => ({ ...prev, body: true }))}
              onBlurSchedule={() => setTouched((prev) => ({ ...prev, scheduled_at: true }))}
            />
          </div>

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
              onClick={() => onClose?.()}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn primary-forest"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <RefreshCw className="spin-icon" style={{ width: 15, height: 15 }} />
                  <span>Đang lưu…</span>
                </>
              ) : (
                <>
                  <Save style={{ width: 15, height: 15 }} />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
