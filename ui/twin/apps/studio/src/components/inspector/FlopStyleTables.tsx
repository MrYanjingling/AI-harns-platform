import { Bold, Italic } from 'lucide-react'
import { useEffect, useState } from 'react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { FlopImageUpload } from '@/components/inspector/FlopImageUpload'
import {
  DEFAULT_FLOP_BACK_STYLE,
  DEFAULT_FLOP_LABEL_STYLE,
  DEFAULT_FLOP_SEPARATOR_STYLE,
  DEFAULT_FLOP_SPLIT_LINE_STYLE,
  FLOP_BACK_GRADIENT,
  GradientColorPicker,
  formatPaintDisplay,
  parseFlopFont,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function bool(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}
function str(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback
}
function serializeFont(parts: ReturnType<typeof parseFlopFont>, patch: Partial<ReturnType<typeof parseFlopFont>>) {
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
function TextRow(props: { label: string; value: string; placeholder?: string; onChange: (v: string) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
      <input value={props.value} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500" />
    </label>
  )
}
function FontRow(props: { label: string; value: string; locale: string; onChange: (v: string) => void }) {
  const en = props.locale === 'en-US'
  const parts = parseFlopFont(props.value)
  const update = (patch: Partial<ReturnType<typeof parseFlopFont>>) => props.onChange(serializeFont(parts, patch))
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
        <input type="range" min={6} max={300} step={1} value={parts.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })} className="min-w-0 flex-1 accent-sky-500" />
        <span className="w-10 text-right text-[10px] tabular-nums text-sky-300">{parts.fontSize}px</span>
      </label>
    </div>
  )
}
function NumberListRow(props: { label: string; value: unknown; locale: string; onChange: (next: number[]) => void }) {
  const en = props.locale === 'en-US'
  const toString = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v === undefined || v === null ? '0' : String(v))
  const [draft, setDraft] = useState(() => toString(props.value))
  useEffect(() => { setDraft(toString(props.value)) }, [props.value])
  const commit = (raw: string) => {
    const parsed = raw
      .replaceAll('，', ',')
      .split(/[,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0)
    props.onChange(parsed.length > 0 ? parsed : [0])
  }
  return (
    <label className="block space-y-0.5">
      <span className="block break-words text-[9px] leading-3 text-slate-500" title={props.label}>{props.label}</span>
      <input
        value={draft}
        placeholder={en ? 'e.g. 3 or 3, 2' : '如 3 或 3, 2'}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => { if (e.key === 'Enter') { commit(draft); (e.target as HTMLInputElement).blur() } }}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
      />
    </label>
  )
}

