import { NumberInput } from '@/components/NumberInput'
import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { GradientColorPicker } from '@twin-studio/engine-2d'
import {
  resolveMultiSliderData,
  sliderClampValue,
  sliderMaxValue,
  sliderMinValue,
  type MultiSliderDataItem,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

export function MultiSliderDataEditor({
  node,
  onChange,
  locale = 'zh-CN',
  renderBind,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  renderBind: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = record(node.widgetConfig)
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const step = Math.max(0, num(wc.sliderConfig?.step, 0))
  const items = resolveMultiSliderData(wc, node.value)
  const [openProps, setOpenProps] = useState<number | null>(null)

  const saveItems = (nextItems: MultiSliderDataItem[]) => {
    const normalized = nextItems.map((item) => ({ ...item, value: sliderClampValue(item.value, min, max, step) }))
    onChange({
      widgetConfig: {
        ...wc,
        multiSliderData: normalized,
      } as Node2D['widgetConfig'],
    })
  }

  const patchItem = (index: number, patch: Partial<MultiSliderDataItem>) => {
    saveItems(items.map((item, idx) => (idx === index ? { ...item, ...patch } : item)))
  }

  const isBound = (property: string) => (node.bindings ?? []).some((b) => b.property === property)
  const patchBounds = (key: 'minValue' | 'maxValue', raw: number) => {
    let nextMin = key === 'minValue' ? raw : min
    let nextMax = key === 'maxValue' ? raw : max
    if (nextMax <= nextMin) nextMax = nextMin + 1
    const nextItems = items.map((item) => ({ ...item, value: sliderClampValue(item.value, nextMin, nextMax, step) }))
    onChange({
      [key]: key === 'minValue' ? nextMin : nextMax,
      widgetConfig: { ...wc, multiSliderData: nextItems } as Node2D['widgetConfig'],
    })
  }

  const addItem = () => {
    const mid = sliderClampValue(min + ((max - min) * Math.min(0.9, (items.length + 1) / (items.length + 2))), min, max, step)
    saveItems([...items, { value: mid, displayName: `${L('滑块', 'Slider')} ${items.length + 1}` }])
  }

  const removeItem = (index: number) => {
    if (items.length <= 1) return
    saveItems(items.filter((_, idx) => idx !== index))
    setOpenProps((prev) => (prev === index ? null : prev !== null && prev > index ? prev - 1 : prev))
  }

  const propNumber = (
    index: number,
    item: MultiSliderDataItem,
    key: keyof MultiSliderDataItem,
    label: string,
    fallback: number,
    opts: { min?: number; max?: number; step?: number } = {},
  ) => (
    <div className="block space-y-0.5">
      <div className="flex items-center justify-between gap-1 text-[9px] leading-3 text-slate-500" title={label}>
        <span>{label}</span>
      </div>
      <NumberInput
        min={opts.min}
        max={opts.max}
        step={opts.step ?? 1}
        value={num(item[key], fallback)}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (Number.isFinite(n)) patchItem(index, { [key]: n } as Partial<MultiSliderDataItem>)
        }}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  )

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-1.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-400">
            <span>{L('最小值', 'Min')}</span>
            {renderBind('minValue', L('最小值', 'Min'), 'number', min)}
          </div>
          <NumberInput
            value={min}
            onChange={(e) => {
              const n = Number(e.target.value)
              if (Number.isFinite(n)) patchBounds('minValue', n)
            }}
            className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${isBound('minValue') ? 'border-emerald-500/50' : 'border-slate-700'}`}
          />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-400">
            <span>{L('最大值', 'Max')}</span>
            {renderBind('maxValue', L('最大值', 'Max'), 'number', max)}
          </div>
          <NumberInput
            value={max}
            onChange={(e) => {
              const n = Number(e.target.value)
              if (Number.isFinite(n)) patchBounds('maxValue', n)
            }}
            className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${isBound('maxValue') ? 'border-emerald-500/50' : 'border-slate-700'}`}
          />
        </div>
      </div>
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`滑块数据（共 ${items.length} 项）`, `Slider data (${items.length})`)}</span>
        <button
          type="button"
          onClick={addItem}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('滑块', 'Slider')}
        </button>
      </div>
      {items.map((item, idx) => {
        const isOpen = openProps === idx
        const displayName = str(item.displayName, str(item.name, `${L('滑块', 'Slider')} ${idx + 1}`))
        return (
          <div key={`${str(item.name, String(idx))}-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
            <div className="flex items-center gap-1">
              <span className="w-4 shrink-0 text-center text-[9px] text-slate-500">{idx + 1}</span>
              <NumberInput
                step={step > 0 ? step : 1}
                value={item.value}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  if (Number.isFinite(n)) patchItem(idx, { value: n })
                }}
                className={`h-7 w-20 shrink-0 rounded border bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500 ${
                  isBound(`multiSliderData[${idx}].value`) ? 'border-emerald-500/50' : 'border-slate-700'
                }`}
              />
              {renderBind(`multiSliderData[${idx}].value`, L('当前值', 'Value'), 'number', item.value)}
              <input
                value={displayName}
                placeholder={L('名称', 'Name')}
                onChange={(e) => patchItem(idx, { displayName: e.target.value })}
                className="h-7 min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-200 outline-none focus:border-sky-500"
              />
              <button
                type="button"
                title={L('属性', 'Properties')}
                onClick={() => setOpenProps((prev) => (prev === idx ? null : idx))}
                className={`rounded border px-1 py-0.5 text-[9px] ${
                  isOpen
                    ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                {L('属性', 'Props')}
              </button>
              {items.length > 1 ? (
                <button
                  type="button"
                  title={L('删除', 'Delete')}
                  onClick={() => removeItem(idx)}
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="size-3" />
                </button>
              ) : null}
            </div>
            {isOpen ? (
              <div className="ml-4 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                  <div className="inline-flex items-center gap-1">
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={item.visible !== false}
                        onChange={(e) => patchItem(idx, { visible: e.target.checked })}
                        className="accent-sky-500"
                      />
                      <span>{L('可见', 'Visible')}</span>
                    </label>
                  </div>
                  <div className="inline-flex items-center gap-1">
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={Boolean(item.disabled)}
                        onChange={(e) => patchItem(idx, { disabled: e.target.checked })}
                        className="accent-sky-500"
                      />
                      <span>{L('禁用', 'Disabled')}</span>
                    </label>
                  </div>
                </div>
                <div className="block space-y-0.5">
                  <div className="flex items-center justify-between gap-1 text-[9px] leading-3 text-slate-500">
                    <span>{L('名称', 'Name')}</span>
                  </div>
                  <input
                    value={str(item.displayName, '')}
                    onChange={(e) => patchItem(idx, { displayName: e.target.value })}
                    className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-200 outline-none focus:border-sky-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {propNumber(idx, item, 'value', L('数值', 'Value'), 0, { min, max, step: step > 0 ? step : 1 })}
                  {propNumber(idx, item, 'width', L('滑块宽度', 'Slider Width'), 8, { min: 1, max: 100 })}
                  {propNumber(idx, item, 'height', L('滑块高度', 'Slider Height'), 8, { min: 1, max: 100 })}
                  {propNumber(idx, item, 'borderWidth', L('边框宽度', 'Border Width'), 0.5, { min: 0, max: 20, step: 0.5 })}
                  {propNumber(idx, item, 'offsetX', L('横偏移', 'Offset X'), 0, { min: -200, max: 200 })}
                  {propNumber(idx, item, 'offsetY', L('纵偏移', 'Offset Y'), 0, { min: -200, max: 200 })}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] text-slate-500">{L('背景', 'Background')}</span>
                  <GradientColorPicker
                    value={str(item.background, '')}
                    fallback="#ffffff"
                    allowGradient
                    onChange={(next) => patchItem(idx, { background: next })}
                    className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] text-slate-500">{L('边框颜色', 'Border Color')}</span>
                  <GradientColorPicker
                    value={str(item.borderColor, '')}
                    fallback="rgba(91,181,249,0.6)"
                    allowGradient
                    onChange={(next) => patchItem(idx, { borderColor: next })}
                    className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500">{L('图片', 'Image')}</span>
                  <CollapseImageDropField
                    label=""
                    value={str(item.image, '')}
                    locale={locale}
                    kind="image"
                    onChange={(next) => patchItem(idx, { image: next || undefined })}
                  />
                </div>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
