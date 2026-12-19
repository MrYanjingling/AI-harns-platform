import { Code2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { NumberInput } from '@/components/NumberInput'
import { DataBindingFontField } from '@/components/DataBindingFontField'
import { CollapseImageDropField, CollapseSpacingField } from '@/components/inspector/CollapseStyleTables'
import { ComponentEventFunctionField, SelectableFunctionField, isComponentEventFunctionKey, isSelectableFunctionKey } from '@/components/inspector/ComponentFunctionFields'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

export type ButtonGroupFieldDef =
  | { kind: 'bool'; key: string; label: string; fallback?: boolean }
  | { kind: 'number'; key: string; label: string; min?: number; max?: number; step?: number; fallback?: number }
  | { kind: 'color'; key: string; label: string; fallback: string }
  | { kind: 'select'; key: string; label: string; options: Array<{ value: string; label: string }>; fallback?: string }
  | { kind: 'text'; key: string; label: string; placeholder?: string; fallback?: string }
  | { kind: 'multiline'; key: string; label: string; placeholder?: string; rows?: number; fallback?: string }
  | { kind: 'font'; key: string; label: string; fallback?: string }
  | { kind: 'image'; key: string; label: string }
  | { kind: 'icon'; key: string; label: string }
  | { kind: 'function'; key: string; label: string; args: string; sample?: string }
  | { kind: 'spacing'; key: string; label: string; fallback: [number, number, number, number] }
  | { kind: 'dashPattern'; key: string; label: string }

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function Row({ children }: { children: ReactNode }) {
  return <div className="rounded border border-slate-800/70 bg-slate-950/35 p-1.5">{children}</div>
}

function FunctionRow({
  label,
  value,
  locale,
  functionArgs,
  sampleCode,
  onChange,
}: {
  label: string
  value: string
  locale: string
  functionArgs: string
  sampleCode?: string
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const en = locale === 'en-US'
  const hasValue = value.trim().length > 0
  return (
    <div className="space-y-1">
      <span className="block whitespace-normal break-words text-[10px] leading-tight text-slate-300" title={label}>
        {label}
      </span>
      <div className="flex items-center justify-between gap-2">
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
              onClick={() => onChange('')}
              className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
            >
              ×
            </button>
          ) : null}
        </div>
      </div>
      <CodeEditorModal
        open={open}
        title={label}
        mode="function"
        functionArgs={functionArgs}
        value={value}
        sampleCode={sampleCode}
        onClose={() => setOpen(false)}
        onSave={(next) => {
          onChange(next)
          setOpen(false)
        }}
      />
    </div>
  )
}

const DASH_PRESETS = [
  { value: '', label: '' },
  { value: '4,4', label: '4,4' },
  { value: '16,16', label: '16,16' },
  { value: '32,32', label: '32,32' },
  { value: '3,3', label: '3,3' },
  { value: '8,4', label: '8,4' },
]

function DashPatternRow({
  label,
  value,
  locale,
  onChange,
}: {
  label: string
  value: unknown
  locale: string
  onChange: (v: number[]) => void
}) {
  const en = locale === 'en-US'
  const list = Array.isArray(value) ? value.map((v) => num(v, 0)).filter((v) => v > 0) : []
  const text = list.join(',')
  const preset = DASH_PRESETS.some((o) => o.value === text) ? text : ''
  const parseText = (raw: string) => {
    const list = raw
      .split(/[,\s，]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
    return list
  }
  return (
    <div className="space-y-1">
      <span className="block whitespace-normal break-words text-[10px] leading-tight text-slate-300" title={label}>
        {label}
      </span>
      <div className="grid grid-cols-2 gap-1">
        <select
          value={preset}
          onChange={(e) => onChange(parseText(e.target.value))}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
        >
          {!preset && text ? <option value="">{en ? 'Custom' : '自定义'}</option> : null}
          {DASH_PRESETS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.value === '' ? (en ? 'None' : '无') : o.label}
            </option>
          ))}
        </select>
        <input
          value={text}
          placeholder={en ? 'e.g. 4,4' : '例如 4,4'}
          onChange={(e) => onChange(parseText(e.target.value))}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 font-mono text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
        />
      </div>
    </div>
  )
}

