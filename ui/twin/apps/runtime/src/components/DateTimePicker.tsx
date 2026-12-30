import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useI18n } from '@/providers/I18nProvider'

interface DateTimeParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const pad = (value: number) => String(value).padStart(2, '0')

function nowParts(): DateTimeParts {
  const now = new Date()
  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes(),
    second: now.getSeconds(),
  }
}

function parseLocalValue(value: string): DateTimeParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = match[6] ? Number(match[6]) : 0
  if (
    !Number.isFinite(year) ||
    month < 0 ||
    month > 11 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null
  }
  return { year, month, day, hour, minute, second }
}

function formatLocalValue(parts: DateTimeParts): string {
  return `${parts.year}-${pad(parts.month + 1)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)}`
}

function formatDisplayValue(value: string): string {
  return value ? value.replace('T', ' ') : ''
}

function sameDay(
  a: { year: number; month: number; day: number },
  b: { year: number; month: number; day: number },
): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day
}

export function DateTimePicker({
  value,
  onChange,
  placeholder,
  disabled = false,
  className = '',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}) {
  const { t, locale } = useI18n()
  const isEn = locale === 'en-US'
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DateTimeParts>(() => parseLocalValue(value) ?? nowParts())
  const [viewYear, setViewYear] = useState(() => (parseLocalValue(value) ?? nowParts()).year)
  const [viewMonth, setViewMonth] = useState(() => (parseLocalValue(value) ?? nowParts()).month)
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0 })
  const today = useMemo(() => nowParts(), [])

  const placePanel = useCallback(() => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = 368
    const estimatedHeight = 420
    const padding = 8
    const left = Math.min(
      Math.max(padding, rect.left),
      Math.max(padding, window.innerWidth - width - padding),
    )
    const top =
      rect.bottom + 4 + estimatedHeight <= window.innerHeight
        ? rect.bottom + 4
        : Math.max(padding, rect.top - estimatedHeight - 4)
    setPanelPos({ top, left })
  }, [])

  const openPanel = () => {
    if (disabled) return
    const next = parseLocalValue(value) ?? nowParts()
    setDraft(next)
    setViewYear(next.year)
    setViewMonth(next.month)
    placePanel()
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const reposition = () => placePanel()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition, true)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', reposition)
      window.removeEventListener('scroll', reposition, true)
    }
  }, [open, placePanel])

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1)
    const mondayOffset = (first.getDay() + 6) % 7
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(viewYear, viewMonth, 1 - mondayOffset + index)
      return {
        year: date.getFullYear(),
        month: date.getMonth(),
        day: date.getDate(),
        excluded: date.getMonth() !== viewMonth || date.getFullYear() !== viewYear,
      }
    })
  }, [viewMonth, viewYear])

  const weekdays = isEn
    ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
    : ['一', '二', '三', '四', '五', '六', '日']
  const monthTitle = isEn
    ? `${MONTH_NAMES_EN[viewMonth]} ${viewYear}`
    : `${viewYear}年 ${viewMonth + 1}月`
  const hours = Array.from({ length: 24 }, (_, index) => index)
  const minutes = Array.from({ length: 60 }, (_, index) => index)
  const seconds = Array.from({ length: 60 }, (_, index) => index)

  const moveMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const selectCell = (cell: (typeof cells)[number]) => {
    if (cell.excluded) {
      setViewYear(cell.year)
      setViewMonth(cell.month)
    }
    setDraft((prev) => ({ ...prev, year: cell.year, month: cell.month, day: cell.day }))
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <input
        readOnly
        value={formatDisplayValue(value)}
        placeholder={placeholder ?? ''}
        disabled={disabled}
        onClick={() => {
          if (open) setOpen(false)
          else openPanel()
        }}
        className={`h-9 w-full cursor-pointer rounded-lg border bg-bg pr-8 pl-3 text-xs text-fg outline-none transition-colors focus:border-primary disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? 'border-primary' : 'border-border'
        }`}
      />
      <CalendarDays className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted" />

      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={panelRef}
              onClick={(event) => event.stopPropagation()}
              style={{ position: 'fixed', top: panelPos.top, left: panelPos.left, width: 320 }}
              className="n-date-panel-calendar z-[10000] rounded-lg border border-border bg-surface p-3 text-xs text-fg shadow-2xl"
            >
              <div className="n-date-panel-month mb-2 flex items-center justify-between">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-label={isEn ? 'Previous year' : '上一年'}
                    onClick={() => moveMonth(-12)}
                    className="flex size-7 items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <ChevronsLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={isEn ? 'Previous month' : '上个月'}
                    onClick={() => moveMonth(-1)}
                    className="flex size-7 items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                </div>
                <div className="n-date-panel-month__month-year text-[13px] font-medium text-fg">
                  {monthTitle}
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-label={isEn ? 'Next month' : '下个月'}
                    onClick={() => moveMonth(1)}
                    className="flex size-7 items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={isEn ? 'Next year' : '下一年'}
                    onClick={() => moveMonth(12)}
                    className="flex size-7 items-center justify-center rounded text-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <ChevronsRight className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="n-date-panel-weekdays grid grid-cols-7 pb-1">
                {weekdays.map((day) => (
                  <div
                    key={day}
                    className="n-date-panel-weekdays__day py-1 text-center text-[11px] text-muted"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="n-date-panel__divider mb-1 border-t border-border" />
              <div className="n-date-panel-dates grid grid-cols-7 gap-0.5">
                {cells.map((cell) => {
                  const selected = sameDay(cell, draft)
                  const isToday = sameDay(cell, today)
                  return (
                    <button
                      key={`${cell.year}-${cell.month}-${cell.day}`}
                      type="button"
                      onClick={() => selectCell(cell)}
                      className={`n-date-panel-date flex h-8 items-center justify-center rounded text-[12px] transition-colors ${
                        selected
                          ? 'bg-primary font-medium text-primary-fg'
                          : cell.excluded
                            ? 'text-faint hover:bg-surface-2'
                            : isToday
                              ? 'border border-primary/40 text-primary hover:bg-surface-2'
                              : 'text-fg hover:bg-surface-2'
                      }`}
                    >
                      {cell.day}
                    </button>
                  )
                })}
              </div>

              <div className="n-date-panel__divider my-2 border-t border-border" />
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="mb-1 text-[11px] text-muted">{t('datetime.hour')}</div>
                  <div className="h-[116px] overflow-y-auto rounded border border-border bg-surface-2/50 p-1">
                    {hours.map((hour) => (
                      <button
                        key={hour}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, hour }))}
                        className={`flex h-6 w-full items-center justify-center rounded text-[12px] transition-colors ${
                          draft.hour === hour
                            ? 'bg-primary-soft font-medium text-primary'
                            : 'text-fg hover:bg-surface-2'
                        }`}
                      >
                        {pad(hour)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[11px] text-muted">{t('datetime.minute')}</div>
                  <div className="h-[116px] overflow-y-auto rounded border border-border bg-surface-2/50 p-1">
                    {minutes.map((minute) => (
                      <button
                        key={minute}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, minute }))}
                        className={`flex h-6 w-full items-center justify-center rounded text-[12px] transition-colors ${
                          draft.minute === minute
                            ? 'bg-primary-soft font-medium text-primary'
                            : 'text-fg hover:bg-surface-2'
                        }`}
                      >
                        {pad(minute)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[11px] text-muted">{t('datetime.second')}</div>
                  <div className="h-[116px] overflow-y-auto rounded border border-border bg-surface-2/50 p-1">
                    {seconds.map((second) => (
                      <button
                        key={second}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, second }))}
                        className={`flex h-6 w-full items-center justify-center rounded text-[12px] transition-colors ${
                          draft.second === second
                            ? 'bg-primary-soft font-medium text-primary'
                            : 'text-fg hover:bg-surface-2'
                        }`}
                      >
                        {pad(second)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    onChange('')
                    setOpen(false)
                  }}
                  className="rounded px-1.5 py-1 text-[12px] text-muted hover:bg-surface-2 hover:text-fg"
                >
                  {t('datetime.clear')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(formatLocalValue(draft))
                    setOpen(false)
                  }}
                  className="rounded-md bg-primary px-3 py-1 text-[12px] font-medium text-primary-fg hover:bg-primary-hover"
                >
                  {t('datetime.confirm')}
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
