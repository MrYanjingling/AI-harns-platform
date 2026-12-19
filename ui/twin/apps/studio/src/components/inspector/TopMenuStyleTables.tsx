import { Bold, Code2, Italic } from 'lucide-react'
import { useState } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { TopMenuImageUpload } from '@/components/inspector/TopMenuImageUpload'
import { ColorArrayField } from '@/components/inspector/ArrayEditorFields'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const MENU_BG = 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)'
const DROPDOWN_BG = 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)'
const DROPDOWN_HOVER_BG = 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)'
const DROPDOWN_SELECT_BG = 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)'
const DROPDOWN_TITLE_BG = 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(78,156,240,0.3) 12%, rgba(66,136,235,0.2) 88%, rgba(72,149,238,0.3) 100%)'

const DEFAULTS: Record<string, Record<string, unknown>> = {
  itemStyle: { width: 0, height: 28, leftGap: 20, rightGap: 20, cornerRadius: 4, background: '', backgroundImage: '', draw: '' },
  iconStyle: { icon: '', width: 10, height: 10, blendColor: '' },
  badgeStyle: { icon: '', width: 10, height: 10, topGap: 0, rightGap: 0 },
  labelStyle: { visible: true, font: '14px arial, sans-serif', color: 'rgba(163,215,255,0.6)', lineHeight: 0 },
  dropDownIconStyle: { visible: true, icon: 'drawing.triangle', blendColor: '', width: 10, height: 10, leftGap: 8 },
  bottomLineStyle: { width: 0, color: '' },
  hoverStyle: {
    labelColor: '#5bb5f9', iconBlendColor: '', itemBackground: '', itemBackgroundImage: '',
    itemStateLineWidth: 1, itemStateLineColor: '#5bb5f9', itemStateLineFull: false, itemStateLineOverSize: 0,
    cursor: 'pointer', drawItem: '',
  },
  selectStyle: {
    labelColor: '#ffffff', iconBlendColor: '', itemBackground: '', itemBackgroundImage: '',
    itemStateLineWidth: 1, itemStateLineColor: '#5bb5f9', itemStateLineFull: false, itemStateLineOverSize: 0, drawItem: '',
  },
  disabledStyle: {
    triggerEvent: false, labelColor: 'rgba(120,128,136,0.6)', iconBlendColor: '', itemBackground: '', itemBackgroundImage: '',
    itemStateLineWidth: 0, itemStateLineColor: '', itemStateLineFull: false, itemStateLineOverSize: 0,
    cursor: 'not-allowed', drawItem: '',
  },
  scrollbarStyle: {
    scrollbarColor: '#0097f7', scrollbarGap: 0, scrollbarWidth: 5, scrollbarWidthAbsolute: false,
    scrollbarInteractiveSize: 0, scrollSpeed: 1, padding: 0,
    trackStyle: { color: '', cornerRadius: 0, extendSize: 0 },
    autoScrollStyle: { direction: '', step: 1, pauseWhenHover: true, animationType: 'loop', walkDistance: 20, pauseDuration: 1000 },
    scrollable: true, autoHideScrollbar: false, momentumScroll: true, stopPropagation: false,
  },
  transition: { enabled: true, duration: 500, frames: 0, easing: 'easeOut' },
  dropdownProperties: {
    'box.align': 'left', 'box.widthFollow': false, 'box.nextArrowImage': '',
    'box.borderWidth': 1, 'box.borderColor': '', 'box.cornerRadius': 4, 'box.background': DROPDOWN_BG,
    'box.shadow': true, 'box.shadowColor': 'rgba(9,18,41,0.8)', 'box.shadowBlur': 12,
    'box.shadowOffsetX': 0, 'box.shadowOffsetY': 4,
    rowHeight: 32, rowBackgroundPattern: [], rowPadding: [0, 20],
    transition: { enabled: false, duration: 500 },
    labelStyle: { color: '#5bb5f9', font: '14px arial, sans-serif', align: 'left', overflow: 'clip' },
    hoverStyle: { labelColor: '#5bb5f9', background: DROPDOWN_HOVER_BG },
    selectStyle: { labelColor: '#ffffff', background: DROPDOWN_SELECT_BG },
    disabledStyle: { labelColor: 'rgba(120,128,136,0.6)', background: '', cursor: 'not-allowed' },
    iconStyle: { width: 12, height: 12, rightGap: 4, offsetX: 0, offsetY: 0, mask: true },
    badgeStyle: { width: 16, height: 16, gap: 6, rightGap: 10 },
    separatorStyle: { width: 1, color: 'rgba(138,204,255,0.2)', cap: 'round', padding: [8, 20] },
    titleStyle: { color: 'rgba(163,215,255,0.6)', indent: 0, rowHeight: 40, background: DROPDOWN_TITLE_BG },
    emptyStyle: { image: 'drawing.emptyList', width: 130, height: 135 },
    rowDragStyle: { cursor: 'move', draggingRowOpacity: 0.5, dropLineColor: '#5bb5f9' },
    scrollbarStyle: {
      scrollbarColor: 'rgba(255,255,255,0.1)', scrollbarGap: 0, scrollbarWidth: 6, scrollbarWidthAbsolute: false,
      scrollSpeed: 1, scrollable: true, pannable: true, autoHideScrollbar: false, momentumScroll: true,
      stopPropagation: false, resetWhenClear: true,
    },
  },
}

