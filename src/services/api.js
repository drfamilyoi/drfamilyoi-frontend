import axios from 'axios'
import { supabase } from './supabase'
import { validateOperationsPeriod } from '../components/dashboard/operationsPeriod'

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

/**
 * Chuyển đổi các thông báo lỗi kỹ thuật (Axios / HTTP status code) thành tiếng Việt thân thiện, dễ hiểu
 */
export function sanitizeApiErrorMessage(err) {
  const status = err?.response?.status || err?.status || err?.statusCode
  const rawMsg =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.response?.data?.detail ||
    err?.error_description ||
    err?.message ||
    ''

  const isHtml =
    typeof rawMsg === 'string' &&
    (rawMsg.trim().startsWith('<!DOCTYPE') || rawMsg.trim().startsWith('<html') || rawMsg.includes('502 Bad Gateway'))

  // Xử lý lỗi 502 Bad Gateway / Request failed with status code 502
  if (
    status === 502 ||
    (!isHtml && /502|Bad Gateway/i.test(rawMsg)) ||
    (typeof rawMsg === 'string' && rawMsg.includes('502'))
  ) {
    return 'Hệ thống máy chủ đang tạm thời gián đoạn hoặc bảo trì. Vui lòng thử lại sau ít phút.'
  }

  if (
    status === 503 ||
    (!isHtml && /503|Service Unavailable/i.test(rawMsg))
  ) {
    return 'Dịch vụ đang tạm thời bảo trì. Vui lòng thử lại sau ít phút.'
  }

  if (
    status === 504 ||
    (!isHtml && /504|Gateway Timeout/i.test(rawMsg))
  ) {
    return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại sau ít phút.'
  }

  if (
    status === 500 ||
    (!isHtml && /status code 500|Internal Server Error/i.test(rawMsg))
  ) {
    return 'Hệ thống máy chủ gặp sự cố nội bộ. Vui lòng thử lại sau.'
  }

  if (
    status === 403 ||
    (!isHtml && /status code 403|Forbidden/i.test(rawMsg))
  ) {
    return 'Bạn không có quyền thực hiện thao tác này.'
  }

  if (
    status === 401 ||
    (!isHtml && /status code 401|Unauthorized/i.test(rawMsg))
  ) {
    return 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.'
  }

  if (
    status === 404 ||
    (!isHtml && /status code 404|Not Found/i.test(rawMsg))
  ) {
    const trimmed = typeof rawMsg === 'string' ? rawMsg.trim() : ''
    const isGenericNotFound =
      !trimmed ||
      isHtml ||
      /^Not Found$/i.test(trimmed) ||
      /Request failed with status code 404/i.test(trimmed) ||
      /No static resource|No handler found/i.test(trimmed)
    if (!isGenericNotFound) {
      return trimmed
    }
    const method = String(err?.config?.method || '').toUpperCase()
    const url = String(err?.config?.url || '')
    if (
      method !== 'GET' ||
      url.includes('assign-reviewer') ||
      url.includes('reassign') ||
      url.includes('reclassify')
    ) {
      return 'Endpoint API chưa tồn tại hoặc chưa được cập nhật trên tiến trình backend đang chạy (404 Not Found). Vui lòng Khởi động lại (Restart / Rerun) tiến trình Spring Boot Backend.'
    }
    return 'Không tìm thấy dữ liệu yêu cầu.'
  }

  if (
    err?.code === 'ECONNABORTED' ||
    (!isHtml && typeof rawMsg === 'string' && /timeout/i.test(rawMsg))
  ) {
    return 'Kết nối mạng bị quá thời gian chờ. Vui lòng kiểm tra lại đường truyền mạng và thử lại.'
  }

  if (
    err?.message === 'Network Error' ||
    (!isHtml && typeof rawMsg === 'string' && /Network Error|ERR_CONNECTION_REFUSED|Failed to fetch/i.test(rawMsg)) ||
    (!err?.response && !err?.status && typeof rawMsg === 'string' && /fetch/i.test(rawMsg))
  ) {
    return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra đường truyền mạng.'
  }

  // Bắt trường hợp tổng quát của Axios: "Request failed with status code XXX"
  if (typeof rawMsg === 'string' && /Request failed with status code (\d+)/i.test(rawMsg)) {
    const code = rawMsg.match(/Request failed with status code (\d+)/i)?.[1]
    if (code === '502') {
      return 'Hệ thống máy chủ đang tạm thời gián đoạn hoặc bảo trì. Vui lòng thử lại sau ít phút.'
    }
    return `Yêu cầu không thành công (mã phản hồi: ${code}). Vui lòng thử lại sau.`
  }

  if (isHtml || !rawMsg) {
    return 'Lỗi kết nối máy chủ. Vui lòng thử lại sau.'
  }

  return rawMsg
}

