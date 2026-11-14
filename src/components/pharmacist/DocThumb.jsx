import { useEffect, useState } from 'react'
import { FileText, ImageOff } from 'lucide-react'
import { getDocumentSignedUrl } from './approvalUtils'

const BOX = {
  width: 72,
  height: 72,
  borderRadius: 6,
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
  overflow: 'hidden',
  background: 'var(--paper)',
  border: '1px solid var(--line)',
}

// DFOI-336: Admin thấy ngay tệp đã nộp, không phải mở từng tệp. Dùng key={path} để đổi tệp là dựng lại.
export default function DocThumb({ path }) {
  const [state, setState] = useState({ url: null, failed: false })

  useEffect(() => {
    let alive = true
    if (path && !/\.pdf$/i.test(path)) {
      getDocumentSignedUrl(path).then((url) => {
        if (alive) setState(url ? { url, failed: false } : { url: null, failed: true })
      })
    }
    return () => {
      alive = false
    }
  }, [path])

  if (!path) {
    return (
      <div style={{ ...BOX, borderColor: '#e3c5c3', color: 'var(--red)', fontSize: 11, fontWeight: 600 }}>Thiếu</div>
    )
  }
  if (/\.pdf$/i.test(path)) {
    return (
      <div style={BOX} title="PDF">
        <FileText style={{ width: 24, height: 24, color: 'var(--muted)' }} />
      </div>
    )
  }
  if (state.failed) {
    return (
      <div style={BOX} title="Không tải được ảnh">
        <ImageOff style={{ width: 20, height: 20, color: 'var(--muted)' }} />
      </div>
    )
  }
  return (
    <div style={BOX}>
      {state.url && (
        <img
          src={state.url}
          alt=""
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={() => setState({ url: null, failed: true })}
        />
      )}
    </div>
  )
}
