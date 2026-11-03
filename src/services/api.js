import axios from 'axios'
import { supabase } from './supabase'

/**
 * Axios base instance
 *
 * Local development falls back to Vite's /api proxy.
 * Hosted builds use VITE_API_BASE_URL (the public Spring Boot service).
 * Auth scheme: Supabase JWT (Bearer token)
 */
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || '/api'

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor – attach Supabase Bearer token if present, fallback to Supabase session
api.interceptors.request.use(async (config) => {
  let token = sessionStorage.getItem('drfamilyoi-token') || localStorage.getItem('drfamilyoi-token')
  if (!token) {
    try {
      const { data } = await supabase.auth.getSession()
      token = data?.session?.access_token
      if (token) {
        sessionStorage.setItem('drfamilyoi-token', token)
      }
    } catch (e) {
      console.warn('[API] Could not fetch token from Supabase session:', e)
    }
  }
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor – unwrap data, handle errors with full response preservation
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status
    const msg =
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.response?.data?.detail ||
      err.message
    if (status === 401 || status === 403) {
      console.warn('[API] Auth error – session may have expired')
    }
    const customErr = new Error(msg || 'Lỗi kết nối')
    customErr.status = status
    customErr.response = err.response
    customErr.code = err.code
    return Promise.reject(customErr)
  }
)

// ──────────────────────────────────────────
// Dashboard & Pharmacist Applications
// ──────────────────────────────────────────
export const getDashboard = () => api.get('/admin/dashboard')
export const getDashboardStats = getDashboard

export const getPharmacistApplications = async (params = {}) => {
  // If status is ALL or empty, backend defaultValue is PENDING, so we fetch all statuses in parallel
  if (!params.status || params.status === 'ALL') {
    try {
      const [pending, changesRequested, approved, rejected] = await Promise.all([
        api.get('/admin/pharmacist-applications', { params: { status: 'PENDING' } }).catch(() => []),
        api.get('/admin/pharmacist-applications', { params: { status: 'CHANGES_REQUESTED' } }).catch(() => []),
        api.get('/admin/pharmacist-applications', { params: { status: 'APPROVED' } }).catch(() => []),
        api.get('/admin/pharmacist-applications', { params: { status: 'REJECTED' } }).catch(() => []),
      ])
      const combined = [
        ...(Array.isArray(pending) ? pending : pending?.content || []),
        ...(Array.isArray(changesRequested) ? changesRequested : changesRequested?.content || []),
        ...(Array.isArray(approved) ? approved : approved?.content || []),
        ...(Array.isArray(rejected) ? rejected : rejected?.content || []),
      ]
      // Sort by created_at desc
      return combined.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    } catch {
      return api.get('/admin/pharmacist-applications', { params })
    }
  }

  return api.get('/admin/pharmacist-applications', { params })
}

export const reviewPharmacistApplication = (id, { approve, notes }) =>
  api.post(`/admin/pharmacist-applications/${id}/review`, { approve: Boolean(approve), notes: notes || '' })

export const requestChangesPharmacistApplication = async (id, { notes }) => {
  try {
    return await api.post(`/admin/pharmacist-applications/${id}/request-changes`, { notes: notes || '' })
  } catch (err) {
    if (err.message?.includes('404') || err.response?.status === 404) {
      return await api.post(`/admin/pharmacist-application/${id}/request-changes`, { notes: notes || '' })
    }
    throw err
  }
}

// ──────────────────────────────────────────
// Pharmacist Management (Quản lý dược sĩ)
// ──────────────────────────────────────────
export const getPharmacists = () => api.get('/admin/pharmacists')

export const getPharmacistDetail = (id) => api.get(`/admin/pharmacists/${id}`)

export const activatePharmacist = (id) =>
  api.post(`/admin/pharmacists/${id}/activate`)

export const suspendPharmacist = (id, reason = '') =>
  api.post(`/admin/pharmacists/${id}/suspend`, {
    reason: reason || '',
    suspension_reason: reason || '',
  })

// ──────────────────────────────────────────
// User Management (Quản lý người dùng & Gia đình)
// ──────────────────────────────────────────
export const getPatients = async (params = {}) => {
  try {
    return await api.get('/admin/users', { params })
  } catch {
    return await api.get('/admin/patients', { params })
  }
}

export const getPatientDetail = async (id) => {
  try {
    return await api.get(`/admin/users/${id}`)
  } catch {
    return await api.get(`/admin/patients/${id}`)
  }
}

// Endpoints quản lý Cấm (Ban) và Gỡ cấm (Unban) người dùng (UC-81)
export const banUser = (id, reason = '') =>
  api.post(`/admin/users/${id}/ban`, { reason: reason || '' })

export const unbanUser = (id) =>
  api.post(`/admin/users/${id}/unban`)

