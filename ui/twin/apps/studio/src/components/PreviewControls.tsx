import {
  getPreviewResolution,
  PREVIEW_RESOLUTIONS,
  PreviewStageFrame,
  type PreviewResolution,
} from '@twin-studio/scene-runtime'
import { Bug, Camera, Database, Expand, Maximize2, Minimize2, Monitor, Shield, User } from 'lucide-react'

export { getPreviewResolution, PREVIEW_RESOLUTIONS, PreviewStageFrame, type PreviewResolution }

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
