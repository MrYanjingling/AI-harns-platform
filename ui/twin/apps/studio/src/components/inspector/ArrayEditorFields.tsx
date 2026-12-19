import { Plus, Trash2 } from 'lucide-react'

import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'

function L(locale: string) {
  const en = locale === 'en-US'
  return (zh: string, enText: string) => (en ? enText : zh)
}

const COLOR_PRESETS: Array<{ key: string; colors: string[]; zh: string; en: string }> = [
  { key: 'none', colors: [], zh: '无', en: 'None' },
  { key: 'single', colors: ['rgba(91,181,249,0.10)'], zh: '单色行', en: 'Single Row' },
  { key: 'alternate', colors: ['rgba(91,181,249,0.10)', 'rgba(66,136,235,0.10)'], zh: '双色交替', en: 'Alternating Rows' },
  { key: 'triple', colors: ['rgba(91,181,249,0.10)', 'rgba(66,136,235,0.10)', 'rgba(56,120,232,0.06)'], zh: '三色交替', en: 'Three-color Rows' },
]

export function ColorArrayField({
  label,
  value,
  locale = 'zh-CN',
  placeholder,
  onChange,
}: {
  label: string
  value: string[]
  locale?: string
  placeholder?: string
  onChange: (next: string[]) => void
}) {
  const tr = L(locale)
  const currentKey = JSON.stringify(value)
  const preset = COLOR_PRESETS.find((p) => JSON.stringify(p.colors) === currentKey)
  const custom = !preset
  const selectOptions = [
    ...COLOR_PRESETS.map((p) => ({ value: p.key, label: tr(p.zh, p.en) })),
    ...(custom ? [{ value: 'custom', label: tr('自定义', 'Custom') }] : []),
  ]
  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
          <select
            value={preset?.key ?? 'custom'}
            onChange={(e) => {
              const next = COLOR_PRESETS.find((p) => p.key === e.target.value)
              if (next) onChange([...next.colors])
            }}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
          >
            {selectOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => onChange([...value, 'rgba(91,181,249,0.10)'])}
          className="flex h-7 shrink-0 items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 text-[10px] text-sky-400 hover:border-sky-500 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {tr('添加颜色', 'Add Color')}
        </button>
      </div>
      {value.length === 0 ? (
        <div className="rounded border border-dashed border-slate-800 py-1 text-center text-[9px] text-slate-600">
          {placeholder ?? tr('暂无颜色', 'No Color')}
        </div>
      ) : (
        <div className="space-y-1">
          {value.map((color, idx) => (
            <div key={`${idx}-${color}`} className="flex items-center gap-1.5">
              <span className="w-5 shrink-0 text-[9px] text-slate-500">#{idx + 1}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-slate-400" title={color}>
                {formatPaintDisplay(color || '#000000', '#000000', locale)}
              </span>
              <GradientColorPicker
                value={color || '#000000'}
                fallback="#000000"
                allowGradient
                onChange={(next) => onChange(value.map((v, i) => (i === idx ? next : v)))}
                className="h-6 w-9 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
              />
              <button
                type="button"
                title={tr('删除', 'Delete')}
                onClick={() => onChange(value.filter((_, i) => i !== idx))}
                className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
              >
                <Trash2 className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const DASH_PRESETS: Array<{ value: string; numbers: number[]; zh: string; en: string }> = [
  { value: '', numbers: [], zh: '无', en: 'None' },
  { value: '16,16', numbers: [16, 16], zh: '长虚线', en: 'Long Dash' },
  { value: '32,32', numbers: [32, 32], zh: '超长虚线', en: 'Extra Long Dash' },
  { value: '3,3', numbers: [3, 3], zh: '短虚线', en: 'Short Dash' },
]

export function DashPatternField({
  label,
  value,
  locale = 'zh-CN',
  placeholder,
  onChange,
}: {
  label: string
  value: number[]
  locale?: string
  placeholder?: string
  onChange: (next: number[]) => void
}) {
  const tr = L(locale)
  const currentText = value.join(',')
  const preset = DASH_PRESETS.find((p) => p.value === currentText)
  const selectValue = preset ? preset.value : 'custom'
  const parse = (raw: string) =>
    raw
      .replaceAll('，', ',')
      .split(/[,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0)
  return (
    <div className="space-y-1.5">
      <label className="block space-y-0.5">
        <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
        <select
          value={selectValue}
          onChange={(e) => {
            if (e.target.value === 'custom') return
            const next = DASH_PRESETS.find((p) => p.value === e.target.value)
            if (next) onChange([...next.numbers])
          }}
          className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
        >
          {DASH_PRESETS.map((p) => (
            <option key={p.value} value={p.value}>{tr(p.zh, p.en)}</option>
          ))}
          <option value="custom">{tr('自定义', 'Custom')}</option>
        </select>
      </label>
      <input
        value={value.join(', ')}
        placeholder={placeholder ?? tr('手动输入，如 5, 3', 'Manual input, e.g. 5, 3')}
        onChange={(e) => onChange(parse(e.target.value))}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
      />
    </div>
  )
}
