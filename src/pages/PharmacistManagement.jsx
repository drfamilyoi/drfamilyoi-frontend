import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCcw } from 'lucide-react'
import {
  activatePharmacist,
  getPharmacists,
  suspendPharmacist,
} from '../services/api'
import PharmacistStats from '../components/pharmacist-mgmt/PharmacistStats'
import PharmacistTable from '../components/pharmacist-mgmt/PharmacistTable'
import PharmacistActionModal from '../components/pharmacist-mgmt/PharmacistActionModal'
import PharmacistDetailModal from '../components/pharmacist-mgmt/PharmacistDetailModal'

/**
 * PharmacistManagement Page
 * Trang Quản lý dược sĩ: hiển thị danh sách dược sĩ, theo dõi trực tuyến và thực hiện đình chỉ / kích hoạt.
 */
export default function PharmacistManagement() {
  const location = useLocation()
  const [pharmacists, setPharmacists] = useState([])
  const [stats, setStats] = useState({
    total_verified: 0,
    total_suspended: 0,
    total_online: 0,
    online_percentage: 0.0,
    average_experience: 0.0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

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
  const loadPharmacists = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getPharmacists()
      // Backend response cấu trúc: { data: [...], stats: { ... } }
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : res?.content || []
      setPharmacists(list)

      // Nhận stats đã được backend tính sẵn
      if (res?.stats) {
        setStats(res.stats)
      } else {
        // Fallback dự phòng nếu api trả mảng trực tiếp
        const onDuty = list.filter((p) => Boolean(p.on_duty)).length
        const suspended = list.filter((p) => Boolean(p.suspended)).length
        setStats({
          total_verified: list.length,
          total_suspended: suspended,
          total_online: onDuty,
          online_percentage: list.length > 0 ? (onDuty / list.length) * 100 : 0.0,
          average_experience: 0.0,
        })
      }
    } catch (err) {
      console.error('[PharmacistManagement] Fetch error:', err)
      setError(err.message || 'Không thể kết nối đến máy chủ quản lý dược sĩ.')
    } finally {
      setLoading(false)
    }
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
            onClick={loadPharmacists}
            title="Làm mới danh sách từ máy chủ"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
        </div>
      </header>

      {/* ── Thông báo Toast thành công ── */}
      {toast && (
        <div className="pa-toast" role="status" style={{ marginBottom: 16 }}>
          <span>✓ {toast}</span>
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

      {/* ── 4 Thẻ chỉ số tổng quan ── */}
      <PharmacistStats stats={stats} />

      {/* ── Bảng danh sách & Bộ lọc ── */}
      <PharmacistTable
        pharmacists={pharmacists}
        loading={loading}
        onAction={handleOpenAction}
        onDetail={(pharmacist) => setDetailModal({ open: true, pharmacist })}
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
      />
    </>
  )
}
