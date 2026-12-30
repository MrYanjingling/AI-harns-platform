import { Eye, EyeOff, Globe, Loader2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { loginAdmin, type AdminUser } from '@/api/admin-api'
import { TechBackdrop } from '@/components/TechBackdrop'
import { errorMessage, toast } from '@/components/Toast'
import { useI18n } from '@/providers/I18nProvider'

const REMEMBERED_CREDENTIALS_KEY = 'harns-runtime-login-credentials'

function readRememberedCredentials(): { username: string; password: string } | null {
  try {
    const saved = window.localStorage.getItem(REMEMBERED_CREDENTIALS_KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as unknown
      if (parsed && typeof parsed === 'object') {
        const raw = parsed as { username?: unknown; password?: unknown }
        const username = typeof raw.username === 'string' ? raw.username : ''
        const password = typeof raw.password === 'string' ? raw.password : ''
        if (username || password) return { username, password }
      }
    }
  } catch {
    // ignore invalid saved payload
  }
  return null
}

function saveRememberedCredentials(username: string, password: string): void {
  try {
    const trimmed = username.trim()
    if (!trimmed && !password) return
    window.localStorage.setItem(
      REMEMBERED_CREDENTIALS_KEY,
      JSON.stringify({ username: trimmed, password }),
    )
  } catch {
    // ignore storage errors
  }
}

function clearRememberedCredentials(): void {
  try {
    window.localStorage.removeItem(REMEMBERED_CREDENTIALS_KEY)
  } catch {
    // ignore storage errors
  }
}

interface LoginErrors {
  username?: string
  password?: string
}

export function LoginPage({ onLoginSuccess }: { onLoginSuccess: (user: AdminUser) => void }) {
  const { t, locale, setLocale } = useI18n()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState<LoginErrors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const saved = readRememberedCredentials()
    if (saved) {
      setUsername(saved.username)
      setPassword(saved.password)
      setRemember(true)
    }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const nextErrors: LoginErrors = {}
    if (!username.trim()) nextErrors.username = t('login.usernameRequired')
    if (!password) nextErrors.password = t('login.passwordRequired')
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const res = await loginAdmin(username.trim(), password)
      if (remember) saveRememberedCredentials(username, password)
      else clearRememberedCredentials()
      toast.success(t('login.success'))
      onLoginSuccess(res.user)
    } catch (err) {
      toast.error(errorMessage(err, t('login.failed')))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="dark relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#030812] px-4 py-10 text-fg">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,0.28),transparent_42%),radial-gradient(circle_at_85%_80%,rgba(6,182,212,0.14),transparent_38%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(96,165,250,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(96,165,250,0.08)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
      <TechBackdrop alwaysVisible />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#030812] to-transparent" />

      <button
        type="button"
        onClick={() => setLocale(locale === 'zh-CN' ? 'en-US' : 'zh-CN')}
        title={t('layout.language')}
        aria-label={t('layout.language')}
        className="absolute top-4 right-4 z-20 inline-flex h-8 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 text-xs text-header-muted transition-colors hover:border-primary/40 hover:text-header-fg"
      >
        <Globe className="size-3.5" />
        <span>{locale === 'zh-CN' ? 'English' : '简体中文'}</span>
      </button>

      <div className="relative z-10 w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <h1 className="flex h-[30px] items-center justify-center text-[28px] leading-[1.2] font-semibold tracking-[0.02em] text-header-fg">
            {t('login.brand')}
          </h1>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#081120]/85 p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-7">
          <form className="space-y-4" onSubmit={(e) => void submit(e)} noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="runtime-login-username"
                className="block text-sm font-medium text-header-muted"
              >
                {t('login.username')}
              </label>
              <input
                id="runtime-login-username"
                value={username}
                autoComplete="username"
                autoFocus
                placeholder={t('login.usernamePlaceholder')}
                aria-invalid={Boolean(errors.username)}
                className="h-11 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-header-fg outline-none transition placeholder:text-header-muted/60 hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20"
                onChange={(event) => {
                  const next = event.target.value
                  setUsername(next)
                  if (remember) saveRememberedCredentials(next, password)
                  setErrors((current) => ({ ...current, username: undefined }))
                }}
              />
              {errors.username ? (
                <p className="text-[13px] text-danger">{errors.username}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="runtime-login-password"
                className="block text-sm font-medium text-header-muted"
              >
                {t('login.password')}
              </label>
              <div className="relative">
                <input
                  id="runtime-login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  autoComplete="current-password"
                  placeholder={t('login.passwordPlaceholder')}
                  aria-invalid={Boolean(errors.password)}
                  className="h-11 w-full rounded-lg border border-white/10 bg-white/[0.04] pr-11 pl-3 text-sm text-header-fg outline-none transition placeholder:text-header-muted/60 hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  onChange={(event) => {
                    const next = event.target.value
                    setPassword(next)
                    if (remember) saveRememberedCredentials(username, next)
                    setErrors((current) => ({ ...current, password: undefined }))
                  }}
                />
                <button
                  type="button"
                  aria-label={
                    showPassword ? t('login.hidePassword') : t('login.showPassword')
                  }
                  title={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded text-header-muted/40 transition-colors hover:bg-white/5 hover:text-header-muted/80"
                >
                  {showPassword ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </button>
              </div>
              {errors.password ? (
                <p className="text-[13px] text-danger">{errors.password}</p>
              ) : null}
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-2 text-[13.5px] text-header-muted">
              <input
                type="checkbox"
                checked={remember}
                className="size-4 rounded border-white/20 bg-white/5 accent-primary"
                onChange={(event) => {
                  const checked = event.target.checked
                  setRemember(checked)
                  if (checked) saveRememberedCredentials(username, password)
                  else clearRememberedCredentials()
                }}
              />
              {t('login.remember')}
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-fg transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
              {t('login.submit')}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-faint">{t('common.copyright')}</p>
      </div>
    </div>
  )
}
