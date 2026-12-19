import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { parsePaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const HEAD_BG = 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(78,156,240,0.3) 12%, rgba(66,136,235,0.2) 88%, rgba(72,149,238,0.3) 100%)'
const BODY_BG = 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)'
const HOVER_BTN_BG = 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)'
const HOVER_CELL_BG = 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)'

const DEFAULT_HEAD: Record<string, unknown> = {
  visible: true, height: 75, background: HEAD_BG, bottomSplitLineWidth: 1, bottomSplitLineColor: '', draw: '',
  labelFont: 'bold 20px sans-serif, Arial', labelColor: '#ffffff', labelOffsetX: 20, labelOffsetY: 0,
  buttonHeight: 32, buttonBackground: '', buttonOffsetX: -16, buttonOffsetY: 0,
  buttonBorderWidth: 1, buttonBorderColor: 'rgba(91,181,249,0.2)', buttonCornerRadius: 2,
  preMonthButtonWidth: 30, preMonthIconSize: 12, preMonthIconColor: 'rgba(163,215,255,0.6)',
  todayButtonWidth: 60, todayLabelFont: '12px arial, sans-serif', todayLabelColor: 'rgba(163,215,255,0.6)',
  nextMonthButtonWidth: 32, nextMonthIconSize: 12, nextMonthIconColor: 'rgba(163,215,255,0.6)',
}
const DEFAULT_BODY: Record<string, unknown> = {
  rowLineWidth: 1, rowLineColor: 'rgba(138,204,255,0.2)', columnLineWidth: 1, columnLineColor: 'rgba(138,204,255,0.2)',
  background: BODY_BG, weekHeight: 48, weekLabelFont: '14px sans-serif, Arial', weekLabelColor: 'rgba(163,215,255,0.6)',
  weekLabelOffsetX: 0, weekLabelOffsetY: 0, cellWidth: 130, cellHeight: 100, dateLabelFont: '14px arial, sans-serif',
  dateLabelColor: '#ffffff', otherDateLabelColor: 'rgba(255,255,255,0.5)', dateLabelOffsetX: -50, dateLabelOffsetY: -35,
  cellDraw: '',
}
const DEFAULT_HOVER: Record<string, unknown> = {
  cursor: 'pointer', headButtonBackground: HOVER_BTN_BG, headButtonColor: '#ffffff',
  dateLabelFont: '14px arial, sans-serif', dateLabelColor: '#ffffff', dateCellBackground: HOVER_CELL_BG,
}
const DEFAULT_SELECT: Record<string, unknown> = {
  dateLabelFont: '14px arial, sans-serif', dateLabelColor: '#ffffff', dateCellBackground: HOVER_BTN_BG,
}
const DEFAULT_DISABLED: Record<string, unknown> = {
  cursor: 'not-allowed', dateLabelFont: '14px arial, sans-serif', dateLabelColor: 'rgba(164,190,222,0.6)', dateCellBackground: '',
}
const DEFAULT_LOCALES: Record<string, string> = {
  language: 'zh', date: 'Y 年 M 月', today: '今天', sunday: '日', monday: '一', tuesday: '二', wednesday: '三', thursday: '四', friday: '五', saturday: '六',
}
const EN_LOCALES: Record<string, string> = {
  date: 'M/Y', today: 'Today', sunday: 'Sun', monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat',
}
const WEEKDAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function merge(base: Record<string, unknown>, ...rest: unknown[]) {
  return rest.reduce<Record<string, unknown>>((acc, cur) => ({ ...acc, ...asRecord(cur) }), { ...base })
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)) }
function sizeOf(value: unknown, total: number, fallback: number): number {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.endsWith('%')) return (parseFloat(trimmed) / 100) * total
    const n = parseFloat(trimmed)
    return Number.isFinite(n) ? n : fallback
  }
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return n <= 1 && total > 0 ? n * total : n
}
function parseFont(font: string | undefined, fallback = '14px arial, sans-serif') {
  const raw = (font ?? '').trim() || fallback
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
  return {
    fontFamily: rest.join(' ') || 'sans-serif, Arial',
    fontSize: Math.max(6, fontSize),
    fontStyle: `${fontStyle === 'italic' ? 'italic ' : ''}${fontWeight === 'bold' ? 'bold' : ''}`.trim() || 'normal',
    fontCss: `${fontStyle === 'italic' ? 'italic ' : ''}${fontWeight === 'bold' ? 'bold ' : ''}${Math.max(6, fontSize)}px ${rest.join(' ') || 'sans-serif, Arial'}`,
  }
}
function resolveSolidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color.trim() || fallback
}
function pad2(n: number) { return String(n).padStart(2, '0') }
function dateKey(date: Date) { return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` }
function parseDate(raw?: string): Date | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const m = trimmed.match(/^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?/)
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, m[3] ? Number(m[3]) : 1)
    return Number.isNaN(d.getTime()) ? null : d
  }
  const d = new Date(trimmed)
  return Number.isNaN(d.getTime()) ? null : d
}
function sameYmd(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}
function selectedIndexOf(dates: string[], date: Date): number {
  for (let i = 0; i < dates.length; i++) {
    const raw = dates[i]
    if (!raw) continue
    const parsed = parseDate(raw)
    if (!parsed) continue
    const hasDay = !!(raw.split('/')[2] || raw.split('-')[2])
    if (hasDay && sameYmd(parsed, date)) return i
  }
  return -1
}
function formatDateTitle(pattern: string, date: Date) {
  return pattern
    .replace(/\bYYYY\b/g, String(date.getFullYear()))
    .replace(/\bY\b/g, String(date.getFullYear()))
    .replace(/\bMM\b/g, pad2(date.getMonth() + 1))
    .replace(/\bM\b/g, String(date.getMonth() + 1))
}

function useCustomCanvas(code: string, width: number, height: number, dataInfo: Record<string, unknown>, defaultDraw?: (ctx: CanvasRenderingContext2D) => void) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const dataKey = JSON.stringify(dataInfo)
  useEffect(() => {
    const raw = code.trim()
    if (!raw || width <= 0 || height <= 0) { setImg(null); return }
    let alive = true
    try {
      const canvas = document.createElement('canvas')
      const ratio = typeof window !== 'undefined' && window.devicePixelRatio ? Math.min(2, Math.max(1, window.devicePixelRatio)) : 1
      canvas.width = Math.max(1, Math.ceil(width * ratio))
      canvas.height = Math.max(1, Math.ceil(height * ratio))
      const ctx = canvas.getContext('2d')
      if (!ctx) { setImg(null); return }
      ctx.scale(ratio, ratio)
      let defaultCalled = false
      const runner = new Function('ctx', 'info', 'data', 'view', raw)
      runner(ctx, {
        rect: { x: 0, y: 0, width, height },
        data: dataInfo,
        defaultDraw: () => {
          defaultCalled = true
          defaultDraw?.(ctx)
        },
      }, dataInfo, { width, height })
      if (!defaultCalled && defaultDraw) {
        // custom draw may intentionally replace default rendering
      }
      const next = new window.Image()
      next.onload = () => { if (alive) setImg(next) }
      next.onerror = () => { if (alive) setImg(null) }
      next.src = canvas.toDataURL('image/png')
    } catch (error) {
      console.warn('[calendar-box] draw failed:', error)
      if (alive) setImg(null)
    }
    return () => { alive = false }
  }, [code, width, height, dataKey])
  return img
}

function useBlendedImage(src: string | undefined, blendColor: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw) { setImg(null); return }
    let alive = true
    const base = new window.Image()
    base.crossOrigin = 'anonymous'
    const finish = (el: HTMLImageElement | null) => { if (alive) setImg(el) }
    base.onload = () => {
      try {
        if (!blendColor.trim()) { finish(base); return }
        const canvas = document.createElement('canvas')
        canvas.width = base.naturalWidth || 1
        canvas.height = base.naturalHeight || 1
        const ctx = canvas.getContext('2d')
        if (!ctx) { finish(base); return }
        ctx.drawImage(base, 0, 0)
        ctx.globalCompositeOperation = 'source-in'
        ctx.fillStyle = resolveSolidColor(blendColor, '#ffffff')
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const out = new window.Image()
        out.onload = () => finish(out)
        out.onerror = () => finish(base)
        out.src = canvas.toDataURL('image/png')
      } catch {
        finish(base)
      }
    }
    base.onerror = () => finish(null)
    base.src = raw
    return () => { alive = false }
  }, [src, blendColor])
  return img && img.naturalWidth > 0 ? img : null
}

function CalendarCell({
  date,
  x,
  y,
  width,
  height,
  label,
  disabled,
  selected,
  hovered,
  otherMonth,
  params,
  cellDrawCode,
}: {
  date: Date
  x: number
  y: number
  width: number
  height: number
  label: string
  disabled: boolean
  selected: boolean
  hovered: boolean
  otherMonth: boolean
  params: Record<string, unknown>
  cellDrawCode: string
}) {
  const body = asRecord(params.bodyStyle)
  const hover = asRecord(params.hoverStyle)
  const select = asRecord(params.selectStyle)
  const dis = asRecord(params.disabledStyle)
  const background = disabled
    ? str(dis.dateCellBackground, '')
    : selected
      ? str(select.dateCellBackground, str(hover.dateCellBackground, ''))
      : hovered
        ? str(hover.dateCellBackground, '')
        : ''
  const textColor = disabled
    ? str(dis.dateLabelColor, 'rgba(164,190,222,0.6)')
    : selected
      ? str(select.dateLabelColor, str(hover.dateLabelColor, '#ffffff'))
      : hovered
        ? str(hover.dateLabelColor, str(body.dateLabelColor, '#ffffff'))
        : otherMonth
          ? str(body.otherDateLabelColor, 'rgba(255,255,255,0.5)')
          : str(body.dateLabelColor, '#ffffff')
  const font = parseFont(
    disabled ? str(dis.dateLabelFont, str(body.dateLabelFont, '14px arial, sans-serif'))
      : selected ? str(select.dateLabelFont, str(body.dateLabelFont, '14px arial, sans-serif'))
        : hovered ? str(hover.dateLabelFont, str(body.dateLabelFont, '14px arial, sans-serif'))
          : str(body.dateLabelFont, '14px arial, sans-serif'),
  )
  const offsetX = num(body.dateLabelOffsetX, -50)
  const offsetY = num(body.dateLabelOffsetY, -35)
  const defaultDraw = (ctx: CanvasRenderingContext2D) => {
    if (background) {
      ctx.fillStyle = resolveSolidColor(background, '#5bb5f9')
      ctx.fillRect(0, 0, width, height)
    }
    if (label) {
      ctx.fillStyle = resolveSolidColor(textColor, '#ffffff')
      ctx.font = font.fontCss
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, offsetX + width / 2, offsetY + height / 2)
    }
  }
  const drawCode = cellDrawCode
  const customImg = useCustomCanvas(drawCode, width, height, { date: dateKey(date), label, selected, hovered, disabled, otherMonth }, defaultDraw)
  if (drawCode) {
    return (
      <Group x={x} y={y} width={width} height={height}>
        <Rect width={width} height={height} fill="rgba(0,0,0,0.001)" listening />
        {customImg ? <KonvaImage image={customImg} x={0} y={0} width={width} height={height} listening={false} /> : null}
      </Group>
    )
  }
  const textBoxW = Math.max(0, width * 0.62)
  const textBoxH = Math.max(0, height * 0.42)
  const textX = width / 2 + offsetX - textBoxW / 2
  const textY = height / 2 + offsetY - textBoxH / 2
  return (
    <Group x={x} y={y} width={width} height={height}>
      <Rect width={width} height={height} fill="rgba(0,0,0,0.001)" listening />
      {background ? (
        <Rect width={width} height={height} {...paintToKonvaProps(background, 0, 0, width, height, 'transparent')} listening={false} />
      ) : null}
      {label ? (
        <Text
          x={textX}
          y={textY}
          width={Math.max(8, textBoxW)}
          height={Math.max(8, textBoxH)}
          align="center"
          verticalAlign="middle"
          text={label}
          fill={resolveSolidColor(textColor, '#ffffff')}
          fontFamily={font.fontFamily}
          fontSize={font.fontSize}
          fontStyle={font.fontStyle}
          listening={false}
        />
      ) : null}
    </Group>
  )
}

function CalendarBoxCanvas({
  node,
  w,
  h,
  mode,
  commonProps,
  updateNode,
}: WidgetCanvasContext) {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const rootDisabled = Boolean(node.disabled)
  const head = merge(DEFAULT_HEAD, wc.headStyle)
  const body = merge(DEFAULT_BODY, wc.bodyStyle)
  const hoverStyle = merge(DEFAULT_HOVER, wc.hoverStyle)
  const selectStyle = merge(DEFAULT_SELECT, wc.selectStyle)
  const disabledStyle = merge(DEFAULT_DISABLED, wc.disabledStyle)
  const localesRaw = asRecord(wc.locales)
  const locales = { ...DEFAULT_LOCALES, ...localesRaw }
  const language = str(locales.language, str(wc.calendarLanguage, 'zh'))
  const getLocalText = (key: string): string => {
    if (language === 'custom') return str(locales[key], DEFAULT_LOCALES[key] ?? key)
    if (language === 'en') return EN_LOCALES[key] ?? DEFAULT_LOCALES[key] ?? key
    return DEFAULT_LOCALES[key] ?? key
  }
  const datesRaw = Array.isArray(wc.dates) ? (wc.dates as unknown[]).map((v) => String(v ?? '')).filter(Boolean) : []
  const datesKey = datesRaw.join('|')
  const [dates, setDates] = useState<string[]>(datesRaw)
  const initialDate = useMemo(() => parseDate(datesRaw[0]) ?? new Date(), [])
  const [currentDate, setCurrentDate] = useState(() => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1))
  const [hoverDate, setHoverDate] = useState<Date | null>(null)
  const [hoverBtn, setHoverBtn] = useState<'pre' | 'today' | 'next' | null>(null)
  const [tooltipDate, setTooltipDate] = useState<Date | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number; w: number; h: number } | null>(null)

  useEffect(() => {
    setDates(datesRaw)
    const first = parseDate(datesRaw[0])
    if (first) setCurrentDate(new Date(first.getFullYear(), first.getMonth(), 1))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datesKey])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const multiple = bool(wc.multiple, false)
  const effectiveDates = multiple ? dates : dates.slice(0, 1)
  const headVisible = bool(head.visible, true)
  const rowLineW = Math.max(0, num(body.rowLineWidth, 1))
  const colLineW = Math.max(0, num(body.columnLineWidth, 1))
  const cellW = Math.max(1, sizeOf(body.cellWidth, w, 130))
  const cellH = Math.max(1, sizeOf(body.cellHeight, h, 100))
  const headH = Math.max(0, sizeOf(head.height, h, 75))
  const weekH = Math.max(0, sizeOf(body.weekHeight, h, 48))
  const headWidth = 7 * cellW + 8 * colLineW
  const headLineW = Math.max(0, num(head.bottomSplitLineWidth, 1))
  const headRect = { x: 0, y: 0, width: headWidth, height: headH }
  const weekY = headVisible ? headRect.height + headLineW : 0
  const bodyY = weekY + weekH
  const gridW = 7 * cellW + 8 * colLineW
  const gridH = 6 * cellH + 8 * rowLineW

  const disabledCode = String(wc.dateSelectableFunc ?? '').trim()
  const isDateDisabled = (date: Date) => {
    if (rootDisabled) return true
    if (!disabledCode) return false
    try {
      const res = new Function('info', 'data', 'view', disabledCode)(
        { date, label: dateKey(date) },
        { dates: effectiveDates, multiple, selected: effectiveDates },
        { width: w, height: h },
      )
      return res === false
    } catch {
      return false
    }
  }

  const fireEvent = (kind: string, detail: Record<string, unknown>) => {
    const code = String(wc.calendarEventHandler ?? wc.handleEvent ?? '').trim()
    if (!code) return
    try {
      const runner = new Function('event', 'data', 'view', code)
      runner(
        { kind, type: kind, ...detail },
        { dates: effectiveDates, multiple, currentDate: dateKey(currentDate), selected: effectiveDates },
        { width: w, height: h, id: node.id, name: node.name, type: node.type },
      )
    } catch (error) {
      console.warn('[calendar-box] event handler failed:', error)
    }
  }

  const commitDates = (next: string[], eventKind = 'change', extra: Record<string, unknown> = {}) => {
    setDates(next)
    updateNode?.({
      widgetConfig: { ...wc, dates: next },
    })
    if (eventKind === 'change') fireEvent('change', { oldValue: dates, newValue: next, ...extra })
    if (eventKind === 'clickDate') fireEvent('clickDate', { date: extra.date, label: extra.label, ...extra })
  }

  const selectDate = (date: Date) => {
    if (isDateDisabled(date)) return
    const idx = selectedIndexOf(effectiveDates, date)
    let next = dates
    if (idx >= 0) {
      if (multiple) next = dates.filter((_, i) => i !== idx)
    } else if (multiple) {
      next = [...dates, dateKey(date)]
    } else {
      next = [dateKey(date)]
    }
    if (next !== dates && (idx < 0 || multiple)) {
      commitDates(next, 'change')
    }
    fireEvent('clickDate', { date: dateKey(date), label: dateKey(date) })
  }

  const shiftMonth = (delta: number) => {
    const next = new Date(year, month + delta, 1)
    setCurrentDate(next)
    fireEvent('monthChange', { date: dateKey(next) })
  }

  const goToday = () => {
    const now = new Date()
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1))
    const idx = selectedIndexOf(effectiveDates, now)
    let next = dates
    if (multiple) {
      if (idx < 0) next = [...dates, dateKey(now)]
    } else {
      next = [dateKey(now)]
    }
    commitDates(next, 'change')
    fireEvent('clickDate', { date: dateKey(now), label: dateKey(now) })
  }

  const buttonOffsetX = num(head.buttonOffsetX, -16)
  const buttonOffsetY = num(head.buttonOffsetY, 0)
  const btnH = Math.max(1, num(head.buttonHeight, 32))
  const btnBorderW = Math.max(0, num(head.buttonBorderWidth, 1))
  const preW = Math.max(1, num(head.preMonthButtonWidth, 30))
  const todayW = Math.max(1, num(head.todayButtonWidth, 60))
  const nextW = Math.max(1, num(head.nextMonthButtonWidth, 32))
  const btnY = headRect.y + (headRect.height - btnH) / 2 + buttonOffsetY
  const preX = headRect.x + headRect.width - (preW + btnBorderW + todayW + btnBorderW + nextW) - btnBorderW + buttonOffsetX
  const todayX = preX + preW + btnBorderW
  const nextX = todayX + todayW + btnBorderW
  const btnRadius = Math.max(0, num(head.buttonCornerRadius, 2))

  const firstDay = new Date(year, month, 1)
  const startOffset = (firstDay.getDay() + 6) % 7
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(year, month, 1 - startOffset + i)
    return { date: d, row: Math.floor(i / 7), col: i % 7, otherMonth: d.getMonth() !== month }
  })

  const tooltipEnabled = bool(wc.toolTipEnabled, false)
  const tooltipImageSrc = str(wc.toolTipImage, '')
  const tooltipImg = useBlendedImage(tooltipImageSrc, '')
  const tooltip = (() => {
    if (!tooltipEnabled || mode !== 'preview' || !tooltipDate) return null
    const label = dateKey(tooltipDate)
    const info = { date: tooltipDate, value: label, label, name: label }
    const view = { width: w, height: h }
    let text = ''
    const fmt = String(wc.getToolTipFormatter ?? '').trim()
    if (fmt) {
      try {
        const res = new Function('info', 'data', 'view', fmt)(info, { dates: effectiveDates, multiple }, view)
        if (typeof res === 'string') text = res
      } catch (error) {
        console.warn('[calendar-box] getToolTipFormatter failed:', error)
      }
    }
    if (!text) {
      const tpl = String(wc.toolTipFormatter ?? '').trim()
      text = tpl ? tpl.replace(/\{a\}/g, label).replace(/\{label\}/g, label).replace(/\{date\}/g, label) : label
    }
    let tipW = Math.max(40, Math.min(260, text.length * 8 + 18))
    let tipH = 32
    const sizeCode = String(wc.getToolTipSize ?? '').trim()
    if (sizeCode) {
      try {
        const res = new Function('info', 'data', 'view', sizeCode)(info, { dates: effectiveDates, multiple }, view)
        if (res && typeof res === 'object') {
          const rw = Number((res as Record<string, unknown>).width)
          const rh = Number((res as Record<string, unknown>).height)
          if (Number.isFinite(rw) && rw > 0) tipW = rw
          if (Number.isFinite(rh) && rh > 0) tipH = rh
        }
      } catch {}
    }
    const style: Record<string, unknown> = { background: 'rgba(15,23,42,0.92)', color: '#ffffff', borderColor: 'rgba(91,181,249,0.55)', borderWidth: 1, cornerRadius: 4, font: '12px Arial, sans-serif' }
    const attrCode = String(wc.getToolTipAttr ?? '').trim()
    if (attrCode) {
      try {
        const res = new Function('info', 'data', 'view', attrCode)(info, { dates: effectiveDates, multiple }, view)
        if (res && typeof res === 'object') Object.assign(style, res)
      } catch {}
    }
    return { text, width: tipW, height: tipH, style, font: parseFont(String(style.font ?? '12px Arial, sans-serif')) }
  })()

  const headDrawCode = str(head.draw, '')
  const headDefaultDraw = (ctx: CanvasRenderingContext2D) => {
    if (str(head.background, '')) {
      ctx.fillStyle = resolveSolidColor(str(head.background, HEAD_BG), '#1e3a5f')
      ctx.fillRect(0, 0, headRect.width, headRect.height)
    }
    const font = parseFont(str(head.labelFont, 'bold 20px sans-serif, Arial'))
    ctx.fillStyle = resolveSolidColor(str(head.labelColor, '#ffffff'), '#ffffff')
    ctx.font = font.fontCss
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(
      formatDateTitle(getLocalText('date'), currentDate),
      num(head.labelOffsetX, 20),
      headRect.height / 2 + num(head.labelOffsetY, 0),
    )
  }
  const headCustomImg = useCustomCanvas(headDrawCode, headRect.width, headRect.height, { year, month: month + 1 }, headDefaultDraw)

  const headFont = parseFont(str(head.labelFont, 'bold 20px sans-serif, Arial'))
  const todayFont = parseFont(str(head.todayLabelFont, '12px arial, sans-serif'))
  const weekFont = parseFont(str(body.weekLabelFont, '14px sans-serif, Arial'))
  const cursorStyle = str(hoverStyle.cursor, 'pointer')
  const disabledCursor = str(disabledStyle.cursor, 'not-allowed')

  const setCursor = (e: { target: { getStage: () => { container: () => { style: { cursor: string } } } | null } }, value: string) => {
    const stage = e.target.getStage()
    if (stage) stage.container().style.cursor = value
  }
  const cursorOf = (value: string, fallback: string) => (!value || value === 'default' ? fallback : value)

  const renderButtons = headVisible ? (
    <Group>
      {[
        { key: 'pre' as const, x: preX, width: preW, hit: true },
        { key: 'today' as const, x: todayX, width: todayW, hit: true },
        { key: 'next' as const, x: nextX, width: nextW, hit: true },
      ].map((btn) => {
        const hovered = hoverBtn === btn.key && !rootDisabled
        const bg = hovered ? str(hoverStyle.headButtonBackground, str(head.buttonBackground, '')) : str(head.buttonBackground, '')
        const radius: [number, number, number, number] =
          btn.key === 'pre' ? [btnRadius, 0, 0, btnRadius] : btn.key === 'next' ? [0, btnRadius, btnRadius, 0] : [0, 0, 0, 0]
        return (
          <Group
            key={btn.key}
            x={btn.x}
            y={btnY}
            width={btn.width}
            height={btnH}
            listening={mode === 'preview'}
            onMouseEnter={(e) => {
              if (mode !== 'preview' || rootDisabled) return
              setHoverBtn(btn.key)
              setCursor(e, cursorOf(cursorStyle, 'pointer'))
            }}
            onMouseLeave={(e) => {
              if (mode !== 'preview') return
              setHoverBtn((prev) => (prev === btn.key ? null : prev))
              setCursor(e, 'default')
            }}
            onClick={(e) => {
              e.cancelBubble = true
              if (mode !== 'preview' || rootDisabled) return
              if (btn.key === 'pre') shiftMonth(-1)
              else if (btn.key === 'next') shiftMonth(1)
              else goToday()
            }}
          >
            <Rect width={btn.width} height={btnH} fill="rgba(0,0,0,0.001)" listening />
            {bg ? <Rect width={btn.width} height={btnH} cornerRadius={radius} {...paintToKonvaProps(bg, 0, 0, btn.width, btnH, 'transparent')} listening={false} /> : null}
            {btnBorderW > 0 && str(head.buttonBorderColor, '') ? (
              <Rect width={btn.width} height={btnH} cornerRadius={radius} stroke={resolveSolidColor(str(head.buttonBorderColor, ''), 'rgba(91,181,249,0.2)')} strokeWidth={btnBorderW} listening={false} />
            ) : null}
            {btn.key === 'today' ? (
              <Text
                x={0}
                y={0}
                width={btn.width}
                height={btnH}
                align="center"
                verticalAlign="middle"
                text={getLocalText('today')}
                fill={hovered ? str(hoverStyle.headButtonColor, '#ffffff') : str(head.todayLabelColor, 'rgba(163,215,255,0.6)')}
                fontFamily={todayFont.fontFamily}
                fontSize={todayFont.fontSize}
                fontStyle={todayFont.fontStyle}
                listening={false}
              />
            ) : (
              <Line
                points={
                  btn.key === 'pre'
                    ? [btn.width * 0.62, btnH * 0.28, btn.width * 0.36, btnH * 0.5, btn.width * 0.62, btnH * 0.72]
                    : [btn.width * 0.38, btnH * 0.28, btn.width * 0.64, btnH * 0.5, btn.width * 0.38, btnH * 0.72]
                }
                stroke={resolveSolidColor(hovered ? str(hoverStyle.headButtonColor, '#ffffff') : str(btn.key === 'pre' ? head.preMonthIconColor : head.nextMonthIconColor, 'rgba(163,215,255,0.6)'), '#ffffff')}
                strokeWidth={Math.max(1, num(btn.key === 'pre' ? head.preMonthIconSize : head.nextMonthIconSize, 12) / 7)}
                lineCap="round"
                lineJoin="round"
                listening={false}
              />
            )}
          </Group>
        )
      })}
    </Group>
  ) : null

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="transparent"
        listening
        onMouseEnter={() => undefined}
      />
      {headVisible ? (
        <Group>
          {headDrawCode && headCustomImg ? (
            <KonvaImage image={headCustomImg} x={0} y={0} width={headRect.width} height={headRect.height} listening={false} />
          ) : headDrawCode ? null : (
            <>
              {str(head.background, '') ? (
                <Rect width={headRect.width} height={headRect.height} {...paintToKonvaProps(str(head.background, HEAD_BG), 0, 0, headRect.width, headRect.height, '#1e3a5f')} listening={false} />
              ) : null}
              <Text
                x={num(head.labelOffsetX, 20)}
                y={0}
                width={Math.max(20, headRect.width - num(head.labelOffsetX, 20) - (preW + todayW + nextW + 40))}
                height={headRect.height}
                align="left"
                verticalAlign="middle"
                text={formatDateTitle(getLocalText('date'), currentDate)}
                fill={resolveSolidColor(str(head.labelColor, '#ffffff'), '#ffffff')}
                fontFamily={headFont.fontFamily}
                fontSize={headFont.fontSize}
                fontStyle={headFont.fontStyle}
                listening={false}
              />
            </>
          )}
          {renderButtons}
          {headLineW > 0 && str(head.bottomSplitLineColor, '') ? (
            <Rect y={headRect.height} width={headRect.width} height={headLineW} fill={resolveSolidColor(str(head.bottomSplitLineColor, ''), '#5bb5f9')} listening={false} />
          ) : null}
        </Group>
      ) : null}
      {WEEKDAY_KEYS.map((key, idx) => (
        <Text
          key={key}
          x={colLineW + idx * (colLineW + cellW) + num(body.weekLabelOffsetX, 0)}
          y={weekY + num(body.weekLabelOffsetY, 0)}
          width={cellW}
          height={weekH}
          align="center"
          verticalAlign="middle"
          text={getLocalText(key)}
          fill={resolveSolidColor(str(body.weekLabelColor, 'rgba(163,215,255,0.6)'), '#ffffff')}
          fontFamily={weekFont.fontFamily}
          fontSize={weekFont.fontSize}
          fontStyle={weekFont.fontStyle}
          listening={false}
        />
      ))}
      {str(body.background, '') ? (
        <Rect
          x={0}
          y={bodyY}
          width={gridW}
          height={gridH}
          {...paintToKonvaProps(str(body.background, BODY_BG), 0, bodyY, gridW, gridH, '#12233a')}
          listening={false}
        />
      ) : null}
      {rowLineW > 0 && str(body.rowLineColor, '')
        ? Array.from({ length: 7 }).map((_, idx) => (
            <Rect key={`row-${idx}`} x={0} y={bodyY + idx * (rowLineW + cellH)} width={gridW} height={rowLineW} fill={resolveSolidColor(str(body.rowLineColor, ''), 'rgba(138,204,255,0.2)')} listening={false} />
          ))
        : null}
      {colLineW > 0 && str(body.columnLineColor, '')
        ? Array.from({ length: 8 }).map((_, idx) => (
            <Rect key={`col-${idx}`} x={idx * (colLineW + cellW)} y={bodyY} width={colLineW} height={6 * cellH + 7 * rowLineW} fill={resolveSolidColor(str(body.columnLineColor, ''), 'rgba(138,204,255,0.2)')} listening={false} />
          ))
        : null}
      {cells.map((cell) => {
        const x = colLineW + cell.col * (colLineW + cellW)
        const y = bodyY + rowLineW + cell.row * (rowLineW + cellH)
        const disabled = isDateDisabled(cell.date)
        const selected = selectedIndexOf(effectiveDates, cell.date) >= 0
        const hovered = hoverDate ? sameYmd(hoverDate, cell.date) : false
        const label = String(cell.date.getDate())
        const cellDrawCode = str(body.cellDraw, '')
        return (
          <Group
            key={`${cell.date.getTime()}-${cell.col}`}
            x={x}
            y={y}
            width={cellW}
            height={cellH}
            listening={mode === 'preview'}
            onMouseEnter={(e) => {
              if (mode !== 'preview') return
              setHoverDate(cell.date)
              setTooltipDate(disabled ? null : cell.date)
              setTooltipPos(disabled ? null : { x, y, w: cellW, h: cellH })
              setCursor(e, disabled ? cursorOf(disabledCursor, 'not-allowed') : cursorOf(cursorStyle, 'pointer'))
            }}
            onMouseLeave={(e) => {
              if (mode !== 'preview') return
              setHoverDate((prev) => (prev && sameYmd(prev, cell.date) ? null : prev))
              setTooltipDate((prev) => (prev && sameYmd(prev, cell.date) ? null : prev))
              setTooltipPos((prev) => (prev && prev.x === x && prev.y === y ? null : prev))
              setCursor(e, 'default')
            }}
            onClick={(e) => {
              e.cancelBubble = true
              if (mode !== 'preview') return
              selectDate(cell.date)
            }}
          >
            <CalendarCell
              date={cell.date}
              x={0}
              y={0}
              width={cellW}
              height={cellH}
              label={label}
              disabled={disabled}
              selected={selected}
              hovered={hovered}
              otherMonth={cell.otherMonth}
              params={{ bodyStyle: body, hoverStyle, selectStyle, disabledStyle }}
              cellDrawCode={cellDrawCode}
            />
          </Group>
        )
      })}
      {tooltip ? (() => {
        const tipW = Math.max(16, Math.min(tooltip.width, w))
        const tipH = Math.max(16, Math.min(tooltip.height, h))
        const pos = tooltipPos ?? { x: 0, y: 0, w: tipW, h: tipH }
        const rawX = pos.x + pos.w / 2 - tipW / 2
        const rawY = pos.y - tipH - 6
        const dx = clamp(rawX, 0, Math.max(0, w - tipW))
        const dy = clamp(rawY < 0 ? pos.y + pos.h + 6 : rawY, 0, Math.max(0, h - tipH))
        const style = tooltip.style
        const imageSize = tooltipImg ? Math.min(24, tipH - 8) : 0
        const padding = 8
        const textX = padding + (imageSize ? imageSize + 6 : 0)
        return (
          <Group x={dx} y={dy} listening={false}>
            <Rect width={tipW} height={tipH} cornerRadius={num(style.cornerRadius, 4)}
              {...paintToKonvaProps(String(style.background ?? 'rgba(15,23,42,0.92)'), 0, 0, tipW, tipH, 'rgba(15,23,42,0.92)')}
              stroke={typeof style.borderColor === 'string' ? style.borderColor : undefined}
              strokeWidth={num(style.borderWidth, 1)}
              listening={false}
            />
            {tooltipImg ? <KonvaImage image={tooltipImg} x={padding} y={(tipH - imageSize) / 2} width={imageSize} height={imageSize} listening={false} /> : null}
            {tooltip.text ? (
              <Text x={textX} y={0} width={Math.max(8, tipW - textX - padding)} height={tipH} align="left" verticalAlign="middle"
                text={tooltip.text} fill={typeof style.color === 'string' ? style.color : '#ffffff'}
                fontFamily={tooltip.font.fontFamily} fontSize={tooltip.font.fontSize} fontStyle={tooltip.font.fontStyle} ellipsis wrap="none" listening={false}
              />
            ) : null}
          </Group>
        )
      })() : null}
    </Group>
  )
}

export const calendarBoxWidget: WidgetDefinition = {
  type: 'calendar-box',
  label: '日历面板',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 918, height: 738 },
  dataEditorKind: 'calendar-dates',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="4" y="6" width="20" height="17" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
      <line x1="4" y1="11" x2="24" y2="11" stroke="currentColor" strokeWidth="1.35" />
      <line x1="9" y1="3.8" x2="9" y2="7.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="19" y1="3.8" x2="19" y2="7.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <rect x="7" y="13.5" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="12.5" y="13.5" width="3" height="2.6" rx="0.6" fill="currentColor" />
      <rect x="18" y="13.5" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="7" y="18" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="12.5" y="18" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
      <rect x="18" y="18" width="3" height="2.6" rx="0.6" fill="currentColor" fillOpacity="0.35" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <CalendarBoxCanvas {...ctx} />,
}
