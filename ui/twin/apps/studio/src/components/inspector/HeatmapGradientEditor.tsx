import type { Node2D } from '@twin-studio/schema'
import { useMemo } from 'react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import {
  DEFAULT_HEATMAP_GRADIENT_STOPS,
  heatmapGradientCss,
  parseHeatmapGradientStops,
  serializeHeatmapGradientStops,
  type HeatmapGradientStop,
} from '@twin-studio/engine-2d'

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

export function HeatmapGradientEditor({
  node,
  onChange,
  locale = 'zh-CN',
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = node.widgetConfig ?? {}
  const stops = useMemo<HeatmapGradientStop[]>(
    () => [...parseHeatmapGradientStops(wc.heatGradientStops, false)],
    [wc.heatGradientStops],
  )

  const save = (next: HeatmapGradientStop[]) => {
    onChange({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        heatGradientStops: serializeHeatmapGradientStops(next),
      },
    })
  }

  const updateStop = (index: number, patch: Partial<HeatmapGradientStop>) => {
    const next = stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop))
    save(next)
  }

  const addStop = () => {
    const sorted = [...stops].sort((a, b) => a.position - b.position)
    let start = 0
    let end = 1
    let bestGap = -1
    const points = [0, ...sorted.map((stop) => clamp01(stop.position)), 1]
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]!
      const b = points[i + 1]!
      if (b - a > bestGap) {
        bestGap = b - a
        start = a
        end = b
      }
    }
    const position = Math.round(((start + end) / 2) * 1000) / 1000
    const color = sorted[sorted.length - 1]?.color ?? DEFAULT_HEATMAP_GRADIENT_STOPS[0]!.color
    save([...stops, { position, color }])
  }

  const removeStop = (index: number) => {
    if (stops.length <= 2) return
    save(stops.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-slate-400">{L('颜色渐进', 'Gradient')}</span>
        <button
          type="button"
          onClick={addStop}
          className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-sky-300 hover:border-sky-500"
        >
          + {L('添加色标', 'Add Stop')}
        </button>
      </div>
      <div
        className="h-5 rounded border border-slate-700"
        style={{ backgroundImage: heatmapGradientCss(stops) }}
      />
      <div className="overflow-hidden rounded border border-slate-800">
        <div className="grid grid-cols-[52px_1fr_84px_24px] gap-1 border-b border-slate-800 bg-slate-950 px-1.5 py-1 text-[9px] text-slate-500">
          <span>{L('位置', 'Pos')}</span>
          <span>{L('颜色', 'Color')}</span>
          <span>{L('RGBA', 'RGBA')}</span>
          <span />
        </div>
        <div className="max-h-56 space-y-1 overflow-y-auto bg-slate-950/40 p-1.5">
          {stops.map((stop, index) => (
            <div key={index} className="grid grid-cols-[52px_1fr_84px_24px] items-center gap-1">
              <div className="flex items-center gap-0.5">
                <DraftNumberInput
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(clamp01(stop.position) * 100)}
                  onValueChange={(value) => updateStop(index, { position: clamp01(value / 100) })}
                  className="h-6 w-full rounded border border-slate-700 bg-slate-950 px-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                />
                <span className="text-[9px] text-slate-500">%</span>
              </div>
              <GradientColorPicker
                allowGradient={false}
                value={stop.color}
                fallback="#38bdf8"
                title={L('色标颜色', 'Stop Color')}
                onChange={(next) => updateStop(index, { color: next })}
                className="h-6 w-full cursor-pointer rounded border border-slate-700 bg-transparent"
              />
              <span className="truncate font-mono text-[9px] text-slate-400" title={stop.color}>
                {stop.color}
              </span>
              <button
                type="button"
                disabled={stops.length <= 2}
                onClick={() => removeStop(index)}
                title={L('删除色标', 'Remove Stop')}
                className="text-[13px] text-slate-500 hover:text-rose-400 disabled:opacity-30"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
