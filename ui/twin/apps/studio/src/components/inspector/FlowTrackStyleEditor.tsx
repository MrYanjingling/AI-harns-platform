import type { Node2D } from '@twin-studio/schema'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { VBoxSpacingField } from '@/components/inspector/VBoxSpacingField'

export function FlowTrackStyleEditor({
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
  const rawTrack = wc.trackStyle && typeof wc.trackStyle === 'object' ? wc.trackStyle : {}
  const color = typeof rawTrack.color === 'string' ? rawTrack.color : ''
  const cornerRadius = rawTrack.cornerRadius ?? [0, 0, 0, 0]
  const extendSize = Number.isFinite(Number(rawTrack.extendSize)) ? Number(rawTrack.extendSize) : 0
  const update = (patch: Partial<NonNullable<Node2D['widgetConfig']>['trackStyle']>) => {
    onChange({
      widgetConfig: {
        ...wc,
        trackStyle: {
          ...rawTrack,
          ...patch,
        },
      },
    })
  }
  const display = formatPaintDisplay(color, 'transparent', locale)
  const cornerLabels: [string, string, string, string] = en
    ? ['Top Left', 'Top Right', 'Bottom Right', 'Bottom Left']
    : ['左上', '右上', '右下', '左下']
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[10px] text-slate-400">{L('颜色', 'Color')}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="max-w-[96px] truncate font-mono text-[10px] text-slate-500" title={display}>
            {display}
          </span>
          <GradientColorPicker
            value={color || 'transparent'}
            fallback="transparent"
            onChange={(next) => update({ color: next })}
            className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
          />
        </div>
      </div>
      <VBoxSpacingField
        label={L('圆角半径', 'Corner Radius')}
        value={cornerRadius}
        itemLabels={cornerLabels}
        min={0}
        max={200}
        step={1}
        onChange={(next) => update({ cornerRadius: next })}
      />
      <label className="block space-y-0.5">
        <span className="block text-[9px] leading-3 text-slate-500">{L('延伸大小', 'Extended Size')}</span>
        <DraftNumberInput
          value={extendSize}
          min={0}
          max={400}
          step={1}
          onValueChange={(next) => update({ extendSize: next })}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
        />
      </label>
    </div>
  )
}
