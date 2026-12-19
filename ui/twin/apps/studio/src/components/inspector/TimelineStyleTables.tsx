import { Bold, Code2, Italic } from 'lucide-react'
import { useState } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { DashPatternField } from '@/components/inspector/ArrayEditorFields'
import { TimelineIconUpload } from '@/components/inspector/TimelineIconUpload'
import {
  DEFAULT_TIMELINE_AUTO_SCROLL_STYLE,
  DEFAULT_TIMELINE_CONNECT_LINE_STYLE,
  DEFAULT_TIMELINE_ICON_STYLE,
  DEFAULT_TIMELINE_LABEL_STYLE,
  DEFAULT_TIMELINE_PROGRESS_LINE_STYLE,
  DEFAULT_TIMELINE_SCROLLBAR_STYLE,
  DEFAULT_TIMELINE_SELECT_STYLE,
  DEFAULT_TIMELINE_TIME_LABEL_STYLE,
  DEFAULT_TIMELINE_TIME_LINE_STYLE,
  DEFAULT_TIMELINE_TRACK_STYLE,
  GradientColorPicker,
  formatPaintDisplay,
  normalizeTimelinePadding,
  parseTimelineFont,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }
function merge(base: Record<string, unknown>, value: unknown): Record<string, unknown> {
  const object = { ...base, ...asRecord(value) }
  for (const key of Object.keys(base)) if (object[key] === undefined) object[key] = base[key]
  return object
}
function serializeFont(parts: ReturnType<typeof parseTimelineFont>, patch: Partial<ReturnType<typeof parseTimelineFont>>) {
  const next = { ...parts, ...patch }
  return `${next.fontStyle === 'italic' ? 'italic ' : ''}${next.fontWeight === 'bold' ? 'bold ' : ''}${Math.round(next.fontSize)}px ${next.fontFamily}`
}