function Row(props: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{props.children}</div>
}
function NumberRow(props: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <DraftNumberInput value={props.value} min={props.min} max={props.max} step={props.step ?? 1} onValueChange={props.onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
    </label>
  )
}
function BoolRow(props: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
      <input type="checkbox" checked={props.value} onChange={(e) => props.onChange(e.target.checked)} className="accent-sky-500" />
      <span>{props.label}</span>
    </label>
  )
}
function SelectRow(props: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500">
        {props.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}
function ColorRow(props: { label: string; value: string; fallback: string; locale?: string; onChange: (v: string) => void }) {
  const raw = props.value || props.fallback
  const display = formatPaintDisplay(raw, props.fallback, props.locale)
  return (
    <div className="space-y-1.5">
      <span className="block break-words text-[10px] text-slate-300" title={props.label}>{props.label}</span>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-left font-mono text-[9px] text-slate-500" title={display}>{display}</span>
        <GradientColorPicker value={raw} fallback={props.fallback} allowGradient onChange={props.onChange}
          className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent" />
      </div>
    </div>
  )
}
function TextRow(props: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <input value={props.value} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
    </label>
  )
}
function FunctionRow(props: { label: string; value: string; locale: string; functionArgs: string; sampleCode?: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const en = props.locale === 'en-US'
  const hasValue = props.value.trim().length > 0
  return (
    <div className="space-y-1.5">
      <span className="block break-words text-[10px] text-slate-300" title={props.label}>{props.label}</span>
      <div className="flex items-center justify-between gap-2">
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => setOpen(true)}
            className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${hasValue ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'}`}>
            <Code2 className="size-3" />
            {hasValue ? (en ? 'Edit Function' : '编辑函数') : en ? 'Set Function' : '配置函数'}
          </button>
          {hasValue ? <button type="button" title={en ? 'Clear' : '清空'} onClick={() => props.onChange('')} className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400">×</button> : null}
        </div>
      </div>
      <CodeEditorModal open={open} title={props.label} mode="function" functionArgs={props.functionArgs} value={props.value} sampleCode={props.sampleCode}
        onClose={() => setOpen(false)} onSave={(next) => { props.onChange(next); setOpen(false) }} />
    </div>
  )
}
function parseFont(font: string | undefined) {
  const raw = (font ?? '').trim() || '14px arial, sans-serif'
  let fontSize = 14
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  const rest: string[] = []
  for (const token of raw.split(/\s+/)) {
    if (/^\d+(?:\.\d+)?px$/i.test(token)) fontSize = parseFloat(token)
    else if (token.toLowerCase() === 'bold' || /^[6-9]00$/.test(token)) fontWeight = 'bold'
    else if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') fontStyle = 'italic'
    else rest.push(token)
  }
  return { fontFamily: rest.join(' ') || 'arial, sans-serif', fontSize: Math.max(6, fontSize), fontWeight, fontStyle }
}
function serializeFont(parts: ReturnType<typeof parseFont>) {
  return `${parts.fontStyle === 'italic' ? 'italic ' : ''}${parts.fontWeight === 'bold' ? 'bold ' : ''}${Math.round(parts.fontSize)}px ${parts.fontFamily}`
}
function FontRow(props: { label: string; value: string; locale: string; onChange: (v: string) => void }) {
  const en = props.locale === 'en-US'
  const parts = parseFont(props.value)
  const update = (patch: Partial<typeof parts>) => props.onChange(serializeFont({ ...parts, ...patch }))
  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
          <FontFamilySelect
            value={parts.fontFamily}
            onChange={(value) => update({ fontFamily: value })}
            locale={props.locale}
          />
        </label>
        <button type="button" aria-label={en ? 'Bold' : '加粗'} aria-pressed={parts.fontWeight === 'bold'} onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontWeight === 'bold' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
          <Bold className="size-3.5" />
        </button>
        <button type="button" aria-label={en ? 'Italic' : '倾斜'} aria-pressed={parts.fontStyle === 'italic'} onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontStyle === 'italic' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
          <Italic className="size-3.5" />
        </button>
      </div>
      <label className="flex items-center gap-2">
        <span className="w-12 shrink-0 text-[10px] text-slate-400">{en ? 'Font Size' : '字号'}</span>
        <input type="range" min={6} max={96} step={1} value={parts.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })} className="min-w-0 flex-1 accent-sky-500" />
        <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{parts.fontSize}px</span>
      </label>
    </div>
  )
}
function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }
function numberList(value: unknown, fallback: number[]): number[] {
  return Array.isArray(value) ? value.map((v) => num(v, 0)) : fallback
}
function normalizeCursor(value: unknown, fallback: string) {
  const v = str(value, fallback)
  return v === '' ? 'default' : v
}

