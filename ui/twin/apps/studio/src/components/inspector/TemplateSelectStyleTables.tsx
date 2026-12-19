import type { Node2D } from '@twin-studio/schema'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { ColorArrayField } from '@/components/inspector/ArrayEditorFields'
import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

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
function parseFont(raw: unknown) {
  const text = str(raw, '14px arial, sans-serif')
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
function TextRow({ label, value, placeholder, onChange }: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={label}>{label}</span>
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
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
function FontRow({ label, value, locale, onChange }: { label: string; value: string; locale: string; onChange: (v: string) => void }) {
  const parts = parseFont(value)
  const update = (patch: Partial<typeof parts>) => onChange(buildFont({ ...parts, ...patch }))
  return (
    <div className="space-y-1">
      <span className="block break-words text-[10px] leading-3 text-slate-300" title={label}>{label}</span>
      <FontFamilySelect value={parts.fontFamily} onChange={(v) => update({ fontFamily: v })} locale={locale} />
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={() => update({ bold: !parts.bold })}
          className={`h-6 w-7 rounded border text-[10px] font-bold ${parts.bold ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300'}`}>B</button>
        <button type="button" onClick={() => update({ italic: !parts.italic })}
          className={`h-6 w-7 rounded border text-[10px] italic ${parts.italic ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300'}`}>I</button>
        <input type="range" min={6} max={96} step={1} value={parts.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })} className="min-w-0 flex-1 accent-sky-500" />
        <span className="w-8 text-right text-[10px] text-sky-300">{parts.fontSize}px</span>
      </div>
    </div>
  )
}

export function TemplateSelectDropdownIconEditor({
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
  const iconStyle = record(wc.dropdownIconStyle)
  const patch = (next: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...wc, dropdownIconStyle: { ...iconStyle, ...next } } })
  const cursorOptions = [
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'text', label: L('文本', 'Text') },
    { value: 'default', label: L('默认', 'Default') },
  ]
  return (
    <div className="space-y-2">
      <CollapseImageDropField label={L('图标', 'Icon')} value={str(iconStyle.icon, '')} locale={locale} kind="icon" onChange={(v) => patch({ icon: v })} />
      <Row><ColorRow label={L('颜色', 'Color')} value={str(iconStyle.color, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patch({ color: v })} /></Row>
      <div className="grid grid-cols-2 gap-1.5">
        <Row><NumberRow label={L('宽度', 'Width')} value={num(iconStyle.width, 12)} min={4} onChange={(v) => patch({ width: v })} /></Row>
        <Row><NumberRow label={L('高度', 'Height')} value={num(iconStyle.height, 12)} min={4} onChange={(v) => patch({ height: v })} /></Row>
        <Row><NumberRow label={L('右间距', 'Right Gap')} value={num(iconStyle.rightGap, 8)} min={0} onChange={(v) => patch({ rightGap: v })} /></Row>
      </div>
      <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(iconStyle.cursor, 'pointer')} options={cursorOptions} onChange={(v) => patch({ cursor: v })} /></Row>
    </div>
  )
}

