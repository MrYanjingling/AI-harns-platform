import { useState } from 'react'
import type { Node2D } from '@twin-studio/schema'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { DropdownOptionsDialog, DropdownOptionsTrigger } from '@/components/inspector/DropdownOptionsDialog'
import { buildSelectDropdownOptionTabs } from '@/components/inspector/SelectStyleTables'
import { DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES, GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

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
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const stored = record(wc.dropdownProperties)
  const dd: Record<string, any> = { ...DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES, ...stored }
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
  const tabs = buildSelectDropdownOptionTabs({ dd, locale, patchDropdown, patchDropdownNested })
  return (
    <>
      <DropdownOptionsTrigger label={L('下拉选项', 'Dropdown Options')} locale={locale} onClick={() => setOpen(true)} />
      <DropdownOptionsDialog
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        node={node}
        kind="template"
        tabs={tabs}
      />
    </>
  )
}
