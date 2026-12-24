import type { Node2D } from '@twin-studio/schema'

import { DEFAULT_VISUAL_MAP, normalizeVisualMap } from './visualMap'
import { DEFAULT_LOADING_STYLE, createLoadingStyle } from './loadingStyle'
import { resolveChartMainAxisCategories, resolveChartThemeColors } from './chartCommon'
import { callListFunction } from './listStyle'

export type LineRecord = Record<string, any>

function asRecord(v: unknown): LineRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as LineRecord) : {}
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

export const LINE_CHART_DEFAULT_COLORS = ['#69c1f2', 'rgb(66,117,255)', 'rgb(20,62,179)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(98,245,242)', '#68d48f', 'rgb(138,117,255)']
export const LINE_CHART_DEFAULT_CATEGORIES = ['01', '02', '03', '04', '05', '06', '07']
export const LINE_CHART_DEFAULT_SERIES = [
  { name: 'value', displayName: 'value', data: [141, 165, 90, 133, 115, 46, 157] },
  { name: 'value2', displayName: 'value2', data: [31, 39, 47, 106, 88, 84, 45] },
]

export const DEFAULT_LINE_AXIS_LABEL: LineRecord = {
  visible: true,
  font: '12px arial, sans-serif',
  color: 'rgb(121,165,209)',
  lineHeight: 0,
  axisGap: 0,
  angle: 0,
  offsetX: 0,
  offsetY: 0,
  interval: 0,
  precision: 0,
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
export const DEFAULT_LINE_AXIS_TICK: LineRecord = { visible: false, inside: false, color: 'rgba(145,175,255,0.50)', interval: 0, length: 3, width: 1, pattern: [], dashOffset: 0 }
export const DEFAULT_LINE_AXIS_LINE: LineRecord = { visible: false, color: 'rgba(0,128,255,0.50)', width: 1, pattern: [], dashOffset: 0, onZero: true }
export const DEFAULT_LINE_SPLIT_LINE: LineRecord = { visible: true, color: 'rgba(145,175,255,0.30)', interval: 0, width: 1, pattern: [], dashOffset: 0, areaWidth: 0, areaColor: '', areaImage: '', minorLineCount: 0, minorLineStyle: {} }
export const DEFAULT_LINE_X_AXIS = {
  type: 'category',
  name: '横轴对象1',
  reverse: false,
  visible: true,
  bodyGap: 2,
  boundaryMode: true,
  position: 'bottom',
  axisLabel: { ...clone(DEFAULT_LINE_AXIS_LABEL), axisGap: 10 },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK) },
  axisLine: { ...clone(DEFAULT_LINE_AXIS_LINE) },
  splitLine: { ...clone(DEFAULT_LINE_SPLIT_LINE) },
  unitLabelStyle: {},
  groupStyle: {},
  breakStyle: {},
  min: undefined,
  max: undefined,
  splitNumber: 5,
  minInterval: 0,
  zoomable: false,
  rectSelectable: true,
  pannable: false,
  scrollMode: '',
  sliderVisible: true,
  zoomDoubleClickResetable: true,
  sliderStyle: {},
  markLines: [],
  piecewise: [],
}
export const DEFAULT_LINE_Y_AXIS = {
  type: 'value',
  name: '纵轴对象1',
  reverse: false,
  visible: true,
  bodyGap: 2,
  position: 'left',
  axisLabel: { ...clone(DEFAULT_LINE_AXIS_LABEL), axisGap: 6 },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK) },
  axisLine: { ...clone(DEFAULT_LINE_AXIS_LINE) },
  splitLine: { ...clone(DEFAULT_LINE_SPLIT_LINE) },
  unitLabelStyle: {},
  groupStyle: {},
  breakStyle: {},
  min: undefined,
  max: undefined,
  splitNumber: 5,
  minInterval: 0,
  zoomable: false,
  rectSelectable: true,
  pannable: false,
  scrollMode: '',
  sliderVisible: true,
  zoomDoubleClickResetable: true,
  sliderStyle: {},
  markLines: [],
  piecewise: [],
}

