import { Bold, Code2, Italic } from 'lucide-react'
import { useState } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapsibleInspectorGroup, FontFamilySelect } from '@/components/inspector/common'
import { RotatePanelImageUpload } from '@/components/inspector/RotatePanelImageUpload'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

const ICON_BG = 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)'
const TRACK_COLOR = 'rgba(91,181,249,0.2)'

const DEFAULTS: Record<string, Record<string, unknown>> = {
  iconStyle: {
    icon: '',
    width: 70,
    height: 28,
    draw: '',
    color: '#ffffff',
    font: '14px arial, sans-serif',
    background: ICON_BG,
    cornerRadius: 4,
  },
  trackLineStyle: { visible: true, color: TRACK_COLOR, width: 1, pattern: [], dashOffset: 0 },
  hoverStyle: { cursor: 'pointer' },
  selectStyle: { icon: '', iconScale: 1.6 },
  disabledStyle: { triggerEvent: false, cursor: 'not-allowed', icon: '' },
}

function Row(props: { children: React.ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{props.children}</div>
}
function NumberRow(props: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-0.5">
      <span className="block text-[9px] leading-3 text-slate-500">{props.label}</span>
      <DraftNumberInput
        value={props.value}
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        onValueChange={props.onChange}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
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
      <select
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
      >
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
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
        <GradientColorPicker
          value={raw}
          fallback={props.fallback}
          allowGradient
          onChange={props.onChange}
          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}
function FunctionRow(props: {
  label: string
  value: string
  locale: string
  functionArgs: string
  sampleCode?: string
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const en = props.locale === 'en-US'
  const hasValue = props.value.trim().length > 0
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="min-w-0 truncate text-[10px] text-slate-300">{props.label}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${
            hasValue
              ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'
          }`}
        >
          <Code2 className="size-3" />
          {hasValue ? (en ? 'Edit Function' : '编辑函数') : en ? 'Set Function' : '配置函数'}
        </button>
        {hasValue ? (
          <button
            type="button"
            title={en ? 'Clear' : '清空'}
            onClick={() => props.onChange('')}
            className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
          >
            ×
          </button>
        ) : null}
      </div>
      <CodeEditorModal
        open={open}
        title={props.label}
        mode="function"
        functionArgs={props.functionArgs}
        value={props.value}
        sampleCode={props.sampleCode}
        onClose={() => setOpen(false)}
        onSave={(next) => {
          props.onChange(next)
          setOpen(false)
        }}
      />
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
        <button
          type="button"
          aria-label={en ? 'Bold' : '加粗'}
          aria-pressed={parts.fontWeight === 'bold'}
          onClick={() => update({ fontWeight: parts.fontWeight === 'bold' ? 'normal' : 'bold' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontWeight === 'bold'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={en ? 'Italic' : '倾斜'}
          aria-pressed={parts.fontStyle === 'italic'}
          onClick={() => update({ fontStyle: parts.fontStyle === 'italic' ? 'normal' : 'italic' })}
          className={`flex h-7 w-9 shrink-0 items-center justify-center rounded border transition-colors ${
            parts.fontStyle === 'italic'
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Italic className="size-3.5" />
        </button>
      </div>
      <label className="flex items-center gap-2">
        <span className="w-12 shrink-0 text-[10px] text-slate-400">{en ? 'Font Size' : '字号'}</span>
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

export function RotatePanelStyleTables({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const get = (key: string) => ({ ...DEFAULTS[key], ...asRecord(wc[key]) })
  const patch = (key: string, next: Record<string, unknown>) =>
    onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), [key]: { ...asRecord(wc[key]), ...next } } as Node2D['widgetConfig'] })

  const icon = get('iconStyle')
  const track = get('trackLineStyle')
  const hover = get('hoverStyle')
  const select = get('selectStyle')
  const disabled = get('disabledStyle')
  const trackPattern = Array.isArray(track.pattern) ? (track.pattern as number[]) : []
  const cursorOptions = [
    { value: 'default', label: L('默认', 'Default') },
    { value: 'pointer', label: L('手型', 'Pointer') },
    { value: 'crosshair', label: L('十字型', 'Crosshair') },
  ]
  const disabledCursorOptions = [...cursorOptions, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }]
  const dashPatternOptions = [
    { value: '', label: L('无', 'None') },
    { value: '16,16', label: L('长虚线', 'Long Dash') },
    { value: '32,32', label: L('超长虚线', 'Extra Long Dash') },
    { value: '3,3', label: L('短虚线', 'Short Dash') },
  ]
  const currentDashValue = trackPattern.join(',')
  const dashSelectValue = dashPatternOptions.some((o) => o.value === currentDashValue) ? currentDashValue : ''
  const normalizeCursor = (value: unknown, fallback: string) => {
    const v = str(value, fallback)
    return v === '' ? 'default' : v
  }

  return (
    <div className="space-y-2">
      <CollapsibleInspectorGroup title={L('图标样式', 'Icon Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row>
            <RotatePanelImageUpload
              label={L('图标', 'Icon')}
              value={str(icon.icon, '')}
              locale={locale}
              kind="icon"
              onChange={(v) => patch('iconStyle', { icon: v || undefined })}
            />
          </Row>
          <div className="grid grid-cols-3 gap-1.5">
            <Row>
              <NumberRow label={L('宽度', 'Width')} value={num(icon.width, 70)} min={1} onChange={(v) => patch('iconStyle', { width: v })} />
            </Row>
            <Row>
              <NumberRow label={L('高度', 'Height')} value={num(icon.height, 28)} min={1} onChange={(v) => patch('iconStyle', { height: v })} />
            </Row>
            <Row>
              <NumberRow label={L('圆角半径', 'Rounded Corner Radius')} value={num(icon.cornerRadius, 4)} min={0} onChange={(v) => patch('iconStyle', { cornerRadius: v })} />
            </Row>
          </div>
          <Row>
            <FunctionRow
              label={L('绘制', 'Drawing')}
              value={str(icon.draw, '')}
              locale={locale}
              functionArgs="ctx, data, rect, view"
              sampleCode={"ctx.fillStyle = '#5bb5f9';\nctx.beginPath();\nctx.roundRect(rect.x, rect.y, rect.width, rect.height, 4);\nctx.fill();"}
              onChange={(v) => patch('iconStyle', { draw: v || undefined })}
            />
          </Row>
          <Row>
            <ColorRow label={L('文本颜色', 'Text Color')} value={str(icon.color, '#ffffff')} fallback="#ffffff" locale={locale} onChange={(v) => patch('iconStyle', { color: v })} />
          </Row>
          <Row>
            <ColorRow label={L('背景', 'Background')} value={str(icon.background, ICON_BG)} fallback={ICON_BG} locale={locale} onChange={(v) => patch('iconStyle', { background: v })} />
          </Row>
          <Row>
            <FontRow label={L('字体', 'Font')} value={str(icon.font, '14px arial, sans-serif')} locale={locale} onChange={(v) => patch('iconStyle', { font: v })} />
          </Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('轨道线样式', 'Track Line Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row>
            <BoolRow label={L('可见', 'Visible')} value={bool(track.visible, true)} onChange={(v) => patch('trackLineStyle', { visible: v })} />
          </Row>
          <Row>
            <ColorRow label={L('颜色', 'Color')} value={str(track.color, TRACK_COLOR)} fallback={TRACK_COLOR} locale={locale} onChange={(v) => patch('trackLineStyle', { color: v })} />
          </Row>
          <div className="grid grid-cols-2 gap-1.5">
            <Row>
              <NumberRow label={L('宽度', 'Width')} value={num(track.width, 1)} min={0} step={0.5} onChange={(v) => patch('trackLineStyle', { width: v })} />
            </Row>
            <Row>
              <NumberRow label={L('虚线偏移', 'Dash Offset')} value={num(track.dashOffset, 0)} step={1} onChange={(v) => patch('trackLineStyle', { dashOffset: v })} />
            </Row>
          </div>
          <Row>
            <SelectRow
              label={L('虚线样式', 'Dash Pattern')}
              value={dashSelectValue}
              options={dashPatternOptions}
              onChange={(v) =>
                patch('trackLineStyle', {
                  pattern: v
                    ? v
                        .split(',')
                        .map((s) => Number(s.trim()))
                        .filter((n) => Number.isFinite(n) && n >= 0)
                    : [],
                })
              }
            />
          </Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row>
            <SelectRow
              label={L('鼠标样式', 'Cursor Style')}
              value={normalizeCursor(hover.cursor, 'pointer')}
              options={cursorOptions}
              onChange={(v) => patch('hoverStyle', { cursor: v })}
            />
          </Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row>
            <RotatePanelImageUpload
              label={L('图标', 'Icon')}
              value={str(select.icon, '')}
              locale={locale}
              kind="icon"
              onChange={(v) => patch('selectStyle', { icon: v || undefined })}
            />
          </Row>
          <Row>
            <NumberRow
              label={L('图标缩放值', 'Icon Scale Value')}
              value={num(select.iconScale, 1.6)}
              min={0.1}
              max={4}
              step={0.05}
              onChange={(v) => patch('selectStyle', { iconScale: v })}
            />
          </Row>
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
        <div className="space-y-2">
          <Row>
            <BoolRow
              label={L('触发事件', 'Trigger Event')}
              value={bool(disabled.triggerEvent, false)}
              onChange={(v) => patch('disabledStyle', { triggerEvent: v })}
            />
          </Row>
          <Row>
            <SelectRow
              label={L('鼠标样式', 'Cursor Style')}
              value={normalizeCursor(disabled.cursor, 'not-allowed')}
              options={disabledCursorOptions}
              onChange={(v) => patch('disabledStyle', { cursor: v })}
            />
          </Row>
          <Row>
            <RotatePanelImageUpload
              label={L('图标', 'Icon')}
              value={str(disabled.icon, '')}
              locale={locale}
              kind="icon"
              onChange={(v) => patch('disabledStyle', { icon: v || undefined })}
            />
          </Row>
        </div>
      </CollapsibleInspectorGroup>
    </div>
  )
}
