import { ChevronDown, ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'

export function CollapsibleInspectorGroup({
  title,
  badge,
  defaultOpen = true,
  children,
}: {
  title: string
  badge?: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-2.5 py-2 text-left transition-colors hover:bg-slate-800/40"
      >
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-sky-400">
          {open ? <ChevronDown className="size-3.5 text-slate-400" /> : <ChevronRight className="size-3.5 text-slate-500" />}
          <span>{title}</span>
        </span>
        {badge ? <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">{badge}</span> : null}
      </button>
      {open ? <div className="space-y-2 border-t border-slate-800/80 px-2.5 py-2.5">{children}</div> : null}
    </section>
  )
}

export const DEFAULT_FONT_FAMILY = 'Arial'
export const FONT_OPTIONS = [
  { value: 'Arial', label: 'Arial' },
  { value: 'Microsoft YaHei', label: '微软雅黑' },
  { value: 'SimHei', label: '黑体' },
  { value: 'SimSun', label: '宋体' },
  { value: 'KaiTi', label: '楷体' },
  { value: 'PingFang SC', label: '苹方' },
  { value: 'Noto Sans SC', label: '思源黑体' },
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Courier New', label: 'Courier New' },
]

const FONT_FAMILY_ALIASES: Record<string, string> = {
  '': DEFAULT_FONT_FAMILY,
  arial: DEFAULT_FONT_FAMILY,
  'arial, sans-serif': DEFAULT_FONT_FAMILY,
  'arial,sans-serif': DEFAULT_FONT_FAMILY,
  'sans-serif, arial': DEFAULT_FONT_FAMILY,
  'sans-serif,arial': DEFAULT_FONT_FAMILY,
  'sans-serif, arial, sans-serif': DEFAULT_FONT_FAMILY,
}

export function normalizeFontFamily(value: unknown): string {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return DEFAULT_FONT_FAMILY
  const alias = FONT_FAMILY_ALIASES[raw.toLowerCase()]
  return alias ?? raw
}

export function getFontFamilyOptions(value?: unknown): Array<{ value: string; label: string }> {
  const normalized = normalizeFontFamily(value)
  return FONT_OPTIONS.some((option) => option.value === normalized)
    ? FONT_OPTIONS
    : [...FONT_OPTIONS, { value: normalized, label: normalized }]
}

export function FontFamilySelect({
  value,
  onChange,
  locale = 'zh-CN',
  className = '',
  title,
}: {
  value: unknown
  onChange: (value: string) => void
  locale?: string
  className?: string
  title?: string
}) {
  const en = locale === 'en-US'
  const current = normalizeFontFamily(value)
  const options = getFontFamilyOptions(current)
  return (
    <select
      value={current}
      title={title ?? current}
      onChange={(e) => onChange(e.target.value)}
      className={className || compactSelectClass}
    >
      {options.map((option) => {
        const label = en
          ? option.value === 'Microsoft YaHei'
            ? 'Microsoft YaHei'
            : option.value === 'SimHei'
              ? 'SimHei'
              : option.value === 'SimSun'
                ? 'SimSun'
                : option.value === 'KaiTi'
                  ? 'KaiTi'
                  : option.value === 'PingFang SC'
                    ? 'PingFang SC'
                    : option.value === 'Noto Sans SC'
                      ? 'Noto Sans SC'
                      : option.label
          : option.label
        return (
          <option key={option.value} value={option.value}>
            {label}
          </option>
        )
      })}
    </select>
  )
}

export const POSITION_OPTIONS = [
  { value: 'top', label: '上方' },
  { value: 'right', label: '右侧' },
  { value: 'bottom', label: '下方' },
  { value: 'left', label: '左侧' },
  { value: 'center', label: '居中' },
]

export const NOTE_POSITION_OPTIONS = [
  { value: 'topRight', label: '右上' },
  { value: 'top', label: '上方' },
  { value: 'topLeft', label: '左上' },
  { value: 'right', label: '右侧' },
  { value: 'center', label: '居中' },
  { value: 'left', label: '左侧' },
  { value: 'bottomRight', label: '右下' },
  { value: 'bottom', label: '下方' },
  { value: 'bottomLeft', label: '左下' },
]

export const compactSelectClass =
  'h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500'

export function normalizeHexColor(raw: string | undefined, fallback: string): string {
  const v = (raw ?? '').trim()
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v
  if (/^#[0-9a-fA-F]{3}$/.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
  return fallback
}
