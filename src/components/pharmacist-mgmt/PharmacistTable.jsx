import { useMemo, useState, useEffect } from 'react'
import { ChevronRight, Loader2, Lock, Search, Stethoscope, Unlock } from 'lucide-react'
import { isExpired } from './PharmacistDetailModal'
import { getDocumentSignedUrl } from '../pharmacist/approvalUtils'

function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/)
  if (parts.length === 0 || !parts[0]) return 'DS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function TableUserAvatar({ src, portraitPath, name, isSuspended }) {
  const [failed, setFailed] = useState(false)
  const [resolvedUrl, setResolvedUrl] = useState(src || null)
  const toneClass = isSuspended ? ' warn' : ''

  useEffect(() => {
    setFailed(false)
    if (src) {
      setResolvedUrl(src)
      return
    }
    const rawPath = portraitPath
    if (!rawPath) {
      setResolvedUrl(null)
      return
    }
    if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
      setResolvedUrl(rawPath)
      return
    }
    let isMounted = true
    getDocumentSignedUrl(rawPath)
      .then((url) => {
        if (isMounted && url) {
          setResolvedUrl(url)
        }
      })
      .catch(() => {})

    return () => {
      isMounted = false
    }
  }, [src, portraitPath])

  const displaySrc = resolvedUrl || src

  return (
    <span className={`ut-avatar${toneClass}`}>
      {displaySrc && !failed ? (
        <img
          src={displaySrc}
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
 * PharmacistTable component
 * Hiển thị danh sách Dược sĩ, chuẩn hóa thiết kế đồng bộ hoàn toàn với UserTable (Quản lý người dùng)
 */
export default function PharmacistTable({
  pharmacists = [],
  loading = false,
  onAction, // (pharmacist, 'suspend' | 'activate', reason) => void
  onDetail, // (pharmacist) => void
  onToggleReviewer, // (pharmacist) => void
  togglingReviewerIds = {},
  flagFilter = 'ALL',
  onFlagFilterChange,
  onFlagDismissSuccess,
}) {
  const [search, setSearch] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL') // 'ALL' | 'ACTIVE' | 'ON_DUTY' | 'SUSPENDED' | 'REVIEWER'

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
      const phone = (p.users?.phone || p.phone || '').toLowerCase()
      const licence = (p.licence_number || p.license || '').toLowerCase()
      const workplace = (p.workplace || '').toLowerCase()
      const specs = Array.isArray(p.specialties) ? p.specialties.join(' ').toLowerCase() : ''

      // Lọc search
      if (search.trim()) {
        const q = search.toLowerCase().trim()
        const match =
          name.includes(q) ||
          email.includes(q) ||
          phone.includes(q) ||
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
      } else if (statusFilter === 'REVIEWER') {
        if (!p.is_clinical_reviewer) return false
      }

      // Lọc trạng thái cờ cảnh báo khiếu nại
      if (flagFilter && flagFilter !== 'ALL') {
        const currentFlag = p.flagStatus || 'NONE'
        if (currentFlag !== flagFilter) return false
      }

      return true
    })
  }, [pharmacists, search, specialtyFilter, statusFilter, flagFilter])

  return (
    <section className="panel" style={{ borderRadius: 8, overflow: 'hidden' }}>
      {/* ── Toolbar: Tìm kiếm & Lọc (Đồng bộ chuẩn UserTable) ── */}
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 10, padding: '14px 16px' }}>
        <div className="search" style={{ flex: '1 1 280px', minWidth: 260, borderRadius: 6 }}>
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên, số điện thoại, email, số CCHN, nơi công tác…"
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
          <option value="REVIEWER">Kiểm duyệt viên</option>
        </select>

        {/* Lọc trạng thái cờ cảnh báo khiếu nại */}
        <select
          value={flagFilter}
          onChange={(e) => onFlagFilterChange && onFlagFilterChange(e.target.value)}
          style={{ borderRadius: 6 }}
          aria-label="Lọc theo cờ cảnh báo"
        >
          <option value="ALL">Tất cả cảnh báo</option>
          <option value="FLAGGED">Cần chú ý (Đang gắn cờ)</option>
          <option value="DISMISSED">Đã bỏ qua</option>
          <option value="NONE">Bình thường</option>
        </select>
      </div>

      {/* ── Bảng dữ liệu (Đồng bộ hoàn toàn class ut- của UserTable) ── */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: '25%' }}>DƯỢC SĨ</th>
              <th style={{ width: '18%' }}>NƠI CÔNG TÁC</th>
              <th style={{ width: '16%' }}>CHUYÊN MÔN</th>
              <th style={{ width: '11%' }}>NGÀY THAM GIA</th>
              <th style={{ width: '11%' }}>TRẠNG THÁI</th>
              <th style={{ width: '9%', textAlign: 'center' }}>KIỂM DUYỆT VIÊN</th>
              <th style={{ textAlign: 'right', width: '10%', minWidth: 165 }}>THAO TÁC</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)' }}>
                  Đang tải danh sách dược sĩ từ máy chủ…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '48px 0' }}>
                  <div className="empty" style={{ height: 'auto', padding: 20 }}>
                    <Stethoscope style={{ width: 36, height: 36, color: 'var(--muted)', opacity: 0.6 }} />
                    <strong style={{ fontSize: 16, margin: '8px 0 4px' }}>Không tìm thấy Dược sĩ</strong>
                    <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                      Không có tài khoản dược sĩ nào phù hợp với bộ lọc hiện tại.
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const id = p.user_id || p.id
                const fullName = p.users?.full_name || p.fullName || 'Dược sĩ'
                const contact = p.users?.email || p.email || p.users?.phone || p.phone || 'Chưa cập nhật'
                const avatarSrc =
                  p.users?.avatar_url ||
                  p.avatar_url ||
                  p.avatar ||
                  p.photo_url ||
                  (p.portrait_url && p.portrait_url.startsWith('http') ? p.portrait_url : null)
                const portraitPath =
                  p.portrait_path ||
                  p.portrait_url ||
                  p.application?.portrait_path

                const workplace = p.workplace || 'Chưa cập nhật nơi công tác'
                const isSuspended = Boolean(p.suspended)
                const isOnDuty = Boolean(p.on_duty)
                const isReviewer = Boolean(p.is_clinical_reviewer)
                const isTogglingReviewer = Boolean(togglingReviewerIds[id])
                const reviewerToggleDisabled = (isSuspended && !isReviewer) || isTogglingReviewer
                const reviewerTooltip =
                  isSuspended && !isReviewer
                    ? 'Không thể cấp quyền kiểm duyệt cho dược sĩ đang bị tạm ngưng'
                    : isSuspended && isReviewer
                    ? 'Quyền kiểm duyệt đang bị vô hiệu hóa do tài khoản tạm ngưng (bấm để thu hồi)'
                    : isReviewer
                    ? 'Bấm để thu hồi quyền kiểm duyệt chuyên môn'
                    : 'Bấm để cấp quyền kiểm duyệt chuyên môn'
                const specs = Array.isArray(p.specialties) ? p.specialties : []
                const createdAt = p.created_at || p.users?.created_at

                // Kiểm tra chứng chỉ bổ trợ / CME quá hạn (kind !== 'CCHN')
                const nonCchnCreds = Array.isArray(p.pharmacist_credentials)
                  ? p.pharmacist_credentials.filter((c) => String(c?.kind || '').toUpperCase() !== 'CCHN')
                  : []
                const hasExpiredNonCchn = nonCchnCreds.some(
                  (c) => c?.expired === true || isExpired(c?.expires_on)
                )
                const expiredReason = hasExpiredNonCchn
                  ? 'Chứng chỉ / CME quá hạn'
                  : ''

                return (
                  <tr key={id}>
                    <td>
                      <div className="ut-person">
                        <TableUserAvatar
                          src={avatarSrc}
                          portraitPath={portraitPath}
                          name={fullName}
                          isSuspended={isSuspended}
                        />
                        <div className="ut-person-text">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <strong title={fullName}>DS. {fullName}</strong>
                            {p.flagStatus === 'FLAGGED' && (
                              <span
                                className="status-pill warn"
                                style={{ fontSize: 10.5, padding: '1px 7px', lineHeight: 1.4 }}
                                title={`Đang gắn cờ cảnh báo (${p.upheldCount30d ?? 0} khiếu nại / 30 ngày)`}
                              >
                                Cần chú ý
                              </span>
                            )}
                          </div>
                          <span title={contact}>{contact}</span>
                        </div>
                      </div>
                    </td>

                    <td className="ut-cell-text" title={workplace}>
                      {workplace}
                    </td>

                    <td className="ut-role" title={specs.join(', ')}>
                      {specs.length > 0 ? specs.join(', ') : 'Dược lâm sàng'}
                    </td>

                    <td className="ut-cell-muted">
                      {formatDate(createdAt)}
                    </td>

                    <td>
                      <span className={`ut-state ${isSuspended ? 'danger' : 'ok'}`}>
                        {isSuspended ? 'Tạm ngưng' : (isOnDuty ? 'Đang trực' : 'Hoạt động')}
                      </span>
                    </td>

                    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isReviewer}
                        aria-label={`Quyền kiểm duyệt chuyên môn của DS. ${fullName}`}
                        disabled={reviewerToggleDisabled}
                        onClick={() => onToggleReviewer && onToggleReviewer(p)}
                        title={reviewerTooltip}
                        style={{
                          position: 'relative',
                          width: 38,
                          height: 22,
                          borderRadius: 9999,
                          border: 'none',
                          padding: 2,
                          background: isReviewer
                            ? isSuspended
                              ? '#d97706'
                              : 'var(--forest)'
                            : '#cbd5e1',
                          cursor: reviewerToggleDisabled ? 'not-allowed' : 'pointer',
                          opacity: isSuspended && !isReviewer ? 0.5 : 1,
                          transition: 'background 0.2s ease, opacity 0.2s ease',
                          display: 'inline-flex',
                          alignItems: 'center',
                          flexShrink: 0,
                          verticalAlign: 'middle',
                        }}
                      >
                        <span
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: '#ffffff',
                            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.2)',
                            transform: isReviewer ? 'translateX(16px)' : 'translateX(0)',
                            transition: 'transform 0.2s ease',
                            display: 'grid',
                            placeItems: 'center',
                          }}
                        >
                          {isTogglingReviewer && (
                            <Loader2
                              style={{
                                width: 11,
                                height: 11,
                                color: 'var(--forest)',
                                animation: 'spin 1s linear infinite',
                              }}
                            />
                          )}
                        </span>
                      </button>
                    </td>

                    <td style={{ textAlign: 'right' }}>
                      <div
                        className="ut-actions"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: 8,
                          width: '100%',
                        }}
                      >
                        {isSuspended ? (
                          <button
                            type="button"
                            className="ut-act"
                            style={{ minWidth: 96, justifyContent: 'center' }}
                            onClick={() => onAction && onAction(p, 'activate')}
                            title="Kích hoạt lại tài khoản"
                          >
                            <Unlock aria-hidden="true" /> Mở khóa
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={`ut-act ${hasExpiredNonCchn ? 'danger' : ''}`}
                            style={{ minWidth: 96, justifyContent: 'center' }}
                            onClick={() => onAction && onAction(p, 'suspend', hasExpiredNonCchn ? expiredReason : '')}
                            title={hasExpiredNonCchn ? 'Tạm ngưng do có chứng chỉ / CME quá hạn' : 'Tạm ngưng tài khoản'}
                          >
                            <Lock aria-hidden="true" /> {hasExpiredNonCchn ? 'Tạm ngưng (Quá hạn)' : 'Tạm ngưng'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="user-row-expand-btn"
                          style={{ marginLeft: 0, flexShrink: 0 }}
                          onClick={() => onDetail && onDetail(p)}
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết DS. ${fullName}`}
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
