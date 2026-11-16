import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Send,
  Clock,
  RotateCcw,
  History,
  PenSquare,
  RefreshCw,
  X,
} from 'lucide-react'
import {
  getBroadcastPreview,
  createBroadcast,
  cancelBroadcast,
  getBroadcasts,
} from '../services/api'
import {
  extractApiErrorMessage,
  formatVnDateTime,
  getDefaultVnScheduleLocalValue,
  validateBroadcastForm,
  vnDateTimeLocalToIso,
} from '../components/broadcast/broadcastUtils'
import AudienceStatPreview from '../components/broadcast/AudienceStatPreview'
import DeviceNotificationPreview from '../components/broadcast/DeviceNotificationPreview'
import BroadcastFormFields from '../components/broadcast/BroadcastFormFields'
import BroadcastConfirmDialog from '../components/broadcast/BroadcastConfirmDialog'
import BroadcastEditModal from '../components/broadcast/BroadcastEditModal'
import BroadcastResultView from '../components/broadcast/BroadcastResultView'
import BroadcastHistoryTable from '../components/broadcast/BroadcastHistoryTable'
import BroadcastDetailDrawer from '../components/broadcast/BroadcastDetailDrawer'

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
  const [sendMode, setSendMode] = useState('now') // 'now' | 'schedule'
  const [scheduledAtLocal, setScheduledAtLocal] = useState(() => getDefaultVnScheduleLocalValue())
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

  // Drawer detail & edit/cancel states
  const [selectedBroadcastId, setSelectedBroadcastId] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingBroadcast, setEditingBroadcast] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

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

  // Validate form client-side (shared with BroadcastEditModal)
  const validateForm = () => {
    const result = validateBroadcastForm({
      title,
      body,
      audience,
      sendMode,
      scheduledAtLocal,
    })
    setFieldErrors(result.errors)
    return result.valid
  }

  // Handle open confirm modal
  const handleOpenConfirm = async () => {
    setGlobalError(null)
    if (!validateForm()) return

    // Refresh preview một lần nữa ngay trước khi mở dialog xác nhận để có số liệu mới nhất
    setConfirmModalOpen(true)
    setConfirmSafetyCheck(false)
    fetchAudiencePreview(audience)
  }

  // Handle Send / Schedule Broadcast (API 2)
  const handleConfirmSend = async () => {
    setSending(true)
    setGlobalError(null)

    try {
      const payload = {
        title: title.trim(),
        body: body.trim(),
        audience,
      }

      if (sendMode === 'schedule') {
        payload.scheduled_at = vnDateTimeLocalToIso(scheduledAtLocal)
      }

      const res = await createBroadcast(payload)
      setConfirmModalOpen(false)
      setSendResult(res)
      setToast(
        sendMode === 'schedule'
          ? 'Đã lên lịch gửi thông báo thành công!'
          : 'Đã phát thông báo thành công đến hệ thống người dùng!'
      )

      // Cập nhật lại danh sách lịch sử ngầm ở nền
      fetchHistory(1)
    } catch (err) {
      console.error('[BroadcastNotification] send error:', err)
      const status = err.status || err.response?.status
      let errorMsg = extractApiErrorMessage(err, 'Có lỗi xảy ra khi phát thông báo. Vui lòng kiểm tra lại.')

      if (status === 403) {
        errorMsg = 'Bạn không có quyền thực hiện phát sóng thông báo hệ thống (Yêu cầu tài khoản Quản trị viên ADMIN).'
      } else if (status === 409) {
        errorMsg = extractApiErrorMessage(
          err,
          'Đang có một đợt phát thông báo khác đang chạy trên hệ thống. Vui lòng đợi trong giây lát và thử lại.'
        )
      } else if (status === 502) {
        errorMsg = 'Hệ thống máy chủ đang tạm thời gián đoạn hoặc bảo trì. Vui lòng thử lại sau ít phút.'
      } else if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
        errorMsg = 'Hệ thống mất nhiều thời gian phân phát hoặc kết nối mạng bị gián đoạn. Vui lòng kiểm tra tab "Lịch sử" để xác nhận kết quả.'
        setActiveTab('history')
        fetchHistory(1)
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
    setSendMode('now')
    setScheduledAtLocal(getDefaultVnScheduleLocalValue())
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

  // Huỷ lịch gửi chiến dịch SCHEDULED
  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    setGlobalError(null)
    try {
      await cancelBroadcast(cancelTarget.id)
      setCancelTarget(null)
      setToast('Đã huỷ lịch gửi thông báo.')
      fetchHistory(historyPagination.page, historyPagination.size)
    } catch (err) {
      const status = err?.status || err?.response?.status
      const msg = extractApiErrorMessage(err, 'Không thể huỷ lịch gửi thông báo.')
      setCancelTarget(null)
      setGlobalError(msg)
      if (status === 409 || status === 404) {
        fetchHistory(historyPagination.page, historyPagination.size)
      }
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="broadcast-page">
      {/* ── Tiêu đề trang chuẩn Design System DrFamilyOi ── */}
      <header className="page-header">
        <div>
          <h1>Thông báo hệ thống</h1>
          <p>Gửi và lên lịch thông báo tới Bệnh nhân và Dược sĩ trong hệ sinh thái DrFamilyOi.</p>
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
                  isScheduled={sendMode === 'schedule'}
                  onRetry={() => fetchAudiencePreview(audience)}
                />

                <article className="panel dash-panel compose-card">
                  <div className="compose-card-head">
                    <h2>Soạn thông báo</h2>
                    <p className="card-sub-desc">
                      Chọn đối tượng nhận, thời điểm gửi và nội dung hiển thị trên ứng dụng.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleOpenConfirm()
                    }}
                    noValidate
                  >
                    <BroadcastFormFields
                      idPrefix="compose-bc"
                      audience={audience}
                      title={title}
                      body={body}
                      sendMode={sendMode}
                      scheduledAtLocal={scheduledAtLocal}
                      allowImmediateMode={true}
                      errors={fieldErrors}
                      disabled={sending}
                      onChangeAudience={(val) => {
                        setAudience(val)
                        if (fieldErrors.audience) {
                          setFieldErrors((prev) => ({ ...prev, audience: null }))
                        }
                      }}
                      onChangeTitle={(val) => {
                        setTitle(val)
                        if (fieldErrors.title) {
                          setFieldErrors((prev) => ({ ...prev, title: null }))
                        }
                      }}
                      onChangeBody={(val) => {
                        setBody(val)
                        if (fieldErrors.body) {
                          setFieldErrors((prev) => ({ ...prev, body: null }))
                        }
                      }}
                      onChangeSendMode={(mode) => {
                        setSendMode(mode)
                        if (mode === 'now' && fieldErrors.scheduled_at) {
                          setFieldErrors((prev) => ({ ...prev, scheduled_at: null }))
                        }
                        if (mode === 'schedule' && !scheduledAtLocal) {
                          setScheduledAtLocal(getDefaultVnScheduleLocalValue())
                        }
                      }}
                      onChangeScheduledAt={(val) => {
                        setScheduledAtLocal(val)
                        const res = validateBroadcastForm({
                          title: title || 'x',
                          body: body || 'x',
                          audience: audience || 'ALL',
                          sendMode: 'schedule',
                          scheduledAtLocal: val,
                        })
                        setFieldErrors((prev) => ({
                          ...prev,
                          scheduled_at: res.errors.scheduled_at || null,
                        }))
                      }}
                    />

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
                          previewLoading
                        }
                      >
                        {sending ? (
                          <>
                            <RefreshCw className="spin-icon" style={{ width: 15, height: 15 }} />
                            <span>Đang kiểm tra…</span>
                          </>
                        ) : sendMode === 'schedule' ? (
                          <>
                            <Clock style={{ width: 15, height: 15 }} />
                            <span>Lên lịch gửi</span>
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
          onEdit={(row) => {
            setGlobalError(null)
            setEditingBroadcast(row)
          }}
          onCancelSchedule={(row) => {
            setGlobalError(null)
            setCancelTarget(row)
          }}
          onSwitchToCompose={() => setActiveTab('compose')}
        />
      )}

      {/* ── Dialog xác nhận 2 lớp an toàn ── */}
      <BroadcastConfirmDialog
        open={confirmModalOpen}
        formValues={{ audience, title, body }}
        sendMode={sendMode}
        scheduledAtIso={sendMode === 'schedule' ? vnDateTimeLocalToIso(scheduledAtLocal) : null}
        previewData={previewData}
        previewLoading={previewLoading}
        submitting={sending}
        confirmSafetyCheck={confirmSafetyCheck}
        onToggleSafetyCheck={setConfirmSafetyCheck}
        onConfirm={handleConfirmSend}
        onClose={() => !sending && setConfirmModalOpen(false)}
      />

      {/* ── Modal chỉnh sửa chiến dịch SCHEDULED ── */}
      <BroadcastEditModal
        key={editingBroadcast?.id || 'closed'}
        open={Boolean(editingBroadcast)}
        broadcast={editingBroadcast}
        onClose={() => setEditingBroadcast(null)}
        onUpdated={() => {
          setEditingBroadcast(null)
          setToast('Đã cập nhật lịch gửi thông báo thành công.')
          fetchHistory(historyPagination.page, historyPagination.size)
        }}
        onConflict={(msg) => {
          setGlobalError(msg)
          fetchHistory(historyPagination.page, historyPagination.size)
        }}
      />

      {/* ── Modal xác nhận huỷ lịch gửi ── */}
      {cancelTarget && (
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
          onClick={() => !cancelling && setCancelTarget(null)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-broadcast-title"
            style={{
              position: 'relative',
              background: '#fff',
              borderRadius: 12,
              border: '1px solid var(--line)',
              borderTop: '4px solid var(--red)',
              width: 'min(440px, 100%)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
              overflow: 'hidden',
              textAlign: 'left',
              padding: 0,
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
              <h2
                id="cancel-broadcast-title"
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: 'var(--ink)',
                  margin: 0,
                }}
              >
                Xác nhận huỷ lịch gửi
              </h2>
              <button
                type="button"
                className="ud-head-close"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                aria-label="Đóng hộp thoại"
              >
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>
            <div style={{ padding: '18px 20px', fontSize: 14, lineHeight: 1.55, color: 'var(--ink)' }}>
              <p style={{ margin: '0 0 8px' }}>
                Bạn có chắc chắn muốn huỷ chiến dịch <strong>{cancelTarget.title}</strong>?
              </p>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
                Thời gian dự kiến gửi: {formatVnDateTime(cancelTarget.scheduled_at)}. Chiến dịch sau khi huỷ vẫn được lưu lại trong lịch sử với trạng thái Đã huỷ.
              </p>
            </div>
            <div
              style={{
                padding: '12px 20px',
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
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
              >
                Giữ lại
              </button>
              <button
                type="button"
                className="btn primary-forest"
                style={{ background: 'var(--red)', borderColor: 'var(--red)' }}
                disabled={cancelling}
                onClick={handleConfirmCancel}
              >
                {cancelling ? 'Đang huỷ…' : 'Xác nhận huỷ lịch'}
              </button>
            </div>
          </div>
        </div>
      )}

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
