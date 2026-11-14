import { useMemo } from 'react'
import { AlertCircle, CalendarClock, Send } from 'lucide-react'
import {
  AUDIENCE_OPTIONS,
  BODY_MAX,
  TITLE_MAX,
  getMinMaxVnScheduleLocalValues,
} from './broadcastUtils'

/**
 * BroadcastFormFields
 * Các trường nhập liệu dùng chung cho Form tạo mới và Modal chỉnh sửa chiến dịch:
 * - Đối tượng nhận (ALL / PATIENT / PHARMACIST)
 * - Thời điểm gửi: Gửi ngay / Hẹn giờ (giờ Việt Nam UTC+7, +5 phút đến +30 ngày)
 * - Tiêu đề (tối đa 65 ký tự, đếm trực tiếp & cảnh báo ngưỡng)
 * - Nội dung (tối đa 240 ký tự, đếm trực tiếp & cảnh báo ngưỡng)
 */
export default function BroadcastFormFields({
  idPrefix = 'bc',
  audience = '',
  title = '',
  body = '',
  sendMode = 'now',
  scheduledAtLocal = '',
  allowImmediateMode = true,
  errors = {},
  disabled = false,
  onChangeAudience,
  onChangeTitle,
  onChangeBody,
  onChangeSendMode,
  onChangeScheduledAt,
  onBlurTitle,
  onBlurBody,
  onBlurSchedule,
}) {
  const titleLen = title.length
  const bodyLen = body.length
  const titleOver = titleLen > TITLE_MAX
  const bodyOver = bodyLen > BODY_MAX
  const titleNear = !titleOver && titleLen >= Math.floor(TITLE_MAX * 0.85)
  const bodyNear = !bodyOver && bodyLen >= Math.floor(BODY_MAX * 0.85)

  const { min: minLocal, max: maxLocal } = useMemo(
    () => getMinMaxVnScheduleLocalValues(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sendMode, scheduledAtLocal]
  )

  const showSchedulePicker = !allowImmediateMode || sendMode === 'schedule'

  return (
    <>
      {/* 1. Đối tượng nhận */}
      <div className="form-field-group">
        <label className="field-label required" id={`${idPrefix}-audience-label`}>
          Đối tượng
        </label>
        <div
          className="audience-cards-grid"
          role="radiogroup"
          aria-labelledby={`${idPrefix}-audience-label`}
        >
          {AUDIENCE_OPTIONS.map((opt) => {
            const isSelected = audience === opt.value
            return (
              <div
                key={opt.value}
                role="radio"
                tabIndex={disabled ? -1 : 0}
                aria-checked={isSelected}
                className={`audience-radio-card ${isSelected ? 'selected' : ''}`}
                onClick={() => !disabled && onChangeAudience?.(opt.value)}
                onKeyDown={(e) => {
                  if (!disabled && (e.key === ' ' || e.key === 'Enter')) {
                    e.preventDefault()
                    onChangeAudience?.(opt.value)
                  }
                }}
              >
                <div className="radio-indicator">
                  <span className="inner-dot" />
                </div>
                <div className="card-content">
                  <div className="card-title-row">
                    <strong>{opt.label}</strong>
                  </div>
                  <p className="card-desc">{opt.description}</p>
                </div>
              </div>
            )
          })}
        </div>
        {errors.audience && (
          <span className="field-error-msg" role="alert">
            <AlertCircle className="icon-mini" /> {errors.audience}
          </span>
        )}
      </div>

      {/* 2. Thời điểm gửi (nếu cho phép chọn Gửi ngay / Hẹn giờ) */}
      {allowImmediateMode && (
        <div className="form-field-group">
          <span className="field-label required">Thời điểm gửi</span>
          <div
            role="radiogroup"
            aria-label="Chọn thời điểm gửi thông báo"
            style={{
              display: 'inline-grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              padding: 4,
              background: '#f3f4f6',
              borderRadius: 10,
              border: '1px solid var(--line)',
              width: 'min(360px, 100%)',
            }}
          >
            {[
              { value: 'now', label: 'Gửi ngay', Icon: Send },
              { value: 'schedule', label: 'Hẹn giờ', Icon: CalendarClock },
            ].map(({ value, label, Icon }) => {
              const active = sendMode === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  onClick={() => onChangeSendMode?.(value)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    borderRadius: 7,
                    border: active ? '1px solid var(--line)' : '1px solid transparent',
                    background: active ? '#fff' : 'transparent',
                    color: active ? 'var(--forest)' : 'var(--muted)',
                    fontWeight: active ? 600 : 500,
                    fontSize: 13.5,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon style={{ width: 14, height: 14 }} />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Bộ chọn ngày giờ Việt Nam (UTC+7) */}
      {showSchedulePicker && (
        <div className="form-field-group">
          <div className="label-with-counter">
            <label className="field-label required" htmlFor={`${idPrefix}-scheduled-at`}>
              Thời gian gửi (giờ Việt Nam)
            </label>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>
              +5 phút đến +30 ngày
            </span>
          </div>
          <input
            id={`${idPrefix}-scheduled-at`}
            type="datetime-local"
            className={`field-input ${errors.scheduled_at ? 'is-error' : ''}`}
            value={scheduledAtLocal}
            min={minLocal}
            max={maxLocal}
            disabled={disabled}
            onChange={(e) => onChangeScheduledAt?.(e.target.value)}
            onBlur={onBlurSchedule}
            style={{ maxWidth: 280 }}
          />
          {errors.scheduled_at ? (
            <span className="field-error-msg" role="alert">
              <AlertCircle className="icon-mini" /> {errors.scheduled_at}
            </span>
          ) : (
            <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
              Danh sách người nhận thực tế sẽ được lấy tại thời điểm gửi.
            </span>
          )}
        </div>
      )}

      {/* 3. Tiêu đề */}
      <div className="form-field-group">
        <div className="label-with-counter">
          <label htmlFor={`${idPrefix}-title`} className="field-label required">
            Tiêu đề thông báo
          </label>
          <span
            className={`char-counter ${titleOver ? 'exceeded' : titleNear ? 'warning' : ''}`}
            aria-live="polite"
          >
            {titleLen} / {TITLE_MAX}
          </span>
        </div>
        <input
          id={`${idPrefix}-title`}
          type="text"
          value={title}
          disabled={disabled}
          onChange={(e) => onChangeTitle?.(e.target.value)}
          onBlur={onBlurTitle}
          placeholder="Ví dụ: Nhắc nhở cập nhật lịch uống thuốc định kỳ…"
          className={`field-input ${errors.title || titleOver ? 'is-error' : ''}`}
        />
        {(errors.title || titleOver) && (
          <span className="field-error-msg" role="alert">
            <AlertCircle className="icon-mini" />{' '}
            {errors.title || `Tiêu đề không được vượt quá ${TITLE_MAX} ký tự`}
          </span>
        )}
      </div>

      {/* 4. Nội dung chi tiết */}
      <div className="form-field-group">
        <div className="label-with-counter">
          <label htmlFor={`${idPrefix}-body`} className="field-label required">
            Nội dung thông báo
          </label>
          <span
            className={`char-counter ${bodyOver ? 'exceeded' : bodyNear ? 'warning' : ''}`}
            aria-live="polite"
          >
            {bodyLen} / {BODY_MAX}
          </span>
        </div>
        <textarea
          id={`${idPrefix}-body`}
          rows={5}
          value={body}
          disabled={disabled}
          onChange={(e) => onChangeBody?.(e.target.value)}
          onBlur={onBlurBody}
          placeholder="Nhập nội dung ngắn gọn, rõ ràng mà bạn muốn gửi tới người nhận…"
          className={`field-textarea ${errors.body || bodyOver ? 'is-error' : ''}`}
        />
        {(errors.body || bodyOver) && (
          <span className="field-error-msg" role="alert">
            <AlertCircle className="icon-mini" />{' '}
            {errors.body || `Nội dung không được vượt quá ${BODY_MAX} ký tự`}
          </span>
        )}
      </div>
    </>
  )
}
