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

export const getDashboardSessions = (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  )
  return api.get('/admin/dashboard/sessions', { params: cleanParams })
}

export const getDashboardRevenue = (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  )
  return api.get('/admin/dashboard/revenue', { params: cleanParams })
}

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
const mapAppToPharmacist = (app, userMap = new Map()) => {
  const uid = app.user_id || app.users?.id || app.id
  const matchedUser = app.users || (uid ? userMap.get(String(uid)) : null) || {}
  const fullName =
    matchedUser.full_name ||
    app.full_name ||
    app.fullName ||
    app.name ||
    'Dược sĩ'
  const email = matchedUser.email || app.email || '—'
  const phone = matchedUser.phone || app.phone || ''
  const avatarUrl =
    matchedUser.avatar_url ||
    app.avatar_url ||
    app.portrait_url ||
    null

  return {
    id: uid,
    user_id: uid,
    suspended: Boolean(app.suspended),
    suspension_reason: app.suspension_reason || app.suspended_reason || null,
    on_duty: Boolean(app.on_duty),
    is_clinical_reviewer: Boolean(app.is_clinical_reviewer),
    licence_number: app.licence_number || app.certificateNumber || app.cchn || '—',
    licence_issuer: app.licence_issuer || null,
    licence_year: app.licence_year || null,
    licence_expires_on: app.licence_expires_on || app.expires_on || null,
    licence_expired: Boolean(app.licence_expired || app.is_licence_expired),
    workplace: app.workplace || app.university || 'Chưa cập nhật nơi công tác',
    years_experience: app.years_experience ?? 0,
    specialties: Array.isArray(app.specialties)
      ? app.specialties
      : app.specialty
      ? [app.specialty]
      : [],
    consultation_fee_vnd: app.consultation_fee_vnd ?? app.proposed_fee_vnd ?? null,
    portrait_path: app.portrait_path || null,
    certificate_path: app.certificate_path || null,
    id_document_paths: app.id_document_paths || [],
    extra_certificate_paths: app.extra_certificate_paths || [],
    payment_qr_path: app.payment_qr_path || null,
    bank_name: app.bank_name || null,
    account_number: app.account_number || null,
    account_holder_name: app.account_holder_name || null,
    created_at: app.reviewed_at || app.updated_at || app.created_at,
    updated_at: app.updated_at || app.created_at,
    users: {
      id: uid,
      full_name: fullName,
      email,
      phone,
      avatar_url: avatarUrl,
      created_at: matchedUser.created_at || app.created_at,
    },
    application: app,
  }
}

