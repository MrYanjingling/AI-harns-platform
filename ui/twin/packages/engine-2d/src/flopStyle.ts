import type { Node2D } from '@twin-studio/schema'

export type FlopAlign = 'left' | 'center' | 'right'
export type FlopGap = number | number[]
export type FlopStyleRecord = Record<string, unknown>

export interface FlopLabelStyle {
  color?: string
  font?: string
  shadowColor?: string
  shadowBlur?: number
  shadowOffsetX?: number
  shadowOffsetY?: number
}

export interface FlopBackStyle {
  color?: string
  image?: string
  borderWidth?: number
  borderColor?: string
  cornerRadius?: number | number[]
  shadowColor?: string
  shadowBlur?: number
  shadowOffsetX?: number
  shadowOffsetY?: number
}

export interface FlopSplitLineStyle {
  color?: string
  width?: number
}

export interface FlopSeparatorStyle {
  visible?: boolean
  digitalMode?: boolean
  width?: number
  gap?: FlopGap
  separator?: string
  color?: string
  font?: string
}

export interface FlopTransitionStyle {
  enabled?: boolean
  duration?: number
  frames?: number
  easing?: string
}

export interface FlopResolvedConfig {
  content: string
  timeMode: boolean
  timeFormat: string
  placeholderNum: number | null
  width: number
  height: number
  gap: number
  align: FlopAlign
  transition: FlopTransitionStyle
  labelStyle: FlopLabelStyle
  backStyle: FlopBackStyle
  splitLineStyle: FlopSplitLineStyle
  separatorStyle: FlopSeparatorStyle
}

export const FLOP_BACK_GRADIENT =
  'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 49.9%, rgba(91,181,249,0.8) 50.1%, rgba(56,120,232,0.6) 100%)'

export const DEFAULT_FLOP_LABEL_STYLE: FlopLabelStyle = {
  color: 'rgb(255,255,255)',
  font: 'bold 64px Trebuchet MS',
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

export const DEFAULT_FLOP_BACK_STYLE: FlopBackStyle = {
  color: FLOP_BACK_GRADIENT,
  image: '',
  borderWidth: 0,
  borderColor: '#ffffff',
  cornerRadius: 6,
  shadowColor: 'rgb(0,0,0)',
  shadowBlur: 12,
  shadowOffsetX: 0,
  shadowOffsetY: 2,
}

export const DEFAULT_FLOP_SPLIT_LINE_STYLE: FlopSplitLineStyle = {
  color: '#4C94CB',
  width: 1,
}

export const DEFAULT_FLOP_SEPARATOR_STYLE: FlopSeparatorStyle = {
  visible: true,
  digitalMode: false,
  width: 60,
  gap: [0],
  separator: ',',
  color: '',
  font: 'bold 72px "Helvetica Neue", Helvetica, sans-serif',
}

export const DEFAULT_FLOP_TRANSITION: FlopTransitionStyle = {
  enabled: true,
  duration: 600,
  frames: 0,
  easing: '',
}

export const DEFAULT_FLOP_CONFIG: FlopResolvedConfig = {
  content: '0',
  timeMode: false,
  timeFormat: 'HH:mm:ss',
  placeholderNum: null,
  width: 60,
  height: 90,
  gap: 10,
  align: 'right',
  transition: DEFAULT_FLOP_TRANSITION,
  labelStyle: DEFAULT_FLOP_LABEL_STYLE,
  backStyle: DEFAULT_FLOP_BACK_STYLE,
  splitLineStyle: DEFAULT_FLOP_SPLIT_LINE_STYLE,
  separatorStyle: DEFAULT_FLOP_SEPARATOR_STYLE,
}

function asRecord(value: unknown): FlopStyleRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as FlopStyleRecord) : {}
}
function num(value: unknown, fallback: number) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function bool(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}
function str(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback
}
function merge<T extends object>(base: T, value: unknown): T {
  return { ...base, ...asRecord(value) } as T
}
function normalizeGap(value: unknown, fallback: FlopGap): FlopGap {
  if (Array.isArray(value)) {
    return value.map((v) => Math.max(0, num(v, 0)))
  }
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, value)
  if (typeof value === 'string' && value.trim() !== '') {
    const parts = value
      .replaceAll('，', ',')
      .split(/[,\s]+/)
      .map((v) => Number(v.trim()))
      .filter((v) => Number.isFinite(v))
    if (parts.length > 0) return parts.map((v) => Math.max(0, v))
  }
  return fallback
}
function normalizeRadius(value: unknown, fallback: number | number[]) {
  if (Array.isArray(value)) return value.map((v) => Math.max(0, num(v, 0)))
  if (value !== undefined && value !== null && value !== '') return Math.max(0, num(value, Array.isArray(fallback) ? fallback[0] ?? 0 : fallback))
  return fallback
}

