import type { Node2D } from '@twin-studio/schema'

import { parsePaint, type GradientPaint } from './GradientColorPicker'

export type LiquidClipType = 'rect' | 'circle'
export type LiquidCapStyle = 'butt' | 'round' | 'square'
export type LiquidLabelAlign = 'auto' | 'left' | 'center' | 'right'
export type LiquidLabelVAlign = 'auto' | 'top' | 'middle' | 'bottom'
export type LiquidOverflow = 'clip' | 'ellipsis' | 'break' | 'breakWord'

export interface LiquidWave {
  color: string
  speed: number
  height: number
  length: number
  opacity?: number
}

export interface LiquidBorderStyle {
  width: number
  color: string
  pattern: number[]
  cap: LiquidCapStyle
}

export interface LiquidFontParts {
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export interface LiquidLabelStyle {
  visible: boolean
  color: string
  font: string
  align: LiquidLabelAlign
  vAlign: LiquidLabelVAlign
  offsetX: number
  offsetY: number
  rotate: number
  lineHeight?: number
  overflow: LiquidOverflow
  ellipsis: string
  precision: number
  formatter: string
  getFormatter: string
  rich: unknown[]
  padding: number[]
  width?: number
  height?: number
  background: string
  draw: string
  borderColor: string
  borderWidth: number
  borderPattern: number[]
  borderDashOffset: number
  cornerRadius: number | number[]
  shadowColor: string
  shadowBlur: number
  shadowOffsetX: number
  shadowOffsetY: number
}

export interface LiquidTransition {
  enabled: boolean
  duration: number
  frames?: number
  easing: string
}

export interface ResolvedLiquidStyle {
  value: number
  min: number
  max: number
  background: string
  clipType: LiquidClipType
  reverse: boolean
  waves: LiquidWave[]
  borderStyle: LiquidBorderStyle
  labelStyle: LiquidLabelStyle
  transition: LiquidTransition
}

/** CDP `ht.drawing.liquid` 默认水波配置（color 为 GradientPack 对应的 CSS 渐变） */
export const DEFAULT_LIQUID_WAVES: LiquidWave[] = [
  {
    color: 'linear-gradient(180deg, rgba(50,211,235,0.63) 0%, rgba(79,234,255,0) 100%)',
    speed: 1.4,
    height: 6,
    length: 26,
  },
  {
    color: 'linear-gradient(180deg, rgba(96,172,252,0.6) 0%, rgba(110,216,255,0.12) 100%)',
    speed: 1.2,
    height: 6,
    length: 26,
  },
  {
    color: 'linear-gradient(180deg, rgb(51,153,255) 0%, rgb(51,153,255) 50%, rgba(66,117,255,0) 100%)',
    speed: 1,
    height: 6,
    length: 26,
  },
]

export const DEFAULT_LIQUID_BACKGROUND = 'rgba(207,223,255,0.08)'

export const DEFAULT_LIQUID_BORDER_STYLE: LiquidBorderStyle = {
  width: 0,
  color: '#ffffff',
  pattern: [],
  cap: 'butt',
}

export const DEFAULT_LIQUID_FONT = '14px arial, sans-serif'

export const DEFAULT_LIQUID_LABEL_STYLE: LiquidLabelStyle = {
  visible: false,
  color: '#ffffff',
  font: DEFAULT_LIQUID_FONT,
  align: 'center',
  vAlign: 'middle',
  offsetX: 0,
  offsetY: 0,
  rotate: 0,
  lineHeight: undefined,
  overflow: 'clip',
  ellipsis: '...',
  precision: 0,
  formatter: '',
  getFormatter: '',
  rich: [],
  padding: [0, 0, 0, 0],
  width: undefined,
  height: undefined,
  background: '',
  draw: '',
  borderColor: '',
  borderWidth: 0,
  borderPattern: [],
  borderDashOffset: 0,
  cornerRadius: 0,
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

export const DEFAULT_LIQUID_TRANSITION: LiquidTransition = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const LIQUID_EASING_OPTIONS: Array<{ value: string; zh: string; en: string }> = [
  { value: '', zh: '无', en: 'None' },
  { value: 'easeIn', zh: '缓进', en: 'EaseIn' },
  { value: 'easeOut', zh: '缓出', en: 'Ease Out' },
  { value: 'easeBoth', zh: '缓进缓出', en: 'Ease Both' },
  { value: 'easeInStrong', zh: '强缓进', en: 'Ease In Strong' },
  { value: 'easeOutStrong', zh: '强缓出', en: 'Ease Out Strong' },
  { value: 'easeBothStrong', zh: '强缓进缓出', en: 'Ease Both Strong' },
  { value: 'elasticIn', zh: '弹性进入', en: 'Elastic In' },
  { value: 'elasticOut', zh: '弹性退出', en: 'Elastic Out' },
  { value: 'elasticBoth', zh: '弹性进出', en: 'Elastic Both' },
  { value: 'backIn', zh: '回弹进入', en: 'Back In' },
  { value: 'backOut', zh: '回弹退出', en: 'Back Out' },
  { value: 'backBoth', zh: '回弹进出', en: 'Back Both' },
  { value: 'bounceIn', zh: '弹跳进入', en: 'Bounce In' },
  { value: 'bounceOut', zh: '弹跳退出', en: 'Bounce Out' },
  { value: 'bounceBoth', zh: '弹跳进出', en: 'Bounce Both' },
]

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function cloneLiquidWaves(waves: LiquidWave[] = DEFAULT_LIQUID_WAVES): LiquidWave[] {
  return waves.map((wave) => ({ ...wave }))
}

export function cloneLiquidBorderStyle(style: Partial<LiquidBorderStyle> = DEFAULT_LIQUID_BORDER_STYLE): LiquidBorderStyle {
  return {
    width: Math.max(0, num(style.width, DEFAULT_LIQUID_BORDER_STYLE.width)),
    color: str(style.color, DEFAULT_LIQUID_BORDER_STYLE.color) || DEFAULT_LIQUID_BORDER_STYLE.color,
    pattern: Array.isArray(style.pattern) ? style.pattern.map((v) => Math.max(0, num(v, 0))) : [],
    cap: style.cap === 'round' || style.cap === 'square' ? style.cap : 'butt',
  }
}

export function normalizeLiquidPadding(raw: unknown): number[] {
  if (Array.isArray(raw)) {
    const values = raw.map((v) => num(v, 0))
    if (values.length >= 4) return values.slice(0, 4)
    if (values.length === 1) return [values[0]!, values[0]!, values[0]!, values[0]!]
    if (values.length === 2) return [values[0]!, values[1]!, values[0]!, values[1]!]
    if (values.length === 3) return [values[0]!, values[1]!, values[2]!, values[1]!]
  }
  const single = num(raw, 0)
  return [single, single, single, single]
}

export function normalizeCornerRadius(raw: unknown, fallback: number | number[] = 0): number | number[] {
  if (Array.isArray(raw)) {
    const values = raw.map((v) => Math.max(0, num(v, 0)))
    if (values.length >= 4) return values.slice(0, 4)
    if (values.length === 1) return values[0]!
    return values
  }
  const n = Number(raw)
  return Number.isFinite(n) ? Math.max(0, n) : fallback
}

export function normalizeDashPattern(raw: unknown): number[] {
  if (Array.isArray(raw)) return raw.map((v) => Math.max(0, num(v, 0))).filter((v) => Number.isFinite(v))
  if (typeof raw === 'string') {
    return raw
      .split(/[,，\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0)
  }
  return []
}

export function parseLiquidFont(font: unknown): LiquidFontParts {
  const raw = str(font, DEFAULT_LIQUID_FONT).trim() || DEFAULT_LIQUID_FONT
  let rest = raw
  let fontStyle: 'normal' | 'italic' = 'normal'
  let fontWeight: 'normal' | 'bold' = 'normal'
  if (/^italic\s+/i.test(rest)) {
    fontStyle = 'italic'
    rest = rest.replace(/^italic\s+/i, '')
  }
  if (/^(bold|700)\s+/i.test(rest)) {
    fontWeight = 'bold'
    rest = rest.replace(/^(bold|700)\s+/i, '')
  }
  const sizeMatch = /^([\d.]+)px\s+(.+)$/i.exec(rest.trim())
  if (sizeMatch) {
    return {
      fontFamily: sizeMatch[2]!.trim() || 'Arial',
      fontSize: Math.max(1, Number(sizeMatch[1]) || 14),
      fontWeight,
      fontStyle,
    }
  }
  const sizeOnly = /^([\d.]+)px$/i.exec(rest.trim())
  if (sizeOnly) {
    return {
      fontFamily: 'Arial',
      fontSize: Math.max(1, Number(sizeOnly[1]) || 14),
      fontWeight,
      fontStyle,
    }
  }
  return {
    fontFamily: rest.trim() || 'Arial',
    fontSize: 14,
    fontWeight,
    fontStyle,
  }
}

export function serializeLiquidFont(parts: Partial<LiquidFontParts>, fallbackFont?: string): string {
  const base = parseLiquidFont(fallbackFont)
  const merged: LiquidFontParts = {
    fontFamily: parts.fontFamily ?? base.fontFamily,
    fontSize: Math.max(1, num(parts.fontSize, base.fontSize)),
    fontWeight: parts.fontWeight ?? base.fontWeight,
    fontStyle: parts.fontStyle ?? base.fontStyle,
  }
  const prefix = [merged.fontStyle === 'italic' ? 'italic' : '', merged.fontWeight === 'bold' ? 'bold' : '']
    .filter(Boolean)
    .join(' ')
  return `${prefix ? `${prefix} ` : ''}${merged.fontSize}px ${merged.fontFamily || 'Arial'}`
}

function normalizeWaveColor(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  if (Array.isArray(raw)) {
    // 兼容 CDP GradientPack 数组: ["linear", x1, y1, x2, y2, ...stops]
    const kind = raw[0]
    const stops: string[] = []
    if (kind === 'linear' || kind === 'radial') {
      for (let i = 5; i + 1 < raw.length; i += 2) {
        const position = Number(raw[i])
        const color = String(raw[i + 1] ?? '').trim()
        if (!color) continue
        stops.push(`${color} ${Math.round(Math.max(0, Math.min(1, Number.isFinite(position) ? position : 0)) * 1000) / 10}%`)
      }
    }
    if (stops.length >= 2) {
      return kind === 'radial'
        ? `radial-gradient(circle at 50% 50%, ${stops.join(', ')})`
        : `linear-gradient(180deg, ${stops.join(', ')})`
    }
  }
  return fallback
}

export function normalizeLiquidWave(raw: Partial<LiquidWave> & Record<string, unknown>, index = 0): LiquidWave {
  const fallback = DEFAULT_LIQUID_WAVES[index % DEFAULT_LIQUID_WAVES.length] ?? DEFAULT_LIQUID_WAVES[0]!
  const opacityRaw = raw.opacity as unknown
  return {
    color: normalizeWaveColor(raw.color, fallback.color),
    speed: num(raw.speed, fallback.speed),
    height: Math.max(0, num(raw.height, fallback.height)),
    length: Math.max(1, num(raw.length, fallback.length)),
    ...(opacityRaw === undefined || opacityRaw === null || opacityRaw === ''
      ? {}
      : { opacity: Math.max(0, Math.min(1, num(opacityRaw, 1))) }),
  }
}

export function normalizeLiquidLabelStyle(raw: unknown): LiquidLabelStyle {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const align = source.align === 'left' || source.align === 'center' || source.align === 'right' || source.align === 'auto' ? source.align : 'center'
  const vAlign =
    source.vAlign === 'top' || source.vAlign === 'middle' || source.vAlign === 'bottom' || source.vAlign === 'auto'
      ? source.vAlign
      : 'middle'
  const overflow =
    source.overflow === 'clip' ||
    source.overflow === 'ellipsis' ||
    source.overflow === 'break' ||
    source.overflow === 'breakWord'
      ? source.overflow
      : 'clip'
  const widthRaw = source.width
  const heightRaw = source.height
  const width = widthRaw === undefined || widthRaw === null || widthRaw === '' ? undefined : Math.max(0, num(widthRaw, 0))
  const height = heightRaw === undefined || heightRaw === null || heightRaw === '' ? undefined : Math.max(0, num(heightRaw, 0))
  const lineHeightRaw = source.lineHeight
  const lineHeight =
    lineHeightRaw === undefined || lineHeightRaw === null || lineHeightRaw === '' ? undefined : Math.max(0, num(lineHeightRaw, 0))
  return {
    visible: bool(source.visible, false),
    color: str(source.color, DEFAULT_LIQUID_LABEL_STYLE.color) || DEFAULT_LIQUID_LABEL_STYLE.color,
    font: str(source.font, DEFAULT_LIQUID_LABEL_STYLE.font) || DEFAULT_LIQUID_LABEL_STYLE.font,
    align,
    vAlign,
    offsetX: num(source.offsetX, 0),
    offsetY: num(source.offsetY, 0),
    rotate: num(source.rotate, 0),
    lineHeight,
    overflow,
    ellipsis: str(source.ellipsis, DEFAULT_LIQUID_LABEL_STYLE.ellipsis),
    precision: Math.max(0, Math.floor(num(source.precision, 0))),
    formatter: str(source.formatter, ''),
    getFormatter: str(source.getFormatter, ''),
    rich: Array.isArray(source.rich) ? source.rich : [],
    padding: normalizeLiquidPadding(source.padding),
    width,
    height,
    background: str(source.background, ''),
    draw: str(source.draw, ''),
    borderColor: str(source.borderColor, ''),
    borderWidth: Math.max(0, num(source.borderWidth, 0)),
    borderPattern: normalizeDashPattern(source.borderPattern),
    borderDashOffset: num(source.borderDashOffset, 0),
    cornerRadius: normalizeCornerRadius(source.cornerRadius, 0),
    shadowColor: str(source.shadowColor, ''),
    shadowBlur: Math.max(0, num(source.shadowBlur, 6)),
    shadowOffsetX: num(source.shadowOffsetX, 3),
    shadowOffsetY: num(source.shadowOffsetY, 3),
  }
}

export function normalizeLiquidTransition(raw: unknown): LiquidTransition {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const framesRaw = source.frames
  const frames =
    framesRaw === undefined || framesRaw === null || framesRaw === ''
      ? undefined
      : Math.max(0, Math.floor(num(framesRaw, 0)))
  return {
    enabled: bool(source.enabled, true),
    duration: Math.max(0, num(source.duration, 500)),
    frames: frames && frames > 0 ? frames : undefined,
    easing: str(source.easing, ''),
  }
}

export function resolveLiquidStyle(node: Node2D): ResolvedLiquidStyle {
  const cfg = (node.chartConfig ?? {}) as Record<string, unknown>
  const min = num(node.minValue, 0)
  const max = num(node.maxValue, 100)
  const value = num(node.value, 50)
  const background = typeof node.fill === 'string' && node.fill.trim() ? node.fill : DEFAULT_LIQUID_BACKGROUND
  const clipType: LiquidClipType = cfg.liquidShape === 'rect' ? 'rect' : 'circle'
  const reverse = bool(cfg.liquidReverse, false)

  let waves: LiquidWave[]
  if (Array.isArray(cfg.liquidWaves)) {
    waves = (cfg.liquidWaves as Array<Record<string, unknown>>).map((item, idx) => normalizeLiquidWave(item ?? {}, idx))
  } else if (
    cfg.liquidWaveLength !== undefined ||
    cfg.liquidBackWaveColor !== undefined ||
    cfg.waveAmplitude !== undefined
  ) {
    const baseColor = typeof node.stroke === 'string' && node.stroke.trim() ? node.stroke : '#38bdf8'
    const amp = Math.max(1, num(cfg.waveAmplitude, 6))
    const len = Math.max(12, num(cfg.liquidWaveLength, 48))
    const speed = Math.max(0.1, num(node.animSpeed, 1))
    waves = [
      {
        color: normalizeWaveColor(cfg.liquidBackWaveColor, '#0ea5e9'),
        speed: speed * 1.4,
        height: Math.max(1, amp * 0.82),
        length: Math.max(12, len * 0.85),
      },
      {
        color: baseColor,
        speed,
        height: amp,
        length: len,
      },
    ]
  } else {
    waves = cloneLiquidWaves()
  }

  let borderStyle: LiquidBorderStyle
  if (cfg.liquidBorderStyle && typeof cfg.liquidBorderStyle === 'object') {
    borderStyle = cloneLiquidBorderStyle(cfg.liquidBorderStyle as Partial<LiquidBorderStyle>)
  } else if (
    cfg.showLiquidBorder !== undefined ||
    cfg.liquidBorderWidth !== undefined ||
    cfg.liquidBorderColor !== undefined
  ) {
    borderStyle = {
      width: cfg.showLiquidBorder === false ? 0 : Math.max(0, num(cfg.liquidBorderWidth, 2.2)),
      color: str(cfg.liquidBorderColor, '#ffffff') || '#ffffff',
      pattern: [],
      cap: 'butt',
    }
  } else {
    borderStyle = cloneLiquidBorderStyle()
  }

  let labelStyle: LiquidLabelStyle
  if (cfg.liquidLabelStyle && typeof cfg.liquidLabelStyle === 'object') {
    labelStyle = normalizeLiquidLabelStyle(cfg.liquidLabelStyle)
  } else if (
    cfg.showValueLabel !== undefined ||
    cfg.liquidPrecision !== undefined ||
    cfg.valueFormatter !== undefined ||
    cfg.labelColor !== undefined ||
    cfg.labelFontSize !== undefined
  ) {
    labelStyle = normalizeLiquidLabelStyle({
      visible: Boolean(cfg.showValueLabel),
      color: str(cfg.labelColor, '#ffffff') || '#ffffff',
      font: `${Math.max(1, num(cfg.labelFontSize, 14))}px arial, sans-serif`,
      precision: Math.max(0, Math.floor(num(cfg.liquidPrecision, 0))),
      formatter: str(cfg.valueFormatter, ''),
    })
  } else {
    labelStyle = normalizeLiquidLabelStyle(undefined)
  }

  return {
    value,
    min,
    max,
    background,
    clipType,
    reverse,
    waves,
    borderStyle,
    labelStyle,
    transition: normalizeLiquidTransition(cfg.liquidTransition),
  }
}

export function liquidPercent(value: number, min: number, max: number): number {
  const span = max - min
  if (!Number.isFinite(span) || span === 0) return 0
  return Math.max(0, Math.min(1, (value - min) / span))
}

export function formatLiquidLabelText(
  style: LiquidLabelStyle,
  value: number,
  min: number,
  max: number,
  node?: Node2D,
): string {
  const precision = Math.max(0, Math.min(4, Math.floor(style.precision)))
  const raw = value.toFixed(precision)
  const percent = (liquidPercent(value, min, max) * 100).toFixed(precision)
  if (style.getFormatter.trim()) {
    try {
      const info = { text: raw, value, min, max, percent }
      const view = { width: node?.width ?? 0, height: node?.height ?? 0 }
      let fn: ((...args: unknown[]) => unknown) | null = null
      try {
        // 支持函数表达式（箭头函数 / function）
        // eslint-disable-next-line @typescript-eslint/no-implied-eval
        const expr = new Function(`return (${style.getFormatter})`)()
        if (typeof expr === 'function') fn = expr as (...args: unknown[]) => unknown
      } catch {
        // 作为函数体解析
      }
      if (!fn) {
        // eslint-disable-next-line @typescript-eslint/no-implied-eval
        fn = new Function('info', 'data', 'view', style.getFormatter) as (...args: unknown[]) => unknown
      }
      const result = fn(info, node ?? {}, view)
      if (result !== undefined && result !== null) return String(result)
    } catch {
      // fall through to formatter
    }
  }
  if (style.formatter.trim()) {
    return style.formatter.replace(/\{a\}/g, raw).replace(/\{b\}/g, percent).replace(/\{value\}/g, raw)
  }
  return raw
}

export function applyLiquidEasing(easing: string, t: number): number {
  const p = Math.max(0, Math.min(1, t))
  switch (easing) {
    case 'easeIn':
      return p * p
    case 'easeOut':
      return (2 - p) * p
    case 'easeBoth':
      return p < 0.5 ? 2 * p * p : 1 - 2 * Math.pow(1 - p, 2)
    case 'easeInStrong':
      return p * p * p * p
    case 'easeOutStrong':
      return 1 - Math.pow(1 - p, 4)
    case 'easeBothStrong':
      return p < 0.5 ? 8 * Math.pow(p, 4) : 1 - Math.pow(-2 * p + 2, 4) / 2
    case 'elasticIn': {
      if (p === 0 || p === 1) return p
      const c4 = (2 * Math.PI) / 3
      return -Math.pow(2, 10 * p - 10) * Math.sin((p * 10 - 10.75) * c4)
    }
    case 'elasticOut': {
      if (p === 0 || p === 1) return p
      const c4 = (2 * Math.PI) / 3
      return Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * c4) + 1
    }
    case 'elasticBoth': {
      if (p === 0 || p === 1) return p
      const c5 = (2 * Math.PI) / 4.5
      return p < 0.5
        ? -(Math.pow(2, 20 * p - 10) * Math.sin((20 * p - 11.125) * c5)) / 2
        : (Math.pow(2, -20 * p + 10) * Math.sin((20 * p - 11.125) * c5)) / 2 + 1
    }
    case 'backIn': {
      const c1 = 1.70158
      const c3 = c1 + 1
      return c3 * p * p * p - c1 * p * p
    }
    case 'backOut': {
      const c1 = 1.70158
      const c3 = c1 + 1
      return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2)
    }
    case 'backBoth': {
      const c2 = 1.70158 * 1.525
      return p < 0.5
        ? (Math.pow(2 * p, 2) * ((c2 + 1) * 2 * p - c2)) / 2
        : (Math.pow(2 * p - 2, 2) * ((c2 + 1) * (p * 2 - 2) + c2) + 2) / 2
    }
    case 'bounceIn':
      return 1 - applyLiquidEasing('bounceOut', 1 - p)
    case 'bounceOut': {
      const n1 = 7.5625
      const d1 = 2.75
      let q = p
      if (q < 1 / d1) return n1 * q * q
      if (q < 2 / d1) return n1 * (q -= 1.5 / d1) * q + 0.75
      if (q < 2.5 / d1) return n1 * (q -= 2.25 / d1) * q + 0.9375
      return n1 * (q -= 2.625 / d1) * q + 0.984375
    }
    case 'bounceBoth':
      return p < 0.5 ? (1 - applyLiquidEasing('bounceOut', 1 - 2 * p)) / 2 : (1 + applyLiquidEasing('bounceOut', 2 * p - 1)) / 2
    default:
      return p
  }
}

export function buildLiquidWavePath(
  rect: { x: number; y: number; width: number; height: number },
  levelY: number,
  offset: number,
  length: number,
  height: number,
): string {
  const len = Math.max(1, length)
  const waveH = Math.max(0, height)
  const startX = rect.x - 2 * len + offset
  let x = startX
  let sign = 1
  let d = `M ${x} ${levelY}`
  while (x < rect.x + rect.width + 2 * len) {
    const cx = x + len / 2
    const cy = levelY + waveH * sign
    const ex = x + len
    d += ` Q ${cx} ${cy} ${ex} ${levelY}`
    x += len
    sign = -sign
  }
  const bottomY = rect.y + rect.height + waveH + 1
  d += ` L ${x} ${bottomY} L ${startX} ${bottomY} Z`
  return d
}

export function liquidPaintToFillProps(
  value: string | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  fallback = DEFAULT_LIQUID_BACKGROUND,
): Record<string, unknown> {
  const paint: GradientPaint = parsePaint(value, fallback)
  if (paint.type === 'color') return { fill: paint.color.trim() || fallback }
  const stops = [...paint.stops]
    .sort((a, b) => a.position - b.position)
    .flatMap((stop) => [Math.max(0, Math.min(1, stop.position / 100)), stop.color.trim() || fallback])
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const cx = x + width / 2
    const cy = y + height / 2
    const half = Math.abs(dx) * (width / 2) + Math.abs(dy) * (height / 2)
    return {
      fill: undefined,
      fillLinearGradientStartPoint: { x: cx - dx * half, y: cy - dy * half },
      fillLinearGradientEndPoint: { x: cx + dx * half, y: cy + dy * half },
      fillLinearGradientColorStops: stops,
    }
  }
  const cx = x + (width * paint.cx) / 100
  const cy = y + (height * paint.cy) / 100
  const radius = Math.hypot(Math.max(cx - x, x + width - cx), Math.max(cy - y, y + height - cy))
  return {
    fill: undefined,
    fillRadialGradientStartPoint: { x: cx, y: cy },
    fillRadialGradientEndPoint: { x: cx, y: cy },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndRadius: Math.max(1, radius),
    fillRadialGradientColorStops: stops,
  }
}

