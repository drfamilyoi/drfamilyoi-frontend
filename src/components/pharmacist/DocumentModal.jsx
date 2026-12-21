import { ExternalLink, FileCheck, FileText, RefreshCcw } from 'lucide-react'

export default function DocumentModal({ doc, loading, onClose }) {
  if (!doc) return null

  return (
    <div
      className="aio-modal-bg"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(10, 20, 12, 0.7)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 20,
      }}
    >
      <div
        className="panel"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 720,
          width: '100%',
          background: '#fff',
          borderRadius: 10,
          overflow: 'hidden',
          boxShadow: '0 24px 48px rgba(0,0,0,0.25)',
        }}
      >
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileCheck style={{ width: 18, height: 18, color: 'var(--forest)' }} />
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--forest)' }}>
              {doc.title}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 0,
              cursor: 'pointer',
              fontSize: 18,
              color: 'var(--muted)',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ padding: 20, textAlign: 'center' }}>
          {loading ? (
            <div
              style={{
                minHeight: 320,
                background: 'var(--paper)',
                borderRadius: 6,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                color: 'var(--forest)',
              }}
            >
              <RefreshCcw className="icon-sm" style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>Đang kết nối kho tài liệu bảo mật...</span>
            </div>
          ) : doc.url ? (
            <div
              style={{
                minHeight: 300,
                maxHeight: 520,
                background: '#161d16',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                border: '1px solid var(--line)',
                padding: 8,
              }}
            >
              <img
                src={doc.url}
                alt={doc.title}
                style={{ maxWidth: '100%', maxHeight: 500, objectFit: 'contain', borderRadius: 4 }}
              />
            </div>
          ) : (
            <div
              style={{
                minHeight: 240,
                background: 'var(--paper)',
                borderRadius: 6,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: 24,
                color: 'var(--muted)',
              }}
            >
              <FileText style={{ width: 44, height: 44, color: 'var(--forest)' }} />
              <strong style={{ color: 'var(--forest)' }}>{doc.title}</strong>
              <span style={{ fontSize: 12, maxWidth: 440, lineHeight: 1.5 }}>
                {doc.error || 'Không thể hiển thị ảnh trực tiếp từ kho lưu trữ.'}
              </span>
            </div>
          )}
        </div>

        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            {doc.url && (
              <a
                href={doc.url}
                target="_blank"
                rel="noreferrer"
                className="btn secondary"
                style={{
                  fontSize: 12,
                  padding: '5px 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ExternalLink style={{ width: 13, height: 13 }} /> Mở ảnh trong tab mới
              </a>
            )}
          </div>
          <button type="button" className="btn secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
