import type { Node2D } from '@twin-studio/schema'
import { callListFunction } from './listStyle'
import { DEFAULT_LOADING_STYLE, createLoadingStyle } from './loadingStyle'

export type RingRecord = Record<string, any>
function asRecord(v: unknown): RingRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as RingRecord) : {}
}
function num(v: unknown, f: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : f
}
function bool(v: unknown, f: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return f
}
function str(v: unknown, f = ''): string {
  return typeof v === 'string' ? v : f
}
function colorList(v: unknown, fallback: string[]): string[] {
  return Array.isArray(v) && v.length > 0 ? v.map((x) => String(x ?? '')).filter(Boolean) : [...fallback]
}

export const RING_DEFAULT_COLORS = ['rgb(105,193,242)', 'rgb(66,117,255)', 'rgb(20,62,179)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(98,245,242)', 'rgb(104,212,143)', 'rgb(138,117,255)']
export const RING_DEFAULT_BORDER_COLORS = ['rgb(184,179,255)', 'rgb(158,171,255)', 'rgb(158,216,255)', 'rgb(145,242,255)', 'rgb(145,255,248)', 'rgb(255,199,199)', 'rgb(246,227,255)', 'rgb(255,224,184)']
export const RING_DEFAULT_ITEMS = [
  { name: '1', value: 65 },
  { name: '2', value: 70 },
  { name: '3', value: 75 },
  { name: '4', value: 80 },
]

export const DEFAULT_RING_ITEM_STYLE: RingRecord = {
  gradientFromCenter: false,
  color: '',
  innerCornerRadius: 10,
  outerCornerRadius: 10,
  shadowColor: 'rgb(0,0,0)',
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  innerBorderVisible: true,
  borderColor: '',
  borderWidth: 0,
  borderPattern: [],
  borderDashOffset: 0,
  borderCap: 'butt',
  borderJoin: 'miter',
}

