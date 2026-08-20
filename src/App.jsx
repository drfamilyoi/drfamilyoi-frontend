import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuthSession } from './hooks/useAuthSession.js'
import AdminPortal from './pages/admin/AdminPortal.jsx'
import { AuthPage, ForgotPage, RegisterPage } from './pages/auth/index.js'
import { RolePortal } from './pages/portal/RolePortal.jsx'
import { roleHome } from './services/authService.js'

export default function App() {
  const { account, login, logout } = useAuthSession()
  const redirect = account ? roleHome(account.role) : '/login'

  return <BrowserRouter><Routes>
    <Route path="/login" element={account ? <Navigate to={redirect} /> : <AuthPage onLogin={login} />} />
    <Route path="/register" element={<RegisterPage onRegister={login} />} />
    <Route path="/forgot" element={<ForgotPage />} />
    <Route path="/care/*" element={account && ['patient', 'caregiver'].includes(account.role) ? <RolePortal account={account} onLogout={logout} /> : <Navigate to={redirect} />} />
    <Route path="/pharmacist/*" element={account?.role === 'pharmacist' ? <RolePortal account={account} onLogout={logout} /> : <Navigate to={redirect} />} />
    <Route path="/*" element={account?.role === 'admin' ? <AdminPortal onLogout={logout} /> : <Navigate to={redirect} />} />
  </Routes></BrowserRouter>
}
