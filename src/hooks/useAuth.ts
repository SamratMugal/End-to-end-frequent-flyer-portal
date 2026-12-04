import { useState, useEffect, useCallback } from 'react'
import { apiRequest, clearStoredToken, getStoredToken, setStoredToken, ApiError } from '../api/client'
import type { StaffUser } from '../types'
import { trackTelemetry } from '../utils/telemetry'

interface LoginResponse {
  token: string
  staff: StaffUser
}

interface MeResponse {
  staff: StaffUser
}

export function useAuth(initialUser: StaffUser | null = null) {
  const [staffUser, setStaffUser] = useState<StaffUser | null>(initialUser)
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(() => {
    if (initialUser) return false
    return Boolean(getStoredToken())
  })
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    if (initialUser) return
    const token = getStoredToken()
    if (!token) return

    let cancelled = false
    apiRequest<MeResponse>('/api/auth/me')
      .then((res) => {
        if (!cancelled) {
          setStaffUser(res.staff)
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredToken()
          setStaffUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsAuthChecking(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [initialUser])

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null)
    try {
      const res = await apiRequest<LoginResponse>('/api/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email: email.trim(), password }),
      })
      setStoredToken(res.token)
      setStaffUser(res.staff)
      trackTelemetry('STAFF_LOGIN_SUCCESS', { role: res.staff.role, staffCode: res.staff.staffCode })
      return true
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to sign in. Please try again.'
      setAuthError(message)
      return false
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiRequest('/api/auth/logout', { method: 'POST' })
      }
    } catch {
      // Proceed with local sign-out regardless
    } finally {
      clearStoredToken()
      setStaffUser(null)
      setAuthError(null)
      trackTelemetry('STAFF_LOGOUT')
    }
  }, [])

  return {
    staffUser,
    isAuthenticated: Boolean(staffUser),
    isAuthChecking,
    authError,
    setAuthError,
    login,
    logout,
  }
}
