import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Send,
  RotateCcw,
  History,
  PenSquare,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import {
  getBroadcastPreview,
  createBroadcast,
  getBroadcasts,
} from '../services/api'
import { AUDIENCE_OPTIONS } from '../components/broadcast/broadcastUtils'
import AudienceStatPreview from '../components/broadcast/AudienceStatPreview'
import DeviceNotificationPreview from '../components/broadcast/DeviceNotificationPreview'
import BroadcastConfirmDialog from '../components/broadcast/BroadcastConfirmDialog'
import BroadcastResultView from '../components/broadcast/BroadcastResultView'
import BroadcastHistoryTable from '../components/broadcast/BroadcastHistoryTable'
import BroadcastDetailDrawer from '../components/broadcast/BroadcastDetailDrawer'

const TITLE_MAX = 100
const BODY_MAX = 500

/**
 * BroadcastNotification Page
 * Trang Quản trị viên phát sóng thông báo đẩy (Broadcast Push Notification) qua Google FCM
 */
export default function BroadcastNotification() {
  const [activeTab, setActiveTab] = useState('compose') // 'compose' | 'history'

  // Form compose states
  const [audience, setAudience] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [previewMode, setPreviewMode] = useState('lockscreen') // 'lockscreen' | 'headsup'

  // Errors inline
  const [fieldErrors, setFieldErrors] = useState({})
  const [globalError, setGlobalError] = useState(null)
  const [toast, setToast] = useState(null)

  // Audience preview state (API 1)
  const [previewData, setPreviewData] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState(null)
  const abortControllerRef = useRef(null)

  // Dialog and sending states
  const [confirmModalOpen, setConfirmModalOpen] = useState(false)
  const [confirmSafetyCheck, setConfirmSafetyCheck] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState(null)

  // History tab states (API 3)
  const [historyItems, setHistoryItems] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState(null)
  const [historyPagination, setHistoryPagination] = useState({
    page: 1,
    size: 10,
    totalItems: 0,
    totalPages: 1,
  })

  // Drawer detail state (API 4)
  const [selectedBroadcastId, setSelectedBroadcastId] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  // Cảnh báo khi người dùng rời trang trong lúc đang gửi
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (sending) {
        e.preventDefault()
        e.returnValue = 'Hệ thống đang tiến hành phát thông báo. Bạn có chắc chắn muốn rời trang?'
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [sending])

  // Fetch Audience Preview (API 1) with debounce & AbortController
  const fetchAudiencePreview = useCallback(async (targetAudience) => {
    if (!targetAudience) {
      setPreviewData(null)
      setPreviewError(null)
      return
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    const controller = new AbortController()
    abortControllerRef.current = controller

    setPreviewLoading(true)
    setPreviewError(null)

    try {
      const res = await getBroadcastPreview(targetAudience, {
        signal: controller.signal,
      })
      setPreviewData(res)
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') return
      console.warn('[BroadcastNotification] preview error:', err)
      setPreviewError(err.message || 'Không thể lấy số liệu ước tính người nhận.')
    } finally {
      setPreviewLoading(false)
    }
  }, [])

  // Auto-fetch preview on audience change via promise chain without sync setState
  useEffect(() => {
    if (!audience) return

    let active = true
    const controller = new AbortController()

    getBroadcastPreview(audience, { signal: controller.signal })
      .then((res) => {
        if (!active) return
        setPreviewData(res)
        setPreviewError(null)
      })
      .catch((err) => {
        if (!active || err.name === 'CanceledError' || err.name === 'AbortError') return
        console.warn('[BroadcastNotification] preview error:', err)
        setPreviewError(err.message || 'Không thể lấy số liệu ước tính người nhận.')
      })
      .finally(() => {
        if (active) setPreviewLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [audience])

  // Validate form client-side
  const validateForm = () => {
    const errors = {}
    if (!audience) {
      errors.audience = 'Vui lòng chọn đối tượng nhận thông báo.'
    }
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      errors.title = 'Vui lòng nhập tiêu đề thông báo.'
    } else if (trimmedTitle.length > TITLE_MAX) {
      errors.title = `Tiêu đề không được vượt quá ${TITLE_MAX} ký tự.`
    }

    const trimmedBody = body.trim()
    if (!trimmedBody) {
      errors.body = 'Vui lòng nhập nội dung thông báo.'
    } else if (trimmedBody.length > BODY_MAX) {
      errors.body = `Nội dung không được vượt quá ${BODY_MAX} ký tự.`
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Handle open confirm modal
  const handleOpenConfirm = async () => {
    setGlobalError(null)
    if (!validateForm()) return

    // Kiểm tra có thiết bị nhận hay không
    if (previewData && Number(previewData.with_token) === 0) {
      setFieldErrors((prev) => ({
        ...prev,
        audience: 'Nhóm người nhận hiện tại chưa có thiết bị nào đăng ký nhận thông báo (0 token).',
      }))
      return
    }

    // Refresh preview một lần nữa ngay trước khi mở dialog xác nhận để có số liệu mới nhất
    setConfirmModalOpen(true)
    setConfirmSafetyCheck(false)
    fetchAudiencePreview(audience)
  }

  // Handle Send Broadcast (API 2)
  const handleConfirmSend = async () => {
    setSending(true)
    setGlobalError(null)

    try {
      const payload = {
        title: title.trim(),
        body: body.trim(),
        audience,
      }

      const res = await createBroadcast(payload)
      setConfirmModalOpen(false)
      setSendResult(res)
      setToast('Đã phát thông báo thành công đến hệ thống người dùng!')

      // Cập nhật lại danh sách lịch sử ngầm ở nền
      fetchHistory(1)
    } catch (err) {
      console.error('[BroadcastNotification] send error:', err)
      const status = err.status || err.response?.status
      let errorMsg = 'Có lỗi xảy ra khi phát thông báo. Vui lòng kiểm tra lại.'

      if (status === 400) {
        errorMsg = err.response?.data?.message || err.message || 'Dữ liệu gửi không hợp lệ.'
      } else if (status === 403) {
        errorMsg = 'Bạn không có quyền thực hiện phát sóng thông báo hệ thống (Yêu cầu tài khoản Quản trị viên ADMIN).'
      } else if (status === 409) {
        errorMsg = 'Đang có một đợt phát thông báo khác đang chạy trên hệ thống. Vui lòng đợi trong giây lát và thử lại.'
      } else if (status === 502) {
        errorMsg = err.response?.data?.message || err.message || 'Máy chủ dịch vụ thông báo (Google FCM / Backend) phản hồi lỗi 502 (Bad Gateway). Vui lòng thử lại sau.'
      } else if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
        errorMsg = 'Hệ thống mất nhiều thời gian phân phát hoặc kết nối mạng bị gián đoạn. Vui lòng kiểm tra tab "Lịch sử" để xác nhận kết quả.'
        // Chuyển sang tab Lịch sử để người dùng kiểm tra trạng thái
        setActiveTab('history')
        fetchHistory(1)
      } else {
        errorMsg = err.message || errorMsg
      }

      setGlobalError(errorMsg)
      setConfirmModalOpen(false)
    } finally {
      setSending(false)
    }
  }

  // Reset form compose
  const handleResetForm = () => {
    setAudience('')
    setTitle('')
    setBody('')
    setFieldErrors({})
    setGlobalError(null)
    setSendResult(null)
    setPreviewData(null)
  }

  // Fetch History (API 3)
  const fetchHistory = useCallback(
    async (page = historyPagination.page, size = historyPagination.size) => {
      setHistoryLoading(true)
      setHistoryError(null)
      try {
        const res = await getBroadcasts({ page, size })
        const list = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : []
        setHistoryItems(list)
        setHistoryPagination({
          page: Number(res?.page || page),
          size: Number(res?.size || size),
          totalItems: Number(res?.total_items || list.length),
          totalPages: Number(res?.total_pages || Math.max(1, Math.ceil((res?.total_items || list.length) / size))),
        })
      } catch (err) {
        console.error('[BroadcastNotification] fetch history error:', err)
        setHistoryError(err.message || 'Không thể tải lịch sử phát thông báo.')
      } finally {
        setHistoryLoading(false)
      }
    },
    [historyPagination.page, historyPagination.size]
  )

  // Polling nếu có đợt gửi ở trạng thái SENDING
  const hasSendingItem = historyItems.some((item) => item.status === 'SENDING')

  useEffect(() => {
    let active = true
    if (activeTab !== 'history') return

    getBroadcasts({ page: historyPagination.page, size: historyPagination.size })
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : []
        setHistoryItems(list)
        setHistoryError(null)
        setHistoryPagination((prev) => ({
          ...prev,
          page: Number(res?.page || prev.page),
          size: Number(res?.size || prev.size),
          totalItems: Number(res?.total_items || list.length),
          totalPages: Number(res?.total_pages || Math.max(1, Math.ceil((res?.total_items || list.length) / prev.size))),
        }))
      })
      .catch((err) => {
        if (!active) return
        setHistoryError(err.message || 'Không thể tải lịch sử phát thông báo.')
      })
      .finally(() => {
        if (active) setHistoryLoading(false)
      })

    let intervalId = null
    if (hasSendingItem) {
      intervalId = setInterval(() => {
        getBroadcasts({ page: historyPagination.page, size: historyPagination.size })
          .then((res) => {
            if (!active) return
            const list = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : []
            setHistoryItems(list)
          })
          .catch(() => {})
      }, 5000)
    }

    return () => {
      active = false
      if (intervalId) clearInterval(intervalId)
    }
  }, [activeTab, historyPagination.page, historyPagination.size, hasSendingItem])

  // Open Drawer detail
  const handleOpenDetail = (id) => {
    setSelectedBroadcastId(id)
    setDrawerOpen(true)
  }

  // Quick switch from ResultView to detail
  const handleViewHistoryItem = (id) => {
    setActiveTab('history')
    handleOpenDetail(id)
  }

  const isWithTokenZero = previewData && Number(previewData.with_token) === 0 && !previewLoading

  return (
    <div className="broadcast-page">
      {/* ── Tiêu đề trang chuẩn Design System DrFamilyOi ── */}
      <header className="page-header">
        <div>
          <h1>Gửi thông báo hệ thống</h1>
          <p>Phát thông báo đẩy trực tiếp đến ứng dụng của Bệnh nhân, Người nhà hoặc Dược sĩ.</p>
        </div>

        {/* Tab switch header */}
        <div className="broadcast-tab-nav" role="tablist" aria-label="Phân hệ thông báo">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'compose'}
            className={`tab-btn ${activeTab === 'compose' ? 'active' : ''}`}
            onClick={() => setActiveTab('compose')}
          >
            <PenSquare className="icon-sm" />
            <span>Soạn & gửi</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('history')
              fetchHistory(1)
            }}
          >
            <History className="icon-sm" />
            <span>Lịch sử gửi</span>
            {historyPagination.totalItems > 0 && (
              <span className="tab-counter">{historyPagination.totalItems}</span>
            )}
          </button>
        </div>
      </header>

      {/* ── Toast thông báo ── */}
      {toast && (
        <div className="pa-toast" role="status" style={{ marginBottom: 16 }}>
          <span>✓ {toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'transparent', border: 0, cursor: 'pointer', color: 'inherit' }}
            aria-label="Đóng thông báo"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Lỗi toàn cục nếu có ── */}
      {globalError && (
        <div className="error-strip" role="alert" style={{ marginBottom: 16 }}>
          <span>⚠ {globalError}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 1: SOẠN & GỬI THÔNG BÁO (BỐ CỤC 2 CỘT)
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'compose' && (
        <>
          {sendResult ? (
            /* Màn hình tóm tắt sau khi gửi thành công */
            <BroadcastResultView
              result={sendResult}
              onReset={handleResetForm}
              onViewHistoryItem={handleViewHistoryItem}
            />
          ) : (
            <div className="broadcast-compose-layout">
              {/* ── CỘT TRÁI: ƯỚC TÍNH NGƯỜI NHẬN + FORM SOẠN THÔNG BÁO ── */}
              <section className="compose-form-column">
                {/* 1. Đưa Ước tính người nhận lên phía trên */}
                <AudienceStatPreview
                  previewData={previewData}
                  loading={previewLoading}
                  error={previewError}
                  onRetry={() => fetchAudiencePreview(audience)}
                />

                <article className="panel dash-panel compose-card">
                  <div className="compose-card-head">
                    <h2>Nội dung phát sóng</h2>
                    <p className="card-sub-desc">
                      Thiết lập thông tin nhóm nhận và tiêu đề, thông điệp đẩy đến thiết bị người dùng.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleOpenConfirm()
                    }}
                    noValidate
                  >
                    {/* Field 1: Đối tượng nhận (Radio cards) */}
                    <div className="form-field-group">
                      <label className="field-label required" id="audience-group-label">
                        Đối tượng 
                      </label>
                      <div
                        className="audience-cards-grid"
                        role="radiogroup"
                        aria-labelledby="audience-group-label"
                      >
                        {AUDIENCE_OPTIONS.map((opt) => {
                          const isSelected = audience === opt.value
                          return (
                            <div
                              key={opt.value}
                              role="radio"
                              tabIndex={0}
                              aria-checked={isSelected}
                              className={`audience-radio-card ${isSelected ? 'selected' : ''}`}
                              onClick={() => {
                                setAudience(opt.value)
                                if (fieldErrors.audience) {
                                  setFieldErrors((prev) => ({ ...prev, audience: null }))
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === ' ' || e.key === 'Enter') {
                                  e.preventDefault()
                                  setAudience(opt.value)
                                  if (fieldErrors.audience) {
                                    setFieldErrors((prev) => ({ ...prev, audience: null }))
                                  }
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
                      {fieldErrors.audience && (
                        <span className="field-error-msg" role="alert">
                          <AlertCircle className="icon-mini" /> {fieldErrors.audience}
                        </span>
                      )}
                    </div>

                    {/* Field 2: Tiêu đề thông báo */}
                    <div className="form-field-group">
                      <div className="label-with-counter">
                        <label htmlFor="broadcast-title" className="field-label required">
                          Tiêu đề thông báo
                        </label>
                        <span
                          className={`char-counter ${title.length >= TITLE_MAX ? 'exceeded' : title.length > 85 ? 'warning' : ''}`}
                          aria-live="polite"
                        >
                          {title.length} / {TITLE_MAX}
                        </span>
                      </div>
                      <input
                        id="broadcast-title"
                        type="text"
                        maxLength={TITLE_MAX}
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value)
                          if (fieldErrors.title) {
                            setFieldErrors((prev) => ({ ...prev, title: null }))
                          }
                        }}
                        placeholder="Ví dụ: Nhắc nhở cập nhật lịch uống thuốc định kỳ…"
                        className={`field-input ${fieldErrors.title ? 'is-error' : ''}`}
                      />
                      {fieldErrors.title && (
                        <span className="field-error-msg" role="alert">
                          <AlertCircle className="icon-mini" /> {fieldErrors.title}
                        </span>
                      )}
                    </div>

                    {/* Field 3: Nội dung chi tiết */}
                    <div className="form-field-group">
                      <div className="label-with-counter">
                        <label htmlFor="broadcast-body" className="field-label required">
                          Nội dung thông báo
                        </label>
                        <span
                          className={`char-counter ${body.length >= BODY_MAX ? 'exceeded' : body.length > 450 ? 'warning' : ''}`}
                          aria-live="polite"
                        >
                          {body.length} / {BODY_MAX}
                        </span>
                      </div>
                      <textarea
                        id="broadcast-body"
                        rows={5}
                        maxLength={BODY_MAX}
                        value={body}
                        onChange={(e) => {
                          setBody(e.target.value)
                          if (fieldErrors.body) {
                            setFieldErrors((prev) => ({ ...prev, body: null }))
                          }
                        }}
                        placeholder="Nhập nội dung ngắn gọn, rõ ràng mà bạn muốn gửi tới người nhận…"
                        className={`field-textarea ${fieldErrors.body ? 'is-error' : ''}`}
                      />
                      {fieldErrors.body && (
                        <span className="field-error-msg" role="alert">
                          <AlertCircle className="icon-mini" /> {fieldErrors.body}
                        </span>
                      )}
                    </div>

                    {/* Actions footer */}
                    <div className="form-actions-bar">
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={handleResetForm}
                        disabled={sending || (!title && !body && !audience)}
                      >
                        <RotateCcw className="icon-sm" /> Xóa nội dung
                      </button>

                      <button
                        type="submit"
                        className="btn primary-forest"
                        disabled={
                          sending ||
                          !audience ||
                          !title.trim() ||
                          !body.trim() ||
                          previewLoading ||
                          isWithTokenZero
                        }
                      >
                        {sending ? (
                          <>
                            <RefreshCw className="spin-icon" style={{ width: 15, height: 15 }} />
                            <span>Đang kiểm tra…</span>
                          </>
                        ) : (
                          <>
                            <Send style={{ width: 15, height: 15 }} />
                            <span>Gửi thông báo</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </article>
              </section>

              {/* ── CỘT PHẢI: MÔ PHỎNG HIỂN THỊ TRÊN THIẾT BỊ ── */}
              <aside className="compose-preview-column">
                <DeviceNotificationPreview
                  title={title}
                  body={body}
                  previewMode={previewMode}
                  onModeChange={setPreviewMode}
                />
              </aside>
            </div>
          )}
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 2: LỊCH SỬ PHÁT THÔNG BÁO (SERVER PAGINATION)
      ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'history' && (
        <BroadcastHistoryTable
          items={historyItems}
          loading={historyLoading}
          error={historyError}
          pagination={historyPagination}
          onPageChange={(newPage) => {
            setHistoryPagination((p) => ({ ...p, page: newPage }))
            fetchHistory(newPage, historyPagination.size)
          }}
          onSizeChange={(newSize) => {
            setHistoryPagination((p) => ({ ...p, size: newSize, page: 1 }))
            fetchHistory(1, newSize)
          }}
          onRefresh={() => fetchHistory(historyPagination.page, historyPagination.size)}
          onViewDetail={handleOpenDetail}
          onSwitchToCompose={() => setActiveTab('compose')}
        />
      )}

      {/* ── Dialog xác nhận 2 lớp an toàn ── */}
      <BroadcastConfirmDialog
        open={confirmModalOpen}
        formValues={{ audience, title, body }}
        previewData={previewData}
        previewLoading={previewLoading}
        submitting={sending}
        confirmSafetyCheck={confirmSafetyCheck}
        onToggleSafetyCheck={setConfirmSafetyCheck}
        onConfirm={handleConfirmSend}
        onClose={() => !sending && setConfirmModalOpen(false)}
      />

      {/* ── Drawer xem chi tiết một đợt phát thông báo ── */}
      <BroadcastDetailDrawer
        broadcastId={selectedBroadcastId}
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false)
          setSelectedBroadcastId(null)
        }}
      />
    </div>
  )
}
