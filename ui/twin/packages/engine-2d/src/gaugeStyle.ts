import type { Node2D } from '@twin-studio/schema'

export type GaugeRecord = Record<string, any>
function asRecord(v: unknown): GaugeRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as GaugeRecord) : {} }
function num(v: unknown, f: number): number { const n = Number(v); return Number.isFinite(n) ? n : f }
function bool(v: unknown, f: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return f
}
function str(v: unknown, f = ''): string { return typeof v === 'string' ? v : f }
function merge(base: GaugeRecord, raw: unknown): GaugeRecord { return { ...base, ...asRecord(raw) } }
function arr(v: unknown, fallback: GaugeRecord[]): GaugeRecord[] {
  return Array.isArray(v) ? v.map((item) => asRecord(item)) : fallback.map((item) => ({ ...item }))
}

export interface GaugeConfig {
  [key: string]: unknown
  value: number
  min: number
  max: number
  startAngle: number
  endAngle: number
  ticks: GaugeRecord[]
  iconTicks: GaugeRecord[]
  labels: GaugeRecord[]
  lines: GaugeRecord[]
  clockwise: boolean
  transition: GaugeRecord
  pointerVisible: boolean
  pointerIcon: string
  pointerWidth: number
  pointerHeight: number
  pointerOffsetX: number
  pointerOffsetY: number
  pointerColor: string
  drawPointer: string
  valueLineVisible: boolean
  valueLineRadius: number
  valueLineWidth: number
  valueLineCap: string
  valueLineColor: string
  gradientAlongShape: boolean
}

const DEFAULT_TICKS: GaugeRecord[] = [
  { position: 'inside', radius: 0.85, length: 7, width: 1, interval: 2, color: 'rgb(20,62,179)', getColor: '' },
]

const DEFAULT_LABELS: GaugeRecord[] = [
  { radius: 0.65, font: '12px arial, sans-serif', color: 'rgb(121,165,209)', interval: 10, formatter: '', getFormatter: '', getColor: '' },
]

const DEFAULT_LINES: GaugeRecord[] = [
  { radius: 1, width: 8, cap: 'round', color: 'rgb(66,117,255)', splitValues: [], splitColors: [], fitValueColor: false, gradientAlongShape: true },
]

const DEFAULT_TRANSITION: GaugeRecord = {
  enabled: true,
  duration: 500,
  frames: 0,
  easing: '',
}

export function createDefaultGaugeConfig(): GaugeConfig {
  return {
    value: 30,
    min: 0,
    max: 100,
    startAngle: -210,
    endAngle: 30,
    ticks: DEFAULT_TICKS.map((item) => ({ ...item })),
    iconTicks: [],
    labels: DEFAULT_LABELS.map((item) => ({ ...item })),
    lines: DEFAULT_LINES.map((item) => ({ ...item, splitValues: [], splitColors: [] })),
    clockwise: true,
    transition: { ...DEFAULT_TRANSITION },
    pointerVisible: true,
    pointerIcon: 'drawing.gauge_pointer',
    pointerWidth: 80,
    pointerHeight: 20,
    pointerOffsetX: -8,
    pointerOffsetY: 0,
    pointerColor: 'rgb(105,193,242)',
    drawPointer: '',
    valueLineVisible: true,
    valueLineRadius: 1,
    valueLineWidth: 8,
    valueLineCap: 'round',
    valueLineColor: 'rgb(98,245,242)',
    gradientAlongShape: true,
  }
}

