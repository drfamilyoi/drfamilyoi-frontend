import React from 'react'
import * as Sentry from '@sentry/react'
import { AlertTriangle, RefreshCcw } from 'lucide-react'

/**
 * ErrorBoundary component
 * Bắt lỗi runtime của React để chống "trang trắng" (White Screen of Death)
 * và giữ lại thanh Sidebar, Topbar để người dùng vẫn thao tác được.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    Sentry.captureException(error, { contexts: { react: { componentStack: errorInfo?.componentStack } } })
    console.error('[ErrorBoundary caught exception]:', error, errorInfo)
    this.setState({ error, errorInfo })
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
    if (this.props.onReset) {
      this.props.onReset()
    } else {
      window.location.reload()
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            padding: 32,
            background: '#fff',
            borderRadius: 8,
            border: '1px solid #fecaca',
            margin: '20px 0',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
          }}
          role="alert"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#b91c1c', marginBottom: 12 }}>
            <AlertTriangle style={{ width: 24, height: 24 }} />
            <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
              Đã xảy ra lỗi khi hiển thị phân hệ này
            </h2>
          </div>

          <p style={{ fontSize: 13.5, color: 'var(--muted)', marginBottom: 16 }}>
            Hệ thống đã tự động bảo vệ giao diện khỏi sự cố trang trắng. Dưới đây là thông tin kỹ thuật:
          </p>

          <pre
            style={{
              padding: '12px 14px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 12,
              color: '#991b1b',
              fontSize: 12.5,
              overflowX: 'auto',
              fontFamily: 'inherit',
              margin: '0 0 16px',
            }}
          >
            {this.state.error?.toString()}
          </pre>

          <button
            type="button"
            className="btn primary"
            onClick={this.handleReset}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCcw className="icon-sm" /> Tải lại phân hệ
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
