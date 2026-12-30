import { ShieldAlert } from 'lucide-react'

import { useI18n } from '@/providers/I18nProvider'

export function RuntimeAccessDenied({ reason }: { reason?: string }) {
  const { t } = useI18n()
  return (
    <div className="flex h-dvh w-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-slate-200 select-none">
      <div className="flex size-16 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400 shadow-lg">
        <ShieldAlert className="size-8" />
      </div>
      <h1 className="mt-5 text-lg font-semibold tracking-wide text-slate-100">
        {t('viewer.deniedTitle')}
      </h1>
      <p className="mt-2 max-w-md text-xs leading-6 text-slate-400">
        {reason || t('viewer.deniedDefault')}
      </p>
    </div>
  )
}
