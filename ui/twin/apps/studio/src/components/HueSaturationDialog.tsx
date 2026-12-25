import { RotateCcw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import type { HslAdjustment } from '@/utils/colorAdjust'

export function HueSaturationDialog({
  nodeCount,
  onClose,
  onApply,
}: {
  nodeCount: number
  onClose: () => void
  onApply: (adjustment: HslAdjustment) => void
}) {
  const [hue, setHue] = useState(0)
  const [saturation, setSaturation] = useState(0)
  const [lightness, setLightness] = useState(0)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const reset = () => {
    setHue(0)
    setSaturation(0)
    setLightness(0)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <div className="text-sm font-semibold text-slate-100">色相 / 饱和度</div>
            <div className="mt-0.5 text-[10px] text-slate-400">调整选中的 {nodeCount} 个组件颜色</div>
          </div>
          <button
            type="button"
            title="关闭"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-4 p-4">
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-slate-300">
              <span>色相</span>
              <span className="tabular-nums text-sky-300">{hue}°</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={hue}
              onChange={(e) => setHue(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </label>
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-slate-300">
              <span>饱和度</span>
              <span className="tabular-nums text-sky-300">{saturation}</span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              step={1}
              value={saturation}
              onChange={(e) => setSaturation(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </label>
          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-slate-300">
              <span>明度</span>
              <span className="tabular-nums text-sky-300">{lightness}</span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              step={1}
              value={lightness}
              onChange={(e) => setLightness(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </label>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-slate-800 px-4 py-3">
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1.5 text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="size-3" />
            重置
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-slate-700 px-3 py-1.5 text-slate-300 hover:bg-slate-800"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                onApply({ hue, saturation, lightness })
                onClose()
              }}
              className="rounded bg-sky-600 px-3.5 py-1.5 font-medium text-white hover:bg-sky-500"
            >
              确定
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