export function FlopStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const rawStyle = (key: string) => asRecord(wc[key])
  const getStyle = (key: string, fallback: Record<string, unknown>) => ({ ...fallback, ...rawStyle(key) })
  const each = (key: string, fallback: Record<string, unknown>) => {
    const value = getStyle(key, fallback)
    return {
      value,
      patch: (patch: Record<string, unknown>) =>
        onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), [key]: { ...getStyle(key, fallback), ...patch } } as Node2D['widgetConfig'] }),
    }
  }
  const label = each('labelStyle', DEFAULT_FLOP_LABEL_STYLE as unknown as Record<string, unknown>)
  const back = each('backStyle', DEFAULT_FLOP_BACK_STYLE as unknown as Record<string, unknown>)
  const split = each('splitLineStyle', DEFAULT_FLOP_SPLIT_LINE_STYLE as unknown as Record<string, unknown>)
  const separator = each('separatorStyle', DEFAULT_FLOP_SEPARATOR_STYLE as unknown as Record<string, unknown>)

  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('文字颜色', 'Text Color')} value={str(label.value.color, 'rgb(255,255,255)')} fallback="rgb(255,255,255)" locale={locale} onChange={(x) => label.patch({ color: x })} /></Row>
          <Row><ColorRow label={L('阴影颜色', 'Shadow Color')} value={str(label.value.shadowColor, '')} fallback="rgba(0,0,0,0)" locale={locale} onChange={(x) => label.patch({ shadowColor: x })} /></Row>
          <Row><FontRow label={L('字体', 'Font')} value={str(label.value.font, 'bold 64px Trebuchet MS')} locale={locale} onChange={(x) => label.patch({ font: x })} /></Row>
          <Row>
            <div className="grid grid-cols-3 gap-1.5">
              <NumberRow label={L('阴影模糊', 'Shadow Blur')} value={num(label.value.shadowBlur, 6)} min={0} max={4000} onChange={(x) => label.patch({ shadowBlur: x })} />
              <NumberRow label={L('阴影横偏移', 'Shadow Offset X')} value={num(label.value.shadowOffsetX, 3)} onChange={(x) => label.patch({ shadowOffsetX: x })} />
              <NumberRow label={L('阴影纵偏移', 'Shadow Offset Y')} value={num(label.value.shadowOffsetY, 3)} onChange={(x) => label.patch({ shadowOffsetY: x })} />
            </div>
          </Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('翻牌板样式', 'Back Block Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('背景', 'Background')} value={str(back.value.color, FLOP_BACK_GRADIENT)} fallback={FLOP_BACK_GRADIENT} locale={locale} onChange={(x) => back.patch({ color: x })} /></Row>
          <Row><ColorRow label={L('边框颜色', 'Border Color')} value={str(back.value.borderColor, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(x) => back.patch({ borderColor: x })} /></Row>
          <Row><ColorRow label={L('阴影颜色', 'Shadow Color')} value={str(back.value.shadowColor, 'rgb(0,0,0)')} fallback="rgb(0,0,0)" locale={locale} onChange={(x) => back.patch({ shadowColor: x })} /></Row>
          <Row>
            <div className="grid grid-cols-2 gap-1.5">
              <NumberRow label={L('边框宽度', 'Border Width')} value={num(back.value.borderWidth, 0)} min={0} max={4000} step={0.5} onChange={(x) => back.patch({ borderWidth: x })} />
              <NumberRow label={L('圆角', 'Corner Radius')} value={Array.isArray(back.value.cornerRadius) ? num((back.value.cornerRadius as unknown[])[0], 6) : num(back.value.cornerRadius, 6)} min={0} max={4000} onChange={(x) => back.patch({ cornerRadius: x })} />
              <NumberRow label={L('阴影模糊', 'Shadow Blur')} value={num(back.value.shadowBlur, 12)} min={0} max={4000} onChange={(x) => back.patch({ shadowBlur: x })} />
              <NumberRow label={L('阴影横偏移', 'Shadow Offset X')} value={num(back.value.shadowOffsetX, 0)} onChange={(x) => back.patch({ shadowOffsetX: x })} />
              <NumberRow label={L('阴影纵偏移', 'Shadow Offset Y')} value={num(back.value.shadowOffsetY, 2)} onChange={(x) => back.patch({ shadowOffsetY: x })} />
            </div>
          </Row>
          <Row><FlopImageUpload label={L('背景图片', 'Background Image')} value={str(back.value.image, '')} locale={locale} kind="image" onChange={(x) => back.patch({ image: x })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('分割线样式', 'Split Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row><ColorRow label={L('分割线颜色', 'Split Line Color')} value={str(split.value.color, '#4C94CB')} fallback="#4C94CB" locale={locale} onChange={(x) => split.patch({ color: x })} /></Row>
          <Row><NumberRow label={L('分割线宽度', 'Split Line Width')} value={num(split.value.width, 1)} min={0} max={4000} step={0.5} onChange={(x) => split.patch({ width: x })} /></Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('分隔符样式', 'Separator Style')} defaultOpen={false}>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <Row><BoolRow label={L('显示分隔符', 'Visible')} value={bool(separator.value.visible, true)} onChange={(x) => separator.patch({ visible: x })} /></Row>
            <Row><BoolRow label={L('小数模式', 'Digital Mode')} value={bool(separator.value.digitalMode, false)} onChange={(x) => separator.patch({ digitalMode: x })} /></Row>
          </div>
          <Row><TextRow label={L('分隔符', 'Separator')} value={str(separator.value.separator, ',')} placeholder="," onChange={(x) => separator.patch({ separator: x })} /></Row>
          <Row><ColorRow label={L('分隔符颜色', 'Separator Color')} value={str(separator.value.color, '')} fallback="rgba(0,0,0,0)" locale={locale} onChange={(x) => separator.patch({ color: x })} /></Row>
          <Row><NumberRow label={L('分隔符宽度', 'Separator Width')} value={num(separator.value.width, 60)} min={0} max={4000} onChange={(x) => separator.patch({ width: x })} /></Row>
          <Row><NumberListRow label={L('分组间隔', 'Group Gap')} value={separator.value.gap ?? [0]} locale={locale} onChange={(x) => separator.patch({ gap: x })} /></Row>
          <Row><FontRow label={L('分隔符字体', 'Separator Font')} value={str(separator.value.font, 'bold 72px "Helvetica Neue", Helvetica, sans-serif')} locale={locale} onChange={(x) => separator.patch({ font: x })} /></Row>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
