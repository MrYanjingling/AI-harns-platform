import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  AUTH_EXPIRED_EVENT,
  clearAuthToken,
  getAuthToken,
  logoutBackend,
  setAuthToken,
  type AuthUser,
  type LoginResult,
} from '@/api/resource-api'

const USER_KEY = 'twin-studio:auth:user'

interface AuthContextValue {
  user: AuthUser | null
  signedIn: boolean
  signIn: (result: LoginResult) => void
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

function writeUser(user: AuthUser | null): void {
  try {
    if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user))
    else window.localStorage.removeItem(USER_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => getAuthToken())
  const [user, setUser] = useState<AuthUser | null>(() => readUser())

  useEffect(() => {
    const handleExpired = () => {
      clearAuthToken()
      writeUser(null)
      setToken('')
      setUser(null)
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired)
  }, [])

  const signIn = useCallback((result: LoginResult) => {
    setAuthToken(result.token)
    const nextUser = result.user ?? null
    writeUser(nextUser)
    setToken(result.token)
    setUser(nextUser)
  }, [])

  const signOut = useCallback(async () => {
    try {
      if (token) await logoutBackend()
    } catch {
      // 会话可能已过期，本地状态仍需清理
    } finally {
      clearAuthToken()
      writeUser(null)
      setToken('')
      setUser(null)
    }
  }, [token])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      signedIn: Boolean(token),
      signIn,
      signOut,
    }),
    [signIn, signOut, token, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return context
}
