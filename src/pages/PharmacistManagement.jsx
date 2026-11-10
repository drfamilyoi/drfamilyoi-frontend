import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCcw } from 'lucide-react'
import {
  activatePharmacist,
  approveFeeChange,
  getFeeChangeRequests,
  getPharmacists,
  rejectFeeChange,
  setPharmacistClinicalReviewer,
  suspendPharmacist,
} from '../services/api'
import PharmacistStats from '../components/pharmacist-mgmt/PharmacistStats'
import PharmacistTable from '../components/pharmacist-mgmt/PharmacistTable'
import PharmacistActionModal from '../components/pharmacist-mgmt/PharmacistActionModal'
import PharmacistDetailModal from '../components/pharmacist-mgmt/PharmacistDetailModal'
import FeeChangeTable from '../components/pharmacist-mgmt/FeeChangeTable'
import FeeChangeModal from '../components/pharmacist-mgmt/FeeChangeModal'

/**
 * PharmacistManagement Page
 * Trang Quản lý dược sĩ: hiển thị danh sách dược sĩ, theo dõi trực tuyến và thực hiện đình chỉ / kích hoạt.
 */
export default function PharmacistManagement() {
  const location = useLocation()
  const [tab, setTab] = useState(
    () => (new URLSearchParams(location.search).get('tab') === 'fees' ? 'fees' : 'pharmacists')
  )
  const [feeStatus, setFeeStatus] = useState('PENDING')
  const [fees, setFees] = useState({ items: [], total: 0 })
  const [pendingFees, setPendingFees] = useState(0)
  const [feeModal, setFeeModal] = useState({ request: null, mode: null })
  const [feeBusy, setFeeBusy] = useState(false)

  const [pharmacists, setPharmacists] = useState([])
  const [stats, setStats] = useState({
    total_verified: 0,
    total_suspended: 0,
    total_online: 0,
    total_flagged: 0,
    online_percentage: 0.0,
    average_experience: 0.0,
  })
  const [flagFilter, setFlagFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [togglingReviewerIds, setTogglingReviewerIds] = useState({})

  // Modal confirmation state (Tạm ngưng / Kích hoạt)
  const [actionModal, setActionModal] = useState({
    open: false,
    type: 'suspend', // 'suspend' | 'activate'
    pharmacist: null,
    defaultReason: '',
    submitting: false,
  })

  // Modal xem chi tiết hồ sơ & ảnh file — tự động mở nếu điều hướng từ Dashboard qua
  const [detailModal, setDetailModal] = useState(() => {
    if (new URLSearchParams(location.search).get('tab') === 'fees') {
      return { open: false, pharmacist: null }
    }
    const openItem = location.state?.openItem
    const openId = location.state?.openId
    if (openItem || openId) {
      return {
        open: true,
        pharmacist: openItem || { id: openId, user_id: openId },
      }
    }
    return {
      open: false,
      pharmacist: null,
    }
  })

  useEffect(() => {
    if (location.state?.openId || location.state?.openItem) {
      window.history.replaceState({}, '')
    }
  }, [location.state])

  const loadFees = async () => {
    try {
      const [list, pending] = await Promise.all([
        getFeeChangeRequests({ status: feeStatus, size: 50 }),
        getFeeChangeRequests({ status: 'PENDING', size: 1 }),
      ])
      setFees({ items: list?.items || [], total: list?.total || 0 })
      setPendingFees(pending?.total || 0)
    } catch (e) {
      if (tab === 'fees') {
        setToast({ type: 'error', message: e.message || 'Không tải được đề nghị đổi giá' })
      }
    }
  }
  useEffect(() => { loadFees() }, [feeStatus]) // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect

  const confirmFee = async (reason) => {
    setFeeBusy(true)
    try {
      const { request, mode } = feeModal
      if (mode === 'reject') await rejectFeeChange(request.id, reason)
      else await approveFeeChange(request.id)
      setToast({ type: 'success', message: mode === 'reject' ? 'Đã từ chối đề nghị.' : 'Đã duyệt, giá mới có hiệu lực.' })
      setFeeModal({ request: null, mode: null }); loadFees()
    } catch (e) {
      // 409 = Admin khác vừa xử lý (AC4)
      setToast({ type: 'error', message: e.status === 409 ? 'Đề nghị đã được xử lý.' : (e.message || 'Thao tác thất bại') })
      loadFees()
    } finally { setFeeBusy(false) }
  }

  // Tải danh sách dược sĩ và thống kê trực tiếp từ API backend
  const loadPharmacists = async (currentFlagFilter = flagFilter, { silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const res = await getPharmacists({ flagStatus: currentFlagFilter })
      // Backend response cấu trúc: { data: [...], stats: { ... } }
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : res?.content || []
      setPharmacists(list)

      // Nhận stats trực tiếp từ backend (không tự đếm cờ ở client)
      if (res?.stats) {
        setStats((prev) => ({
          ...prev,
          ...res.stats,
          total_flagged:
            res.stats.total_flagged ??
            res.stats.flaggedCount ??
            res.flaggedCount ??
            prev.total_flagged ??
            0,
        }))
      } else if (currentFlagFilter === 'ALL') {
        const onDuty = list.filter((p) => Boolean(p.on_duty)).length
        const suspended = list.filter((p) => Boolean(p.suspended)).length
        setStats((prev) => ({
          total_verified: list.length,
          total_suspended: suspended,
          total_online: onDuty,
          total_flagged: res?.flaggedCount ?? prev.total_flagged ?? 0,
          online_percentage: list.length > 0 ? (onDuty / list.length) * 100 : 0.0,
          average_experience: 0.0,
        }))
      }
    } catch (err) {
      console.error('[PharmacistManagement] Fetch error:', err)
      if (!silent) {
        setPharmacists([])
        setStats({
          total_verified: 0,
          total_suspended: 0,
          total_online: 0,
          total_flagged: 0,
          online_percentage: 0,
          average_experience: 0.0,
        })
        setError(err.message || 'Không thể kết nối đến máy chủ quản lý dược sĩ.')
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  const handleFlagDismissSuccess = () => {
    loadPharmacists(flagFilter, { silent: true })
    setToast({
      type: 'success',
      message: 'Đã bỏ qua cờ cảnh báo của dược sĩ.',
    })
  }

  const handleFlagFilterChange = (newStatus) => {
    setFlagFilter(newStatus)
    loadPharmacists(newStatus)
  }

  useEffect(() => {
    loadPharmacists()
  }, [])

  // Mở modal hành động
  const handleOpenAction = (pharmacist, type, defaultReason = '') => {
    setActionModal({
      open: true,
      type,
      pharmacist,
      defaultReason,
      submitting: false,
    })
  }

  // Xác nhận thực hiện hành động Đình chỉ / Kích hoạt
  const handleConfirmAction = async (reason) => {
    const { pharmacist, type } = actionModal
    if (!pharmacist) return

    const id = pharmacist.user_id || pharmacist.id
    const fullName = pharmacist.users?.full_name || pharmacist.fullName || 'Dược sĩ'

    setActionModal((m) => ({ ...m, submitting: true }))

    try {
      if (type === 'suspend') {
        await suspendPharmacist(id, reason)
        setToast(`Đã tạm ngưng tài khoản DS. ${fullName}.`)
      } else {
        await activatePharmacist(id)
        setToast(`Đã kích hoạt lại tài khoản DS. ${fullName}.`)
      }

      // Optimistic update state cục bộ
      setPharmacists((prev) =>
        prev.map((item) => {
          const itemId = item.user_id || item.id
          if (itemId === id) {
            return {
              ...item,
              suspended: type === 'suspend',
              suspension_reason: type === 'suspend' ? reason : null,
              on_duty: type === 'suspend' ? false : item.on_duty,
            }
          }
          return item
        })
      )

      setActionModal({ open: false, type: 'suspend', pharmacist: null, defaultReason: '', submitting: false })
      loadPharmacists()
    } catch (err) {
      alert(`Thao tác không thành công: ${err.message}`)
      setActionModal((m) => ({ ...m, submitting: false }))
    }
  }

  // Cấp / Thu hồi quyền Kiểm duyệt chuyên môn (UC-93 - AC1)
  const handleToggleReviewer = async (pharmacist) => {
    if (!pharmacist) return
    const userId = pharmacist.user_id || pharmacist.id
    if (!userId || togglingReviewerIds[userId]) return

    const currentVal = Boolean(pharmacist.is_clinical_reviewer)
    const isSuspended = Boolean(pharmacist.suspended)

    if (isSuspended && !currentVal) {
      setToast({
        type: 'error',
        message: 'Không thể cấp quyền kiểm duyệt cho dược sĩ đang bị tạm ngưng',
      })
      return
    }

    const nextVal = !currentVal
    setTogglingReviewerIds((prev) => ({ ...prev, [userId]: true }))

    try {
      const res = await setPharmacistClinicalReviewer(userId, nextVal)
      const resolvedVal =
        typeof res?.is_clinical_reviewer === 'boolean' ? res.is_clinical_reviewer : nextVal

      setPharmacists((prev) =>
        prev.map((item) => {
          const itemId = item.user_id || item.id
          return itemId === userId ? { ...item, is_clinical_reviewer: resolvedVal } : item
        })
      )

      setDetailModal((prev) => {
        if (!prev.pharmacist) return prev
        const modalId = prev.pharmacist.user_id || prev.pharmacist.id
        if (modalId !== userId) return prev
        return {
          ...prev,
          pharmacist: {
            ...prev.pharmacist,
            is_clinical_reviewer: resolvedVal,
          },
        }
      })

      setToast({
        type: 'success',
        message: resolvedVal
          ? 'Đã cấp quyền kiểm duyệt chuyên môn'
          : 'Đã thu hồi quyền kiểm duyệt chuyên môn',
      })
    } catch (err) {
      setToast({
        type: 'error',
        message:
          err.message || 'Không thể cấp quyền kiểm duyệt cho dược sĩ đang bị tạm ngưng',
      })
    } finally {
      setTogglingReviewerIds((prev) => {
        const next = { ...prev }
        delete next[userId]
        return next
      })
    }
  }

  const toastIsError = typeof toast === 'object' && toast?.type === 'error'
  const toastMessage = typeof toast === 'object' ? toast?.message : toast

  return (
    <>
      {/* ── Tiêu đề trang (Đã xoá kicker GIÁM SÁT · HÀNH NGHỀ) ── */}
      <header className="page-header">
        <div>
          <h1>Quản lý dược sĩ</h1>
          <p>Theo dõi hiệu suất và trạng thái hành nghề của Dược sĩ đã xác thực.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              loadPharmacists()
              loadFees()
            }}
            title="Làm mới danh sách từ máy chủ"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
        </div>
      </header>

      {/* ── Thông báo Toast ── */}
      {toast && (
        <div
          className={toastIsError ? 'error-strip' : 'pa-toast'}
          role={toastIsError ? 'alert' : 'status'}
          style={{ marginBottom: 16, justifyContent: 'space-between' }}
        >
          <span>{toastIsError ? `⚠ ${toastMessage}` : `✓ ${toastMessage}`}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'transparent', border: 0, cursor: 'pointer', color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Thông báo lỗi nếu có ── */}
      {error && (
        <div className="error-strip" role="alert" style={{ marginBottom: 16 }}>
          <span>⚠ {error}</span>
        </div>
      )}

      <div className="pa-tabs" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`pa-tab ${tab === 'pharmacists' ? 'active' : ''}`}
          onClick={() => setTab('pharmacists')}
        >
          Dược sĩ
        </button>
        <button
          type="button"
          className={`pa-tab ${tab === 'fees' ? 'active' : ''}`}
          onClick={() => setTab('fees')}
        >
          Đề nghị đổi giá
          {pendingFees > 0 && <span className="pa-tab-badge">{pendingFees}</span>}
        </button>
      </div>

      {tab === 'fees' ? (
        <>
          <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
            <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
              <select
                value={feeStatus}
                onChange={(e) => setFeeStatus(e.target.value)}
                style={{ borderRadius: 6 }}
                aria-label="Lọc theo trạng thái đề nghị đổi giá"
              >
                <option value="PENDING">Chờ duyệt</option>
                <option value="APPROVED">Đã duyệt</option>
                <option value="REJECTED">Từ chối</option>
              </select>
            </div>
            <FeeChangeTable
              items={fees.items}
              onApprove={(r) => setFeeModal({ request: r, mode: 'approve' })}
              onReject={(r) => setFeeModal({ request: r, mode: 'reject' })}
            />
          </section>
          <FeeChangeModal
            key={feeModal.request?.id || 'closed'}
            {...feeModal}
            busy={feeBusy}
            onClose={() => setFeeModal({ request: null, mode: null })}
            onConfirm={confirmFee}
          />
        </>
      ) : (
        <>
          {/* ── 4 Thẻ chỉ số tổng quan ── */}
          <PharmacistStats stats={stats} />

          {/* ── Bảng danh sách & Bộ lọc ── */}
          <PharmacistTable
            pharmacists={pharmacists}
            loading={loading}
            onAction={handleOpenAction}
            onDetail={(pharmacist) => setDetailModal({ open: true, pharmacist })}
            onToggleReviewer={handleToggleReviewer}
            togglingReviewerIds={togglingReviewerIds}
            flagFilter={flagFilter}
            onFlagFilterChange={handleFlagFilterChange}
            onFlagDismissSuccess={handleFlagDismissSuccess}
          />

          {/* ── Modal xác nhận Tạm ngưng / Kích hoạt (Screen 21.1 & 21.2) ── */}
          <PharmacistActionModal
            open={actionModal.open}
            type={actionModal.type}
            pharmacist={actionModal.pharmacist}
            defaultReason={actionModal.defaultReason}
            submitting={actionModal.submitting}
            onConfirm={handleConfirmAction}
            onClose={() => setActionModal((m) => ({ ...m, open: false, defaultReason: '' }))}
          />

          {/* ── Modal Xem chi tiết hồ sơ & Hiển thị ảnh file ── */}
          <PharmacistDetailModal
            open={detailModal.open}
            pharmacist={detailModal.pharmacist}
            onClose={() => setDetailModal({ open: false, pharmacist: null })}
            onAction={(pharmacist, actionType, defaultReason) => {
              handleOpenAction(pharmacist, actionType, defaultReason)
            }}
            onToggleReviewer={handleToggleReviewer}
            togglingReviewerIds={togglingReviewerIds}
            onFlagDismissSuccess={handleFlagDismissSuccess}
          />
        </>
      )}
    </>
  )
}
