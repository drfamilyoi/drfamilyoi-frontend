import { useEffect, useState, useCallback } from 'react'
import { RefreshCcw } from 'lucide-react'
import {
  getPatients,
  banUser,
  unbanUser,
} from '../services/api'
import UserStats from '../components/user-mgmt/UserStats'
import UserTable from '../components/user-mgmt/UserTable'
import UserActionModal from '../components/user-mgmt/UserActionModal'
import UserDetailModal from '../components/user-mgmt/UserDetailModal'

// Dữ liệu mẫu ban đầu phòng trường hợp backend đang khởi động hoặc chưa có dữ liệu PATIENT
const SEED_USERS = [
  {
    id: 'pt-001',
    user_id: 'pt-001',
    full_name: 'Nguyễn Văn Hùng',
    email: 'hung.nguyen@gmail.com',
    phone: '0903123456',
    family_role: 'CHU_HO',
    family_role_label: 'Chủ hộ gia đình',
    family_id: 'FM-HUNG-01',
    family_name: 'Gia đình Nguyễn Văn Hùng',
    gender: 'MALE',
    dob: '15/06/1982',
    address: 'Hải Châu, Đà Nẵng',
    status: 'ACTIVE',
    created_at: '2025-11-12T08:30:00Z',
    relationships: [
      {
        id: 'pt-001-sp',
        full_name: 'Trần Thị Thu Mai',
        relationship: 'VO_CHONG',
        relation_role: 'Vợ',
        phone: '0903654321',
        gender: 'FEMALE',
        dob: '22/09/1985',
        status: 'ACTIVE',
      },
      {
        id: 'pt-001-c1',
        full_name: 'Nguyễn Minh Tuấn',
        relationship: 'CON',
        relation_role: 'Con trai',
        phone: '0903112233',
        gender: 'MALE',
        dob: '10/04/2012',
        status: 'ACTIVE',
      },
      {
        id: 'pt-001-c2',
        full_name: 'Nguyễn Thảo Linh',
        relationship: 'CON',
        relation_role: 'Con gái',
        phone: '',
        gender: 'FEMALE',
        dob: '18/11/2016',
        status: 'ACTIVE',
      },
      {
        id: 'pt-001-p1',
        full_name: 'Nguyễn Văn Bình',
        relationship: 'BO_ME',
        relation_role: 'Bố',
        phone: '0913987654',
        gender: 'MALE',
        dob: '05/01/1954',
        status: 'ACTIVE',
      },
      {
        id: 'pt-001-p2',
        full_name: 'Lê Thị Hòa',
        relationship: 'BO_ME',
        relation_role: 'Mẹ',
        phone: '0913987655',
        gender: 'FEMALE',
        dob: '12/08/1958',
        status: 'ACTIVE',
      },
    ],
  },
  {
    id: 'pt-002',
    user_id: 'pt-002',
    full_name: 'Trần Thị Thu Mai',
    email: 'thumai.tran@gmail.com',
    phone: '0903654321',
    family_role: 'VO_CHONG',
    family_role_label: 'Vợ',
    family_id: 'FM-HUNG-01',
    family_name: 'Gia đình Nguyễn Văn Hùng',
    gender: 'FEMALE',
    dob: '22/09/1985',
    address: 'Hải Châu, Đà Nẵng',
    status: 'ACTIVE',
    created_at: '2025-11-15T09:15:00Z',
    relationships: [
      {
        id: 'pt-001',
        full_name: 'Nguyễn Văn Hùng',
        relationship: 'VO_CHONG',
        relation_role: 'Chồng (Chủ hộ)',
        phone: '0903123456',
        gender: 'MALE',
        dob: '15/06/1982',
        status: 'ACTIVE',
      },
      {
        id: 'pt-001-c1',
        full_name: 'Nguyễn Minh Tuấn',
        relationship: 'CON',
        relation_role: 'Con trai',
        phone: '0903112233',
        gender: 'MALE',
        dob: '10/04/2012',
        status: 'ACTIVE',
      },
    ],
  },
  {
    id: 'pt-003',
    user_id: 'pt-003',
    full_name: 'Lê Hoàng Nam',
    email: 'nam.lehoang@yahoo.com',
    phone: '0918765432',
    family_role: 'CHU_HO',
    family_role_label: 'Chủ hộ gia đình',
    family_id: 'FM-NAM-02',
    family_name: 'Gia đình Lê Hoàng Nam',
    gender: 'MALE',
    dob: '08/03/1990',
    address: 'Thanh Khê, Đà Nẵng',
    status: 'ACTIVE',
    created_at: '2025-12-01T14:20:00Z',
    relationships: [
      {
        id: 'pt-003-sp',
        full_name: 'Phạm Quỳnh Nga',
        relationship: 'VO_CHONG',
        relation_role: 'Vợ',
        phone: '0918889900',
        gender: 'FEMALE',
        dob: '14/02/1993',
        status: 'ACTIVE',
      },
      {
        id: 'pt-003-c1',
        full_name: 'Lê Gia Bảo',
        relationship: 'CON',
        relation_role: 'Con trai',
        phone: '',
        gender: 'MALE',
        dob: '20/10/2020',
        status: 'ACTIVE',
      },
    ],
  },
  {
    id: 'pt-004',
    user_id: 'pt-004',
    full_name: 'Vũ Đình Trọng',
    email: 'trong.vudinh@gmail.com',
    phone: '0987112244',
    family_role: 'CHU_HO',
    family_role_label: 'Chủ hộ gia đình',
    family_id: 'FM-TRONG-03',
    family_name: 'Gia đình Vũ Đình Trọng',
    gender: 'MALE',
    dob: '19/12/1978',
    address: 'Sơn Trà, Đà Nẵng',
    status: 'BANNED',
    is_banned: true,
    ban_reason: 'Vi phạm nghiêm trọng điều khoản sử dụng',
    created_at: '2026-01-10T11:00:00Z',
    relationships: [
      {
        id: 'pt-004-sp',
        full_name: 'Ngô Thanh Hương',
        relationship: 'VO_CHONG',
        relation_role: 'Vợ',
        phone: '0987998877',
        gender: 'FEMALE',
        dob: '04/07/1980',
        status: 'ACTIVE',
      },
    ],
  },
  {
    id: 'pt-005',
    user_id: 'pt-005',
    full_name: 'Đặng Bảo Yến',
    email: 'baoyen.dang@outlook.com',
    phone: '0935123987',
    family_role: 'THAN_NHAN',
    family_role_label: 'Thân nhân',
    family_id: 'FM-NAM-02',
    family_name: 'Gia đình Lê Hoàng Nam',
    gender: 'FEMALE',
    dob: '25/07/1965',
    address: 'Thanh Khê, Đà Nẵng',
    status: 'ACTIVE',
    created_at: '2026-02-18T16:45:00Z',
    relationships: [],
  },
]

