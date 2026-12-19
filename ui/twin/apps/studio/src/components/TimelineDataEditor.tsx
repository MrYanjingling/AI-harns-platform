import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { TimelineIconUpload } from '@/components/inspector/TimelineIconUpload'
import {
  DEFAULT_TIMELINE_CONNECT_LINE_STYLE,
  DEFAULT_TIMELINE_ICON_STYLE,
  DEFAULT_TIMELINE_ITEMS,
  DEFAULT_TIMELINE_LABEL_STYLE,
  DEFAULT_TIMELINE_TIME_LABEL_STYLE,
  GradientColorPicker,
  findTimelineActiveIndex,
  formatPaintDisplay,
  normalizeTimelineData,
  timelineItemsToStrings,
  type TimelineItem,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode
type StyleKey = 'labelStyle' | 'timeLabelStyle' | 'iconStyle' | 'connectLineStyle'
type StyleField =
  | { kind: 'color'; key: string; label: string; fallback: string }
  | { kind: 'text'; key: string; label: string; placeholder?: string }
  | { kind: 'number'; key: string; label: string; min?: number; max?: number; step?: number }
  | { kind: 'select'; key: string; label: string; options: Array<{ value: string; label: string }> }
  | { kind: 'icon'; key: string; label: string }

const STYLE_DEFS: Record<StyleKey, { label: string; defaults: Record<string, unknown>; fields: StyleField[] }> = {
  labelStyle: {
    label: '内容文本样式',
    defaults: DEFAULT_TIMELINE_LABEL_STYLE,
    fields: [
      { kind: 'color', key: 'color', label: '颜色', fallback: 'rgba(163,215,255,0.6)' },
      { kind: 'text', key: 'font', label: '字体', placeholder: '14px arial, sans-serif' },
      { kind: 'select', key: 'align', label: '水平对齐', options: [
        { value: 'left', label: '左对齐' },
        { value: 'center', label: '居中' },
        { value: 'right', label: '右对齐' },
      ] },
      { kind: 'select', key: 'vAlign', label: '垂直对齐', options: [
        { value: 'top', label: '顶部' },
        { value: 'middle', label: '垂直居中' },
        { value: 'bottom', label: '底部' },
      ] },
      { kind: 'number', key: 'offsetX', label: '水平偏移' },
      { kind: 'number', key: 'offsetY', label: '垂直偏移' },
      { kind: 'number', key: 'lineHeight', label: '行高', min: 0 },
    ],
  },
  timeLabelStyle: {
    label: '时间文本样式',
    defaults: DEFAULT_TIMELINE_TIME_LABEL_STYLE,
    fields: [
      { kind: 'color', key: 'color', label: '颜色', fallback: '#5bb5f9' },
      { kind: 'text', key: 'font', label: '字体', placeholder: '14px arial, sans-serif' },
      { kind: 'text', key: 'formatter', label: '格式化', placeholder: 'HH:mm:ss' },
      { kind: 'select', key: 'align', label: '水平对齐', options: [
        { value: 'left', label: '左对齐' },
        { value: 'center', label: '居中' },
        { value: 'right', label: '右对齐' },
      ] },
      { kind: 'select', key: 'vAlign', label: '垂直对齐', options: [
        { value: 'top', label: '顶部' },
        { value: 'middle', label: '垂直居中' },
        { value: 'bottom', label: '底部' },
      ] },
      { kind: 'number', key: 'offsetX', label: '水平偏移' },
      { kind: 'number', key: 'offsetY', label: '垂直偏移' },
    ],
  },
  iconStyle: {
    label: '图标样式',
    defaults: DEFAULT_TIMELINE_ICON_STYLE,
    fields: [
      { kind: 'icon', key: 'icon', label: '图标' },
      { kind: 'number', key: 'width', label: '宽度', min: 0 },
      { kind: 'number', key: 'height', label: '高度', min: 0 },
    ],
  },
  connectLineStyle: {
    label: '连接线样式',
    defaults: DEFAULT_TIMELINE_CONNECT_LINE_STYLE,
    fields: [
      { kind: 'color', key: 'color', label: '颜色', fallback: 'rgba(91,181,249,0.2)' },
      { kind: 'number', key: 'width', label: '宽度', min: 0 },
    ],
  },
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

export function TimelineDataEditor({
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
  const rawItems = wc.items ?? wc.dataModel
  const items = rawItems === undefined
    ? normalizeTimelineData(undefined, DEFAULT_TIMELINE_ITEMS)
    : normalizeTimelineData(rawItems, [])
  const activeIndex = findTimelineActiveIndex(items, node.selectedOption)
  const [openProps, setOpenProps] = useState<number | null>(null)
  const [collapsedStyles, setCollapsedStyles] = useState<Record<string, boolean>>({})

  const saveItems = (nextItems: TimelineItem[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        items: timelineItemsToStrings(nextItems),
      },
    })
  }

  const patchItem = (idx: number, patch: Partial<TimelineItem>, extra: Partial<Node2D> = {}) => {
    const prev = items[idx]
    if (!prev) return
    const nextItem: TimelineItem = { ...prev, ...patch }
    if (patch.displayName !== undefined) nextItem.displayName = String(patch.displayName)
    if (patch.time !== undefined) nextItem.time = String(patch.time)
    const nextItems = items.map((it, i) => (i === idx ? nextItem : it))
    saveItems(nextItems, extra)
  }

  const updateItem = (idx: number, patch: Record<string, unknown>) => {
    const prev = items[idx]
    if (!prev) return
    const nextItem = { ...prev, ...patch } as TimelineItem
    if (patch.displayName !== undefined) nextItem.displayName = String(patch.displayName)
    const nextItems = items.map((it, i) => (i === idx ? nextItem : it))
    const isActive = idx === activeIndex
    saveItems(
      nextItems,
      isActive && patch.displayName !== undefined ? { selectedOption: nextItem.displayName } : {},
    )
  }

  const updateStyleField = (idx: number, styleKey: StyleKey, fieldKey: string, value: unknown) => {
    const prev = items[idx]
    if (!prev) return
    const style = { ...asRecord(prev[styleKey]) }
    if (value === '' || value === undefined) delete style[fieldKey]
    else style[fieldKey] = value
    patchItem(idx, { [styleKey]: Object.keys(style).length > 0 ? style : undefined } as Partial<TimelineItem>)
  }

  const toggleStyle = (key: string) =>
    setCollapsedStyles((prev) => ({ ...prev, [key]: !prev[key] }))

  const renderStyleField = (idx: number, styleKey: StyleKey, field: StyleField, style: Record<string, unknown>) => {
    const value = style[field.key]
    if (field.kind === 'color') {
      const raw = typeof value === 'string' && value ? value : field.fallback
      return (
        <div key={field.key} className="col-span-2 space-y-1">
          <span className="block break-words text-[10px] leading-3 text-slate-300" title={L(field.label, field.key)}>{L(field.label, field.key)}</span>
          <div className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-slate-500" title={formatPaintDisplay(raw, field.fallback, locale)}>
              {formatPaintDisplay(raw, field.fallback, locale)}
            </span>
            <GradientColorPicker
              value={raw}
              fallback={field.fallback}
              allowGradient
              onChange={(next) => updateStyleField(idx, styleKey, field.key, next)}
              className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </div>
        </div>
      )
    }
    if (field.kind === 'select') {
      return (
        <label key={field.key} className="block min-w-0 space-y-0.5">
          <span className="block break-words text-[9px] leading-3 text-slate-500" title={L(field.label, field.key)}>{L(field.label, field.key)}</span>
          <select
            value={String(value ?? field.options[0]?.value ?? '')}
            onChange={(e) => updateStyleField(idx, styleKey, field.key, e.target.value)}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
          >
            {field.options.map((o) => <option key={o.value} value={o.value}>{L(o.label, o.value)}</option>)}
          </select>
        </label>
      )
    }
    if (field.kind === 'number') {
      return (
        <label key={field.key} className="block min-w-0 space-y-0.5">
          <span className="block break-words text-[9px] leading-3 text-slate-500" title={L(field.label, field.key)}>{L(field.label, field.key)}</span>
          <DraftNumberInput
            value={Number(value ?? 0)}
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            onValueChange={(v) => updateStyleField(idx, styleKey, field.key, v)}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }
    if (field.kind === 'icon') {
      return (
        <div key={field.key} className="col-span-2">
          <TimelineIconUpload
            label={L(field.label, field.key)}
            value={typeof value === 'string' ? value : ''}
            locale={locale}
            kind="icon"
            showDefaultClock={styleKey === 'iconStyle'}
            onChange={(next) => updateStyleField(idx, styleKey, field.key, next)}
          />
        </div>
      )
    }
    return (
      <label key={field.key} className="col-span-2 block space-y-0.5">
        <span className="block break-words text-[9px] leading-3 text-slate-500" title={L(field.label, field.key)}>{L(field.label, field.key)}</span>
        <input
          value={typeof value === 'string' ? value : ''}
          placeholder={field.placeholder}
          onChange={(e) => updateStyleField(idx, styleKey, field.key, e.target.value)}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
        />
      </label>
    )
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`时间节点（共 ${items.length} 项）`, `Timeline Nodes (${items.length})`)}</span>
        <button
          type="button"
          onClick={() => saveItems([...items, { displayName: `Content${items.length + 1}`, time: `Time${items.length + 1}` }])}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('节点', 'Node')}
        </button>
      </div>
      {items.length === 0 ? (
        <div className="rounded border border-dashed border-slate-800 py-1.5 text-center text-[10px] text-slate-500">{L('空', 'Empty')}</div>
      ) : (
        <div className="space-y-1">
          {items.map((item, idx) => {
            const isActive = idx === activeIndex
            const propsOpen = openProps === idx
            const propertyPath = `dataModel[${idx}]`
            return (
              <div key={`${idx}-${item.displayName}-${item.time}`} className="space-y-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={isActive ? L('当前选中', 'Selected') : L('设为选中', 'Select')}
                    onClick={() => onChange({ selectedOption: item.displayName })}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                      isActive
                        ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                        : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                    }`}
                  >
                    {isActive ? '●' : ''}
                  </button>
                  <input
                    value={item.time}
                    placeholder={L('时间', 'Time')}
                    onChange={(e) => updateItem(idx, { time: e.target.value })}
                    className="w-14 shrink-0 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-[10px] text-sky-200"
                  />
                  {renderBind(`${propertyPath}.time`, L('时间', 'Time'), 'string', item.time)}
                  <input
                    value={item.displayName}
                    placeholder={L('内容', 'Content')}
                    onChange={(e) => updateItem(idx, { displayName: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                  />
                  {renderBind(`${propertyPath}.displayName`, L('内容', 'Content'), 'string', item.displayName)}
                  <button
                    type="button"
                    title={L('删除', 'Delete')}
                    onClick={() => {
                      const nextItems = items.filter((_, i) => i !== idx)
                      const nextSelected = isActive
                        ? nextItems[Math.min(idx, nextItems.length - 1)]?.displayName ?? ''
                        : node.selectedOption
                      if (openProps === idx) setOpenProps(null)
                      else if (openProps !== null && openProps > idx) setOpenProps(openProps - 1)
                      saveItems(nextItems, { selectedOption: nextSelected })
                    }}
                    className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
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
                  <div className="ml-5 space-y-2 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                    <TimelineIconUpload
                      label={L('图标', 'Icon')}
                      value={item.icon ?? ''}
                      locale={locale}
                      kind="icon"
                      onChange={(next) => updateItem(idx, { icon: next || undefined })}
                    />
                    {(Object.keys(STYLE_DEFS) as StyleKey[]).map((styleKey) => {
                      const def = STYLE_DEFS[styleKey]
                      const style = { ...def.defaults, ...asRecord(item[styleKey]) }
                      const styleId = `${idx}-${styleKey}`
                      const collapsed = Boolean(collapsedStyles[styleId])
                      return (
                        <div key={styleKey} className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                          <button
                            type="button"
                            onClick={() => toggleStyle(styleId)}
                            className="flex w-full items-center gap-1 text-left text-[10px] text-slate-300"
                          >
                            {collapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
                            <span>{L(def.label, styleKey)}</span>
                          </button>
                          {collapsed ? null : (
                            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                              {def.fields.map((field) => renderStyleField(idx, styleKey, field, style))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
