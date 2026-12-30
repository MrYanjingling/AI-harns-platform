import { CircleAlert, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { getLicense, type LicenseStatus } from '@/api/admin-api'
import { formatRuntimeDateTime, useI18n } from '@/providers/I18nProvider'

const MAX_TIMEOUT = 2_147_483_647

export function LicenseExpiryGuard() {
  const { t, locale } = useI18n()
  const [license, setLicense] = useState<LicenseStatus | null>(null)
  const [open, setOpen] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await getLicense()
      setLicense(res)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 60_000)
    return () => window.clearInterval(timer)
  }, [refresh])

  useEffect(() => {
    const deadlineRaw = license?.license?.softwareRunDeadline
    if (!deadlineRaw) return
    const deadline = new Date(deadlineRaw).getTime()
    if (Number.isNaN(deadline)) return
    let timer = 0
    const schedule = () => {
      const remaining = deadline - Date.now()
      if (remaining <= 0) {
        setOpen(true)
        return
      }
      timer = window.setTimeout(schedule, Math.min(remaining, MAX_TIMEOUT))
    }
    schedule()
    return () => window.clearTimeout(timer)
  }, [license?.license?.softwareRunDeadline])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75">
      <div className="animate-pop w-full max-w-md rounded-lg border border-warning/40 bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-base font-semibold text-fg">
            <CircleAlert className="size-5 text-warning" />
            {t('license.guard.title')}
          </div>
          <button
            type="button"
            aria-label={t('common.close')}
            title={t('common.close')}
            onClick={() => setOpen(false)}
            className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
          {t('license.guard.desc', {
            deadline: formatRuntimeDateTime(license?.license?.softwareRunDeadline, locale),
          })}
        </p>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-9 rounded border border-border bg-surface px-4 text-sm font-medium text-fg hover:bg-surface-2"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