export interface LiquidLabelLayout {
  lines: string[]
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  lineHeight: number
  padding: number[]
  boxWidth: number
  boxHeight: number
  boxX: number
  boxY: number
  contentWidth: number
  contentHeight: number
}

function measureLiquidText(text: string, font: string): number {
  try {
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.font = font
        return ctx.measureText(text).width
      }
    }
  } catch {
    // ignore
  }
  const parsed = parseLiquidFont(font)
  return text.length * parsed.fontSize * 0.6
}

function truncateLiquidLine(text: string, font: string, maxWidth: number, ellipsis: string): string {
  if (maxWidth <= 0 || measureLiquidText(text, font) <= maxWidth) return text
  let candidate = text
  while (candidate.length > 0) {
    const next = candidate.slice(0, -1)
    if (measureLiquidText(next + ellipsis, font) <= maxWidth) return next + ellipsis
    candidate = next
  }
  return ellipsis
}

function wrapLiquidLine(text: string, font: string, maxWidth: number, byWord: boolean): string[] {
  if (maxWidth <= 0 || measureLiquidText(text, font) <= maxWidth) return [text]
  const tokens = byWord ? text.split(/(\s+)/).filter(Boolean) : Array.from(text)
  const lines: string[] = []
  let current = ''
  for (const token of tokens) {
    const candidate = current + token
    if (current && measureLiquidText(candidate, font) > maxWidth) {
      lines.push(current.trimEnd())
      current = token.trimStart()
    } else {
      current = candidate
    }
    while (current && measureLiquidText(current, font) > maxWidth && Array.from(current).length > 1) {
      const chars = Array.from(current)
      let cut = chars.length - 1
      while (cut > 1 && measureLiquidText(chars.slice(0, cut).join(''), font) > maxWidth) cut -= 1
      lines.push(chars.slice(0, cut).join(''))
      current = chars.slice(cut).join('')
    }
  }
  if (current) lines.push(current)
  return lines
}

