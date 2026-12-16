import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { ApiError, loginBackend, type LoginResult } from '@/api/resource-api'
import { showErrorToast, toast } from '@/components/ToastHost'

const REMEMBERED_CREDENTIALS_KEY = 'harns-twin-login-credentials'
const LEGACY_REMEMBERED_USERNAME_KEY = 'harns-twin-login-username'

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
    window.localStorage.removeItem(LEGACY_REMEMBERED_USERNAME_KEY)
  } catch {
    // ignore storage errors
  }
}

function clearRememberedCredentials(): void {
  try {
    window.localStorage.removeItem(REMEMBERED_CREDENTIALS_KEY)
    window.localStorage.removeItem(LEGACY_REMEMBERED_USERNAME_KEY)
  } catch {
    // ignore storage errors
  }
}

const TRACES = [
  'M -40 168 H 236 L 292 112 H 486 L 534 160 H 742',
  'M 1480 372 H 1236 L 1180 316 H 1018 L 966 368 H 838',
  'M 96 940 V 792 L 152 736 H 402 L 448 782 H 634',
  'M 1480 112 H 1272 L 1216 172 H 1092',
  'M 1480 712 H 1310 L 1254 768 H 1096',
] as const

const NODES = [
  { x: 742, y: 160, r: 2.4 },
  { x: 534, y: 160, r: 1.8 },
  { x: 838, y: 368, r: 2.4 },
  { x: 1018, y: 316, r: 1.8 },
  { x: 634, y: 782, r: 2.4 },
  { x: 152, y: 736, r: 1.8 },
  { x: 1092, y: 172, r: 2.2 },
  { x: 1096, y: 768, r: 2.2 },
] as const

function TechBackdrop() {
  return (
    <div className="tech-backdrop" aria-hidden="true">
      <div className="tech-backdrop__glow tech-backdrop__glow--a" />
      <div className="tech-backdrop__glow tech-backdrop__glow--b" />
      <div className="tech-backdrop__grid" />

      <svg
        className="tech-backdrop__circuit"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <g className="tech-backdrop__trace">
          {TRACES.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g>
          {TRACES.map((d, index) => (
            <path
              key={d}
              d={d}
              pathLength={100}
              className="tech-backdrop__pulse"
              style={{ animationDelay: `${index * -2.4}s` }}
            />
          ))}
        </g>
        <g className="tech-backdrop__node">
          {NODES.map((node, index) => (
            <circle
              key={`${node.x}-${node.y}`}
              cx={node.x}
              cy={node.y}
              r={node.r}
              style={{ animationDelay: `${index * 0.7}s` }}
            />
          ))}
        </g>
      </svg>

      <div className="tech-backdrop__vignette" />
    </div>
  )
}

interface LoginErrors {
  username?: string
  password?: string
  form?: string
}

export function LoginPage({
  onLoginSuccess,
}: {
  onLoginSuccess: (result: LoginResult) => void
}) {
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
      return
    }
    try {
      const legacyUsername = window.localStorage.getItem(LEGACY_REMEMBERED_USERNAME_KEY)
      if (legacyUsername) {
        setUsername(legacyUsername)
        setRemember(true)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const nextErrors: LoginErrors = {}
    if (!username.trim()) nextErrors.username = '请输入用户名'
    if (!password) nextErrors.password = '请输入密码'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      const result = await loginBackend(username.trim(), password)
      if (remember) saveRememberedCredentials(username, password)
      else clearRememberedCredentials()
      toast.success('登录成功')
      onLoginSuccess(result)
    } catch (error) {
      const msg = error instanceof ApiError ? error.message : '登录失败，请检查账号密码或后端服务'
      showErrorToast(error, msg)
      setErrors({ form: msg })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="dark relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#030812] px-4 py-10 text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,0.28),transparent_42%),radial-gradient(circle_at_85%_80%,rgba(6,182,212,0.14),transparent_38%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(96,165,250,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(96,165,250,0.08)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
      <TechBackdrop />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#030812] to-transparent" />

      <div className="relative z-10 w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <h1 className="flex h-[30px] items-center justify-center text-[28px] leading-[1.2] font-semibold tracking-[0.02em] text-white">
            Harns Twin
          </h1>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#081120]/85 p-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-7">
          <form className="space-y-4" onSubmit={submit} noValidate>
            <div className="space-y-1.5">
              <label htmlFor="twin-login-username" className="block text-sm font-medium text-slate-300">
                用户名
              </label>
              <input
                id="twin-login-username"
                value={username}
                autoComplete="username"
                autoFocus
                placeholder="请输入用户名"
                aria-invalid={Boolean(errors.username)}
                className="h-11 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-blue-500/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                onChange={(event) => {
                  const next = event.target.value
                  setUsername(next)
                  if (remember) saveRememberedCredentials(next, password)
                  setErrors((current) => ({ ...current, username: undefined, form: undefined }))
                }}
              />
              {errors.username ? <p className="text-xs text-rose-400">{errors.username}</p> : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="twin-login-password" className="block text-sm font-medium text-slate-300">
                密码
              </label>
              <div className="relative">
                <input
                  id="twin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  autoComplete="current-password"
                  placeholder="请输入密码"
                  aria-invalid={Boolean(errors.password)}
                  className="h-11 w-full rounded-lg border border-white/10 bg-white/[0.04] pr-11 pl-3 text-sm text-white outline-none transition placeholder:text-slate-500 hover:border-blue-500/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  onChange={(event) => {
                    const next = event.target.value
                    setPassword(next)
                    if (remember) saveRememberedCredentials(username, next)
                    setErrors((current) => ({ ...current, password: undefined, form: undefined }))
                  }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                  title={showPassword ? '隐藏密码' : '显示密码'}
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded text-slate-400/60 transition-colors hover:bg-white/5 hover:text-slate-200"
                >
                  {showPassword ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </button>
              </div>
              {errors.password ? <p className="text-xs text-rose-400">{errors.password}</p> : null}
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-2 text-[13.5px] text-slate-400">
              <input
                type="checkbox"
                checked={remember}
                className="size-4 rounded border-white/20 bg-white/5 accent-blue-600"
                onChange={(event) => {
                  const checked = event.target.checked
                  setRemember(checked)
                  if (checked) saveRememberedCredentials(username, password)
                  else clearRememberedCredentials()
                }}
              />
              记住密码
            </label>

            {errors.form ? (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {errors.form}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-[15px] font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
              {submitting ? '登录中…' : '登录'}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Harns Twin Studio
        </p>
      </div>
    </div>
  )
}
