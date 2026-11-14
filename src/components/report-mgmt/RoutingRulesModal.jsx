import { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react'
import { getReportRoutingRules, updateReportRoutingRules } from '../../services/api'
import { DEFAULT_ROUTING_RULES, CATEGORY_LABELS } from './reportConstants'

export default function RoutingRulesModal({ open, onClose, onSuccess }) {
  const [rules, setRules] = useState([])
  const [initialRules, setInitialRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  useEffect(() => {
    if (!open) {
      setRules([])
      setInitialRules([])
      setErrorMsg(null)
      setSuccessMsg(null)
      return
    }

    let isMounted = true
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    getReportRoutingRules()
      .then((res) => {
        if (!isMounted) return
        const raw = res?.rules || res?.data?.rules || res?.data || (Array.isArray(res) ? res : null)
        const list = Array.isArray(raw) && raw.length > 0 ? raw : DEFAULT_ROUTING_RULES
        setRules(list.map((r) => ({ ...r })))
        setInitialRules(list.map((r) => ({ ...r })))
      })
      .catch((err) => {
        if (!isMounted) return
        console.warn('[RoutingRulesModal] Không thể tải quy tắc định tuyến, dùng cấu hình mặc định:', err)
        setRules(DEFAULT_ROUTING_RULES.map((r) => ({ ...r })))
        setInitialRules(DEFAULT_ROUTING_RULES.map((r) => ({ ...r })))
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [open])

  if (!open) return null

  const handleQueueChange = (idx, newQueue) => {
    setRules((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, queue: newQueue } : r))
    )
    setSuccessMsg(null)
  }

  const handlePriorityChange = (idx, newPriority) => {
    setRules((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, default_priority: newPriority } : r))
    )
    setSuccessMsg(null)
  }

  const changedRules = rules.filter((r, i) => {
    const orig = initialRules[i]
    if (!orig) return true
    return r.queue !== orig.queue || r.default_priority !== orig.default_priority
  })

  const handleSave = async (e) => {
    e?.preventDefault?.()
    setSaving(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      const normalizedRules = rules.map((r) => ({
        sender_role: r.sender_role,
        category: r.category,
        queue: r.queue,
        default_priority: r.default_priority,
      }))
      const targetRules = changedRules.length > 0 ? changedRules : rules
      let savedRes = null

      if (changedRules.length > 1) {
        // Hỗ trợ cả backend nhận mảng `rules` lẫn backend nhận từng rule đơn lẻ
        try {
          savedRes = await updateReportRoutingRules({
            ...targetRules[0],
            apply_to_existing: true,
            recalculate_open_reports: true,
            rules: normalizedRules,
          })
        } catch {
          for (const r of changedRules) {
            savedRes = await updateReportRoutingRules({
              sender_role: r.sender_role,
              category: r.category,
              queue: r.queue,
              default_priority: r.default_priority,
              apply_to_existing: true,
              recalculate_open_reports: true,
            })
          }
        }
      } else {
        const first = targetRules[0] || {}
        savedRes = await updateReportRoutingRules({
          sender_role: first.sender_role,
          category: first.category,
          queue: first.queue,
          default_priority: first.default_priority,
          apply_to_existing: true,
          recalculate_open_reports: true,
          rules: normalizedRules,
        })
      }

      const reroutedCount =
        savedRes?.rerouted_count ??
        savedRes?.reroutedCount ??
        savedRes?.updated_reports_count ??
        savedRes?.data?.rerouted_count ??
        null

      setInitialRules(rules.map((r) => ({ ...r })))
      setSuccessMsg(
        reroutedCount != null
          ? `Đã lưu quy tắc định tuyến và kiểm tra lại toàn bộ hàng chờ (cập nhật ${reroutedCount} khiếu nại).`
          : 'Đã lưu quy tắc định tuyến và kiểm tra lại toàn bộ hàng chờ.'
      )
      if (onSuccess) onSuccess(rules.map((r) => ({ ...r })), savedRes)
    } catch (err) {
      setErrorMsg(err.message || 'Không thể lưu quy tắc định tuyến. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'grid',
        placeItems: 'center',
        padding: '20px 16px',
      }}
      onClick={onClose}
    >
      <div
        className="modal"
        style={{
          position: 'relative',
          background: '#fff',
          borderRadius: 10,
          width: 'min(880px, 100%)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
          boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
          borderTop: '4px solid var(--forest)',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── HEADER ── */}
        <header
          style={{
            padding: '15px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#fff',
          }}
        >
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--forest)', margin: 0 }}>
              Quy tắc định tuyến khiếu nại
            </h2>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '2px 0 0' }}>
              Cấu hình hàng chờ đích và mức độ ưu tiên mặc định theo vai trò người gửi và danh mục.
            </p>
          </div>

          <button
            type="button"
            className="ud-head-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
        </header>

        {/* ── BODY ── */}
        <div
          style={{
            padding: '18px 22px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: '#fafbf9',
              border: '1px solid var(--line)',
              borderLeft: '3px solid var(--forest)',
              borderRadius: 6,
              fontSize: 12.5,
              color: 'var(--ink)',
              lineHeight: 1.5,
            }}
          >
            Khi lưu thay đổi, hệ thống sẽ tự động kiểm tra lại toàn bộ khiếu nại chưa giải quyết để phân bổ lại hàng chờ và sắp xếp mức độ ưu tiên phù hợp theo quy tắc mới.
          </div>

          {errorMsg && (
            <div className="error-strip" role="alert" style={{ margin: 0 }}>
              <AlertCircle style={{ width: 15, height: 15, flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              className="pa-toast"
              role="status"
              style={{ margin: 0, justifyContent: 'flex-start', gap: 8 }}
            >
              <CheckCircle2 style={{ width: 15, height: 15, flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          {loading ? (
            <div
              style={{
                padding: '40px 0',
                textAlign: 'center',
                color: 'var(--muted)',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} />
              <span>Đang tải quy tắc định tuyến...</span>
            </div>
          ) : (
            <div className="table-wrap" style={{ border: '1px solid var(--line)', borderRadius: 6 }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '20%' }}>VAI TRÒ NGƯỜI GỬI</th>
                    <th style={{ width: '34%' }}>DANH MỤC KHIẾU NẠI</th>
                    <th style={{ width: '26%' }}>HÀNG CHỜ ĐÍCH</th>
                    <th style={{ width: '20%' }}>ƯU TIÊN MẶC ĐỊNH</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((rule, idx) => {
                    const isPatient = String(rule.sender_role || '').toUpperCase() === 'PATIENT'
                    const catLabel =
                      rule.category_label || CATEGORY_LABELS[rule.category] || rule.category
                    return (
                      <tr key={rule.id || `${rule.sender_role}-${rule.category}-${idx}`}>
                        <td>
                          <span className="ut-role" style={{ fontWeight: 500 }}>
                            {isPatient ? 'Bệnh nhân' : 'Dược sĩ'}
                          </span>
                        </td>
                        <td>
                          <strong style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500 }}>
                            {catLabel}
                          </strong>
                        </td>
                        <td>
                          <select
                            value={rule.queue || 'SUPPORT'}
                            onChange={(e) => handleQueueChange(idx, e.target.value)}
                            aria-label={`Hàng chờ cho ${catLabel}`}
                            style={{
                              padding: '5px 8px',
                              fontSize: 12.5,
                              borderRadius: 6,
                              width: '100%',
                            }}
                          >
                            <option value="CLINICAL">Chuyên môn lâm sàng</option>
                            <option value="FINANCE">Tài chính / Thanh toán</option>
                            <option value="SAFETY">An toàn dùng thuốc (Khẩn cấp)</option>
                            <option value="SUPPORT">Hỗ trợ chung</option>
                          </select>
                        </td>
                        <td>
                          <select
                            value={rule.default_priority || 'NORMAL'}
                            onChange={(e) => handlePriorityChange(idx, e.target.value)}
                            aria-label={`Ưu tiên mặc định cho ${catLabel}`}
                            style={{
                              padding: '5px 8px',
                              fontSize: 12.5,
                              borderRadius: 6,
                              width: '100%',
                            }}
                          >
                            <option value="HIGH">Cao</option>
                            <option value="NORMAL">Bình thường</option>
                            <option value="LOW">Thấp</option>
                          </select>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── FOOTER ── */}
        <footer
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: '#fff',
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            {changedRules.length > 0
              ? `Có ${changedRules.length} quy tắc đã thay đổi chưa lưu`
              : '11 quy tắc định tuyến tiêu chuẩn'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn secondary"
              onClick={onClose}
              disabled={saving}
              style={{ padding: '7px 16px', fontSize: 13 }}
            >
              Đóng
            </button>
            <button
              type="button"
              className="btn"
              onClick={handleSave}
              disabled={saving || loading}
              style={{
                padding: '7px 18px',
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {saving && (
                <Loader2 style={{ width: 14, height: 14, animation: 'spin 1s linear infinite' }} />
              )}
              <span>{saving ? 'Đang lưu...' : 'Lưu quy tắc'}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
