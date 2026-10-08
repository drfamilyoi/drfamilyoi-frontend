import { useMemo, useState, useEffect } from 'react'
import { ChevronRight, Lock, Search, ShieldAlert, Unlock, UsersRound } from 'lucide-react'

function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/)
  if (parts.length === 0 || !parts[0]) return 'ND'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function TableUserAvatar({ src, name, isBanned, isLocked }) {
  const [failed, setFailed] = useState(false)
  const toneClass = isBanned ? ' danger' : isLocked ? ' warn' : ''

  useEffect(() => {
    setFailed(false)
  }, [src])

  return (
    <span className={`ut-avatar${toneClass}`}>
      {src && !failed ? (
        <img
          src={src}
          alt=""
          onError={() => setFailed(true)}
        />
      ) : (
        getInitials(name)
      )}
    </span>
  )
}

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

/**
 * UserTable component
 * Hiển thị danh sách Người dùng & Bệnh nhân, bộ lọc vai trò gia đình, tìm kiếm và các action Chi tiết / Khóa / Cấm
 */
export default function UserTable({
  users = [],
  loading = false,
  onAction, // (user, 'lock' | 'unlock' | 'ban') => void
  onDetail, // (user) => void
  onSearchChange,
  onRoleFilterChange,
  searchTerm = '',
  roleFilter = 'ALL',
}) {
  const [localSearch, setLocalSearch] = useState(searchTerm)
  const [localRoleFilter, setLocalRoleFilter] = useState(roleFilter)
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'ACTIVE' | 'LOCKED' | 'BANNED'

  // Lọc dữ liệu client-side nếu API trả về danh sách đầy đủ
  const filtered = useMemo(() => {
    return users.filter((u) => {
      const name = (u.full_name || u.fullName || u.name || '').toLowerCase()
      const email = (u.email || '').toLowerCase()
      const phone = (u.phone || '').toLowerCase()
      const familyName = (u.family_name || u.household_name || '').toLowerCase()
      const familyId = (u.family_id || u.household_id || '').toLowerCase()

      // Lọc tìm kiếm
      if (localSearch.trim()) {
        const q = localSearch.toLowerCase().trim()
        const match =
          name.includes(q) ||
          email.includes(q) ||
          phone.includes(q) ||
          familyName.includes(q) ||
          familyId.includes(q)
        if (!match) return false
      }

      // Lọc vai trò gia đình
      if (localRoleFilter !== 'ALL') {
        const r = (u.family_role || '').toUpperCase()
        const caring = Number(u.caring_for_count || 0)
        if (localRoleFilter === 'CAREGIVER' || localRoleFilter === 'CHU_HO') {
          if (r !== 'CAREGIVER' && r !== 'CHU_HO' && !u.is_head && caring === 0) return false
        } else if (localRoleFilter === 'FAMILY_MEMBER' || localRoleFilter === 'THAN_NHAN') {
          if (r !== 'FAMILY_MEMBER' && r !== 'THAN_NHAN') return false
        } else if (localRoleFilter === 'INDIVIDUAL') {
          if (r !== 'INDIVIDUAL') return false
        }
      }

      // Lọc trạng thái
      const isLocked = u.status === 'LOCKED' || Boolean(u.is_locked)
      const isBanned = u.status === 'BANNED' || Boolean(u.is_banned)
      if (statusFilter === 'ACTIVE') {
        if (isLocked || isBanned) return false
      } else if (statusFilter === 'LOCKED') {
        if (!isLocked) return false
      } else if (statusFilter === 'BANNED') {
        if (!isBanned) return false
      }

      return true
    })
  }, [users, localSearch, localRoleFilter, statusFilter])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (onSearchChange) onSearchChange(localSearch)
  }

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      {/* ── Toolbar: Tìm kiếm & Lọc ── */}
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flex: '1 1 280px', minWidth: 260 }}>
          <div className="search" style={{ width: '100%', borderRadius: 6 }}>
            <Search aria-hidden="true" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value)
                if (onSearchChange) onSearchChange(e.target.value)
              }}
              placeholder="Tìm theo tên, số điện thoại, email, nhóm gia đình…"
              aria-label="Tìm kiếm người dùng"
            />
          </div>
        </form>

        {/* Lọc vai trò gia đình */}
        <select
          value={localRoleFilter}
          onChange={(e) => {
            setLocalRoleFilter(e.target.value)
            if (onRoleFilterChange) onRoleFilterChange(e.target.value)
          }}
          style={{ borderRadius: 6 }}
          aria-label="Lọc theo vai trò gia đình"
        >
          <option value="ALL">Tất cả vai trò</option>
          <option value="CAREGIVER">Chủ hộ / Quản lý gia đình</option>
          <option value="FAMILY_MEMBER">Thành viên được chăm sóc</option>
          <option value="INDIVIDUAL">Tài khoản độc lập</option>
        </select>

        {/* Lọc trạng thái */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ borderRadius: 6 }}
          aria-label="Lọc theo trạng thái"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Tạm khóa</option>
          <option value="BANNED">Bị cấm</option>
        </select>
      </div>

      {/* ── Bảng dữ liệu ── */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: '28%' }}>NGƯỜI DÙNG</th>
              <th style={{ width: '18%' }}>VAI TRÒ GIA ĐÌNH</th>
              <th style={{ width: '20%' }}>HỘ GIA ĐÌNH</th>
              <th style={{ width: '12%' }}>NGÀY THAM GIA</th>
              <th style={{ width: '11%' }}>TRẠNG THÁI</th>
              <th style={{ textAlign: 'right', width: '16%', minWidth: 190 }}>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                  Đang tải danh sách người dùng từ máy chủ…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                  <div className="empty" style={{ height: 'auto', padding: 20 }}>
                    <UsersRound style={{ width: 36, height: 36, color: 'var(--muted)', opacity: 0.6 }} />
                    <strong style={{ fontSize: 16, margin: '8px 0 4px' }}>Không tìm thấy người dùng</strong>
                    <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                      Không có tài khoản nào phù hợp với bộ lọc hiện tại.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((u) => {
                const id = u.id || u.user_id
                const fullName = u.full_name || u.fullName || u.name || 'Người dùng'
                const contact = u.email || u.phone || 'Chưa có thông tin liên hệ'
                const caringCount = Number(u.caring_for_count || u.family_members_cared_for?.length || 0)
                const isHead =
                  u.family_role === 'CAREGIVER' ||
                  u.family_role === 'CHU_HO' ||
                  Boolean(u.is_head) ||
                  caringCount > 0
                const familyRole = isHead
                  ? 'Chủ hộ'
                  : u.family_role === 'FAMILY_MEMBER'
                  ? 'Thành viên'
                  : u.family_role === 'INDIVIDUAL'
                  ? 'Tài khoản độc lập'
                  : (u.family_role_label || u.family_role || 'Thành viên')
                const familyName = u.family_name || u.household_name || `Gia đình ${fullName}`
                const isLocked = u.status === 'LOCKED' || Boolean(u.is_locked)
                const isBanned = u.status === 'BANNED' || Boolean(u.is_banned)
                const createdAt = u.created_at || u.createdAt
                const avatarUrl = u.avatar_url || u.avatar || u.photo_url || u.picture || u.users?.avatar_url

                return (
                  <tr key={id}>
                    <td>
                      <div className="ut-person">
                        <TableUserAvatar
                          src={avatarUrl}
                          name={fullName}
                          isBanned={isBanned}
                          isLocked={isLocked}
                        />
                        <div className="ut-person-text">
                          <strong title={fullName}>{fullName}</strong>
                          <span title={contact}>{contact}</span>
                        </div>
                      </div>
                    </td>

                    <td className="ut-role">{familyRole}</td>

                    <td className="ut-cell-text">{familyName}</td>

                    <td className="ut-cell-muted">{formatDate(createdAt)}</td>

                    <td>
                      <span className={`ut-state ${isBanned ? 'danger' : isLocked ? 'warn' : 'ok'}`}>
                        {isBanned ? 'Bị cấm' : isLocked ? 'Tạm khóa' : 'Hoạt động'}
                      </span>
                    </td>

                    <td>
                      <div className="ut-actions">
                        {isLocked ? (
                          <button type="button" className="ut-act" onClick={() => onAction && onAction(u, 'unlock')}>
                            <Unlock aria-hidden="true" /> Mở khóa
                          </button>
                        ) : (
                          <button type="button" className="ut-act" onClick={() => onAction && onAction(u, 'lock')}>
                            <Lock aria-hidden="true" /> Khóa
                          </button>
                        )}
                        {!isBanned && (
                          <button type="button" className="ut-act danger" onClick={() => onAction && onAction(u, 'ban')}>
                            <ShieldAlert aria-hidden="true" /> Cấm
                          </button>
                        )}
                        <button
                          type="button"
                          className="user-row-expand-btn"
                          onClick={() => onDetail && onDetail(u)}
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết ${fullName}`}
                        >
                          <ChevronRight className="user-row-expand-icon" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