// Response interceptor – unwrap data, handle errors with full response preservation
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status
    if (status === 401 || status === 403) {
      console.warn('[API] Auth error – session may have expired')
    }
    const friendlyMsg = sanitizeApiErrorMessage(err)
    const customErr = new Error(friendlyMsg)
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

export const getOperationsSnapshot = (_params, signal) =>
  api.get('/admin/dashboard/operations', { signal })
export const getOperationsSessions = (params, signal) =>
  api.get('/admin/dashboard/operations/sessions', { params, signal }).then((data) => validateOperationsPeriod(data, params))
export const getOperationsRevenue = (params, signal) =>
  api.get('/admin/dashboard/operations/revenue', { params, signal }).then((data) => validateOperationsPeriod(data, params))
export const getOperationsConsultationTypes = (params, signal) =>
  api.get('/admin/dashboard/operations/consultation-types', { params, signal })
export const getOperationsAttention = (params, signal) =>
  api.get('/admin/dashboard/operations/attention', { params, signal })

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

export const getPharmacistApplication = (id) => api.get(`/admin/pharmacist-applications/${id}`)

export const reviewPharmacistApplication = (id, { approve, notes, acknowledged }) =>
  api.post(`/admin/pharmacist-applications/${id}/review`, {
    approve: Boolean(approve),
    notes: notes || '',
    acknowledged: Boolean(acknowledged),
  })

// DFOI-336: chạy lại kiểm tra tự động ngay; trả { precheck_status, precheck_detail }.
export const recheckPharmacistApplication = (id) => api.post(`/admin/pharmacist-applications/${id}/precheck`, null, { timeout: 90000 })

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
export const getPharmacists = (params = {}) => {
  const query = { ...params }
  if (query.flagStatus === 'ALL' || !query.flagStatus) delete query.flagStatus
  return api.get('/admin/pharmacists', { params: clean(query) })
}

export const getPharmacistDetail = (id) => api.get(`/admin/pharmacists/${id}`)

export const getPharmacistFlag = (userId) => api.get(`/admin/pharmacists/${userId}/flag`)

export const dismissPharmacistFlag = (userId, reason) =>
  api.post(`/admin/pharmacists/${userId}/flag/dismiss`, { reason: String(reason || '').trim() })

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

export const getAdminPharmacies = (params = {}) => api.get('/admin/pharmacies', { params: clean(params) })

export const getAdminPharmacySummary = () => api.get('/admin/pharmacies/summary')

export const getAdminPharmacy = (id) => api.get(`/admin/pharmacies/${id}`)