export function TemplateSelectDropdownPropertiesEditor({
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
  const dd = record(wc.dropdownProperties)
  const check = record(dd.labelStyle)
  const hover = record(dd.hoverStyle)
  const select = record(dd.selectStyle)
  const disabled = record(dd.disabledStyle)
  const icon = record(dd.iconStyle)
  const separator = record(dd.separatorStyle)
  const scroll = record(dd.scrollbarStyle)
  const patch = (next: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...wc, dropdownProperties: { ...dd, ...next } } })
  const patchNested = (key: string, next: Record<string, unknown>) =>
    patch({ [key]: { ...record(dd[key]), ...next } })
  const alignOptions = [
    { value: 'left', label: L('左对齐', 'Left') },
    { value: 'center', label: L('居中', 'Center') },
    { value: 'right', label: L('右对齐', 'Right') },
  ]
  const cursorOptions = [
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'text', label: L('文本', 'Text') },
    { value: 'default', label: L('默认', 'Default') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
  ]
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('弹框样式', 'Box Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Row><SelectRow label={L('对齐方式', 'Alignment')} value={str(dd['box.align'], 'left')} options={alignOptions} onChange={(v) => patch({ 'box.align': v })} /></Row>
            <Row><NumberRow label={L('边框宽度', 'Border Width')} value={num(dd['box.borderWidth'], 1)} min={0} onChange={(v) => patch({ 'box.borderWidth': v })} /></Row>
            <Row><NumberRow label={L('圆角半径', 'Corner Radius')} value={num(dd['box.cornerRadius'], 0)} min={0} onChange={(v) => patch({ 'box.cornerRadius': v })} /></Row>
            <Row><NumberRow label={L('最大高度', 'Max Height')} value={num(dd['box.maxHeight'], 320)} min={1} onChange={(v) => patch({ 'box.maxHeight': v })} /></Row>
          </div>
          <Row><ColorRow label={L('背景', 'Background')} value={str(dd['box.background'], '')} fallback="linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)" locale={locale} onChange={(v) => patch({ 'box.background': v })} /></Row>
          <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(dd['box.borderColor'], '')} fallback="rgba(91,181,249,0.2)" locale={locale} onChange={(v) => patch({ 'box.borderColor': v })} /></Row>
          <Row><BoolRow label={L('阴影', 'Shadow')} value={dd['box.shadow'] !== false} onChange={(v) => patch({ 'box.shadow': v })} /></Row>
          <Row><ColorRow label={L('阴影颜色', 'Shadow Color')} value={str(dd['box.shadowColor'], '')} fallback="rgba(9,18,41,0.80)" locale={locale} onChange={(v) => patch({ 'box.shadowColor': v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('阴影模糊', 'Shadow Blur')} value={num(dd['box.shadowBlur'], 12)} min={0} onChange={(v) => patch({ 'box.shadowBlur': v })} /></Row>
            <Row><NumberRow label={L('阴影横偏移', 'Shadow Offset X')} value={num(dd['box.shadowOffsetX'], 0)} onChange={(v) => patch({ 'box.shadowOffsetX': v })} /></Row>
            <Row><NumberRow label={L('阴影纵偏移', 'Shadow Offset Y')} value={num(dd['box.shadowOffsetY'], 4)} onChange={(v) => patch({ 'box.shadowOffsetY': v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('行样式', 'Row Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><NumberRow label={L('行高', 'Row Height')} value={num(dd.rowHeight, 36)} min={12} onChange={(v) => patch({ rowHeight: v })} /></Row>
          <Row><TextRow label={L('行内边距', 'Row Padding')} value={listNum(dd.rowPadding, [0, 20]).join(', ')} placeholder="0, 20" onChange={(v) => patch({ rowPadding: listNum(v, [0, 20]) })} /></Row>
          <ColorArrayField label={L('行背景样式', 'Row Background Style')} value={Array.isArray(dd.rowBackgroundPattern) ? dd.rowBackgroundPattern.map((x: unknown) => String(x ?? '')).filter(Boolean) : []} locale={locale} placeholder={L('暂无颜色', 'No Color')} onChange={(next) => patch({ rowBackgroundPattern: next })} />
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(check.color, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchNested('labelStyle', { color: v })} /></Row>
          <Row><FontRow label={L('字体', 'Font')} value={str(check.font, '14px arial, sans-serif')} locale={locale} onChange={(v) => patchNested('labelStyle', { font: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><SelectRow label={L('对齐方式', 'Alignment')} value={str(check.align, 'left')} options={alignOptions} onChange={(v) => patchNested('labelStyle', { align: v })} /></Row>
            <Row><SelectRow label={L('溢出', 'Overflow')} value={str(check.overflow, 'clip')} options={[{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }]} onChange={(v) => patchNested('labelStyle', { overflow: v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(hover.labelColor, '')} fallback="#5bb5f9" locale={locale} onChange={(v) => patchNested('hoverStyle', { labelColor: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(hover.background, '')} fallback="linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)" locale={locale} onChange={(v) => patchNested('hoverStyle', { background: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(select.labelColor, '')} fallback="rgb(255,255,255)" locale={locale} onChange={(v) => patchNested('selectStyle', { labelColor: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(select.background, '')} fallback="linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)" locale={locale} onChange={(v) => patchNested('selectStyle', { background: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('文本颜色', 'Text Color')} value={str(disabled.labelColor, '')} fallback="rgba(120,128,136,0.6)" locale={locale} onChange={(v) => patchNested('disabledStyle', { labelColor: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(disabled.background, '')} fallback="rgba(209,230,255,0.04)" locale={locale} onChange={(v) => patchNested('disabledStyle', { background: v })} /></Row>
          <Row><SelectRow label={L('光标样式', 'Cursor')} value={str(disabled.cursor, 'not-allowed')} options={cursorOptions} onChange={(v) => patchNested('disabledStyle', { cursor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <div className="grid grid-cols-2 gap-1.5">
          <Row><NumberRow label={L('宽度', 'Width')} value={num(icon.width, 12)} min={0} onChange={(v) => patchNested('iconStyle', { width: v })} /></Row>
          <Row><NumberRow label={L('高度', 'Height')} value={num(icon.height, 12)} min={0} onChange={(v) => patchNested('iconStyle', { height: v })} /></Row>
          <Row><NumberRow label={L('右间距', 'Right Gap')} value={num(icon.rightGap, 6)} min={0} onChange={(v) => patchNested('iconStyle', { rightGap: v })} /></Row>
          <Row><NumberRow label={L('横偏移', 'Offset X')} value={num(icon.offsetX, 0)} onChange={(v) => patchNested('iconStyle', { offsetX: v })} /></Row>
          <Row><NumberRow label={L('纵偏移', 'Offset Y')} value={num(icon.offsetY, 0)} onChange={(v) => patchNested('iconStyle', { offsetY: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('分割线样式', 'Separator Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(separator.width, 0)} min={0} step={0.1} onChange={(v) => patchNested('separatorStyle', { width: v })} /></Row>
            <Row><SelectRow label={L('线帽', 'Cap')} value={str(separator.cap, 'round')} options={[{ value: 'butt', label: 'butt' }, { value: 'round', label: 'round' }, { value: 'square', label: 'square' }]} onChange={(v) => patchNested('separatorStyle', { cap: v })} /></Row>
          </div>
          <Row><ColorRow label={L('颜色', 'Color')} value={str(separator.color, '')} fallback="rgba(138,204,255,0.2)" locale={locale} onChange={(v) => patchNested('separatorStyle', { color: v })} /></Row>
          <Row><TextRow label={L('内边距', 'Padding')} value={listNum(separator.padding, [8, 20]).join(', ')} onChange={(v) => patchNested('separatorStyle', { padding: listNum(v, [8, 20]) })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
            <BoolRow label={L('可滚动', 'Scrollable')} value={scroll.scrollable !== false} onChange={(v) => patchNested('scrollbarStyle', { scrollable: v })} />
            <BoolRow label={L('可拖拽平移', 'Pannable')} value={scroll.pannable !== false} onChange={(v) => patchNested('scrollbarStyle', { pannable: v })} />
            <BoolRow label={L('宽度绝对值', 'Absolute Width')} value={Boolean(scroll.scrollbarWidthAbsolute)} onChange={(v) => patchNested('scrollbarStyle', { scrollbarWidthAbsolute: v })} />
            <BoolRow label={L('自动隐藏', 'Auto Hide')} value={Boolean(scroll.autoHideScrollbar)} onChange={(v) => patchNested('scrollbarStyle', { autoHideScrollbar: v })} />
            <BoolRow label={L('惯性滚动', 'Momentum Scroll')} value={scroll.momentumScroll !== false} onChange={(v) => patchNested('scrollbarStyle', { momentumScroll: v })} />
            <BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={Boolean(scroll.stopPropagation)} onChange={(v) => patchNested('scrollbarStyle', { stopPropagation: v })} />
          </div>
          <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={str(scroll.scrollbarColor, '')} fallback="rgba(255,255,255,0.1)" locale={locale} onChange={(v) => patchNested('scrollbarStyle', { scrollbarColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('滚动条宽度', 'Scrollbar Width')} value={num(scroll.scrollbarWidth, 4)} min={0} onChange={(v) => patchNested('scrollbarStyle', { scrollbarWidth: v })} /></Row>
            <Row><NumberRow label={L('滚动条间距', 'Scrollbar Gap')} value={num(scroll.scrollbarGap, 0)} min={0} onChange={(v) => patchNested('scrollbarStyle', { scrollbarGap: v })} /></Row>
            <Row><NumberRow label={L('交互尺寸', 'Interactive Size')} value={num(scroll.scrollbarInteractiveSize, 6)} min={0} onChange={(v) => patchNested('scrollbarStyle', { scrollbarInteractiveSize: v })} /></Row>
            <Row><NumberRow label={L('滚动速度', 'Scroll Speed')} value={num(scroll.scrollSpeed, 1)} min={0} step={0.1} onChange={(v) => patchNested('scrollbarStyle', { scrollSpeed: v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