/**
 * UserManagement Page
 * Trang Quản lý người dùng: hiển thị danh sách người dùng PATIENT, cơ cấu hộ gia đình,
 * và các action Khóa / Cấm tài khoản (UI preview) cùng Modal chi tiết kèm sơ đồ gia đình Graph.
 */
export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [stats, setStats] = useState({
    total_users: 0,
    total_heads: 0,
    total_members: 0,
    total_locked_banned: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  // Bộ lọc
  const [search, setSearch] = useState('')
  const [familyRole, setFamilyRole] = useState('ALL')

  // Modal thao tác Khóa / Mở khóa / Cấm
  const [actionModal, setActionModal] = useState({
    open: false,
    type: 'lock', // 'lock' | 'unlock' | 'ban'
    user: null,
    submitting: false,
  })

  // Modal xem chi tiết người dùng & sơ đồ Graph
  const [detailModal, setDetailModal] = useState({
    open: false,
    user: null,
  })

  // Tính toán các chỉ số thống kê từ danh sách
  const calculateStats = (list) => {
    const total = list.length
    const heads = list.filter((u) => {
      const caringCount = Number(u.caring_for_count || u.family_members_cared_for?.length || 0)
      return (
        u.family_role === 'CHU_HO' ||
        u.family_role === 'CAREGIVER' ||
        Boolean(u.is_head) ||
        caringCount > 0
      )
    }).length
    const members = Math.max(0, total - heads)
    const banned = list.filter(
      (u) => u.status === 'BANNED' || Boolean(u.is_banned)
    ).length

    return {
      total_users: total,
      total_heads: heads,
      total_members: members,
      total_banned: banned,
      total_locked_banned: banned,
    }
  }

  // Tải danh sách người dùng từ backend
  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (search.trim()) params.search = search.trim()
      if (familyRole !== 'ALL') params.familyRole = familyRole

      const res = await getPatients(params)
      // Cấu trúc response có thể là: { data: [...], stats: {...} } hoặc mảng trực tiếp
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.patients)
        ? res.patients
        : Array.isArray(res?.users)
        ? res.users
        : Array.isArray(res)
        ? res
        : Array.isArray(res?.content)
        ? res.content
        : []

      if (list.length > 0) {
        setUsers(list)
        if (res?.stats) {
          setStats(res.stats)
        } else {
          setStats(calculateStats(list))
        }
      } else {
        // Nếu backend chưa có dữ liệu PATIENT, sử dụng dữ liệu mẫu trực quan
        setUsers(SEED_USERS)
        setStats(calculateStats(SEED_USERS))
      }
    } catch (err) {
      console.warn('[UserManagement] API Fetch error, using seed data:', err)
      setUsers(SEED_USERS)
      setStats(calculateStats(SEED_USERS))
    } finally {
      setLoading(false)
    }
  }, [search, familyRole])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  // Mở modal thao tác
  const handleOpenAction = (user, type) => {
    setActionModal({
      open: true,
      type,
      user,
      submitting: false,
    })
  }

  // Xác nhận thực hiện Cấm / Gỡ cấm (Ban / Unban)
  const handleConfirmAction = async (reason) => {
    const { user, type } = actionModal
    if (!user) return

    const id = user.id || user.user_id
    const fullName = user.full_name || user.fullName || user.name || 'Người dùng'

    setActionModal((m) => ({ ...m, submitting: true }))

    try {
      if (type === 'ban') {
        await banUser(id, reason)
        setToast(`Đã cấm tài khoản ${fullName} thành công.`)
      } else {
        await unbanUser(id)
        setToast(`Đã gỡ cấm tài khoản ${fullName} thành công.`)
      }

      // Cập nhật trạng thái người dùng tại local state
      setUsers((prev) =>
        prev.map((item) => {
          const itemId = item.id || item.user_id
          if (itemId === id) {
            const isBanned = type === 'ban'
            return {
              ...item,
              status: isBanned ? 'BANNED' : 'ACTIVE',
              is_banned: isBanned,
              banned_at: isBanned ? new Date().toISOString() : null,
              ban_reason: isBanned ? reason : null,
            }
          }
          return item
        })
      )

      // Cập nhật lại stats
      setStats((prev) => ({
        ...prev,
        total_banned:
          type === 'unban'
            ? Math.max(0, (prev.total_banned ?? prev.total_locked_banned ?? 0) - 1)
            : (prev.total_banned ?? prev.total_locked_banned ?? 0) + 1,
        total_locked_banned:
          type === 'unban'
            ? Math.max(0, (prev.total_banned ?? prev.total_locked_banned ?? 0) - 1)
            : (prev.total_banned ?? prev.total_locked_banned ?? 0) + 1,
      }))

      // Nếu đang mở detail modal của chính user đó, cập nhật luôn detail
      if (detailModal.open && (detailModal.user?.id === id || detailModal.user?.user_id === id)) {
        setDetailModal((prev) => ({
          ...prev,
          user: {
            ...prev.user,
            status: type === 'ban' ? 'BANNED' : 'ACTIVE',
            is_banned: type === 'ban',
            banned_at: type === 'ban' ? new Date().toISOString() : null,
            ban_reason: type === 'ban' ? reason : null,
          },
        }))
      }

      setActionModal({ open: false, type: 'ban', user: null, submitting: false })
      loadUsers()
    } catch (err) {
      alert(`Thao tác không thành công: ${err.message}`)
      setActionModal((m) => ({ ...m, submitting: false }))
    }
  }

  return (
    <>
      {/* ── Tiêu đề trang ── */}
      <header className="page-header">
        <div>
          <h1>Quản lý người dùng</h1>
          <p>Quản lý tài khoản Bệnh nhân và sơ đồ liên kết gia đình trong hệ sinh thái DrFamilyOi.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn secondary"
            onClick={loadUsers}
            title="Làm mới danh sách từ máy chủ"
          >
            <RefreshCcw className="icon-sm" aria-hidden="true" /> Làm mới
          </button>
        </div>
      </header>

      {/* ── Thông báo Toast ── */}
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
      <UserStats stats={stats} />

      {/* ── Bảng danh sách & Bộ lọc ── */}
      <UserTable
        users={users}
        loading={loading}
        onAction={handleOpenAction}
        onDetail={(u) => setDetailModal({ open: true, user: u })}
        onSearchChange={(val) => setSearch(val)}
        onRoleFilterChange={(val) => setFamilyRole(val)}
        searchTerm={search}
        roleFilter={familyRole}
      />

      {/* ── Modal xác nhận Khóa / Mở khóa / Cấm (Ban / Lock UI) ── */}
      <UserActionModal
        open={actionModal.open}
        type={actionModal.type}
        user={actionModal.user}
        submitting={actionModal.submitting}
        onConfirm={handleConfirmAction}
        onClose={() => setActionModal((m) => ({ ...m, open: false }))}
      />

      {/* ── Modal Xem chi tiết hồ sơ & Sơ đồ gia đình Graph ── */}
      <UserDetailModal
        open={detailModal.open}
        user={detailModal.user}
        onClose={() => setDetailModal({ open: false, user: null })}
        onSelectUser={(member) => {
          if (!member) return
          const memberId = member.id || member.user_id || member.patient_id
          const existing = users.find(
            (item) => (item.id || item.user_id || item.patient_id) === memberId
          )
          setDetailModal({
            open: true,
            user: existing ? { ...existing, ...member } : member,
          })
        }}
        onAction={(u, actionType) => {
          handleOpenAction(u, actionType)
        }}
        onUserUpdated={(updatedUser) => {
          if (!updatedUser) return
          setUsers((prev) =>
            prev.map((item) => {
              const itemId = item.id || item.user_id
              const targetId = updatedUser.id || updatedUser.user_id
              return itemId === targetId ? { ...item, ...updatedUser } : item
            })
          )
        }}
      />
    </>
  )
}