export const updateAdminPharmacy = (id, form) =>
  api.put(`/admin/pharmacies/${id}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })

export const activateAdminPharmacy = (id) => api.patch(`/admin/pharmacies/${id}/activate`)
export const deactivateAdminPharmacy = (id) => api.patch(`/admin/pharmacies/${id}/deactivate`)

export const moveAdminPharmacist = (id, pharmacyId) => api.put(`/admin/pharmacists/${id}/pharmacy`, { pharmacyId })

export const getAdminPrescriptions = (params = {}) =>
  api.get('/admin/prescription-purchases', { params: clean(params) })

export const getAdminConsultations = (params = {}) =>
  api.get('/admin/consultations', { params: clean(params) })

export const getOrderCommission = () => api.get('/admin/order-commission')
export const updateOrderCommission = (body) => api.put('/admin/order-commission', body)
export const resolveOrderDelivery = (id, action, reason) =>
  api.post(`/admin/orders/${id}/delivery-resolution`, { action, reason })

export const retryOrderPayout = (id) => api.post(`/admin/orders/${id}/payout-retry`)

export const getOrderPayments = (params = {}) =>
  api.get('/admin/payments', { params: clean({ ...params, purpose: 'ORDER' }) })

export const getAdminOrders = (params = {}) => api.get('/admin/orders', { params: clean(params) })

export const getAdminOrderSummary = ({ pharmacyId, from, to }) =>
  api.get('/admin/orders/summary', { params: clean({ pharmacyId, from, to }) })

export const getAdminOrder = (id) => api.get(`/admin/orders/${id}`)

export const getPayments = (params = {}) => api.get('/admin/payments', { params: clean(params) })

export const getPayment = (id) => api.get(`/admin/payments/${id}`)

export const getPayouts = (params = {}) => api.get('/admin/payouts', { params: clean(params) })

export const getPayout = (id) => api.get(`/admin/payouts/${id}`)

export const approvePayout = (id) => api.post(`/admin/payouts/${id}/approve`)

export const retryPayout = (id) => api.post(`/admin/payouts/${id}/retry`)

// DFOI-328: tư vấn trả trước (082), hoá đơn, phí nền tảng, điều chỉnh thu nhập, tổng kết tháng.
export const getConsultationPayments = (params = {}) =>
  api.get('/admin/payments', { params: clean({ ...params, purpose: 'CONSULTATION' }) })

export const retryRefund = (id) => api.post(`/admin/payments/${id}/refund-retry`)

export const getInvoices = (params = {}) => api.get('/admin/invoices', { params: clean(params) })

export const getConsultationPricing = () => api.get('/admin/consultation-pricing')

export const updateConsultationPricing = (body) => api.put('/admin/consultation-pricing', body)

export const setPharmacistYearsExperience = (id, years) =>
  api.put(`/admin/pharmacists/${id}/years-experience`, { years })

export const addEarningAdjustment = (body) => api.post('/admin/earnings/adjustments', body)

/** `month` = YYYY-MM. */
export const getFinanceSummary = (month) => api.get('/admin/finance/summary', { params: { month } })

// ──────────────────────────────────────────
// Quản lý Khiếu nại & Hỗ trợ (Report Management / Tickets)
// ──────────────────────────────────────────
export const getAdminReports = (params = {}) => {
  const query = { ...params }
  if (query.status === 'ALL') delete query.status
  if (query.topic === 'ALL') delete query.topic
  if (query.queue === 'ALL') delete query.queue
  if (query.priority === 'ALL') delete query.priority
  if (query.category === 'ALL') delete query.category
  if (query.assignee === 'ALL') delete query.assignee
  return api.get('/admin/reports', { params: clean(query) })
}

export const getAdminReportDetail = (id) => api.get(`/admin/reports/${id}`)

export const updateAdminReport = (id, data = {}) => {
  const payload = {
    status: data.status,
    adminNotes: data.adminNotes ?? data.admin_notes ?? '',
    admin_notes: data.adminNotes ?? data.admin_notes ?? '',
    expectedUpdatedAt: data.expectedUpdatedAt,
  }
  // DFOI-308 AC7: giải quyết + hoàn tiền phiên trong một giao dịch (chỉ khi RESOLVED).
  if (data.refund) payload.refund = true
  return api.patch(`/admin/reports/${id}`, payload)
}

export const claimAdminReport = (id) => api.post(`/admin/reports/${id}/claim`)

export const unassignAdminReport = (id) => api.post(`/admin/reports/${id}/unassign`)

export const reassignAdminReport = (id, assigneeId) =>
  api.post(`/admin/reports/${id}/reassign`, { assigneeId })

export const assignReportReviewer = (id, reviewerId) =>
  api.post(`/admin/reports/${id}/assign-reviewer`, {
    reviewerId,
    reviewer_id: reviewerId,
  })

export const unassignReportReviewer = (id) =>
  api.post(`/admin/reports/${id}/unassign-reviewer`)

export const getClinicalReviewers = async () => {
  const res = await getPharmacists({
    is_clinical_reviewer: true,
    suspended: false,
    size: 100,
  })
  const raw = Array.isArray(res)
    ? res
    : res?.items || res?.content || res?.pharmacists || res?.data || []
  const list = Array.isArray(raw) ? raw : []
  return list
    .filter((p) => {
      const isReviewer = p?.is_clinical_reviewer ?? p?.isClinicalReviewer
      const isSuspended = Boolean(p?.suspended)
      return Boolean(isReviewer) && !isSuspended
    })
    .map((p) => {
      const userObj = p?.users || p?.user || {}
      const resolvedId = p?.user_id || p?.id || userObj?.id || p?._id || ''
      const resolvedName =
        userObj?.full_name ||
        userObj?.fullName ||
        p?.full_name ||
        p?.fullName ||
        p?.name ||
        ''
      const resolvedEmail = userObj?.email || p?.email || ''
      const resolvedPhone =
        userObj?.phone || userObj?.phone_number || p?.phone || p?.phone_number || ''
      return {
        ...p,
        id: resolvedId || p?.id,
        user_id: p?.user_id || userObj?.id || p?.id,
        full_name: resolvedName,
        email: resolvedEmail,
        phone: resolvedPhone,
        avatar_url: userObj?.avatar_url || p?.avatar_url || p?.avatar || p?.photo_url || '',
      }
    })
}

export const reclassifyAdminReport = (id, { category, reason }) =>
  api.post(`/admin/reports/${id}/reclassify`, {
    category,
    reason: String(reason || '').trim(),
  })

export const getReportRoutingRules = () => api.get('/admin/report-routing-rules')

export const updateReportRoutingRules = async (payload) => {
  try {
    return await api.put('/admin/report-routing-rules', payload)
  } catch (err) {
    const status = err?.response?.status || err?.status
    if (status === 405 || status === 404) {
      return await api.patch('/admin/report-routing-rules', payload)
    }
    throw err
  }
}

export const getAdminUsers = async () => {
  const results = []
  const seenIds = new Set()

  const addAdmin = (u) => {
    const id = u?.id || u?.user_id || u?._id
    if (!id || seenIds.has(String(id))) return
    seenIds.add(String(id))
    results.push(u)
  }

  // 1. Truy vấn trực tiếp bảng users của Supabase với role ADMIN
  try {
    const { data: sbUsers } = await supabase
      .from('users')
      .select('id, full_name, email, phone, role, avatar_url')
      .ilike('role', 'admin')
    if (Array.isArray(sbUsers)) {
      sbUsers.forEach(addAdmin)
    }
  } catch (e) {
    console.warn('[API] Supabase users query skipped:', e)
  }

  // 2. Bổ sung tài khoản Admin đang đăng nhập hiện tại từ Supabase Auth
  try {
    const { data: authData } = await supabase.auth.getUser()
    if (authData?.user) {
      const u = authData.user
      const emailPrefix = u.email ? u.email.split('@')[0] : 'admin'
      addAdmin({
        id: u.id,
        full_name: u.user_metadata?.full_name || u.user_metadata?.name || emailPrefix,
        username: u.user_metadata?.username || emailPrefix,
        email: u.email,
        role: 'ADMIN',
      })
    }
  } catch (e) {
    console.warn('[API] Supabase auth getUser skipped:', e)
  }

  // 3. Fallback qua endpoint /admin/users (lọc nghiêm ngặt role === 'admin')
  if (results.length === 0) {
    try {
      const res = await api.get('/admin/users', { params: { role: 'ADMIN' } })
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.users)
        ? res.users
        : Array.isArray(res)
        ? res
        : []
      list.forEach((u) => {
        const r = String(u.role || u.user_role || u.system_role || u.users?.role || '').toLowerCase().trim()
        if (r === 'admin' || r === 'super_admin' || u.is_admin === true || u.isAdmin === true) {
          addAdmin(u)
        }
      })
    } catch (err) {
      console.warn('[API] Could not fetch admin users:', err)
    }
  }

  return results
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
export const vndText = (n) => (n == null ? '—' : `${Number(n).toLocaleString('vi-VN')} ₫`)



// ──────────────────────────────────────────
// Broadcast Push Notifications (Admin)
// ──────────────────────────────────────────
export const getBroadcastPreview = (audience = 'ALL', options = {}) =>
  api.get('/admin/broadcasts/preview', {
    params: { audience },
    signal: options.signal,
  })

export const createBroadcast = (payload = {}, options = {}) => {
  const body = {
    title: String(payload.title || '').trim(),
    body: String(payload.body || '').trim(),
    audience: payload.audience,
  }
  if (payload.scheduled_at) {
    body.scheduled_at = payload.scheduled_at
  }
  return api.post('/admin/broadcasts', body, {
    timeout: 90000, // Gửi đồng bộ FCM tới nhiều thiết bị có thể mất tới 90s
    signal: options.signal,
  })
}

export const updateBroadcast = (id, payload = {}, options = {}) =>
  api.put(
    `/admin/broadcasts/${id}`,
    {
      title: String(payload.title || '').trim(),
      body: String(payload.body || '').trim(),
      audience: payload.audience,
      scheduled_at: payload.scheduled_at,
    },
    {
      signal: options.signal,
    }
  )

export const cancelBroadcast = (id, options = {}) =>
  api.post(`/admin/broadcasts/${id}/cancel`, {}, { signal: options.signal })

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
