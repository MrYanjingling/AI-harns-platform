import type { Node2D } from '@twin-studio/schema'
import { GradientColorPicker, normalizeHBoxScrollStateStyle } from '@twin-studio/engine-2d'

import { DraftNumberInput } from '@/components/DraftNumberInput'

export function HBoxScrollStateEditor({
  node,
  onChange,
  locale = 'zh-CN',
  styleKey,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  styleKey: 'hoverStyle' | 'activeStyle'
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = node.widgetConfig ?? {}
  const style = normalizeHBoxScrollStateStyle(wc[styleKey])
  const baseBarColor = String(wc.scrollbarColor || '#0097f7')
  const baseBarWidth = Math.max(1, Number(wc.scrollbarWidth ?? 5))
  const update = (patch: Partial<typeof style>) => {
    onChange({
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        [styleKey]: { ...style, ...patch },
      },
    })
  }
  return (
    <div className="space-y-2">
      <label className="block space-y-0.5">
        <span className="block text-[9px] text-slate-500">{L('颜色', 'Color')}</span>
        <GradientColorPicker
          value={style.color ?? baseBarColor}
          fallback={baseBarColor}
          onChange={(next) => update({ color: next })}
          className="h-7 w-full cursor-pointer rounded border border-slate-700 bg-slate-950"
        />
      </label>
      <label className="block space-y-0.5">
        <span className="block text-[9px] text-slate-500">{L('宽度', 'Width')}</span>
        <DraftNumberInput
          value={style.width ?? baseBarWidth}
          min={1}
          max={64}
          step={1}
          onValueChange={(next) => update({ width: next })}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
        />
      </label>
    </div>
  )
}
