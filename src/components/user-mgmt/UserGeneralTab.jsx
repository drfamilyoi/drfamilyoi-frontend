import { useState } from 'react'
import { Copy } from 'lucide-react'

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function HeroAvatar({ src, name }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="ud-hero-avatar">
      {src && !failed ? (
        <img src={src} alt="" onError={() => setFailed(true)} />
      ) : (
        getInitials(name)
      )}
    </span>
  )
}

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function Row({ label, children }) {
  return (
    <div className="ud-row">
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  )
}

/**
 * Tab "Thông tin chung" – chỉ hiển thị những trường mà API admin thực sự trả về
 * (id, họ tên, email, SĐT, địa chỉ, ngày tạo/cập nhật) cùng tóm tắt quan hệ chăm sóc.
 * Không có dữ liệu sức khoẻ.
 */
export default function UserGeneralTab({
  user,
  roleLabel,
  statusLabel,
  statusTone,
  caringCount,
  caredByCount,
  copied,
  onCopyId,
}) {
  return (
    <div className="ud-stack">
      <header className="ud-hero">
        <HeroAvatar src={user.avatar_url} name={user.full_name} />
        <div className="ud-hero-text">
          <h3>{user.full_name || 'Người dùng'}</h3>
          <p>{roleLabel}</p>
        </div>
        <button type="button" className="ud-hero-copy" onClick={onCopyId}>
          <Copy aria-hidden="true" />
          {copied ? 'Đã sao chép' : 'Sao chép ID'}
        </button>
      </header>
      <div className="ud-general">
        <section className="ud-section" aria-labelledby="ud-contact">
          <h3 id="ud-contact">Thông tin liên hệ</h3>
          <dl className="ud-list">
            <Row label="Họ và tên">{user.full_name}</Row>
            <Row label="Số điện thoại">{user.phone}</Row>
            <Row label="Email">{user.email}</Row>
            <Row label="Địa chỉ">{user.address}</Row>
          </dl>
        </section>

        <section className="ud-section" aria-labelledby="ud-account">
          <h3 id="ud-account">Tài khoản</h3>
          <dl className="ud-list">
            <Row label="Trạng thái">
              <span className={`ud-state ${statusTone}`}>{statusLabel}</span>
            </Row>
            <Row label="Vai trò trong gia đình">{roleLabel}</Row>
            <Row label="Đang chăm sóc">
              {caringCount > 0 ? `${caringCount} người` : 'Không có'}
            </Row>
            <Row label="Được chăm sóc bởi">
              {caredByCount > 0 ? `${caredByCount} người` : 'Không có'}
            </Row>
            <Row label="Ngày tham gia">{formatDateTime(user.created_at)}</Row>
            <Row label="Cập nhật lần cuối">{formatDateTime(user.updated_at)}</Row>
          </dl>
        </section>
      </div>
    </div>
  )
}
