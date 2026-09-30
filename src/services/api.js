import axios from 'axios'

/**
 * Axios base instance
 *
 * Backend: localhost:8080
 * Auth scheme: Supabase JWT (Bearer token)
 * Vite proxy: /api → http://localhost:8080
 */
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor – attach Supabase Bearer token if present
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('drfamilyoi-token') || localStorage.getItem('drfamilyoi-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor – unwrap data, handle errors
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status
    const msg = err.response?.data?.error || err.message
    if (status === 401 || status === 403) {
      console.warn('[API] Auth error – session may have expired')
    }
    return Promise.reject(new Error(msg || 'Lỗi kết nối'))
  }
)

// ──────────────────────────────────────────
// Dashboard
// ──────────────────────────────────────────
export const getDashboardStats = () => api.get('/admin/dashboard/stats')

export default api