export const DEFAULT_RING_LABEL_STYLE: RingRecord = {
  visible: false,
  offsetX: 0,
  offsetY: 0,
  color: 'rgb(255,255,255)',
  font: '14px arial, sans-serif',
  lineHeight: 0,
  overflow: 'clip',
  ellipsis: '...',
  formatter: '',
  getFormatter: '',
  rich: [],
  padding: [0, 0, 0, 0],
  width: 0,
  height: 0,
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

export const DEFAULT_RING_HOVER_STYLE: RingRecord = {
  focus: false,
  blurOpacity: 0.5,
  cursor: 'pointer',
  itemStyle: {},
  labelStyle: {},
}

export const DEFAULT_RING_LOADING_STYLE: RingRecord = DEFAULT_LOADING_STYLE

export const DEFAULT_RING_TRANSITION: RingRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const DEFAULT_RING_VALUE_OPTION: RingRecord = {
  accessKey: 'value',
  accessType: 'a',
  getValue: '',
}

export interface RingConfig {
  [key: string]: unknown
  colors: string[]
  borderColors: string[]
  loading: boolean
  loadingStyle: RingRecord
  transition: RingRecord
  valueOption: RingRecord
  centerX: number
  centerY: number
  innerRadius: number
  outerRadius: number
  levelGap: number
  maxValue: number
  clockwise: boolean
  startAngle: number
  totalAngle: number
  minAngle: number
  itemStyle: RingRecord
  labelStyle: RingRecord
  valueLabelStyle: RingRecord
  hoverStyle: RingRecord
  showRing: boolean
  ringBackground: string
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  draw: string
  handleEvent: string
}

export function createDefaultRingConfig(): RingConfig {
  return {
    colors: [...RING_DEFAULT_COLORS],
    borderColors: [...RING_DEFAULT_BORDER_COLORS],
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: { ...DEFAULT_RING_TRANSITION },
    valueOption: { ...DEFAULT_RING_VALUE_OPTION },
    centerX: 0.5,
    centerY: 0.5,
    innerRadius: 0,
    outerRadius: 1,
    levelGap: 15,
    maxValue: 100,
    clockwise: false,
    startAngle: 90,
    totalAngle: 360,
    minAngle: 0,
    itemStyle: { ...DEFAULT_RING_ITEM_STYLE, borderPattern: [] },
    labelStyle: { ...DEFAULT_RING_LABEL_STYLE, rich: [], padding: [0, 0, 0, 0], borderPattern: [] },
    valueLabelStyle: { ...DEFAULT_RING_LABEL_STYLE, rich: [], padding: [0, 0, 0, 0], borderPattern: [] },
    hoverStyle: { ...DEFAULT_RING_HOVER_STYLE, itemStyle: {}, labelStyle: {} },
    showRing: true,
    ringBackground: 'rgba(51,153,255,0.2)',
    toolTipEnabled: true,
    toolTipFormatter: '',
    getToolTipFormatter: '',
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    draw: '',
    handleEvent: '',
  }
}

function normalizeItemStyle(raw: unknown, base: RingRecord = DEFAULT_RING_ITEM_STYLE): RingRecord {
  const src = asRecord(raw)
  const out = { ...base, ...src }
  out.gradientFromCenter = bool(out.gradientFromCenter, false)
  out.color = str(out.color, '')
  out.innerCornerRadius = Math.max(0, num(out.innerCornerRadius, num(base.innerCornerRadius, 10)))
  out.outerCornerRadius = Math.max(0, num(out.outerCornerRadius, num(base.outerCornerRadius, 10)))
  out.shadowColor = str(out.shadowColor, '')
  out.shadowBlur = Math.max(0, num(out.shadowBlur, 0))
  out.shadowOffsetX = num(out.shadowOffsetX, 0)
  out.shadowOffsetY = num(out.shadowOffsetY, 0)
  out.innerBorderVisible = bool(out.innerBorderVisible, true)
  out.borderColor = str(out.borderColor, '')
  out.borderWidth = Math.max(0, num(out.borderWidth, 0))
  out.borderPattern = Array.isArray(out.borderPattern) ? out.borderPattern.map((v: unknown) => Math.max(0, num(v, 0))) : []
  out.borderDashOffset = num(out.borderDashOffset, 0)
  out.borderCap = out.borderCap === 'round' || out.borderCap === 'square' ? out.borderCap : 'butt'
  out.borderJoin = out.borderJoin === 'round' || out.borderJoin === 'bevel' ? out.borderJoin : 'miter'
  return out
}

function normalizeLabelStyle(raw: unknown, base: RingRecord = DEFAULT_RING_LABEL_STYLE): RingRecord {
  const src = asRecord(raw)
  const out = { ...base, ...src }
  out.visible = bool(out.visible, false)
  out.offsetX = num(out.offsetX, 0)
  out.offsetY = num(out.offsetY, 0)
  out.color = str(out.color, 'rgb(255,255,255)')
  out.font = str(out.font, '14px arial, sans-serif')
  out.lineHeight = Math.max(0, num(out.lineHeight, 0))
  out.overflow = ['clip', 'ellipsis', 'break', 'breakWord'].includes(String(out.overflow)) ? out.overflow : 'clip'
  out.ellipsis = str(out.ellipsis, '...')
  out.formatter = str(out.formatter, '')
  out.getFormatter = str(out.getFormatter, '')
  out.rich = Array.isArray(out.rich) ? out.rich : []
  if (Array.isArray(out.padding)) {
    const vals = out.padding.map((v: unknown) => num(v, 0))
    out.padding = vals.length >= 4 ? vals.slice(0, 4) : vals.length === 1 ? [vals[0], vals[0], vals[0], vals[0]] : vals.length === 2 ? [vals[0], vals[1], vals[0], vals[1]] : vals.length === 3 ? [vals[0], vals[1], vals[2], vals[1]] : [0, 0, 0, 0]
  } else {
    const n = num(out.padding, 0)
    out.padding = [n, n, n, n]
  }
  out.width = Math.max(0, num(out.width, 0))
  out.height = Math.max(0, num(out.height, 0))
  out.background = str(out.background, '')
  out.draw = str(out.draw, '')
  out.borderColor = str(out.borderColor, '')
  out.borderWidth = Math.max(0, num(out.borderWidth, 0))
  out.borderPattern = Array.isArray(out.borderPattern) ? out.borderPattern.map((v: unknown) => Math.max(0, num(v, 0))) : []
  out.borderDashOffset = num(out.borderDashOffset, 0)
  out.cornerRadius = Math.max(0, num(out.cornerRadius, 0))
  out.shadowColor = str(out.shadowColor, '')
  out.shadowBlur = Math.max(0, num(out.shadowBlur, 6))
  out.shadowOffsetX = num(out.shadowOffsetX, 3)
  out.shadowOffsetY = num(out.shadowOffsetY, 3)
  return out
}

export function resolveRingConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): RingConfig {
  const wc = asRecord(widgetConfig)
  const hasRingConfig = wc.ringConfig && typeof wc.ringConfig === 'object' && !Array.isArray(wc.ringConfig)
  const chart = asRecord(wc.chartConfig)
  const raw = hasRingConfig ? asRecord(wc.ringConfig) : {}
  const base = createDefaultRingConfig()
  const legacyCenterX = !hasRingConfig && chart.centerX !== undefined ? num(chart.centerX, 50) / 100 : undefined
  const legacyCenterY = !hasRingConfig && chart.centerY !== undefined ? num(chart.centerY, 50) / 100 : undefined
  const legacyInner = !hasRingConfig && chart.innerRadius !== undefined ? num(chart.innerRadius, 0) / 100 : undefined
  const legacyOuter = !hasRingConfig && chart.outerRadius !== undefined ? num(chart.outerRadius, 1) > 1 ? num(chart.outerRadius, 1) / 100 : num(chart.outerRadius, 1) : undefined
  const rawHover = asRecord(raw.hoverStyle)
  const hoverStyle: RingRecord = {
    focus: bool(rawHover.focus, false),
    blurOpacity: Math.max(0, Math.min(1, num(rawHover.blurOpacity, 0.5))),
    cursor: str(rawHover.cursor, 'pointer') || 'pointer',
    itemStyle: rawHover.itemStyle && typeof rawHover.itemStyle === 'object' && !Array.isArray(rawHover.itemStyle) ? { ...asRecord(rawHover.itemStyle) } : {},
    labelStyle: rawHover.labelStyle && typeof rawHover.labelStyle === 'object' && !Array.isArray(rawHover.labelStyle) ? { ...asRecord(rawHover.labelStyle) } : {},
  }
  const rawValueOption = asRecord(raw.valueOption)
  const valueOption: RingRecord = {
    accessKey: str(rawValueOption.accessKey, 'value') || 'value',
    accessType: str(rawValueOption.accessType, 'a') || 'a',
    getValue: str(rawValueOption.getValue, ''),
  }
  const rawLoading = asRecord(raw.loadingStyle)
  const loadingStyle: RingRecord = createLoadingStyle(rawLoading, base.loadingStyle)
  const rawTransition = asRecord(raw.transition)
  const transition: RingRecord = {
    enabled: bool(rawTransition.enabled, true),
    duration: Math.max(0, num(rawTransition.duration, 500)),
    ...(rawTransition.frames !== undefined ? { frames: Math.max(0, num(rawTransition.frames, 0)) } : {}),
    easing: str(rawTransition.easing, ''),
  }
  return {
    ...base,
    colors: colorList(raw.colors ?? chart.colors, base.colors),
    borderColors: colorList(raw.borderColors ?? chart.borderColors, base.borderColors),
    loading: bool(raw.loading, false),
    loadingStyle,
    transition,
    valueOption,
    centerX: Math.max(0, num(raw.centerX ?? chart.centerX, legacyCenterX !== undefined ? legacyCenterX : base.centerX)),
    centerY: Math.max(0, num(raw.centerY ?? chart.centerY, legacyCenterY !== undefined ? legacyCenterY : base.centerY)),
    innerRadius: Math.max(0, num(raw.innerRadius ?? chart.innerRadius, legacyInner !== undefined ? legacyInner : base.innerRadius)),
    outerRadius: Math.max(0, num(raw.outerRadius ?? chart.outerRadius, legacyOuter !== undefined ? legacyOuter : base.outerRadius)),
    levelGap: Math.max(0, num(raw.levelGap ?? chart.ringLevelGap, base.levelGap)),
    maxValue: Math.max(0.0001, num(raw.maxValue ?? chart.ringMaxValue, base.maxValue)),
    clockwise: bool(raw.clockwise ?? chart.pieClockwise, base.clockwise),
    startAngle: num(raw.startAngle ?? chart.startAngle, base.startAngle),
    totalAngle: Math.max(0, num(raw.totalAngle ?? chart.pieTotalAngle, base.totalAngle)),
    minAngle: Math.max(0, num(raw.minAngle ?? chart.pieMinAngle, base.minAngle)),
    itemStyle: normalizeItemStyle(raw.itemStyle),
    labelStyle: normalizeLabelStyle(raw.labelStyle),
    valueLabelStyle: normalizeLabelStyle(raw.valueLabelStyle),
    hoverStyle,
    showRing: bool(raw.showRing ?? chart.pieShowRing, base.showRing),
    ringBackground: str(raw.ringBackground ?? chart.pieRingBgColor, base.ringBackground) || base.ringBackground,
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipFormatter: str(raw.toolTipFormatter, ''),
    getToolTipFormatter: str(raw.getToolTipFormatter, ''),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    draw: str(raw.draw, ''),
    handleEvent: str(raw.handleEvent, ''),
  }
}

