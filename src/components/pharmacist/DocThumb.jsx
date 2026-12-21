import { useEffect, useState } from 'react'
import { FileText, ImageOff, FileX } from 'lucide-react'
import { getDocumentSignedUrl } from './approvalUtils'

// DFOI-336: Admin thấy ngay tệp đã nộp, không phải mở từng tệp. Dùng key={path} để đổi tệp là dựng lại.
// Khung xem trước tỉ lệ 4:3; ảnh lỗi / thiếu tệp / PDF dùng placeholder trung tính.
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
      <div className="pa-thumb pa-thumb-empty">
        <FileX aria-hidden="true" />
        <span>Chưa có tệp</span>
      </div>
    )
  }
  if (/\.pdf$/i.test(path)) {
    return (
      <div className="pa-thumb pa-thumb-empty">
        <FileText aria-hidden="true" />
        <span>Tệp PDF</span>
      </div>
    )
  }
  if (state.failed) {
    return (
      <div className="pa-thumb pa-thumb-empty">
        <ImageOff aria-hidden="true" />
        <span>Không tải được ảnh</span>
      </div>
    )
  }
  return (
    <div className="pa-thumb">
      {state.url && (
        <img
          src={state.url}
          alt=""
          loading="lazy"
          onError={() => setState({ url: null, failed: true })}
        />
      )}
    </div>
  )
}
