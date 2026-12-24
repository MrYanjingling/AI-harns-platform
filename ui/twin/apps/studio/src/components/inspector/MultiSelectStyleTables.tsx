import { useState } from 'react'
import type { Node2D } from '@twin-studio/schema'
import { Bold, Italic } from 'lucide-react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { DropdownOptionsDialog, DropdownOptionsTrigger } from '@/components/inspector/DropdownOptionsDialog'
import { buildSelectDropdownOptionTabs } from '@/components/inspector/SelectStyleTables'
import { ColorArrayField, DashPatternField } from '@/components/inspector/ArrayEditorFields'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import {
  DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES,
  GradientColorPicker,
  formatPaintDisplay,
  resolveDropdownProperties,
} from '@twin-studio/engine-2d'

function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}
function listNum(value: unknown, fallback: number[]): number[] {
  if (Array.isArray(value)) {
    const arr = value.map(Number).filter(Number.isFinite)
    if (arr.length) return arr
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value]
  if (typeof value === 'string') {
    const arr = value.split(/[,，\s]+/).map(Number).filter(Number.isFinite)
    if (arr.length) return arr
  }
  return fallback
}
function parseFont(raw: unknown, fallback = '14px arial, sans-serif') {
  const text = str(raw, fallback)
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(text)
  return {
    fontSize: match ? Number(match[1]) || 14 : 14,
    fontFamily: match ? match[2]!.trim() : text || 'arial, sans-serif',
    bold: /bold/.test(text),
    italic: /italic/.test(text),
  }
}
function buildFont(parts: { fontSize: number; fontFamily: string; bold: boolean; italic: boolean }) {
  return `${parts.italic ? 'italic ' : ''}${parts.bold ? 'bold ' : ''}${parts.fontSize}px ${parts.fontFamily}`
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{children}</div>
}
function NumberRow({ label, value, min, max, step, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={label}>{label}</span>
      <DraftNumberInput value={value} min={min} max={max} step={step ?? 1} onValueChange={onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
    </label>
  )
}
function BoolRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="accent-sky-500" />
      <span>{label}</span>
    </label>
  )
}
function SelectRow({ label, value, options, onChange }: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={label}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}
function ColorRow({ label, value, fallback, locale, onChange }: { label: string; value: string; fallback: string; locale: string; onChange: (v: string) => void }) {
  const raw = value || fallback
  const display = formatPaintDisplay(raw, fallback, locale)
  return (
    <div className="space-y-1.5">
      <span className="block break-words text-[10px] leading-3 text-slate-300" title={label}>{label}</span>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 break-all text-left font-mono text-[9px] text-slate-500" title={display}>{display}</span>
        <GradientColorPicker value={raw} fallback={fallback} allowGradient onChange={onChange}
          className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent" />
      </div>
    </div>
  )
}
function TextRow({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={label}>{label}</span>
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
    </label>
  )
}
function FontRow({ label, value, locale, onChange }: { label: string; value: string; locale: string; onChange: (v: string) => void }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const parts = parseFont(value)
  const update = (patch: Partial<typeof parts>) => onChange(buildFont({ ...parts, ...patch }))
  return (
    <div className="space-y-1">
      <span className="block break-words text-[10px] leading-3 text-slate-300" title={label}>{label}</span>
      <FontFamilySelect
        value={parts.fontFamily}
        onChange={(value) => update({ fontFamily: value })}
        locale={locale}
      />
      <div className="flex items-center gap-1.5">
        <button type="button" title={L('加粗', 'Bold')} aria-label={L('加粗', 'Bold')} aria-pressed={parts.bold} onClick={() => update({ bold: !parts.bold })}
          className={`flex h-6 w-7 shrink-0 items-center justify-center rounded border ${parts.bold ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300'}`}>
          <Bold className="size-3.5" />
        </button>
        <button type="button" title={L('倾斜', 'Italic')} aria-label={L('倾斜', 'Italic')} aria-pressed={parts.italic} onClick={() => update({ italic: !parts.italic })}
          className={`flex h-6 w-7 shrink-0 items-center justify-center rounded border ${parts.italic ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300'}`}>
          <Italic className="size-3.5" />
        </button>
        <input type="range" min={6} max={96} step={1} value={parts.fontSize} title={L('字号', 'Font Size')}
          onChange={(e) => update({ fontSize: Number(e.target.value) })} className="min-w-0 flex-1 accent-sky-500" />
        <span className="w-8 text-right text-[10px] text-sky-300">{parts.fontSize}px</span>
      </div>
    </div>
  )
}

