import { useEffect, useRef, useState, type ReactNode } from 'react'

export type PreviewResolution = {
  value: string
  width: number
  height: number
  labelZh: string
  labelEn: string
}

export const PREVIEW_RESOLUTIONS: PreviewResolution[] = [
  { value: 'fit', width: 0, height: 0, labelZh: '自适应窗口', labelEn: 'Fit Window' },
  { value: '1920x1080', width: 1920, height: 1080, labelZh: '1920 × 1080 (全高清)', labelEn: '1920 × 1080 (FHD)' },
  { value: '1280x720', width: 1280, height: 720, labelZh: '1280 × 720 (高清)', labelEn: '1280 × 720 (HD)' },
  { value: '1366x768', width: 1366, height: 768, labelZh: '1366 × 768 (HD+)', labelEn: '1366 × 768 (HD+)' },
  { value: '2560x1440', width: 2560, height: 1440, labelZh: '2560 × 1440 (2K)', labelEn: '2560 × 1440 (2K)' },
  { value: '3840x2160', width: 3840, height: 2160, labelZh: '3840 × 2160 (4K)', labelEn: '3840 × 2160 (4K)' },
  { value: '1024x768', width: 1024, height: 768, labelZh: '1024 × 768 (4:3)', labelEn: '1024 × 768 (4:3)' },
  { value: '750x1334', width: 750, height: 1334, labelZh: '750 × 1334 (竖屏)', labelEn: '750 × 1334 (Portrait)' },
  { value: '1080x1920', width: 1080, height: 1920, labelZh: '1080 × 1920 (竖屏全高清)', labelEn: '1080 × 1920 (Portrait FHD)' },
]

export function getPreviewResolution(value: string): { width: number; height: number } | null {
  const found = PREVIEW_RESOLUTIONS.find((item) => item.value === value)
  if (!found || found.width <= 0 || found.height <= 0) return null
  return { width: found.width, height: found.height }
}

export function PreviewStageFrame({
  enabled,
  resolution,
  onScaleChange,
  theme = 'dark',
  children,
}: {
  enabled: boolean
  resolution: { width: number; height: number } | null
  onScaleChange?: (scale: number) => void
  theme?: 'dark' | 'light'
  children: ReactNode
}) {
  const outerRef = useRef<HTMLDivElement>(null)
  const [outerSize, setOuterSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    if (!enabled) return
    const el = outerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      setOuterSize({ width: rect.width, height: rect.height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [enabled])

  const fitScale =
    resolution && outerSize.width > 0 && outerSize.height > 0
      ? Math.min(outerSize.width / resolution.width, outerSize.height / resolution.height)
      : 1

  useEffect(() => {
    if (!onScaleChange) return
    if (!enabled) {
      onScaleChange(1)
      return
    }
    onScaleChange(resolution ? Math.min(1, fitScale) : 1)
  }, [enabled, fitScale, onScaleChange, resolution])

  if (!enabled) return <>{children}</>
  const frameStyle =
    resolution && outerSize.width > 0 && outerSize.height > 0
      ? {
          width: Math.max(1, Math.floor(resolution.width * fitScale)),
          height: Math.max(1, Math.floor(resolution.height * fitScale)),
        }
      : { width: '100%', height: '100%' }

  return (
    <div
      ref={outerRef}
      className={`twin-preview-stage absolute inset-0 flex items-center justify-center overflow-hidden ${theme === 'light' ? 'bg-slate-100' : 'bg-slate-950'}`}
    >
      <div
        className={`relative overflow-hidden shadow-2xl ${theme === 'light' ? 'bg-slate-100' : 'bg-slate-950'}`}
        style={frameStyle}
      >
        {children}
      </div>
    </div>
  )
}
