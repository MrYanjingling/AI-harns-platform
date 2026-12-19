import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { DataBindingFontField } from '@/components/DataBindingFontField'
import { NumberInput } from '@/components/NumberInput'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

type RotatePanelItem = {
  label: string
  angle: number
  disabled: boolean
  icon: string
  iconStyle: Record<string, unknown>
  selectStyle: Record<string, unknown>
  rawObj: Record<string, unknown> | null
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function parseRotateItem(raw: string, index: number, locale: string): RotatePanelItem {
  const fallback = locale === 'en-US' ? `Panel ${index + 1}` : `面板 ${index + 1}`
  const trimmed = raw.trim()
  let obj: Record<string, unknown> | null = null
  let label = ''
  let angle = 0
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      obj = JSON.parse(trimmed) as Record<string, unknown>
      label = String(obj.displayName ?? obj.label ?? obj.name ?? obj.title ?? '').trim()
      const rawAngle = Number(obj.offsetAngle ?? obj.angle ?? 0)
      angle = Number.isFinite(rawAngle) ? rawAngle : 0
    } catch {
      obj = null
    }
  }
  if (!obj) {
    const sep = trimmed.indexOf('|')
    label = (sep >= 0 ? trimmed.slice(0, sep) : trimmed).trim()
    const rawAngle = sep >= 0 ? Number(trimmed.slice(sep + 1).trim()) : 0
    angle = Number.isFinite(rawAngle) ? rawAngle : 0
  }
  return {
    label: label || fallback,
    angle,
    disabled: obj?.disabled === true,
    icon: typeof obj?.icon === 'string' ? obj.icon : '',
    iconStyle: asRecord(obj?.iconStyle),
    selectStyle: asRecord(obj?.selectStyle),
    rawObj: obj,
  }
}

function serializeRotateItem(item: RotatePanelItem): string {
  const obj: Record<string, unknown> = { ...(item.rawObj ?? {}) }
  obj.displayName = item.label
  if (item.angle !== 0) obj.offsetAngle = item.angle
  else delete obj.offsetAngle
  if (item.disabled) obj.disabled = true
  else delete obj.disabled
  if (item.icon.trim()) obj.icon = item.icon
  else delete obj.icon
  if (Object.keys(item.iconStyle).length > 0) obj.iconStyle = item.iconStyle
  else delete obj.iconStyle
  if (Object.keys(item.selectStyle).length > 0) obj.selectStyle = item.selectStyle
  else delete obj.selectStyle
  const hasExtra = Object.keys(obj).some((key) => key !== 'displayName' && key !== 'offsetAngle')
  if (hasExtra) return JSON.stringify(obj)
  return item.angle !== 0 ? `${item.label}|${item.angle}` : item.label
}

