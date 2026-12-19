import type { Node2D } from '@twin-studio/schema'
import { Bold, Italic } from 'lucide-react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import { TransferIconUpload } from '@/components/inspector/TransferIconUpload'

function Row(props: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{props.children}</div>
}
function NumberRow(props: { label: string; value: number; min?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <DraftNumberInput value={props.value} min={props.min} step={props.step ?? 1} onValueChange={props.onChange}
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
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-[10px] text-slate-300">{props.label}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="max-w-[96px] truncate font-mono text-[9px] text-slate-500">{formatPaintDisplay(raw, props.fallback, props.locale)}</span>
        <GradientColorPicker value={raw} fallback={props.fallback} allowGradient onChange={props.onChange}
          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent" />
      </div>
    </div>
  )
}
function TextRow(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <input value={props.value} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
    </label>
  )
}
function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }
function normalizePadding(value: unknown, fallback: number[]): [number, number, number, number] {
  if (Array.isArray(value)) {
    const nums = value.map((v) => num(v, fallback[0] ?? 0))
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0]
  }
  const f = fallback[0] ?? 0
  return [f, f, f, f]
}
function parseFont(font: string | undefined) {
  const raw = (font ?? '').trim() || '14px arial, sans-serif'
  let fontSize = 14
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  const rest: string[] = []
  for (const t of raw.split(/\s+/)) {
    if (/^\d+(?:\.\d+)?px$/i.test(t)) fontSize = parseFloat(t)
    else if (t.toLowerCase() === 'bold' || /^[6-9]00$/.test(t)) fontWeight = 'bold'
    else if (t.toLowerCase() === 'italic' || t.toLowerCase() === 'oblique') fontStyle = 'italic'
    else rest.push(t)
  }
  return { fontFamily: rest.join(' ') || 'arial, sans-serif', fontSize: Math.max(6, fontSize), fontWeight, fontStyle }
}
function serializeFont(p: ReturnType<typeof parseFont>) {
  return `${p.fontStyle === 'italic' ? 'italic ' : ''}${p.fontWeight === 'bold' ? 'bold ' : ''}${Math.round(p.fontSize)}px ${p.fontFamily}`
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
        <button type="button" aria-label={en ? 'Bold' : '加粗'} aria-pressed={parts.fontWeight === 'bold'}
          onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontWeight === 'bold' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
          <Bold className="size-3.5" />
        </button>
        <button type="button" aria-label={en ? 'Italic' : '倾斜'} aria-pressed={parts.fontStyle === 'italic'}
          onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${parts.fontStyle === 'italic' ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'}`}>
          <Italic className="size-3.5" />
        </button>
      </div>
      <label className="flex items-center gap-2">
        <span className="w-10 shrink-0 text-[10px] text-slate-400">{en ? 'Font Size' : '字号'}</span>
        <input
          type="range"
          min={6}
          max={96}
          step={1}
          value={parts.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
          className="min-w-0 flex-1 accent-sky-500"
        />
        <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{parts.fontSize}px</span>
      </label>
    </div>
  )
}
const DEFAULT_STYLES: Record<string, Record<string, unknown>> = {
  transferHeadStyle: {
    height: 36, background: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(78,156,240,0.3) 12%, rgba(66,136,235,0.2) 88%, rgba(72,149,238,0.3) 100%)', checkIconWidth: 14, checkIconHeight: 14, checkIconLeftGap: 8, checkIconRightGap: 8,
    sourceTitle: 'Source', targetTitle: 'Target', titleFont: '14px arial, sans-serif', titleColor: '#ffffff',
    selectedNumFont: '14px sans-serif, Arial', selectedNumColor: 'rgba(255,255,255,0.5)', totalNumFont: '14px sans-serif, Arial', totalNumColor: 'rgba(255,255,255,0.5)',
  },
  transferInputStyle: { visible: true, height: 32, background: 'rgba(39,100,179,0.15)', padding: [8, 8, 8, 8], placeholderLabelColor: 'rgba(163,215,255,0.6)' },
  transferBodyStyle: {
    rowIcon: '', background: 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)', disabledMaskColor: 'rgba(0,0,0,0.5)', font: '14px arial, sans-serif',
    color: 'rgb(135,151,173)', rowHeight: 36, rowBackgroundPattern: [], rowClipRadius: 0,
    checkIconWidth: 14, checkIconHeight: 14, checkIconLeftGap: 8, checkIconRightGap: 8,
  },
  transferEmptyStyle: { offsetX: 0, offsetY: 0, label: '', labelFont: '14px arial, sans-serif', labelColor: '#64748b', image: 'drawing.emptyList', width: 130, height: 135 },
  transferButtonStyle: { leftTransferButton: '', rightTransferButton: '', color: '#5bb5f9', gap: 27, width: 40, height: 35, cornerRadius: 2, borderWidth: 0 },
  transferHoverStyle: { cursor: 'pointer', transferButtonColor: '#7BC3FA' },
  transferDisabledStyle: { cursor: 'not-allowed', transferButtonColor: 'rgba(120,128,136,0.2)' },
  transferScrollbarStyle: {
    scrollable: true, pannable: true, scrollbarColor: '#0097f7', scrollbarGap: 0, scrollbarWidth: 4, scrollbarWidthAbsolute: false,
    scrollbarInteractiveSize: 6, scrollSpeed: 1, autoHideScrollbar: false, momentumScroll: true, stopPropagation: false, resetWhenClear: false,
    padding: [0, 0, 0, 0], trackStyle: { color: '', cornerRadius: 0, extendSize: 0 }, hoverStyle: { color: '' }, activeStyle: { color: '' },
    autoScrollStyle: { direction: '', step: 1, pauseWhenHover: true, animationType: 'loop', walkDistance: 20, pauseDuration: 1000 },
  },
}

