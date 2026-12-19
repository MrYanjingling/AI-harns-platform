import { Bug, Camera, Database, Expand, Maximize2, Minimize2, Monitor, Shield, User } from 'lucide-react'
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
  children,
}: {
  enabled: boolean
  resolution: { width: number; height: number } | null
  onScaleChange?: (scale: number) => void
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
    <div ref={outerRef} className="absolute inset-0 flex items-center justify-center overflow-hidden bg-slate-950">
      <div className="relative overflow-hidden bg-slate-950 shadow-2xl" style={frameStyle}>
        {children}
      </div>
    </div>
  )
}

export function PreviewToolbar({
  locale,
  resolution,
  onResolutionChange,
  scalePercent,
  onFillScreen,
  onScreenshot,
  isFullscreen,
  onToggleFullscreen,
  showDebug,
  onToggleDebug,
  maskText,
  onToggleMaskText,
  dataOpen,
  onToggleData,
  showFirstPerson = false,
  firstPerson = false,
  onToggleFirstPerson,
}: {
  locale: string
  resolution: string
  onResolutionChange: (value: string) => void
  scalePercent: number
  onFillScreen: () => void
  onScreenshot: () => void
  isFullscreen: boolean
  onToggleFullscreen: () => void
  showDebug: boolean
  onToggleDebug: () => void
  maskText: boolean
  onToggleMaskText: () => void
  dataOpen: boolean
  onToggleData: () => void
  showFirstPerson?: boolean
  firstPerson?: boolean
  onToggleFirstPerson?: () => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const buttonClass =
    'flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 transition-colors hover:border-sky-500 hover:text-sky-300'
  return (
    <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-slate-200">
      <span className="flex shrink-0 items-center gap-1 text-slate-400">
        <Monitor className="size-3.5" />
        {L('分辨率', 'Resolution')}
      </span>
      <select
        value={resolution}
        onChange={(e) => onResolutionChange(e.target.value)}
        title={L('切换预览分辨率', 'Switch preview resolution')}
        className="h-7 rounded border border-slate-700 bg-slate-800 px-1.5 text-[11px] text-slate-200 outline-none transition-colors hover:border-sky-500 focus:border-sky-500"
      >
        {PREVIEW_RESOLUTIONS.map((item) => (
          <option key={item.value} value={item.value}>
            {en ? item.labelEn : item.labelZh}
          </option>
        ))}
      </select>
      <span className="flex shrink-0 items-center gap-1 px-1 text-slate-400 tabular-nums" title={L('当前渲染缩放比例', 'Current render scale')}>
        {L('缩放', 'Scale')} {Math.round(scalePercent)}%
      </span>
      <span className="mx-0.5 h-4 w-px shrink-0 bg-slate-700" />
      <button
        type="button"
        title={L('满屏显示（自适应窗口）', 'Fill screen (fit window)')}
        onClick={onFillScreen}
        className={`${buttonClass} ${resolution === 'fit' ? 'border-sky-500 text-sky-300' : ''}`}
      >
        <Expand className="size-3.5" />
        {L('满屏', 'Fit')}
      </button>
      <button
        type="button"
        title={isFullscreen ? L('退出全屏', 'Exit fullscreen') : L('全屏预览', 'Fullscreen preview')}
        onClick={onToggleFullscreen}
        className={buttonClass}
      >
        {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        {isFullscreen ? L('退出全屏', 'Exit Fullscreen') : L('全屏', 'Fullscreen')}
      </button>
      {showFirstPerson && onToggleFirstPerson ? (
        <button
          type="button"
          title={firstPerson ? L('退出第一人称', 'Exit first person') : L('第一人称漫游', 'First person roam')}
          onClick={onToggleFirstPerson}
          className={`${buttonClass} ${firstPerson ? 'border-sky-500 text-sky-300' : ''}`}
        >
          <User className="size-3.5" />
          {L('第一人称', 'First Person')}
        </button>
      ) : null}
      <button
        type="button"
        title={L('保存当前预览截图为 PNG', 'Save preview screenshot as PNG')}
        onClick={onScreenshot}
        className={buttonClass}
      >
        <Camera className="size-3.5" />
        {L('截图', 'Screenshot')}
      </button>
      <button
        type="button"
        title={showDebug ? L('隐藏调试信息', 'Hide debug info') : L('显示调试信息', 'Show debug info')}
        onClick={onToggleDebug}
        className={`${buttonClass} ${showDebug ? 'border-sky-500 text-sky-300' : ''}`}
      >
        <Bug className="size-3.5" />
        {L('调试', 'Debug')}
      </button>
      <button
        type="button"
        title={L('实时数据监控', 'Realtime data monitor')}
        onClick={onToggleData}
        className={`${buttonClass} ${dataOpen ? 'border-sky-500 text-sky-300' : ''}`}
      >
        <Database className="size-3.5" />
        {L('数据', 'Data')}
      </button>
      <button
        type="button"
        title={maskText ? L('恢复文本显示', 'Restore text') : L('脱敏画布文本', 'Mask canvas text')}
        onClick={onToggleMaskText}
        className={`${buttonClass} ${maskText ? 'border-sky-500 text-sky-300' : ''}`}
      >
        <Shield className="size-3.5" />
        {maskText ? L('恢复文本', 'Unmask') : L('脱敏', 'Mask')}
      </button>
    </div>
  )
}