export function resolveFlopConfig(node: Node2D): FlopResolvedConfig {
  const wc = (node.widgetConfig ?? {}) as FlopStyleRecord
  const labelStyle = merge(DEFAULT_FLOP_LABEL_STYLE, wc.labelStyle)
  const backStyle = merge(DEFAULT_FLOP_BACK_STYLE, wc.backStyle)
  const splitLineStyle = merge(DEFAULT_FLOP_SPLIT_LINE_STYLE, wc.splitLineStyle)
  const separatorStyle = merge(DEFAULT_FLOP_SEPARATOR_STYLE, wc.separatorStyle)
  const transition = merge(DEFAULT_FLOP_TRANSITION, wc.transition)

  // Legacy flat aliases from older twin scenes.
  if (asRecord(wc.labelStyle).color === undefined && typeof wc.textColor === 'string') labelStyle.color = wc.textColor
  if (asRecord(wc.labelStyle).font === undefined) {
    const family = typeof wc.fontFamily === 'string' && wc.fontFamily.trim() ? wc.fontFamily.trim() : 'Trebuchet MS'
    const size = Math.max(8, num(wc.fontSize, 64))
    const weight = wc.fontWeight === 'normal' ? 'normal' : 'bold'
    labelStyle.font = `${weight} ${size}px ${family}`
  }
  if (asRecord(wc.labelStyle).shadowColor === undefined && typeof wc.textShadowColor === 'string') labelStyle.shadowColor = wc.textShadowColor
  if (asRecord(wc.labelStyle).shadowBlur === undefined && wc.textShadowBlur !== undefined) labelStyle.shadowBlur = num(wc.textShadowBlur, 0)
  if (asRecord(wc.labelStyle).shadowOffsetX === undefined && wc.textShadowOffsetX !== undefined) labelStyle.shadowOffsetX = num(wc.textShadowOffsetX, 0)
  if (asRecord(wc.labelStyle).shadowOffsetY === undefined && wc.textShadowOffsetY !== undefined) labelStyle.shadowOffsetY = num(wc.textShadowOffsetY, 0)
  if (asRecord(wc.backStyle).color === undefined && typeof wc.flopBgColor === 'string') backStyle.color = wc.flopBgColor
  if (asRecord(wc.backStyle).image === undefined && typeof wc.imageUrl === 'string') backStyle.image = wc.imageUrl
  if (asRecord(wc.backStyle).borderWidth === undefined && wc.backBorderWidth !== undefined) backStyle.borderWidth = num(wc.backBorderWidth, 0)
  if (asRecord(wc.backStyle).borderColor === undefined && typeof wc.backBorderColor === 'string') backStyle.borderColor = wc.backBorderColor
  if (asRecord(wc.backStyle).cornerRadius === undefined && wc.backCornerRadius !== undefined) backStyle.cornerRadius = num(wc.backCornerRadius, 6)
  if (asRecord(wc.backStyle).shadowColor === undefined && typeof wc.backShadowColor === 'string') backStyle.shadowColor = wc.backShadowColor
  if (asRecord(wc.backStyle).shadowBlur === undefined && wc.backShadowBlur !== undefined) backStyle.shadowBlur = num(wc.backShadowBlur, 0)
  if (asRecord(wc.backStyle).shadowOffsetX === undefined && wc.backShadowOffsetX !== undefined) backStyle.shadowOffsetX = num(wc.backShadowOffsetX, 0)
  if (asRecord(wc.backStyle).shadowOffsetY === undefined && wc.backShadowOffsetY !== undefined) backStyle.shadowOffsetY = num(wc.backShadowOffsetY, 0)
  if (asRecord(wc.splitLineStyle).color === undefined && typeof wc.splitLineColor === 'string') splitLineStyle.color = wc.splitLineColor
  if (asRecord(wc.splitLineStyle).width === undefined && wc.splitLineWidth !== undefined) splitLineStyle.width = num(wc.splitLineWidth, 1)
  if (asRecord(wc.separatorStyle).visible === undefined && typeof wc.separatorVisible === 'boolean') separatorStyle.visible = wc.separatorVisible
  if (asRecord(wc.separatorStyle).digitalMode === undefined && typeof wc.separatorDigitalMode === 'boolean') separatorStyle.digitalMode = wc.separatorDigitalMode
  if (asRecord(wc.separatorStyle).width === undefined && wc.separatorWidth !== undefined) separatorStyle.width = num(wc.separatorWidth, 60)
  if (asRecord(wc.separatorStyle).gap === undefined && wc.separatorGap !== undefined) separatorStyle.gap = normalizeGap(wc.separatorGap, [0])
  if (asRecord(wc.separatorStyle).separator === undefined && typeof wc.separator === 'string') separatorStyle.separator = wc.separator
  if (asRecord(wc.separatorStyle).color === undefined && typeof wc.separatorColor === 'string') separatorStyle.color = wc.separatorColor
  if (asRecord(wc.separatorStyle).font === undefined && wc.separatorFontSize !== undefined) {
    const sepSize = Math.max(6, num(wc.separatorFontSize, 72))
    separatorStyle.font = `bold ${sepSize}px "Helvetica Neue", Helvetica, sans-serif`
  }

  const placeholderRaw = wc.placeholderNum ?? wc.flopDigits
  const placeholderNum =
    placeholderRaw === null || placeholderRaw === undefined || placeholderRaw === ''
      ? null
      : Math.max(1, Math.min(24, Math.round(num(placeholderRaw, 0))))

  const contentRaw = wc.content
  const content = contentRaw !== undefined && contentRaw !== null && String(contentRaw) !== ''
    ? String(contentRaw)
    : node.value !== undefined && node.value !== null
      ? String(node.value)
      : '0'

  return {
    content,
    timeMode: bool(wc.timeMode, false),
    timeFormat: str(wc.timeFormat, str(wc.dateFormat, 'HH:mm:ss')),
    placeholderNum,
    width: Math.max(1, num(wc.width, num(wc.itemWidth, 60))),
    height: Math.max(1, num(wc.height, num(wc.itemHeight, 90))),
    gap: Math.max(0, num(wc.gap, 10)),
    align: (str(wc.align, 'right') as FlopAlign) === 'left'
      ? 'left'
      : str(wc.align, 'right') === 'center'
        ? 'center'
        : 'right',
    transition: {
      enabled: bool(transition.enabled, true),
      duration: Math.max(0, num(transition.duration, 600)),
      frames: Math.max(0, num(transition.frames, 0)),
      easing: str(transition.easing, ''),
    },
    labelStyle: {
      color: str(labelStyle.color, 'rgb(255,255,255)'),
      font: str(labelStyle.font, 'bold 64px Trebuchet MS'),
      shadowColor: str(labelStyle.shadowColor, ''),
      shadowBlur: Math.max(0, num(labelStyle.shadowBlur, 6)),
      shadowOffsetX: num(labelStyle.shadowOffsetX, 3),
      shadowOffsetY: num(labelStyle.shadowOffsetY, 3),
    },
    backStyle: {
      color: str(backStyle.color, FLOP_BACK_GRADIENT),
      image: str(backStyle.image, ''),
      borderWidth: Math.max(0, num(backStyle.borderWidth, 0)),
      borderColor: str(backStyle.borderColor, '#ffffff'),
      cornerRadius: normalizeRadius(backStyle.cornerRadius, 6),
      shadowColor: str(backStyle.shadowColor, 'rgb(0,0,0)'),
      shadowBlur: Math.max(0, num(backStyle.shadowBlur, 12)),
      shadowOffsetX: num(backStyle.shadowOffsetX, 0),
      shadowOffsetY: num(backStyle.shadowOffsetY, 2),
    },
    splitLineStyle: {
      color: str(splitLineStyle.color, '#4C94CB'),
      width: Math.max(0, num(splitLineStyle.width, 1)),
    },
    separatorStyle: {
      visible: bool(separatorStyle.visible, true),
      digitalMode: bool(separatorStyle.digitalMode, false),
      width: Math.max(0, num(separatorStyle.width, 60)),
      gap: normalizeGap(separatorStyle.gap, [0]),
      separator: str(separatorStyle.separator, ','),
      color: str(separatorStyle.color, ''),
      font: str(separatorStyle.font, 'bold 72px "Helvetica Neue", Helvetica, sans-serif'),
    },
  }
}