export function TransferStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const get = (key: string): Record<string, unknown> => ({ ...DEFAULT_STYLES[key], ...asRecord(wc[key]) })
  const patch = (key: string, p: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), [key]: { ...get(key), ...p } } })
  const patchNested = (key: string, nested: string, p: Record<string, unknown>) => {
    const cur = asRecord(get(key)[nested])
    patch(key, { [nested]: { ...cur, ...p } })
  }
  const head = get('transferHeadStyle')
  const input = get('transferInputStyle')
  const body = get('transferBodyStyle')
  const empty = get('transferEmptyStyle')
  const button = get('transferButtonStyle')
  const hover = get('transferHoverStyle')
  const disabled = get('transferDisabledStyle')
  const scroll = get('transferScrollbarStyle')
  const scrollPad = normalizePadding(scroll.padding, [0, 0, 0, 0])
  const inputPad = normalizePadding(input.padding, [8, 35, 8, 35])
  const track = asRecord(scroll.trackStyle)
  const scrollHover = asRecord(scroll.hoverStyle)
  const scrollActive = asRecord(scroll.activeStyle)
  const auto = asRecord(scroll.autoScrollStyle)
  const padLabels = en ? ['Top', 'Right', 'Bottom', 'Left'] : ['上', '右', '下', '左']
  const cursorOptions = [
    { value: 'pointer', label: L('手形', 'Pointer') },
    { value: 'default', label: L('默认', 'Default') },
    { value: 'not-allowed', label: L('禁用', 'Not Allowed') },
    { value: 'move', label: L('移动', 'Move') },
  ]
  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('头部样式', 'Head Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('高度', 'Height')} value={num(head.height, 36)} min={16} onChange={(v) => patch('transferHeadStyle', { height: v })} /></Row>
            <Row><NumberRow label={L('复选框宽', 'Check Icon Width')} value={num(head.checkIconWidth, 16)} min={4} onChange={(v) => patch('transferHeadStyle', { checkIconWidth: v })} /></Row>
            <Row><NumberRow label={L('复选框高', 'Check Icon Height')} value={num(head.checkIconHeight, 16)} min={4} onChange={(v) => patch('transferHeadStyle', { checkIconHeight: v })} /></Row>
            <Row><NumberRow label={L('复选框左间距', 'Check Icon Left Gap')} value={num(head.checkIconLeftGap, 16)} min={0} onChange={(v) => patch('transferHeadStyle', { checkIconLeftGap: v })} /></Row>
            <Row><NumberRow label={L('复选框右间距', 'Check Icon Right Gap')} value={num(head.checkIconRightGap, 16)} min={0} onChange={(v) => patch('transferHeadStyle', { checkIconRightGap: v })} /></Row>
          </div>
          <Row><ColorRow label={L('背景', 'Background')} value={str(head.background, '#1e293b')} fallback="#1e293b" locale={locale} onChange={(v) => patch('transferHeadStyle', { background: v })} /></Row>
          <Row><TextRow label={L('源标题', 'Source Title')} value={str(head.sourceTitle, 'Source')} onChange={(v) => patch('transferHeadStyle', { sourceTitle: v })} /></Row>
          <Row><TextRow label={L('目标标题', 'Target Title')} value={str(head.targetTitle, 'Target')} onChange={(v) => patch('transferHeadStyle', { targetTitle: v })} /></Row>
          <Row><FontRow label={L('标题字体', 'Title Font')} value={str(head.titleFont, '14px arial, sans-serif')} locale={locale} onChange={(v) => patch('transferHeadStyle', { titleFont: v })} /></Row>
          <Row><ColorRow label={L('标题颜色', 'Title Color')} value={str(head.titleColor, '#8797ad')} fallback="#8797ad" locale={locale} onChange={(v) => patch('transferHeadStyle', { titleColor: v })} /></Row>
          <Row><FontRow label={L('已选数量字体', 'Selected Count Font')} value={str(head.selectedNumFont, '14px sans-serif, Arial')} locale={locale} onChange={(v) => patch('transferHeadStyle', { selectedNumFont: v })} /></Row>
          <Row><ColorRow label={L('已选数量颜色', 'Selected Count Color')} value={str(head.selectedNumColor, '#8797ad')} fallback="#8797ad" locale={locale} onChange={(v) => patch('transferHeadStyle', { selectedNumColor: v })} /></Row>
          <Row><FontRow label={L('总数量字体', 'Total Count Font')} value={str(head.totalNumFont, '14px sans-serif, Arial')} locale={locale} onChange={(v) => patch('transferHeadStyle', { totalNumFont: v })} /></Row>
          <Row><ColorRow label={L('总数量颜色', 'Total Count Color')} value={str(head.totalNumColor, '#8797ad')} fallback="#8797ad" locale={locale} onChange={(v) => patch('transferHeadStyle', { totalNumColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('输入框样式', 'Input Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><BoolRow label={L('可见', 'Visible')} value={bool(input.visible, true)} onChange={(v) => patch('transferInputStyle', { visible: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('高度', 'Height')} value={num(input.height, 38)} min={16} onChange={(v) => patch('transferInputStyle', { height: v })} /></Row>
          </div>
          <Row><ColorRow label={L('背景', 'Background')} value={str(input.background, '#0f172a')} fallback="#0f172a" locale={locale} onChange={(v) => patch('transferInputStyle', { background: v })} /></Row>
          <Row><ColorRow label={L('占位颜色', 'Placeholder Color')} value={str(input.placeholderLabelColor, '#64748b')} fallback="#64748b" locale={locale} onChange={(v) => patch('transferInputStyle', { placeholderLabelColor: v })} /></Row>
          <div className="grid grid-cols-4 gap-1.5">
            {inputPad.map((v, i) => (
              <NumberRow key={i} label={`${L('内边距', 'Padding')} ${padLabels[i] ?? i + 1}`} value={v} min={0}
                onChange={(x) => { const n = [...inputPad]; n[i] = x; patch('transferInputStyle', { padding: n }) }} />
            ))}
          </div>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('列表样式', 'List Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TransferIconUpload value={str(body.rowIcon, '')} locale={locale} kind="icon" onChange={(v) => patch('transferBodyStyle', { rowIcon: v })} /></Row>
          <Row><ColorRow label={L('背景', 'Background')} value={str(body.background, '#1e293b')} fallback="#1e293b" locale={locale} onChange={(v) => patch('transferBodyStyle', { background: v })} /></Row>
          <Row><ColorRow label={L('禁用遮罩', 'Disabled Mask')} value={str(body.disabledMaskColor, 'rgba(0,0,0,0.5)')} fallback="rgba(0,0,0,0.5)" locale={locale} onChange={(v) => patch('transferBodyStyle', { disabledMaskColor: v })} /></Row>
          <Row><ColorRow label={L('文字颜色', 'Text Color')} value={str(body.color, 'rgb(135,151,173)')} fallback="rgb(135,151,173)" locale={locale} onChange={(v) => patch('transferBodyStyle', { color: v })} /></Row>
          <Row><FontRow label={L('字体', 'Font')} value={str(body.font, '14px arial, sans-serif')} locale={locale} onChange={(v) => patch('transferBodyStyle', { font: v })} /></Row>
          <Row><TextRow label={L('行背景颜色', 'Row Background Pattern')} value={(Array.isArray(body.rowBackgroundPattern) ? body.rowBackgroundPattern : []).join(', ')} placeholder="#123456, #abcdef" onChange={(v) => patch('transferBodyStyle', { rowBackgroundPattern: v.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean) })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('行高', 'Row Height')} value={num(body.rowHeight, 36)} min={16} onChange={(v) => patch('transferBodyStyle', { rowHeight: v })} /></Row>
            <Row><NumberRow label={L('行圆角', 'Row Corner Radius')} value={num(body.rowClipRadius, 0)} min={0} onChange={(v) => patch('transferBodyStyle', { rowClipRadius: v })} /></Row>
            <Row><NumberRow label={L('复选框宽', 'Check Icon Width')} value={num(body.checkIconWidth, 14)} min={4} onChange={(v) => patch('transferBodyStyle', { checkIconWidth: v })} /></Row>
            <Row><NumberRow label={L('复选框高', 'Check Icon Height')} value={num(body.checkIconHeight, 14)} min={4} onChange={(v) => patch('transferBodyStyle', { checkIconHeight: v })} /></Row>
            <Row><NumberRow label={L('复选框左间距', 'Check Icon Left Gap')} value={num(body.checkIconLeftGap, 8)} min={0} onChange={(v) => patch('transferBodyStyle', { checkIconLeftGap: v })} /></Row>
            <Row><NumberRow label={L('复选框右间距', 'Check Icon Right Gap')} value={num(body.checkIconRightGap, 8)} min={0} onChange={(v) => patch('transferBodyStyle', { checkIconRightGap: v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('空状态样式', 'Empty Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TransferIconUpload value={str(empty.image, '')} locale={locale} kind="image" onChange={(v) => patch('transferEmptyStyle', { image: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(empty.width, 130)} min={0} onChange={(v) => patch('transferEmptyStyle', { width: v })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(empty.height, 135)} min={0} onChange={(v) => patch('transferEmptyStyle', { height: v })} /></Row>
            <Row><NumberRow label={L('横偏移', 'Offset X')} value={num(empty.offsetX, 0)} onChange={(v) => patch('transferEmptyStyle', { offsetX: v })} /></Row>
            <Row><NumberRow label={L('纵偏移', 'Offset Y')} value={num(empty.offsetY, 0)} onChange={(v) => patch('transferEmptyStyle', { offsetY: v })} /></Row>
          </div>
          <Row><TextRow label={L('文本', 'Label')} value={str(empty.label, '')} onChange={(v) => patch('transferEmptyStyle', { label: v })} /></Row>
          <Row><FontRow label={L('字体', 'Font')} value={str(empty.labelFont, '14px arial, sans-serif')} locale={locale} onChange={(v) => patch('transferEmptyStyle', { labelFont: v })} /></Row>
          <Row><ColorRow label={L('文字颜色', 'Text Color')} value={str(empty.labelColor, '#64748b')} fallback="#64748b" locale={locale} onChange={(v) => patch('transferEmptyStyle', { labelColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('穿梭按钮样式', 'Transfer Button Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TransferIconUpload value={str(button.leftTransferButton, '')} locale={locale} kind="icon" onChange={(v) => patch('transferButtonStyle', { leftTransferButton: v })} /></Row>
          <Row><TransferIconUpload value={str(button.rightTransferButton, '')} locale={locale} kind="icon" onChange={(v) => patch('transferButtonStyle', { rightTransferButton: v })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={str(button.color, 'rgb(43,156,242)')} fallback="rgb(43,156,242)" locale={locale} onChange={(v) => patch('transferButtonStyle', { color: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('宽度', 'Width')} value={num(button.width, 40)} min={8} onChange={(v) => patch('transferButtonStyle', { width: v })} /></Row>
            <Row><NumberRow label={L('高度', 'Height')} value={num(button.height, 35)} min={8} onChange={(v) => patch('transferButtonStyle', { height: v })} /></Row>
            <Row><NumberRow label={L('间距', 'Gap')} value={num(button.gap, 27)} min={0} onChange={(v) => patch('transferButtonStyle', { gap: v })} /></Row>
            <Row><NumberRow label={L('圆角', 'Corner Radius')} value={num(button.cornerRadius, 2)} min={0} onChange={(v) => patch('transferButtonStyle', { cornerRadius: v })} /></Row>
            <Row><NumberRow label={L('边框宽度', 'Border Width')} value={num(button.borderWidth, 0)} min={0} onChange={(v) => patch('transferButtonStyle', { borderWidth: v })} /></Row>
          </div>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><SelectRow label={L('鼠标样式', 'Cursor')} value={str(hover.cursor, 'pointer')} options={cursorOptions} onChange={(v) => patch('transferHoverStyle', { cursor: v })} /></Row>
          <Row><ColorRow label={L('按钮颜色', 'Transfer Button Color')} value={str(hover.transferButtonColor, '#63a4ff')} fallback="#63a4ff" locale={locale} onChange={(v) => patch('transferHoverStyle', { transferButtonColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><SelectRow label={L('鼠标样式', 'Cursor')} value={str(disabled.cursor, 'not-allowed')} options={cursorOptions} onChange={(v) => patch('transferDisabledStyle', { cursor: v })} /></Row>
          <Row><ColorRow label={L('按钮颜色', 'Transfer Button Color')} value={str(disabled.transferButtonColor, '#e84646')} fallback="#e84646" locale={locale} onChange={(v) => patch('transferDisabledStyle', { transferButtonColor: v })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('滚动样式', 'Scroll Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
            <BoolRow label={L('可滚动', 'Scrollable')} value={bool(scroll.scrollable, true)} onChange={(v) => patch('transferScrollbarStyle', { scrollable: v })} />
            <BoolRow label={L('可平移', 'Pannable')} value={bool(scroll.pannable, true)} onChange={(v) => patch('transferScrollbarStyle', { pannable: v })} />
            <BoolRow label={L('绝对高', 'Absolute Height')} value={bool(scroll.scrollbarWidthAbsolute, false)} onChange={(v) => patch('transferScrollbarStyle', { scrollbarWidthAbsolute: v })} />
            <BoolRow label={L('自动隐藏', 'Auto Hide')} value={bool(scroll.autoHideScrollbar, false)} onChange={(v) => patch('transferScrollbarStyle', { autoHideScrollbar: v })} />
            <BoolRow label={L('惯性滚动', 'Momentum Scroll')} value={bool(scroll.momentumScroll, true)} onChange={(v) => patch('transferScrollbarStyle', { momentumScroll: v })} />
            <BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={bool(scroll.stopPropagation, false)} onChange={(v) => patch('transferScrollbarStyle', { stopPropagation: v })} />
            <BoolRow label={L('清空时重置', 'Reset When Clear')} value={bool(scroll.resetWhenClear, false)} onChange={(v) => patch('transferScrollbarStyle', { resetWhenClear: v })} />
          </div>
          <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={str(scroll.scrollbarColor, '#0097f7')} fallback="#0097f7" locale={locale} onChange={(v) => patch('transferScrollbarStyle', { scrollbarColor: v })} /></Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><NumberRow label={L('滚动条边距', 'Scrollbar Gap')} value={num(scroll.scrollbarGap, 0)} min={0} onChange={(v) => patch('transferScrollbarStyle', { scrollbarGap: v })} /></Row>
            <Row><NumberRow label={L('滚动条宽', 'Scrollbar Width')} value={num(scroll.scrollbarWidth, 4)} min={1} onChange={(v) => patch('transferScrollbarStyle', { scrollbarWidth: v })} /></Row>
            <Row><NumberRow label={L('交互大小', 'Interaction Size')} value={num(scroll.scrollbarInteractiveSize, 6)} min={0} onChange={(v) => patch('transferScrollbarStyle', { scrollbarInteractiveSize: v })} /></Row>
            <Row><NumberRow label={L('滚动速率', 'Scroll Speed')} value={num(scroll.scrollSpeed, 1)} min={0} step={0.1} onChange={(v) => patch('transferScrollbarStyle', { scrollSpeed: v })} /></Row>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {scrollPad.map((v, i) => (
              <NumberRow key={i} label={`${L('内边距', 'Padding')} ${padLabels[i] ?? i + 1}`} value={v} min={0}
                onChange={(x) => { const n = [...scrollPad]; n[i] = x; patch('transferScrollbarStyle', { padding: n }) }} />
            ))}
          </div>
          <CollapsibleInspectorGroup title={L('轨道样式', 'Track Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={str(track.color, '')} fallback="#ffffff" locale={locale} onChange={(v) => patchNested('transferScrollbarStyle', 'trackStyle', { color: v })} /></Row>
              <Row><NumberRow label={L('圆角半径', 'Corner Radius')} value={num(track.cornerRadius, 0)} min={0} onChange={(v) => patchNested('transferScrollbarStyle', 'trackStyle', { cornerRadius: v })} /></Row>
              <Row><NumberRow label={L('扩展大小', 'Extend Size')} value={num(track.extendSize, 0)} min={0} onChange={(v) => patchNested('transferScrollbarStyle', 'trackStyle', { extendSize: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={str(scrollHover.color, '')} fallback="#ffffff" locale={locale} onChange={(v) => patchNested('transferScrollbarStyle', 'hoverStyle', { color: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('按下样式', 'Active Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><ColorRow label={L('颜色', 'Color')} value={str(scrollActive.color, '')} fallback="#ffffff" locale={locale} onChange={(v) => patchNested('transferScrollbarStyle', 'activeStyle', { color: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Auto Scroll Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><SelectRow label={L('方向', 'Direction')} value={str(auto.direction, '')} options={[
                { value: '', label: L('无', 'None') }, { value: 'h', label: L('横向', 'Horizontal') }, { value: 'v', label: L('纵向', 'Vertical') },
              ]} onChange={(v) => patchNested('transferScrollbarStyle', 'autoScrollStyle', { direction: v })} /></Row>
              <Row><NumberRow label={L('步进', 'Step')} value={num(auto.step, 1)} min={0} onChange={(v) => patchNested('transferScrollbarStyle', 'autoScrollStyle', { step: v })} /></Row>
              <Row><BoolRow label={L('悬浮时暂停', 'Pause On Hover')} value={bool(auto.pauseWhenHover, true)} onChange={(v) => patchNested('transferScrollbarStyle', 'autoScrollStyle', { pauseWhenHover: v })} /></Row>
              <Row><SelectRow label={L('动画类型', 'Animation Type')} value={str(auto.animationType, 'loop')} options={[
                { value: 'loop', label: L('循环', 'Loop') }, { value: 'pingpong', label: L('往复', 'Ping Pong') }, { value: 'walk-stop', label: L('步进暂停', 'Walk Stop') },
              ]} onChange={(v) => patchNested('transferScrollbarStyle', 'autoScrollStyle', { animationType: v })} /></Row>
              <Row><NumberRow label={L('每次滚动距离', 'Walk Distance')} value={num(auto.walkDistance, 20)} min={1} onChange={(v) => patchNested('transferScrollbarStyle', 'autoScrollStyle', { walkDistance: v })} /></Row>
              <Row><NumberRow label={L('暂停时长', 'Pause Duration')} value={num(auto.pauseDuration, 1000)} min={0} step={50} onChange={(v) => patchNested('transferScrollbarStyle', 'autoScrollStyle', { pauseDuration: v })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
