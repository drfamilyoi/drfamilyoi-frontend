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
// Dashboard & Pharmacist Applications
// ──────────────────────────────────────────
export const getDashboardStats = () => api.get('/admin/dashboard/stats')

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
    } catch (err) {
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
  } catch (err) {
    return await api.get('/admin/patients', { params })
  }
}

export const getPatientDetail = async (id) => {
  try {
    return await api.get(`/admin/users/${id}`)
  } catch (err) {
    return await api.get(`/admin/patients/${id}`)
  }
}

// UI mock/future endpoints for Lock and Ban
export const lockUser = async (id, reason = '') => {
  try {
    return await api.post(`/admin/users/${id}/lock`, { reason })
  } catch (err) {
    // Graceful fallback for UI preview
    return { success: true, message: 'Đã khóa tài khoản (chế độ mô phỏng)' }
  }
}

export const unlockUser = async (id) => {
  try {
    return await api.post(`/admin/users/${id}/unlock`)
  } catch (err) {
    return { success: true, message: 'Đã mở khóa tài khoản (chế độ mô phỏng)' }
  }
}

export const banUser = async (id, reason = '') => {
  try {
    return await api.post(`/admin/users/${id}/ban`, { reason })
  } catch (err) {
    return { success: true, message: 'Đã cấm tài khoản (chế độ mô phỏng)' }
  }
}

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

export default api

