// fix #3 — Ghi âm cuộc gọi tư vấn của phiên gắn với khiếu nại. BE trả URL ký sống 1 giờ; bản ghi lưu tối đa 30 ngày,
// hoặc tới khi khiếu nại đóng nếu lâu hơn. Chỉ Admin xem được (BE kiểm vai).
import { useEffect, useState } from 'react'
import { getAdminReportRecordings } from '../../services/api'
import { formatDateTime } from './ReportTable'

const STATUS_LABELS = {
  STARTING: 'Đang chuẩn bị ghi',
  RECORDING: 'Đang ghi / đang tải lên',
  READY: 'Sẵn sàng',
  FAILED: 'Không ghi được',
}

function formatDuration(seconds) {
  if (seconds == null) return ''
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatSize(bytes) {
  if (bytes == null) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default function CallRecordingsSection({ reportId, hasSession }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchItems = () =>
    getAdminReportRecordings(reportId)
      .then((res) => {
        const list = res?.items || res?.data?.items || []
        setItems(Array.isArray(list) ? list : [])
        setError(null)
      })
      .catch((err) => setError(err?.response?.data?.error || err?.message || 'Không tải được bản ghi âm.'))
      .finally(() => setLoading(false))

  const load = () => {
    if (!reportId || !hasSession) return
    setLoading(true)
    fetchItems()
  }

  useEffect(() => {
    if (reportId && hasSession) fetchItems()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId, hasSession])

  return (
    <section className="ud-section" style={{ marginTop: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 12px' }}>
        <h3 style={{ margin: 0 }}>Ghi âm cuộc gọi ({items.length})</h3>
        {hasSession && (
          <button type="button" className="btn btn-ghost" onClick={load} disabled={loading} style={{ fontSize: 12 }}>
            {loading ? 'Đang tải…' : 'Tải lại'}
          </button>
        )}
      </div>
      <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--muted)' }}>
        Chỉ âm thanh. Bản ghi lưu tối đa 30 ngày; phiên có khiếu nại đang mở được giữ tới khi khiếu nại đóng.
        Liên kết nghe hết hạn sau 1 giờ — bấm “Tải lại” để lấy liên kết mới.
      </p>
      {!hasSession ? (
        <div style={emptyStyle}>Khiếu nại này không gắn với phiên tư vấn nào.</div>
      ) : error ? (
        <div style={{ ...emptyStyle, color: 'var(--danger, #b42318)' }}>{error}</div>
      ) : !loading && items.length === 0 ? (
        <div style={emptyStyle}>Phiên này không có cuộc gọi nào được ghi âm.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((r) => (
            <div
              key={r.id}
              style={{ padding: '12px 15px', borderRadius: 6, border: '1px solid var(--line)', background: '#fff' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 8 }}>
                <strong style={{ color: 'var(--ink)' }}>
                  Cuộc gọi {r.callType === 'VIDEO' ? 'video' : 'thoại'} · {formatDateTime(r.connectedAt || r.startedAt)}
                </strong>
                <span style={{ color: 'var(--muted)' }}>
                  {[formatDuration(r.durationSeconds), formatSize(r.sizeBytes), STATUS_LABELS[r.status] || r.status]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
              {r.url ? (
                <audio controls preload="none" src={r.url} style={{ width: '100%' }}>
                  Trình duyệt không phát được âm thanh.
                </audio>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>Chưa có tệp để nghe.</div>
              )}
              {r.expiresAt && (
                <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 6 }}>
                  Tự xoá sau {formatDateTime(r.expiresAt)} (trừ khi khiếu nại còn mở)
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

const emptyStyle = {
  padding: '24px 16px',
  textAlign: 'center',
  color: 'var(--muted)',
  fontSize: 13,
  border: '1px dashed var(--line)',
  borderRadius: 6,
}