export const DEFAULT_LINE_STYLE: LineRecord = {
  color: '',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'butt',
  join: 'round',
  splitDashStyle: { splitValue: 0, firstPattern: [], secondPattern: [] },
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}
export const DEFAULT_LINE_ITEM_STYLE: LineRecord = {
  visible: false,
  type: 'circle',
  image: '',
  width: 5,
  height: 5,
  offsetX: 0,
  offsetY: 0,
  borderWidth: 1,
  borderColor: '',
  background: '',
  getBackground: '',
  getBorderColor: '',
  draw: '',
}
export const DEFAULT_LINE_AREA_STYLE: LineRecord = {
  color: '',
  image: '',
  origin: 'auto',
  anotherTag: '',
  fallColor: '',
  onBoundary: false,
}
export const DEFAULT_LINE_LABEL_STYLE: LineRecord = {
  visible: false,
  useStack: true,
  useInterval: false,
  clip: false,
  position: 'top',
  color: '',
  fitColors: false,
  font: '14px sans-serif, Arial',
  precision: 0,
  formatter: '',
  getFormatter: '',
  offsetX: 0,
  offsetY: 0,
  getColor: '',
  draw: '',
  rich: [],
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}
export const DEFAULT_LINE_HOVER_STYLE: LineRecord = { focusable: false, blurOpacity: 0.5 }
export const DEFAULT_LINE_RECT_SELECT_STYLE: LineRecord = {
  background: 'rgba(138,165,212,0.14)',
  borderStyle: { color: 'rgb(0,225,255)', width: 0.8, pattern: [], dashOffset: 0, cap: 'butt' },
}
export const DEFAULT_LINE_EMPTY_STYLE: LineRecord = { image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0 }
export const DEFAULT_LINE_LEGEND_STYLE: LineRecord = {
  visible: true,
  orientation: 'top',
  boxDirection: 'left-top',
  autoSize: false,
  visibleToggleEnabled: true,
  size: 24,
  themeClass: '',
  align: 'center',
  vAlign: 'middle',
  hGap: 20,
  vGap: 5,
  padding: [2, 2, 2, 2],
  labelStyle: { color: '', font: '14px arial, sans-serif', overflow: 'clip', ellipsis: '...', padding: [0, 0, 0, 0], borderWidth: 0, borderDashOffset: 0, cornerRadius: 0 },
  itemStyle: { padding: [0, 0, 0, 0], backgroundImage: '' },
  iconStyle: { orientation: 'left', gap: 10, icon: '', iconBlend: true, width: 12, height: 12, offsetX: 0, offsetY: 0, cornerRadius: [2, 2, 2, 2], draw: '' },
  hoverStyle: { labelColor: '' },
  invisibleStyle: { labelColor: 'rgb(207,207,207)', iconColor: 'rgb(207,207,207)' },
  scrollbarStyle: {},
  toolTipEnabled: true,
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  getItemSize: '',
  handleEvent: '',
}
export const DEFAULT_LINE_DATA_FILTERING_STYLE: LineRecord = { start: 0, count: 0 }
export const DEFAULT_LINE_POINTER_STYLE: LineRecord = {
  type: 'background',
  color: 'rgba(29,74,140,0.30)',
  image: '',
  lineStyle: { width: 1, pattern: [], dashOffset: 0, cap: 'butt', shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
  onTop: false,
}
export const DEFAULT_LINE_TOOLTIP_OPTION: LineRecord = {
  themeClass: '',
  background: 'rgba(0,85,204,0.70)',
  backgroundImage: '',
  titleVisible: true,
  titleBackground: 'rgb(0,85,204)',
  hPadding: 8,
  vPadding: 0,
  titleHeight: 20,
  itemHeight: 20,
  vGap: 0,
  labelStyle: { color: 'rgb(232,242,255)', font: '14px arial, sans-serif', labelValueGap: 6, useSeriesColor: false, titleColor: '', titleFont: '14px arial, sans-serif', titleFormatter: '', titleAlign: 'center', nameColor: '', nameFont: '', colonVisible: true, nameFormatter: '', getNameFormatter: '', valueUseSeriesColor: false, valueColor: '', valueFont: '', valueFormatter: '', getValueFormatter: '', getValueColor: '', unitUseSeriesColor: false, unitColor: '', unitFont: '', unitAlign: 'right', shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
  iconStyle: { width: 6, height: 6, offsetX: 0, offsetY: 0, cornerRadius: [2, 2, 2, 2], gap: 4, backgroundVisible: true, borderWidth: 0, borderColorBrightness: 40, icon: '', iconBlend: true, getIcon: '' },
  borderStyle: { color: 'rgb(70,104,179)', width: 0.8, pattern: [], dashOffset: 0, cap: 'butt', join: 'round', cornerRadius: [2, 2, 2, 2] },
  getOption: '',
}
export const DEFAULT_LINE_LOADING_STYLE: LineRecord = DEFAULT_LOADING_STYLE
export const DEFAULT_LINE_TRANSITION: LineRecord = { enabled: true, duration: 500, frames: undefined, easing: '' }
export const DEFAULT_LINE_FOCUS_STYLE: LineRecord = { focusable: false, blurOpacity: 0.5 }
export const DEFAULT_LINE_VISUAL_MAP: LineRecord = clone(DEFAULT_VISUAL_MAP)
export const DEFAULT_LINE_BAR_STYLE: LineRecord = { barWidth: 0, barGap: 0, categoryPadding: 0, image: '', imageBlend: false, barType: '', dashPattern: [3, 2], zebraAngle: 45, zebraLineWidth: 6, zebraGap: 2, cylinderBrightness: 30, cylinderTopBrightness: -15, cuboidRightBrightness: -15, cuboidTopBrightness: -30, perspectiveRatio: 0.25, topLineWidth: 2, topLineBrightness: 30, topLineColor: '', towerRatio: 0.75, containerVisible: false, containerOpacity: 0.15, fitColors: false, borderStyle: {}, areaColor: '', areaExtendSize: 20, areaImage: '', areaBorderStyle: {}, shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3, draw: '', getBackground: '' }
export const DEFAULT_LINE_SCATTER_STYLE: LineRecord = { type: 'circle', image: '', imageBlend: false, size: 5, maxSize: 0, fitColors: false, background: '', borderWidth: 1, borderColor: '', getSize: '', getBackground: '', getBorderColor: '', draw: '' }

export interface LineAxisConfig {
  [key: string]: unknown
  type: string
  name: string
  position: string
  visible: boolean
  reverse: boolean
  min?: number
  max?: number
  splitNumber: number
  boundaryMode: boolean
  bodyGap: number
  axisLabel: LineRecord
  axisTick: LineRecord
  axisLine: LineRecord
  splitLine: LineRecord
  unitLabelStyle: LineRecord
  groupStyle: LineRecord
  markLines: LineRecord[]
  piecewise: LineRecord[]
}

export interface LineChartConfig {
  [key: string]: unknown
  themeClass: string
  horizontal?: boolean
  colors: string[]
  padding: number[]
  backgroundImage: string
  seriesModelUseTheme: boolean
  mainAxisProperty: string
  yAsMainAxis: boolean
  loading: boolean
  loadingStyle: LineRecord
  transition: LineRecord
  focusStyle: LineRecord
  visualMap: LineRecord
  hoverStyle: LineRecord
  rectSelectStyle: LineRecord
  emptyStyle: LineRecord
  legendStyle: LineRecord
  dataFilteringStyle: LineRecord
  labelStyle: LineRecord
  itemStyle: LineRecord
  lineStyle: LineRecord
  barStyle: LineRecord
  scatterStyle: LineRecord
  toolTipTrigger: string
  pointerStyle: LineRecord
  toolTipEnabled: boolean
  toolTipOption: LineRecord
  isVisible: string
  bottomPainter: string
  topPainter: string
  handleEvent: string
  xAxisList: LineAxisConfig[]
  yAxisList: LineAxisConfig[]
}

function normalizeAxisLabel(raw: unknown, base: LineRecord): LineRecord {
  const r = asRecord(raw)
  return {
    ...clone(base), ...r,
    visible: bool(r.visible, bool(base.visible, true)),
    font: str(r.font, str(base.font, '12px arial, sans-serif')),
    color: r.color ?? base.color ?? 'rgb(121,165,209)',
    lineHeight: Math.max(0, num(r.lineHeight, 0)),
    axisGap: num(r.axisGap, num(base.axisGap, 0)),
    angle: num(r.angle, 0),
    offsetX: num(r.offsetX, 0), offsetY: num(r.offsetY, 0),
    interval: Math.max(0, num(r.interval, 0)),
    precision: Math.max(0, num(r.precision, 0)),
    formatter: str(r.formatter, ''),
    getFormatter: str(r.getFormatter, ''),
    rich: Array.isArray(r.rich) ? r.rich : [],
    padding: cornerArray(r.padding, [0, 0, 0, 0]),
    width: Math.max(0, num(r.width, 0)), height: Math.max(0, num(r.height, 0)),
    background: str(r.background, ''), draw: str(r.draw, ''),
    borderColor: str(r.borderColor, ''), borderWidth: Math.max(0, num(r.borderWidth, 0)),
    borderPattern: dashPattern(r.borderPattern), borderDashOffset: num(r.borderDashOffset, 0),
    cornerRadius: num(r.cornerRadius, 0),
    shadowColor: str(r.shadowColor, ''), shadowBlur: Math.max(0, num(r.shadowBlur, 6)),
    shadowOffsetX: num(r.shadowOffsetX, 3), shadowOffsetY: num(r.shadowOffsetY, 3),
  }
}
function normalizeAxisTick(raw: unknown, base: LineRecord): LineRecord {
  const r = asRecord(raw)
  return { ...clone(base), ...r, visible: bool(r.visible, bool(base.visible, false)), inside: bool(r.inside, false), color: r.color ?? base.color, interval: Math.max(0, num(r.interval, 0)), length: Math.max(0, num(r.length, 3)), width: Math.max(0, num(r.width, 1)), pattern: dashPattern(r.pattern), dashOffset: num(r.dashOffset, 0) }
}
function normalizeAxisLine(raw: unknown, base: LineRecord): LineRecord {
  const r = asRecord(raw)
  return { ...clone(base), ...r, visible: bool(r.visible, bool(base.visible, false)), color: r.color ?? base.color, width: Math.max(0, num(r.width, 1)), pattern: dashPattern(r.pattern), dashOffset: num(r.dashOffset, 0), onZero: bool(r.onZero, true) }
}
function normalizeSplitLine(raw: unknown, base: LineRecord): LineRecord {
  const r = asRecord(raw)
  return { ...clone(base), ...r, visible: bool(r.visible, bool(base.visible, true)), color: r.color ?? base.color, interval: Math.max(0, num(r.interval, 0)), width: Math.max(0, num(r.width, 1)), pattern: dashPattern(r.pattern), dashOffset: num(r.dashOffset, 0), areaWidth: Math.max(0, num(r.areaWidth, 0)), areaColor: r.areaColor ?? '', areaImage: str(r.areaImage, ''), minorLineCount: Math.max(0, num(r.minorLineCount, 0)), minorLineStyle: asRecord(r.minorLineStyle) }
}
function normalizeAxis(raw: unknown, fallback: typeof DEFAULT_LINE_X_AXIS | typeof DEFAULT_LINE_Y_AXIS): LineAxisConfig {
  const r = asRecord(raw)
  const base = fallback as LineRecord
  return {
    ...clone(base), ...r,
    type: str(r.type, str(base.type, 'value')),
    name: str(r.name, str(base.name, '')),
    position: str(r.position, str(base.position, 'left')) || str(base.position, 'left'),
    visible: bool(r.visible, true),
    reverse: bool(r.reverse, false),
    min: r.min !== undefined && r.min !== null && Number.isFinite(Number(r.min)) ? Number(r.min) : undefined,
    max: r.max !== undefined && r.max !== null && Number.isFinite(Number(r.max)) ? Number(r.max) : undefined,
    splitNumber: Math.max(1, Math.round(num(r.splitNumber, 5))),
    boundaryMode: bool(r.boundaryMode, true),
    bodyGap: num(r.bodyGap, 2),
    axisLabel: normalizeAxisLabel(r.axisLabel, base.axisLabel as LineRecord),
    axisTick: normalizeAxisTick(r.axisTick, base.axisTick as LineRecord),
    axisLine: normalizeAxisLine(r.axisLine, base.axisLine as LineRecord),
    splitLine: normalizeSplitLine(r.splitLine, base.splitLine as LineRecord),
    unitLabelStyle: asRecord(r.unitLabelStyle),
    groupStyle: asRecord(r.groupStyle),
    markLines: Array.isArray(r.markLines) ? (r.markLines as LineRecord[]) : [],
    piecewise: Array.isArray(r.piecewise) ? (r.piecewise as LineRecord[]) : [],
  }
}

function normalizeLineStyle(raw: unknown, base: LineRecord = DEFAULT_LINE_STYLE): LineRecord {
  const r = asRecord(raw)
  return {
    ...clone(base), ...r,
    color: r.color ?? base.color ?? '',
    width: Math.max(0, num(r.width, num(base.width, 1))),
    pattern: r.pattern !== undefined ? dashPattern(r.pattern) : dashPattern(base.pattern),
    dashOffset: num(r.dashOffset, num(base.dashOffset, 0)),
    cap: ['butt', 'round', 'square'].includes(String(r.cap)) ? r.cap : str(base.cap, 'butt'),
    join: ['miter', 'round', 'bevel'].includes(String(r.join)) ? r.join : str(base.join, 'round'),
    splitDashStyle: { splitValue: 0, firstPattern: [], secondPattern: [], ...asRecord(base.splitDashStyle), ...asRecord(r.splitDashStyle) },
    shadowColor: str(r.shadowColor, str(base.shadowColor, '')),
    shadowBlur: Math.max(0, num(r.shadowBlur, num(base.shadowBlur, 6))),
    shadowOffsetX: num(r.shadowOffsetX, num(base.shadowOffsetX, 3)),
    shadowOffsetY: num(r.shadowOffsetY, num(base.shadowOffsetY, 3)),
  }
}
function normalizeItemStyle(raw: unknown, base: LineRecord = DEFAULT_LINE_ITEM_STYLE): LineRecord {
  const r = asRecord(raw)
  return {
    ...clone(base), ...r,
    visible: bool(r.visible, bool(base.visible, false)),
    type: ['circle', 'rect', 'triangle', 'diamond'].includes(String(r.type)) ? r.type : 'circle',
    image: str(r.image, ''),
    width: Math.max(0, num(r.width, 5)),
    height: Math.max(0, num(r.height, 5)),
    offsetX: num(r.offsetX, 0), offsetY: num(r.offsetY, 0),
    borderWidth: Math.max(0, num(r.borderWidth, 1)),
    borderColor: r.borderColor ?? '', background: r.background ?? '',
    getBackground: str(r.getBackground, ''), getBorderColor: str(r.getBorderColor, ''), draw: str(r.draw, ''),
  }
}
function normalizeAreaStyle(raw: unknown, base: LineRecord = DEFAULT_LINE_AREA_STYLE): LineRecord {
  const r = asRecord(raw)
  return { ...clone(base), ...r, color: r.color ?? '', image: str(r.image, ''), origin: ['auto', 'start', 'end', 'previous', 'another'].includes(String(r.origin)) ? r.origin : 'auto', anotherTag: str(r.anotherTag, ''), fallColor: r.fallColor ?? '', onBoundary: bool(r.onBoundary, false) }
}
function normalizeLabelStyle(raw: unknown, base: LineRecord = DEFAULT_LINE_LABEL_STYLE): LineRecord {
  const r = asRecord(raw)
  const positions = ['left', 'right', 'top', 'bottom', 'center', 'insideLeft', 'insideRight', 'insideTop', 'insideBottom', 'end', 'insideEnd', 'outsideEnd']
  const position = positions.includes(String(r.position))
    ? String(r.position)
    : positions.includes(String(base.position)) ? String(base.position) : 'top'
  return {
    ...clone(base), ...r,
    visible: r.visible !== undefined ? bool(r.visible, bool(base.visible, false)) : bool(base.visible, false),
    useStack: r.useStack !== undefined ? bool(r.useStack, bool(base.useStack, true)) : bool(base.useStack, true),
    useInterval: r.useInterval !== undefined ? bool(r.useInterval, bool(base.useInterval, false)) : bool(base.useInterval, false),
    clip: r.clip !== undefined ? bool(r.clip, bool(base.clip, false)) : bool(base.clip, false),
    position,
    color: r.color !== undefined ? r.color : (base.color ?? ''),
    fitColors: r.fitColors !== undefined ? bool(r.fitColors, bool(base.fitColors, false)) : bool(base.fitColors, false),
    font: str(r.font, str(base.font, '14px sans-serif, Arial')),
    precision: Math.max(0, num(r.precision, num(base.precision, 0))),
    formatter: str(r.formatter, str(base.formatter, '')),
    getFormatter: str(r.getFormatter, str(base.getFormatter, '')),
    offsetX: num(r.offsetX, num(base.offsetX, 0)),
    offsetY: num(r.offsetY, num(base.offsetY, 0)),
    getColor: str(r.getColor, str(base.getColor, '')),
    draw: str(r.draw, str(base.draw, '')),
    rich: Array.isArray(r.rich) ? r.rich : (Array.isArray(base.rich) ? clone(base.rich) : []),
    shadowColor: str(r.shadowColor, str(base.shadowColor, '')),
    shadowBlur: Math.max(0, num(r.shadowBlur, num(base.shadowBlur, 6))),
    shadowOffsetX: num(r.shadowOffsetX, num(base.shadowOffsetX, 3)),
    shadowOffsetY: num(r.shadowOffsetY, num(base.shadowOffsetY, 3)),
  }
}

export function createDefaultLineChartConfig(): LineChartConfig {
  return {
    themeClass: '',
    horizontal: false,
    colors: [...LINE_CHART_DEFAULT_COLORS],
    padding: [0, 0, 0, 0],
    backgroundImage: '',
    seriesModelUseTheme: false,
    mainAxisProperty: '',
    yAsMainAxis: false,
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: clone(DEFAULT_LINE_TRANSITION),
    focusStyle: clone(DEFAULT_LINE_FOCUS_STYLE),
    visualMap: clone(DEFAULT_LINE_VISUAL_MAP),
    hoverStyle: clone(DEFAULT_LINE_HOVER_STYLE),
    rectSelectStyle: clone(DEFAULT_LINE_RECT_SELECT_STYLE),
    emptyStyle: clone(DEFAULT_LINE_EMPTY_STYLE),
    legendStyle: clone(DEFAULT_LINE_LEGEND_STYLE),
    dataFilteringStyle: clone(DEFAULT_LINE_DATA_FILTERING_STYLE),
    labelStyle: clone(DEFAULT_LINE_LABEL_STYLE),
    itemStyle: clone(DEFAULT_LINE_ITEM_STYLE),
    lineStyle: clone(DEFAULT_LINE_STYLE),
    barStyle: clone(DEFAULT_LINE_BAR_STYLE),
    scatterStyle: clone(DEFAULT_LINE_SCATTER_STYLE),
    toolTipTrigger: 'axis',
    pointerStyle: clone(DEFAULT_LINE_POINTER_STYLE),
    toolTipEnabled: true,
    toolTipOption: clone(DEFAULT_LINE_TOOLTIP_OPTION),
    isVisible: '',
    bottomPainter: '',
    topPainter: '',
    handleEvent: '',
    xAxisList: [normalizeAxis(DEFAULT_LINE_X_AXIS, DEFAULT_LINE_X_AXIS)],
    yAxisList: [normalizeAxis(DEFAULT_LINE_Y_AXIS, DEFAULT_LINE_Y_AXIS)],
  }
}

export function resolveLineChartConfig(widgetConfig: Record<string, any> | undefined, node?: Node2D): LineChartConfig {
  const wc = asRecord(widgetConfig)
  const hasConfig = wc.lineChartConfig && typeof wc.lineChartConfig === 'object' && !Array.isArray(wc.lineChartConfig)
  const raw = hasConfig ? asRecord(wc.lineChartConfig) : asRecord(wc)
  const chart = asRecord(wc.chartConfig)
  const base = createDefaultLineChartConfig()
  const rawAxisLabel = asRecord(raw.labelStyle)
  const legacyLabel = {
    ...(chart.showLabel !== undefined ? { visible: bool(chart.showLabel, false) } : {}),
    ...(chart.labelColor !== undefined ? { color: chart.labelColor } : {}),
    ...(chart.labelFontSize !== undefined ? { font: `${num(chart.labelFontSize, 14)}px sans-serif, Arial` } : {}),
  }
  const rawLine = asRecord(raw.lineStyle)
  const legacyLine = chart.lineWidth !== undefined ? { width: num(chart.lineWidth, 1) } : {}
  const rawItem = asRecord(raw.itemStyle)
  const legacyItem = chart.showSymbol !== undefined ? { visible: bool(chart.showSymbol, true), type: str(chart.symbolType, 'circle'), width: num(chart.symbolSize, 5), height: num(chart.symbolSize, 5) } : {}
  const rawHover = asRecord(raw.hoverStyle)
  const rawTooltip = asRecord(raw.toolTipOption)
  const rawLegend = asRecord(raw.legendStyle)
  const xListRaw = Array.isArray(raw.xAxisList) && raw.xAxisList.length > 0 ? raw.xAxisList : base.xAxisList
  const yListRaw = Array.isArray(raw.yAxisList) && raw.yAxisList.length > 0 ? raw.yAxisList : base.yAxisList
  const resolved: LineChartConfig = {
    themeClass: str(raw.themeClass, ''),
    horizontal: bool(raw.horizontal, false),
    colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? raw.colors.map((v: unknown) => String(v ?? '')).filter(Boolean) : Array.isArray(chart.colors) && chart.colors.length > 0 ? chart.colors.map((v: unknown) => String(v ?? '')) : base.colors,
    padding: cornerArray(raw.padding, [0, 0, 0, 0]),
    backgroundImage: str(raw.backgroundImage, ''),
    seriesModelUseTheme: bool(raw.seriesModelUseTheme, false),
    mainAxisProperty: str(raw.mainAxisProperty, ''),
    yAsMainAxis: bool(raw.yAsMainAxis, false),
    loading: bool(raw.loading, false),
    loadingStyle: createLoadingStyle(raw.loadingStyle, base.loadingStyle),
    transition: { ...clone(base.transition), ...asRecord(raw.transition), enabled: bool(asRecord(raw.transition).enabled, true), duration: Math.max(0, num(asRecord(raw.transition).duration, 500)), easing: str(asRecord(raw.transition).easing, '') },
    focusStyle: { ...clone(base.focusStyle), ...asRecord(raw.focusStyle), focusable: bool(asRecord(raw.focusStyle).focusable, false), blurOpacity: Math.max(0, Math.min(1, num(asRecord(raw.focusStyle).blurOpacity, 0.5))) },
    visualMap: normalizeVisualMap(raw.visualMap),
    hoverStyle: { ...clone(base.hoverStyle), ...rawHover, focusable: bool(rawHover.focusable, false), blurOpacity: Math.max(0, Math.min(1, num(rawHover.blurOpacity, 0.5))) },
    rectSelectStyle: { ...clone(base.rectSelectStyle), ...asRecord(raw.rectSelectStyle), background: asRecord(raw.rectSelectStyle).background ?? base.rectSelectStyle.background, borderStyle: { ...asRecord(base.rectSelectStyle.borderStyle), ...asRecord(asRecord(raw.rectSelectStyle).borderStyle) } },
    emptyStyle: { ...clone(base.emptyStyle), ...asRecord(raw.emptyStyle), image: str(asRecord(raw.emptyStyle).image, 'drawing.emptyList') || 'drawing.emptyList', width: Math.max(0, num(asRecord(raw.emptyStyle).width, 130)), height: Math.max(0, num(asRecord(raw.emptyStyle).height, 135)), offsetX: num(asRecord(raw.emptyStyle).offsetX, 0), offsetY: num(asRecord(raw.emptyStyle).offsetY, 0) },
    legendStyle: { ...clone(base.legendStyle), ...rawLegend, labelStyle: { ...clone(base.legendStyle.labelStyle), ...asRecord(rawLegend.labelStyle) }, iconStyle: { ...clone(base.legendStyle.iconStyle), ...asRecord(rawLegend.iconStyle) }, itemStyle: { ...clone(base.legendStyle.itemStyle), ...asRecord(rawLegend.itemStyle) }, invisibleStyle: { ...clone(base.legendStyle.invisibleStyle), ...asRecord(rawLegend.invisibleStyle) } },
    dataFilteringStyle: { ...clone(base.dataFilteringStyle), ...asRecord(raw.dataFilteringStyle), start: Math.max(0, Math.round(num(asRecord(raw.dataFilteringStyle).start, 0))), count: Math.max(0, Math.round(num(asRecord(raw.dataFilteringStyle).count, 0))) },
    labelStyle: normalizeLabelStyle({ ...legacyLabel, ...rawAxisLabel }),
    itemStyle: normalizeItemStyle({ ...legacyItem, ...rawItem }),
    lineStyle: normalizeLineStyle({ ...legacyLine, ...rawLine }),
    barStyle: { ...clone(base.barStyle), ...asRecord(raw.barStyle), borderStyle: { ...asRecord(base.barStyle.borderStyle), ...asRecord(asRecord(asRecord(raw.barStyle).borderStyle)) }, areaBorderStyle: { ...asRecord(asRecord(raw.barStyle).areaBorderStyle) } },
    scatterStyle: { ...clone(base.scatterStyle), ...asRecord(raw.scatterStyle), size: Math.max(0, num(asRecord(raw.scatterStyle).size, 5)) },
    toolTipTrigger: ['axis', 'item', 'series', ''].includes(String(raw.toolTipTrigger ?? 'axis')) ? String(raw.toolTipTrigger ?? 'axis') : 'axis',
    pointerStyle: { ...clone(base.pointerStyle), ...asRecord(raw.pointerStyle), type: ['background', 'line', 'cross', ''].includes(String(asRecord(raw.pointerStyle).type ?? 'background')) ? String(asRecord(raw.pointerStyle).type ?? 'background') : 'background', color: asRecord(raw.pointerStyle).color ?? base.pointerStyle.color, lineStyle: { ...asRecord(base.pointerStyle.lineStyle), ...asRecord(asRecord(raw.pointerStyle).lineStyle) } },
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipOption: { ...clone(base.toolTipOption), ...rawTooltip, labelStyle: { ...clone(base.toolTipOption.labelStyle), ...asRecord(rawTooltip.labelStyle) }, iconStyle: { ...clone(base.toolTipOption.iconStyle), ...asRecord(rawTooltip.iconStyle) }, borderStyle: { ...clone(base.toolTipOption.borderStyle), ...asRecord(rawTooltip.borderStyle) } },
    isVisible: str(raw.isVisible, ''),
    bottomPainter: str(raw.bottomPainter, ''),
    topPainter: str(raw.topPainter, ''),
    handleEvent: str(raw.handleEvent, ''),
    xAxisList: xListRaw.map((entry: unknown) => normalizeAxis(entry, DEFAULT_LINE_X_AXIS)),
    yAxisList: yListRaw.map((entry: unknown) => normalizeAxis(entry, DEFAULT_LINE_Y_AXIS)),
  }
  const lineLikeArea = !node || node.type === 'chart-line' || node.type === 'chart-area' || node.type === 'chart-stacked-area'
  if (lineLikeArea) {
    resolved.horizontal = Boolean(resolved.horizontal) !== Boolean(resolved.yAsMainAxis)
    resolved.colors = resolveChartThemeColors(resolved as unknown as Record<string, unknown>, resolved.colors)
  }
  return resolved
}

export interface LineSeriesData {
  index: number
  name: string
  displayName: string
  tag: string
  type: string
  visible: boolean
  legendVisible: boolean
  data: number[]
  smooth: number
  stack: string
  unit: string
  step: string
  connectNulls: boolean
  xAxisIndex: number
  yAxisIndex: number
  lineStyle: LineRecord
  areaStyle: LineRecord
  itemStyle: LineRecord
  labelStyle: LineRecord
  barStyle: LineRecord
  scatterStyle: LineRecord
  histogramStyle: LineRecord
  candlestickStyle: LineRecord
  boxplotStyle: LineRecord
  waterfallStyle: LineRecord
  rangeBarStyle: LineRecord
  barWidth: number
  barOffset: number
  clip: boolean
  sampling: string
  samplingThreshold: number
  usePiecewise: boolean
  accessType: string
  getValue: string
  bottomPainter: string
  topPainter: string
  legendIcon: string
  legendIconWidth: number
  legendIconHeight: number
  markLines: LineRecord[]
  markAreas: LineRecord[]
  raw: LineRecord
  color: string
}

export function getLineCategories(node: Node2D | undefined, _config?: LineChartConfig): string[] {
  const raw = node?.chartData?.categories
  if (Array.isArray(raw) && raw.length > 0) return raw.map((c) => String(c ?? ''))
  return [...LINE_CHART_DEFAULT_CATEGORIES]
}

function normalizeSeriesType(raw: unknown): string {
  const value = String(raw || 'line')
  if (value === 'percentageBar') return 'percentBar'
  if (value === 'area') return 'area'
  if (['line', 'bar', 'scatter', 'percentBar', 'histogram', 'candlestick', 'boxplot', 'rangeBar'].includes(value)) return value
  return 'line'
}

export function getLineSeries(node: Node2D | undefined, config: LineChartConfig): LineSeriesData[] {
  const raw = Array.isArray(node?.chartData?.series) && node!.chartData!.series!.length > 0 ? node!.chartData!.series! : LINE_CHART_DEFAULT_SERIES
  return raw.map((entry, index) => {
    const r = asRecord(entry)
    const dataRaw = Array.isArray(r.data) ? r.data : []
    const color = typeof r.color === 'string' && r.color.trim() ? r.color : config.colors[index % config.colors.length] || '#69c1f2'
    const legacy = asRecord(r.style)
    const legacyLine = legacy.lineWidth !== undefined
      ? { width: num(legacy.lineWidth, 1), ...(legacy.lineType === 'dashed' ? { pattern: [4, 4] } : legacy.lineType === 'dotted' ? { pattern: [1, 3] } : {}) }
      : {}
    const legacyItem = legacy.showSymbol !== undefined
      ? { visible: bool(legacy.showSymbol, true), type: str(legacy.symbolType, 'circle'), width: num(legacy.symbolSize, 5), height: num(legacy.symbolSize, 5) }
      : {}
    const legacyArea = legacy.areaOpacity !== undefined
      ? { color: `rgba(105,193,242,${Math.max(0, Math.min(1, num(legacy.areaOpacity, 0.2)))})` }
      : {}
    const legacyLabel = legacy.showLabel !== undefined ? { visible: bool(legacy.showLabel, false) } : {}
    const seriesType = normalizeSeriesType(r.seriesType ?? r.type ?? 'line')
    const series: LineSeriesData = {
      index,
      name: str(r.name, `value${index === 0 ? '' : index + 1}`),
      displayName: str(r.displayName ?? r.label, str(r.name, `value${index === 0 ? '' : index + 1}`)),
      tag: str(r.tag, ''),
      type: seriesType,
      visible: bool(r.visible, true),
      legendVisible: bool(r.legendVisible, true),
      data: dataRaw.map((v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? Number.NaN : Number(v))),
      smooth: Math.max(0, Math.min(1, r.smooth !== undefined ? num(r.smooth, 0) : legacy.smooth ? 1 : 0)),
      stack: str(r.stack ?? legacy.stack, ''),
      unit: str(r.unit, ''),
      step: ['start', 'end', 'middle'].includes(String(r.step)) ? String(r.step) : '',
      connectNulls: bool(r.connectNulls, true),
      xAxisIndex: Math.max(0, Math.round(num(r.xAxisIndex, 0))),
      yAxisIndex: Math.max(0, Math.round(num(r.yAxisIndex, 0))),
      lineStyle: normalizeLineStyle({ ...legacyLine, ...asRecord(r.lineStyle) }, { ...config.lineStyle, color }),
      areaStyle: normalizeAreaStyle({ ...legacyArea, ...asRecord(r.areaStyle) }),
      itemStyle: normalizeItemStyle({ ...legacyItem, ...asRecord(r.itemStyle) }, config.itemStyle),
      labelStyle: normalizeLabelStyle({ ...legacyLabel, ...asRecord(r.labelStyle) }, config.labelStyle),
      barStyle: { ...clone(config.barStyle), ...asRecord(r.barStyle) },
      scatterStyle: { ...clone(config.scatterStyle), ...asRecord(r.scatterStyle) },
      histogramStyle: { fitColors: false, borderStyle: {}, getBackground: '', ...asRecord(r.histogramStyle) },
      candlestickStyle: { width: 0, negativeColor: '', lineStyle: { color: '', width: 1, pattern: [], dashOffset: 0, cap: 'butt' }, ...asRecord(r.candlestickStyle) },
      boxplotStyle: { fitColors: false, width: 20, endLineLength: 12, upperBackground: '', lowerBackground: '', borderStyle: { width: 1 }, medianLineStyle: {}, meanLineStyle: { pattern: [2, 2] }, ...asRecord(r.boxplotStyle) },
      waterfallStyle: { enabled: false, waterfallColor: '', fallLineStyle: { width: 1, color: '', pattern: [], cap: 'butt' }, labelStyle: {}, ...asRecord(r.waterfallStyle) },
      rangeBarStyle: { barGap: 0, categoryPadding: 0, image: '', imageBlend: false, fitColors: false, ...asRecord(r.rangeBarStyle) },
      barWidth: Math.max(0, num(r.barWidth, 0)),
      barOffset: num(r.barOffset, 0),
      clip: bool(r.clip, false),
      sampling: ['lttb', 'avg', 'max', 'min'].includes(String(r.sampling)) ? String(r.sampling) : '',
      samplingThreshold: Math.max(0, num(r.samplingThreshold, 0)),
      usePiecewise: bool(r.usePiecewise, true),
      accessType: ['a', 's', 'p'].includes(String(r.accessType)) ? String(r.accessType) : 'a',
      getValue: str(r.getValue, ''),
      bottomPainter: str(r.bottomPainter, ''),
      topPainter: str(r.topPainter, ''),
      legendIcon: str(r.icon, ''),
      legendIconWidth: Math.max(0, num(r.iconWidth, 12)),
      legendIconHeight: Math.max(0, num(r.iconHeight, 12)),
      markLines: Array.isArray(r.markLines) ? (r.markLines as LineRecord[]) : [],
      markAreas: Array.isArray(r.markAreas) ? (r.markAreas as LineRecord[]) : [],
      raw: r,
      color,
    }
    const lineLikeArea = !node || node.type === 'chart-line' || node.type === 'chart-area' || node.type === 'chart-stacked-area'
    if (lineLikeArea && config.seriesModelUseTheme) {
      const themeColor = config.colors[index % Math.max(1, config.colors.length)] || series.color
      series.color = themeColor
      series.lineStyle = { ...clone(config.lineStyle) }
      series.itemStyle = clone(config.itemStyle)
      series.labelStyle = clone(config.labelStyle)
      series.barStyle = clone(config.barStyle)
      series.scatterStyle = clone(config.scatterStyle)
      if (!series.lineStyle.color) series.lineStyle.color = themeColor
    }
    return series
  })
}

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1
  const exp = Math.floor(Math.log10(raw))
  const pow = 10 ** exp
  const frac = raw / pow
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10
  return nice * pow
}

export interface LineAxisScale { min: number; max: number; step: number; ticks: number[] }
export interface LineChartLayout {
  config: LineChartConfig
  categories: string[]
  series: LineSeriesData[]
  plot: { x: number; y: number; width: number; height: number }
  w: number
  h: number
  yScale: LineAxisScale
  yAxes: Array<{ axis: LineAxisConfig; scale: LineAxisScale }>
  xAxes: LineAxisConfig[]
  xScales?: Array<{ axis: LineAxisConfig; scale: LineAxisScale }>
  horizontal?: boolean
  yPositions?: number[]
  xPositions: number[]
  xLabels: string[]
  seriesLayout: Array<{ series: LineSeriesData; points: Array<{ x: number; y: number; value: number; defined: boolean; index: number; color: string }> }>
  legendItems: Array<{ seriesIndex: number; name: string; x: number; y: number; width: number; height: number; color: string; visible: boolean }>
  xAxis: LineAxisConfig | null
  yAxis: LineAxisConfig | null
}

function formatAxisNum(v: number): string {
  const rounded = Math.round(v * 1e6) / 1e6
  return String(rounded)
}

export function resolveLineChartLayout(node: Node2D, config: LineChartConfig, seriesList?: LineSeriesData[]): LineChartLayout {
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const rawCategories = getLineCategories(node, config)
  const allSeries = seriesList ?? getLineSeries(node, config)
  const categories = resolveChartMainAxisCategories(rawCategories, config.mainAxisProperty, allSeries)
  const filtering = config.dataFilteringStyle
  const start = Math.max(0, Math.min(categories.length, Math.round(num(filtering.start, 0))))
  const count = Math.max(0, Math.round(num(filtering.count, 0)))
  const xCats = count > 0 ? categories.slice(start, start + count) : categories.slice(start)
  const visibleSeries = allSeries.filter((s) => s.visible)
  const xAxes = config.xAxisList.length > 0 ? config.xAxisList : []
  const yAxisList = config.yAxisList.length > 0 ? config.yAxisList : []
  const xAxis = xAxes[0] ?? null
  const yAxis = yAxisList[0] ?? null
  const isHorizontal = Boolean(config.horizontal)
  const pad = cornerArray(config.padding, [0, 0, 0, 0])
  const xAxisVisible = xAxis?.visible !== false
  const yAxisVisible = yAxis?.visible !== false
  const xBodyGap = xAxisVisible ? Math.max(0, num(xAxis?.bodyGap, 2)) : 0
  const yBodyGap = yAxisVisible ? Math.max(0, num(yAxis?.bodyGap, 2)) : 0
  const xAxisSize = xAxisVisible ? Math.max(0, num(xAxis?.size, 0)) : 0
  const yAxisSize = yAxisVisible ? Math.max(0, num(yAxis?.size, 0)) : 0
  const topPad = 12 + (pad[0] ?? 0) + (config.legendStyle.visible ? Math.max(0, num(config.legendStyle.size, 24)) : 0) + (xAxis?.position === 'top' ? xBodyGap + xAxisSize : 0)
  const bottomPad = 28 + (pad[2] ?? 0) + (xAxis?.axisLabel?.visible ? Math.max(12, num(xAxis.axisLabel.axisGap, 10)) : 0) + (xAxis?.position !== 'top' ? xBodyGap + xAxisSize : 0)
  const leftPad = 44 + (pad[3] ?? 0) + (yAxis?.axisLabel?.visible ? Math.max(6, num(yAxis.axisLabel.axisGap, 6)) : 0) + (yAxis?.position !== 'right' ? yBodyGap + yAxisSize : 0)
  const rightPad = 20 + (pad[1] ?? 0) + (yAxis?.position === 'right' ? yBodyGap + yAxisSize : 0)
  const plot = {
    x: leftPad,
    y: topPad,
    width: Math.max(10, w - leftPad - rightPad),
    height: Math.max(10, h - topPad - bottomPad),
  }
  if (yAxis?.position === 'right') {
    plot.x = Math.max(12 + (pad[3] ?? 0), leftPad * 0.4)
    plot.width = Math.max(10, w - plot.x - (44 + (pad[1] ?? 0)))
  }
  if (xAxis?.position === 'top') {
    plot.y = Math.max(12 + (pad[0] ?? 0), 28 + (pad[0] ?? 0))
    plot.height = Math.max(10, h - plot.y - (20 + (pad[2] ?? 0)))
  }
  const clampAxisIndex = (idx: number, len: number) => len <= 0 ? 0 : Math.max(0, Math.min(len - 1, idx))
  const computeScale = (axis: LineAxisConfig | null, values: number[]): LineAxisScale => {
    let minV = Number.POSITIVE_INFINITY
    let maxV = Number.NEGATIVE_INFINITY
    for (const v of values) {
      if (Number.isFinite(v)) { minV = Math.min(minV, v); maxV = Math.max(maxV, v) }
    }
    if (!Number.isFinite(minV) || !Number.isFinite(maxV)) { minV = 0; maxV = 1 }
    const isLog = axis?.type === 'log' && minV > 0 && maxV > 0
    if (isLog) {
      let minExp = Math.floor(Math.log10(minV))
      let maxExp = Math.ceil(Math.log10(maxV))
      if (axis?.min !== undefined) minExp = Math.floor(Math.log10(Math.max(1e-12, num(axis.min, 10 ** minExp))))
      if (axis?.max !== undefined) maxExp = Math.ceil(Math.log10(Math.max(1e-12, num(axis.max, 10 ** maxExp))))
      if (maxExp <= minExp) maxExp = minExp + 1
      const ticks: number[] = []
      for (let e = minExp; e <= maxExp; e += 1) ticks.push(Math.round(10 ** e * 1e6) / 1e6)
      return { min: 10 ** minExp, max: 10 ** maxExp, step: Math.max(1, maxExp - minExp), ticks }
    }
    const getTicksCode = String(axis?.getTicks || '').trim()
    if (getTicksCode) {
      const requestedSplit = Math.max(1, Math.round(num(axis?.splitNumber, 5)))
      const custom = callListFunction(getTicksCode, ['info', 'data', 'view'], [
        { axis, min: minV, max: maxV, splitNumber: requestedSplit },
        axis,
        { width: w, height: h, id: node.id, name: node.name },
      ])
      if (Array.isArray(custom)) {
        const ticks = custom.map((v) => Number(v)).filter((v) => Number.isFinite(v)).sort((a, b) => a - b)
        if (ticks.length >= 2) {
          const min = axis?.min !== undefined ? num(axis.min, ticks[0]!) : ticks[0]!
          const max = axis?.max !== undefined ? num(axis.max, ticks[ticks.length - 1]!) : ticks[ticks.length - 1]!
          const safeMax = max > min ? max : min + 1
          const step = ticks.length > 1 ? (safeMax - min) / Math.max(1, ticks.length - 1) : 1
          return { min, max: safeMax, step, ticks }
        }
      }
    }
    if (minV === maxV) {
      if (minV === 0) maxV = 1
      else {
        const d = Math.abs(minV) * 0.1
        minV -= d
        maxV += d
      }
    }
    const splitNumber = Math.max(1, axis?.splitNumber ?? 5)
    const rawStep = (maxV - minV) / splitNumber
    const step = niceStep(rawStep)
    let niceMin = axis?.min !== undefined ? num(axis.min, minV) : Math.floor(minV / step) * step
    let niceMax = axis?.max !== undefined ? num(axis.max, maxV) : Math.ceil(maxV / step) * step
    if (niceMax <= niceMin) niceMax = niceMin + step
    const finalStep = axis?.min !== undefined && axis?.max !== undefined ? (niceMax - niceMin) / splitNumber : step
    const ticks: number[] = []
    for (let v = niceMin; v <= niceMax + finalStep * 0.001; v += finalStep) ticks.push(Math.round(v * 1e6) / 1e6)
    return { min: niceMin, max: niceMax, step: finalStep, ticks }
  }
  const valuesForAxis = (axisIdx: number) => {
    const list = visibleSeries.filter((s) => clampAxisIndex(s.yAxisIndex, yAxisList.length) === axisIdx)
    const vals: number[] = []
    const stacks = new Map<string, number>()
    for (const s of list) {
      const stackKey = s.stack ? `stack:${s.stack}` : `single:${s.index}`
      const rawRows = Array.isArray(s.raw?.ohlcRows) ? s.raw!.ohlcRows as Array<Record<string, unknown>> : []
      const rawBoxRows = Array.isArray(s.raw?.boxplotRows) ? s.raw!.boxplotRows as Array<Record<string, unknown>> : []
      for (let i = 0; i < xCats.length; i += 1) {
        if (rawRows.length > 0) {
          const row = rawRows[start + i] ?? rawRows[i]
          if (row) {
            for (const k of ['open', 'close', 'low', 'high']) {
              const v = Number(row[k])
              if (Number.isFinite(v)) vals.push(v)
            }
            continue
          }
        }
        if (rawBoxRows.length > 0) {
          const row = rawBoxRows[start + i] ?? rawBoxRows[i]
          const arr = Array.isArray(row?.values) ? row!.values as unknown[] : []
          if (arr.length >= 5) {
            for (const x of arr) { const v = Number(x); if (Number.isFinite(v)) vals.push(v) }
            continue
          }
        }
        const rawValue = s.data[start + i] ?? s.data[i]
        const v = Number(rawValue)
        if (!Number.isFinite(v)) continue
        if (s.stack) {
          const key = `${stackKey}|${i}`
          const next = (stacks.get(key) ?? 0) + v
          stacks.set(key, next)
          vals.push(next)
        } else vals.push(v)
      }
    }
    return vals
  }
  const yAxes = yAxisList.map((axis, idx) => ({ axis, scale: computeScale(axis, valuesForAxis(idx)) }))
  const n = xCats.length
  const xAxisValues = (axisIdx: number) => {
    const list = visibleSeries.filter((s) => clampAxisIndex(s.xAxisIndex, xAxes.length) === axisIdx)
    const vals: number[] = []
    for (const s of list) {
      for (let i = 0; i < xCats.length; i += 1) {
        const v = Number(s.data[start + i] ?? s.data[i])
        if (Number.isFinite(v)) vals.push(v)
      }
    }
    return vals
  }
  const xScales = isHorizontal ? xAxes.map((axis, idx) => ({ axis, scale: computeScale(axis, xAxisValues(idx)) })) : undefined
  const isHorizontalValueScale: LineAxisScale = xScales?.[0]?.scale ?? { min: 0, max: 1, step: 1, ticks: [0, 1] }
  const yScale: LineAxisScale = isHorizontal ? isHorizontalValueScale : (yAxes[0]?.scale ?? { min: 0, max: 1, step: 1, ticks: [0, 1] })
  const yPositions = isHorizontal
    ? xCats.map((_, i) => {
        const idx = yAxis?.reverse ? n - 1 - i : i
        if (n <= 1) return plot.y + plot.height / 2
        if (yAxis?.boundaryMode === false) return plot.y + (idx / (n - 1)) * plot.height
        return plot.y + ((idx + 0.5) / n) * plot.height
      })
    : undefined
  const xPositions = isHorizontal
    ? (yPositions ?? [])
    : xCats.map((_, i) => {
        const idx = xAxis?.reverse ? n - 1 - i : i
        if (n <= 1) return plot.x + plot.width / 2
        if (xAxis?.boundaryMode === false) return plot.x + (idx / (n - 1)) * plot.width
        return plot.x + ((idx + 0.5) / n) * plot.width
      })
  const seriesLayout = visibleSeries.map((series) => {
    const axisIdx = clampAxisIndex(series.yAxisIndex, yAxisList.length)
    const yEntry = yAxes[axisIdx]
    const scale = yEntry?.scale ?? yScale
    const axis = yEntry?.axis ?? yAxis
    const isLog = axis?.type === 'log' && scale.min > 0 && scale.max > 0
    const mapY = (v: number) => {
      let t: number
      if (isLog) t = (Math.log10(Math.max(v, 1e-12)) - Math.log10(scale.min)) / (Math.log10(scale.max) - Math.log10(scale.min) || 1)
      else t = (v - scale.min) / (scale.max - scale.min || 1)
      if (axis?.reverse) t = 1 - t
      return plot.y + plot.height - Math.max(0, Math.min(1, t)) * plot.height
    }
    const hAxisIdx = clampAxisIndex(series.xAxisIndex, xAxes.length)
    const hEntry = xScales?.[hAxisIdx]
    const hScale = hEntry?.scale ?? isHorizontalValueScale
    const hAxis = hEntry?.axis ?? xAxis
    const hLog = hAxis?.type === 'log' && hScale.min > 0 && hScale.max > 0
    const mapX = (v: number) => {
      let t: number
      if (hLog) t = (Math.log10(Math.max(v, 1e-12)) - Math.log10(hScale.min)) / (Math.log10(hScale.max) - Math.log10(hScale.min) || 1)
      else t = (v - hScale.min) / (hScale.max - hScale.min || 1)
      if (hAxis?.reverse) t = 1 - t
      return plot.x + Math.max(0, Math.min(1, t)) * plot.width
    }
    const points = xCats.map((_, i) => {
      const rawValue = series.data[start + i] ?? series.data[i]
      const value = rawValue === undefined ? Number.NaN : Number(rawValue)
      const defined = Number.isFinite(value)
      if (isHorizontal) {
        return {
          x: defined ? mapX(value) : plot.x,
          y: yPositions?.[i] ?? plot.y,
          value: defined ? value : Number.NaN,
          defined,
          index: i,
          color: series.color,
        }
      }
      return {
        x: xPositions[i] ?? plot.x,
        y: defined ? mapY(value) : Number.NaN,
        value: defined ? value : Number.NaN,
        defined,
        index: i,
        color: series.color,
      }
    })
    return { series, points }
  })
  const legendStyle = config.legendStyle
  const legendOrientation = str(legendStyle.orientation, 'top')
  const legendVisible = bool(legendStyle.visible, true)
  const legendSeries = allSeries.filter((s) => s.legendVisible)
  const labelStyle = asRecord(legendStyle.labelStyle)
  const iconStyle = asRecord(legendStyle.iconStyle)
  const itemStyle = asRecord(legendStyle.itemStyle)
  const normPad = (raw: unknown, fallback: number[]): [number, number, number, number] => {
    if (Array.isArray(raw) && raw.length > 0) {
      const vals = raw.map((v: unknown) => Math.max(0, num(v, 0)))
      if (vals.length === 1) return [vals[0]!, vals[0]!, vals[0]!, vals[0]!]
      if (vals.length === 2) return [vals[0]!, vals[1]!, vals[0]!, vals[1]!]
      if (vals.length === 3) return [vals[0]!, vals[1]!, vals[2]!, vals[1]!]
      return [vals[0]!, vals[1]!, vals[2]!, vals[3]!]
    }
    return [fallback[0] ?? 0, fallback[1] ?? fallback[0] ?? 0, fallback[2] ?? fallback[0] ?? 0, fallback[3] ?? fallback[1] ?? fallback[0] ?? 0]
  }
  const [pt, pr, pb, pl] = normPad(legendStyle.padding, [2, 2, 2, 2])
  const itemPad = normPad(itemStyle.padding, [0, 0, 0, 0])
  const labelPad = normPad(labelStyle.padding, [0, 0, 0, 0])
  const fontSize = Math.max(8, num(/(\d+(?:\.\d+)?)px/.exec(str(labelStyle.font, '14px'))?.[1], 14))
  const lineHeight = Math.max(1, num(labelStyle.lineHeight, 0) > 0 ? num(labelStyle.lineHeight, 0) : fontSize * 1.2)
  const iconBaseW = Math.max(0, num(iconStyle.width, 12))
  const iconBaseH = Math.max(0, num(iconStyle.height, 12))
  const iconGap = Math.max(0, num(iconStyle.gap, 10))
  const iconOrientation = String(iconStyle.orientation || 'left')
  const hGap = Math.max(0, num(legendStyle.hGap, 20))
  const vGap = Math.max(0, num(legendStyle.vGap, 5))
  const autoSize = bool(legendStyle.autoSize, false)
  const baseSize = autoSize ? 0 : Math.max(0, num(legendStyle.size, 24))
  const view = { width: w, height: h, id: node.id, name: node.name }
  const labelTextFor = (s: LineSeriesData) => {
    const lastValue = s.data.length > 0 ? s.data[s.data.length - 1] : 0
    let text = String(labelStyle.formatter || '').trim()
      ? String(labelStyle.formatter).replace(/\{a\}/g, s.displayName).replace(/\{b\}/g, String(lastValue)).replace(/\{c\}/g, String(lastValue))
      : s.displayName
    if (String(labelStyle.getFormatter || '').trim()) {
      const custom = callListFunction(String(labelStyle.getFormatter), ['info', 'data', 'view'], [
        { name: s.displayName, value: lastValue, data: s.raw, seriesIndex: s.index, series: s },
        s.raw,
        view,
      ])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    return text || s.displayName
  }
  const entries = legendSeries.map((s) => {
    const label = labelTextFor(s)
    const labelLines = label.split('\n')
    const maxLine = Math.max(1, ...labelLines.map((line) => line.length))
    const labelW = num(labelStyle.width, 0) > 0 ? num(labelStyle.width, 0) : maxLine * fontSize * 0.62 + labelPad[1]! + labelPad[3]!
    const labelH = num(labelStyle.height, 0) > 0 ? num(labelStyle.height, 0) : labelLines.length * lineHeight + labelPad[0]! + labelPad[2]!
    const verticalIcon = iconOrientation === 'top' || iconOrientation === 'bottom'
    let contentW = verticalIcon ? Math.max(iconBaseW, labelW) : iconBaseW + iconGap + labelW
    let contentH = verticalIcon ? iconBaseH + iconGap + labelH : Math.max(iconBaseH, labelH)
    if (baseSize > 0) contentH = Math.max(contentH, baseSize)
    if (String(legendStyle.getItemSize || '').trim()) {
      const custom = callListFunction(String(legendStyle.getItemSize), ['info', 'data', 'view'], [
        { name: label, value: s.data[s.data.length - 1] ?? 0, index: s.index, series: s, data: s.raw },
        s.raw,
        view,
      ])
      if (typeof custom === 'number' && Number.isFinite(custom)) contentW = contentH = Math.max(0, custom)
      else if (custom && typeof custom === 'object' && !Array.isArray(custom)) {
        const rec = custom as Record<string, unknown>
        contentW = Math.max(contentW, Math.max(0, num(rec.width, 0)))
        contentH = Math.max(contentH, Math.max(0, num(rec.height, 0)))
      }
    }
    return { series: s, label, labelW: Math.max(0, labelW), labelH: Math.max(0, labelH), contentW, contentH, itemW: contentW + itemPad[1]! + itemPad[3]!, itemH: contentH + itemPad[0]! + itemPad[2]! }
  })
  const isTopBottom = legendOrientation === 'top' || legendOrientation === 'bottom'
  const boxDirection = str(legendStyle.boxDirection, 'left-top')
  const verticalFlow = !isTopBottom || boxDirection.startsWith('top-') || boxDirection.startsWith('bottom-')
  const maxContentW = autoSize ? Number.POSITIVE_INFINITY : Math.max(0, w - pl - pr)
  const maxContentH = autoSize ? Number.POSITIVE_INFINITY : Math.max(0, h - pt - pb)
  const placed: Array<{ entry: typeof entries[number]; x: number; y: number }> = []
  let contentW = 0
  let contentH = 0
  if (verticalFlow) {
    let x = 0
    let y = 0
    let colW = 0
    let hasInCol = false
    for (const entry of entries) {
      if (hasInCol && Number.isFinite(maxContentH) && y + vGap + entry.itemH > maxContentH) {
        x += colW + hGap
        y = 0
        colW = 0
        hasInCol = false
      }
      if (hasInCol) y += vGap
      placed.push({ entry, x, y })
      y += entry.itemH
      colW = Math.max(colW, entry.itemW)
      contentW = Math.max(contentW, x + entry.itemW)
      contentH = Math.max(contentH, y)
      hasInCol = true
    }
  } else {
    let x = 0
    let y = 0
    let rowH = 0
    let hasInRow = false
    for (const entry of entries) {
      if (hasInRow && Number.isFinite(maxContentW) && x + hGap + entry.itemW > maxContentW) {
        y += rowH + vGap
        x = 0
        rowH = 0
        hasInRow = false
      }
      if (hasInRow) x += hGap
      placed.push({ entry, x, y })
      x += entry.itemW
      rowH = Math.max(rowH, entry.itemH)
      contentW = Math.max(contentW, x)
      contentH = Math.max(contentH, y + entry.itemH)
      hasInRow = true
    }
  }
  const boxW = Math.min(w, contentW + pl + pr)
  const boxH = Math.min(h, contentH + pt + pb)
  const align = str(legendStyle.align, 'center')
  const vAlign = str(legendStyle.vAlign, 'middle')
  let bx = 0
  let by = 0
  if (isTopBottom) {
    bx = align === 'left' ? 8 : align === 'right' ? w - boxW - 8 : (w - boxW) / 2
    by = legendOrientation === 'top' ? 4 : h - boxH - 4
  } else {
    bx = legendOrientation === 'left' ? 4 : w - boxW - 4
    by = vAlign === 'top' ? 30 : vAlign === 'bottom' ? h - boxH - 8 : (h - boxH) / 2
  }
  const legendItems = legendVisible ? placed.map(({ entry, x, y }) => ({
    seriesIndex: entry.series.index,
    name: entry.series.displayName,
    x: bx + pl + x,
    y: by + pt + y,
    width: entry.itemW,
    height: entry.itemH,
    color: entry.series.color,
    visible: entry.series.visible,
  })) : []
  return { config, categories: xCats, series: visibleSeries, plot, w, h, yScale, yAxes, xAxes, xScales, horizontal: isHorizontal, yPositions, xPositions, xLabels: xCats, seriesLayout, legendItems, xAxis, yAxis }
}

export function formatLineTick(v: number): string {
  return formatAxisNum(v)
}