// Tương thích ngược nếu còn tham chiếu cũ
export const lockUser = banUser
export const unlockUser = unbanUser

// ──────────────────────────────────────────
// Tài chính (DFOI-16 thanh toán gói, DFOI-17 chi trả dược sĩ)
// Không có dữ liệu mô phỏng: lỗi là lỗi, không bao giờ giả "thành công" với tiền.
// ──────────────────────────────────────────
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))

export const getPayments = (params = {}) => api.get('/admin/payments', { params: clean(params) })

export const getPayment = (id) => api.get(`/admin/payments/${id}`)

export const getPayouts = (params = {}) => api.get('/admin/payouts', { params: clean(params) })

export const getPayout = (id) => api.get(`/admin/payouts/${id}`)

export const recordPayoutPaid = (id) => api.post(`/admin/payouts/${id}/paid`)

// ──────────────────────────────────────────
// Quản lý Khiếu nại & Hỗ trợ (Report Management / Tickets)
// ──────────────────────────────────────────
export const getAdminReports = (params = {}) => {
  const query = { ...params }
  if (query.status === 'ALL') delete query.status
  if (query.topic === 'ALL') delete query.topic
  return api.get('/admin/reports', { params: clean(query) })
}

export const getAdminReportDetail = (id) => api.get(`/admin/reports/${id}`)

export const updateAdminReport = (id, data = {}) => {
  const payload = {
    status: data.status,
    adminNotes: data.adminNotes ?? data.admin_notes ?? '',
    admin_notes: data.adminNotes ?? data.admin_notes ?? '',
  }
  return api.patch(`/admin/reports/${id}`, payload)
}

// ──────────────────────────────────────────
export const getAdminDrugs = (params = {}) => {
  const query = { ...params }
  if (query.isActive === 'ALL' || query.isActive === '') delete query.isActive
  if (query.status === 'ALL' || query.status === '') delete query.status
  if (query.type === 'ALL' || query.type === '') delete query.type
  if (query.phanLoaiThuoc === 'ALL' || query.phanLoaiThuoc === '') delete query.phanLoaiThuoc
  return api.get('/admin/drugs', { params: clean(query) })
}

export const getAdminDrugStats = () => api.get('/admin/drugs/stats')

export const getAdminDrugDetail = (id) => api.get(`/admin/drugs/${id}`)

export const updateAdminDrug = (id, data = {}) => api.put(`/admin/drugs/${id}`, data)

export const setAdminDrugActive = (id, isActive) =>
  api.patch(`/admin/drugs/${id}/active`, { isActive: Boolean(isActive) })

export const downloadDrugImportTemplate = async () => {
  const blob = await api.get('/admin/drugs/import/template', {
    responseType: 'blob',
  })
  const url = window.URL.createObjectURL(
    new Blob([blob], { type: 'text/csv;charset=utf-8;' })
  )
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', 'drug_import_template.csv')
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export const importDrugCsv = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post('/admin/drugs/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000, // Nhập CSV lượng lớn có thể mất tới 3 phút
  })
}

// ──────────────────────────────────────────
// DFOI-341 · Đề nghị đổi giá tư vấn (Pharmacist Fee Change)
// ──────────────────────────────────────────
export const getFeeChangeRequests = (params = {}) =>
  api.get('/admin/fee-change-requests', { params: clean(params) })

export const approveFeeChange = (id) =>
  api.post(`/admin/fee-change-requests/${id}/approve`)

export const rejectFeeChange = (id, reason) =>
  api.post(`/admin/fee-change-requests/${id}/reject`, { reason })

export const vndText = (n) => (n == null ? '—' : `${Number(n).toLocaleString('vi-VN')} ₫`)



// ──────────────────────────────────────────
// Broadcast Push Notifications (Admin)
// ──────────────────────────────────────────
export const getBroadcastPreview = (audience = 'ALL', options = {}) =>
  api.get('/admin/broadcasts/preview', {
    params: { audience },
    signal: options.signal,
  })

export const createBroadcast = (payload = {}, options = {}) =>
  api.post(
    '/admin/broadcasts',
    {
      title: String(payload.title || '').trim(),
      body: String(payload.body || '').trim(),
      audience: payload.audience,
    },
    {
      timeout: 90000, // Gửi đồng bộ FCM tới nhiều thiết bị có thể mất tới 90s
      signal: options.signal,
    }
  )

export const getBroadcasts = (params = {}) =>
  api.get('/admin/broadcasts', {
    params: {
      page: params.page || 1,
      size: params.size || 10,
    },
  })

export const getBroadcastDetail = (id, params = {}) =>
  api.get(`/admin/broadcasts/${id}`, {
    params: {
      status: params.status || undefined,
      page: params.page || 1,
      size: params.size || 20,
    },
  })

export default api
