import { useState } from 'react'
import { clearStoredAccount, getStoredAccount, storeAccount } from '../services/authService.js'

export function useAuthSession() {
  const [account, setAccount] = useState(getStoredAccount)

  const login = (nextAccount) => {
    storeAccount(nextAccount)
    setAccount(nextAccount)
  }

  const logout = () => {
    clearStoredAccount()
    setAccount(null)
  }

  return { account, login, logout }
}
