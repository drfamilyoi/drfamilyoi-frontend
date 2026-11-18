import { useParams } from 'react-router-dom'

// DFOI-421: trang cho link mời gia đình khi máy chưa cài app (hoặc link mở trong trình duyệt).
// Không đọc dữ liệu gì: mã chỉ được kiểm ở app, lúc người dùng bấm "Tham gia".
const PACKAGE = 'com.drfamilyoi.drfamilyoi_mobile_pharmacist'
const APK_URL = import.meta.env.VITE_APK_URL

export default function InviteLanding() {
  const { token = '' } = useParams()
  const valid = /^DFOI-(?:[A-Z0-9]{6}|[A-Z0-9]{10}|[A-Z0-9]{32})$/i.test(token) // cùng độ dài mã với app
  const path = `/invite/${encodeURIComponent(token)}`
  // intent:// mở thẳng app trên Android kể cả khi App Links chưa xác minh; không có app thì về fallback.
  const fallback = encodeURIComponent(APK_URL || window.location.href)
  const openInApp = `intent://${window.location.host}${path}#Intent;scheme=https;package=${PACKAGE};S.browser_fallback_url=${fallback};end`

  return (
    <main style={{ maxWidth: 420, margin: '0 auto', padding: '48px 16px', fontFamily: 'system-ui, sans-serif', lineHeight: 1.5 }}>
      <img src="/logo.png" alt="DrFamilyOi" style={{ height: 56 }} />
      <h1 style={{ fontSize: 24, margin: '16px 0 8px' }}>Lời mời vào nhóm gia đình</h1>
      {valid ? (
        <>
          <p>Mở ứng dụng DrFamilyOi để xem lời mời và chọn tham gia.</p>
          <a href={openInApp} style={{ display: 'block', textAlign: 'center', padding: 14, borderRadius: 12, background: '#1f6f4a', color: '#fff', textDecoration: 'none', fontWeight: 600 }}>
            Mở trong ứng dụng
          </a>
          {APK_URL && (
            <a href={APK_URL} style={{ display: 'block', textAlign: 'center', padding: 14, marginTop: 12 }}>
              Chưa có ứng dụng? Tải DrFamilyOi
            </a>
          )}
          <p style={{ marginTop: 24, color: '#555' }}>
            Hoặc mở DrFamilyOi → Gia đình → "Tham gia bằng mã mời" và nhập mã: <strong>{token.toUpperCase()}</strong>
          </p>
        </>
      ) : (
        <p>Liên kết mời không hợp lệ. Hãy nhờ chủ nhóm gửi lại.</p>
      )}
    </main>
  )
}