export function RotatePanelDataEditor({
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
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const items = Array.isArray(wc.items) && wc.items.length > 0
    ? (wc.items as unknown[]).map((item) => String(item ?? ''))
    : Array.from({ length: 6 }, (_, idx) => (en ? `Panel ${idx + 1}` : `面板 ${idx + 1}`))
  const [openProps, setOpenProps] = useState<number | null>(null)
  const selectedOption = node.selectedOption ?? ''
  const selectedItem = selectedOption ? parseRotateItem(selectedOption, 0, locale).label : ''
  const rootIconStyle = asRecord(wc.iconStyle)
  const rootSelectStyle = asRecord(wc.selectStyle)

  const saveItems = (next: string[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      widgetConfig: { ...(node.widgetConfig ?? {}), items: next },
    })
  }

  const updateItem = (idx: number, patch: Partial<RotatePanelItem>) => {
    const prev = parseRotateItem(items[idx] ?? '', idx, locale)
    const nextItem: RotatePanelItem = { ...prev, ...patch }
    const nextRaw = serializeRotateItem(nextItem)
    const nextItems = items.map((raw, i) => (i === idx ? nextRaw : raw))
    const shouldMoveSelected = Boolean(selectedItem) && selectedItem === prev.label && nextItem.label !== prev.label
    saveItems(nextItems, shouldMoveSelected ? { selectedOption: nextItem.label } : {})
  }

  const updateIconStyle = (idx: number, key: string, value: unknown) => {
    const prev = parseRotateItem(items[idx] ?? '', idx, locale)
    const nextStyle = { ...prev.iconStyle }
    if (value === undefined || value === null || value === '') delete nextStyle[key]
    else nextStyle[key] = value
    updateItem(idx, { iconStyle: nextStyle })
  }

  const updateSelectStyle = (idx: number, key: string, value: unknown) => {
    const prev = parseRotateItem(items[idx] ?? '', idx, locale)
    const nextStyle = { ...prev.selectStyle }
    if (value === undefined || value === null || value === '') delete nextStyle[key]
    else nextStyle[key] = value
    updateItem(idx, { selectStyle: nextStyle })
  }

  const renderColorField = (
    label: string,
    value: unknown,
    fallback: string,
    onChange: (next: string) => void,
  ) => {
    const raw = typeof value === 'string' && value.trim() ? value : fallback
    return (
      <div className="col-span-2 space-y-1">
        <span className="block text-[10px] text-slate-300">{label}</span>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-slate-500" title={formatPaintDisplay(raw, fallback, locale)}>
            {formatPaintDisplay(raw, fallback, locale)}
          </span>
          <GradientColorPicker
            value={raw}
            fallback={fallback}
            allowGradient
            onChange={onChange}
            className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
          />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`面板数据（共 ${items.length} 项）`, `Panel Data (${items.length})`)}</span>
        <button
          type="button"
          onClick={() => {
            const nextLabel = L(`面板 ${items.length + 1}`, `Panel ${items.length + 1}`)
            if (items.length === 0 && !node.selectedOption) {
              saveItems([...items, nextLabel], { selectedOption: nextLabel })
            } else {
              saveItems([...items, nextLabel])
            }
          }}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('面板', 'Panel')}
        </button>
      </div>
      <div className="space-y-1">
        {items.map((raw, idx) => {
          const item = parseRotateItem(raw, idx, locale)
          const isActive = selectedItem === item.label
          const propsOpen = openProps === idx
          const iconStyleVal = (key: string, fallback: unknown) =>
            item.iconStyle[key] !== undefined ? item.iconStyle[key] : rootIconStyle[key] !== undefined ? rootIconStyle[key] : fallback
          const selectStyleVal = (key: string, fallback: unknown) =>
            item.selectStyle[key] !== undefined ? item.selectStyle[key] : rootSelectStyle[key] !== undefined ? rootSelectStyle[key] : fallback
          return (
            <div key={`rotate-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={isActive ? L('当前选中', 'Selected') : L('设为选中', 'Select')}
                  onClick={() => onChange({ selectedOption: item.label })}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                    isActive
                      ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                  }`}
                >
                  {isActive ? '●' : ''}
                </button>
                <input
                  value={item.label}
                  placeholder={L('面板名称', 'Panel Name')}
                  onChange={(e) => updateItem(idx, { label: e.target.value })}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                />
                {renderBind(`items[${idx}]`, item.label || `${L('面板', 'Panel')} ${idx + 1}`, 'string', raw)}
                {items.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const next = items.filter((_, i) => i !== idx)
                      const nextSelected = isActive ? parseRotateItem(next[0] ?? '', 0, locale).label : selectedItem
                      saveItems(next, { selectedOption: nextSelected })
                      setOpenProps(null)
                    }}
                    className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
                <button
                  type="button"
                  title={L('属性', 'Properties')}
                  onClick={() => setOpenProps((prev) => (prev === idx ? null : idx))}
                  className={`rounded border px-1 py-0.5 text-[9px] ${
                    propsOpen
                      ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                      : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                  }`}
                >
                  {L('属性', 'Props')}
                </button>
              </div>
              {propsOpen ? (
                <div className="ml-5 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="block space-y-0.5">
                      <span className="block text-[9px] text-slate-400">{L('偏移角度', 'Offset Angle')}</span>
                      <NumberInput
                        step={1}
                        value={item.angle}
                        onChange={(e) => {
                          const next = Number(e.target.value)
                          if (Number.isFinite(next)) updateItem(idx, { angle: next })
                        }}
                        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-sky-300 outline-none focus:border-sky-500"
                      />
                    </label>
                    <label className="col-span-2 flex items-center gap-1.5 text-[10px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={item.disabled}
                        onChange={(e) => updateItem(idx, { disabled: e.target.checked })}
                        className="accent-sky-500"
                      />
                      <span>{L('禁用', 'Disabled')}</span>
                    </label>
                  </div>
                  <CollapseImageDropField
                    label={L('图标', 'Icon')}
                    value={item.icon}
                    locale={locale}
                    kind="icon"
                    onChange={(next) => updateItem(idx, { icon: next || '' })}
                  />
                  <details className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                    <summary className="cursor-pointer text-[10px] text-slate-300">{L('图标样式', 'Icon Style')}</summary>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      <label className="block space-y-0.5">
                        <span className="block text-[9px] text-slate-400">{L('图标宽度', 'Icon Width')}</span>
                        <NumberInput
                          min={1}
                          value={Number(iconStyleVal('width', 70))}
                          onChange={(e) => {
                            const next = Number(e.target.value)
                            if (Number.isFinite(next)) updateIconStyle(idx, 'width', Math.max(1, next))
                          }}
                          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                      <label className="block space-y-0.5">
                        <span className="block text-[9px] text-slate-400">{L('图标高度', 'Icon Height')}</span>
                        <NumberInput
                          min={1}
                          value={Number(iconStyleVal('height', 28))}
                          onChange={(e) => {
                            const next = Number(e.target.value)
                            if (Number.isFinite(next)) updateIconStyle(idx, 'height', Math.max(1, next))
                          }}
                          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                      <label className="block space-y-0.5">
                        <span className="block text-[9px] text-slate-400">{L('圆角', 'Corner Radius')}</span>
                        <NumberInput
                          min={0}
                          value={Number(iconStyleVal('cornerRadius', 4))}
                          onChange={(e) => {
                            const next = Number(e.target.value)
                            if (Number.isFinite(next)) updateIconStyle(idx, 'cornerRadius', Math.max(0, next))
                          }}
                          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                      <DataBindingFontField
                        label={L('字体', 'Font')}
                        value={String(iconStyleVal('font', '14px arial, sans-serif'))}
                        locale={locale}
                        onChange={(next) => updateIconStyle(idx, 'font', next)}
                        className="col-span-2"
                      />
                      {renderColorField(
                        L('文本颜色', 'Text Color'),
                        iconStyleVal('color', '#ffffff'),
                        '#ffffff',
                        (next) => updateIconStyle(idx, 'color', next),
                      )}
                      {renderColorField(
                        L('背景', 'Background'),
                        iconStyleVal('background', '#5bb5f9'),
                        '#5bb5f9',
                        (next) => updateIconStyle(idx, 'background', next),
                      )}
                      <label className="col-span-2 block space-y-0.5">
                        <span className="block text-[9px] text-slate-400">{L('自定义绘制函数', 'Draw Function')}</span>
                        <input
                          value={String(iconStyleVal('draw', ''))}
                          onChange={(e) => updateIconStyle(idx, 'draw', e.target.value)}
                          placeholder="function(ctx, data, rect, view) { ... }"
                          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 font-mono text-[9px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                    </div>
                  </details>
                  <details className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                    <summary className="cursor-pointer text-[10px] text-slate-300">{L('选中样式', 'Selected Style')}</summary>
                    <div className="mt-1.5 space-y-1.5">
                      <CollapseImageDropField
                        label={L('选中图标', 'Selected Icon')}
                        value={String(selectStyleVal('icon', '') ?? '')}
                        locale={locale}
                        kind="icon"
                        onChange={(next) => updateSelectStyle(idx, 'icon', next || '')}
                      />
                      <label className="block space-y-0.5">
                        <span className="block text-[9px] text-slate-400">{L('选中缩放', 'Selected Scale')}</span>
                        <NumberInput
                          step={0.1}
                          value={Number(selectStyleVal('iconScale', 1.6))}
                          onChange={(e) => {
                            const next = Number(e.target.value)
                            if (Number.isFinite(next)) updateSelectStyle(idx, 'iconScale', Math.max(0.1, next))
                          }}
                          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                    </div>
                  </details>
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
