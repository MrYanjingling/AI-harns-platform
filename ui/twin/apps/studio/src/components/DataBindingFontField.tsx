import { Bold, Italic } from 'lucide-react'

import { FontFamilySelect } from '@/components/inspector/common'
import { parseCategoryFont, serializeCategoryFont } from '@twin-studio/engine-2d'

export function DataBindingFontField({
  label,
  value,
  locale = 'zh-CN',
  fallbackSize = 14,
  onChange,
  className = '',
}: {
  label: string
  value: string | undefined
  locale?: string
  fallbackSize?: number
  onChange: (next: string) => void
  className?: string
}) {
  const en = locale === 'en-US'
  const parts = parseCategoryFont(value, fallbackSize)
  const update = (patch: Partial<typeof parts>) => onChange(serializeCategoryFont({ ...parts, ...patch }))
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-end gap-1.5">
        <label className="block min-w-0 flex-1 space-y-0.5">
          <span className="block text-[9px] leading-3 text-slate-500">{label}</span>
          <FontFamilySelect
            value={parts.fontFamily}
            onChange={(value) => update({ fontFamily: value })}
            locale={locale}
            className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        <button
          type="button"
          title={en ? 'Bold' : '加粗'}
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
          title={en ? 'Italic' : '倾斜'}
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
        <span className="w-10 shrink-0 text-[9px] text-slate-500">{en ? 'Size' : '字号'}</span>
        <input
          type="range"
          min={6}
          max={96}
          step={1}
          value={parts.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
          className="min-w-0 flex-1 accent-sky-500"
        />
        <span className="w-10 shrink-0 text-right text-[10px] tabular-nums text-sky-300">{parts.fontSize}px</span>
      </label>
    </div>
  )
}