export function TopMenuStyleTables({ node, onChange, locale = 'zh-CN', part = 'style' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; part?: 'style' | 'control' }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const get = (key: string) => ({ ...DEFAULTS[key], ...asRecord(wc[key]) })
  const patch = (key: string, next: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), [key]: { ...asRecord(wc[key]), ...next } } as Node2D['widgetConfig'] })
  const getDropdown = () => ({ ...DEFAULTS.dropdownProperties, ...asRecord(wc.dropdownProperties) })
  const patchDropdown = (next: Record<string, unknown>) => patch('dropdownProperties', next)
  const patchDropdownNested = (key: string, next: Record<string, unknown>) => {
    const cur = getDropdown()
    patchDropdown({ [key]: { ...asRecord(cur[key]), ...next } })
  }
  const getScroll = (record: Record<string, unknown> = get('scrollbarStyle')) => ({ ...DEFAULTS.scrollbarStyle, ...record })
  const patchScrollNested = (key: string, next: Record<string, unknown>) => {
    const cur = get('scrollbarStyle')
    patch('scrollbarStyle', { [key]: { ...asRecord(cur[key]), ...next } })
  }

  const item = get('itemStyle')
  const icon = get('iconStyle')
  const badge = get('badgeStyle')
  const label = get('labelStyle')
  const dropdownIcon = get('dropDownIconStyle')
  const bottomLine = get('bottomLineStyle')
  const hover = get('hoverStyle')
  const select = get('selectStyle')
  const disabled = get('disabledStyle')
  const scroll = getScroll()
  const scrollTrack = { ...asRecord(DEFAULTS.scrollbarStyle!.trackStyle), ...asRecord(scroll.trackStyle) }
  const scrollAuto = { ...asRecord(DEFAULTS.scrollbarStyle!.autoScrollStyle), ...asRecord(scroll.autoScrollStyle) }
  const dropdown = getDropdown()
  const ddTransition = { ...asRecord(DEFAULTS.dropdownProperties!.transition), ...asRecord(dropdown.transition) }
  const ddLabel = { ...asRecord(DEFAULTS.dropdownProperties!.labelStyle), ...asRecord(dropdown.labelStyle) }
  const ddHover = { ...asRecord(DEFAULTS.dropdownProperties!.hoverStyle), ...asRecord(dropdown.hoverStyle) }
  const ddSelect = { ...asRecord(DEFAULTS.dropdownProperties!.selectStyle), ...asRecord(dropdown.selectStyle) }
  const ddDisabled = { ...asRecord(DEFAULTS.dropdownProperties!.disabledStyle), ...asRecord(dropdown.disabledStyle) }
  const ddIcon = { ...asRecord(DEFAULTS.dropdownProperties!.iconStyle), ...asRecord(dropdown.iconStyle) }
  const ddBadge = { ...asRecord(DEFAULTS.dropdownProperties!.badgeStyle), ...asRecord(dropdown.badgeStyle) }
  const ddSeparator = { ...asRecord(DEFAULTS.dropdownProperties!.separatorStyle), ...asRecord(dropdown.separatorStyle) }
  const ddTitle = { ...asRecord(DEFAULTS.dropdownProperties!.titleStyle), ...asRecord(dropdown.titleStyle) }
  const ddEmpty = { ...asRecord(DEFAULTS.dropdownProperties!.emptyStyle), ...asRecord(dropdown.emptyStyle) }
  const ddRowDrag = { ...asRecord(DEFAULTS.dropdownProperties!.rowDragStyle), ...asRecord(dropdown.rowDragStyle) }
  const ddScroll = getScroll(asRecord(dropdown.scrollbarStyle))

  const rootTransition = { ...(DEFAULTS.transition as Record<string, unknown>), ...asRecord(wc.transition) }
  const patchTransition = (next: Record<string, unknown>) => patch('transition', next)
  const cursorOptions = [
    { value: 'default', label: L('默认', 'Default') },
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'crosshair', label: L('十字型', 'Crosshair') },
    { value: 'move', label: L('移动', 'Move') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  const alignOptions = [
    { value: 'left', label: L('左对齐', 'Left') },
    { value: 'center', label: L('居中', 'Center') },
    { value: 'right', label: L('右对齐', 'Right') },
  ]
  const boxAlignOptions = [
    { value: 'left', label: L('左对齐', 'Left') },
    { value: 'right', label: L('右对齐', 'Right') },
  ]

  const StateFields = ({ prefix, state, withCursor, withTrigger }: { prefix: string; state: Record<string, unknown>; withCursor?: boolean; withTrigger?: boolean }) => (
    <div className="space-y-2">
      {withTrigger ? (
        <Row><BoolRow label={L('触发事件', 'Trigger Event')} value={bool(state.triggerEvent, false)} onChange={(v) => patch(prefix, { triggerEvent: v })} /></Row>
      ) : null}
      <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(state.labelColor, '')} fallback="#ffffff" locale={locale} onChange={(v) => patch(prefix, { labelColor: v })} /></Row>
      <Row><ColorRow label={L('图标染色', 'Icon Dyeing')} value={str(state.iconBlendColor, '')} fallback="#ffffff" locale={locale} onChange={(v) => patch(prefix, { iconBlendColor: v })} /></Row>
      <Row><ColorRow label={L('选项背景', 'Option Background')} value={str(state.itemBackground, '')} fallback={MENU_BG} locale={locale} onChange={(v) => patch(prefix, { itemBackground: v })} /></Row>
      <Row><TopMenuImageUpload label={L('背景图片', 'Background Picture')} value={str(state.itemBackgroundImage, '')} locale={locale} kind="image" onChange={(v) => patch(prefix, { itemBackgroundImage: v || undefined })} /></Row>
      <div className="grid grid-cols-2 gap-1.5">
        <Row><NumberRow label={L('状态线宽度', 'Stateline Width')} value={num(state.itemStateLineWidth, 1)} min={0} onChange={(v) => patch(prefix, { itemStateLineWidth: v })} /></Row>
        <Row><NumberRow label={L('状态线延伸值', 'Stateline Extension')} value={num(state.itemStateLineOverSize, 0)} min={0} onChange={(v) => patch(prefix, { itemStateLineOverSize: v })} /></Row>
      </div>
      <Row><ColorRow label={L('状态线颜色', 'Stateline Color')} value={str(state.itemStateLineColor, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patch(prefix, { itemStateLineColor: v })} /></Row>
      <Row><BoolRow label={L('状态线填充', 'Stateline Filling')} value={bool(state.itemStateLineFull, false)} onChange={(v) => patch(prefix, { itemStateLineFull: v })} /></Row>
      {withCursor ? (
        <Row><SelectRow label={L('鼠标样式', 'Cursor Style')} value={normalizeCursor(state.cursor, prefix === 'disabledStyle' ? 'not-allowed' : 'pointer')} options={cursorOptions} onChange={(v) => patch(prefix, { cursor: v })} /></Row>
      ) : null}
      <Row><FunctionRow label={L('选项绘制', 'Option Drawing')} value={str(state.drawItem, '')} locale={locale} functionArgs="ctx, info, data, view"
        sampleCode={"ctx.fillStyle = '#5bb5f9'; ctx.fillRect(info.rect.x, info.rect.y, info.rect.width, info.rect.height);"}
        onChange={(v) => patch(prefix, { drawItem: v || undefined })} /></Row>
    </div>
  )

  return (
    <div className="space-y-2">
      {part === 'style' ? (
        <>
      <CollapsibleInspectorGroup title={L('导航项样式', 'Item Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(item.width, 0)} min={0} onChange={(v) => patch('itemStyle', { width: v || undefined })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(item.height, 28)} min={1} onChange={(v) => patch('itemStyle', { height: v })} /></Row>
            <Row><NumberRow label={L('左间隔', 'Left Interval')} value={num(item.leftGap, 20)} min={0} onChange={(v) => patch('itemStyle', { leftGap: v })} /></Row>
            <Row><NumberRow label={L('右间隔', 'Right Interval')} value={num(item.rightGap, 20)} min={0} onChange={(v) => patch('itemStyle', { rightGap: v })} /></Row>
            <Row><NumberRow label={L('圆角半径', 'Rounded Corner Radius')} value={num(Array.isArray(item.cornerRadius) ? (item.cornerRadius as number[])[0] : item.cornerRadius, 4)} min={0} onChange={(v) => patch('itemStyle', { cornerRadius: v })} /></Row>
          </div>
          <Row><ColorRow label={L('背景', 'Background')} value={str(item.background, '')} fallback={MENU_BG} locale={locale} onChange={(v) => patch('itemStyle', { background: v })} /></Row>
          <Row><TopMenuImageUpload label={L('背景图片', 'Background Picture')} value={str(item.backgroundImage, '')} locale={locale} kind="image" onChange={(v) => patch('itemStyle', { backgroundImage: v || undefined })} /></Row>
          <Row><FunctionRow label={L('绘制', 'Drawing')} value={str(item.draw, '')} locale={locale} functionArgs="ctx, info, data, view"
            sampleCode={"ctx.fillStyle = '#5bb5f9'; ctx.fillRect(info.rect.x, info.rect.y, info.rect.width, info.rect.height);"}
            onChange={(v) => patch('itemStyle', { draw: v || undefined })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TopMenuImageUpload label={L('图标', 'Icon')} value={str(icon.icon, '')} locale={locale} kind="icon" onChange={(v) => patch('iconStyle', { icon: v || undefined })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(icon.width, 10)} min={0} onChange={(v) => patch('iconStyle', { width: v })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(icon.height, 10)} min={0} onChange={(v) => patch('iconStyle', { height: v })} /></Row>
          </div>
          <Row><ColorRow label={L('染色', 'Blend Color')} value={str(icon.blendColor, '')} fallback="#ffffff" locale={locale} onChange={(v) => patch('iconStyle', { blendColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('徽章样式', 'Badge Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TopMenuImageUpload label={L('图标', 'Icon')} value={str(badge.icon, '')} locale={locale} kind="icon" onChange={(v) => patch('badgeStyle', { icon: v || undefined })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(badge.width, 10)} min={0} onChange={(v) => patch('badgeStyle', { width: v })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(badge.height, 10)} min={0} onChange={(v) => patch('badgeStyle', { height: v })} /></Row>
            <Row><NumberRow label={L('上间隔', 'Upper Interval')} value={num(badge.topGap, 0)} onChange={(v) => patch('badgeStyle', { topGap: v })} /></Row>
            <Row><NumberRow label={L('右间隔', 'Right Interval')} value={num(badge.rightGap, 0)} onChange={(v) => patch('badgeStyle', { rightGap: v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><BoolRow label={L('可见', 'Visible')} value={bool(label.visible, true)} onChange={(v) => patch('labelStyle', { visible: v })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={str(label.color, 'rgba(163,215,255,0.6)')} fallback="rgba(163,215,255,0.6)" locale={locale} onChange={(v) => patch('labelStyle', { color: v })} /></Row>
          <Row><FontRow label={L('字体', 'Font')} value={str(label.font, '14px arial, sans-serif')} locale={locale} onChange={(v) => patch('labelStyle', { font: v })} /></Row>
          <Row><NumberRow label={L('文本行高', 'Text Line Height')} value={num(label.lineHeight, 0)} min={0} onChange={(v) => patch('labelStyle', { lineHeight: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('下拉图标样式', 'Dropdown Icon Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><BoolRow label={L('可见', 'Visible')} value={bool(dropdownIcon.visible, true)} onChange={(v) => patch('dropDownIconStyle', { visible: v })} /></Row>
          <Row><TopMenuImageUpload label={L('图标', 'Icon')} value={str(dropdownIcon.icon, '')} locale={locale} kind="icon" onChange={(v) => patch('dropDownIconStyle', { icon: v || undefined })} /></Row>
          <Row><ColorRow label={L('染色', 'Blend Color')} value={str(dropdownIcon.blendColor, '')} fallback="#ffffff" locale={locale} onChange={(v) => patch('dropDownIconStyle', { blendColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(dropdownIcon.width, 10)} min={0} onChange={(v) => patch('dropDownIconStyle', { width: v })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(dropdownIcon.height, 10)} min={0} onChange={(v) => patch('dropDownIconStyle', { height: v })} /></Row>
          </div>
          <Row><NumberRow label={L('左间隔', 'Left Interval')} value={num(dropdownIcon.leftGap, 8)} min={0} onChange={(v) => patch('dropDownIconStyle', { leftGap: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('底边线样式', 'Bottom Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><NumberRow label={L('宽度', 'Width')} value={num(bottomLine.width, 0)} min={0} onChange={(v) => patch('bottomLineStyle', { width: v })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={str(bottomLine.color, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patch('bottomLineStyle', { color: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <StateFields prefix="hoverStyle" state={hover} withCursor />
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <StateFields prefix="selectStyle" state={select} />
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <StateFields prefix="disabledStyle" state={disabled} withCursor withTrigger />
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
            <BoolRow label={L('可滚动', 'Scrollable')} value={bool(scroll.scrollable, true)} onChange={(v) => patch('scrollbarStyle', { scrollable: v })} />
            <BoolRow label={L('绝对宽度', 'Absolute Width')} value={bool(scroll.scrollbarWidthAbsolute, false)} onChange={(v) => patch('scrollbarStyle', { scrollbarWidthAbsolute: v })} />
            <BoolRow label={L('自动隐藏', 'Auto Hide')} value={bool(scroll.autoHideScrollbar, false)} onChange={(v) => patch('scrollbarStyle', { autoHideScrollbar: v })} />
            <BoolRow label={L('惯性滚动', 'Momentum Scroll')} value={bool(scroll.momentumScroll, true)} onChange={(v) => patch('scrollbarStyle', { momentumScroll: v })} />
            <BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={bool(scroll.stopPropagation, false)} onChange={(v) => patch('scrollbarStyle', { stopPropagation: v })} />
          </div>
          <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={str(scroll.scrollbarColor, '#0097f7')} fallback="#0097f7" locale={locale} onChange={(v) => patch('scrollbarStyle', { scrollbarColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('滚动条边距', 'Scrollbar Gap')} value={num(scroll.scrollbarGap, 0)} min={0} onChange={(v) => patch('scrollbarStyle', { scrollbarGap: v })} /></Row>
            <Row><NumberRow label={L('滚动条宽度', 'Scrollbar Width')} value={num(scroll.scrollbarWidth, 5)} min={1} onChange={(v) => patch('scrollbarStyle', { scrollbarWidth: v })} /></Row>
            <Row><NumberRow label={L('交互大小', 'Interaction Size')} value={num(scroll.scrollbarInteractiveSize, 0)} min={0} onChange={(v) => patch('scrollbarStyle', { scrollbarInteractiveSize: v })} /></Row>
            <Row><NumberRow label={L('滚动速率', 'Scroll Speed')} value={num(scroll.scrollSpeed, 1)} min={0} step={0.1} onChange={(v) => patch('scrollbarStyle', { scrollSpeed: v })} /></Row>
            <Row><NumberRow label={L('内边距', 'Padding')} value={num(scroll.padding, 0)} min={0} onChange={(v) => patch('scrollbarStyle', { padding: v })} /></Row>
          </div>
          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={str(scrollTrack.color, '')} fallback="#ffffff" locale={locale} onChange={(v) => patchScrollNested('trackStyle', { color: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('圆角半径', 'Rounded Corner Radius')} value={num(scrollTrack.cornerRadius, 0)} min={0} onChange={(v) => patchScrollNested('trackStyle', { cornerRadius: v })} /></Row>
                <Row><NumberRow label={L('扩展大小', 'Extend Size')} value={num(scrollTrack.extendSize, 0)} min={0} onChange={(v) => patchScrollNested('trackStyle', { extendSize: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Auto Scroll Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><SelectRow label={L('方向', 'Direction')} value={str(scrollAuto.direction, '')} options={[
                { value: '', label: L('无', 'None') }, { value: 'h', label: L('横向', 'Horizontal') }, { value: 'v', label: L('纵向', 'Vertical') },
              ]} onChange={(v) => patchScrollNested('autoScrollStyle', { direction: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('步进', 'Step')} value={num(scrollAuto.step, 1)} min={0} onChange={(v) => patchScrollNested('autoScrollStyle', { step: v })} /></Row>
                <Row><NumberRow label={L('行走距离', 'Walk Distance')} value={num(scrollAuto.walkDistance, 20)} min={1} onChange={(v) => patchScrollNested('autoScrollStyle', { walkDistance: v })} /></Row>
                <Row><NumberRow label={L('暂停时长', 'Pause Duration')} value={num(scrollAuto.pauseDuration, 1000)} min={0} step={50} onChange={(v) => patchScrollNested('autoScrollStyle', { pauseDuration: v })} /></Row>
              </div>
              <Row><BoolRow label={L('悬浮时暂停', 'Pause On Hover')} value={bool(scrollAuto.pauseWhenHover, true)} onChange={(v) => patchScrollNested('autoScrollStyle', { pauseWhenHover: v })} /></Row>
              <Row><SelectRow label={L('动画类型', 'Animation Type')} value={str(scrollAuto.animationType, 'loop')} options={[
                { value: 'loop', label: L('循环', 'Loop') }, { value: 'pingpong', label: L('往复', 'Ping Pong') }, { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') },
              ]} onChange={(v) => patchScrollNested('autoScrollStyle', { animationType: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>

        </>
      ) : null}
      {part === 'control' ? (
        <>
          <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><BoolRow label={L('启用', 'Available')} value={bool(rootTransition.enabled, true)} onChange={(v) => patchTransition({ enabled: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('周期', 'Cycle')} value={num(rootTransition.duration, 500)} min={0} onChange={(v) => patchTransition({ duration: v })} /></Row>
                <Row><NumberRow label={L('帧数(优先)', 'Frame Number (priority)')} value={num(rootTransition.frames, 0)} min={0} onChange={(v) => patchTransition({ frames: v })} /></Row>
              </div>
              <Row>
                <SelectRow
                  label={L('缓动', 'Easing')}
                  value={str(rootTransition.easing, 'easeOut')}
                  options={[
                    { value: '', label: L('无', 'None') },
                    { value: 'easeIn', label: L('缓入', 'Ease In') },
                    { value: 'easeOut', label: L('缓出', 'Ease Out') },
                    { value: 'easeBoth', label: L('缓入缓出', 'Ease In Out') },
                    { value: 'easeInStrong', label: L('强缓入', 'Strong Ease In') },
                    { value: 'easeOutStrong', label: L('强缓出', 'Strong Ease Out') },
                    { value: 'easeBothStrong', label: L('强缓入缓出', 'Strong Ease In Out') },
                    { value: 'elasticIn', label: L('弹性缓入', 'Elastic Ease In') },
                    { value: 'elasticOut', label: L('弹性缓出', 'Elastic Ease Out') },
                    { value: 'elasticBoth', label: L('弹性缓入缓出', 'Elastic Ease In Out') },
                    { value: 'backIn', label: L('回弹缓入', 'Back Ease In') },
                    { value: 'backOut', label: L('回弹缓出', 'Back Ease Out') },
                    { value: 'backBoth', label: L('回弹缓入缓出', 'Back Ease In Out') },
                    { value: 'bounceIn', label: L('弹跳缓入', 'Bounce Ease In') },
                    { value: 'bounceOut', label: L('弹跳缓出', 'Bounce Ease Out') },
                    { value: 'bounceBoth', label: L('弹跳缓入缓出', 'Bounce Ease In Out') },
                  ]}
                  onChange={(v) => patchTransition({ easing: v })}
                />
              </Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('下拉选项', 'Drop-down Options')} defaultOpen={false}>
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('弹框样式', 'Box Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 items-stretch gap-1.5">
                <Row><SelectRow label={L('对齐方式', 'Alignment')} value={str(dropdown['box.align'], 'left')} options={boxAlignOptions} onChange={(v) => patchDropdown({ 'box.align': v })} /></Row>
                <Row>
                  <label className="block space-y-0.5">
                    <span className="block text-[9px] leading-3 text-transparent" aria-hidden="true">&nbsp;</span>
                    <span className="flex h-7 items-center gap-1.5 whitespace-nowrap text-[10px] text-slate-300">
                      <input type="checkbox" checked={bool(dropdown['box.widthFollow'], false)} onChange={(e) => patchDropdown({ 'box.widthFollow': e.target.checked })} className="accent-sky-500" />
                      <span>{L('宽度跟随', 'Width Follow')}</span>
                    </span>
                  </label>
                </Row>
              </div>
              <Row><TopMenuImageUpload label={L('下一箭头图片', 'Next Arrow Image')} value={str(dropdown['box.nextArrowImage'], '')} locale={locale} kind="icon" onChange={(v) => patchDropdown({ 'box.nextArrowImage': v || undefined })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(dropdown['box.background'], DROPDOWN_BG)} fallback={DROPDOWN_BG} locale={locale} onChange={(v) => patchDropdown({ 'box.background': v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('边框宽度', 'Border Width')} value={num(dropdown['box.borderWidth'], 1)} min={0} onChange={(v) => patchDropdown({ 'box.borderWidth': v })} /></Row>
                <Row><NumberRow label={L('圆角半径', 'Rounded Corner Radius')} value={num(dropdown['box.cornerRadius'], 4)} min={0} onChange={(v) => patchDropdown({ 'box.cornerRadius': v })} /></Row>
              </div>
              <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(dropdown['box.borderColor'], '')} fallback="rgba(145,175,255,0.30)" locale={locale} onChange={(v) => patchDropdown({ 'box.borderColor': v })} /></Row>
              <Row><BoolRow label={L('阴影', 'Shadow')} value={bool(dropdown['box.shadow'], true)} onChange={(v) => patchDropdown({ 'box.shadow': v })} /></Row>
              <Row><ColorRow label={L('阴影颜色', 'Shadow Color')} value={str(dropdown['box.shadowColor'], 'rgba(9,18,41,0.8)')} fallback="rgba(9,18,41,0.8)" locale={locale} onChange={(v) => patchDropdown({ 'box.shadowColor': v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('阴影模糊', 'Shadow Blur')} value={num(dropdown['box.shadowBlur'], 12)} min={0} onChange={(v) => patchDropdown({ 'box.shadowBlur': v })} /></Row>
                <Row><NumberRow label={L('阴影横偏移', 'Shadow Offset X')} value={num(dropdown['box.shadowOffsetX'], 0)} onChange={(v) => patchDropdown({ 'box.shadowOffsetX': v })} /></Row>
                <Row><NumberRow label={L('阴影纵偏移', 'Shadow Offset Y')} value={num(dropdown['box.shadowOffsetY'], 4)} onChange={(v) => patchDropdown({ 'box.shadowOffsetY': v })} /></Row>
                <Row><NumberRow label={L('行高', 'Rowheight')} value={num(dropdown.rowHeight, 32)} min={12} onChange={(v) => patchDropdown({ rowHeight: v })} /></Row>
              </div>
              <Row>
                <ColorArrayField
                  label={L('行背景样式', 'Row Background Style')}
                  value={Array.isArray(dropdown.rowBackgroundPattern) ? (dropdown.rowBackgroundPattern as unknown[]).map((v) => String(v ?? '')).filter(Boolean) : []}
                  locale={locale}
                  placeholder={L('暂无颜色', 'No Color')}
                  onChange={(next) => patchDropdown({ rowBackgroundPattern: next })}
                />
              </Row>
              <Row><TextRow label={L('行内边距', 'Line Margin')} value={numberList(dropdown.rowPadding, [0, 20]).join(', ')} placeholder="0, 20" onChange={(v) => patchDropdown({ rowPadding: v.split(/[,，\s]+/).map(Number).filter(Number.isFinite) })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('过渡动画', 'Transition Animation')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><BoolRow label={L('启用', 'Available')} value={bool(ddTransition.enabled, false)} onChange={(v) => patchDropdownNested('transition', { enabled: v })} /></Row>
              <Row><NumberRow label={L('周期', 'Cycle')} value={num(ddTransition.duration, 500)} min={0} onChange={(v) => patchDropdownNested('transition', { duration: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={str(ddLabel.color, '#5bb5f9')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDropdownNested('labelStyle', { color: v })} /></Row>
              <Row><FontRow label={L('字体', 'Font')} value={str(ddLabel.font, '14px arial, sans-serif')} locale={locale} onChange={(v) => patchDropdownNested('labelStyle', { font: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><SelectRow label={L('对齐方式', 'Alignment')} value={str(ddLabel.align, 'left')} options={alignOptions} onChange={(v) => patchDropdownNested('labelStyle', { align: v })} /></Row>
                <Row><SelectRow label={L('溢出', 'Overflow')} value={str(ddLabel.overflow, 'clip')} options={[
                  { value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') },
                ]} onChange={(v) => patchDropdownNested('labelStyle', { overflow: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddHover.labelColor, '#5bb5f9')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDropdownNested('hoverStyle', { labelColor: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddHover.background, DROPDOWN_HOVER_BG)} fallback={DROPDOWN_HOVER_BG} locale={locale} onChange={(v) => patchDropdownNested('hoverStyle', { background: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddSelect.labelColor, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(v) => patchDropdownNested('selectStyle', { labelColor: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddSelect.background, DROPDOWN_SELECT_BG)} fallback={DROPDOWN_SELECT_BG} locale={locale} onChange={(v) => patchDropdownNested('selectStyle', { background: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(ddDisabled.labelColor, 'rgba(120,128,136,0.6)')} fallback="rgba(120,128,136,0.6)" locale={locale} onChange={(v) => patchDropdownNested('disabledStyle', { labelColor: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddDisabled.background, '')} fallback={DROPDOWN_HOVER_BG} locale={locale} onChange={(v) => patchDropdownNested('disabledStyle', { background: v })} /></Row>
              <Row><SelectRow label={L('鼠标样式', 'Cursor Style')} value={normalizeCursor(ddDisabled.cursor, 'not-allowed')} options={cursorOptions} onChange={(v) => patchDropdownNested('disabledStyle', { cursor: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('宽度', 'Width')} value={num(ddIcon.width, 12)} min={0} onChange={(v) => patchDropdownNested('iconStyle', { width: v })} /></Row>
                <Row><NumberRow label={L('高度', 'Height')} value={num(ddIcon.height, 12)} min={0} onChange={(v) => patchDropdownNested('iconStyle', { height: v })} /></Row>
                <Row><NumberRow label={L('右间隔', 'Right Interval')} value={num(ddIcon.rightGap, 4)} min={0} onChange={(v) => patchDropdownNested('iconStyle', { rightGap: v })} /></Row>
                <Row><NumberRow label={L('横偏移', 'Horizontal Offset')} value={num(ddIcon.offsetX, 0)} onChange={(v) => patchDropdownNested('iconStyle', { offsetX: v })} /></Row>
                <Row><NumberRow label={L('纵偏移', 'Vertical Offset')} value={num(ddIcon.offsetY, 0)} onChange={(v) => patchDropdownNested('iconStyle', { offsetY: v })} /></Row>
              </div>
              <Row><BoolRow label={L('遮罩', 'Mask')} value={bool(ddIcon.mask, true)} onChange={(v) => patchDropdownNested('iconStyle', { mask: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('徽章样式', 'Badge Style')} defaultOpen={false}>
            <div className="grid grid-cols-2 gap-1.5">
              <Row><NumberRow label={L('宽度', 'Width')} value={num(ddBadge.width, 16)} min={0} onChange={(v) => patchDropdownNested('badgeStyle', { width: v })} /></Row>
              <Row><NumberRow label={L('高度', 'Height')} value={num(ddBadge.height, 16)} min={0} onChange={(v) => patchDropdownNested('badgeStyle', { height: v })} /></Row>
              <Row><NumberRow label={L('间距', 'Gap')} value={num(ddBadge.gap, 6)} min={0} onChange={(v) => patchDropdownNested('badgeStyle', { gap: v })} /></Row>
              <Row><NumberRow label={L('右间隔', 'Right Interval')} value={num(ddBadge.rightGap, 10)} min={0} onChange={(v) => patchDropdownNested('badgeStyle', { rightGap: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('分隔线样式', 'Separator Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('宽度', 'Width')} value={num(ddSeparator.width, 1)} min={0} step={0.5} onChange={(v) => patchDropdownNested('separatorStyle', { width: v })} /></Row>
                <Row><NumberRow label={L('内边距', 'Padding')} value={num(Array.isArray(ddSeparator.padding) ? (ddSeparator.padding as number[])[0] : ddSeparator.padding, 8)} min={0} onChange={(v) => patchDropdownNested('separatorStyle', { padding: [v, 20] })} /></Row>
              </div>
              <Row><ColorRow label={L('颜色', 'Color')} value={str(ddSeparator.color, 'rgba(138,204,255,0.2)')} fallback="rgba(138,204,255,0.2)" locale={locale} onChange={(v) => patchDropdownNested('separatorStyle', { color: v })} /></Row>
              <Row><SelectRow label={L('线帽样式', 'Cap Style')} value={str(ddSeparator.cap, 'round')} options={[
                { value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方型', 'Square') },
              ]} onChange={(v) => patchDropdownNested('separatorStyle', { cap: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('标题样式', 'Title Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={str(ddTitle.color, 'rgba(163,215,255,0.6)')} fallback="rgba(163,215,255,0.6)" locale={locale} onChange={(v) => patchDropdownNested('titleStyle', { color: v })} /></Row>
              <Row><ColorRow label={L('背景', 'Background')} value={str(ddTitle.background, DROPDOWN_TITLE_BG)} fallback={DROPDOWN_TITLE_BG} locale={locale} onChange={(v) => patchDropdownNested('titleStyle', { background: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('缩进', 'Indent')} value={num(ddTitle.indent, 0)} min={0} onChange={(v) => patchDropdownNested('titleStyle', { indent: v })} /></Row>
                <Row><NumberRow label={L('行高', 'Rowheight')} value={num(ddTitle.rowHeight, 40)} min={12} onChange={(v) => patchDropdownNested('titleStyle', { rowHeight: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('空状态样式', 'Empty Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><TopMenuImageUpload label={L('图片', 'Image')} value={str(ddEmpty.image, '')} locale={locale} kind="image" onChange={(v) => patchDropdownNested('emptyStyle', { image: v || undefined })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('宽度', 'Width')} value={num(ddEmpty.width, 130)} min={0} onChange={(v) => patchDropdownNested('emptyStyle', { width: v })} /></Row>
                <Row><NumberRow label={L('高度', 'Height')} value={num(ddEmpty.height, 135)} min={0} onChange={(v) => patchDropdownNested('emptyStyle', { height: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('行拖拽样式', 'Row Drag Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><SelectRow label={L('鼠标样式', 'Cursor Style')} value={normalizeCursor(ddRowDrag.cursor, 'move')} options={cursorOptions} onChange={(v) => patchDropdownNested('rowDragStyle', { cursor: v })} /></Row>
              <Row><ColorRow label={L('拖拽提示颜色', 'Drag To Prompt Color')} value={str(ddRowDrag.dropLineColor, '#5bb5f9')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchDropdownNested('rowDragStyle', { dropLineColor: v })} /></Row>
              <Row><NumberRow label={L('拖拽行透明度', 'Dragging Row Opacity')} value={num(ddRowDrag.draggingRowOpacity, 0.5)} min={0} max={1} step={0.05} onChange={(v) => patchDropdownNested('rowDragStyle', { draggingRowOpacity: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
                <BoolRow label={L('可滚动', 'Scrollable')} value={bool(ddScroll.scrollable, true)} onChange={(v) => patchDropdownNested('scrollbarStyle', { scrollable: v })} />
                <BoolRow label={L('可平移', 'Can Be Translation')} value={bool(ddScroll.pannable, true)} onChange={(v) => patchDropdownNested('scrollbarStyle', { pannable: v })} />
                <BoolRow label={L('自动隐藏', 'Automatic Hiding')} value={bool(ddScroll.autoHideScrollbar, false)} onChange={(v) => patchDropdownNested('scrollbarStyle', { autoHideScrollbar: v })} />
                <BoolRow label={L('惯性滚动', 'Inertial Scrolling')} value={bool(ddScroll.momentumScroll, true)} onChange={(v) => patchDropdownNested('scrollbarStyle', { momentumScroll: v })} />
                <BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={bool(ddScroll.stopPropagation, false)} onChange={(v) => patchDropdownNested('scrollbarStyle', { stopPropagation: v })} />
                <BoolRow label={L('清空时重置', 'Reset When Empty')} value={bool(ddScroll.resetWhenClear, true)} onChange={(v) => patchDropdownNested('scrollbarStyle', { resetWhenClear: v })} />
              </div>
              <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={str(ddScroll.scrollbarColor, 'rgba(255,255,255,0.1)')} fallback="rgba(255,255,255,0.1)" locale={locale} onChange={(v) => patchDropdownNested('scrollbarStyle', { scrollbarColor: v })} /></Row>
              <div className="grid grid-cols-2 gap-1.5">
                <Row><NumberRow label={L('滚动条边距', 'Scrollbar Gap')} value={num(ddScroll.scrollbarGap, 0)} min={0} onChange={(v) => patchDropdownNested('scrollbarStyle', { scrollbarGap: v })} /></Row>
                <Row><NumberRow label={L('滚动条宽度', 'Scrollbar Width')} value={num(ddScroll.scrollbarWidth, 6)} min={1} onChange={(v) => patchDropdownNested('scrollbarStyle', { scrollbarWidth: v })} /></Row>
                <Row><NumberRow label={L('滚动速率', 'Rolling Rate')} value={num(ddScroll.scrollSpeed, 1)} min={0} step={0.1} onChange={(v) => patchDropdownNested('scrollbarStyle', { scrollSpeed: v })} /></Row>
                <Row><BoolRow label={L('绝对宽度', 'Absolute Width')} value={bool(ddScroll.scrollbarWidthAbsolute, false)} onChange={(v) => patchDropdownNested('scrollbarStyle', { scrollbarWidthAbsolute: v })} /></Row>
              </div>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
        </>
      ) : null}
    </div>
  )
}