export function computeLiquidLabelLayout(
  text: string,
  style: LiquidLabelStyle,
  w: number,
  h: number,
): LiquidLabelLayout {
  const fontParts = parseLiquidFont(style.font)
  const font = `${fontParts.fontStyle === 'italic' ? 'italic ' : ''}${fontParts.fontWeight === 'bold' ? 'bold ' : ''}${fontParts.fontSize}px ${fontParts.fontFamily}`
  const padding = normalizeLiquidPadding(style.padding)
  const [padTop, padRight, padBottom, padLeft] = padding as [number, number, number, number]
  const lineHeight = style.lineHeight && style.lineHeight > 0 ? style.lineHeight : Math.max(fontParts.fontSize * 1.2, 1)
  const contentLimit = style.width !== undefined ? Math.max(0, style.width) : undefined
  const rawLines = text.split('\n')
  let lines: string[] = []
  for (const rawLine of rawLines) {
    if (contentLimit === undefined) {
      lines.push(rawLine)
      continue
    }
    if (style.overflow === 'ellipsis') {
      lines.push(truncateLiquidLine(rawLine, font, contentLimit, style.ellipsis || '...'))
    } else if (style.overflow === 'break' || style.overflow === 'breakWord') {
      lines.push(...wrapLiquidLine(rawLine, font, contentLimit, style.overflow === 'breakWord'))
    } else {
      lines.push(rawLine)
    }
  }
  if (lines.length === 0) lines = ['']
  const naturalContentWidth = lines.reduce((max, line) => Math.max(max, measureLiquidText(line, font)), 0)
  const contentWidth = contentLimit !== undefined ? contentLimit : naturalContentWidth
  const contentHeightLimit = style.height !== undefined ? Math.max(0, style.height) : undefined
  let contentHeight = lines.length * lineHeight
  let visibleLines = lines
  if (contentHeightLimit !== undefined) {
    if (contentHeight > contentHeightLimit) {
      const maxLines = Math.max(1, Math.floor(contentHeightLimit / lineHeight))
      visibleLines = lines.slice(0, maxLines)
    }
    contentHeight = contentHeightLimit
  }
  const boxWidth = contentWidth + padLeft + padRight
  const boxHeight = contentHeight + padTop + padBottom
  const align = style.align === 'auto' ? 'center' : style.align
  const vAlign = style.vAlign === 'auto' ? 'middle' : style.vAlign
  const baseX = align === 'left' ? 0 : align === 'right' ? w - boxWidth : (w - boxWidth) / 2
  const baseY = vAlign === 'top' ? 0 : vAlign === 'bottom' ? h - boxHeight : (h - boxHeight) / 2
  return {
    lines: visibleLines,
    fontSize: fontParts.fontSize,
    fontFamily: fontParts.fontFamily,
    fontWeight: fontParts.fontWeight,
    fontStyle: fontParts.fontStyle,
    lineHeight,
    padding,
    boxWidth,
    boxHeight,
    boxX: baseX + style.offsetX,
    boxY: baseY + style.offsetY,
    contentWidth,
    contentHeight,
  }
}
