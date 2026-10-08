import { useMemo, useState } from 'react'
import { AlertTriangle, Building2, Eye, Search, Stethoscope, UserCheck, UserX } from 'lucide-react'
import { isExpired } from './PharmacistDetailModal'

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return 'DS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/**
 * PharmacistTable component
 * Danh sách hiển thị và tìm kiếm / lọc Dược sĩ
 */
export default function PharmacistTable({
  pharmacists = [],
  loading = false,
  onAction, // (pharmacist, 'suspend' | 'activate') => void
  onDetail, // (pharmacist) => void
}) {
  const [search, setSearch] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'ACTIVE' | 'ON_DUTY' | 'SUSPENDED'

  // Trích xuất danh sách tất cả chuyên môn duy nhất để làm filter
  const allSpecialties = useMemo(() => {
    const set = new Set()
    pharmacists.forEach((p) => {
      if (Array.isArray(p.specialties)) {
        p.specialties.forEach((s) => s && set.add(s.trim()))
      }
    })
    return Array.from(set)
  }, [pharmacists])

  // Lọc dữ liệu theo search và filter
  const filtered = useMemo(() => {
    return pharmacists.filter((p) => {
      const name = (p.users?.full_name || p.fullName || '').toLowerCase()
      const email = (p.users?.email || p.email || '').toLowerCase()
      const licence = (p.licence_number || p.license || '').toLowerCase()
      const workplace = (p.workplace || '').toLowerCase()
      const specs = Array.isArray(p.specialties) ? p.specialties.join(' ').toLowerCase() : ''

      // Lọc search
      if (search.trim()) {
        const q = search.toLowerCase().trim()
        const match =
          name.includes(q) ||
          email.includes(q) ||
          licence.includes(q) ||
          workplace.includes(q) ||
          specs.includes(q)
        if (!match) return false
      }

      // Lọc chuyên môn
      if (specialtyFilter !== 'ALL') {
        if (!Array.isArray(p.specialties) || !p.specialties.includes(specialtyFilter)) {
          return false
        }
      }

      // Lọc trạng thái
      if (statusFilter === 'ACTIVE') {
        if (p.suspended) return false
      } else if (statusFilter === 'ON_DUTY') {
        if (!p.on_duty || p.suspended) return false
      } else if (statusFilter === 'SUSPENDED') {
        if (!p.suspended) return false
      }

      return true
    })
  }, [pharmacists, search, specialtyFilter, statusFilter])

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      {/* ── Toolbar: Tìm kiếm & Lọc ── */}
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
        <div className="search" style={{ minWidth: 260, borderRadius: 6 }}>
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm Dược sĩ theo tên, nơi công tác, chuyên môn…"
            aria-label="Tìm kiếm Dược sĩ"
          />
        </div>

        {/* Lọc chuyên môn */}
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          style={{ borderRadius: 6 }}
          aria-label="Lọc theo chuyên môn"
        >
          <option value="ALL">Tất cả chuyên môn</option>
          {allSpecialties.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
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
          <option value="ON_DUTY">Đang trực tuyến</option>
          <option value="SUSPENDED">Tạm ngưng</option>
        </select>
      </div>

      {/* ── Bảng dữ liệu ── */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: '25%' }}>DƯỢC SĨ</th>
              <th style={{ width: '22%' }}>NƠI CÔNG TÁC</th>
              <th style={{ width: '21%' }}>CHUYÊN MÔN</th>
              <th style={{ width: '10%' }}>TRỰC TUYẾN</th>
              <th style={{ width: '10%' }}>TRẠNG THÁI</th>
              <th style={{ textAlign: 'right', width: '12%', minWidth: 165 }}>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                  Đang tải danh sách dược sĩ từ máy chủ…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0' }}>
                  <div className="empty" style={{ height: 'auto', padding: 20 }}>
                    <Stethoscope style={{ width: 36, height: 36, color: 'var(--muted)', opacity: 0.6 }} />
                    <strong style={{ fontSize: 16, margin: '8px 0 4px' }}>Không tìm thấy Dược sĩ</strong>
                    <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                      Không có kết quả nào phù hợp với bộ lọc hiện tại.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const id = p.user_id || p.id
                const fullName = p.users?.full_name || p.fullName || 'Dược sĩ'
                const email = p.users?.email || p.email || '—'
                const avatarUrl = p.users?.avatar_url
                const licence = p.licence_number || p.license || '—'
                const workplace = p.workplace || 'Chưa cập nhật nơi công tác'
                const expYears = p.years_experience ?? 0
                const isSuspended = Boolean(p.suspended)
                const isOnDuty = Boolean(p.on_duty)
                const specs = Array.isArray(p.specialties) ? p.specialties : []

                // Kiểm tra hết hạn CCHN & giấy phép nếu API list trả về
                const licenceExpiresOn = p.licence_expires_on || p.license_expires_on
                const expiresOn = p.expires_on
                const isLicenceExpired = Boolean(p.is_licence_expired || p.licence_expired) || isExpired(licenceExpiresOn)
                const isExpiresOnExpired = Boolean(p.is_expired || p.expired) || isExpired(expiresOn)
                const hasExpired = isLicenceExpired || isExpiresOnExpired
                const expiredReason = isLicenceExpired
                  ? 'Chứng chỉ CCHN đã hết hạn'
                  : isExpiresOnExpired
                  ? 'Hiệu lực giấy phép đã hết hạn'
                  : 'Giấy tờ/chứng chỉ đã hết hạn'

                return (
                  <tr key={id}>
                    {/* Cột 1: Dược sĩ (Họ tên + email + avatar) */}
                    <td>
                      <div className="person" style={{ gap: 12 }}>
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={fullName}
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '50%',
                              objectFit: 'cover',
                            }}
                          />
                        ) : (
                          <span
                            className="avatar"
                            style={{
                              width: 36,
                              height: 36,
                              fontSize: 12,
                              fontWeight: 600,
                              background: isSuspended ? '#f3f4f6' : 'var(--pale)',
                              color: isSuspended ? 'var(--muted)' : 'var(--forest)',
                            }}
                          >
                            {getInitials(fullName)}
                          </span>
                        )}
                        <div>
                          <strong style={{ fontSize: 13.5, color: isSuspended ? 'var(--muted)' : 'var(--ink)' }}>
                            DS. {fullName}
                          </strong>
                          <small style={{ fontSize: 12, color: 'var(--muted)' }}>{email}</small>
                        </div>
                      </div>
                    </td>

                    {/* Cột 2: Nơi công tác */}
                    <td>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: 'var(--ink)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Building2 style={{ width: 14, height: 14, color: 'var(--muted)', flexShrink: 0 }} />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {workplace}
                        </span>
                      </div>
                    </td>

                    {/* Cột 3: Chuyên môn */}
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {specs.length > 0 ? (
                          specs.map((s) => (
                            <span
                              key={s}
                              style={{
                                fontSize: 11,
                                padding: '2px 7px',
                                background: '#f0f4f0',
                                color: 'var(--forest)',
                                borderRadius: 4,
                                border: '1px solid #dce6dc',
                              }}
                            >
                              {s}
                            </span>
                          ))
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>—</span>
                        )}
                      </div>
                    </td>

                    {/* Cột 4: Trực tuyến (On Duty) */}
                    <td>
                      {isOnDuty ? (
                        <span className="status positive" style={{ fontSize: 12 }}>
                          <i aria-hidden="true" /> Đang trực
                        </span>
                      ) : (
                        <span className="status" style={{ fontSize: 12, color: 'var(--muted)' }}>
                          <i aria-hidden="true" style={{ background: '#94a3b8' }} /> Ngoại tuyến
                        </span>
                      )}
                    </td>

                    {/* Cột 5: Trạng thái (Hoạt động / Tạm ngưng) */}
                    <td>
                      {isSuspended ? (
                        <div>
                          <span className="status danger" style={{ fontSize: 12 }}>
                            <i aria-hidden="true" /> Tạm ngưng
                          </span>
                          {p.suspension_reason && (
                            <small
                              style={{
                                display: 'block',
                                fontSize: 11,
                                color: 'var(--red)',
                                marginTop: 2,
                                maxWidth: 160,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={p.suspension_reason}
                            >
                              {p.suspension_reason}
                            </small>
                          )}
                        </div>
                      ) : (
                        <div>
                          <span className="status positive" style={{ fontSize: 12 }}>
                            <i aria-hidden="true" /> Đang hoạt động
                          </span>
                          {hasExpired && (
                            <div style={{ marginTop: 3 }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  background: '#fee2e2',
                                  color: 'var(--red)',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  border: '1px solid #fecaca',
                                }}
                                title="Phát hiện giấy phép / CCHN đã hết hạn"
                              >
                                <AlertTriangle style={{ width: 11, height: 11 }} /> Hết hạn
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Cột 6: Thao tác (Xem chi tiết + Kích hoạt hoặc Tạm ngưng) */}
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="link"
                          style={{
                            fontSize: 12.5,
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: 'var(--forest)',
                            textDecoration: 'none',
                            padding: '3px 8px',
                            borderRadius: 4,
                            background: '#eef4ed',
                            border: '1px solid #d4e2d3',
                            marginRight: 0,
                          }}
                          onClick={() => onDetail && onDetail(p)}
                          title="Xem chi tiết thông tin hồ sơ và ảnh file đính kèm"
                        >
                          <Eye style={{ width: 13, height: 13 }} /> Chi tiết
                        </button>

                        {isSuspended ? (
                          <button
                            type="button"
                            className="link green"
                            style={{
                              fontSize: 12.5,
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              marginRight: 0,
                            }}
                            onClick={() => onAction(p, 'activate')}
                          >
                            <UserCheck style={{ width: 13, height: 13 }} /> Kích hoạt
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="link red"
                            style={{
                              fontSize: 12.5,
                              fontWeight: hasExpired ? 700 : 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              marginRight: 0,
                              ...(hasExpired ? { color: '#dc2626' } : {}),
                            }}
                            onClick={() => onAction(p, 'suspend', hasExpired ? expiredReason : '')}
                            title={hasExpired ? 'Tạm ngưng do có giấy tờ hết hạn' : 'Tạm ngưng tài khoản'}
                          >
                            <UserX style={{ width: 13, height: 13 }} /> {hasExpired ? 'Tạm ngưng (Hết hạn)' : 'Tạm ngưng'}
                          </button>
                        )}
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
