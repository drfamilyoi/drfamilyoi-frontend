import { useCallback, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { ToastContext } from '../../hooks/useToast'

const ICONS = { success: CheckCircle2, error: AlertTriangle, info: Info }
// Lỗi ở lại lâu hơn để Admin kịp đọc lý do.
const DURATION = { success: 4000, info: 4000, error: 7000 }

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [toastTarget, setToastTarget] = useState(null)
  const nextId = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(
    (type, message) => {
      if (!message) return
      const id = ++nextId.current
      // Bỏ qua toast trùng đang hiện (StrictMode chạy effect tải dữ liệu hai lần ở dev).
      setToasts((list) =>
        list.some((t) => t.type === type && t.message === message)
          ? list
          : [...list.slice(-4), { id, type, message }]
      )
      window.setTimeout(() => dismiss(id), DURATION[type])
    },
    [dismiss]
  )

  const api = useMemo(
    () => ({
      success: (message) => show('success', message),
      error: (message) => show('error', message),
      info: (message) => show('info', message),
      mountTarget: (target) => {
        setToastTarget(target)
        return () => setToastTarget((current) => current === target ? null : current)
      },
    }),
    [show]
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div className="toast-stack" aria-live="polite">
          {toasts.map(({ id, type, message }) => {
            const Icon = ICONS[type]
            return (
              <div key={id} className={`app-toast ${type}`} role={type === 'error' ? 'alert' : 'status'}>
                <Icon aria-hidden="true" />
                <span>{message}</span>
                <button type="button" onClick={() => dismiss(id)} aria-label="Đóng thông báo">
                  <X aria-hidden="true" />
                </button>
              </div>
            )
          })}
        </div>,
        toastTarget || document.body
      )}
    </ToastContext.Provider>
  )
}
