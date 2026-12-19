import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { DataBindingFontField } from '@/components/DataBindingFontField'
import { NumberInput } from '@/components/NumberInput'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

export type DataBindingStyleField =
  | { kind: 'bool'; key: string; label: string; fallback?: boolean }
  | { kind: 'number'; key: string; label: string; min?: number; max?: number; step?: number; fallback?: number }
  | { kind: 'color'; key: string; label: string; fallback: string }
  | { kind: 'text'; key: string; label: string; placeholder?: string; fallback?: string }
  | { kind: 'code'; key: string; label: string; placeholder?: string; fallback?: string }
  | { kind: 'select'; key: string; label: string; options: Array<{ value: string; label: string }>; fallback?: string }
  | { kind: 'font'; key: string; label: string; fallback?: string; fallbackSize?: number }
  | { kind: 'image'; key: string; label: string }
  | { kind: 'icon'; key: string; label: string }

export function DataBindingStyleFields({
  fields,
  value,
  locale = 'zh-CN',
  onChange,
}: {
  fields: DataBindingStyleField[]
  value: Record<string, unknown>
  locale?: string
  onChange: (key: string, value: unknown) => void
}) {
  const en = locale === 'en-US'
  const colorClass = 'w-10 shrink-0'
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {fields.map((field) => {
        const label = field.label
        const rawValue = value[field.key]
        if (field.kind === 'bool') {
          return (
            <label key={field.key} className="col-span-2 flex items-center gap-1.5 text-[10px] text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(rawValue ?? field.fallback ?? false)}
                onChange={(e) => onChange(field.key, e.target.checked)}
                className="accent-sky-500"
              />
              <span>{label}</span>
            </label>
          )
        }
        if (field.kind === 'number') {
          const valueNumber = Number(rawValue ?? field.fallback ?? 0)
          return (
            <label key={field.key} className="block min-w-0 space-y-0.5">
              <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
              <NumberInput
                min={field.min}
                max={field.max}
                step={field.step ?? 1}
                value={Number.isFinite(valueNumber) ? valueNumber : 0}
                onChange={(e) => {
                  const next = Number(e.target.value)
                  if (Number.isFinite(next)) onChange(field.key, next)
                }}
                className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
          )
        }
        if (field.kind === 'color') {
          const raw = typeof rawValue === 'string' && rawValue.trim() ? rawValue : field.fallback
          return (
            <div key={field.key} className="col-span-2 space-y-1">
              <span className="block text-[10px] leading-3 text-slate-300">{label}</span>
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="min-w-0 flex-1 truncate font-mono text-[9px] text-slate-500"
                  title={formatPaintDisplay(raw, field.fallback, locale)}
                >
                  {formatPaintDisplay(raw, field.fallback, locale)}
                </span>
                <GradientColorPicker
                  value={raw}
                  fallback={field.fallback}
                  allowGradient
                  onChange={(next) => onChange(field.key, next)}
                  className={`h-6 ${colorClass} cursor-pointer rounded border border-slate-700 bg-transparent`}
                />
              </div>
            </div>
          )
        }
        if (field.kind === 'font') {
          return (
            <DataBindingFontField
              key={field.key}
              label={label}
              value={typeof rawValue === 'string' ? rawValue : field.fallback}
              locale={locale}
              fallbackSize={field.fallbackSize}
              onChange={(next) => onChange(field.key, next)}
              className="col-span-2"
            />
          )
        }
        if (field.kind === 'select') {
          const current = String(rawValue ?? field.fallback ?? field.options[0]?.value ?? '')
          return (
            <label key={field.key} className="block min-w-0 space-y-0.5">
              <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
              <select
                value={current}
                onChange={(e) => onChange(field.key, e.target.value)}
                className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
              >
                {field.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          )
        }
        if (field.kind === 'image' || field.kind === 'icon') {
          return (
            <div key={field.key} className="col-span-2">
              <CollapseImageDropField
                label={label}
                value={typeof rawValue === 'string' ? rawValue : ''}
                locale={locale}
                kind={field.kind === 'icon' ? 'icon' : 'image'}
                onChange={(next) => onChange(field.key, next || undefined)}
              />
            </div>
          )
        }
        if (field.kind === 'code') {
          return (
            <label key={field.key} className="col-span-2 block min-w-0 space-y-0.5">
              <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
              <input
                value={typeof rawValue === 'string' ? rawValue : field.fallback ?? ''}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.key, e.target.value || undefined)}
                className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 font-mono text-[9px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
              />
            </label>
          )
        }
        const textValue = typeof rawValue === 'string' ? rawValue : field.fallback ?? ''
        return (
          <label
            key={field.key}
            className={field.kind === 'text' ? 'col-span-2 block min-w-0 space-y-0.5' : 'block min-w-0 space-y-0.5'}
          >
            <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
            <input
              value={textValue}
              placeholder={field.placeholder ?? (en ? 'Enter value' : '请输入')}
              onChange={(e) => onChange(field.key, e.target.value || undefined)}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
            />
          </label>
        )
      })}
    </div>
  )
}
