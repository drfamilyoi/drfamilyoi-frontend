export const demoAccounts = [
  { role: 'patient', label: 'Bệnh nhân', name: 'Nguyễn Thị Lan', email: 'lan@anduoc.vn', code: 'BN-1042', detail: 'Lịch thuốc và sức khỏe cá nhân' },
  { role: 'caregiver', label: 'Người nhà', name: 'Trần Minh Hoàng', email: 'hoang@anduoc.vn', code: 'CG-0388', detail: 'Theo dõi 2 thành viên gia đình' },
  { role: 'pharmacist', label: 'Dược sĩ', name: 'DS. Trần Minh', email: 'duocsi@anduoc.vn', code: 'DS-0284', detail: 'Nhận ca và quản lý thu nhập' },
  { role: 'admin', label: 'Admin', name: 'Administrator', email: 'admin@anduoc.vn', code: 'ADM-001', detail: 'Vận hành toàn bộ hệ thống' },
]

const ACCOUNT_STORAGE_KEY = 'anduoc-account'

export function authenticate(email, password) {
  if (password !== 'Demo@2026') return null
  return demoAccounts.find((account) => account.email.toLowerCase() === email.toLowerCase()) ?? null
}

export function getStoredAccount() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_STORAGE_KEY))
  } catch {
    return null
  }
}

export function storeAccount(account) {
  localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account))
}

export function clearStoredAccount() {
  localStorage.removeItem(ACCOUNT_STORAGE_KEY)
  sessionStorage.removeItem('anduoc-admin')
}

export function roleHome(role) {
  if (role === 'patient') return '/care/home'
  if (role === 'caregiver') return '/care/family'
  if (role === 'pharmacist') return '/pharmacist/dashboard'
  return '/dashboard'
}
