import type { Node2D } from '@twin-studio/schema'
import { callListFunction } from './listStyle'
import { DEFAULT_LOADING_STYLE, createLoadingStyle } from './loadingStyle'

export type RadarRecord = Record<string, any>

function asRecord(v: unknown): RadarRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as RadarRecord) : {}
}
export function asRecordForRadar(v: unknown): RadarRecord {
  return asRecord(v)
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function clamp01(v: unknown, fallback: number): number {
  return Math.max(0, Math.min(1, num(v, fallback)))
}
function dashPattern(v: unknown): number[] {
  if (Array.isArray(v)) return v.map((x) => Math.max(0, num(x, 0))).filter((x) => x > 0)
  if (typeof v === 'string' && v.trim()) return v.split(/[,\s]+/).map((x) => Math.max(0, Number(x) || 0)).filter((x) => x > 0)
  return []
}
function cornerArray(v: unknown, fallback: number[]): number[] {
  if (Array.isArray(v)) {
    const vals = v.map((x) => Math.max(0, num(x, 0)))
    if (vals.length >= 4) return vals.slice(0, 4)
    if (vals.length === 1) return [vals[0]!, vals[0]!, vals[0]!, vals[0]!]
    if (vals.length === 2) return [vals[0]!, vals[1]!, vals[0]!, vals[1]!]
    if (vals.length === 3) return [vals[0]!, vals[1]!, vals[2]!, vals[1]!]
  }
  const n = Math.max(0, num(v, 0))
  return n > 0 ? [n, n, n, n] : [...fallback]
}

export const RADAR_DEFAULT_COLORS = [
  'rgb(105,193,242)',
  'rgb(20,62,179)',
  'rgb(0,153,255)',
  'rgb(119,110,255)',
  'rgb(104,212,143)',
  'rgb(255,145,145)',
  'rgb(255,201,211)',
  'rgb(255,179,79)',
  'rgb(255,208,69)',
]

export const RADAR_DEFAULT_AREA_FILL_COLORS: unknown[] = [
  ['radial', 0.5, 0.5, 0.5, 0.33913, 'rgba(43,132,255,0.00)', 1, 'rgb(69,233,255)'],
  ['radial', 0.5, 0.5, 0.5, 0, 'rgba(70,127,250,0.00)', 1, 'rgb(46,150,255)'],
]

export const RADAR_DEFAULT_INDICATORS = ['item1', 'item2', 'item3', 'item4', 'item5', 'item6'].map((name) => ({ name }))

export const RADAR_DEFAULT_SERIES = [
  { name: 'series1', item: ['item1', 'item2', 'item3', 'item4', 'item5', 'item6'], value: [9, 8, 5, 7, 5, 6] },
  { name: 'series2', item: ['item1', 'item2', 'item3', 'item4', 'item5', 'item6'], value: [7, 4, 3, 5, 5, 7] },
]

export const DEFAULT_RADAR_LINE_STYLE: RadarRecord = {
  color: '',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'round',
  join: 'round',
}

export const DEFAULT_RADAR_SYMBOL_STYLE: RadarRecord = {
  icon: '',
  color: '',
  width: 5,
  height: 5,
  offset: 0,
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

export const DEFAULT_RADAR_AREA_STYLE: RadarRecord = {
  visible: true,
  color: '',
  opacity: 0.5,
}

export const DEFAULT_RADAR_LABEL_STYLE: RadarRecord = {
  visible: true,
  relativeToName: false,
  position: 'top',
  distance: 5,
  align: '',
  vAlign: '',
  offset: 0,
  rotate: 0,
  color: 'rgb(130,147,255)',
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

export const DEFAULT_RADAR_AXIS_NAME: RadarRecord = {
  visible: true,
  color: 'rgb(121,165,209)',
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

export const DEFAULT_RADAR_AXIS_LABEL: RadarRecord = {
  visible: false,
  gapToLine: 8,
  align: '',
  vAlign: '',
  rotate: 0,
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
  minLabelVisible: true,
  maxLabelVisible: true,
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

export const DEFAULT_RADAR_AXIS_LINE: RadarRecord = {
  visible: true,
  color: 'rgba(86,96,214,0.50)',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'round',
  join: 'round',
  innerSymbol: 'none',
  innerSymbolWidth: 10,
  innerSymbolHeight: 15,
  innerSymbolOffset: 0,
  outerSymbol: 'none',
  outerSymbolWidth: 10,
  outerSymbolHeight: 15,
  outerSymbolOffset: 0,
}

export const DEFAULT_RADAR_AXIS_TICK: RadarRecord = {
  visible: false,
  length: 5,
  color: 'rgba(86,96,214,0.50)',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'round',
  join: 'round',
}

export const DEFAULT_RADAR_SPLIT_LINE: RadarRecord = {
  visible: true,
  color: 'rgba(145,175,255,0.30)',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'round',
  join: 'round',
}

export const DEFAULT_RADAR_SPLIT_AREA: RadarRecord = {
  visible: true,
  color: ['rgba(212,225,255,0.05)', 'rgba(176,209,255,0.10)'],
}

export const DEFAULT_RADAR_HOVER_STYLE: RadarRecord = {
  cursor: 'pointer',
  lineStyle: {},
  symbolStyle: {},
  areaStyle: { opacity: 0.7 },
  labelStyle: {},
}

export const DEFAULT_RADAR_LEGEND_LABEL: RadarRecord = {
  color: '',
  font: '14px arial, sans-serif',
  lineHeight: 0,
  percentPrecision: 2,
  formatter: '',
  getFormatter: '',
  overflow: 'clip',
  ellipsis: '...',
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
}

export const DEFAULT_RADAR_LEGEND_ICON: RadarRecord = {
  orientation: 'left',
  gap: 10,
  icon: '',
  iconBlend: true,
  width: 12,
  height: 12,
  offsetX: 0,
  offsetY: 0,
  cornerRadius: [2, 2, 2, 2],
  draw: '',
}

export const DEFAULT_RADAR_LEGEND_SCROLLBAR: RadarRecord = {
  scrollbarColor: '#0097f7',
  scrollbarGap: 0,
  scrollbarWidth: 5,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 0,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0],
  trackStyle: { color: '', cornerRadius: [0, 0, 0, 0], extendSize: 0 },
  autoScrollStyle: {
    direction: '',
    step: 1,
    pauseWhenHover: true,
    animationType: 'loop',
    walkDistance: 20,
    pauseDuration: 1000,
  },
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
}

export const DEFAULT_RADAR_LEGEND_STYLE: RadarRecord = {
  visible: false,
  orientation: 'top',
  boxDirection: 'left-top',
  autoSize: false,
  visibleToggleEnabled: true,
  size: 24,
  align: 'center',
  vAlign: 'middle',
  hGap: 20,
  vGap: 5,
  padding: [2, 2, 2, 2],
  labelStyle: clone(DEFAULT_RADAR_LEGEND_LABEL),
  itemStyle: { padding: [], backgroundImage: '' },
  iconStyle: clone(DEFAULT_RADAR_LEGEND_ICON),
  hoverStyle: { labelColor: '' },
  invisibleStyle: { labelColor: 'rgb(207,207,207)', iconColor: 'rgb(207,207,207)' },
  scrollbarStyle: clone(DEFAULT_RADAR_LEGEND_SCROLLBAR),
  toolTipEnabled: true,
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  getItemSize: '',
  handleEvent: '',
}

export const DEFAULT_RADAR_TOOLTIP_LABEL_STYLE: RadarRecord = {
  color: 'rgb(232,242,255)',
  font: '14px arial, sans-serif',
  labelValueGap: 6,
  useSeriesColor: false,
  titleColor: '',
  titleFont: '14px arial, sans-serif',
  titleFormatter: '',
  titleAlign: 'center',
  nameColor: '',
  nameFont: '',
  colonVisible: true,
  nameFormatter: '',
  getNameFormatter: '',
  valueUseSeriesColor: false,
  valueColor: '',
  valueFont: '',
  valueFormatter: '',
  getValueFormatter: '',
  getValueColor: '',
  unitUseSeriesColor: false,
  unitColor: '',
  unitFont: '',
  unitAlign: 'right',
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

export const DEFAULT_RADAR_TOOLTIP_ICON_STYLE: RadarRecord = {
  width: 6,
  height: 6,
  offsetX: 0,
  offsetY: 0,
  cornerRadius: [2, 2, 2, 2],
  gap: 4,
  backgroundVisible: true,
  borderWidth: 0,
  borderColorBrightness: 40,
  icon: '',
  iconBlend: true,
  getIcon: '',
}

export const DEFAULT_RADAR_TOOLTIP_BORDER_STYLE: RadarRecord = {
  color: 'rgb(70,104,179)',
  width: 0.8,
  pattern: [],
  dashOffset: 0,
  cap: 'butt',
  join: 'round',
  cornerRadius: [2, 2, 2, 2],
}

export const DEFAULT_RADAR_TOOLTIP_OPTION: RadarRecord = {
  background: 'rgba(0,85,204,0.70)',
  backgroundImage: '',
  titleVisible: true,
  titleBackground: 'rgb(0,85,204)',
  hPadding: 8,
  vPadding: 0,
  titleHeight: 20,
  itemHeight: 20,
  vGap: 0,
  labelStyle: clone(DEFAULT_RADAR_TOOLTIP_LABEL_STYLE),
  iconStyle: clone(DEFAULT_RADAR_TOOLTIP_ICON_STYLE),
  borderStyle: clone(DEFAULT_RADAR_TOOLTIP_BORDER_STYLE),
  getOption: '',
}

export const DEFAULT_RADAR_LOADING_STYLE: RadarRecord = DEFAULT_LOADING_STYLE

export const DEFAULT_RADAR_TRANSITION: RadarRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const DEFAULT_RADAR_VALUE_OPTION: RadarRecord = {
  accessKey: 'value',
  accessType: 'a',
  getValue: '',
}

export interface RadarIndicator {
  index: number
  name: string
  unit: string
  min?: number
  max?: number
  color: string
}

export interface RadarSeries {
  index: number
  name: string
  tag: string
  visible: boolean
  item: string[]
  value: number[]
  lineStyle: RadarRecord
  symbolStyle: RadarRecord
  areaStyle: RadarRecord
  labelStyle: RadarRecord
  hoverStyle: RadarRecord
  icon: string
  iconWidth: number
  iconHeight: number
  legendVisible: boolean
  raw: RadarRecord
}

export interface RadarScale {
  min: number
  max: number
  interval: number
  ticks: number[]
}

export interface RadarAxisGeometry {
  indicator: RadarIndicator
  index: number
  angle: number
  scale: RadarScale
}

export interface RadarSeriesPoint {
  index: number
  indicatorIndex: number
  value: number
  missing: boolean
  angle: number
  radius: number
  x: number
  y: number
  color: string
}

export interface RadarSeriesGeometry {
  series: RadarSeries
  points: RadarSeriesPoint[]
  color: string
}

export interface RadarConfig {
  [key: string]: unknown
  colors: string[]
  areaFillColors: unknown[]
  loading: boolean
  loadingStyle: RadarRecord
  transition: RadarRecord
  valueOption: RadarRecord
  lineStyle: RadarRecord
  symbolStyle: RadarRecord
  areaStyle: RadarRecord
  labelStyle: RadarRecord
  hoverStyle: RadarRecord
  legendStyle: RadarRecord
  centerX: number
  centerY: number
  innerRadius: number
  outerRadius: number
  clockwise: boolean
  startAngle: number
  splitNumber: number
  isCrossZero: boolean
  isCircle: boolean
  indicator: RadarIndicator[]
  nameGap: number
  axisName: RadarRecord
  axisLabel: RadarRecord
  axisLine: RadarRecord
  axisTick: RadarRecord
  splitLine: RadarRecord
  splitArea: RadarRecord
  toolTipEnabled: boolean
  toolTipOption: RadarRecord
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  handleEvent: string
}

function normalizeLineStyle(raw: unknown, base: RadarRecord = DEFAULT_RADAR_LINE_STYLE): RadarRecord {
  const r = asRecord(raw)
  const out = { ...base, ...r }
  out.color = str(out.color, str(base.color, ''))
  out.width = Math.max(0, num(out.width, num(base.width, 1)))
  out.pattern = dashPattern(out.pattern ?? base.pattern)
  out.dashOffset = num(out.dashOffset, num(base.dashOffset, 0))
  out.cap = ['butt', 'round', 'square'].includes(String(out.cap)) ? out.cap : str(base.cap, 'round')
  out.join = ['miter', 'round', 'bevel'].includes(String(out.join)) ? out.join : str(base.join, 'round')
  return out
}

function normalizeSymbolStyle(raw: unknown, base: RadarRecord = DEFAULT_RADAR_SYMBOL_STYLE): RadarRecord {
  const r = asRecord(raw)
  const out = { ...base, ...r }
  out.icon = str(out.icon, str(base.icon, ''))
  out.color = str(out.color, str(base.color, ''))
  out.width = Math.max(0, num(out.width, num(base.width, 5)))
  out.height = Math.max(0, num(out.height, num(base.height, 5)))
  out.offset = num(out.offset, num(base.offset, 0))
  out.shadowColor = str(out.shadowColor, str(base.shadowColor, ''))
  out.shadowBlur = Math.max(0, num(out.shadowBlur, num(base.shadowBlur, 6)))
  out.shadowOffsetX = num(out.shadowOffsetX, num(base.shadowOffsetX, 3))
  out.shadowOffsetY = num(out.shadowOffsetY, num(base.shadowOffsetY, 3))
  return out
}

function normalizeAreaStyle(raw: unknown, base: RadarRecord = DEFAULT_RADAR_AREA_STYLE): RadarRecord {
  const r = asRecord(raw)
  const out = { ...base, ...r }
  out.visible = bool(out.visible, bool(base.visible, true))
  out.color = out.color ?? base.color ?? ''
  out.opacity = clamp01(out.opacity, num(base.opacity, 0.5))
  return out
}

function normalizeLabelStyle(raw: unknown, base: RadarRecord, variant: 'label' | 'axisName' | 'axisLabel'): RadarRecord {
  const r = asRecord(raw)
  const out = { ...clone(base), ...r }
  out.visible = bool(out.visible, bool(base.visible, false))
  out.color = str(out.color, str(base.color, ''))
  out.font = str(out.font, str(base.font, '14px arial, sans-serif'))
  out.lineHeight = Math.max(0, num(out.lineHeight, 0))
  out.overflow = ['clip', 'ellipsis', 'break', 'breakWord'].includes(String(out.overflow)) ? out.overflow : 'clip'
  out.ellipsis = str(out.ellipsis, '...')
  out.formatter = str(out.formatter, '')
  out.getFormatter = str(out.getFormatter, '')
  out.rich = Array.isArray(out.rich) ? out.rich : []
  out.padding = cornerArray(out.padding, [0, 0, 0, 0])
  out.width = Math.max(0, num(out.width, 0))
  out.height = Math.max(0, num(out.height, 0))
  out.background = str(out.background, '')
  out.draw = str(out.draw, '')
  out.borderColor = str(out.borderColor, '')
  out.borderWidth = Math.max(0, num(out.borderWidth, 0))
  out.borderPattern = dashPattern(out.borderPattern)
  out.borderDashOffset = num(out.borderDashOffset, 0)
  out.cornerRadius = Math.max(0, num(out.cornerRadius, 0))
  out.shadowColor = str(out.shadowColor, '')
  out.shadowBlur = Math.max(0, num(out.shadowBlur, 6))
  out.shadowOffsetX = num(out.shadowOffsetX, 3)
  out.shadowOffsetY = num(out.shadowOffsetY, 3)
  if (variant === 'label') {
    out.relativeToName = bool(out.relativeToName, false)
    out.position = ['top', 'right', 'bottom', 'left', 'inside'].includes(String(out.position)) ? out.position : 'top'
    out.distance = num(out.distance, 5)
    out.align = ['left', 'center', 'right'].includes(String(out.align)) ? out.align : ''
    out.vAlign = ['top', 'middle', 'bottom'].includes(String(out.vAlign)) ? out.vAlign : ''
    out.offset = num(out.offset, 0)
    out.rotate = num(out.rotate, 0)
  } else if (variant === 'axisLabel') {
    out.gapToLine = num(out.gapToLine, 8)
    out.align = ['left', 'center', 'right'].includes(String(out.align)) ? out.align : ''
    out.vAlign = ['top', 'middle', 'bottom'].includes(String(out.vAlign)) ? out.vAlign : ''
    out.rotate = num(out.rotate, 0)
    out.minLabelVisible = bool(out.minLabelVisible, true)
    out.maxLabelVisible = bool(out.maxLabelVisible, true)
  }
  return out
}

function normalizeLegendLabel(raw: unknown, base: RadarRecord = DEFAULT_RADAR_LEGEND_LABEL): RadarRecord {
  const r = asRecord(raw)
  const out = { ...clone(base), ...r }
  out.color = str(out.color, '')
  out.font = str(out.font, '14px arial, sans-serif')
  out.lineHeight = Math.max(0, num(out.lineHeight, 0))
  out.percentPrecision = Math.max(0, num(out.percentPrecision, 2))
  out.formatter = str(out.formatter, '')
  out.getFormatter = str(out.getFormatter, '')
  out.overflow = ['clip', 'ellipsis', 'break', 'breakWord'].includes(String(out.overflow)) ? out.overflow : 'clip'
  out.ellipsis = str(out.ellipsis, '...')
  out.rich = Array.isArray(out.rich) ? out.rich : []
  out.padding = cornerArray(out.padding, [0, 0, 0, 0])
  out.width = Math.max(0, num(out.width, 0))
  out.height = Math.max(0, num(out.height, 0))
  out.background = str(out.background, '')
  out.draw = str(out.draw, '')
  out.borderColor = str(out.borderColor, '')
  out.borderWidth = Math.max(0, num(out.borderWidth, 0))
  out.borderPattern = dashPattern(out.borderPattern)
  out.borderDashOffset = num(out.borderDashOffset, 0)
  out.cornerRadius = Math.max(0, num(out.cornerRadius, 0))
  return out
}

function normalizeLegendIcon(raw: unknown): RadarRecord {
  const r = asRecord(raw)
  return {
    ...clone(DEFAULT_RADAR_LEGEND_ICON),
    ...r,
    orientation: ['left', 'right', 'top', 'bottom'].includes(String(r.orientation)) ? r.orientation : 'left',
    gap: num(r.gap, 10),
    icon: str(r.icon, ''),
    iconBlend: bool(r.iconBlend, true),
    width: Math.max(0, num(r.width, 12)),
    height: Math.max(0, num(r.height, 12)),
    offsetX: num(r.offsetX, 0),
    offsetY: num(r.offsetY, 0),
    cornerRadius: cornerArray(r.cornerRadius, [2, 2, 2, 2]),
    draw: str(r.draw, ''),
  }
}

function normalizeLegendScrollbar(raw: unknown): RadarRecord {
  const r = asRecord(raw)
  const track = asRecord(r.trackStyle)
  const auto = asRecord(r.autoScrollStyle)
  return {
    ...clone(DEFAULT_RADAR_LEGEND_SCROLLBAR),
    ...r,
    scrollbarColor: str(r.scrollbarColor, '#0097f7'),
    scrollbarGap: Math.max(0, num(r.scrollbarGap, 0)),
    scrollbarWidth: Math.max(0, num(r.scrollbarWidth, 5)),
    scrollbarWidthAbsolute: bool(r.scrollbarWidthAbsolute, false),
    scrollbarInteractiveSize: Math.max(0, num(r.scrollbarInteractiveSize, 0)),
    scrollSpeed: Math.max(0, num(r.scrollSpeed, 1)),
    padding: cornerArray(r.padding, [0, 0, 0, 0]),
    trackStyle: {
      ...clone(DEFAULT_RADAR_LEGEND_SCROLLBAR.trackStyle),
      ...track,
      color: str(track.color, ''),
      cornerRadius: cornerArray(track.cornerRadius, [0, 0, 0, 0]),
      extendSize: num(track.extendSize, 0),
    },
    autoScrollStyle: {
      ...clone(DEFAULT_RADAR_LEGEND_SCROLLBAR.autoScrollStyle),
      ...auto,
      direction: str(auto.direction, ''),
      step: num(auto.step, 1),
      pauseWhenHover: bool(auto.pauseWhenHover, true),
      animationType: str(auto.animationType, 'loop'),
      walkDistance: num(auto.walkDistance, 20),
      pauseDuration: num(auto.pauseDuration, 1000),
    },
    scrollable: bool(r.scrollable, true),
    pannable: bool(r.pannable, true),
    autoHideScrollbar: bool(r.autoHideScrollbar, false),
    momentumScroll: bool(r.momentumScroll, true),
    stopPropagation: bool(r.stopPropagation, false),
  }
}

function normalizeLegendStyle(raw: unknown): RadarRecord {
  const r = asRecord(raw)
  const base = DEFAULT_RADAR_LEGEND_STYLE
  const orientation = ['top', 'right', 'bottom', 'left'].includes(String(r.orientation)) ? r.orientation : 'top'
  const align = ['left', 'center', 'right'].includes(String(r.align)) ? r.align : 'center'
  const vAlign = ['top', 'middle', 'bottom'].includes(String(r.vAlign)) ? r.vAlign : 'middle'
  return {
    ...clone(base),
    ...r,
    visible: bool(r.visible, false),
    orientation,
    boxDirection: str(r.boxDirection, 'left-top'),
    autoSize: bool(r.autoSize, false),
    visibleToggleEnabled: bool(r.visibleToggleEnabled, true),
    size: Math.max(0, num(r.size, 24)),
    align,
    vAlign,
    hGap: Math.max(0, num(r.hGap, 20)),
    vGap: Math.max(0, num(r.vGap, 5)),
    padding: cornerArray(r.padding, [2, 2, 2, 2]),
    labelStyle: normalizeLegendLabel(r.labelStyle),
    itemStyle: { ...asRecord(r.itemStyle), padding: cornerArray(asRecord(r.itemStyle).padding, [0, 0, 0, 0]), backgroundImage: str(asRecord(r.itemStyle).backgroundImage, '') },
    iconStyle: normalizeLegendIcon(r.iconStyle),
    hoverStyle: { labelColor: str(asRecord(r.hoverStyle).labelColor, '') },
    invisibleStyle: {
      labelColor: str(asRecord(r.invisibleStyle).labelColor, 'rgb(207,207,207)'),
      iconColor: str(asRecord(r.invisibleStyle).iconColor, 'rgb(207,207,207)'),
    },
    scrollbarStyle: normalizeLegendScrollbar(r.scrollbarStyle),
    toolTipEnabled: bool(r.toolTipEnabled, true),
    toolTipImage: str(r.toolTipImage, ''),
    getToolTipSize: str(r.getToolTipSize, ''),
    getToolTipAttr: str(r.getToolTipAttr, ''),
    getItemSize: str(r.getItemSize, ''),
    handleEvent: str(r.handleEvent, ''),
  }
}

function normalizeTooltipOption(raw: unknown): RadarRecord {
  const r = asRecord(raw)
  const label = asRecord(r.labelStyle)
  const icon = asRecord(r.iconStyle)
  const border = asRecord(r.borderStyle)
  return {
    ...clone(DEFAULT_RADAR_TOOLTIP_OPTION),
    ...r,
    background: r.background ?? DEFAULT_RADAR_TOOLTIP_OPTION.background,
    backgroundImage: str(r.backgroundImage, ''),
    titleVisible: bool(r.titleVisible, true),
    titleBackground: r.titleBackground ?? DEFAULT_RADAR_TOOLTIP_OPTION.titleBackground,
    hPadding: Math.max(0, num(r.hPadding, 8)),
    vPadding: Math.max(0, num(r.vPadding, 0)),
    titleHeight: Math.max(0, num(r.titleHeight, 20)),
    itemHeight: Math.max(0, num(r.itemHeight, 20)),
    vGap: Math.max(0, num(r.vGap, 0)),
    labelStyle: {
      ...clone(DEFAULT_RADAR_TOOLTIP_LABEL_STYLE),
      ...label,
      color: str(label.color, str(DEFAULT_RADAR_TOOLTIP_LABEL_STYLE.color, 'rgb(232,242,255)')),
      font: str(label.font, '14px arial, sans-serif'),
      labelValueGap: Math.max(0, num(label.labelValueGap, 6)),
      useSeriesColor: bool(label.useSeriesColor, false),
      titleColor: str(label.titleColor, ''),
      titleFont: str(label.titleFont, '14px arial, sans-serif'),
      titleFormatter: str(label.titleFormatter, ''),
      titleAlign: str(label.titleAlign, 'center'),
      nameColor: str(label.nameColor, ''),
      nameFont: str(label.nameFont, ''),
      colonVisible: bool(label.colonVisible, true),
      nameFormatter: str(label.nameFormatter, ''),
      getNameFormatter: str(label.getNameFormatter, ''),
      valueUseSeriesColor: bool(label.valueUseSeriesColor, false),
      valueColor: str(label.valueColor, ''),
      valueFont: str(label.valueFont, ''),
      valueFormatter: str(label.valueFormatter, ''),
      getValueFormatter: str(label.getValueFormatter, ''),
      getValueColor: str(label.getValueColor, ''),
      unitUseSeriesColor: bool(label.unitUseSeriesColor, false),
      unitColor: str(label.unitColor, ''),
      unitFont: str(label.unitFont, ''),
      unitAlign: ['left', 'center', 'right'].includes(String(label.unitAlign)) ? label.unitAlign : 'right',
      shadowColor: str(label.shadowColor, ''),
      shadowBlur: Math.max(0, num(label.shadowBlur, 6)),
      shadowOffsetX: num(label.shadowOffsetX, 3),
      shadowOffsetY: num(label.shadowOffsetY, 3),
    },
    iconStyle: {
      ...clone(DEFAULT_RADAR_TOOLTIP_ICON_STYLE),
      ...icon,
      width: Math.max(0, num(icon.width, 6)),
      height: Math.max(0, num(icon.height, 6)),
      offsetX: num(icon.offsetX, 0),
      offsetY: num(icon.offsetY, 0),
      cornerRadius: cornerArray(icon.cornerRadius, [2, 2, 2, 2]),
      gap: Math.max(0, num(icon.gap, 4)),
      backgroundVisible: bool(icon.backgroundVisible, true),
      borderWidth: Math.max(0, num(icon.borderWidth, 0)),
      borderColorBrightness: num(icon.borderColorBrightness, 40),
      icon: str(icon.icon, ''),
      iconBlend: bool(icon.iconBlend, true),
      getIcon: str(icon.getIcon, ''),
    },
    borderStyle: {
      ...clone(DEFAULT_RADAR_TOOLTIP_BORDER_STYLE),
      ...border,
      color: border.color ?? DEFAULT_RADAR_TOOLTIP_BORDER_STYLE.color,
      width: Math.max(0, num(border.width, 0.8)),
      pattern: dashPattern(border.pattern),
      dashOffset: num(border.dashOffset, 0),
      cap: ['butt', 'round', 'square'].includes(String(border.cap)) ? border.cap : 'butt',
      join: ['miter', 'round', 'bevel'].includes(String(border.join)) ? border.join : 'round',
      cornerRadius: cornerArray(border.cornerRadius, [2, 2, 2, 2]),
    },
    getOption: str(r.getOption, ''),
  }
}

export function radarPackToCss(value: unknown, fallback = '#38bdf8'): string {
  if (typeof value === 'string') return value || fallback
  if (!Array.isArray(value) || value.length === 0) return fallback
  if (value[0] === 'linear') {
    const x1 = num(value[1], 0.5)
    const y1 = num(value[2], 0)
    const x2 = num(value[3], 0.5)
    const y2 = num(value[4], 1)
    const stops: string[] = []
    for (let i = 5; i + 1 < value.length; i += 2) {
      const offset = Math.max(0, Math.min(1, num(value[i], 0))) * 100
      stops.push(`${String(value[i + 1] ?? fallback)} ${Math.round(offset * 1000) / 1000}%`)
    }
    const deg = Math.round((Math.atan2(x2 - x1, y2 - y1) * 180) / Math.PI + 180)
    return `linear-gradient(${deg}deg, ${stops.join(', ')})`
  }
  if (value[0] === 'radial') {
    const cx = num(value[1], 0.5) * 100
    const cy = num(value[2], 0.5) * 100
    const stops: string[] = []
    for (let i = 4; i + 1 < value.length; i += 2) {
      const offset = Math.max(0, Math.min(1, num(value[i], 0))) * 100
      stops.push(`${String(value[i + 1] ?? fallback)} ${Math.round(offset * 1000) / 1000}%`)
    }
    return `radial-gradient(circle closest-side at ${Math.round(cx * 100) / 100}% ${Math.round(cy * 100) / 100}%, ${stops.join(', ')})`
  }
  return fallback
}

export function createDefaultRadarConfig(): RadarConfig {
  return {
    colors: [...RADAR_DEFAULT_COLORS],
    areaFillColors: clone(RADAR_DEFAULT_AREA_FILL_COLORS),
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: clone(DEFAULT_RADAR_TRANSITION),
    valueOption: clone(DEFAULT_RADAR_VALUE_OPTION),
    lineStyle: clone(DEFAULT_RADAR_LINE_STYLE),
    symbolStyle: clone(DEFAULT_RADAR_SYMBOL_STYLE),
    areaStyle: clone(DEFAULT_RADAR_AREA_STYLE),
    labelStyle: clone(DEFAULT_RADAR_LABEL_STYLE),
    hoverStyle: clone(DEFAULT_RADAR_HOVER_STYLE),
    legendStyle: clone(DEFAULT_RADAR_LEGEND_STYLE),
    centerX: 0.5,
    centerY: 0.5,
    innerRadius: 0,
    outerRadius: 0.75,
    clockwise: false,
    startAngle: 90,
    splitNumber: 5,
    isCrossZero: true,
    isCircle: false,
    indicator: clone(RADAR_DEFAULT_INDICATORS) as RadarIndicator[],
    nameGap: 15,
    axisName: clone(DEFAULT_RADAR_AXIS_NAME),
    axisLabel: clone(DEFAULT_RADAR_AXIS_LABEL),
    axisLine: clone(DEFAULT_RADAR_AXIS_LINE),
    axisTick: clone(DEFAULT_RADAR_AXIS_TICK),
    splitLine: clone(DEFAULT_RADAR_SPLIT_LINE),
    splitArea: clone(DEFAULT_RADAR_SPLIT_AREA),
    toolTipEnabled: true,
    toolTipOption: clone(DEFAULT_RADAR_TOOLTIP_OPTION),
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    handleEvent: '',
  }
}

export function normalizeRadarIndicator(raw: unknown, index: number): RadarIndicator {
  const r = asRecord(raw)
  const name = str(r.name, `item${index + 1}`) || `item${index + 1}`
  const min = r.min !== undefined && r.min !== null && Number.isFinite(Number(r.min)) ? Number(r.min) : undefined
  const max = r.max !== undefined && r.max !== null && Number.isFinite(Number(r.max)) ? Number(r.max) : undefined
  return {
    index,
    name,
    unit: str(r.unit, ''),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    color: str(r.color, ''),
  }
}

export function getRadarIndicators(node: Node2D | undefined, config: RadarConfig): RadarIndicator[] {
  const raw = Array.isArray(node?.chartData?.radarItems) ? node!.chartData!.radarItems : null
  if (raw && raw.length > 0 && raw.every((entry) => entry && typeof entry === 'object' && typeof (entry as { value?: unknown }).value === 'number')) {
    return raw.map((entry, index) => normalizeRadarIndicator({ ...asRecord(entry), min: 0 }, index))
  }
  const list = Array.isArray(config.indicator) && config.indicator.length > 0 ? config.indicator : RADAR_DEFAULT_INDICATORS
  return list.map((entry, index) => normalizeRadarIndicator(entry, index))
}

function normalizeRadarSeriesValue(raw: unknown, config?: RadarConfig, index = 0, name = '', fallbackItems: string[] = [], view?: Record<string, unknown>, rawSeries?: Record<string, unknown>): number[] {
  const opt = asRecord(config?.valueOption)
  const key = str(opt.accessKey, 'value') || 'value'
  const accessType = str(opt.accessType, 'a') || 'a'
  const sourceRecord = asRecord(rawSeries ?? {})
  const source = accessType === 's' && sourceRecord.lineStyle && typeof sourceRecord.lineStyle === 'object'
    ? asRecord(sourceRecord.lineStyle)
    : sourceRecord
  let value: unknown = key in source ? source[key] : raw
  if (value === undefined && raw !== undefined) value = raw
  if (value === undefined && key !== 'value') value = source.value ?? source.values ?? source.data
  if (String(opt.getValue || '').trim()) {
    const custom = callListFunction(String(opt.getValue), ['info', 'data', 'view'], [
      { name, value, index, data: rawSeries ?? source, items: fallbackItems },
      rawSeries ?? source,
      view ?? {},
    ])
    if (custom !== undefined && custom !== null) value = custom
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try { value = JSON.parse(trimmed) } catch { value = raw }
    }
  }
  if (Array.isArray(value)) return value.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
  if (value !== undefined && value !== null && Number.isFinite(Number(value))) return [Number(value)]
  return []
}

function normalizeRadarSeries(raw: unknown, index: number, fallbackItems: string[] = RADAR_DEFAULT_INDICATORS.map((entry) => entry.name), config?: RadarConfig, view?: Record<string, unknown>): RadarSeries {
  const r = asRecord(raw)
  const name = str(r.name ?? r.displayName ?? r.title ?? r.label, `series${index + 1}`) || `series${index + 1}`
  const value = normalizeRadarSeriesValue(r.value ?? r.values ?? r.data, config, index, name, fallbackItems, view, r)
  const rawItems = r.item ?? r.items
  const item = Array.isArray(rawItems) ? rawItems.map((v) => String(v ?? '')) : [...fallbackItems]
  return {
    index,
    name,
    tag: str(r.tag, ''),
    visible: bool(r.visible, true),
    item,
    value,
    lineStyle: asRecord(r.lineStyle),
    symbolStyle: asRecord(r.symbolStyle),
    areaStyle: asRecord(r.areaStyle),
    labelStyle: asRecord(r.labelStyle),
    hoverStyle: asRecord(r.hoverStyle),
    icon: str(r.icon, ''),
    iconWidth: Math.max(0, num(r.iconWidth, 0)),
    iconHeight: Math.max(0, num(r.iconHeight, 0)),
    legendVisible: bool(r.legendVisible, true),
    raw: { ...r, name, item, value },
  }
}

export function getRadarSeries(node: Node2D | undefined, config: RadarConfig): RadarSeries[] {
  const rawItems = node?.chartData?.radarItems
  const fallbackItems = getRadarIndicators(node, config).map((ind) => ind.name)
  const view = node ? { width: node.width, height: node.height, id: node.id, name: node.name } : {}
  const legacy = Array.isArray(rawItems) && rawItems.length > 0 && rawItems.every((entry) => entry && typeof entry === 'object' && typeof (entry as { value?: unknown }).value === 'number')
  if (legacy) {
    const items = rawItems as Array<Record<string, unknown>>
    const names = fallbackItems.length > 0 ? fallbackItems : getRadarIndicators(node, config).map((ind) => ind.name)
    const values = items.map((entry) => num(entry.value, 0))
    const series = normalizeRadarSeries({ name: 'series1', item: names, value: values }, 0, names, config, view)
    return [{ ...series, item: names, value: names.map((_, i) => values[i] ?? 0) }]
  }
  const source = Array.isArray(rawItems) ? rawItems : RADAR_DEFAULT_SERIES
  return source.map((entry, index) => normalizeRadarSeries(entry, index, fallbackItems, config, view))
}

export function resolveRadarConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): RadarConfig {
  const wc = asRecord(widgetConfig)
  const hasRadarConfig = wc.radarConfig && typeof wc.radarConfig === 'object' && !Array.isArray(wc.radarConfig)
  const raw = hasRadarConfig ? asRecord(wc.radarConfig) : asRecord(wc)
  const chart = asRecord(wc.chartConfig)
  const base = createDefaultRadarConfig()
  const legacy = !hasRadarConfig ? chart : {}
  const rawLoading = asRecord(raw.loadingStyle)
  const rawTransition = asRecord(raw.transition)
  const rawValueOption = asRecord(raw.valueOption)
  const rawHover = asRecord(raw.hoverStyle)
  const lineLegacy = legacy.lineWidth !== undefined ? { width: num(legacy.lineWidth, 1) } : {}
  const areaLegacy = legacy.areaOpacity !== undefined ? { opacity: clamp01(legacy.areaOpacity, 0.5) } : {}
  const labelLegacy = legacy.showLabel !== undefined || legacy.labelColor !== undefined || legacy.labelFontSize !== undefined ? {
    visible: bool(legacy.showLabel, true),
    ...(legacy.labelColor !== undefined ? { color: str(legacy.labelColor, '') } : {}),
    ...(legacy.labelFontSize !== undefined ? { font: `${Math.max(6, num(legacy.labelFontSize, 14))}px arial, sans-serif` } : {}),
  } : {}
  const axisNameLegacy = legacy.radarShowAxisName !== undefined || legacy.radarAxisNameColor !== undefined || legacy.axisFontSize !== undefined ? {
    visible: bool(legacy.radarShowAxisName, true),
    ...(legacy.radarAxisNameColor !== undefined ? { color: str(legacy.radarAxisNameColor, '') } : {}),
    ...(legacy.axisFontSize !== undefined ? { font: `${Math.max(6, num(legacy.axisFontSize, 14))}px arial, sans-serif` } : {}),
  } : {}
  const splitAreaLegacy = legacy.radarShowSplitArea !== undefined || legacy.radarSplitAreaColor !== undefined ? {
    visible: bool(legacy.radarShowSplitArea, true),
    ...(legacy.radarSplitAreaColor !== undefined ? { color: [str(legacy.radarSplitAreaColor, 'rgba(212,225,255,0.05)')] } : {}),
  } : {}
  const axisLineLegacy = legacy.radarAxisLineColor !== undefined ? { color: str(legacy.radarAxisLineColor, '') } : {}
  const splitLineLegacy = legacy.splitLineColor !== undefined ? { color: str(legacy.splitLineColor, '') } : {}
  const centerXRaw = raw.centerX ?? (legacy.centerX !== undefined ? num(legacy.centerX, 50) / (num(legacy.centerX, 50) > 1 ? 100 : 1) : base.centerX)
  const centerYRaw = raw.centerY ?? (legacy.centerY !== undefined ? num(legacy.centerY, 50) / (num(legacy.centerY, 50) > 1 ? 100 : 1) : base.centerY)
  const outerRaw = raw.outerRadius ?? (legacy.outerRadius !== undefined ? num(legacy.outerRadius, 75) / (num(legacy.outerRadius, 75) > 1 ? 100 : 1) : base.outerRadius)
  const innerRaw = raw.innerRadius ?? (legacy.innerRadius !== undefined ? num(legacy.innerRadius, 0) / (num(legacy.innerRadius, 0) > 1 ? 100 : 1) : base.innerRadius)
  const indicatorRaw = Array.isArray(raw.indicator) && raw.indicator.length > 0 ? raw.indicator : base.indicator
  const colors = Array.isArray(raw.colors) && raw.colors.length > 0
    ? raw.colors.map((v: unknown) => String(v ?? '')).filter(Boolean)
    : Array.isArray(legacy.colors) && legacy.colors.length > 0
      ? legacy.colors.map((v: unknown) => String(v ?? '')).filter(Boolean)
      : base.colors
  const areaFillColors = Array.isArray(raw.areaFillColors) && raw.areaFillColors.length > 0 ? clone(raw.areaFillColors) : base.areaFillColors
  return {
    colors,
    areaFillColors,
    loading: bool(raw.loading, false),
    loadingStyle: createLoadingStyle(rawLoading, base.loadingStyle),
    transition: {
      ...clone(base.transition),
      ...rawTransition,
      enabled: bool(rawTransition.enabled, true),
      duration: Math.max(0, num(rawTransition.duration, 500)),
      ...(rawTransition.frames !== undefined ? { frames: Math.max(0, num(rawTransition.frames, 0)) } : {}),
      easing: str(rawTransition.easing, ''),
    },
    valueOption: {
      accessKey: str(rawValueOption.accessKey, 'value') || 'value',
      accessType: str(rawValueOption.accessType, 'a') || 'a',
      getValue: str(rawValueOption.getValue, ''),
    },
    lineStyle: normalizeLineStyle({ ...lineLegacy, ...asRecord(raw.lineStyle) }),
    symbolStyle: normalizeSymbolStyle({ ...(legacy.showSymbol === false ? { width: 0, height: 0 } : {}), ...(legacy.symbolSize !== undefined ? { width: num(legacy.symbolSize, 5), height: num(legacy.symbolSize, 5) } : {}), ...asRecord(raw.symbolStyle) }),
    areaStyle: normalizeAreaStyle({ ...areaLegacy, ...asRecord(raw.areaStyle) }),
    labelStyle: normalizeLabelStyle({ ...labelLegacy, ...asRecord(raw.labelStyle) }, DEFAULT_RADAR_LABEL_STYLE, 'label'),
    hoverStyle: {
      cursor: str(rawHover.cursor, 'pointer') || 'pointer',
      lineStyle: asRecord(rawHover.lineStyle),
      symbolStyle: asRecord(rawHover.symbolStyle),
      areaStyle: asRecord(rawHover.areaStyle) && Object.keys(asRecord(rawHover.areaStyle)).length > 0 ? asRecord(rawHover.areaStyle) : { ...DEFAULT_RADAR_HOVER_STYLE.areaStyle },
      labelStyle: asRecord(rawHover.labelStyle),
    },
    legendStyle: normalizeLegendStyle(raw.legendStyle),
    centerX: Math.max(0, num(centerXRaw, base.centerX)),
    centerY: Math.max(0, num(centerYRaw, base.centerY)),
    innerRadius: Math.max(0, num(innerRaw, base.innerRadius)),
    outerRadius: Math.max(0, num(outerRaw, base.outerRadius)),
    clockwise: bool(raw.clockwise ?? legacy.radarClockwise, false),
    startAngle: num(raw.startAngle ?? legacy.startAngle, 90),
    splitNumber: Math.max(1, Math.round(num(raw.splitNumber ?? legacy.splitNumber, 5))),
    isCrossZero: bool(raw.isCrossZero, true),
    isCircle: bool(raw.isCircle ?? (legacy.radarShape === 'circle' ? true : legacy.radarShape === 'polygon' ? false : undefined), false),
    indicator: indicatorRaw.map((entry: unknown, index: number) => normalizeRadarIndicator(entry, index)),
    nameGap: num(raw.nameGap ?? legacy.radarNameGap, 15),
    axisName: normalizeLabelStyle({ ...axisNameLegacy, ...asRecord(raw.axisName) }, DEFAULT_RADAR_AXIS_NAME, 'axisName'),
    axisLabel: normalizeLabelStyle(asRecord(raw.axisLabel), DEFAULT_RADAR_AXIS_LABEL, 'axisLabel'),
    axisLine: {
      ...clone(DEFAULT_RADAR_AXIS_LINE),
      ...axisLineLegacy,
      ...asRecord(raw.axisLine),
      visible: bool(asRecord(raw.axisLine).visible ?? asRecord(axisLineLegacy).visible, true),
      color: str(asRecord(raw.axisLine).color ?? asRecord(axisLineLegacy).color, str(DEFAULT_RADAR_AXIS_LINE.color, 'rgba(86,96,214,0.50)')),
      width: Math.max(0, num(asRecord(raw.axisLine).width, 1)),
      pattern: dashPattern(asRecord(raw.axisLine).pattern),
      dashOffset: num(asRecord(raw.axisLine).dashOffset, 0),
      cap: ['butt', 'round', 'square'].includes(String(asRecord(raw.axisLine).cap)) ? asRecord(raw.axisLine).cap : 'round',
      join: ['miter', 'round', 'bevel'].includes(String(asRecord(raw.axisLine).join)) ? asRecord(raw.axisLine).join : 'round',
      innerSymbol: ['none', 'arrow'].includes(String(asRecord(raw.axisLine).innerSymbol)) ? asRecord(raw.axisLine).innerSymbol : 'none',
      outerSymbol: ['none', 'arrow'].includes(String(asRecord(raw.axisLine).outerSymbol)) ? asRecord(raw.axisLine).outerSymbol : 'none',
      innerSymbolWidth: Math.max(0, num(asRecord(raw.axisLine).innerSymbolWidth, 10)),
      innerSymbolHeight: Math.max(0, num(asRecord(raw.axisLine).innerSymbolHeight, 15)),
      innerSymbolOffset: num(asRecord(raw.axisLine).innerSymbolOffset, 0),
      outerSymbolWidth: Math.max(0, num(asRecord(raw.axisLine).outerSymbolWidth, 10)),
      outerSymbolHeight: Math.max(0, num(asRecord(raw.axisLine).outerSymbolHeight, 15)),
      outerSymbolOffset: num(asRecord(raw.axisLine).outerSymbolOffset, 0),
    },
    axisTick: {
      ...clone(DEFAULT_RADAR_AXIS_TICK),
      ...asRecord(raw.axisTick),
      visible: bool(asRecord(raw.axisTick).visible, false),
      length: Math.max(0, num(asRecord(raw.axisTick).length, 5)),
      color: str(asRecord(raw.axisTick).color, str(DEFAULT_RADAR_AXIS_TICK.color, 'rgba(86,96,214,0.50)')),
      width: Math.max(0, num(asRecord(raw.axisTick).width, 1)),
      pattern: dashPattern(asRecord(raw.axisTick).pattern),
      dashOffset: num(asRecord(raw.axisTick).dashOffset, 0),
      cap: ['butt', 'round', 'square'].includes(String(asRecord(raw.axisTick).cap)) ? asRecord(raw.axisTick).cap : 'round',
      join: ['miter', 'round', 'bevel'].includes(String(asRecord(raw.axisTick).join)) ? asRecord(raw.axisTick).join : 'round',
    },
    splitLine: {
      ...clone(DEFAULT_RADAR_SPLIT_LINE),
      ...splitLineLegacy,
      ...asRecord(raw.splitLine),
      visible: bool(asRecord(raw.splitLine).visible, true),
      color: str(asRecord(raw.splitLine).color ?? asRecord(splitLineLegacy).color, str(DEFAULT_RADAR_SPLIT_LINE.color, 'rgba(145,175,255,0.30)')),
      width: Math.max(0, num(asRecord(raw.splitLine).width, 1)),
      pattern: dashPattern(asRecord(raw.splitLine).pattern),
      dashOffset: num(asRecord(raw.splitLine).dashOffset, 0),
      cap: ['butt', 'round', 'square'].includes(String(asRecord(raw.splitLine).cap)) ? asRecord(raw.splitLine).cap : 'round',
      join: ['miter', 'round', 'bevel'].includes(String(asRecord(raw.splitLine).join)) ? asRecord(raw.splitLine).join : 'round',
    },
    splitArea: {
      ...clone(DEFAULT_RADAR_SPLIT_AREA),
      ...splitAreaLegacy,
      ...asRecord(raw.splitArea),
      visible: bool(asRecord(raw.splitArea).visible ?? asRecord(splitAreaLegacy).visible, true),
      color: Array.isArray(asRecord(raw.splitArea).color) && asRecord(raw.splitArea).color.length > 0
        ? asRecord(raw.splitArea).color.map((v: unknown) => String(v))
        : Array.isArray(asRecord(splitAreaLegacy).color) && asRecord(splitAreaLegacy).color.length > 0
          ? asRecord(splitAreaLegacy).color.map((v: unknown) => String(v))
          : [...(DEFAULT_RADAR_SPLIT_AREA.color as string[])],
    },
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipOption: normalizeTooltipOption(raw.toolTipOption),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    handleEvent: str(raw.handleEvent, ''),
  }
}

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1
  const exp = Math.floor(Math.log10(raw))
  const pow = 10 ** exp
  const frac = raw / pow
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10
  return nice * pow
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

export function resolveRadarLayout(node: Node2D, config: RadarConfig, seriesList?: RadarSeries[]) {
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const minSide = Math.min(w, h)
  const cx = scaleLength(config.centerX, w, w * 0.5, true)
  const cy = scaleLength(config.centerY, h, h * 0.5, true)
  const innerR = Math.max(0, scaleLength(config.innerRadius, minSide / 2, 0, true))
  const outerR = Math.max(0, scaleLength(config.outerRadius, minSide / 2, minSide * 0.375, true))
  const baseIndicators = getRadarIndicators(node, config)
  const series = seriesList ?? getRadarSeries(node, config)
  const indicators = baseIndicators.map((ind, index) => {
    const defaultName = `item${index + 1}`
    if (ind.name !== defaultName) return ind
    const custom = series.find((entry) => entry.item[index] && entry.item[index] !== defaultName)?.item[index]
    return custom ? { ...ind, name: custom } : ind
  })
  const count = Math.max(1, indicators.length)
  const startRad = (config.startAngle * Math.PI) / 180
  const dir = config.clockwise ? -1 : 1
  const splitNumber = Math.max(1, config.splitNumber)
  const axes: RadarAxisGeometry[] = indicators.map((indicator, index) => {
    const values: number[] = []
    for (const s of series) {
      if (!s.visible) continue
      const v = s.value[index]
      if (v !== undefined && Number.isFinite(v)) values.push(v)
    }
    let mn = values.length > 0 ? Math.min(...values) : NaN
    let mx = values.length > 0 ? Math.max(...values) : NaN
    if (config.isCrossZero) {
      if (mn > 0 && mx > 0) mn = 0
      if (mn < 0 && mx < 0) mx = 0
    }
    if (indicator.min !== undefined) mn = indicator.min
    if (indicator.max !== undefined) mx = indicator.max
    if (!Number.isFinite(mn) && !Number.isFinite(mx)) {
      mn = 0
      mx = 1
    } else if (!Number.isFinite(mn)) {
      mn = mx
    } else if (!Number.isFinite(mx)) {
      mx = mn
    }
    if (mn === mx) {
      if (mn === 0) mx = 1
      else {
        const d = Math.abs(mn) * 0.5
        mn -= d
        mx += d
      }
    }
    if (mn > mx) [mn, mx] = [mx, mn]
    const step = niceStep((mx - mn) / splitNumber)
    if (indicator.min === undefined) mn = Math.floor(mn / step) * step
    if (indicator.max === undefined) mx = Math.ceil(mx / step) * step
    if (mx <= mn) mx = mn + step
    const interval = (mx - mn) / splitNumber
    const ticks = Array.from({ length: splitNumber + 1 }, (_, i) => mn + interval * i)
    return {
      indicator,
      index,
      angle: startRad + dir * index * ((Math.PI * 2) / count),
      scale: { min: mn, max: mx, interval, ticks },
    }
  })
  const pointAt = (angle: number, radius: number) => ({ x: cx + Math.cos(angle) * radius, y: cy - Math.sin(angle) * radius })
  const seriesGeometry: RadarSeriesGeometry[] = series.map((s) => {
    const color = s.lineStyle.color && typeof s.lineStyle.color === 'string' ? s.lineStyle.color : config.colors[s.index % config.colors.length] || '#38bdf8'
    const points: RadarSeriesPoint[] = axes.map((axis, i) => {
      const rawValue = s.value[i]
      const missing = rawValue === undefined || !Number.isFinite(rawValue)
      const value = missing ? 0 : Number(rawValue)
      const span = axis.scale.max - axis.scale.min
      const norm = missing || span <= 0 ? 0 : Math.max(0, Math.min(1, (value - axis.scale.min) / span))
      const radius = innerR + norm * (outerR - innerR)
      const p = pointAt(axis.angle, radius)
      return {
        index: i,
        indicatorIndex: i,
        value,
        missing,
        angle: axis.angle,
        radius,
        x: p.x,
        y: p.y,
        color,
      }
    })
    return { series: s, points, color }
  })
  const names = axes.map((axis) => {
    const radius = outerR + config.nameGap
    const p = pointAt(axis.angle, radius)
    return { axis, x: p.x, y: p.y, angle: axis.angle, name: axis.indicator.name }
  })
  return { config, model: { indicators, series }, indicators, series, seriesGeometry, axes, names, cx, cy, innerR, outerR, w, h, splitNumber, startRad }
}

export function radarPointInPolygon(x: number, y: number, points: Array<{ x: number; y: number }>): boolean {
  if (points.length < 3) return false
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i]!.x
    const yi = points[i]!.y
    const xj = points[j]!.x
    const yj = points[j]!.y
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

export function resolveSeriesStyles(series: RadarSeries, config: RadarConfig, hovered: boolean): { lineStyle: RadarRecord; symbolStyle: RadarRecord; areaStyle: RadarRecord; labelStyle: RadarRecord } {
  const baseLine = normalizeLineStyle(series.lineStyle, config.lineStyle)
  const baseSymbol = normalizeSymbolStyle(series.symbolStyle, config.symbolStyle)
  const baseArea = normalizeAreaStyle(series.areaStyle, config.areaStyle)
  const baseLabel = normalizeLabelStyle(series.labelStyle, config.labelStyle, 'label')
  if (!hovered) return { lineStyle: baseLine, symbolStyle: baseSymbol, areaStyle: baseArea, labelStyle: baseLabel }
  const h = config.hoverStyle ?? {}
  const sh = series.hoverStyle ?? {}
  return {
    lineStyle: normalizeLineStyle({ ...asRecord(h.lineStyle), ...asRecord(sh.lineStyle) }, baseLine),
    symbolStyle: normalizeSymbolStyle({ ...asRecord(h.symbolStyle), ...asRecord(sh.symbolStyle) }, baseSymbol),
    areaStyle: normalizeAreaStyle({ ...asRecord(h.areaStyle), ...asRecord(sh.areaStyle) }, { ...baseArea, opacity: num(asRecord(h.areaStyle).opacity, num(baseArea.opacity, 0.5)) }),
    labelStyle: normalizeLabelStyle({ ...asRecord(h.labelStyle), ...asRecord(sh.labelStyle) }, baseLabel, 'label'),
  }
}

export function formatRadarLegendText(series: RadarSeries, config: RadarConfig, node?: Node2D): string {
  const labelStyle = asRecord(config.legendStyle.labelStyle)
  let text = String(labelStyle.formatter || '').replace(/\{a\}/g, series.name).replace(/\{b\}/g, series.name)
  if (String(labelStyle.getFormatter || '').trim()) {
    const view = node ? { width: node.width, height: node.height, id: node.id, name: node.name } : {}
    const custom = callListFunction(String(labelStyle.getFormatter), ['info', 'data', 'view'], [{ name: series.name, value: series.value, series: series.name, data: series.raw }, series.raw, view])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text || series.name
}

function radarLegendLabelBox(text: string, labelStyle: RadarRecord): { width: number; height: number; fontSize: number } {
  const fontMatch = /(\d+(?:\.\d+)?)px/.exec(String(labelStyle.font || '14px arial, sans-serif'))
  const fontSize = Math.max(6, fontMatch ? Number(fontMatch[1]) || 14 : 14)
  const lineHeight = num(labelStyle.lineHeight, 0) > 0 ? num(labelStyle.lineHeight, 0) : fontSize * 1.2
  const padding = cornerArray(labelStyle.padding, [0, 0, 0, 0])
  const lines = String(text).split('\n')
  const width = num(labelStyle.width, 0) > 0 ? num(labelStyle.width, 0) : Math.max(fontSize, ...lines.map((line) => line.length * fontSize * 0.6)) + padding[1]! + padding[3]!
  const height = num(labelStyle.height, 0) > 0 ? num(labelStyle.height, 0) : lines.length * lineHeight + padding[0]! + padding[2]!
  return { width, height, fontSize }
}

export function resolveRadarLegendItems(node: Node2D, config: RadarConfig, seriesList?: RadarSeries[]) {
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const series = (seriesList ?? getRadarSeries(node, config)).filter((s) => s.legendVisible)
  const ls = config.legendStyle
  const empty = { visible: false, box: { x: 0, y: 0, width: 0, height: 0 }, items: [] as Array<Record<string, any>>, overflowX: false, overflowY: false, contentWidth: 0, contentHeight: 0, padding: [0, 0, 0, 0] }
  if (!ls.visible || series.length === 0) return empty
  const labelStyle = asRecord(ls.labelStyle)
  const iconStyle = asRecord(ls.iconStyle)
  const itemStyle = asRecord(ls.itemStyle)
  const autoSize = Boolean(ls.autoSize)
  const baseSize = autoSize ? 0 : Math.max(0, num(ls.size, 24))
  const iconW = num(iconStyle.width, 0) > 0 ? num(iconStyle.width, 0) : baseSize > 0 ? baseSize : 12
  const iconH = num(iconStyle.height, 0) > 0 ? num(iconStyle.height, 0) : baseSize > 0 ? baseSize : 12
  const gap = Math.max(0, num(iconStyle.gap, 10))
  const iconOrientation = str(iconStyle.orientation, 'left')
  const itemPad = cornerArray(itemStyle.padding, [0, 0, 0, 0])
  const legendPad = cornerArray(ls.padding, [2, 2, 2, 2])
  const view = { width: w, height: h, id: node.id, name: node.name }
  const entries = series.map((s) => {
    const label = formatRadarLegendText(s, config, node)
    const labelBox = radarLegendLabelBox(label, labelStyle)
    const sIconW = s.iconWidth > 0 ? s.iconWidth : iconW
    const sIconH = s.iconHeight > 0 ? s.iconHeight : iconH
    const verticalIcon = iconOrientation === 'top' || iconOrientation === 'bottom'
    let contentW = verticalIcon ? Math.max(sIconW, labelBox.width) : sIconW + gap + labelBox.width
    let contentH = verticalIcon ? sIconH + gap + labelBox.height : Math.max(sIconH, labelBox.height)
    if (baseSize > 0) contentH = Math.max(contentH, baseSize)
    const getItemSize = String(ls.getItemSize || '').trim()
    if (getItemSize) {
      const custom = callListFunction(getItemSize, ['info', 'data', 'view'], [{ name: s.name, value: s.value, visible: s.visible, series: s, data: s.raw }, s.raw, view])
      if (typeof custom === 'number' && Number.isFinite(custom)) {
        contentW = Math.max(contentW, custom); contentH = Math.max(contentH, custom)
      } else if (custom && typeof custom === 'object' && !Array.isArray(custom)) {
        const rec = custom as { width?: unknown; height?: unknown }
        contentW = Math.max(contentW, Math.max(0, num(rec.width, 0)))
        contentH = Math.max(contentH, Math.max(0, num(rec.height, 0)))
      }
    }
    return { s, label, labelBox, sIconW, sIconH, itemW: contentW + itemPad[1]! + itemPad[3]!, itemH: contentH + itemPad[0]! + itemPad[2]! }
  })
  const orientation = str(ls.orientation, 'top')
  const boxDir = str(ls.boxDirection, 'left-top')
  const isTopBottom = orientation === 'top' || orientation === 'bottom'
  const verticalFlow = !isTopBottom || boxDir.startsWith('top-') || boxDir.startsWith('bottom-')
  const maxContentW = autoSize ? Number.POSITIVE_INFINITY : Math.max(0, w - legendPad[1]! - legendPad[3]!)
  const hGap = Math.max(0, num(ls.hGap, 20))
  const vGap = Math.max(0, num(ls.vGap, 5))
  const placed: Array<{ entry: typeof entries[number]; x: number; y: number }> = []
  let contentW = 0, contentH = 0
  if (!verticalFlow) {
    let x = 0, y = 0, rowH = 0, rowMaxW = 0, hasInRow = false
    for (const entry of entries) {
      const nextW = x + (hasInRow ? hGap : 0) + entry.itemW
      if (Number.isFinite(maxContentW) && hasInRow && nextW > maxContentW) {
        rowMaxW = Math.max(rowMaxW, x)
        x = 0; y += rowH + vGap; rowH = 0; hasInRow = false
      }
      if (hasInRow) x += hGap
      placed.push({ entry, x, y })
      x += entry.itemW
      rowH = Math.max(rowH, entry.itemH)
      hasInRow = true
    }
    contentW = Math.max(rowMaxW, x); contentH = y + rowH
  } else {
    let y = 0
    for (const entry of entries) {
      placed.push({ entry, x: 0, y })
      contentW = Math.max(contentW, entry.itemW)
      y += entry.itemH + vGap
    }
    contentH = Math.max(0, y - (entries.length > 0 ? vGap : 0))
  }
  const boxW = autoSize ? contentW + legendPad[1]! + legendPad[3]! : Math.min(w, contentW + legendPad[1]! + legendPad[3]!)
  const boxH = autoSize ? contentH + legendPad[0]! + legendPad[2]! : Math.min(h, contentH + legendPad[0]! + legendPad[2]!)
  const align = str(ls.align, 'center')
  const vAlign = str(ls.vAlign, 'middle')
  let boxX = 0, boxY = 0
  if (isTopBottom) {
    boxX = align === 'left' ? 0 : align === 'right' ? w - boxW : (w - boxW) / 2
    boxY = orientation === 'top' ? 0 : h - boxH
  } else {
    boxX = orientation === 'left' ? 0 : w - boxW
    boxY = vAlign === 'top' ? 0 : vAlign === 'bottom' ? h - boxH : (h - boxH) / 2
  }
  const offsetX = num(iconStyle.offsetX, 0)
  const offsetY = num(iconStyle.offsetY, 0)
  const items = placed.map(({ entry, x, y }) => {
    const { s, label, sIconW, sIconH, itemW, itemH } = entry
    const ix = boxX + legendPad[3]! + x + itemPad[3]!
    const iy = boxY + legendPad[0]! + y + itemPad[0]!
    const contentW2 = itemW - itemPad[1]! - itemPad[3]!
    const contentH2 = itemH - itemPad[0]! - itemPad[2]!
    let iconX = ix, iconY = iy + (contentH2 - sIconH) / 2
    let textX = ix + sIconW + gap, textY = iy + contentH2 / 2
    if (iconOrientation === 'right') { textX = ix; iconX = ix + contentW2 - sIconW }
    else if (iconOrientation === 'top') {
      iconX = ix + (contentW2 - sIconW) / 2; iconY = iy
      textX = ix + (contentW2 - entry.labelBox.width) / 2; textY = iy + sIconH + gap + entry.labelBox.height / 2
    } else if (iconOrientation === 'bottom') {
      iconX = ix + (contentW2 - sIconW) / 2; iconY = iy + contentH2 - sIconH
      textX = ix + (contentW2 - entry.labelBox.width) / 2; textY = iy + entry.labelBox.height / 2
    }
    iconX += offsetX; iconY += offsetY
    return {
      seriesIndex: s.index,
      name: s.name,
      label,
      x: boxX + legendPad[3]! + x,
      y: boxY + legendPad[0]! + y,
      width: itemW,
      height: itemH,
      visible: s.visible,
      icon: s.icon || String(iconStyle.icon || ''),
      iconWidth: sIconW,
      iconHeight: sIconH,
      iconX,
      iconY,
      textX,
      textY,
      labelWidth: entry.labelBox.width,
      labelHeight: entry.labelBox.height,
    }
  })
  const viewportW = Math.max(0, boxW - legendPad[1]! - legendPad[3]!)
  const viewportH = Math.max(0, boxH - legendPad[0]! - legendPad[2]!)
  return {
    visible: true,
    box: { x: boxX, y: boxY, width: boxW, height: boxH },
    items,
    overflowX: contentW > viewportW + 0.5,
    overflowY: contentH > viewportH + 0.5,
    contentWidth: contentW,
    contentHeight: contentH,
    padding: legendPad,
  }
}