export function resolveGaugeConfig(widgetConfig: Record<string, any> | undefined, node?: Node2D): GaugeConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.gaugeConfig && typeof wc.gaugeConfig === 'object' ? asRecord(wc.gaugeConfig) : wc
  const chart = asRecord(wc.chartConfig)
  const base = createDefaultGaugeConfig()
  const nodeValue = node && typeof node.value === 'number' && Number.isFinite(node.value) ? node.value : undefined
  const nodeMin = node && typeof node.minValue === 'number' && Number.isFinite(node.minValue) ? node.minValue : undefined
  const nodeMax = node && typeof node.maxValue === 'number' && Number.isFinite(node.maxValue) ? node.maxValue : undefined
  const transitionRaw = asRecord(raw.transition)
  const normalizeTicks = (list: unknown): GaugeRecord[] => arr(list, base.ticks).map((item) => ({
    ...item,
    position: item.position === 'outside' ? 'outside' : 'inside',
    radius: Math.max(0, num(item.radius, 0.85)),
    length: Math.max(0, num(item.length, 7)),
    width: Math.max(0, num(item.width, 1)),
    interval: Math.max(0.0001, num(item.interval, 2)),
    color: str(item.color, 'rgb(20,62,179)'),
    getColor: str(item.getColor, ''),
  }))
  const normalizeLabels = (list: unknown): GaugeRecord[] => arr(list, base.labels).map((item) => ({
    ...item,
    radius: Math.max(0, num(item.radius, 0.65)),
    font: str(item.font, '12px arial, sans-serif'),
    color: str(item.color, 'rgb(121,165,209)'),
    interval: Math.max(0.0001, num(item.interval, 10)),
    formatter: str(item.formatter, ''),
    getFormatter: str(item.getFormatter, ''),
    getColor: str(item.getColor, ''),
  }))
  const normalizeLines = (list: unknown): GaugeRecord[] => arr(list, base.lines).map((item) => ({
    ...item,
    radius: Math.max(0, num(item.radius, 1)),
    width: Math.max(0, num(item.width, 8)),
    cap: str(item.cap, 'round'),
    color: str(item.color, 'rgb(66,117,255)'),
    splitValues: Array.isArray(item.splitValues) ? item.splitValues.map((v: unknown) => num(v, 0)) : [],
    splitColors: Array.isArray(item.splitColors) ? item.splitColors.map((v: unknown) => str(v, '')) : [],
    fitValueColor: bool(item.fitValueColor, false),
    gradientAlongShape: bool(item.gradientAlongShape, true),
  }))
  const normalizeIconTicks = (list: unknown): GaugeRecord[] => (Array.isArray(list) ? list.map((entry) => {
    const item = asRecord(entry)
    return {
      ...item,
      radius: Math.max(0, num(item.radius, 0.8)),
      interval: Math.max(0.0001, num(item.interval, 10)),
      width: Math.max(0, num(item.width, 16)),
      height: Math.max(0, num(item.height, 16)),
      icon: str(item.icon, ''),
      iconColor: str(item.iconColor, ''),
      autoRotate: bool(item.autoRotate, true),
    }
  }) : [])
  return {
    value: Math.max(nodeMin ?? base.min, Math.min(nodeMax ?? base.max, nodeValue ?? num(raw.value, base.value))),
    min: nodeMin ?? num(raw.min, base.min),
    max: Math.max((nodeMin ?? num(raw.min, base.min)) + 1, nodeMax ?? num(raw.max, base.max)),
    startAngle: num(raw.startAngle, num(chart.startAngle, base.startAngle)),
    endAngle: num(raw.endAngle, num(chart.endAngle, base.endAngle)),
    ticks: raw.ticks !== undefined ? normalizeTicks(raw.ticks) : (chart.gaugeTicks !== undefined ? normalizeTicks(chart.gaugeTicks) : base.ticks.map((item) => ({ ...item }))),
    iconTicks: raw.iconTicks !== undefined ? normalizeIconTicks(raw.iconTicks) : (chart.gaugeIconTicks !== undefined ? normalizeIconTicks(chart.gaugeIconTicks) : []),
    labels: raw.labels !== undefined ? normalizeLabels(raw.labels) : (chart.gaugeLabels !== undefined ? normalizeLabels(chart.gaugeLabels) : base.labels.map((item) => ({ ...item }))),
    lines: raw.lines !== undefined ? normalizeLines(raw.lines) : (chart.gaugeLines !== undefined ? normalizeLines(chart.gaugeLines) : base.lines.map((item) => ({ ...item, splitValues: [], splitColors: [] }))),
    clockwise: bool(raw.clockwise ?? chart.gaugeClockwise, base.clockwise),
    transition: {
      ...merge(base.transition, transitionRaw),
      enabled: bool(transitionRaw.enabled, bool(base.transition.enabled, true)),
      duration: Math.max(0, num(transitionRaw.duration, num(base.transition.duration, 500))),
      frames: Math.max(0, num(transitionRaw.frames, num(base.transition.frames, 0))),
      easing: str(transitionRaw.easing, str(base.transition.easing, '')),
    },
    pointerVisible: bool(raw.pointerVisible ?? chart.gaugeShowPointer, base.pointerVisible),
    pointerIcon: str(raw.pointerIcon, base.pointerIcon),
    pointerWidth: Math.max(1, num(raw.pointerWidth, base.pointerWidth)),
    pointerHeight: Math.max(1, num(raw.pointerHeight, base.pointerHeight)),
    pointerOffsetX: num(raw.pointerOffsetX, base.pointerOffsetX),
    pointerOffsetY: num(raw.pointerOffsetY, base.pointerOffsetY),
    pointerColor: str(raw.pointerColor ?? chart.gaugePointerColor, base.pointerColor),
    drawPointer: str(raw.drawPointer, base.drawPointer),
    valueLineVisible: bool(raw.valueLineVisible ?? chart.gaugeValueLineVisible, base.valueLineVisible),
    valueLineRadius: Math.max(0, num(raw.valueLineRadius ?? (chart.gaugeValueLineRadius !== undefined ? Number(chart.gaugeValueLineRadius) / 100 : undefined), base.valueLineRadius)),
    valueLineWidth: Math.max(0, num(raw.valueLineWidth ?? chart.gaugeValueLineWidth, base.valueLineWidth)),
    valueLineCap: str(raw.valueLineCap ?? chart.gaugeValueLineCap, base.valueLineCap),
    valueLineColor: str(raw.valueLineColor ?? chart.gaugeValueLineColor, base.valueLineColor),
    gradientAlongShape: bool(raw.gradientAlongShape, base.gradientAlongShape),
  }
}

export interface GaugeValues {
  value: number
  min: number
  max: number
  ratio: number
  valueAngle: number
  startAngle: number
  endAngle: number
  sweepAngle: number
}

export function resolveGaugeValues(node: Node2D, displayValue?: number): GaugeValues {
  const config = resolveGaugeConfig(node.widgetConfig ?? {}, node)
  const span = Math.max(0.0001, config.max - config.min)
  const value =
    displayValue !== undefined && Number.isFinite(displayValue)
      ? Math.max(config.min, Math.min(config.max, displayValue))
      : config.value
  const ratio = Math.max(0, Math.min(1, (value - config.min) / span))
  const sweepAngle = config.endAngle - config.startAngle
  const valueAngle = config.clockwise ? config.startAngle + sweepAngle * ratio : config.endAngle - sweepAngle * ratio
  return { value, min: config.min, max: config.max, ratio, valueAngle, startAngle: config.startAngle, endAngle: config.endAngle, sweepAngle }
}
