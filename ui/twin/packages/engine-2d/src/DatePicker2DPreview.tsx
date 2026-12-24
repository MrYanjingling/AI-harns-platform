import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { runNodeComponentEvent } from './component-event'
import { paintToBackgroundStyle, paintToCss } from './GradientColorPicker'
import {
  datePickerPadding,
  formatDatePickerDate,
  formatDatePickerValueByType,
  parseDatePickerDate,
  parseDatePickerFont,
  resolveDatePickerConfig,
  splitDatePickerRange,
  type DatePickerConfig,
  type DatePickerType,
} from './datePickerStyle'

function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function btn(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:|\/|\.{0,2}\/)/i.test(raw.trim())
}
function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}
function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}
function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}
function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1)
}
function monthMatrix(viewYear: number, viewMonth: number, weekStartsMonday = true): Date[] {
  const first = new Date(viewYear, viewMonth, 1)
  const offset = weekStartsMonday ? (first.getDay() + 6) % 7 : first.getDay()
  const start = addDays(first, -offset)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}
function isRangeType(type: DatePickerType): boolean {
  return type === 'dateRange' || type === 'datetimeRange' || type === 'timeRange' || type === 'yearRange'
}
function hasTime(type: DatePickerType): boolean {
  return type === 'datetime' || type === 'datetimeRange' || type === 'time' || type === 'timeRange'
}
function datePickerTypeValue(config: DatePickerConfig): DatePickerType {
  const raw = str(config.dropdownProperties.pickerType, 'date')
  return (['date', 'dateRange', 'datetime', 'datetimeRange', 'year', 'yearRange', 'month', 'yearMonth', 'week', 'quarter', 'halfYear', 'time', 'timeRange'].includes(raw)
    ? raw
    : 'date') as DatePickerType
}
function parseDatePickerSelected(
  text: string | undefined,
  range: boolean,
  multiple: boolean,
  separator: string,
): Date[] {
  const raw = (text ?? '').trim()
  if (!raw) return []
  if (range) {
    return splitDatePickerRange(raw, separator)
      .map((part) => parseDatePickerDate(part))
      .filter((d): d is Date => Boolean(d))
  }
  if (multiple) {
    return raw
      .split(separator || ',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => parseDatePickerDate(part))
      .filter((d): d is Date => Boolean(d))
  }
  const parsed = parseDatePickerDate(raw)
  return parsed ? [parsed] : []
}
function localeLabels(language: string) {
  if (language === 'en') {
    return {
      weekDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      clear: 'Clear',
      ok: 'OK',
      cancel: 'Cancel',
      selectDate: 'Select Date',
      selectTime: 'Select Time',
      back: 'Back',
      quick: 'Quick',
      today: 'Today',
    }
  }
  return {
    weekDays: ['一', '二', '三', '四', '五', '六', '日'],
    months: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    clear: '清空',
    ok: '确定',
    cancel: '取消',
    selectDate: '选择日期',
    selectTime: '选择时间',
    back: '返回',
    quick: '快捷选项',
    today: '今天',
  }
}
function callDatePickerFunction(code: unknown, argNames: string[], values: unknown[]): any {
  const trimmed = typeof code === 'string' ? code.trim() : ''
  if (!trimmed) return undefined
  try {
    let fn: Function | null = null
    try {
      const expr = new Function(`return (${trimmed})`)()
      if (typeof expr === 'function') fn = expr
    } catch {
      // use body form below
    }
    if (!fn) fn = new Function(...argNames, trimmed)
    return fn(...values)
  } catch (error) {
    console.warn('[date-picker] function failed:', error)
    return undefined
  }
}

function transitionCss(config: DatePickerConfig): string | undefined {
  const tr = record(config.transition)
  if (!btn(tr.enabled, true)) return undefined
  const frames = Math.max(0, num(tr.frames, 0))
  const ms = frames > 0 ? frames * 16 : Math.max(0, num(tr.duration, 500))
  const easingMap: Record<string, string> = {
    '': 'linear',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeBoth: 'ease-in-out',
    easeInStrong: 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
    easeOutStrong: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    easeBothStrong: 'cubic-bezier(0.455, 0.03, 0.515, 0.955)',
    elasticIn: 'cubic-bezier(0.55, -0.45, 0.6, 1.45)',
    elasticOut: 'cubic-bezier(0.25, 1.25, 0.45, 1)',
    elasticBoth: 'cubic-bezier(0.45, -0.35, 0.55, 1.35)',
    backIn: 'cubic-bezier(0.6, -0.28, 0.735, 0.045)',
    backOut: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    backBoth: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    bounceIn: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)',
    bounceOut: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
    bounceBoth: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  }
  const easing = easingMap[String(tr.easing ?? '')] ?? 'ease-out'
  return `background-color ${ms}ms ${easing}, border-color ${ms}ms ${easing}, color ${ms}ms ${easing}, box-shadow ${ms}ms ${easing}, opacity ${ms}ms ${easing}`
}