export interface RingItemData {
  index: number
  name: string
  value: number
  maxValue: number
  visible: boolean
  color: string
  borderColor: string
  itemStyle: RingRecord
  labelStyle: RingRecord
  valueLabelStyle: RingRecord
  hoverStyle: RingRecord
}

export interface RingLayer extends RingItemData {
  startAngle: number
  endAngle: number
  angle: number
  clockwise: boolean
  cx: number
  cy: number
  r0: number
  r: number
  midAngle: number
}

function resolveRingValue(item: RingRecord, config: RingConfig, index: number, node: Node2D): number {
  const opt = asRecord(config.valueOption)
  const key = str(opt.accessKey, 'value') || 'value'
  const accessType = str(opt.accessType, 'a') || 'a'
  const source = accessType === 's' ? asRecord(item.itemStyle) : item
  const rawValue = key in source ? source[key] : item.value
  if (str(opt.getValue, '').trim()) {
    const custom = callListFunction(str(opt.getValue), ['info', 'data', 'view'], [
      { name: str(item.name ?? item.displayName, String(index + 1)), value: num(rawValue, 0), index, data: item },
      item,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null && Number.isFinite(Number(custom))) return Number(custom)
  }
  return num(rawValue, 0)
}

export function getRingItems(node: Node2D, config: RingConfig): RingItemData[] {
  const raw = node.chartData?.pieItems
  const source = Array.isArray(raw) ? raw : RING_DEFAULT_ITEMS
  const result: RingItemData[] = []
  source.forEach((entry, index) => {
    const item = asRecord(entry)
    if (item.visible === false) return
    const value = resolveRingValue(item, config, index, node)
    const color = str(item.color, '') || config.colors[index % config.colors.length] || '#38bdf8'
    const borderColor = str(item.borderColor, '') || config.borderColors[index % config.borderColors.length] || '#ffffff'
    result.push({
      index,
      name: str(item.name ?? item.displayName, `${index + 1}`) || `${index + 1}`,
      value,
      maxValue: num(item.maxValue, 0) > 0 ? num(item.maxValue, 0) : config.maxValue,
      visible: true,
      color,
      borderColor,
      itemStyle: normalizeItemStyle(item.itemStyle, config.itemStyle),
      labelStyle: normalizeLabelStyle(item.labelStyle, config.labelStyle),
      valueLabelStyle: normalizeLabelStyle(item.valueLabelStyle, config.valueLabelStyle),
      hoverStyle: asRecord(item.hoverStyle),
    })
  })
  return result
}

function scaleLength(value: unknown, base: number, fallback: number, isRadius = false): number {
  if (typeof value === 'string' && value.trim()) {
    const raw = value.trim()
    if (raw.endsWith('%')) return (parseFloat(raw) / 100) * base
    const n = Number(raw)
    return Number.isFinite(n) ? n : fallback
  }
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  if (isRadius && n <= 1) return n * base
  return n
}

function normalizeDeg(value: unknown, fallback: number): number {
  if (typeof value === 'string' && value.trim()) {
    const raw = value.trim()
    if (raw.endsWith('%')) return (parseFloat(raw) / 100) * 360
  }
  return num(value, fallback)
}

export function resolveRingLayout(node: Node2D, config: RingConfig) {
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const items = getRingItems(node, config)
  const minSide = Math.min(w, h)
  const cx = scaleLength(config.centerX, w, w * 0.5, true)
  const cy = scaleLength(config.centerY, h, h * 0.5, true)
  const outerR = Math.max(0, scaleLength(config.outerRadius, minSide / 2, minSide / 2, true))
  const innerR = Math.max(0, scaleLength(config.innerRadius, minSide / 2, 0, true))
  const totalAngleRad = (Math.max(0, Math.min(360, normalizeDeg(config.totalAngle, 360))) * Math.PI) / 180
  const minAngleRad = (Math.max(0, normalizeDeg(config.minAngle, 0)) * Math.PI) / 180
  const startRad = (-normalizeDeg(config.startAngle, 90) * Math.PI) / 180
  const count = Math.max(1, items.length)
  const thickness = (outerR - innerR) / count
  const layers: RingLayer[] = items.map((item, index) => {
    const maxValue = item.maxValue > 0 ? item.maxValue : config.maxValue > 0 ? config.maxValue : 100
    const rawRatio = maxValue > 0 ? Math.max(0, item.value) / maxValue : 0
    let angle = Math.min(totalAngleRad, rawRatio * totalAngleRad)
    if (angle < minAngleRad) angle = Math.min(totalAngleRad, minAngleRad)
    if (!Number.isFinite(angle) || angle < 0) angle = 0
    const rawR0 = innerR + thickness * index
    const r = rawR0 + thickness
    const gap = Math.max(0, Math.min(config.levelGap, r - rawR0))
    let r0 = rawR0 + gap
    if (Math.abs(r0 - r) < 1e-6) r0 = Math.max(0, r - 1)
    const startAngle = startRad
    const endAngle = startRad + (config.clockwise ? angle : -angle)
    return {
      ...item,
      maxValue,
      color: item.color,
      borderColor: item.borderColor,
      startAngle,
      endAngle,
      angle,
      clockwise: config.clockwise,
      cx,
      cy,
      r0,
      r,
      midAngle: startRad + (config.clockwise ? 1 : -1) * (angle / 2),
    }
  })
  return { config, items, layers, cx, cy, innerR, outerR, thickness, totalAngleRad, startRad }
}

export function ringPointInLayer(x: number, y: number, layer: RingLayer): boolean {
  const dx = x - layer.cx
  const dy = y - layer.cy
  const dist = Math.hypot(dx, dy)
  if (dist < layer.r0 || dist > layer.r) return false
  if (layer.angle <= 0.0001) return false
  const full = Math.abs(layer.angle) >= Math.PI * 2 - 1e-4
  if (full) return true
  const start = Math.atan2(Math.sin(layer.startAngle), Math.cos(layer.startAngle))
  const end = Math.atan2(Math.sin(layer.endAngle), Math.cos(layer.endAngle))
  let a = Math.atan2(dy, dx)
  if (layer.clockwise) {
    while (a < start) a += Math.PI * 2
    while (a > start + Math.PI * 2) a -= Math.PI * 2
    let e = end
    while (e < start) e += Math.PI * 2
    return a >= start && a <= e + 1e-6
  }
  while (a > start) a -= Math.PI * 2
  while (a < start - Math.PI * 2) a += Math.PI * 2
  let e = end
  while (e > start) e -= Math.PI * 2
  return a <= start && a >= e - 1e-6
}
