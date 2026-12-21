import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCcw } from 'lucide-react'
import {
  activatePharmacist,
  getPharmacists,
  setPharmacistClinicalReviewer,
  suspendPharmacist,
} from '../services/api'
import PharmacistStats from '../components/pharmacist-mgmt/PharmacistStats'
import PharmacistTable from '../components/pharmacist-mgmt/PharmacistTable'
import PharmacistActionModal from '../components/pharmacist-mgmt/PharmacistActionModal'
import PharmacistDetailModal from '../components/pharmacist-mgmt/PharmacistDetailModal'
import { useToast } from '../hooks/useToast'

/**
 * PharmacistManagement Page
 * Trang Quản lý dược sĩ: hiển thị danh sách dược sĩ, theo dõi trực tuyến và thực hiện đình chỉ / kích hoạt.
 */
export default function PharmacistManagement() {
  const toast = useToast()
  const location = useLocation()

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
        toast.success(`Đã tạm ngưng tài khoản DS. ${fullName}.`)
      } else {
        await activatePharmacist(id)
        toast.success(`Đã kích hoạt lại tài khoản DS. ${fullName}.`)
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
    } catch {
      toast.error(
        type === 'suspend'
          ? 'Không thể tạm ngưng tài khoản dược sĩ. Vui lòng thử lại.'
          : 'Không thể kích hoạt lại tài khoản dược sĩ. Vui lòng thử lại.'
      )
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
      toast.error('Không thể cấp quyền kiểm duyệt cho dược sĩ đang bị tạm ngưng.')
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

      toast.success(
        resolvedVal
          ? 'Đã cấp quyền kiểm duyệt chuyên môn'
          : 'Đã thu hồi quyền kiểm duyệt chuyên môn'
      )
    } catch {
      toast.error('Không thể thay đổi quyền kiểm duyệt chuyên môn. Vui lòng thử lại.')
    } finally {
      setTogglingReviewerIds((prev) => {
        const next = { ...prev }
        delete next[userId]
        return next
      })
    }
  }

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
            onClick={() => loadPharmacists()}
            title="Làm mới danh sách từ máy chủ"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
        </div>
      </header>

      {/* ── Thông báo lỗi nếu có ── */}
      {error && (
        <div className="error-strip" role="alert" style={{ marginBottom: 16 }}>
          <span>⚠ {error}</span>
        </div>
      )}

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
  )
}
