import type { Node2D } from '@twin-studio/schema'
import { DEFAULT_WEATHER_INTERVAL_ARRAY, WEATHER_ITEMS, type WeatherItemDef } from '@twin-studio/engine-2d'

import { DraftNumberInput } from '@/components/DraftNumberInput'

function WeatherGlyph({ item, className = 'size-4' }: { item: WeatherItemDef; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      {item.paths.map((d, index) => (
        <path key={index} d={d} />
      ))}
    </svg>
  )
}

export function WeatherItemsEditor({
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
  const intervals = WEATHER_ITEMS.map((_, index) => {
    const value = wc.weatherIntervals?.[index]
    return Number.isFinite(Number(value)) ? Number(value) : DEFAULT_WEATHER_INTERVAL_ARRAY[index]!
  })

  const toggleWeather = (item: WeatherItemDef, visible: boolean) => {
    onChange({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        [item.flag]: visible,
      },
    })
  }

  const setInterval = (index: number, value: number) => {
    const next = [...intervals]
    next[index] = Math.max(10, Math.min(10000, Math.round(value)))
    onChange({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        weatherIntervals: next,
      },
    })
  }

  return (
    <div className="space-y-1.5">
      <div className="text-[10px] text-slate-400">{L('天气间隔', 'Weather Interval')}</div>
      <div className="overflow-hidden rounded border border-slate-800">
        <div className="grid grid-cols-[24px_1fr_92px] items-center gap-1 border-b border-slate-800 bg-slate-950 px-1.5 py-1 text-[9px] text-slate-500">
          <span>{L('显示', 'Show')}</span>
          <span>{L('天气', 'Weather')}</span>
          <span className="text-right">{L('间隔', 'Interval')}</span>
        </div>
        <div className="divide-y divide-slate-800/80 bg-slate-950/40">
          {WEATHER_ITEMS.map((item, index) => {
            const visible = (wc as Record<string, unknown>)[item.flag] !== false
            return (
              <div key={item.key} className="grid grid-cols-[24px_1fr_92px] items-center gap-1 px-1.5 py-1">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => toggleWeather(item, e.target.checked)}
                  className="size-3 accent-sky-500"
                />
                <div className={`flex min-w-0 items-center gap-1.5 text-[10px] ${visible ? 'text-slate-200' : 'text-slate-600'}`}>
                  <WeatherGlyph item={item} className="size-4 shrink-0" />
                  <span className="truncate">{en ? item.en : item.zh}</span>
                </div>
                <DraftNumberInput
                  min={10}
                  max={10000}
                  step={1}
                  value={intervals[index]!}
                  onValueChange={(value) => setInterval(index, value)}
                  className="h-6 w-full rounded border border-slate-700 bg-slate-950 px-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
