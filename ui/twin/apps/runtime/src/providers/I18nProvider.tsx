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
  DEFAULT_LOCALE,
  LOCALES,
  RUNTIME_MESSAGES,
  type InterpolationVars,
  type Locale,
} from '@/i18n/messages'

export { LOCALES, type InterpolationVars, type Locale }

const LOCALE_KEY = 'harns-twin-runtime:locale'
const SHARED_LOCALE_KEY = 'harns-locale'

function isLocale(val: unknown): val is Locale {
  return val === 'zh-CN' || val === 'en-US'
}

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE
  try {
    const saved =
      window.localStorage.getItem(LOCALE_KEY) ?? window.localStorage.getItem(SHARED_LOCALE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    // ignore storage errors
  }
  return DEFAULT_LOCALE
}

let currentLocale: Locale = readStoredLocale()

export function getCurrentLocale(): Locale {
  return currentLocale
}

export function translateRuntime(
  key: string,
  vars?: InterpolationVars,
  locale: Locale = currentLocale,
): string {
  const dict = RUNTIME_MESSAGES[locale]
  const fallback = RUNTIME_MESSAGES[DEFAULT_LOCALE]
  const template = dict[key] ?? fallback[key] ?? key
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    vars[name] === undefined ? match : String(vars[name]),
  )
}

export function formatRuntimeDateTime(
  iso: string | null | undefined,
  locale: Locale = currentLocale,
  emptyFallback = '—',
): string {
  if (!iso) return emptyFallback
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return iso
  return dt.toLocaleString(locale, { hour12: false })
}

const UPTIME_PATTERN = /^(\d+)d(\d+)h(\d+)m(\d+)s$/

export function formatRuntimeUptime(
  value: string | undefined,
  locale: Locale = currentLocale,
): string {
  if (!value) return '—'
  const match = value.match(UPTIME_PATTERN)
  if (!match) return value
  const [, days, hours, minutes, seconds] = match
  if (locale === 'en-US') return `${days}d${hours}h${minutes}m${seconds}s`
  return `${days}天${hours}时${minutes}分${seconds}秒`
}

export type TranslateFn = (key: string, vars?: InterpolationVars) => string

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: TranslateFn
  locales: ReadonlyArray<{ value: Locale; label: string }>
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)

  useEffect(() => {
    currentLocale = locale
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
    try {
      window.localStorage.setItem(LOCALE_KEY, locale)
      window.localStorage.setItem(SHARED_LOCALE_KEY, locale)
    } catch {
      // ignore storage quota errors
    }
  }, [locale])

  const setLocale = useCallback((next: Locale) => setLocaleState(next), [])
  const t = useCallback<TranslateFn>(
    (key, vars) => translateRuntime(key, vars, locale),
    [locale],
  )

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, t, locales: LOCALES }),
    [locale, setLocale, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
