import { useMemo, useState, useEffect, useId } from 'react'
import { ExternalLink } from 'lucide-react'

/** Format họ tên đẹp mắt, tự động viết hoa nếu nhập chữ thường không dấu, fallback từ email */
function formatDisplayName(name, email = '') {
  const raw = String(name || '').trim()
  if (raw && raw !== 'null' && raw !== 'undefined') {
    // Nếu toàn chữ thường (ví dụ: "do van anh khoa"), tự động viết hoa chữ cái đầu mỗi từ
    if (raw === raw.toLowerCase() && /[a-zà-ỹ]/.test(raw)) {
      return raw.replace(/(^|\s)\S/g, (char) => char.toUpperCase())
    }
    return raw
  }
  // Fallback từ email nếu không có tên
  if (email && email.includes('@')) {
    const prefix = email.split('@')[0].replace(/[._-]/g, ' ')
    return prefix.replace(/(^|\s)\S/g, (char) => char.toUpperCase())
  }
  return 'Người dùng'
}

function getInitials(name = '') {
  if (!name || typeof name !== 'string') return 'ND'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function MiniAvatar({ src, name }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="fg-mini-avatar">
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

function truncate(text = '', max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** Chuyển mã quan hệ từ backend sang tiếng Việt. */
function relationLabel(relation = '') {
  const r = String(relation || '').toUpperCase().trim()
  if (/(^|_)(SPOUSE|WIFE|HUSBAND|VO|CHONG|VO_CHONG)($|_)/.test(r)) return 'Vợ / Chồng'
  if (/(^|_)(CHILD|SON|DAUGHTER|CON)($|_)/.test(r)) return 'Con'
  if (/(^|_)(PARENT|FATHER|MOTHER|BO|ME|BO_ME)($|_)/.test(r)) return 'Bố / Mẹ'
  if (/GRAND/.test(r)) return 'Ông / Bà'
  if (/SIBLING|BROTHER|SISTER|(^|_)(ANH|CHI|EM)($|_)/.test(r)) return 'Anh / Chị / Em'
  if (/CAREGIVER/.test(r)) return 'Người chăm sóc'
  if (/DEPENDENT|THAN_NHAN|FAMILY_MEMBER/.test(r)) return 'Người thân'
  if (/OTHER/.test(r)) return 'Khác'
  return relation ? String(relation) : 'Người thân'
}

/**
 * Chuẩn hoá dữ liệu quan hệ từ backend:
 * - family_members_cared_for[].patient: những người tài khoản này đang chăm sóc
 * - caregivers[].caregiver: những người đang chăm sóc tài khoản này
 */
function extractFamilyMembers(patient = {}) {
  const seen = new Set()
  const selfId = patient.id || patient.user_id || patient.patient_id
  const build = (item, person, direction) => {
    const id = person?.id || person?.user_id || person?.patient_id || item?.id || item?.user_id || item?.patient_id || item?.caregiver_id
    if (!id || id === selfId || seen.has(`${direction}:${id}`)) return null
    seen.add(`${direction}:${id}`)
    return {
      id,
      user_id: id,
      direction, // 'cares_for' | 'cared_by'
      full_name: person?.full_name || person?.name || item?.full_name || item?.name || 'Chưa đặt tên',
      avatar_url: person?.avatar_url || person?.avatar || person?.photo_url || item?.avatar_url || item?.avatar || '',
      email: person?.email || item?.email || '',
      phone: person?.phone || item?.phone || '',
      relationship: item.relationship || person?.relationship || '',
      can_edit: Boolean(item.can_edit ?? person?.can_edit),
      raw: person || item,
    }
  }

  const caresForList = Array.isArray(patient.family_members_cared_for)
    ? patient.family_members_cared_for
    : Array.isArray(patient.cares_for)
    ? patient.cares_for
    : Array.isArray(patient.caring_for)
    ? patient.caring_for
    : []

  const caredByList = Array.isArray(patient.caregivers)
    ? patient.caregivers
    : Array.isArray(patient.cared_by)
    ? patient.cared_by
    : []

  const caresFor = caresForList
    .map((i) => build(i, i.patient || i.user || i, 'cares_for'))
    .filter(Boolean)
  const caredBy = caredByList
    .map((i) => build(i, i.caregiver || i.user || i, 'cared_by'))
    .filter(Boolean)

  // Fallback nếu dữ liệu quan hệ được lưu trong mảng relationships chung (hoặc seed data)
  if (caresFor.length === 0 && caredBy.length === 0 && Array.isArray(patient.relationships)) {
    patient.relationships.forEach((rel) => {
      const r = String(rel.relationship || '').toUpperCase()
      const isCaregiver = /(BO_ME|PARENT|FATHER|MOTHER|CHU_HO|CAREGIVER)/.test(r) || rel.is_caregiver
      if (isCaregiver) {
        const item = build(rel, rel.caregiver || rel.user || rel, 'cared_by')
        if (item) caredBy.push(item)
      } else {
        const item = build(rel, rel.patient || rel.user || rel, 'cares_for')
        if (item) caresFor.push(item)
      }
    })
  }

  return { caresFor, caredBy }
}

// Hình học của sơ đồ (đơn vị viewBox)
const W = 720
const NODE_W = 194
const NODE_H = 60
const GAP = 18
const TOP = 40
const COL_LEFT = 16
const COL_RIGHT = W - NODE_W - 16
const CENTER_X = (W - NODE_W) / 2

function columnY(count, index, height) {
  const total = count * NODE_H + (count - 1) * GAP
  const start = (height - total) / 2
  return start + index * (NODE_H + GAP)
}

function Node({
  x,
  y,
  name,
  sub,
  avatarUrl,
  selected,
  hovered,
  primary,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) {
  const clipId = 'node-clip-' + useId().replace(/:/g, '')
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [avatarUrl])

  const fg = primary ? '#ffffff' : 'var(--ink)'
  const subFg = primary ? 'rgba(255,255,255,.82)' : 'var(--muted)'
  const hasAvatar = Boolean(avatarUrl) && !imgFailed

  return (
    <g
      className={`fg-node${primary ? ' primary' : ''}${selected ? ' selected' : ''}${hovered ? ' hovered' : ''}`}
      transform={`translate(${x} ${y})`}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      tabIndex={onClick ? 0 : -1}
      role={onClick ? 'button' : undefined}
      aria-label={`${name}, ${sub}`}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onClick()
        }
      }}
    >
      <rect
        className="fg-card"
        width={NODE_W}
        height={NODE_H}
        rx="8"
        fill={primary ? 'var(--forest)' : selected ? '#f7fbf8' : '#ffffff'}
        stroke={primary ? 'var(--forest)' : selected ? 'var(--forest)' : hovered ? '#7d9981' : '#d4ded6'}
        strokeWidth={selected ? 2 : 1}
      />

      {/* Dấu hiệu nhận biết trạng thái đang chọn (Selected indicator) */}
      {selected && !primary && (
        <circle cx={NODE_W - 13} cy={13} r="4" fill="var(--forest)" />
      )}

      {/* Avatar tròn với clipPath */}
      <circle cx="30" cy={NODE_H / 2} r="17" fill={primary ? 'rgba(255,255,255,.18)' : 'var(--pale)'} />
      {hasAvatar ? (
        <>
          <defs>
            <clipPath id={clipId}>
              <circle cx="30" cy={NODE_H / 2} r="17" />
            </clipPath>
          </defs>
          <image
            href={avatarUrl}
            x="13"
            y={NODE_H / 2 - 17}
            width="34"
            height="34"
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
            onError={() => setImgFailed(true)}
          />
        </>
      ) : (
        <text
          x="30"
          y={NODE_H / 2 + 4}
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="600"
          fill={primary ? '#fff' : 'var(--forest)'}
        >
          {getInitials(name)}
        </text>
      )}

      <text x="56" y="26" fontSize="13" fontWeight="600" fill={fg}>
        {truncate(name, 18)}
      </text>
      <text x="56" y="44" fontSize="11" fill={subFg}>
        {truncate(sub, 22)}
      </text>
    </g>
  )
}