const fetchPharmacistsFallback = async () => {
  // 1. Lấy danh sách đơn đăng ký đã duyệt (APPROVED) & thông tin users để làm nguồn đối chiếu / dự phòng
  const [approvedAppsRes, sbUsersRes] = await Promise.all([
    api.get('/admin/pharmacist-applications', { params: { status: 'APPROVED' } }).catch(async () => {
      try {
        const { data } = await supabase
          .from('pharmacist_applications')
          .select('*, users(*)')
          .eq('status', 'APPROVED')
        return data || []
      } catch {
        return []
      }
    }),
    supabase
      .from('users')
      .select('id, full_name, email, phone, avatar_url, created_at, role')
      .then(({ data }) => data || [])
      .catch(() => []),
  ])

  const approvedApps = Array.isArray(approvedAppsRes)
    ? approvedAppsRes
    : approvedAppsRes?.content || approvedAppsRes?.data || []

  const userMap = new Map()
  if (Array.isArray(sbUsersRes)) {
    sbUsersRes.forEach((u) => {
      if (u?.id) userMap.set(String(u.id), u)
    })
  }
  approvedApps.forEach((a) => {
    const u = a?.users
    const uid = a?.user_id || u?.id
    if (uid && u) userMap.set(String(uid), { ...(userMap.get(String(uid)) || {}), ...u })
  })

  const appByUserId = new Map()
  approvedApps.forEach((a) => {
    const uid = a?.user_id || a?.users?.id || a?.id
    if (uid && !appByUserId.has(String(uid))) {
      appByUserId.set(String(uid), a)
    }
  })

  // 2. Thử truy vấn trực tiếp bảng pharmacists / pharmacist_profiles từ Supabase (.select('*') tránh lỗi thiếu cột)
  let sbPharmacists = []
  for (const table of ['pharmacists', 'pharmacist_profiles']) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*, users(*), pharmacist_credentials(*)')
      if (!error && Array.isArray(data) && data.length > 0) {
        sbPharmacists = data
        break
      }
      const { data: rawData, error: rawErr } = await supabase.from(table).select('*')
      if (!rawErr && Array.isArray(rawData) && rawData.length > 0) {
        sbPharmacists = rawData
        break
      }
    } catch {
      // thử bảng tiếp theo
    }
  }

  let list = []
  if (sbPharmacists.length > 0) {
    list = sbPharmacists.map((row) => {
      const uid = row.user_id || row.id || row.users?.id
      const app = (uid && appByUserId.get(String(uid))) || {}
      const u = row.users || (uid && userMap.get(String(uid))) || app.users || {}
      return {
        ...app,
        ...row,
        id: uid,
        user_id: uid,
        workplace: row.workplace || app.workplace || 'Chưa cập nhật nơi công tác',
        licence_number: row.licence_number || app.licence_number || '—',
        licence_expires_on: row.licence_expires_on ?? app.licence_expires_on ?? null,
        specialties:
          Array.isArray(row.specialties) && row.specialties.length > 0
            ? row.specialties
            : Array.isArray(app.specialties)
            ? app.specialties
            : [],
        years_experience: row.years_experience ?? app.years_experience ?? 0,
        consultation_fee_vnd: row.consultation_fee_vnd ?? app.consultation_fee_vnd ?? app.proposed_fee_vnd ?? null,
        is_clinical_reviewer: Boolean(row.is_clinical_reviewer),
        suspended: Boolean(row.suspended),
        on_duty: Boolean(row.on_duty),
        users: {
          id: uid,
          full_name: u.full_name || row.full_name || app.full_name || 'Dược sĩ',
          email: u.email || row.email || app.email || '—',
          phone: u.phone || row.phone || app.phone || '',
          avatar_url: u.avatar_url || row.avatar_url || app.avatar_url || null,
          created_at: u.created_at || row.created_at || app.created_at,
        },
        application: app,
      }
    })
  } else if (approvedApps.length > 0) {
    // Deduplicate theo user_id
    const seen = new Set()
    for (const app of approvedApps) {
      const uid = String(app.user_id || app.users?.id || app.id || '')
      if (!uid || seen.has(uid)) continue
      seen.add(uid)
      list.push(mapAppToPharmacist(app, userMap))
    }
  } else if (Array.isArray(sbUsersRes) && sbUsersRes.length > 0) {
    const pharmUsers = sbUsersRes.filter(
      (u) => String(u?.role || '').toUpperCase() === 'PHARMACIST'
    )
    list = pharmUsers.map((u) => ({
      id: u.id,
      user_id: u.id,
      suspended: false,
      on_duty: false,
      is_clinical_reviewer: false,
      workplace: 'Chưa cập nhật nơi công tác',
      specialties: [],
      years_experience: 0,
      created_at: u.created_at,
      users: u,
    }))
  }

  const onDuty = list.filter((p) => Boolean(p.on_duty) && !p.suspended).length
  const suspended = list.filter((p) => Boolean(p.suspended)).length
  const avgExp =
    list.length > 0
      ? list.reduce((sum, p) => sum + (Number(p.years_experience) || 0), 0) / list.length
      : 0.0

  return {
    data: list,
    stats: {
      total_verified: list.length,
      total_suspended: suspended,
      total_online: onDuty,
      online_percentage: list.length > 0 ? (onDuty / list.length) * 100 : 0.0,
      average_experience: avgExp,
    },
  }
}

export const getPharmacists = async () => {
  try {
    return await api.get('/admin/pharmacists')
  } catch (err) {
    console.warn('[API] GET /admin/pharmacists lỗi, chuyển sang cơ chế dự phòng:', err.message)
    try {
      const fallback = await fetchPharmacistsFallback()
      return {
        ...fallback,
        _isFallback: true,
        _fallbackError: err.message || 'Lỗi máy chủ khi gọi GET /admin/pharmacists',
      }
    } catch {
      throw err
    }
  }
}

export const getPharmacistDetail = async (id) => {
  try {
    return await api.get(`/admin/pharmacists/${id}`)
  } catch (err) {
    console.warn('[API] GET /admin/pharmacists/{id} lỗi, dùng dữ liệu dự phòng:', err.message)
    const fallback = await fetchPharmacistsFallback()
    const matched = fallback.data.find(
      (p) => String(p.user_id) === String(id) || String(p.id) === String(id)
    )
    if (matched) return { ...matched, _isFallback: true, _fallbackError: err.message }
    throw err
  }
}

export const activatePharmacist = (id) =>
  api.post(`/admin/pharmacists/${id}/activate`)

export const suspendPharmacist = (id, reason = '') =>
  api.post(`/admin/pharmacists/${id}/suspend`, {
    reason: reason || '',
    suspension_reason: reason || '',
  })

// Cấp / Thu hồi quyền Kiểm duyệt chuyên môn (UC-93)
export const setPharmacistClinicalReviewer = (userId, isClinicalReviewer) =>
  api.patch(`/admin/pharmacists/${userId}/reviewer`, {
    is_clinical_reviewer: Boolean(isClinicalReviewer),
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

export const approvePayout = (id) => api.post(`/admin/payouts/${id}/approve`)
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
