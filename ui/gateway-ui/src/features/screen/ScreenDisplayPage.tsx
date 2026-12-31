import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useI18n, useTheme } from '@harns/core'
import { usePublicScreen } from '@/api/hooks'

export function ScreenDisplayPage() {
  const { id = '' } = useParams()
  const { t, locale } = useI18n()
  const { theme } = useTheme()
  const screen = usePublicScreen(id)
  const [iframeLoaded, setIframeLoaded] = useState(false)

  const localizedName = screen.data
    ? locale === 'en-US'
      ? screen.data.nameEn || screen.data.nameZh
      : screen.data.nameZh || screen.data.nameEn
    : ''

  useEffect(() => {
    setIframeLoaded(false)
  }, [screen.data?.id])

  const iframeSrc = useMemo(() => {
    const raw = screen.data?.url ?? ''
    if (!raw) return ''
    try {
      const target = new URL(raw, window.location.origin)
      target.searchParams.set('theme', theme)
      return target.toString()
    } catch {
      return raw
    }
  }, [screen.data?.url, theme])

  if (screen.isLoading) {
    return (
      <div className="flex h-full min-h-0 w-full items-center justify-center gap-2 bg-bg text-sm text-muted">
        <Loader2 className="size-4 animate-spin" />
        {t('gateway.screens.display.loading')}
      </div>
    )
  }

  if (screen.isError || !iframeSrc) {
    return (
      <div className="flex h-full min-h-0 w-full items-center justify-center bg-bg text-sm text-muted">
        {t('gateway.screens.display.unavailable')}
      </div>
    )
  }

  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden bg-bg">
      <iframe
        key={screen.data?.id}
        src={iframeSrc}
        title={localizedName}
        onLoad={() => setIframeLoaded(true)}
        className="block h-full min-h-0 w-full border-0 bg-black"
        allow="fullscreen; autoplay; clipboard-read; clipboard-write"
        allowFullScreen
        referrerPolicy="no-referrer"
      />
      {!iframeLoaded ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-bg">
          <Loader2 className="size-5 animate-spin text-primary" />
          <span className="text-sm text-muted">{t('gateway.screens.display.loading')}</span>
        </div>
      ) : null}
    </div>
  )
}