function Row(props: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{props.children}</div>
}
function NumberRow(props: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
      <DraftNumberInput value={props.value} min={props.min} max={props.max} step={props.step ?? 1} onValueChange={props.onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
    </label>
  )
}
function BoolRow(props: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-1.5 text-[10px] text-slate-300">
      <input type="checkbox" checked={props.value} onChange={(e) => props.onChange(e.target.checked)} className="mt-0.5 accent-sky-500" />
      <span className="min-w-0 break-words leading-3" title={props.label}>{props.label}</span>
    </label>
  )
}
function SelectRow(props: { label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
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
    <div className="space-y-1">
      <span className="block break-words text-[10px] leading-3 text-slate-300" title={props.label}>{props.label}</span>
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[9px] leading-4 text-slate-400" title={formatPaintDisplay(raw, props.fallback, props.locale)}>
          {formatPaintDisplay(raw, props.fallback, props.locale)}
        </span>
        <GradientColorPicker value={raw} fallback={props.fallback} allowGradient onChange={props.onChange}
          className="h-7 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent" />
      </div>
    </div>
  )
}
function FontRow(props: { label: string; value: string; locale: string; onChange: (v: string) => void }) {
  const en = props.locale === 'en-US'
  const parts = parseTimelineFont(props.value)
  const update = (patch: Partial<ReturnType<typeof parseTimelineFont>>) => props.onChange(serializeFont(parts, patch))
  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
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
function FunctionRow(props: { label: string; value: string; locale: string; functionArgs: string; sampleCode?: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const en = props.locale === 'en-US'
  const hasValue = props.value.trim().length > 0
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 flex-1 break-words text-[10px] leading-3 text-slate-300" title={props.label}>{props.label}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={() => setOpen(true)}
          className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${hasValue ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25' : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'}`}>
          <Code2 className="size-3" />
          {hasValue ? (en ? 'Edit Function' : '编辑函数') : en ? 'Set Function' : '配置函数'}
        </button>
        {hasValue ? <button type="button" title={en ? 'Clear' : '清空'} onClick={() => props.onChange('')} className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400">×</button> : null}
      </div>
      <CodeEditorModal open={open} title={props.label} mode="function" functionArgs={props.functionArgs} value={props.value} sampleCode={props.sampleCode}
        onClose={() => setOpen(false)} onSave={(next) => { props.onChange(next); setOpen(false) }} />
    </div>
  )
}
function PaddingRow(props: { label: string; value: unknown; locale: string; onChange: (next: [number, number, number, number]) => void }) {
  const en = props.locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const current = normalizeTimelinePadding(props.value, [0, 0, 0, 0])
  const labels = [L('上', 'Top'), L('右', 'Right'), L('下', 'Bottom'), L('左', 'Left')]
  return (
    <div className="space-y-1">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
      <div className="grid grid-cols-4 gap-1">
        {labels.map((label, idx) => (
          <label key={label} className="block min-w-0 space-y-0.5">
            <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
            <DraftNumberInput value={current[idx] ?? 0} min={0} max={400} step={1}
              onValueChange={(v) => { const next: [number, number, number, number] = [...current]; next[idx] = Math.max(0, v); props.onChange(next) }}
              className="h-7 w-full min-w-0 rounded border border-slate-700 bg-slate-950 px-1 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500" />
          </label>
        ))}
      </div>
    </div>
  )
}

const LABEL_ALIGNS = [
  { value: 'left', zh: '左对齐', en: 'Left' },
  { value: 'center', zh: '居中', en: 'Center' },
  { value: 'right', zh: '右对齐', en: 'Right' },
]
const LABEL_VALIGNS = [
  { value: 'top', zh: '顶部', en: 'Top' },
  { value: 'middle', zh: '垂直居中', en: 'Middle' },
  { value: 'bottom', zh: '底部', en: 'Bottom' },
]
const FORMATTERS = [
  { value: '', zh: '默认', en: 'Default' },
  { value: 'YYYY-MM-DD', zh: 'YYYY-MM-DD', en: 'YYYY-MM-DD' },
  { value: 'MM/DD/YYYY', zh: 'MM/DD/YYYY', en: 'MM/DD/YYYY' },
  { value: 'DD-MM-YYYY', zh: 'DD-MM-YYYY', en: 'DD-MM-YYYY' },
  { value: 'YYYY-MM-DD HH:mm:ss', zh: 'YYYY-MM-DD HH:mm:ss', en: 'YYYY-MM-DD HH:mm:ss' },
  { value: 'HH:mm:ss', zh: 'HH:mm:ss', en: 'HH:mm:ss' },
  { value: 'HH:mm', zh: 'HH:mm', en: 'HH:mm' },
]
const LINE_POSITIONS = [
  { value: 'hTop', zh: '横向顶部', en: 'Horizontal Top' },
  { value: 'hMiddle', zh: '横向居中', en: 'Horizontal Middle' },
  { value: 'hBottom', zh: '横向底部', en: 'Horizontal Bottom' },
  { value: 'vLeft', zh: '纵向左侧', en: 'Vertical Left' },
  { value: 'vCenter', zh: '纵向居中', en: 'Vertical Center' },
  { value: 'vRight', zh: '纵向右侧', en: 'Vertical Right' },
]

export function TimelineStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const rawStyle = (key: string) => asRecord(wc[key])
  const getStyle = (key: string, fallback: Record<string, unknown>): Record<string, unknown> => {
    const merged = merge(fallback, rawStyle(key))
    if (key === 'scrollbarStyle') {
      merged.trackStyle = merge(DEFAULT_TIMELINE_TRACK_STYLE, rawStyle(key).trackStyle)
      merged.autoScrollStyle = merge(DEFAULT_TIMELINE_AUTO_SCROLL_STYLE, rawStyle(key).autoScrollStyle)
    }
    return merged
  }
  const each = (key: string, fallback: Record<string, unknown>) => ({
    value: getStyle(key, fallback),
    patch: (patch: Record<string, unknown>) => onChange({
      widgetConfig: { ...(node.widgetConfig ?? {}), [key]: { ...getStyle(key, fallback), ...patch } } as Node2D['widgetConfig'],
    }),
  })
  const label = each('labelStyle', DEFAULT_TIMELINE_LABEL_STYLE)
  const timeLabel = each('timeLabelStyle', DEFAULT_TIMELINE_TIME_LABEL_STYLE)
  const icon = each('iconStyle', DEFAULT_TIMELINE_ICON_STYLE)
  const connect = each('connectLineStyle', DEFAULT_TIMELINE_CONNECT_LINE_STYLE)
  const timeLine = each('timeLineStyle', DEFAULT_TIMELINE_TIME_LINE_STYLE)
  const progress = each('progressLineStyle', DEFAULT_TIMELINE_PROGRESS_LINE_STYLE)
  const select = each('selectStyle', DEFAULT_TIMELINE_SELECT_STYLE)
  const scroll = each('scrollbarStyle', DEFAULT_TIMELINE_SCROLLBAR_STYLE)
  const track = asRecord(scroll.value.trackStyle)
  const auto = asRecord(scroll.value.autoScrollStyle)
  const patchTrack = (patch: Record<string, unknown>) => scroll.patch({ trackStyle: { ...track, ...patch } })
  const patchAuto = (patch: Record<string, unknown>) => scroll.patch({ autoScrollStyle: { ...auto, ...patch } })
  const alignOptions = LABEL_ALIGNS.map((o) => ({ value: o.value, label: L(o.zh, o.en) }))
  const vAlignOptions = LABEL_VALIGNS.map((o) => ({ value: o.value, label: L(o.zh, o.en) }))
  const formatterOptions = FORMATTERS.map((o) => ({ value: o.value, label: L(o.zh, o.en) }))
  const positionOptions = LINE_POSITIONS.map((o) => ({ value: o.value, label: L(o.zh, o.en) }))

  const renderLabelFields = (style: typeof label, isTime: boolean) => {
    const v = style.value
    return (
      <div className="space-y-2">
        <Row>
          <div className="grid grid-cols-2 gap-1.5">
            <SelectRow label={L('水平对齐', 'Horizontal Align')} value={str(v.align, 'center')} options={alignOptions} onChange={(x) => style.patch({ align: x })} />
            <SelectRow label={L('垂直对齐', 'Vertical Align')} value={str(v.vAlign, isTime ? 'bottom' : 'top')} options={vAlignOptions} onChange={(x) => style.patch({ vAlign: x })} />
          </div>
        </Row>
        <Row>
          <div className="grid grid-cols-2 gap-1.5">
            <NumberRow label={L('水平偏移', 'Offset X')} value={num(v.offsetX, 0)} min={-2000} max={2000} onChange={(x) => style.patch({ offsetX: x })} />
            <NumberRow label={L('垂直偏移', 'Offset Y')} value={num(v.offsetY, isTime ? 0 : 1)} min={-2000} max={2000} onChange={(x) => style.patch({ offsetY: x })} />
            <NumberRow label={L('行高', 'Line Height')} value={num(v.lineHeight, 0)} min={0} max={400} step={0.1} onChange={(x) => style.patch({ lineHeight: x > 0 ? x : undefined })} />
          </div>
        </Row>
        <Row><FontRow label={L('字体', 'Font')} value={str(v.font, isTime ? '14px arial, sans-serif' : '12px arial, sans-serif')} locale={locale} onChange={(x) => style.patch({ font: x })} /></Row>
        <Row><ColorRow label={L('文字颜色', 'Text Color')} value={str(v.color, isTime ? '#5bb5f9' : 'rgba(163,215,255,0.6)')} fallback={isTime ? '#5bb5f9' : 'rgba(163,215,255,0.6)'} locale={locale} onChange={(x) => style.patch({ color: x })} /></Row>
        {isTime ? (
          <Row><SelectRow label={L('格式化', 'Format')} value={str(v.formatter, '')} options={formatterOptions} onChange={(x) => style.patch({ formatter: x })} /></Row>
        ) : null}
        <Row><TimelineIconUpload label={L('背景图片', 'Background Image')} value={str(v.backgroundImage, '')} locale={locale} kind="image" onChange={(x) => style.patch({ backgroundImage: x })} /></Row>
        <Row>
          <div className="grid grid-cols-2 gap-1.5">
            <NumberRow label={L('背景图横偏移', 'Background Offset X')} value={num(v.backgroundImageOffsetX, 0)} onChange={(x) => style.patch({ backgroundImageOffsetX: x })} />
            <NumberRow label={L('背景图纵偏移', 'Background Offset Y')} value={num(v.backgroundImageOffsetY, 0)} onChange={(x) => style.patch({ backgroundImageOffsetY: x })} />
          </div>
        </Row>
        <Row><PaddingRow label={L('背景内边距', 'Background Padding')} value={v.backgroundImagePadding} locale={locale} onChange={(x) => style.patch({ backgroundImagePadding: x })} /></Row>
        <Row><TimelineIconUpload label={L('图标', 'Icon')} value={str(v.icon, '')} locale={locale} kind="icon" onChange={(x) => style.patch({ icon: x })} /></Row>
        <Row>
          <div className="grid grid-cols-2 gap-1.5">
            <NumberRow label={L('图标宽', 'Icon Width')} value={num(v.iconWidth, 0)} min={0} max={4000} onChange={(x) => style.patch({ iconWidth: x > 0 ? x : undefined })} />
            <NumberRow label={L('图标高', 'Icon Height')} value={num(v.iconHeight, 0)} min={0} max={4000} onChange={(x) => style.patch({ iconHeight: x > 0 ? x : undefined })} />
          </div>
        </Row>
        <Row><FunctionRow label={L('绘制', 'Drawing')} value={str(v.draw, '')} locale={locale} functionArgs="ctx, info, data, view"
          sampleCode={"ctx.fillStyle = '#fff'; ctx.fillRect(info.rect.x, info.rect.y, info.rect.width, info.rect.height);"}
          onChange={(x) => style.patch({ draw: x || undefined })} /></Row>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('内容文本样式', 'Content Label Style')} defaultOpen={false}>
        {renderLabelFields(label, false)}
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('时间文本样式', 'Time Label Style')} defaultOpen={false}>
        {renderLabelFields(timeLabel, true)}
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TimelineIconUpload label={L('图标', 'Icon')} value={str(icon.value.icon, '')} locale={locale} kind="icon" showDefaultClock onChange={(x) => icon.patch({ icon: x })} /></Row>
          <Row>
            <div className="grid grid-cols-2 gap-1.5">
              <NumberRow label={L('宽度', 'Width')} value={num(icon.value.width, 12)} min={0} max={4000} onChange={(x) => icon.patch({ width: x })} />
              <NumberRow label={L('高度', 'Height')} value={num(icon.value.height, 12)} min={0} max={4000} onChange={(x) => icon.patch({ height: x })} />
            </div>
          </Row>
          <Row><FunctionRow label={L('绘制', 'Drawing')} value={str(icon.value.draw, '')} locale={locale} functionArgs="ctx, info, data, view"
            sampleCode={"ctx.fillStyle = '#5bb5f9'; ctx.beginPath(); ctx.arc(info.rect.x + info.rect.width / 2, info.rect.y + info.rect.height / 2, info.rect.width / 2, 0, Math.PI * 2); ctx.fill();"}
            onChange={(x) => icon.patch({ draw: x || undefined })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('连接线样式', 'Connect Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('颜色', 'Color')} value={str(connect.value.color, 'rgba(91,181,249,0.2)')} fallback="rgba(91,181,249,0.2)" locale={locale} onChange={(x) => connect.patch({ color: x })} /></Row>
          <Row><NumberRow label={L('宽度', 'Width')} value={num(connect.value.width, 0)} min={0} max={4000} step={0.5} onChange={(x) => connect.patch({ width: x })} /></Row>
          <Row><DashPatternField label={L('虚线', 'Dash Pattern')} value={Array.isArray(connect.value.pattern) ? (connect.value.pattern as number[]) : []} locale={locale} onChange={(x) => connect.patch({ pattern: x })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('时间线样式', 'Timeline Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><SelectRow label={L('位置', 'Position')} value={str(timeLine.value.position, 'hMiddle')} options={positionOptions} onChange={(x) => timeLine.patch({ position: x })} /></Row>
          <Row><NumberRow label={L('宽度', 'Width')} value={num(timeLine.value.width, 2)} min={0} max={4000} step={0.5} onChange={(x) => timeLine.patch({ width: x })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={str(timeLine.value.color, 'rgba(91,181,249,0.2)')} fallback="rgba(91,181,249,0.2)" locale={locale} onChange={(x) => timeLine.patch({ color: x })} /></Row>
          <Row><DashPatternField label={L('虚线', 'Dash Pattern')} value={Array.isArray(timeLine.value.pattern) ? (timeLine.value.pattern as number[]) : []} locale={locale} onChange={(x) => timeLine.patch({ pattern: x })} /></Row>
          <Row><BoolRow label={L('圆角端点', 'Round Line Cap')} value={bool(timeLine.value.roundLinecap, false)} onChange={(x) => timeLine.patch({ roundLinecap: x })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('进度线样式', 'Progress Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><NumberRow label={L('宽度', 'Width')} value={num(progress.value.width, 2)} min={0} max={4000} step={0.5} onChange={(x) => progress.patch({ width: x })} /></Row>
          <Row><ColorRow label={L('颜色', 'Color')} value={str(progress.value.color, '')} fallback="rgba(0,0,0,0)" locale={locale} onChange={(x) => progress.patch({ color: x })} /></Row>
          <Row><DashPatternField label={L('虚线', 'Dash Pattern')} value={Array.isArray(progress.value.pattern) ? (progress.value.pattern as number[]) : []} locale={locale} onChange={(x) => progress.patch({ pattern: x })} /></Row>
          <Row><BoolRow label={L('圆角端点', 'Round Line Cap')} value={bool(progress.value.roundLinecap, false)} onChange={(x) => progress.patch({ roundLinecap: x })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><TimelineIconUpload label={L('图标', 'Icon')} value={str(select.value.icon, '')} locale={locale} kind="icon" onChange={(x) => select.patch({ icon: x })} /></Row>
          <Row>
            <div className="grid grid-cols-2 gap-1.5">
              <NumberRow label={L('图标宽', 'Icon Width')} value={num(select.value.width, 0)} min={0} max={4000} onChange={(x) => select.patch({ width: x > 0 ? x : undefined })} />
              <NumberRow label={L('图标高', 'Icon Height')} value={num(select.value.height, 0)} min={0} max={4000} onChange={(x) => select.patch({ height: x > 0 ? x : undefined })} />
            </div>
          </Row>
          <Row><FontRow label={L('内容文本字体', 'Content Label Font')} value={str(select.value.contentLabelFont, '14px sans-serif, Arial')} locale={locale} onChange={(x) => select.patch({ contentLabelFont: x })} /></Row>
          <Row><ColorRow label={L('内容文本颜色', 'Content Label Color')} value={str(select.value.contentLabelColor, 'rgb(130,138,161)')} fallback="rgb(130,138,161)" locale={locale} onChange={(x) => select.patch({ contentLabelColor: x })} /></Row>
          <Row><FontRow label={L('时间文本字体', 'Time Label Font')} value={str(select.value.timeLabelFont, '16px sans-serif, Arial')} locale={locale} onChange={(x) => select.patch({ timeLabelFont: x })} /></Row>
          <Row><ColorRow label={L('时间文本颜色', 'Time Label Color')} value={str(select.value.timeLabelColor, 'rgb(31,229,255)')} fallback="rgb(31,229,255)" locale={locale} onChange={(x) => select.patch({ timeLabelColor: x })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
      <CollapsibleInspectorGroup title={L('滚动条样式', 'Scrollbar Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('滚动条颜色', 'Scrollbar Color')} value={str(scroll.value.scrollbarColor, '#0097f7')} fallback="#0097f7" locale={locale} onChange={(x) => scroll.patch({ scrollbarColor: x })} /></Row>
          <Row>
            <div className="grid grid-cols-2 gap-1.5">
              <NumberRow label={L('滚动条宽度', 'Scrollbar Width')} value={num(scroll.value.scrollbarWidth, 6)} min={0} max={400} onChange={(x) => scroll.patch({ scrollbarWidth: x })} />
              <NumberRow label={L('滚动条间距', 'Scrollbar Gap')} value={num(scroll.value.scrollbarGap, 0)} min={-100} max={200} onChange={(x) => scroll.patch({ scrollbarGap: x })} />
              <NumberRow label={L('交互区域大小', 'Interactive Size')} value={num(scroll.value.scrollbarInteractiveSize, 6)} min={0} max={400} onChange={(x) => scroll.patch({ scrollbarInteractiveSize: x })} />
              <NumberRow label={L('滚动速度', 'Scroll Speed')} value={num(scroll.value.scrollSpeed, 1)} min={0} max={100} step={0.1} onChange={(x) => scroll.patch({ scrollSpeed: x })} />
            </div>
          </Row>
          <Row><PaddingRow label={L('内边距', 'Padding')} value={scroll.value.padding} locale={locale} onChange={(x) => scroll.patch({ padding: x })} /></Row>
          <Row><ColorRow label={L('轨道颜色', 'Track Color')} value={str(track.color, '')} fallback="rgba(0,0,0,0)" locale={locale} onChange={(x) => patchTrack({ color: x })} /></Row>
          <Row>
            <div className="grid grid-cols-2 gap-1.5">
              <NumberRow label={L('轨道圆角', 'Track Corner Radius')} value={num(track.cornerRadius, 0)} min={0} max={400} onChange={(x) => patchTrack({ cornerRadius: x })} />
              <NumberRow label={L('轨道延伸', 'Track Extend Size')} value={num(track.extendSize, 0)} min={0} max={400} onChange={(x) => patchTrack({ extendSize: x })} />
            </div>
          </Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row><BoolRow label={L('可滚动', 'Scrollable')} value={bool(scroll.value.scrollable, true)} onChange={(x) => scroll.patch({ scrollable: x })} /></Row>
            <Row><BoolRow label={L('可拖拽', 'Pannable')} value={bool(scroll.value.pannable, true)} onChange={(x) => scroll.patch({ pannable: x })} /></Row>
            <Row><BoolRow label={L('自动隐藏滚动条', 'Auto Hide Scrollbar')} value={bool(scroll.value.autoHideScrollbar, false)} onChange={(x) => scroll.patch({ autoHideScrollbar: x })} /></Row>
            <Row><BoolRow label={L('宽度绝对值', 'Width Absolute')} value={bool(scroll.value.scrollbarWidthAbsolute, false)} onChange={(x) => scroll.patch({ scrollbarWidthAbsolute: x })} /></Row>
            <Row><BoolRow label={L('惯性滚动', 'Momentum Scroll')} value={bool(scroll.value.momentumScroll, true)} onChange={(x) => scroll.patch({ momentumScroll: x })} /></Row>
            <Row><BoolRow label={L('阻止冒泡', 'Stop Propagation')} value={bool(scroll.value.stopPropagation, false)} onChange={(x) => scroll.patch({ stopPropagation: x })} /></Row>
          </div>
          <CollapsibleInspectorGroup title={L('自动滚动样式', 'Auto Scroll Style')} defaultOpen={false}>
            <div className="space-y-2">
              <Row><SelectRow label={L('方向', 'Direction')} value={str(auto.direction, '')} options={[
                { value: '', label: L('无', 'None') },
                { value: 'h', label: L('水平', 'Horizontal') },
                { value: 'v', label: L('垂直', 'Vertical') },
              ]} onChange={(x) => patchAuto({ direction: x })} /></Row>
              <Row><NumberRow label={L('步进', 'Step')} value={num(auto.step, 1)} min={0} max={1000} onChange={(x) => patchAuto({ step: x })} /></Row>
              <Row><BoolRow label={L('悬浮时暂停', 'Pause When Hover')} value={bool(auto.pauseWhenHover, true)} onChange={(x) => patchAuto({ pauseWhenHover: x })} /></Row>
              <Row><SelectRow label={L('动画类型', 'Animation Type')} value={str(auto.animationType, 'loop')} options={[
                { value: 'loop', label: L('循环', 'Loop') },
                { value: 'pingpong', label: L('来回', 'Ping Pong') },
                { value: 'walk-stop', label: L('行走停顿', 'Walk Stop') },
              ]} onChange={(x) => patchAuto({ animationType: x })} /></Row>
              <Row><NumberRow label={L('行走距离', 'Walk Distance')} value={num(auto.walkDistance, 20)} min={1} max={4000} onChange={(x) => patchAuto({ walkDistance: x })} /></Row>
              <Row><NumberRow label={L('暂停时长', 'Pause Duration')} value={num(auto.pauseDuration, 1000)} min={0} max={60000} step={50} onChange={(x) => patchAuto({ pauseDuration: x })} /></Row>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
