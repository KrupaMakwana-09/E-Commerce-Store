import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api, IS_DEMO_MODE, getAuthToken, setAuthToken } from '../services/api'

/**
 * AuthContext — JWT Backend + Demo Fallback Authentication
 * - When `VITE_API_BASE_URL` is configured, connects to Express + MongoDB + JWT APIs.
 * - Verifies stored JWT via `GET /api/auth/me` on mount and clears expired/revoked tokens.
 * - Falls back cleanly to local demo mode when `VITE_API_BASE_URL` is unset.
 */
const AuthContext = createContext(null)

const USERS_KEY = 'users'
const CURRENT_USER_KEY = 'currentUser'

function getInitialUser() {
  if (!IS_DEMO_MODE) return null
  try {
    const storedUser = JSON.parse(localStorage.getItem(CURRENT_USER_KEY))
    return storedUser ? { ...storedUser, role: 'user' } : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getInitialUser)

  const [registeredUsers, setRegisteredUsers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || []
    } catch {
      return []
    }
  })

  const [loading, setLoading] = useState(() => !IS_DEMO_MODE && Boolean(getAuthToken()))

  useEffect(() => {
    try {
      if (user) localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
      else localStorage.removeItem(CURRENT_USER_KEY)
    } catch {
      // ignore quota errors
    }
  }, [user])

  useEffect(() => {
    if (!IS_DEMO_MODE) return
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(registeredUsers))
    } catch {
      // ignore quota errors
    }
  }, [registeredUsers])

  // Verify persisted JWT on startup in API mode
  useEffect(() => {
    if (IS_DEMO_MODE) return
    const token = getAuthToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }

    let cancelled = false
    api.auth
      .me()
      .then((res) => {
        if (!cancelled) setUser(res.user)
      })
      .catch((err) => {
        if (cancelled) return
        if (err.status === 401 || err.status === 403) {
          setAuthToken('')
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const signup = useCallback(
    async ({ fullName, email, phone, password, confirmPassword }) => {
      if (!IS_DEMO_MODE) {
        try {
          const res = await api.auth.signup({
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            password,
            confirmPassword,
          })
          setAuthToken(res.token)
          setUser(res.user)
          return { ok: true, user: res.user, message: res.message }
        } catch (err) {
          return { ok: false, message: err.message || 'Could not create account.' }
        }
      }

      // Demo mode fallback
      const normalized = email.trim().toLowerCase()
      const exists = registeredUsers.some((u) => u.email.toLowerCase() === normalized)
      if (exists) {
        return { ok: false, message: 'An account with this email already exists.' }
      }
      const newUser = {
        id: `u-${Date.now()}`,
        fullName: fullName.trim(),
        email: normalized,
        phone: phone.trim(),
        password, // DEMO ONLY
        role: 'user',
        joinedAt: new Date().toISOString().split('T')[0],
      }
      setRegisteredUsers((prev) => [...prev, newUser])
      const session = {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        phone: newUser.phone,
        role: 'user',
      }
      setUser(session)
      return { ok: true, user: session }
    },
    [registeredUsers]
  )

  const login = useCallback(
    async ({ email, password }) => {
      if (!IS_DEMO_MODE) {
        try {
          const res = await api.auth.login({
            email: email.trim().toLowerCase(),
            password,
          })
          setAuthToken(res.token)
          setUser(res.user)
          return { ok: true, user: res.user, message: res.message }
        } catch (err) {
          return { ok: false, message: err.message || 'Invalid email or password.' }
        }
      }

      // Demo mode fallback
      const normalized = email.trim().toLowerCase()
      const found = registeredUsers.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      )
      if (!found) {
        return {
          ok: false,
          message: 'Invalid email or password.',
        }
      }
      const session = {
        id: found.id,
        fullName: found.fullName,
        email: found.email,
        phone: found.phone,
        role: 'user',
      }
      setUser(session)
      return { ok: true, user: session }
    },
    [registeredUsers]
  )

  const updateProfile = useCallback(
    async ({ fullName, phone }) => {
      if (!IS_DEMO_MODE) {
        try {
          const res = await api.auth.updateProfile({
            fullName: fullName.trim(),
            phone: phone.trim(),
          })
          setUser(res.user)
          return { ok: true, user: res.user, message: res.message }
        } catch (err) {
          if (err.status === 401) {
            setAuthToken('')
            setUser(null)
          }
          return { ok: false, message: err.message || 'Could not update profile.' }
        }
      }

      if (!user) return { ok: false, message: 'Not signed in.' }
      const updated = { ...user, fullName: fullName.trim(), phone: phone.trim() }
      setUser(updated)
      setRegisteredUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, fullName: updated.fullName, phone: updated.phone } : u))
      )
      return { ok: true, user: updated, message: 'Profile updated (Demo Mode).' }
    },
    [user]
  )

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      if (!IS_DEMO_MODE) {
        try {
          const res = await api.auth.changePassword({ currentPassword, newPassword })
          if (res.token) setAuthToken(res.token)
          if (res.user) setUser(res.user)
          return { ok: true, message: res.message }
        } catch (err) {
          if (err.status === 401 && err.code) {
            setAuthToken('')
            setUser(null)
          }
          return { ok: false, message: err.message || 'Could not update password.' }
        }
      }

      if (!user) return { ok: false, message: 'Not signed in.' }
      const target = registeredUsers.find((u) => u.id === user.id)
      if (!target || target.password !== currentPassword) {
        return { ok: false, message: 'Current password is incorrect.' }
      }
      setRegisteredUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, password: newPassword } : u))
      )
      return { ok: true, message: 'Password updated (Demo Mode).' }
    },
    [user, registeredUsers]
  )

  const forgotPassword = useCallback(async (email) => {
    if (!IS_DEMO_MODE) {
      try {
        const res = await api.auth.forgotPassword(email.trim().toLowerCase())
        return { ok: true, message: res.message }
      } catch (err) {
        return { ok: false, message: err.message || 'Could not request a password reset.' }
      }
    }
    return {
      ok: true,
      message: 'If an account exists for this email, password reset instructions have been sent.',
    }
  }, [])

  const resetPassword = useCallback(async ({ token, newPassword }) => {
    if (!IS_DEMO_MODE) {
      try {
        const res = await api.auth.resetPassword({ token, newPassword })
        setAuthToken('')
        setUser(null)
        return { ok: true, message: res.message }
      } catch (err) {
        return { ok: false, message: err.message || 'Could not reset password.' }
      }
    }
    return { ok: false, message: 'Connect the Express backend to reset a password.' }
  }, [])

  const logout = useCallback(async () => {
    if (!IS_DEMO_MODE && getAuthToken()) {
      try {
        await api.auth.logout()
      } catch {
        // Proceed with local cleanup even if token was already expired/revoked
      }
    }
    setAuthToken('')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode: IS_DEMO_MODE,
        isAuthenticated: !!user,
        isAdmin: !IS_DEMO_MODE && !loading && user?.role === 'admin',
        registeredUsers,
        signup,
        login,
        updateProfile,
        changePassword,
        forgotPassword,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
