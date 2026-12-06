import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { clearGuestSession, getGuestExpiresAt, getGuestToken, getJson, postJson, setGuestSession } from '../services/apiClient'

interface GuestAuthValue {
  isReady: boolean
  isAuthenticated: boolean
  expiresAt: string
  loginAsGuest: () => Promise<void>
  logout: () => Promise<void>
}

const GuestAuthContext = createContext<GuestAuthValue | null>(null)

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export function GuestAuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [expiresAt, setExpiresAt] = useState('')

  const clearLocal = useCallback(() => {
    clearGuestSession()
    setIsAuthenticated(false)
    setExpiresAt('')
  }, [])

  useEffect(() => {
    const token = getGuestToken()
    const exp = getGuestExpiresAt()
    if (!token) {
      setIsReady(true)
      return
    }
    setExpiresAt(exp)
    getJson<{ guestUserId: string; expiresAt: string }>('/api/v1/auth/session', baseUrl)
      .then((data) => {
        setIsAuthenticated(true)
        setExpiresAt(data.expiresAt || exp)
      })
      .catch(() => {
        clearLocal()
      })
      .finally(() => setIsReady(true))
  }, [clearLocal])

  useEffect(() => {
    const onExpired = () => clearLocal()
    window.addEventListener('cuslytics:guest-expired', onExpired)
    return () => window.removeEventListener('cuslytics:guest-expired', onExpired)
  }, [clearLocal])

  useEffect(() => {
    // Guest session token lives in localStorage for the device and expires server-side after 12 hours.
    // Explicit logout removes the guest account and its experiments.
  }, [])

  const loginAsGuest = useCallback(async () => {
    const data = await postJson<{ token: string; expiresAt: string }>('/api/v1/auth/guest', baseUrl, {})
    setGuestSession(data.token, data.expiresAt)
    setExpiresAt(data.expiresAt)
    setIsAuthenticated(true)
  }, [])

  const logout = useCallback(async () => {
    const token = getGuestToken()
    try {
      if (token) await postJson('/api/v1/auth/logout', baseUrl, {})
    } catch {
      // local session is still cleared
    } finally {
      clearLocal()
    }
  }, [clearLocal])

  const value = useMemo(() => ({ isReady, isAuthenticated, expiresAt, loginAsGuest, logout }), [isReady, isAuthenticated, expiresAt, loginAsGuest, logout])
  return <GuestAuthContext.Provider value={value}>{children}</GuestAuthContext.Provider>
}

export function useGuestAuth() {
  const ctx = useContext(GuestAuthContext)
  if (!ctx) throw new Error('useGuestAuth must be used inside GuestAuthProvider.')
  return ctx
}