export function flopTimeRefreshUnit(format: string): 'second' | 'minute' | 'hour' | 'day' {
  if (/\b(ss|SS|s|S|ms)\b/.test(format)) return 'second'
  if (/\b(mm|m)\b/.test(format)) return 'minute'
  if (/\b(HH|H|hh|h|A|Aa)\b/.test(format)) return 'hour'
  return 'day'
}

export function formatFlopTime(date: Date, pattern: string): string {
  const week = ['日', '一', '二', '三', '四', '五', '六']
  const p2 = (n: number) => String(n).padStart(2, '0')
  const hours24 = date.getHours()
  const hours12 = hours24 % 12 || 12
  const map: Record<string, string> = {
    YYYY: String(date.getFullYear()),
    yyyy: String(date.getFullYear()),
    YY: p2(date.getFullYear() % 100),
    yy: p2(date.getFullYear() % 100),
    MM: p2(date.getMonth() + 1),
    M: String(date.getMonth() + 1),
    DD: p2(date.getDate()),
    dd: p2(date.getDate()),
    D: String(date.getDate()),
    d: String(date.getDate()),
    W: week[date.getDay()] ?? '',
    w: week[date.getDay()] ?? '',
    HH: p2(hours24),
    H: String(hours24),
    hh: p2(hours12),
    h: String(hours12),
    A: hours24 >= 12 ? 'PM' : 'AM',
    Aa: hours24 >= 12 ? 'pm' : 'am',
    mm: p2(date.getMinutes()),
    m: String(date.getMinutes()),
    ss: p2(date.getSeconds()),
    s: String(date.getSeconds()),
    SS: String(date.getMilliseconds()).padStart(2, '0'),
    ms: p2(date.getMilliseconds()),
  }
  return pattern.replace(/\b(YYYY|yyyy|YY|yy|MM|M|DD|dd|D|d|W|w|HH|H|hh|h|A|Aa|mm|m|ss|SS|s|ms)\b/g, (t) => map[t] ?? t)
}

export function parseFlopFont(font: string | undefined) {
  const raw = (font ?? '').trim() || 'bold 64px Trebuchet MS'
  let fontSize = 64
  let weight: 'normal' | 'bold' = 'normal'
  let style: 'normal' | 'italic' = 'normal'
  const rest: string[] = []
  for (const token of raw.split(/\s+/)) {
    if (/^\d+(?:\.\d+)?px$/i.test(token)) fontSize = parseFloat(token)
    else if (token.toLowerCase() === 'bold' || /^[6-9]00$/.test(token)) weight = 'bold'
    else if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') style = 'italic'
    else rest.push(token)
  }
  const family = rest.join(' ') || 'Trebuchet MS'
  return {
    fontFamily: family,
    fontSize: Math.max(6, fontSize),
    fontWeight: weight,
    fontStyle: style,
    konvaFontStyle: `${style === 'italic' ? 'italic ' : ''}${weight === 'bold' ? 'bold' : ''}`.trim() || 'normal',
    css: `${style === 'italic' ? 'italic ' : ''}${weight === 'bold' ? 'bold ' : ''}${Math.max(6, fontSize)}px ${family}`,
  }
}

export function isFlopImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}