export function MultiSelectStyleTables({ node, onChange, locale = 'zh-CN', part = 'all' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; part?: 'all' | 'style' | 'dropdown' }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = node.widgetConfig ?? {}
  const item = record(wc.itemStyle)
  const itemLabel = record(item.labelStyle)
  const itemBorder = record(item.borderStyle)
  const itemClose = record(item.closeIconStyle)
  const ddIcon = record(wc.dropdownIconStyle)
  const dd = record(wc.dropdownProperties)
  const ddCheck = record(dd.checkIconStyle)
  const ddLabel = record(dd.labelStyle)
  const ddHover = record(dd.hoverStyle)
  const ddSelect = record(dd.selectStyle)
  const ddDisabled = record(dd.disabledStyle)
  const ddIconStyle = record(dd.iconStyle)
  const ddBadge = record(dd.badgeStyle)
  const ddSeparator = record(dd.separatorStyle)
  const ddTitle = record(dd.titleStyle)
  const ddEmpty = record(dd.emptyStyle)
  const ddDrag = record(dd.rowDragStyle)
  const ddScroll = record(dd.scrollbarStyle)
  const ddTransition = record(dd.transition)
  const patchConfig = (patch: Partial<NonNullable<Node2D['widgetConfig']>>) => onChange({ widgetConfig: { ...wc, ...patch } })
  const patchItem = (patch: Record<string, unknown>) => patchConfig({ itemStyle: { ...item, ...patch } })
  const patchItemNested = (key: string, patch: Record<string, unknown>) => patchItem({ [key]: { ...record(item[key]), ...patch } })
  const patchDd = (patch: Record<string, unknown>) => patchConfig({ dropdownProperties: { ...dd, ...patch } })
  const patchDdNested = (key: string, patch: Record<string, unknown>) => patchDd({ [key]: { ...record(dd[key]), ...patch } })
  const patchDdIcon = (patch: Record<string, unknown>) => patchConfig({ dropdownIconStyle: { ...ddIcon, ...patch } })

  const cursorOptions = (first: string) => {
    const all = [
      { value: 'pointer', label: L('手型', 'Pointer') },
      { value: 'text', label: L('文本', 'Text') },
      { value: 'default', label: L('默认', 'Default') },
      { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
    ]
    return [...all.filter((o) => o.value === first), ...all.filter((o) => o.value !== first)]
  }
  const alignOptions = [
    { value: 'left', label: L('左对齐', 'Left') },
    { value: 'center', label: L('居中', 'Center') },
    { value: 'right', label: L('右对齐', 'Right') },
  ]
  const placementOptions = [
    { value: 'top', label: L('上方', 'Top') },
    { value: 'right', label: L('右侧', 'Right') },
    { value: 'bottom', label: L('下方', 'Bottom') },
    { value: 'left', label: L('左侧', 'Left') },
    { value: 'topLeft', label: L('左上', 'Top Left') },
    { value: 'topRight', label: L('右上', 'Top Right') },
    { value: 'rightTop', label: L('右顶', 'Right Top') },
    { value: 'rightBottom', label: L('右底', 'Right Bottom') },
    { value: 'bottomRight', label: L('右下', 'Bottom Right') },
    { value: 'bottomLeft', label: L('左下', 'Bottom Left') },
    { value: 'leftBottom', label: L('左底', 'Left Bottom') },
    { value: 'leftTop', label: L('左顶', 'Left Top') },
  ]

  return (
    <div className="space-y-2">
      {part !== 'dropdown' ? (
        <>
      <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('颜色', 'Color')} value={str(node.stroke, '')} fallback="rgba(91,181,249,0.2)" locale={locale} onChange={(v) => onChange({ stroke: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(node.strokeWidth, 1)} min={0} step={0.5} onChange={(v) => onChange({ strokeWidth: v })} /></Row>
            <Row><NumberRow label={L('圆角', 'Corner Radius')} value={num(node.cornerRadius, 3)} min={0} onChange={(v) => onChange({ cornerRadius: v })} /></Row>
            <Row><NumberRow label={L('虚线偏移', 'Dash Offset')} value={num(wc.borderDashOffset, 0)} onChange={(v) => patchConfig({ borderDashOffset: v })} /></Row>
          </div>
          <DashPatternField
            label={L('虚线样式', 'Dash Pattern')}
            value={Array.isArray(node.borderDashPattern) ? node.borderDashPattern : []}
            locale={locale}
            placeholder={L('无', 'None')}
            onChange={(next) => onChange({ borderDashPattern: next.length > 0 ? next : undefined })}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <Row><SelectRow label={L('线帽', 'Line Cap')} value={str(wc.borderCapStyle, 'butt')} options={[{ value: 'butt', label: 'butt' }, { value: 'round', label: 'round' }, { value: 'square', label: 'square' }]} onChange={(v) => patchConfig({ borderCapStyle: v as any })} /></Row>
            <Row><SelectRow label={L('交汇', 'Line Join')} value={str(wc.borderJoinStyle, 'round')} options={[{ value: 'miter', label: 'miter' }, { value: 'round', label: 'round' }, { value: 'bevel', label: 'bevel' }]} onChange={(v) => patchConfig({ borderJoinStyle: v as any })} /></Row>
          </div>
          <Row><BoolRow label={L('简易模式', 'Simple Mode')} value={Boolean(wc.inputBorderSimpleMode)} onChange={(v) => patchConfig({ inputBorderSimpleMode: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选项样式', 'Option Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('横向间距', 'Horizontal Gap')} value={num(item.hGap, 6)} min={0} onChange={(v) => patchItem({ hGap: v })} /></Row>
            <Row><NumberRow label={L('纵向间距', 'Vertical Gap')} value={num(item.vGap, 4)} min={0} onChange={(v) => patchItem({ vGap: v })} /></Row>
            <Row><NumberRow label={L('内边距', 'Padding')} value={num(listNum(item.padding, [6])[0], 6)} min={0} onChange={(v) => patchItem({ padding: v })} /></Row>
          </div>
          <Row><ColorRow label={L('背景', 'Background')} value={str(item.background, '')} fallback="linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)" locale={locale} onChange={(v) => patchItem({ background: v })} /></Row>
          <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(itemLabel.color, '')} fallback="rgb(255,255,255)" locale={locale} onChange={(v) => patchItemNested('labelStyle', { color: v })} /></Row>
              <Row><FontRow label={L('字体', 'Font')} value={str(itemLabel.font, '14px arial, sans-serif')} locale={locale} onChange={(v) => patchItemNested('labelStyle', { font: v })} /></Row>
              <Row><SelectRow label={L('对齐方式', 'Alignment')} value={str(itemLabel.align, 'left')} options={alignOptions} onChange={(v) => patchItemNested('labelStyle', { align: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('边框样式', 'Border Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(itemBorder.color, '')} fallback="rgba(91,181,249,0.2)" locale={locale} onChange={(v) => patchItemNested('borderStyle', { color: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('边框宽度', 'Border Width')} value={num(itemBorder.width, 1)} min={0} step={0.5} onChange={(v) => patchItemNested('borderStyle', { width: v })} /></Row>
                <Row><NumberRow label={L('圆角', 'Corner Radius')} value={num(listNum(itemBorder.cornerRadius, [3])[0], 3)} min={0} onChange={(v) => patchItemNested('borderStyle', { cornerRadius: [v] })} /></Row>
                <Row><NumberRow label={L('虚线偏移', 'Dash Offset')} value={num(itemBorder.dashOffset, 0)} onChange={(v) => patchItemNested('borderStyle', { dashOffset: v })} /></Row>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><SelectRow label={L('线帽', 'Cap')} value={str(itemBorder.cap, 'butt')} options={[{ value: 'butt', label: 'butt' }, { value: 'round', label: 'round' }, { value: 'square', label: 'square' }]} onChange={(v) => patchItemNested('borderStyle', { cap: v })} /></Row>
                <Row><SelectRow label={L('交汇', 'Join')} value={str(itemBorder.join, 'round')} options={[{ value: 'miter', label: 'miter' }, { value: 'round', label: 'round' }, { value: 'bevel', label: 'bevel' }]} onChange={(v) => patchItemNested('borderStyle', { join: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('关闭图标样式', 'Close Icon Style')} defaultOpen={false}>
            <div className="space-y-2">
              <CollapseImageDropField label={L('图标', 'Icon')} value={str(itemClose.icon, '')} locale={locale} kind="icon" onChange={(v) => patchItemNested('closeIconStyle', { icon: v })} />
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('宽度', 'Width')} value={num(itemClose.width, 12)} min={4} onChange={(v) => patchItemNested('closeIconStyle', { width: v })} /></Row>
                <Row><NumberRow label={L('高度', 'Height')} value={num(itemClose.height, 12)} min={4} onChange={(v) => patchItemNested('closeIconStyle', { height: v })} /></Row>
                <Row><NumberRow label={L('图标文字间距', 'Icon Label Gap')} value={num(itemClose.iconLabelGap, 6)} min={0} onChange={(v) => patchItemNested('closeIconStyle', { iconLabelGap: v })} /></Row>
              </div>
              <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(itemClose.cursor, 'pointer')} options={cursorOptions('pointer')} onChange={(v) => patchItemNested('closeIconStyle', { cursor: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('下拉图标样式', 'Dropdown Icon Style')} defaultOpen={false}>
        <div className="space-y-2">
          <CollapseImageDropField label={L('图标', 'Icon')} value={str(ddIcon.icon, '')} locale={locale} kind="icon" onChange={(v) => patchDdIcon({ icon: v })} />
          <Row><ColorRow label={L('颜色', 'Color')} value={str(ddIcon.color, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDdIcon({ color: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(ddIcon.width, 12)} min={4} onChange={(v) => patchDdIcon({ width: v })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(ddIcon.height, 12)} min={4} onChange={(v) => patchDdIcon({ height: v })} /></Row>
            <Row><NumberRow label={L('右间距', 'Right Gap')} value={num(ddIcon.rightGap, 8)} min={0} onChange={(v) => patchDdIcon({ rightGap: v })} /></Row>
          </div>
          <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(ddIcon.cursor, 'pointer')} options={cursorOptions('pointer')} onChange={(v) => patchDdIcon({ cursor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(wc.hoverBorderColor, '')} fallback="rgba(91,181,249,0.6)" locale={locale} onChange={(v) => patchConfig({ hoverBorderColor: v })} /></Row>
          <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(wc.hoverCursor, 'pointer')} options={cursorOptions('pointer')} onChange={(v) => patchConfig({ hoverCursor: v as any })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(wc.focusBorderColor, '')} fallback="rgba(91,181,249,0.6)" locale={locale} onChange={(v) => patchConfig({ focusBorderColor: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(wc.focusBgColor, '')} fallback="rgba(99,164,255,0.20)" locale={locale} onChange={(v) => patchConfig({ focusBgColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('告警样式', 'Warning Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(wc.warnBorderColor, '')} fallback="rgb(255,120,80)" locale={locale} onChange={(v) => patchConfig({ warnBorderColor: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(wc.warnBgColor, '')} fallback="rgba(255,190,184,0.08)" locale={locale} onChange={(v) => patchConfig({ warnBgColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(wc.disabledBorderColor, '')} fallback="rgba(120,128,136,0.2)" locale={locale} onChange={(v) => patchConfig({ disabledBorderColor: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(wc.disabledBgColor, '')} fallback="linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)" locale={locale} onChange={(v) => patchConfig({ disabledBgColor: v })} /></Row>
          <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(wc.disabledTextColor, '')} fallback="rgba(120,128,136,0.6)" locale={locale} onChange={(v) => patchConfig({ disabledTextColor: v })} /></Row>
          <Row><ColorRow label={L('选项背景', 'Item Background')} value={str(wc.disabledItemBackground, '')} fallback="linear-gradient(180deg, rgb(184,79,79) 0%, rgb(140,36,36) 100%)" locale={locale} onChange={(v) => patchConfig({ disabledItemBackground: v })} /></Row>
          <Row><ColorRow label={L('下拉图标颜色', 'Dropdown Icon Color')} value={str(wc.disabledDropdownIconColor, '')} fallback="rgba(145,175,255,0.30)" locale={locale} onChange={(v) => patchConfig({ disabledDropdownIconColor: v })} /></Row>
          <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(wc.disabledCursor, 'not-allowed')} options={cursorOptions('not-allowed')} onChange={(v) => patchConfig({ disabledCursor: v as any })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('气泡弹窗样式', 'Popover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><SelectRow label={L('触发方式', 'Trigger')} value={str(wc.inputPopoverTrigger, 'hover')} options={[{ value: '', label: L('无', 'None') }, { value: 'hover', label: L('悬浮', 'Hover') }, { value: 'focus', label: L('聚焦', 'Focus') }, { value: 'click', label: L('点击', 'Click') }]} onChange={(v) => patchConfig({ inputPopoverTrigger: v as any })} /></Row>
          <CollapseImageDropField label={L('图片', 'Image')} value={str(wc.inputPopoverImage, '')} locale={locale} kind="image" onChange={(v) => patchConfig({ inputPopoverImage: v })} />
          <Row><SelectRow label={L('位置', 'Placement')} value={str(wc.inputPopoverPlacement, 'top')} options={placementOptions} onChange={(v) => patchConfig({ inputPopoverPlacement: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('距离', 'Distance')} value={num(wc.inputPopoverDistance, 6)} min={0} onChange={(v) => patchConfig({ inputPopoverDistance: v })} /></Row>
            <Row><NumberRow label={L('宽度', 'Width')} value={num(wc.inputPopoverWidth, 0)} min={0} onChange={(v) => patchConfig({ inputPopoverWidth: v })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(wc.inputPopoverHeight, 0)} min={0} onChange={(v) => patchConfig({ inputPopoverHeight: v })} /></Row>
          </div>
          <Row><BoolRow label={L('延迟隐藏', 'Hide Later')} value={wc.inputPopoverHideLater !== false} onChange={(v) => patchConfig({ inputPopoverHideLater: v })} /></Row>
          <Row><TextRow label={L('文案', 'Text')} value={str(wc.popoverText, '')} placeholder={L('输入气泡提示文案…', 'Enter popover text…')} onChange={(v) => patchConfig({ popoverText: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(wc.popoverBgColor, '')} fallback="#1e293b" locale={locale} onChange={(v) => patchConfig({ popoverBgColor: v })} /></Row>
          <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(wc.popoverTextColor, '')} fallback="#e2e8f0" locale={locale} onChange={(v) => patchConfig({ popoverTextColor: v })} /></Row>
          <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(wc.popoverBorderColor, '')} fallback="#38bdf8" locale={locale} onChange={(v) => patchConfig({ popoverBorderColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
            <BoolRow label={L('可滚动', 'Scrollable')} value={wc.scrollable !== false} onChange={(v) => patchConfig({ scrollable: v })} />
            <BoolRow label={L('可拖拽平移', 'Pannable')} value={wc.pannable !== false} onChange={(v) => patchConfig({ pannable: v })} />
            <BoolRow label={L('宽度绝对值', 'Absolute Width')} value={Boolean(wc.scrollbarWidthAbsolute)} onChange={(v) => patchConfig({ scrollbarWidthAbsolute: v })} />
            <BoolRow label={L('自动隐藏', 'Auto Hide')} value={Boolean(wc.autoHideScrollbar)} onChange={(v) => patchConfig({ autoHideScrollbar: v })} />
            <BoolRow label={L('惯性滚动', 'Momentum Scroll')} value={wc.momentumScroll !== false} onChange={(v) => patchConfig({ momentumScroll: v })} />
            <BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={Boolean(wc.stopPropagation)} onChange={(v) => patchConfig({ stopPropagation: v })} />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={str(wc.scrollbarColor, '')} fallback="rgba(255,255,255,0.1)" locale={locale} onChange={(v) => patchConfig({ scrollbarColor: v })} /></Row>
            <Row><ColorRow label={L('轨道颜色', 'Track Color')} value={str(wc.scrollbarTrackColor, '')} fallback="transparent" locale={locale} onChange={(v) => patchConfig({ scrollbarTrackColor: v })} /></Row>
            <Row><NumberRow label={L('滚动条宽度', 'Scrollbar Width')} value={num(wc.scrollbarWidth, 4)} min={0} onChange={(v) => patchConfig({ scrollbarWidth: v })} /></Row>
            <Row><NumberRow label={L('滚动条间距', 'Scrollbar Gap')} value={num(wc.scrollbarGap, 0)} min={0} onChange={(v) => patchConfig({ scrollbarGap: v })} /></Row>
            <Row><NumberRow label={L('交互尺寸', 'Interactive Size')} value={num(wc.scrollbarInteractiveSize, 6)} min={0} onChange={(v) => patchConfig({ scrollbarInteractiveSize: v })} /></Row>
            <Row><NumberRow label={L('滚动速度', 'Scroll Speed')} value={num(wc.scrollSpeed, 1)} min={0} step={0.1} onChange={(v) => patchConfig({ scrollSpeed: v })} /></Row>
            <Row><NumberRow label={L('轨道圆角', 'Track Corner Radius')} value={num(wc.scrollbarTrackCornerRadius, 0)} min={0} onChange={(v) => patchConfig({ scrollbarTrackCornerRadius: v })} /></Row>
            <Row><NumberRow label={L('轨道延伸', 'Track Extend Size')} value={num(wc.scrollbarTrackExtendSize, 0)} min={0} onChange={(v) => patchConfig({ scrollbarTrackExtendSize: v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('前缀样式', 'Prefix Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TextRow label={L('文本', 'Text')} value={str(wc.prefixText, '')} placeholder={L('前缀文本', 'Prefix text')} onChange={(v) => patchConfig({ prefixText: v })} /></Row>
          <Row><FontRow label={L('字体', 'Font')} value={`${str(wc.prefixFontWeight, 'normal') === 'bold' ? 'bold ' : ''}${str(wc.prefixFontStyle, 'normal') === 'italic' ? 'italic ' : ''}${num(wc.prefixFontSize, 12)}px ${str(wc.prefixFontFamily, 'sans-serif, Arial')}`} locale={locale} onChange={(v) => {
            const p = parseFont(v)
            patchConfig({ prefixFontFamily: p.fontFamily, prefixFontSize: p.fontSize, prefixFontWeight: p.bold ? 'bold' : 'normal', prefixFontStyle: p.italic ? 'italic' : 'normal' })
          }} /></Row>
          <Row><ColorRow label={L('文字颜色', 'Text Color')} value={str(wc.prefixColor, '')} fallback="rgb(0,0,0)" locale={locale} onChange={(v) => patchConfig({ prefixColor: v })} /></Row>
          <Row><ColorRow label={L('文本背景', 'Text Background')} value={str(wc.prefixTextBgColor, '')} fallback="rgb(247,247,247)" locale={locale} onChange={(v) => patchConfig({ prefixTextBgColor: v })} /></Row>
          <CollapseImageDropField label={L('图标', 'Icon')} value={str(wc.inputPrefixIcon, '')} locale={locale} kind="icon" onChange={(v) => patchConfig({ inputPrefixIcon: v })} />
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('文本左间距', 'Text Left Gap')} value={num(wc.prefixTextLeftGap, 6)} min={0} onChange={(v) => patchConfig({ prefixTextLeftGap: v })} /></Row>
            <Row><NumberRow label={L('文本右间距', 'Text Right Gap')} value={num(wc.prefixTextRightGap, 6)} min={0} onChange={(v) => patchConfig({ prefixTextRightGap: v })} /></Row>
            <Row><NumberRow label={L('图标宽度', 'Icon Width')} value={num(wc.prefixIconWidth, 12)} min={0} onChange={(v) => patchConfig({ prefixIconWidth: v })} /></Row>
            <Row><NumberRow label={L('图标高度', 'Icon Height')} value={num(wc.prefixIconHeight, 12)} min={0} onChange={(v) => patchConfig({ prefixIconHeight: v })} /></Row>
            <Row><NumberRow label={L('图标左间距', 'Icon Left Gap')} value={num(wc.prefixIconLeftGap, 6)} min={0} onChange={(v) => patchConfig({ prefixIconLeftGap: v })} /></Row>
            <Row><NumberRow label={L('图标右间距', 'Icon Right Gap')} value={num(wc.prefixIconRightGap, 6)} min={0} onChange={(v) => patchConfig({ prefixIconRightGap: v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>

        </>
      ) : null}
      {part !== 'style' ? (
        <>
      <CollapsibleInspectorGroup title={L('下拉选项', 'Drop-down Options')} defaultOpen={false}>
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('弹框样式', 'Box Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <Row><SelectRow label={L('对齐方式', 'Alignment')} value={str(dd['box.align'], 'left')} options={alignOptions} onChange={(v) => patchDd({ 'box.align': v })} /></Row>
                <Row><NumberRow label={L('边框宽度', 'Border Width')} value={num(dd['box.borderWidth'], 1)} min={0} onChange={(v) => patchDd({ 'box.borderWidth': v })} /></Row>
                <Row><NumberRow label={L('圆角半径', 'Corner Radius')} value={num(dd['box.cornerRadius'], 4)} min={0} onChange={(v) => patchDd({ 'box.cornerRadius': v })} /></Row>
                <Row><NumberRow label={L('最小高度', 'Min Height')} value={num(dd['box.minHeight'], 101)} min={0} onChange={(v) => patchDd({ 'box.minHeight': v })} /></Row>
                <Row><NumberRow label={L('最大高度', 'Max Height')} value={num(dd['box.maxHeight'], 360)} min={1} onChange={(v) => patchDd({ 'box.maxHeight': v })} /></Row>
              </div>
              <Row><ColorRow label={L('背景', 'Background')} value={str(dd['box.background'], '')} fallback="linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)" locale={locale} onChange={(v) => patchDd({ 'box.background': v })} /></Row>
              <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(dd['box.borderColor'], '')} fallback="rgba(91,181,249,0.2)" locale={locale} onChange={(v) => patchDd({ 'box.borderColor': v })} /></Row>
              <Row><BoolRow label={L('阴影', 'Shadow')} value={dd['box.shadow'] !== false} onChange={(v) => patchDd({ 'box.shadow': v })} /></Row>
              <Row><ColorRow label={L('阴影颜色', 'Shadow Color')} value={str(dd['box.shadowColor'], '')} fallback="rgba(9,18,41,0.80)" locale={locale} onChange={(v) => patchDd({ 'box.shadowColor': v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('阴影模糊', 'Shadow Blur')} value={num(dd['box.shadowBlur'], 12)} min={0} onChange={(v) => patchDd({ 'box.shadowBlur': v })} /></Row>
                <Row><NumberRow label={L('阴影横偏移', 'Shadow Offset X')} value={num(dd['box.shadowOffsetX'], 0)} onChange={(v) => patchDd({ 'box.shadowOffsetX': v })} /></Row>
                <Row><NumberRow label={L('阴影纵偏移', 'Shadow Offset Y')} value={num(dd['box.shadowOffsetY'], 4)} onChange={(v) => patchDd({ 'box.shadowOffsetY': v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('行样式', 'Row Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><NumberRow label={L('行高', 'Row Height')} value={num(dd.rowHeight, 36)} min={12} onChange={(v) => patchDd({ rowHeight: v })} /></Row>
              <Row><TextRow label={L('行内边距', 'Row Padding')} value={listNum(dd.rowPadding, [0, 20]).join(', ')} placeholder="0, 20" onChange={(v) => patchDd({ rowPadding: listNum(v, [0, 20]) })} /></Row>
              <ColorArrayField label={L('行背景样式', 'Row Background Style')} value={Array.isArray(dd.rowBackgroundPattern) ? dd.rowBackgroundPattern.map((x: unknown) => String(x ?? '')).filter(Boolean) : []} locale={locale} placeholder={L('暂无颜色', 'No Color')} onChange={(next) => patchDd({ rowBackgroundPattern: next })} />
              <div className="grid grid-cols-2 gap-1.5">
                <Row><BoolRow label={L('启用过渡', 'Enable Transition')} value={Boolean(ddTransition.enabled)} onChange={(v) => patchDdNested('transition', { enabled: v })} /></Row>
                <Row><NumberRow label={L('过渡时长', 'Duration')} value={num(ddTransition.duration, 500)} min={0} onChange={(v) => patchDdNested('transition', { duration: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('勾选设置', 'Check Settings')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><BoolRow label={L('勾选模式', 'Check Mode')} value={dd.checkMode !== false} onChange={(v) => patchDd({ checkMode: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="space-y-1.5">
                  <CollapseImageDropField label={L('选中图标', 'Check Icon')} value={str(ddCheck.checkIcon, '')} locale={locale} kind="icon" onChange={(v) => patchDdNested('checkIconStyle', { checkIcon: v })} />
                </div>
                <div className="space-y-1.5">
                  <CollapseImageDropField label={L('未选图标', 'Uncheck Icon')} value={str(ddCheck.uncheckIcon, '')} locale={locale} kind="icon" onChange={(v) => patchDdNested('checkIconStyle', { uncheckIcon: v })} />
                </div>
                <Row><NumberRow label={L('宽度', 'Width')} value={num(ddCheck.width, 15)} min={4} onChange={(v) => patchDdNested('checkIconStyle', { width: v })} /></Row>
                <Row><NumberRow label={L('高度', 'Height')} value={num(ddCheck.height, 15)} min={4} onChange={(v) => patchDdNested('checkIconStyle', { height: v })} /></Row>
                <Row><NumberRow label={L('右间距', 'Right Gap')} value={num(ddCheck.rightGap, 6)} min={0} onChange={(v) => patchDdNested('checkIconStyle', { rightGap: v })} /></Row>
                <Row><NumberRow label={L('横偏移', 'Offset X')} value={num(ddCheck.offsetX, 0)} onChange={(v) => patchDdNested('checkIconStyle', { offsetX: v })} /></Row>
                <Row><NumberRow label={L('纵偏移', 'Offset Y')} value={num(ddCheck.offsetY, 0)} onChange={(v) => patchDdNested('checkIconStyle', { offsetY: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddLabel.color, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDdNested('labelStyle', { color: v })} /></Row>
              <Row><FontRow label={L('字体', 'Font')} value={str(ddLabel.font, '14px arial, sans-serif')} locale={locale} onChange={(v) => patchDdNested('labelStyle', { font: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><SelectRow label={L('对齐方式', 'Alignment')} value={str(ddLabel.align, 'left')} options={alignOptions} onChange={(v) => patchDdNested('labelStyle', { align: v })} /></Row>
                <Row><SelectRow label={L('溢出', 'Overflow')} value={str(ddLabel.overflow, 'clip')} options={[{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }]} onChange={(v) => patchDdNested('labelStyle', { overflow: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddHover.labelColor, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDdNested('hoverStyle', { labelColor: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddHover.background, '')} fallback="linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)" locale={locale} onChange={(v) => patchDdNested('hoverStyle', { background: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddSelect.labelColor, '')} fallback="rgb(255,255,255)" locale={locale} onChange={(v) => patchDdNested('selectStyle', { labelColor: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddSelect.background, '')} fallback="linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)" locale={locale} onChange={(v) => patchDdNested('selectStyle', { background: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddDisabled.labelColor, '')} fallback="rgba(120,128,136,0.6)" locale={locale} onChange={(v) => patchDdNested('disabledStyle', { labelColor: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddDisabled.background, '')} fallback="rgba(209,230,255,0.04)" locale={locale} onChange={(v) => patchDdNested('disabledStyle', { background: v })} /></Row>
              <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(ddDisabled.cursor, 'not-allowed')} options={cursorOptions('not-allowed')} onChange={(v) => patchDdNested('disabledStyle', { cursor: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
            <div className="grid grid-cols-2 gap-1.5">
              <Row><NumberRow label={L('宽度', 'Width')} value={num(ddIconStyle.width, 12)} min={0} onChange={(v) => patchDdNested('iconStyle', { width: v })} /></Row>
              <Row><NumberRow label={L('高度', 'Height')} value={num(ddIconStyle.height, 12)} min={0} onChange={(v) => patchDdNested('iconStyle', { height: v })} /></Row>
              <Row><NumberRow label={L('右间距', 'Right Gap')} value={num(ddIconStyle.rightGap, 6)} min={0} onChange={(v) => patchDdNested('iconStyle', { rightGap: v })} /></Row>
              <Row><NumberRow label={L('横偏移', 'Offset X')} value={num(ddIconStyle.offsetX, 0)} onChange={(v) => patchDdNested('iconStyle', { offsetX: v })} /></Row>
              <Row><NumberRow label={L('纵偏移', 'Offset Y')} value={num(ddIconStyle.offsetY, 0)} onChange={(v) => patchDdNested('iconStyle', { offsetY: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('徽章样式', 'Badge Style')} defaultOpen={false}>
            <div className="grid grid-cols-2 gap-1.5">
              <Row><NumberRow label={L('宽度', 'Width')} value={num(ddBadge.width, 16)} min={0} onChange={(v) => patchDdNested('badgeStyle', { width: v })} /></Row>
              <Row><NumberRow label={L('高度', 'Height')} value={num(ddBadge.height, 16)} min={0} onChange={(v) => patchDdNested('badgeStyle', { height: v })} /></Row>
              <Row><NumberRow label={L('间距', 'Gap')} value={num(ddBadge.gap, 6)} min={0} onChange={(v) => patchDdNested('badgeStyle', { gap: v })} /></Row>
              <Row><NumberRow label={L('右间距', 'Right Gap')} value={num(ddBadge.rightGap, 10)} min={0} onChange={(v) => patchDdNested('badgeStyle', { rightGap: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('分割线样式', 'Separator Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('宽度', 'Width')} value={num(ddSeparator.width, 1)} min={0} step={0.1} onChange={(v) => patchDdNested('separatorStyle', { width: v })} /></Row>
                <Row><SelectRow label={L('线帽', 'Cap')} value={str(ddSeparator.cap, 'round')} options={[{ value: 'butt', label: 'butt' }, { value: 'round', label: 'round' }, { value: 'square', label: 'square' }]} onChange={(v) => patchDdNested('separatorStyle', { cap: v })} /></Row>
              </div>
              <Row><ColorRow label={L('颜色', 'Color')} value={str(ddSeparator.color, '')} fallback="rgba(138,204,255,0.2)" locale={locale} onChange={(v) => patchDdNested('separatorStyle', { color: v })} /></Row>
              <Row><TextRow label={L('内边距', 'Padding')} value={listNum(ddSeparator.padding, [8, 20]).join(', ')} onChange={(v) => patchDdNested('separatorStyle', { padding: listNum(v, [8, 20]) })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('标题样式', 'Title Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('缩进', 'Indent')} value={num(ddTitle.indent, 0)} min={0} onChange={(v) => patchDdNested('titleStyle', { indent: v })} /></Row>
                <Row><NumberRow label={L('行高', 'Row Height')} value={num(ddTitle.rowHeight, 40)} min={12} onChange={(v) => patchDdNested('titleStyle', { rowHeight: v })} /></Row>
              </div>
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddTitle.color, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDdNested('titleStyle', { color: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddTitle.background, '')} fallback="linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)" locale={locale} onChange={(v) => patchDdNested('titleStyle', { background: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('空状态样式', 'Empty Style')} defaultOpen={false}>
            <div className="space-y-2">
              <CollapseImageDropField label={L('图片', 'Image')} value={str(ddEmpty.image, '')} locale={locale} kind="image" onChange={(v) => patchDdNested('emptyStyle', { image: v })} />
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('宽度', 'Width')} value={num(ddEmpty.width, 130)} min={0} onChange={(v) => patchDdNested('emptyStyle', { width: v })} /></Row>
                <Row><NumberRow label={L('高度', 'Height')} value={num(ddEmpty.height, 135)} min={0} onChange={(v) => patchDdNested('emptyStyle', { height: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('拖拽样式', 'Drag Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(ddDrag.cursor, 'move')} options={cursorOptions('pointer')} onChange={(v) => patchDdNested('rowDragStyle', { cursor: v })} /></Row>
              <Row><NumberRow label={L('拖拽透明度', 'Dragging Opacity')} value={num(ddDrag.draggingRowOpacity, 0.5)} min={0} max={1} step={0.05} onChange={(v) => patchDdNested('rowDragStyle', { draggingRowOpacity: v })} /></Row>
              <Row><ColorRow label={L('落点线颜色', 'Drop Line Color')} value={str(ddDrag.dropLineColor, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDdNested('rowDragStyle', { dropLineColor: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
                <BoolRow label={L('可滚动', 'Scrollable')} value={ddScroll.scrollable !== false} onChange={(v) => patchDdNested('scrollbarStyle', { scrollable: v })} />
                <BoolRow label={L('可拖拽平移', 'Pannable')} value={ddScroll.pannable !== false} onChange={(v) => patchDdNested('scrollbarStyle', { pannable: v })} />
                <BoolRow label={L('宽度绝对值', 'Absolute Width')} value={Boolean(ddScroll.scrollbarWidthAbsolute)} onChange={(v) => patchDdNested('scrollbarStyle', { scrollbarWidthAbsolute: v })} />
                <BoolRow label={L('自动隐藏', 'Auto Hide')} value={Boolean(ddScroll.autoHideScrollbar)} onChange={(v) => patchDdNested('scrollbarStyle', { autoHideScrollbar: v })} />
                <BoolRow label={L('惯性滚动', 'Momentum Scroll')} value={ddScroll.momentumScroll !== false} onChange={(v) => patchDdNested('scrollbarStyle', { momentumScroll: v })} />
                <BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={Boolean(ddScroll.stopPropagation)} onChange={(v) => patchDdNested('scrollbarStyle', { stopPropagation: v })} />
                <BoolRow label={L('清空复位', 'Reset When Clear')} value={ddScroll.resetWhenClear !== false} onChange={(v) => patchDdNested('scrollbarStyle', { resetWhenClear: v })} />
              </div>
              <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={str(ddScroll.scrollbarColor, '')} fallback="rgba(255,255,255,0.1)" locale={locale} onChange={(v) => patchDdNested('scrollbarStyle', { scrollbarColor: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('滚动条宽度', 'Scrollbar Width')} value={num(ddScroll.scrollbarWidth, 4)} min={0} onChange={(v) => patchDdNested('scrollbarStyle', { scrollbarWidth: v })} /></Row>
                <Row><NumberRow label={L('滚动条间距', 'Scrollbar Gap')} value={num(ddScroll.scrollbarGap, 0)} min={0} onChange={(v) => patchDdNested('scrollbarStyle', { scrollbarGap: v })} /></Row>
                <Row><NumberRow label={L('交互尺寸', 'Interactive Size')} value={num(ddScroll.scrollbarInteractiveSize, 6)} min={0} onChange={(v) => patchDdNested('scrollbarStyle', { scrollbarInteractiveSize: v })} /></Row>
                <Row><NumberRow label={L('滚动速度', 'Scroll Speed')} value={num(ddScroll.scrollSpeed, 1)} min={0} step={0.1} onChange={(v) => patchDdNested('scrollbarStyle', { scrollSpeed: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>        </>
      ) : null}
    </div>
  )
}


export function MultiSelectDropdownOptionsFields({
  node,
  onChange,
  locale = 'zh-CN',
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
}) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const dd = resolveDropdownProperties(wc.dropdownProperties, DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES)
  const patchDropdown = (patch: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...wc, dropdownProperties: { ...dd, ...patch } } })
  const patchDropdownNested = (key: string, patch: Record<string, unknown>) =>
    onChange({
      widgetConfig: {
        ...wc,
        dropdownProperties: {
          ...dd,
          [key]: { ...record(dd[key]), ...patch },
        },
      },
    })
  const tabs = buildSelectDropdownOptionTabs({
    dd,
    locale,
    patchDropdown,
    patchDropdownNested,
    variant: 'multi',
  })
  return (
    <>
      <DropdownOptionsTrigger label={L('下拉选项', 'Dropdown Options')} locale={locale} onClick={() => setOpen(true)} />
      <DropdownOptionsDialog
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        node={node}
        kind="multi"
        tabs={tabs}
      />
    </>
  )
}
