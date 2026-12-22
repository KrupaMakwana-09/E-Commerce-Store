import { createContext, useContext, useState, useEffect, useCallback } from 'react'

/**
 * AuthContext — Demo Local Storage Authentication
 * Preserves compatibility with legacy `currentUser` and `users` localStorage keys.
 * Ready to connect to `api.auth` (Express + JWT + MongoDB) when VITE_API_BASE_URL is set.
 */
const AuthContext = createContext(null)

const USERS_KEY = 'users'
const CURRENT_USER_KEY = 'currentUser'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CURRENT_USER_KEY)) || null
    } catch {
      return null
    }
  })

  const [registeredUsers, setRegisteredUsers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      if (user) localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
      else localStorage.removeItem(CURRENT_USER_KEY)
    } catch {
      // ignore quota errors
    }
  }, [user])

  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(registeredUsers))
    } catch {
      // ignore quota errors
    }
  }, [registeredUsers])

  const signup = useCallback(
    ({ fullName, email, phone, password }) => {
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
        password, // DEMO ONLY: real backend hashes with bcrypt in MongoDB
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
    ({ email, password }) => {
      const normalized = email.trim().toLowerCase()

      // Demo admin shortcut (clearly labeled on UI as Demo Mode)
      if (normalized === 'admin@selectdresses.com' && password === 'admin123') {
        const adminSession = {
          id: 'admin-demo',
          fullName: 'Atelier Admin',
          email: 'admin@selectdresses.com',
          phone: '+91 98000 00000',
          role: 'admin',
        }
        setUser(adminSession)
        return { ok: true, user: adminSession }
      }

      const found = registeredUsers.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      )
      if (!found) {
        return { ok: false, message: 'Invalid email or password. Try signing up or using the demo admin account.' }
      }
      const session = {
        id: found.id,
        fullName: found.fullName,
        email: found.email,
        phone: found.phone,
        role: found.role || 'user',
      }
      setUser(session)
      return { ok: true, user: session }
    },
    [registeredUsers]
  )

  const loginAsDemoAdmin = useCallback(() => {
    const adminSession = {
      id: 'admin-demo',
      fullName: 'Atelier Admin',
      email: 'admin@selectdresses.com',
      phone: '+91 98000 00000',
      role: 'admin',
    }
    setUser(adminSession)
    return adminSession
  }, [])

  const logout = useCallback(() => {
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        registeredUsers,
        signup,
        login,
        loginAsDemoAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
