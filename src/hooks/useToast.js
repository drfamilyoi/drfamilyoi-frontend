import { createContext, useContext } from 'react'

export const ToastContext = createContext(null)

// Dùng trong mọi trang: const toast = useToast(); toast.success('...'), toast.error('...'), toast.info('...')
export function useToast() {
  const toast = useContext(ToastContext)
  if (!toast) throw new Error('useToast must be used inside <ToastProvider>')
  return toast
}
