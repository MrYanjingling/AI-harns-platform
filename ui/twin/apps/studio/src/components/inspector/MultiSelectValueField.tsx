import type { Node2D } from '@twin-studio/schema'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import {
  getMultiSelectOptions,
  getSelectedMultiSelectValues,
  optionMatchesToken,
} from '@twin-studio/engine-2d'

export function MultiSelectValueField({
  node,
  locale = 'zh-CN',
  onChange,
}: {
  node: Node2D
  locale?: string
  onChange: (value: string) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const options = getMultiSelectOptions(node).filter((item) => item.visible !== false)
  const tokens = getSelectedMultiSelectValues(node)
  const selectedLabels = tokens
    .map((token) => options.find((item) => optionMatchesToken(item, token))?.label || token)
    .filter(Boolean)
  const hasSelected = selectedLabels.length > 0

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const toggleToken = (token: string) => {
    const next = [...tokens]
    const idx = next.findIndex((item) => item === token || options.some((opt) => opt.value === token && optionMatchesToken(opt, item)))
    if (idx >= 0) next.splice(idx, 1)
    else next.push(token)
    onChange(next.join(','))
  }

  return (
    <div ref={rootRef} className="relative space-y-1">
      <span className="text-[10px] text-slate-400">{L('当前值', 'Current Value')}</span>
      <button
        type="button"
        title={hasSelected ? selectedLabels.join(', ') : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onMouseDown={(e) => e.preventDefault()}
        className="flex min-h-7 w-full items-center justify-between gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-left text-xs text-slate-200 outline-none hover:border-sky-500 focus:border-sky-500"
      >
        <span className={`min-w-0 flex-1 truncate ${hasSelected ? '' : 'text-slate-500'}`}>
          {hasSelected ? selectedLabels.join(', ') : L('请选择…', 'Select…')}
        </span>
        {open ? <ChevronDown className="size-3 shrink-0 text-slate-500" /> : <ChevronRight className="size-3 shrink-0 text-slate-500" />}
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full overflow-y-auto rounded border border-slate-700 bg-slate-950 p-1 shadow-lg shadow-black/30">
          {options.length === 0 ? (
            <div className="px-2 py-1 text-[10px] text-slate-500">{L('暂无选项', 'No options')}</div>
          ) : null}
          {options.map((option) => {
            const token = option.value || option.label
            const selected = tokens.some((item) => item === token || optionMatchesToken(option, item))
            return (
              <button
                key={token}
                type="button"
                disabled={Boolean(option.disabled)}
                onClick={(e) => {
                  e.stopPropagation()
                  if (option.disabled) return
                  toggleToken(token)
                }}
                className={`flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] ${
                  selected ? 'bg-sky-500/20 text-sky-200' : 'text-slate-300 hover:bg-slate-800'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <span
                  className={`flex size-3.5 shrink-0 items-center justify-center rounded border text-[9px] ${
                    selected ? 'border-sky-500 bg-sky-500/20 text-sky-300' : 'border-slate-600 text-transparent'
                  }`}
                >
                  ✓
                </span>
                <span className="min-w-0 flex-1 truncate" title={option.label || option.value}>
                  {option.label || option.value}
                </span>
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