export function ButtonGroupStyleFields({
  value,
  fields,
  locale = 'zh-CN',
  onChange,
}: {
  value: Record<string, any>
  fields: ButtonGroupFieldDef[]
  locale?: string
  onChange: (patch: Record<string, unknown>) => void
}) {
  const en = locale === 'en-US'
  return (
    <div className="space-y-2">
      {fields.map((field) => {
        const key = field.key
        const raw = value[key]
        const set = (next: unknown) => onChange({ [key]: next })
        if (field.kind === 'bool') {
          return (
            <Row key={key}>
              <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                <input
                  type="checkbox"
                  checked={bool(raw, field.fallback ?? false)}
                  onChange={(e) => set(e.target.checked)}
                  className="accent-sky-500"
                />
                <span className="min-w-0 whitespace-normal break-words leading-tight">{field.label}</span>
              </label>
            </Row>
          )
        }
        if (field.kind === 'number') {
          return (
            <Row key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>
                  {field.label}
                </span>
                <NumberInput
                  min={field.min}
                  max={field.max}
                  step={field.step ?? 1}
                  value={num(raw, field.fallback ?? 0)}
                  onChange={(e) => {
                    const n = Number(e.target.value)
                    if (Number.isFinite(n)) set(n)
                  }}
                  className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                />
              </label>
            </Row>
          )
        }
        if (field.kind === 'color') {
          const paint = str(raw, '') || field.fallback
          const display = formatPaintDisplay(paint, field.fallback, locale)
          return (
            <Row key={key}>
              <div className="space-y-1">
                <span className="block whitespace-normal break-words text-[10px] leading-tight text-slate-300" title={field.label}>
                  {field.label}
                </span>
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 flex-1 whitespace-normal break-all text-left font-mono text-[9px] leading-3 text-slate-500" title={display}>
                    {display}
                  </span>
                  <GradientColorPicker
                    value={paint}
                    fallback={field.fallback}
                    allowGradient
                    onChange={set}
                    className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                </div>
              </div>
            </Row>
          )
        }
        if (field.kind === 'select') {
          return (
            <Row key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>
                  {field.label}
                </span>
                <select
                  value={str(raw, field.fallback ?? field.options[0]?.value ?? '')}
                  onChange={(e) => set(e.target.value)}
                  className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
                >
                  {field.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </Row>
          )
        }
        if (field.kind === 'text') {
          return (
            <Row key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>
                  {field.label}
                </span>
                <input
                  value={str(raw, '')}
                  placeholder={field.placeholder}
                  onChange={(e) => set(e.target.value)}
                  className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
                />
              </label>
            </Row>
          )
        }
        if (field.kind === 'multiline') {
          return (
            <Row key={key}>
              <label className="block space-y-0.5">
                <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={field.label}>
                  {field.label}
                </span>
                <textarea
                  rows={field.rows ?? 3}
                  value={str(raw, '')}
                  placeholder={field.placeholder}
                  onChange={(e) => set(e.target.value)}
                  className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
                />
              </label>
            </Row>
          )
        }
        if (field.kind === 'font') {
          return (
            <Row key={key}>
              <DataBindingFontField
                label={field.label}
                value={str(raw, field.fallback ?? '14px arial, sans-serif')}
                locale={locale}
                onChange={set}
              />
            </Row>
          )
        }
        if (field.kind === 'image' || field.kind === 'icon') {
          return (
            <Row key={key}>
              <CollapseImageDropField
                label={field.label}
                value={str(raw, '')}
                locale={locale}
                kind={field.kind === 'icon' ? 'icon' : 'image'}
                onChange={(next) => set(next || undefined)}
              />
            </Row>
          )
        }
        if (field.kind === 'function') {
          return (
            <Row key={key}>
              {isComponentEventFunctionKey(key) ? (
                <ComponentEventFunctionField
                  label={field.label}
                  value={str(raw, '')}
                  locale={locale}
                  sampleCode={field.sample}
                  onChange={(next) => set(next || undefined)}
                />
              ) : isSelectableFunctionKey(key) ? (
                <SelectableFunctionField
                  label={field.label}
                  value={str(raw, '')}
                  locale={locale}
                  sampleCode={field.sample}
                  onChange={(next) => set(next || undefined)}
                />
              ) : (
                <FunctionRow
                  label={field.label}
                  value={str(raw, '')}
                  locale={locale}
                  functionArgs={field.args}
                  sampleCode={field.sample}
                  onChange={(next) => set(next || undefined)}
                />
              )}
            </Row>
          )
        }
        if (field.kind === 'spacing') {
          return (
            <Row key={key}>
              <CollapseSpacingField
                label={field.label}
                value={raw ?? field.fallback}
                locale={locale}
                onChange={(next) => set(next)}
              />
            </Row>
          )
        }
        if (field.kind === 'dashPattern') {
          return (
            <Row key={key}>
              <DashPatternRow label={field.label} value={raw} locale={locale} onChange={set} />
            </Row>
          )
        }
        return null
      })}
      {fields.length === 0 ? (
        <div className="text-[10px] text-slate-500">{en ? 'No properties' : '暂无属性'}</div>
      ) : null}
    </div>
  )
}