/**
 * Sơ đồ quan hệ gia đình & chăm sóc:
 * [Người chăm sóc] ──▶ [Tài khoản đang xem] ──▶ [Người được chăm sóc]
 */
export default function FamilyGraph({ patient = {}, onSelectUser }) {
  const [selectedId, setSelectedId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)

  const { caresFor, caredBy } = useMemo(() => extractFamilyMembers(patient), [patient])

  const rows = Math.max(caresFor.length, caredBy.length, 1)
  const height = Math.max(220, TOP + rows * NODE_H + (rows - 1) * GAP + 32)
  const centerY = TOP + (height - TOP) / 2 - NODE_H / 2

  const rawName = patient.full_name || patient.name || ''
  const name = formatDisplayName(rawName, patient.email)
  const userAvatarUrl =
    patient.avatar_url ||
    patient.avatar ||
    patient.photo_url ||
    patient.picture ||
    patient.users?.avatar_url

  const all = [...caredBy, ...caresFor]

  // Đường nối với mũi tên chỉ hướng rõ ràng
  const renderEdge = (fromX, fromY, toX, toY, key, isActive) => {
    const mid = (fromX + toX) / 2
    return (
      <path
        key={key}
        d={`M ${fromX} ${fromY} C ${mid} ${fromY}, ${mid} ${toY}, ${toX} ${toY}`}
        fill="none"
        stroke={isActive ? 'var(--forest)' : '#b9c8bd'}
        strokeWidth={1.5}
        markerEnd={isActive ? 'url(#arrow-active)' : 'url(#arrow-default)'}
        style={{ transition: 'stroke 0.15s ease' }}
      />
    )
  }

  return (
    <div className="fg-wrap">
      {/* ── 1. KHUNG VẼ SƠ ĐỒ (SVG CANVAS) ── */}
      <div className="fg-canvas">
        <svg
          viewBox={`0 0 ${W} ${height}`}
          role="img"
          aria-label={`Sơ đồ quan hệ chăm sóc gia đình của ${name}`}
        >
          {/* Định nghĩa mũi tên chỉ hướng */}
          <defs>
            <marker
              id="arrow-default"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 7 4 L 0 6.5 z" fill="#9cb0a1" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 7 4 L 0 6.5 z" fill="var(--forest)" />
            </marker>
          </defs>

          {/* Tiêu đề 2 cột */}
          <text x={COL_LEFT} y="22" className="fg-col-title" fill="var(--forest)" fontWeight="600" fontSize="12">
            Người chăm sóc ({caredBy.length})
          </text>
          <text x={COL_RIGHT} y="22" className="fg-col-title" fill="var(--forest)" fontWeight="600" fontSize="12">
            Đang chăm sóc ({caresFor.length})
          </text>

          {/* Cột trái rỗng: Hiển thị placeholder nhẹ nhàng */}
          {caredBy.length === 0 && (
            <g transform={`translate(${COL_LEFT} ${centerY})`}>
              <rect
                width={NODE_W}
                height={NODE_H}
                rx="8"
                fill="#fafbfa"
                stroke="#cfdad1"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={NODE_W / 2}
                y={NODE_H / 2 - 2}
                textAnchor="middle"
                fontSize="12"
                fontWeight="500"
                fill="var(--muted)"
              >
                Chưa có người chăm sóc
              </text>
              <text
                x={NODE_W / 2}
                y={NODE_H / 2 + 13}
                textAnchor="middle"
                fontSize="10.5"
                fill="#88968a"
              >
                (Không có tài khoản quản lý hộ)
              </text>
            </g>
          )}

          {/* Cột phải rỗng: Hiển thị placeholder nhẹ nhàng */}
          {caresFor.length === 0 && (
            <g transform={`translate(${COL_RIGHT} ${centerY})`}>
              <rect
                width={NODE_W}
                height={NODE_H}
                rx="8"
                fill="#fafbfa"
                stroke="#cfdad1"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={NODE_W / 2}
                y={NODE_H / 2 - 2}
                textAnchor="middle"
                fontSize="12"
                fontWeight="500"
                fill="var(--muted)"
              >
                Chưa có người phụ thuộc
              </text>
              <text
                x={NODE_W / 2}
                y={NODE_H / 2 + 13}
                textAnchor="middle"
                fontSize="10.5"
                fill="#88968a"
              >
                (Chưa chăm sóc người thân nào)
              </text>
            </g>
          )}

          {/* Đường nối bên trái: Người chăm sóc ──▶ Tài khoản đang xem */}
          {caredBy.map((m, i) => {
            const key = `${m.direction}:${m.id}`
            const isActive = selectedId === key || hoveredId === key
            return renderEdge(
              COL_LEFT + NODE_W,
              TOP + columnY(caredBy.length, i, height - TOP) + NODE_H / 2,
              CENTER_X,
              centerY + NODE_H / 2,
              `edge-l-${m.id}`,
              isActive
            )
          })}

          {/* Đường nối bên phải: Tài khoản đang xem ──▶ Người được chăm sóc */}
          {caresFor.map((m, i) => {
            const key = `${m.direction}:${m.id}`
            const isActive = selectedId === key || hoveredId === key
            return renderEdge(
              CENTER_X + NODE_W,
              centerY + NODE_H / 2,
              COL_RIGHT,
              TOP + columnY(caresFor.length, i, height - TOP) + NODE_H / 2,
              `edge-r-${m.id}`,
              isActive
            )
          })}

          {/* Các Node bên trái (Người chăm sóc) */}
          {caredBy.map((m, i) => {
            const key = `${m.direction}:${m.id}`
            const formattedName = formatDisplayName(m.full_name, m.email)
            return (
              <Node
                key={`node-l-${m.id}`}
                x={COL_LEFT}
                y={TOP + columnY(caredBy.length, i, height - TOP)}
                name={formattedName}
                sub={`Chăm sóc tài khoản · ${relationLabel(m.relationship)}`}
                avatarUrl={m.avatar_url}
                selected={selectedId === key}
                hovered={hoveredId === key}
                onClick={() => setSelectedId((s) => (s === key ? null : key))}
                onMouseEnter={() => setHoveredId(key)}
                onMouseLeave={() => setHoveredId(null)}
              />
            )
          })}

          {/* Các Node bên phải (Được chăm sóc) */}
          {caresFor.map((m, i) => {
            const key = `${m.direction}:${m.id}`
            const formattedName = formatDisplayName(m.full_name, m.email)
            return (
              <Node
                key={`node-r-${m.id}`}
                x={COL_RIGHT}
                y={TOP + columnY(caresFor.length, i, height - TOP)}
                name={formattedName}
                sub={`Là ${relationLabel(m.relationship)} · Được chăm sóc`}
                avatarUrl={m.avatar_url}
                selected={selectedId === key}
                hovered={hoveredId === key}
                onClick={() => setSelectedId((s) => (s === key ? null : key))}
                onMouseEnter={() => setHoveredId(key)}
                onMouseLeave={() => setHoveredId(null)}
              />
            )
          })}

          {/* Node trung tâm: Tài khoản đang xem */}
          <Node
            x={CENTER_X}
            y={centerY}
            name={name}
            sub="Tài khoản đang xem"
            avatarUrl={userAvatarUrl}
            primary
          />
        </svg>

        {/* ── CHÚ GIẢI HƯỚNG MŨI TÊN (LEGEND) ── */}
        <div className="fg-legend">
          <div className="fg-legend-flow">
            <span className="fg-legend-node">Người chăm sóc</span>
            <span className="fg-legend-arrow">────────▶</span>
            <span className="fg-legend-node center">Tài khoản đang xem</span>
            <span className="fg-legend-arrow">────────▶</span>
            <span className="fg-legend-node">Người được chăm sóc</span>
          </div>
          <p className="fg-legend-hint">
            Mũi tên chỉ chiều chăm sóc và giám hộ hồ sơ y tế giữa các thành viên trong gia đình.
          </p>
        </div>
      </div>

      {/* ── 2. BẢNG DANH SÁCH THÀNH VIÊN ── */}
      <div className="fg-list-wrap">
        <h3 className="fg-list-title">Danh sách thành viên liên kết ({all.length})</h3>
        {all.length === 0 ? (
          <p className="fg-list-empty">Tài khoản này chưa có liên kết gia đình nào.</p>
        ) : (
          <table className="fg-list">
            <thead>
              <tr>
                <th style={{ width: '28%' }}>Thành viên</th>
                <th style={{ width: '18%' }}>Mối quan hệ</th>
                <th style={{ width: '22%' }}>Chiều chăm sóc</th>
                <th style={{ width: '22%' }}>Thông tin liên hệ</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {all.map((m) => {
                const key = `${m.direction}:${m.id}`
                const displayName = formatDisplayName(m.full_name, m.email)
                const isSelected = selectedId === key
                const isHovered = hoveredId === key
                return (
                  <tr
                    key={key}
                    className={isSelected ? 'active' : isHovered ? 'highlighted' : ''}
                    onClick={() => setSelectedId((s) => (s === key ? null : key))}
                    onMouseEnter={() => setHoveredId(key)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <td>
                      <div className="fg-member-cell">
                        <MiniAvatar src={m.avatar_url || m.avatar || m.photo_url} name={displayName} />
                        <span className="fg-member-name">{displayName}</span>
                      </div>
                    </td>
                    <td>
                      <strong className="fg-rel-tag">{relationLabel(m.relationship)}</strong>
                    </td>
                    <td>
                      {m.direction === 'cares_for' ? (
                        <span className="fg-direction-badge cares-for" title="Tài khoản đang xem phụ trách chăm sóc người này">
                          <span className="fg-dir-icon">→</span> Được chăm sóc
                        </span>
                      ) : (
                        <span className="fg-direction-badge cared-by" title="Người này phụ trách chăm sóc tài khoản đang xem">
                          <span className="fg-dir-icon">←</span> Người chăm sóc
                        </span>
                      )}
                    </td>
                    <td>{m.email || m.phone || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      {onSelectUser && (
                        <button
                          type="button"
                          className="fg-row-act"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectUser(m)
                          }}
                          title="Mở hồ sơ thành viên này"
                        >
                          <ExternalLink size={12} /> Hồ sơ
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
