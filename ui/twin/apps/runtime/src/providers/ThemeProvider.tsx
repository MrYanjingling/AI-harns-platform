import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ThemeMode = 'light' | 'dark'

interface ThemeContextValue {
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  toggle: () => void
}

const THEME_KEY = 'harns-twin-runtime:theme'
const SHARED_THEME_KEY = 'harns-theme'

const ThemeContext = createContext<ThemeContextValue | null>(null)

function isEmbeddedFrame(): boolean {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}

function getQueryTheme(): ThemeMode | null {
  try {
    const value = new URLSearchParams(window.location.search).get('theme')
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark'
  if (isEmbeddedFrame()) {
    return getQueryTheme() ?? 'dark'
  }
  try {
    const saved =
      window.localStorage.getItem(THEME_KEY) ?? window.localStorage.getItem(SHARED_THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  }
  return 'dark'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const embedded = isEmbeddedFrame()
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', theme === 'dark' ? '#070d18' : '#f3f5f8')
    if (embedded) return
    try {
      window.localStorage.setItem(THEME_KEY, theme)
      window.localStorage.setItem(SHARED_THEME_KEY, theme)
    } catch {
      // ignore storage quota errors
    }
  }, [embedded, theme])

  useEffect(() => {
    if (embedded) return
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_KEY && event.key !== SHARED_THEME_KEY) return
      if (event.newValue !== 'light' && event.newValue !== 'dark') return
      setThemeState((current) =>
        current === event.newValue ? current : (event.newValue as ThemeMode),
      )
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [embedded])

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), [])
  const toggle = useCallback(
    () => setThemeState((current) => (current === 'dark' ? 'light' : 'dark')),
    [],
  )

  const value = useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