export function DatePicker2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger) => void
}) {
  const wc = record(node.widgetConfig)
  const config = useMemo(() => resolveDatePickerConfig(wc), [wc])
  const dd = config.dropdownProperties
  const type = datePickerTypeValue(config)
  const range = isRangeType(type)
  const timeMode = hasTime(type)
  const multiple = !range && btn(dd.multiple, false)
  const separator = str(dd.rangeFormatSeparator, ' ~ ')
  const disabled = Boolean(node.disabled || config.disabled)
  const readonly = Boolean(config.readonly)
  const warning = Boolean(config.warning) && !disabled
  const locale = record(dd.locales)
  const language = str(locale.language, 'zh')
  const labels = localeLabels(language)
  const S = scale || 1
  const px = (v: number) => v * S
  const pad = datePickerPadding(config.padding)
  const labelFont = parseDatePickerFont(config.labelStyle.font, 14)
  const defaultNow = btn(record(dd.timeStyle).isDefaultNow, true)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const [popupRect, setPopupRect] = useState<{ left: number; top: number; width: number } | null>(null)
  const [viewDate, setViewDate] = useState<Date>(() => {
    const initial = parseDatePickerDate(node.text) ?? new Date()
    return new Date(initial.getFullYear(), initial.getMonth(), 1)
  })
  const [selected, setSelected] = useState<Date[]>(() => parseDatePickerSelected(node.text, range, multiple, separator))
  const [hoverDate, setHoverDate] = useState<Date | null>(null)
  const [hoveredCell, setHoveredCell] = useState<string | null>(null)
  const [headHovered, setHeadHovered] = useState(false)
  const [timeDraft, setTimeDraft] = useState<Date>(() => {
    const parsed = parseDatePickerDate(node.text)
    if (parsed) return parsed
    const now = new Date()
    if (defaultNow) return now
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0)
  })
  const [bodyMode, setBodyMode] = useState<'date' | 'time'>(() => (type === 'time' || type === 'timeRange' ? 'time' : 'date'))

  useEffect(() => {
    setBodyMode(type === 'time' || type === 'timeRange' ? 'time' : 'date')
  }, [type])

  useEffect(() => {
    const parsed = parseDatePickerDate(node.text)
    if (parsed) {
      setTimeDraft(parsed)
      return
    }
    const now = new Date()
    setTimeDraft(defaultNow ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0))
  }, [defaultNow, node.text])

  useEffect(() => {
    if (open) return
    const parts = parseDatePickerSelected(node.text, range, multiple, separator)
    setSelected(parts)
    if (parts[0]) setViewDate(new Date(parts[0].getFullYear(), parts[0].getMonth(), 1))
    if (parts[0]) setTimeDraft(parts[0])
  }, [node.text, range, multiple, separator, open])

  const updatePopupRect = () => {
    const el = rootRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pickerWidth = Math.max(120, num(dd.pickerWidth, 280) * S)
    const optionStyle = record(dd.optionStyle)
    const quickW = btn(optionStyle.visible, false) ? num(optionStyle.width, 96) * S + num(optionStyle.splitLineWidth, 1) * S + num(optionStyle.splitLineLeftGap, 0) * S + num(optionStyle.splitLineRightGap, 0) * S : 0
    const paneCount = range ? 2 : 1
    const totalWidth = pickerWidth * paneCount + (range ? num(dd.rangeDateGap, 24) * S : 0) + quickW
    const fixedBoxWidth = num(dd['box.width'], 0) * S
    const width = Math.max(80, fixedBoxWidth > 0 ? fixedBoxWidth : totalWidth)
    const align = dd['box.align'] === 'center' ? 'center' : dd['box.align'] === 'right' ? 'right' : 'left'
    const topStyle = record(dd.headStyle)
    const bodyStyle = record(dd.bodyStyle)
    const bottomStyle = record(dd.bottomStyle)
    const showBottom = btn(dd.confirm, true) || btn(multiple, false) || timeMode
    const rawHeight =
      num(dd.pickerPadding?.[0], 4) * S +
      num(topStyle.height, 40) * S +
      num(topStyle.bottomLineWidth, 1) * S +
      num(bodyStyle.height, 240) * S +
      (showBottom ? num(bottomStyle.height, 40) * S + num(bottomStyle.topLineWidth, 0) * S : 0) +
      num(dd.pickerPadding?.[2], 4) * S
    const minHeight = num(dd['box.minHeight'], 0) * S
    const maxHeight = num(dd['box.maxHeight'], 0) * S
    const height = Math.max(minHeight, maxHeight > 0 ? Math.min(rawHeight, maxHeight) : rawHeight)
    const gap = Math.max(0, num(dd['box.popupGap'], 0)) * S
    let left = rect.left
    if (align === 'center') left = rect.left + (rect.width - width) / 2
    else if (align === 'right') left = rect.right - width
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
    let top = rect.bottom + gap
    if (dd['box.popupDirection'] === 'top') top = rect.top - gap - height
    top = Math.max(8, Math.min(top, window.innerHeight - Math.min(height, 520) - 8))
    setPopupRect({ left, top, width })
  }

  useEffect(() => {
    if (!open) return
    updatePopupRect()
    const onDown = (event: MouseEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return
      const menu = document.querySelector<HTMLElement>('[data-twin-date-picker-popup="true"]')
      if (menu?.contains(event.target as Node)) return
      setOpen(false)
    }
    const onResize = () => updatePopupRect()
    document.addEventListener('mousedown', onDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open, S, config])

  const emit = (trigger: NodeEventTrigger) => onEvent?.(trigger)

  const commit = (dates: Date[]) => {
    const prev = str(node.text, '')
    const format = str(config.format, 'YYYY-MM-DD')
    const text = multiple && !range
      ? dates.map((date) => formatDatePickerDate(date, format)).join(separator)
      : formatDatePickerValueByType(dates, type, format, separator)
    onUpdateNode?.(node.id, { text })
    emit('valueChange')
    runNodeComponentEvent(
      node,
      { kind: 'change', type: 'change', oldValue: prev, newValue: text, value: text, dates },
      { width: node.width, height: node.height, id: node.id, name: node.name },
    )
  }

  const closeAndCommit = (dates: Date[]) => {
    commit(dates)
    setOpen(false)
  }

  const shouldAutoCommit = () => btn(config.instantChange, true) || btn(dd.autoSetValue, false)
  const pickerView = { width: node.width, height: node.height, id: node.id, name: node.name }
  const runSelectable = (code: unknown, info: Record<string, unknown>) => {
    const trimmed = str(code, '').trim()
    if (!trimmed) return true
    const result = callDatePickerFunction(trimmed, ['info', 'data', 'view'], [info, info.data ?? info, pickerView])
    return result === undefined ? true : Boolean(result)
  }
  const confirmAllowed = () => {
    const code = str(dd.confirmableFunc, '').trim()
    if (!code) return true
    const info = { selected, dates: selected, range, type }
    const result = callDatePickerFunction(code, ['pane', 'info', 'data', 'view'], [null, info, selected, pickerView])
    return result === undefined ? true : Boolean(result)
  }

  const selectDate = (date: Date) => {
    if (disabled || readonly) return
    const nextDay = startOfDay(date)
    const withTime = new Date(
      nextDay.getFullYear(),
      nextDay.getMonth(),
      nextDay.getDate(),
      timeMode ? timeDraft.getHours() : 0,
      timeMode ? timeDraft.getMinutes() : 0,
      timeMode ? timeDraft.getSeconds() : 0,
    )
    if (range) {
      let next: Date[]
      if (selected.length === 0 || selected.length >= 2) next = [withTime]
      else {
        const start = selected[0]!
        if (withTime.getTime() < start.getTime() && !timeMode) next = [withTime, start]
        else if (withTime.getTime() < start.getTime()) next = [withTime]
        else next = [start, withTime]
      }
      const willClose = next.length === 2 && !btn(dd.confirm, true) && !btn(multiple, false)
      setSelected(next)
      if (willClose) closeAndCommit(next)
      else if (shouldAutoCommit()) commit(next)
      return
    }
    if (multiple) {
      const exists = selected.some((item) => sameDay(item, withTime))
      const next = exists
        ? selected.filter((item) => !sameDay(item, withTime))
        : [...selected, withTime].sort((a, b) => a.getTime() - b.getTime())
      setSelected(next)
      if (shouldAutoCommit()) commit(next)
      return
    }
    const next = [withTime]
    const willClose = !btn(dd.confirm, true) && !timeMode
    setSelected(next)
    if (willClose) closeAndCommit(next)
    else if (shouldAutoCommit()) commit(next)
  }

  const selectMonth = (year: number, month: number) => {
    if (disabled || readonly) return
    const current = selected[0] ?? timeDraft
    const next = new Date(year, month, current.getDate(), current.getHours(), current.getMinutes(), current.getSeconds())
    if (range) {
      const nextRange = selected.length === 1 ? [selected[0]!, new Date(year, month, selected[0]!.getDate())] : [next]
      setSelected(nextRange)
      if (nextRange.length === 2 && !btn(dd.confirm, true)) closeAndCommit(nextRange)
      else if (shouldAutoCommit()) commit(nextRange)
    } else {
      setSelected([next])
      setTimeDraft(next)
      if (!btn(dd.confirm, true) && !btn(multiple, false)) closeAndCommit([next])
      else if (shouldAutoCommit()) commit([next])
    }
    setBodyMode('date')
  }

  const selectYear = (year: number) => {
    if (disabled || readonly) return
    const current = selected[0] ?? timeDraft
    const next = new Date(year, current.getMonth(), current.getDate(), current.getHours(), current.getMinutes(), current.getSeconds())
    if (type === 'yearRange') {
      const nextRange = selected.length === 0 || selected.length >= 2 ? [next] : [selected[0]!, next]
      if (nextRange.length === 2 && nextRange[1]!.getTime() < nextRange[0]!.getTime()) nextRange.reverse()
      setSelected(nextRange)
      if (nextRange.length === 2 && !btn(dd.confirm, true)) closeAndCommit(nextRange)
      else if (shouldAutoCommit()) commit(nextRange)
    } else {
      setSelected([next])
      setTimeDraft(next)
      if (!btn(dd.confirm, true) && !btn(multiple, false)) closeAndCommit([next])
      else if (shouldAutoCommit()) commit([next])
    }
    setBodyMode('date')
  }

  const clearValue = () => {
    if (disabled || readonly) return
    setSelected([])
    setHoverDate(null)
    commit([])
    setOpen(false)
  }

  const normalized = (dates: Date[]) => dates.map((date) => {
    const base = startOfDay(date)
    return timeMode
      ? new Date(base.getFullYear(), base.getMonth(), base.getDate(), timeDraft.getHours(), timeDraft.getMinutes(), timeDraft.getSeconds())
      : base
  })

  const confirmDraft = () => {
    const baseDates = selected.length > 0 ? selected : [timeDraft]
    closeAndCommit(normalized(baseDates))
  }

  const stateStyle = disabled
    ? config.disabledStyle
    : warning
      ? config.warnStyle
      : open || focused
        ? config.selectStyle
        : hovered
          ? config.hoverStyle
          : {}
  const stateRec = record(stateStyle)
  const bg = str(stateRec.background, '') || config.background
  const bgImage = str(stateRec.backgroundImage, '') || config.backgroundImage
  const borderColor = str(stateRec.borderColor, '') || str(config.borderStyle.color, 'rgba(91,181,249,0.2)')
  const borderWidth = Math.max(0, num(config.borderStyle.width, 1))
  const borderDash = Array.isArray(config.borderStyle.pattern) && config.borderStyle.pattern.length > 0 ? 'dashed' : 'solid'
  const borderSimpleMode = Boolean(config.borderStyle.simpleMode)
  const cornerRadius = Math.max(0, num(config.borderStyle.cornerRadius, 3))
  const labelColor = disabled
    ? str(config.disabledStyle.labelColor, 'rgba(120,128,136,0.6)')
    : str(node.text, '')
      ? str(stateRec.labelColor, '') || str(config.labelStyle.color, 'rgb(255,255,255)')
      : config.placeholderLabelColor
  const showClear = config.clearable && !disabled && !readonly && Boolean(str(node.text, '').trim())
  const dropdown = record(config.dropdownIconStyle)
  const clearButton = record(config.clearButtonStyle)
  const showClearHover = btn(clearButton.showWhenHover, true)
  const cursor = disabled ? str(config.disabledStyle.cursor, 'not-allowed') : str(stateRec.cursor, '') || str(config.hoverStyle.cursor, 'text')
  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    background: bg,
    backgroundImage: bgImage ? `url("${bgImage}")` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    border: borderWidth > 0 && !borderSimpleMode ? `${px(borderWidth)}px ${borderDash} ${paintToCss(borderColor, '#5bb5f9')}` : 'none',
    borderBottom: borderWidth > 0 && borderSimpleMode ? `${px(borderWidth)}px ${borderDash} ${paintToCss(borderColor, '#5bb5f9')}` : undefined,
    borderRadius: px(cornerRadius),
    paddingTop: px(pad[0]),
    paddingRight: px(Math.max(pad[1], num(dropdown.rightGap, 8) + num(dropdown.width, 12))),
    paddingBottom: px(pad[2]),
    paddingLeft: px(pad[3]),
    color: paintToCss(labelColor, '#ffffff'),
    fontFamily: labelFont.fontFamily,
    fontSize: px(labelFont.fontSize),
    fontWeight: labelFont.fontWeight === 'bold' ? 700 : 400,
    fontStyle: labelFont.fontStyle,
    cursor,
    userSelect: 'none',
    outline: 'none',
    transition: transitionCss(config),
    ...paintToBackgroundStyle(bg, 'transparent'),
  }

  const dropdownIconRaw = str(dropdown.icon, '').trim()
  const dropdownIconColor = disabled ? str(config.disabledStyle.dropdownIconColor, 'rgba(145,175,255,0.3)') : str(dropdown.color, '#5bb5f9')
  const dropdownIconSize = Math.max(4, num(dropdown.width, 12))
  const clearIconRaw = str(clearButton.icon, '').trim()
  const placeholderText = node.placeholder !== undefined ? str(node.placeholder, '') : str(config.placeholder, '')
  const showBottom = btn(dd.confirm, true) || btn(dd.multiple, false) || timeMode
  const headStyle = record(dd.headStyle)
  const bodyStyle = record(dd.bodyStyle)
  const bottomStyle = record(dd.bottomStyle)
  const timeStyle = record(dd.timeStyle)
  const optionStyle = record(dd.optionStyle)
  const hoverCell = record(record(dd.hoverStyle))
  const selectCell = record(record(dd.selectStyle))
  const disabledCell = record(record(dd.disabledStyle))
  const pickerBackground = str(dd.pickerBackground, 'transparent')
  const pickerWidth = Math.max(120, num(dd.pickerWidth, 280) * S)
  const pickerPadding = datePickerPadding(dd.pickerPadding, [4, 12, 4, 12]).map((v) => v * S) as [number, number, number, number]
  const headHeight = Math.max(20, num(headStyle.height, 40) * S)
  const bodyHeight = Math.max(80, num(bodyStyle.height, 240) * S)
  const bottomHeight = Math.max(0, num(bottomStyle.height, 40) * S)
  const boxBorderWidth = Math.max(0, num(dd['box.borderWidth'], 1))
  const boxCornerRadius = Math.max(0, num(dd['box.cornerRadius'], 4))
  const popupStyle: CSSProperties | undefined = popupRect
    ? {
        position: 'fixed',
        left: popupRect.left,
        top: popupRect.top,
        width: popupRect.width,
        zIndex: 100001,
        boxSizing: 'border-box',
        ...paintToBackgroundStyle(str(dd['box.background'], '#0b1b33'), '#0b1b33'),
        border: boxBorderWidth > 0 ? `${px(boxBorderWidth)}px solid ${paintToCss(str(dd['box.borderColor'], '#5bb5f9'), 'rgba(91,181,249,0.2)')}` : 'none',
        borderRadius: px(boxCornerRadius),
        boxShadow: btn(dd['box.shadow'], true)
          ? `${px(num(dd['box.shadowOffsetX'], 0))}px ${px(num(dd['box.shadowOffsetY'], 4))}px ${px(num(dd['box.shadowBlur'], 12))}px ${paintToCss(str(dd['box.shadowColor'], 'rgba(9,18,41,0.8)'), 'rgba(9,18,41,0.8)')}`
          : undefined,
        minHeight: num(dd['box.minHeight'], 0) > 0 ? px(num(dd['box.minHeight'], 0)) : undefined,
        maxHeight: num(dd['box.maxHeight'], 0) > 0 ? px(num(dd['box.maxHeight'], 0)) : undefined,
        overflowY: num(dd['box.maxHeight'], 0) > 0 ? 'auto' : 'hidden',
        overflowX: 'hidden',
      }
    : undefined

  const renderHead = (paneDate: Date, _paneIndex: number, onPrevYear: () => void, onPrevMonth: () => void, onNextMonth: () => void, onNextYear: () => void) => {
    const headFont = parseDatePickerFont(headStyle.labelFont, 14)
    const labelColor = paintToCss(
      headHovered ? str(hoverCell.headLabelColor, str(headStyle.labelColor, '#5bb5f9')) : str(headStyle.labelColor, '#5bb5f9'),
      '#5bb5f9',
    )
    const iconBtn = (text: string, visible: boolean, gap: number, onClick: () => void, kind: 'year' | 'month') => {
      if (!visible) return null
      const width = kind === 'year' ? num(headStyle.yearIconWidth, 14) : num(headStyle.monthIconWidth, 14)
      const height = kind === 'year' ? num(headStyle.yearIconHeight, 14) : num(headStyle.monthIconHeight, 14)
      const baseColor = kind === 'year' ? str(headStyle.yearIconColor, '#5bb5f9') : str(headStyle.monthIconColor, '#5bb5f9')
      const color = paintToCss(headHovered ? str(hoverCell.headIconColor, baseColor) : baseColor, '#5bb5f9')
      const cursor = disabled || readonly ? 'default' : btn(dd.cursorControl, false) ? str(hoverCell.cursor, 'pointer') : 'pointer'
      return (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => { e.stopPropagation(); if (!disabled && !readonly) onClick() }}
          style={{ width: px(Math.max(4, width)), height: px(Math.max(4, height)), padding: 0, marginLeft: px(gap), border: 'none', background: 'transparent', color, cursor, fontSize: px(Math.min(14, Math.max(8, width))), lineHeight: 1, flexShrink: 0 }}
        >
          {text}
        </button>
      )
    }
    const dateLabel = `${paneDate.getFullYear()}`
    const monthLabel = labels.months[paneDate.getMonth()] || `${paneDate.getMonth() + 1}月`
    return (
      <div
        onMouseEnter={() => setHeadHovered(true)}
        onMouseLeave={() => setHeadHovered(false)}
        style={{
          height: headHeight,
          display: 'flex',
          alignItems: 'center',
          gap: px(4),
          borderBottom: num(headStyle.bottomLineWidth, 1) > 0 ? `${px(num(headStyle.bottomLineWidth, 1))}px solid ${paintToCss(str(headStyle.bottomLineColor, 'rgba(138,204,255,0.2)'), 'rgba(138,204,255,0.2)')}` : 'none',
          boxSizing: 'border-box',
          color: labelColor,
          fontFamily: headFont.fontFamily,
          fontSize: px(headFont.fontSize),
          fontWeight: headFont.fontWeight === 'bold' ? 700 : 400,
          fontStyle: headFont.fontStyle,
          flexShrink: 0,
        }}
      >
        {iconBtn('«', btn(headStyle.previousYearIconVisible, true), num(headStyle.previousYearIconLeftGap, 0), () => onPrevYear(), 'year')}
        {iconBtn('‹', btn(headStyle.previousMonthIconVisible, true), num(headStyle.previousMonthIconLeftGap, 10), () => onPrevMonth(), 'month')}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: px(4), whiteSpace: 'nowrap' }}>
          {type === 'year' || type === 'yearRange' ? (
            <span style={{ transform: `translateX(${px(num(headStyle.yearLabelOffsetX, 0))}px)` }}>{dateLabel}</span>
          ) : type === 'month' || type === 'yearMonth' ? (
            <span style={{ transform: `translateX(${px(num(headStyle.yearLabelOffsetX, 0))}px)` }}>{dateLabel}</span>
          ) : (
            <>
              <span style={{ transform: `translateX(${px(num(headStyle.yearLabelOffsetX, 0))}px)` }}>{dateLabel}</span>
              <span style={{ transform: `translateX(${px(num(headStyle.monthLabelOffsetX, 0))}px)` }}>{monthLabel}</span>
            </>
          )}
        </div>
        {iconBtn('›', btn(headStyle.nextMonthIconVisible, true), num(headStyle.nextMonthIconRightGap, 10), () => onNextMonth(), 'month')}
        {iconBtn('»', btn(headStyle.nextYearIconVisible, true), num(headStyle.nextYearIconRightGap, 0), () => onNextYear(), 'year')}
      </div>
    )
  }

  const cellCursor = disabled
    ? str(disabledCell.cursor, 'not-allowed')
    : readonly
      ? 'default'
      : btn(dd.cursorControl, false)
        ? str(hoverCell.cursor, 'pointer')
        : 'pointer'

  const dayCellStyle = (date: Date, inMonth: boolean): CSSProperties => {
    const cellKey = `d-${date.getTime()}`
    const cellHovered = hoveredCell === cellKey
    const selectedStart = selected[0] ? sameDay(selected[0], date) : false
    const selectedEnd = selected[1] ? sameDay(selected[1], date) : false
    const isSelected = selectedStart || selectedEnd
    const isHoverRange = range && selected.length === 1 && hoverDate && date >= startOfDay(selected[0]!) && date <= startOfDay(hoverDate) && !isSelected
    const fontSource = disabled
      ? disabledCell.dateLabelFont
      : isSelected || isHoverRange
        ? range
          ? selectCell.rangeDateLabelFont ?? selectCell.dateLabelFont
          : selectCell.dateLabelFont
        : cellHovered
          ? hoverCell.dateLabelFont
          : inMonth ? bodyStyle.dateLabelFont : bodyStyle.otherDateLabelFont
    const cellFont = parseDatePickerFont(fontSource ?? (inMonth ? bodyStyle.dateLabelFont : bodyStyle.otherDateLabelFont), 14)
    const label = disabled
      ? str(disabledCell.dateLabelColor, str(bodyStyle.dateLabelColor, '#ffffff'))
      : isSelected
        ? range
          ? str(selectCell.rangeDateLabelColor, str(selectCell.dateLabelColor, str(bodyStyle.dateLabelColor, '#ffffff')))
          : str(selectCell.dateLabelColor, str(bodyStyle.dateLabelColor, '#ffffff'))
        : isHoverRange
          ? str(selectCell.rangeDateLabelColor, str(bodyStyle.dateLabelColor, '#ffffff'))
          : cellHovered
            ? str(hoverCell.dateLabelColor, str(bodyStyle.dateLabelColor, '#ffffff'))
            : inMonth
              ? str(bodyStyle.dateLabelColor, '#ffffff')
              : str(bodyStyle.otherDateLabelColor, 'rgba(255,255,255,0.5)')
    const bg = disabled
      ? ''
      : isSelected
        ? range
          ? str(selectCell.rangeDateBackground, str(selectCell.dateCellBackground, ''))
          : str(selectCell.dateCellBackground, '')
        : isHoverRange
          ? str(selectCell.inRangeDateBackground, str(selectCell.rangeDateBackground, ''))
          : cellHovered
            ? str(hoverCell.dateCellBackground, '')
            : ''
    const borderWidth = Math.max(
      0,
      num(
        disabled
          ? disabledCell.dateBorderWidth
          : isSelected
            ? selectCell.dateBorderWidth
            : cellHovered
              ? hoverCell.dateBorderWidth
              : bodyStyle.dateBorderWidth,
        0,
      ),
    )
    const todayColor = paintToCss(str(bodyStyle.todayMarkColor, '#7bc3fa'), '#7bc3fa')
    const todayMark = sameDay(date, new Date()) ? `inset 0 -2px 0 ${todayColor}` : undefined
    return {
      height: Math.max(18, num(bodyStyle.cellHeight, 32) * S),
      borderRadius: px(num(bodyStyle.dateCellCornerRadius, 4)),
      background: bg || undefined,
      color: label,
      fontFamily: cellFont.fontFamily,
      fontSize: px(cellFont.fontSize),
      fontWeight: cellFont.fontWeight === 'bold' ? 700 : 400,
      fontStyle: cellFont.fontStyle,
      opacity: inMonth ? 1 : 0.72,
      border: borderWidth > 0 ? `${px(borderWidth)}px solid ${paintToCss(label, 'transparent')}` : 'none',
      boxShadow: todayMark,
      padding: 0,
      cursor: cellCursor,
    }
  }

  const renderDayGrid = (paneDate: Date) => {
    const cellWidth = Math.max(12, num(bodyStyle.cellWidth, 32) * S)
    const cellHeight = Math.max(18, num(bodyStyle.cellHeight, 32) * S)
    const weekHeight = Math.max(18, num(bodyStyle.weekHeight, 32) * S)
    const weekFont = parseDatePickerFont(bodyStyle.weekLabelFont, 12)
    const weekLineWidth = Math.max(0, num(bodyStyle.weekBottomLineWidth, 0))
    const weekLineColor = paintToCss(str(bodyStyle.weekLabelColor, '#ffffff'), '#ffffff')
    const dates = monthMatrix(paneDate.getFullYear(), paneDate.getMonth())
    return (
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(7, minmax(0, 1fr))`,
            height: weekHeight,
            alignItems: 'center',
            color: weekLineColor,
            fontFamily: weekFont.fontFamily,
            fontSize: px(weekFont.fontSize),
            fontWeight: weekFont.fontWeight === 'bold' ? 700 : 400,
            fontStyle: weekFont.fontStyle,
            textAlign: 'center',
            marginBottom: px(num(bodyStyle.weekBottomGap, 0)),
            borderBottom: weekLineWidth > 0 ? `${px(weekLineWidth)}px solid ${weekLineColor}` : 'none',
            boxSizing: 'border-box',
          }}
        >
          {labels.weekDays.map((label) => <span key={label}>{label}</span>)}
        </div>
        <div
          style={{ display: 'grid', gridTemplateColumns: `repeat(7, minmax(${px(cellWidth)}px, 1fr))`, gridAutoRows: `${cellHeight}px`, height: 'calc(100% - ' + px(weekHeight) + 'px)', overflow: 'hidden' }}
          onMouseLeave={() => {
            setHoverDate(null)
            setHoveredCell(null)
          }}
        >
          {dates.map((date) => {
            const inMonth = date.getMonth() === paneDate.getMonth()
            const selectableCode =
              type === 'week'
                ? dd.weekSelectableFunc
                : type === 'quarter'
                  ? dd.quarterSelectableFunc
                  : type === 'halfYear'
                    ? dd.halfYearSelectableFunc
                    : dd.dateSelectableFunc
            const selectable = runSelectable(selectableCode, {
              date,
              value: formatDatePickerDate(date, 'YYYY-MM-DD'),
              type,
              data: date,
            })
            return (
              <button
                key={`${date.getTime()}`}
                type="button"
                disabled={disabled || readonly || !selectable}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => {
                  setHoveredCell(`d-${date.getTime()}`)
                  if (range) setHoverDate(date)
                }}
                onMouseLeave={() => {
                  setHoveredCell(null)
                  setHoverDate(null)
                }}
                onClick={(e) => { e.stopPropagation(); selectDate(date) }}
                style={dayCellStyle(date, inMonth)}
                title={formatDatePickerDate(date, 'YYYY-MM-DD')}
              >
                {date.getDate()}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const renderMonthGrid = (paneDate: Date) => {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridAutoRows: '1fr', gap: px(4), flex: 1 }}>
        {labels.months.map((label, index) => {
          const cellKey = `m-${paneDate.getFullYear()}-${index}`
          const cellHovered = hoveredCell === cellKey
          const isSelected = selected.some((date) => date.getFullYear() === paneDate.getFullYear() && date.getMonth() === index)
          const selectedStyle = record(isSelected ? selectCell : cellHovered ? hoverCell : {})
          const fontSource = disabled
            ? disabledCell.monthLabelFont
            : isSelected
              ? selectCell.monthLabelFont
              : cellHovered
                ? hoverCell.monthLabelFont
                : bodyStyle.monthLabelFont
          const dateFont = parseDatePickerFont(fontSource ?? bodyStyle.monthLabelFont, 14)
          const color = disabled
            ? str(disabledCell.monthLabelColor, str(bodyStyle.monthLabelColor, '#5bb5f9'))
            : isSelected
              ? str(selectCell.monthLabelColor, str(bodyStyle.monthLabelColor, '#5bb5f9'))
              : cellHovered
                ? str(hoverCell.monthLabelColor, str(bodyStyle.monthLabelColor, '#5bb5f9'))
                : str(bodyStyle.monthLabelColor, '#5bb5f9')
          const borderWidth = Math.max(
            0,
            num(isSelected ? selectCell.monthBorderWidth : cellHovered ? hoverCell.monthBorderWidth : bodyStyle.monthBorderWidth, 0),
          )
          const extend = Math.max(0, num(bodyStyle.monthCellExtend, 8))
          const selectable = runSelectable(dd.monthSelectableFunc, {
            year: paneDate.getFullYear(),
            month: index + 1,
            index,
            value: `${paneDate.getFullYear()}-${String(index + 1).padStart(2, '0')}`,
            data: { year: paneDate.getFullYear(), month: index + 1 },
          })
          return (
            <button
              key={label}
              type="button"
              disabled={disabled || readonly || !selectable}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setHoveredCell(cellKey)}
              onMouseLeave={() => setHoveredCell(null)}
              onClick={(e) => { e.stopPropagation(); selectMonth(paneDate.getFullYear(), index) }}
              style={{
                border: borderWidth > 0 ? `${px(borderWidth)}px solid ${paintToCss(color, 'transparent')}` : 'none',
                borderRadius: px(num(bodyStyle.monthCellCornerRadius, 4)),
                padding: px(extend / 2),
                background: isSelected || cellHovered ? str(selectedStyle.monthCellBackground, '') || undefined : undefined,
                color,
                fontFamily: dateFont.fontFamily,
                fontSize: px(dateFont.fontSize),
                fontWeight: dateFont.fontWeight === 'bold' ? 700 : 400,
                fontStyle: dateFont.fontStyle,
                cursor: cellCursor,
              }}
            >
              {label}
            </button>
          )
        })}
      </div>
    )
  }

  const renderYearGrid = (paneDate: Date) => {
    const startYear = Math.floor(paneDate.getFullYear() / 10) * 10
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridAutoRows: '1fr', gap: px(4), flex: 1 }}>
        {Array.from({ length: 12 }, (_, i) => startYear + i).map((year) => {
          const cellKey = `y-${year}`
          const cellHovered = hoveredCell === cellKey
          const isSelected = selected.some((date) => date.getFullYear() === year)
          const selectedStyle = record(isSelected ? selectCell : cellHovered ? hoverCell : {})
          const fontSource = disabled
            ? disabledCell.yearLabelFont
            : isSelected
              ? selectCell.yearLabelFont
              : cellHovered
                ? hoverCell.yearLabelFont
                : bodyStyle.yearLabelFont
          const dateFont = parseDatePickerFont(fontSource ?? bodyStyle.yearLabelFont, 14)
          const color = disabled
            ? str(disabledCell.yearLabelColor, str(bodyStyle.yearLabelColor, '#5bb5f9'))
            : isSelected
              ? str(selectCell.yearLabelColor, str(bodyStyle.yearLabelColor, '#5bb5f9'))
              : cellHovered
                ? str(hoverCell.yearLabelColor, str(bodyStyle.yearLabelColor, '#5bb5f9'))
                : str(bodyStyle.yearLabelColor, '#5bb5f9')
          const borderWidth = Math.max(
            0,
            num(isSelected ? selectCell.yearBorderWidth : cellHovered ? hoverCell.yearBorderWidth : bodyStyle.yearBorderWidth, 0),
          )
          const extend = Math.max(0, num(bodyStyle.yearCellExtend, 10))
          const selectable = runSelectable(dd.yearSelectableFunc, {
            year,
            value: String(year),
            data: year,
          })
          return (
            <button
              key={year}
              type="button"
              disabled={disabled || readonly || !selectable}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setHoveredCell(cellKey)}
              onMouseLeave={() => setHoveredCell(null)}
              onClick={(e) => { e.stopPropagation(); selectYear(year) }}
              style={{
                border: borderWidth > 0 ? `${px(borderWidth)}px solid ${paintToCss(color, 'transparent')}` : 'none',
                borderRadius: px(num(bodyStyle.yearCellCornerRadius, 4)),
                padding: px(extend / 2),
                background: isSelected || cellHovered ? str(selectedStyle.yearCellBackground, '') || undefined : undefined,
                color,
                fontFamily: dateFont.fontFamily,
                fontSize: px(dateFont.fontSize),
                fontWeight: dateFont.fontWeight === 'bold' ? 700 : 400,
                fontStyle: dateFont.fontStyle,
                cursor: cellCursor,
              }}
            >
              {year}
            </button>
          )
        })}
      </div>
    )
  }

  const renderTimeColumns = () => {
    const dateFont = parseDatePickerFont(timeStyle.labelStyle?.font ?? bodyStyle.dateLabelFont, 14)
    const hourVisible = btn(timeStyle.hourVisible, true)
    const minuteVisible = btn(timeStyle.minuteVisible, true)
    const secondVisible = btn(timeStyle.secondVisible, true)
    const tbLineVisible = btn(timeStyle.tbLineVisible, false)
    const listGap = Math.max(0, num(timeStyle.listGap, 5))
    const current = timeDraft
    const columns: Array<{ key: 'hour' | 'minute' | 'second'; max: number; value: number; onChange: (n: number) => void }> = []
    if (hourVisible) columns.push({ key: 'hour', max: 23, value: current.getHours(), onChange: (n) => setTimeDraft(new Date(current.getFullYear(), current.getMonth(), current.getDate(), n, current.getMinutes(), current.getSeconds())) })
    if (minuteVisible) columns.push({ key: 'minute', max: 59, value: current.getMinutes(), onChange: (n) => setTimeDraft(new Date(current.getFullYear(), current.getMonth(), current.getDate(), current.getHours(), n, current.getSeconds())) })
    if (secondVisible) columns.push({ key: 'second', max: 59, value: current.getSeconds(), onChange: (n) => setTimeDraft(new Date(current.getFullYear(), current.getMonth(), current.getDate(), current.getHours(), current.getMinutes(), n)) })
    return (
      <div style={{ display: 'flex', gap: px(listGap), marginTop: px(4), flexShrink: 0 }}>
        {columns.map((col, idx) => (
          <select
            key={col.key}
            value={col.value}
            disabled={disabled || readonly}
            onChange={(e) => col.onChange(Number(e.target.value))}
            style={{ flex: 1, minWidth: 0, height: px(26), borderRadius: px(4), border: '1px solid rgba(91,181,249,0.25)', borderLeft: idx > 0 && tbLineVisible ? '1px solid rgba(138,204,255,0.6)' : '1px solid rgba(91,181,249,0.25)', background: 'rgba(0,0,0,0.25)', color: str(bodyStyle.dateLabelColor, '#ffffff'), fontFamily: dateFont.fontFamily, fontSize: px(12), textAlign: 'center', cursor: cellCursor }}
          >
            {Array.from({ length: col.max + 1 }, (_, i) => <option key={i} value={i}>{String(i).padStart(2, '0')}</option>)}
          </select>
        ))}
      </div>
    )
  }

  const pickerPaneStyle: CSSProperties = {
    background: pickerBackground,
    borderRadius: px(num(dd.pickerCornerRadius, 3)),
    paddingTop: px(pickerPadding[0]),
    paddingRight: px(pickerPadding[1]),
    paddingBottom: px(pickerPadding[2]),
    paddingLeft: px(pickerPadding[3]),
    width: pickerWidth,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
  }

  const renderPane = (paneDate: Date, paneIndex: number) => {
    const currentType = type
    const isMonthGrid = currentType === 'month' || currentType === 'yearMonth'
    const isYearGrid = currentType === 'year' || currentType === 'yearRange'
    const showTimeInPane = timeMode
    const paneBodyHeight = Math.max(80, bodyHeight - pickerPadding[0] - pickerPadding[2] - (showBottom ? 0 : 0))
    return (
      <div key={paneIndex} style={pickerPaneStyle}>
        {renderHead(
          paneDate,
          paneIndex,
          () => {
            if (currentType === 'year' || currentType === 'yearRange') setViewDate(new Date(paneDate.getFullYear() - 10, paneDate.getMonth(), 1))
            else setViewDate(new Date(paneDate.getFullYear() - 1, paneDate.getMonth(), 1))
          },
          () => {
            if (currentType === 'year' || currentType === 'yearRange') setViewDate(new Date(paneDate.getFullYear() - 10, paneDate.getMonth(), 1))
            else setViewDate(new Date(paneDate.getFullYear(), paneDate.getMonth() - 1, 1))
          },
          () => {
            if (currentType === 'year' || currentType === 'yearRange') setViewDate(new Date(paneDate.getFullYear() + 10, paneDate.getMonth(), 1))
            else setViewDate(new Date(paneDate.getFullYear(), paneDate.getMonth() + 1, 1))
          },
          () => {
            if (currentType === 'year' || currentType === 'yearRange') setViewDate(new Date(paneDate.getFullYear() + 10, paneDate.getMonth(), 1))
            else setViewDate(new Date(paneDate.getFullYear() + 1, paneDate.getMonth(), 1))
          },
        )}
        <div style={{ height: paneBodyHeight, minHeight: 0, display: 'flex', flexDirection: 'column', paddingTop: px(4) }}>
          {bodyMode === 'time' && showTimeInPane ? renderTimeColumns() : isYearGrid ? renderYearGrid(paneDate) : isMonthGrid ? renderMonthGrid(paneDate) : renderDayGrid(paneDate)}
          {showTimeInPane && bodyMode === 'date' ? renderTimeColumns() : null}
        </div>
      </div>
    )
  }

  const renderPopup = (): ReactNode => {
    if (!open || !popupRect) return null
    const secondDate = range
      ? type === 'yearRange'
        ? new Date(viewDate.getFullYear() + 10, viewDate.getMonth(), 1)
        : addMonths(viewDate, 1)
      : null
    const optionList = Array.isArray(optionStyle.list) ? optionStyle.list : []
    const quickVisible = btn(optionStyle.visible, false) && optionList.length > 0
    const optionW = quickVisible ? num(optionStyle.width, 96) * S : 0
    const splitW = quickVisible ? num(optionStyle.splitLineWidth, 1) * S : 0
    const quickGapL = quickVisible ? num(optionStyle.splitLineLeftGap, 0) * S : 0
    const quickGapR = quickVisible ? num(optionStyle.splitLineRightGap, 0) * S : 0
    const bottomProps = bottomStyle
    const switchVisible = timeMode
    const okVisible = btn(bottomProps.okButtonVisible, true)
    const bottomClearVisible = btn(bottomProps.clearButtonVisible, true)
    const applyQuickOption = (index: number) => {
      const startByNow = btn(dd.rangeStartDateByNow, true)
      const end = startByNow ? new Date() : new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0)
      const days = index === 0 ? 7 : index === 1 ? 30 : 90
      const start = new Date(end.getTime() - days * 86400000)
      const next = range ? [startOfDay(start), startOfDay(end)] : [startOfDay(end)]
      setSelected(next)
      if (range) setViewDate(new Date(start.getFullYear(), start.getMonth(), 1))
      const item = optionList[index] as Record<string, unknown> | undefined
      const quickCode = str(item?.onClick, '').trim()
      if (quickCode) {
        callDatePickerFunction(quickCode, ['info', 'data', 'view'], [
          { range, start: startOfDay(start), end: startOfDay(end), selected: next },
          item,
          pickerView,
        ])
      }
      if (shouldAutoCommit()) commit(next)
      if (!btn(dd.confirm, true)) closeAndCommit(next)
    }
    const switchLabel = bodyMode === 'time' ? labels.selectDate : labels.selectTime
    return (
      <div data-twin-date-picker-popup="true" style={popupStyle} onMouseDown={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'stretch', minWidth: 0 }}>
          {quickVisible ? (
            <div style={{ width: optionW, flexShrink: 0, display: 'flex', flexDirection: 'column', padding: '4px 0', borderRight: splitW > 0 ? `${px(splitW)}px solid ${paintToCss(str(optionStyle.splitLineColor, 'rgba(138,204,255,0.2)'), 'rgba(138,204,255,0.2)')}` : 'none', marginLeft: px(quickGapL), marginRight: px(quickGapR) }}>
              <div style={{ padding: `0 ${px(6)} ${px(4)}`, fontSize: px(10), color: 'rgba(255,255,255,0.45)' }}>{labels.quick}</div>
              {optionList.map((item: any, idx: number) => {
                const label = str(item?.label, language === 'en' ? ['Last 7 days', 'Last 30 days', 'Last 90 days'][idx] ?? '' : ['最近一周', '最近一月', '最近三月'][idx] ?? '')
                return (
                  <button key={`${label}-${idx}`} type="button" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); applyQuickOption(idx) }} style={{ height: px(30), border: 'none', background: 'transparent', color: paintToCss(str(optionStyle.labelColor, str(optionStyle.colors?.labelColor, '#5bb5f9')), '#5bb5f9'), cursor: 'pointer', fontSize: px(12) }}>
                    {label}
                  </button>
                )
              })}
            </div>
          ) : null}
          <div style={{ display: 'flex', gap: px(range ? num(dd.rangeDateGap, 24) : 0), alignItems: 'stretch' }}>
            {renderPane(viewDate, 0)}
            {secondDate && num(dd.rangeDateSplitLineWidth, 0) > 0 ? (
              <div
                style={{
                  width: px(num(dd.rangeDateSplitLineWidth, 0)),
                  flexShrink: 0,
                  background: paintToCss(str(dd.rangeDateSplitLineColor, 'rgba(138,204,255,0.2)'), 'rgba(138,204,255,0.2)'),
                }}
              />
            ) : null}
            {secondDate ? renderPane(secondDate, 1) : null}
          </div>
        </div>
        {showBottom ? (
          <div
            style={{
              height: bottomHeight,
              borderTop: num(bottomStyle.topLineWidth, 0) > 0 ? `${px(num(bottomStyle.topLineWidth, 0))}px solid ${paintToCss(str(bottomStyle.topLineColor, 'rgba(138,204,255,0.2)'), 'rgba(138,204,255,0.2)')}` : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: px(6),
              padding: `0 ${px(10)}`,
              boxSizing: 'border-box',
              flexShrink: 0,
            }}
          >
            {switchVisible ? (
              <button type="button" disabled={disabled || readonly} onClick={(e) => { e.stopPropagation(); if (!disabled && !readonly) setBodyMode((mode) => (mode === 'time' ? 'date' : 'time')) }} style={{ height: px(num(bottomStyle.switchButtonHeight, 24)), width: px(num(bottomStyle.switchButtonWidth, 72)), marginLeft: px(num(bottomStyle.switchButtonOffsetX, 0)), border: 'none', borderRadius: px(4), ...paintToBackgroundStyle(str(record(bottomStyle.switchButtonProperties).background, 'rgba(255,255,255,0.1)'), 'rgba(255,255,255,0.1)'), color: paintToCss(str(record(record(bottomStyle.switchButtonProperties).labelStyle).color, '#fff'), '#fff'), cursor: disabled || readonly ? str(disabledCell.cursor, 'not-allowed') : 'pointer', fontSize: px(12) }}>
                {switchLabel}
              </button>
            ) : null}
            {bottomClearVisible && !range ? (
              <button type="button" disabled={disabled || readonly} onClick={(e) => { e.stopPropagation(); clearValue() }} style={{ height: px(num(bottomStyle.clearButtonHeight, 24)), width: px(num(bottomStyle.clearButtonWidth, 60)), marginLeft: px(num(bottomStyle.clearButtonOffsetX, 0)), border: 'none', borderRadius: px(4), ...paintToBackgroundStyle(str(record(bottomStyle.clearButtonProperties).background, 'rgba(255,255,255,0.1)'), 'rgba(255,255,255,0.1)'), color: paintToCss(str(record(record(bottomStyle.clearButtonProperties).labelStyle).color, '#fff'), '#fff'), cursor: disabled || readonly ? str(disabledCell.cursor, 'not-allowed') : 'pointer', fontSize: px(12) }}>
                {labels.clear}
              </button>
            ) : null}
            {okVisible ? (
              <button type="button" disabled={disabled || readonly || !confirmAllowed()} onClick={(e) => { e.stopPropagation(); if (confirmAllowed()) confirmDraft() }} style={{ height: px(num(bottomStyle.okButtonHeight, 24)), width: px(num(bottomStyle.okButtonWidth, 60)), marginLeft: px(num(bottomStyle.okButtonOffsetX, 0)), border: num(record(record(bottomStyle.okButtonProperties).borderStyle).width, 1) > 0 ? `${px(num(record(record(bottomStyle.okButtonProperties).borderStyle).width, 1))}px solid ${paintToCss(str(record(record(bottomStyle.okButtonProperties).borderStyle).color, 'rgba(91,181,249,0.2)'), 'rgba(91,181,249,0.2)')}` : 'none', borderRadius: px(4), ...paintToBackgroundStyle(str(record(bottomStyle.okButtonProperties).background, '#5bb5f9'), '#5bb5f9'), color: paintToCss(str(record(record(bottomStyle.okButtonProperties).labelStyle).color, '#fff'), '#fff'), cursor: disabled || readonly ? str(disabledCell.cursor, 'not-allowed') : 'pointer', fontSize: px(12) }}>
                {labels.ok}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <>
      <div
        ref={rootRef}
        style={rootStyle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onMouseDown={(e) => { e.stopPropagation(); if (!disabled && !readonly) setFocused(true) }}
        onBlur={(e) => { if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false) }}
        onClick={(e) => {
          e.stopPropagation()
          if (disabled || readonly) return
          setOpen((prev) => !prev)
          emit('click')
        }}
      >
        <span
          style={{
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: str(config.labelStyle.textOverflow, 'clip') === 'ellipsis' ? 'ellipsis' : 'clip',
            whiteSpace: 'nowrap',
            textAlign: str(config.labelStyle.align, 'left') === 'center' ? 'center' : str(config.labelStyle.align, 'left') === 'right' ? 'right' : 'left',
            color: paintToCss(labelColor, '#ffffff'),
            pointerEvents: 'none',
          }}
        >
          {str(node.text, '') || placeholderText || (language === 'en' ? 'Select date' : '请选择日期')}
        </span>
        {showClear && (!showClearHover || hovered || open) ? (
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation() }}
            onClick={(e) => { e.stopPropagation(); clearValue() }}
            style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8) + num(dropdown.width, 12) + num(clearButton.rightGap, 6)), top: '50%', transform: 'translateY(-50%)', width: px(num(clearButton.width, 16)), height: px(num(clearButton.height, 16)), padding: 0, border: 'none', background: 'transparent', color: str(clearButton.color, '#94a3b8'), cursor: str(clearButton.cursor, 'pointer'), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: px(13), lineHeight: 1, pointerEvents: 'auto' }}
          >
            {clearIconRaw && isUrl(clearIconRaw) ? (
              <img src={clearIconRaw} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
            ) : clearIconRaw && !clearIconRaw.startsWith('drawing.') ? (
              <span style={{ pointerEvents: 'none' }}>{clearIconRaw}</span>
            ) : (
              '×'
            )}
          </button>
        ) : null}
        {dropdownIconRaw && isUrl(dropdownIconRaw) ? (
          <img src={dropdownIconRaw} alt="" draggable={false} style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8)), top: '50%', transform: 'translateY(-50%)', width: px(dropdownIconSize), height: px(num(dropdown.height, 12)), objectFit: 'contain', pointerEvents: 'none' }} />
        ) : dropdownIconRaw && !dropdownIconRaw.startsWith('drawing.') ? (
          <span style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8)), top: '50%', transform: 'translateY(-50%)', width: px(dropdownIconSize), height: px(num(dropdown.height, 12)), color: paintToCss(dropdownIconColor, '#5bb5f9'), fontSize: px(dropdownIconSize), lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>{dropdownIconRaw}</span>
        ) : (
          <svg
            width={px(dropdownIconSize)}
            height={px(num(dropdown.height, 12))}
            viewBox="0 0 16 16"
            fill="none"
            style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8)), top: '50%', transform: 'translateY(-50%)', color: paintToCss(dropdownIconColor, '#5bb5f9'), pointerEvents: 'none' }}
          >
            <rect x="2" y="3.2" width="12" height="10.5" rx="1.6" stroke="currentColor" strokeWidth="1.4" />
            <path d="M2 6.7h12" stroke="currentColor" strokeWidth="1.4" />
            <path d="M5 1.8v2.6M11 1.8v2.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        )}
      </div>
      {renderPopup()}
    </>
  )
}
