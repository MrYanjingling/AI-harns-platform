import type { Node2D } from '@twin-studio/schema'
import { callListFunction } from './listStyle'
import { createLoadingStyle } from './loadingStyle'

export type Pie3DRecord = Record<string, any>
function asRecord(v: unknown): Pie3DRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Pie3DRecord) : {} }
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
function colorList(v: unknown, fallback: string[]): string[] {
  return Array.isArray(v) && v.length > 0 ? v.map((x) => String(x ?? '')).filter(Boolean) : [...fallback]
}

function grad(a: string, b: string, p1 = 0, p2 = 100): string {
  return `linear-gradient(180deg, ${a} ${p1}%, ${b} ${p2}%)`
}

export const PIE3D_DEFAULT_TOP_COLORS = [
  grad('rgb(51,109,255)', 'rgb(43,153,255)'),
  grad('rgb(255,255,255)', 'rgb(255,205,112)'),
  grad('rgb(0,47,176)', 'rgb(144,89,255)'),
  grad('rgb(255,169,156)', 'rgb(255,227,241)'),
  grad('rgb(218,125,255)', 'rgb(143,152,255)'),
  grad('rgb(255,92,138)', 'rgb(255,164,128)'),
  grad('rgb(17,212,88)', 'rgb(112,157,255)'),
  grad('rgb(66,245,197)', 'rgb(0,171,201)'),
]
export const PIE3D_DEFAULT_BOTTOM_COLORS = [
  grad('rgb(38,129,255)', 'rgb(145,195,255)'),
  grad('rgb(255,253,245)', 'rgb(255,224,145)'),
  grad('rgb(0,38,176)', 'rgb(130,58,240)'),
  grad('rgb(245,171,171)', 'rgb(255,217,217)'),
  grad('rgb(219,128,255)', 'rgb(131,122,255)'),
  grad('rgb(255,97,97)', 'rgb(255,179,166)'),
  grad('rgb(64,222,122)', 'rgb(26,163,201)'),
  grad('rgb(31,224,212)', 'rgb(60,161,189)'),
]
export const PIE3D_DEFAULT_OUTER_ARC_COLORS = [
  grad('rgb(51,116,255)', 'rgb(130,182,255)', 1.3, 100),
  grad('rgb(255,245,224)', 'rgb(255,190,61)', 0, 97.8),
  grad('rgb(0,46,145)', 'rgb(139,89,255)'),
  grad('rgb(255,145,145)', 'rgb(255,219,219)'),
  grad('rgb(208,96,252)', 'rgb(142,128,255)'),
  grad('rgb(245,98,98)', 'rgb(247,160,134)', 0.4, 100),
  grad('rgb(41,204,101)', 'rgb(79,151,224)', 0, 99.1),
  grad('rgb(39,229,232)', 'rgb(70,181,212)'),
]
export const PIE3D_DEFAULT_INNER_ARC_COLORS = [
  grad('rgb(51,126,255)', 'rgb(151,173,252)', 0, 97.8),
  grad('rgb(255,250,222)', 'rgb(255,202,97)'),
  grad('rgb('+'0,52,196)', 'rgb(105,47,194)'),
  grad('rgb(227,118,118)', 'rgb(255,204,204)'),
  grad('rgb(206,107,255)', 'rgb(134,128,255)'),
  grad('rgb(255,92,163)', 'rgb(255,160,145)'),
  grad('rgb(63,212,118)', 'rgb(89,167,255)'),
  grad('rgb(40,224,175)', 'rgb(36,159,212)'),
]
export const PIE3D_DEFAULT_START_FACE_COLORS = ['rgb(49,116,232)', 'rgb(222,183,104)', 'rgb(26,12,133)', 'rgb(176,128,128)', 'rgb(186,121,232)', 'rgb(237,95,95)', 'rgb(103,212,214)', 'rgb(18,222,161)']
export const PIE3D_DEFAULT_END_FACE_COLORS = ['rgb(33,132,252)', 'rgb(219,194,94)', 'rgb(54,41,153)', 'rgb(181,129,139)', 'rgb(165,111,222)', 'rgb(235,91,91)', 'rgb(96,222,224)', 'rgb(4,214,169)']

export interface Pie3DConfig {
  [key: string]: unknown
  selectMode: string
  topColors: string[]
  bottomColors: string[]
  outerArcColors: string[]
  innerArcColors: string[]
  startFaceColors: string[]
  endFaceColors: string[]
  loading: boolean
  showZero: boolean
  bottomVisible: boolean
  avoidLabelOverlap: boolean
  loadingStyle: Pie3DRecord
  transition: Pie3DRecord
  valueOption: Pie3DRecord
  centerX: number
  centerY: number
  innerRadius: number
  outerRadius: number
  barHeight: number
  offset: number
  scale: number
  clockwise: boolean
  startAngle: number
  totalAngle: number
  minAngle: number
  gapAngle: number
  minShowLabelAngle: number
  itemStyle: Pie3DRecord
  innerLabelStyle: Pie3DRecord
  outerLabelStyle: Pie3DRecord
  labelLineStyle: Pie3DRecord
  hoverStyle: Pie3DRecord
  selectStyle: Pie3DRecord
  backImageStyle: Pie3DRecord
  legendStyle: Pie3DRecord
  emptyStyle: Pie3DRecord
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  labelLayout: string
  handleEvent: string
}

const DEFAULT_ITEM_STYLE: Pie3DRecord = {
  topFaceBlacknessValue: 0,
  bottomFaceBlacknessValue: 0,
  innerFaceBlacknessValue: 0.28,
  outerFaceBlacknessValue: 0.28,
  startFaceBlacknessValue: 0.06,
  endFaceBlacknessValue: 0.3,
  topFaceBorderColor: '', topFaceBorderWidth: 0,
  bottomFaceBorderColor: '', bottomFaceBorderWidth: 0,
  innerFaceBorderColor: '', innerFaceBorderWidth: 0,
  outerFaceBorderColor: '', outerFaceBorderWidth: 0,
  startFaceBorderColor: '', startFaceBorderWidth: 0,
  endFaceBorderColor: '', endFaceBorderWidth: 0,
}

const DEFAULT_INNER_LABEL: Pie3DRecord = {
  visible: false, position: 'inside', rotate: 0, tangentialOffset: 0, rotateType: 'fromRotate',
  color: 'rgb(255,255,255)', font: '18px sans-serif, Arial', lineHeight: 0, overflow: 'clip', ellipsis: '...', percentPrecision: 2,
  formatter: '', getFormatter: '', padding: [0, 0, 0, 0], width: 0, height: 0, background: '', icon: '', draw: '',
  borderColor: '', borderWidth: 0, borderPattern: [], borderDashOffset: 0, cornerRadius: 0,
  shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3,
}
const DEFAULT_OUTER_LABEL: Pie3DRecord = {
  visible: true, position: '', tangentialOffset: 0, rotate: 0, rotateType: 'fromRotate',
  color: '', font: '14px arial, sans-serif', lineHeight: 0, overflow: 'clip', ellipsis: '...', percentPrecision: 2,
  formatter: '', getFormatter: '', padding: [0, 0, 0, 0], width: 0, height: 0,
  alignTo: 'none', edgeDistance: 0, distanceToLabelLine: 2, background: '', icon: '', draw: '',
  borderColor: '', borderWidth: 0, borderPattern: [], borderDashOffset: 0, cornerRadius: 0,
  shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3,
}
const DEFAULT_LABEL_LINE: Pie3DRecord = { visible: true, smooth: false, length1: 15, length2: 7, color: '', width: 2, pattern: [], dashOffset: 0, cap: 'round', join: 'round' }
const DEFAULT_HOVER: Pie3DRecord = { offset: 10, offsetY: 0, focusable: false, blurOpacity: 0.5, cursor: 'pointer' }
const DEFAULT_SELECT: Pie3DRecord = { offset: 15, offsetY: 0 }
const DEFAULT_BACK: Pie3DRecord = { icon: '', isEmptyVisible: false, width: 130, height: 130, offsetX: 0, offsetY: 0 }
const DEFAULT_EMPTY: Pie3DRecord = { label: '', image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0 }
const DEFAULT_TRANSITION: Pie3DRecord = { enabled: true, duration: 500, frames: 0, easing: '' }
const DEFAULT_LEGEND_LABEL: Pie3DRecord = {
  font: '14px arial, sans-serif', overflow: 'clip', ellipsis: '...', padding: [0, 0, 0, 0],
  borderWidth: 0, borderDashOffset: 0, cornerRadius: 0,
}
const DEFAULT_LEGEND_ICON: Pie3DRecord = {
  orientation: 'left', width: 12, height: 12, cornerRadius: 2, gap: 10, iconBlend: true,
}
const DEFAULT_LEGEND_SCROLLBAR: Pie3DRecord = {
  scrollable: true, pannable: true, scrollbarColor: 'rgba(23,139,255,0.60)', scrollbarGap: 0,
  scrollbarWidth: 4, scrollbarWidthAbsolute: false, scrollbarInteractiveSize: 6, autoHideScrollbar: false,
  scrollSpeed: 1, momentumScroll: true, stopPropagation: false,
}
const DEFAULT_LEGEND: Pie3DRecord = {
  visible: false,
  orientation: 'top', boxDirection: 'left-top', autoSize: false, visibleToggleEnabled: true, size: 24,
  align: 'center', vAlign: 'middle', hGap: 20, vGap: 5, padding: [2, 2, 2, 2],
  toolTipEnabled: true,
  labelStyle: { ...DEFAULT_LEGEND_LABEL },
  iconStyle: { ...DEFAULT_LEGEND_ICON },
  invisibleStyle: { labelColor: 'rgb(207,207,207)', iconColor: 'rgb(207,207,207)' },
  scrollbarStyle: { ...DEFAULT_LEGEND_SCROLLBAR },
}

export function createDefaultPie3DConfig(): Pie3DConfig {
  return {
    selectMode: 'none',
    topColors: [...PIE3D_DEFAULT_TOP_COLORS],
    bottomColors: [...PIE3D_DEFAULT_BOTTOM_COLORS],
    outerArcColors: [...PIE3D_DEFAULT_OUTER_ARC_COLORS],
    innerArcColors: [...PIE3D_DEFAULT_INNER_ARC_COLORS],
    startFaceColors: [...PIE3D_DEFAULT_START_FACE_COLORS],
    endFaceColors: [...PIE3D_DEFAULT_END_FACE_COLORS],
    loading: false,
    showZero: true,
    bottomVisible: false,
    avoidLabelOverlap: true,
    loadingStyle: createLoadingStyle(),
    transition: { ...DEFAULT_TRANSITION },
    valueOption: { accessKey: 'value', accessType: 'a', getValue: '' },
    centerX: 0.5, centerY: 0.5, innerRadius: 0, outerRadius: 0.45,
    barHeight: 25, offset: 0, scale: 2,
    clockwise: true, startAngle: 0, totalAngle: 360, minAngle: 0, gapAngle: 0, minShowLabelAngle: 0,
    itemStyle: { ...DEFAULT_ITEM_STYLE },
    innerLabelStyle: { ...DEFAULT_INNER_LABEL, padding: [0, 0, 0, 0], borderPattern: [] },
    outerLabelStyle: { ...DEFAULT_OUTER_LABEL, padding: [0, 0, 0, 0], borderPattern: [] },
    labelLineStyle: { ...DEFAULT_LABEL_LINE, pattern: [] },
    hoverStyle: { ...DEFAULT_HOVER },
    selectStyle: { ...DEFAULT_SELECT },
    backImageStyle: { ...DEFAULT_BACK },
    legendStyle: { ...DEFAULT_LEGEND },
    emptyStyle: { ...DEFAULT_EMPTY },
    toolTipEnabled: true, toolTipFormatter: '', getToolTipFormatter: '', toolTipImage: '', getToolTipSize: '', getToolTipAttr: '',
    labelLayout: '', handleEvent: '',
  }
}

export function resolvePie3DConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): Pie3DConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.pie3dConfig && typeof wc.pie3dConfig === 'object' ? asRecord(wc.pie3dConfig) : wc
  const chart = asRecord(wc.chartConfig)
  const base = createDefaultPie3DConfig()
  const itemRaw = asRecord(raw.itemStyle)
  const innerRaw = asRecord(raw.innerLabelStyle)
  const outerRaw = asRecord(raw.outerLabelStyle)
  const legendRaw = asRecord(raw.legendStyle)
  const lineRaw = asRecord(raw.labelLineStyle)
  const hoverRaw = asRecord(raw.hoverStyle)
  const selectRaw = asRecord(raw.selectStyle)
  const backRaw = asRecord(raw.backImageStyle)
  const emptyRaw = asRecord(raw.emptyStyle)
  const loadingRaw = asRecord(raw.loadingStyle)
  const transitionRaw = asRecord(raw.transition)
  const itemStyle: Pie3DRecord = { ...DEFAULT_ITEM_STYLE, ...itemRaw }
  for (const key of ['topFaceBlacknessValue', 'bottomFaceBlacknessValue', 'innerFaceBlacknessValue', 'outerFaceBlacknessValue', 'startFaceBlacknessValue', 'endFaceBlacknessValue']) {
    itemStyle[key] = Math.max(0, Math.min(1, num(itemStyle[key], num(DEFAULT_ITEM_STYLE[key], 0))))
  }
  for (const face of ['top', 'bottom', 'inner', 'outer', 'start', 'end']) {
    itemStyle[`${face}FaceBorderColor`] = str(itemStyle[`${face}FaceBorderColor`], '')
    itemStyle[`${face}FaceBorderWidth`] = Math.max(0, num(itemStyle[`${face}FaceBorderWidth`], 0))
  }
  const normalizeLabel = (defaults: Pie3DRecord, r: Pie3DRecord): Pie3DRecord => ({
    ...defaults,
    ...r,
    visible: bool(r.visible, bool(defaults.visible, false)),
    color: str(r.color, str(defaults.color, '')),
    font: str(r.font, str(defaults.font, '14px arial, sans-serif')),
    percentPrecision: Math.max(0, Math.round(num(r.percentPrecision, num(defaults.percentPrecision, 2)))),
    formatter: str(r.formatter, ''),
    getFormatter: str(r.getFormatter, ''),
    padding: Array.isArray(r.padding) ? r.padding : [0, 0, 0, 0],
    width: Math.max(0, num(r.width, 0)), height: Math.max(0, num(r.height, 0)),
    background: str(r.background, ''), icon: str(r.icon, ''), draw: str(r.draw, ''),
    borderColor: str(r.borderColor, ''), borderWidth: Math.max(0, num(r.borderWidth, 0)),
    borderPattern: Array.isArray(r.borderPattern) ? r.borderPattern : [],
    borderDashOffset: num(r.borderDashOffset, 0), cornerRadius: Math.max(0, num(r.cornerRadius, 0)),
    shadowColor: str(r.shadowColor, ''), shadowBlur: Math.max(0, num(r.shadowBlur, 6)),
    shadowOffsetX: num(r.shadowOffsetX, 3), shadowOffsetY: num(r.shadowOffsetY, 3),
  })
  return {
    selectMode: str(raw.selectMode, base.selectMode),
    topColors: colorList(raw.topColors ?? chart.colors, base.topColors),
    bottomColors: colorList(raw.bottomColors, base.bottomColors),
    outerArcColors: colorList(raw.outerArcColors, base.outerArcColors),
    innerArcColors: colorList(raw.innerArcColors, base.innerArcColors),
    startFaceColors: colorList(raw.startFaceColors, base.startFaceColors),
    endFaceColors: colorList(raw.endFaceColors, base.endFaceColors),
    loading: bool(raw.loading, base.loading),
    showZero: bool(raw.showZero ?? chart.pieShowZero, base.showZero),
    bottomVisible: bool(raw.bottomVisible ?? chart.pie3dBottomVisible, base.bottomVisible),
    avoidLabelOverlap: bool(raw.avoidLabelOverlap ?? chart.pieAvoidLabelOverlap, base.avoidLabelOverlap),
    loadingStyle: createLoadingStyle(loadingRaw, base.loadingStyle),
    transition: { ...DEFAULT_TRANSITION, ...transitionRaw, enabled: bool(transitionRaw.enabled, true), duration: Math.max(0, num(transitionRaw.duration, 500)), frames: Math.max(0, num(transitionRaw.frames, 0)), easing: str(transitionRaw.easing, '') },
    valueOption: { accessKey: str(asRecord(raw.valueOption).accessKey, 'value'), accessType: str(asRecord(raw.valueOption).accessType, 'a'), getValue: str(asRecord(raw.valueOption).getValue, '') },
    centerX: Math.max(0, num(raw.centerX, num(chart.centerX, base.centerX))),
    centerY: Math.max(0, num(raw.centerY, num(chart.centerY, base.centerY))),
    innerRadius: Math.max(0, num(raw.innerRadius ?? chart.innerRadius, base.innerRadius)),
    outerRadius: Math.max(0, num(raw.outerRadius ?? chart.outerRadius, base.outerRadius)),
    barHeight: Math.max(0, num(raw.barHeight ?? chart.pieDepth, base.barHeight)),
    offset: Math.max(0, num(raw.offset ?? chart.pie3dOffset, base.offset)),
    scale: Math.max(0.1, num(raw.scale ?? chart.pie3dScale, base.scale)),
    clockwise: bool(raw.clockwise ?? chart.pieClockwise, base.clockwise),
    startAngle: num(raw.startAngle ?? chart.startAngle, base.startAngle),
    totalAngle: Math.max(0, num(raw.totalAngle ?? chart.pieTotalAngle, base.totalAngle)),
    minAngle: Math.max(0, num(raw.minAngle ?? chart.pieMinAngle, base.minAngle)),
    gapAngle: Math.max(0, num(raw.gapAngle ?? chart.padAngle, base.gapAngle)),
    minShowLabelAngle: Math.max(0, num(raw.minShowLabelAngle, base.minShowLabelAngle)),
    itemStyle,
    innerLabelStyle: normalizeLabel(DEFAULT_INNER_LABEL, innerRaw),
    outerLabelStyle: normalizeLabel(DEFAULT_OUTER_LABEL, outerRaw),
    labelLineStyle: {
      ...DEFAULT_LABEL_LINE, ...lineRaw,
      visible: bool(lineRaw.visible, true), smooth: bool(lineRaw.smooth, false),
      length1: Math.max(0, num(lineRaw.length1, 15)), length2: Math.max(0, num(lineRaw.length2, 7)),
      color: str(lineRaw.color, ''), width: Math.max(0, num(lineRaw.width, 2)),
      pattern: Array.isArray(lineRaw.pattern) ? lineRaw.pattern : [], dashOffset: num(lineRaw.dashOffset, 0),
      cap: str(lineRaw.cap, 'round'), join: str(lineRaw.join, 'round'),
    },
    hoverStyle: { ...DEFAULT_HOVER, ...hoverRaw, offset: Math.max(0, num(hoverRaw.offset, 10)), offsetY: Math.max(0, num(hoverRaw.offsetY, 0)), focusable: bool(hoverRaw.focusable, false), blurOpacity: Math.max(0, Math.min(1, num(hoverRaw.blurOpacity, 0.5))), cursor: str(hoverRaw.cursor, 'pointer') },
    selectStyle: { ...DEFAULT_SELECT, ...selectRaw, offset: Math.max(0, num(selectRaw.offset, 15)), offsetY: Math.max(0, num(selectRaw.offsetY, 0)) },
    backImageStyle: { ...DEFAULT_BACK, ...backRaw, icon: str(backRaw.icon, ''), isEmptyVisible: bool(backRaw.isEmptyVisible, false), width: Math.max(0, num(backRaw.width, 130)), height: Math.max(0, num(backRaw.height, 130)), offsetX: num(backRaw.offsetX, 0), offsetY: num(backRaw.offsetY, 0) },
    legendStyle: {
      ...DEFAULT_LEGEND,
      ...legendRaw,
      padding: Array.isArray(legendRaw.padding) ? legendRaw.padding : DEFAULT_LEGEND.padding,
      labelStyle: { ...DEFAULT_LEGEND_LABEL, ...asRecord(legendRaw.labelStyle) },
      iconStyle: { ...DEFAULT_LEGEND_ICON, ...asRecord(legendRaw.iconStyle) },
      invisibleStyle: { ...DEFAULT_LEGEND.invisibleStyle, ...asRecord(legendRaw.invisibleStyle) },
      scrollbarStyle: { ...DEFAULT_LEGEND_SCROLLBAR, ...asRecord(legendRaw.scrollbarStyle) },
    },
    emptyStyle: { ...DEFAULT_EMPTY, ...emptyRaw, label: str(emptyRaw.label, ''), image: str(emptyRaw.image, 'drawing.emptyList'), width: Math.max(0, num(emptyRaw.width, 130)), height: Math.max(0, num(emptyRaw.height, 135)), offsetX: num(emptyRaw.offsetX, 0), offsetY: num(emptyRaw.offsetY, 0) },
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipFormatter: str(raw.toolTipFormatter, ''),
    getToolTipFormatter: str(raw.getToolTipFormatter, ''),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    labelLayout: str(raw.labelLayout, ''),
    handleEvent: str(wc.handleEvent, '') || str(raw.handleEvent, ''),
  }
}

export interface Pie3DItemData {
  index: number
  name: string
  value: number
  topColor: string
  bottomColor: string
  outerArcColor: string
  innerArcColor: string
  startFaceColor: string
  endFaceColor: string
  height: number
  offset: number
  offsetY: number
  itemStyle: Pie3DRecord
  visible: boolean
  selectable: boolean
  legendVisible: boolean
  raw: Pie3DRecord
}

function resolvePie3DItemValue(item: Pie3DRecord, config: Pie3DConfig, index: number, node: Node2D): number {
  const opt = asRecord(config.valueOption)
  const key = str(opt.accessKey, 'value') || 'value'
  const accessType = str(opt.accessType, 'a') || 'a'
  const styleSource = accessType === 's' ? asRecord(item.itemStyle) : item
  const rawValue = key in styleSource ? styleSource[key] : item.value
  if (str(opt.getValue, '').trim()) {
    const custom = callListFunction(str(opt.getValue), ['info', 'data', 'view'], [
      { name: str(item.name ?? item.displayName, `类别${index + 1}`), value: num(rawValue, 0), index, data: item },
      item,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null && Number.isFinite(Number(custom))) return Number(custom)
  }
  return num(rawValue, 0)
}

export function getPie3DItems(node: Node2D, config: Pie3DConfig): Pie3DItemData[] {
  const raw = node.chartData?.pieItems
  const source = Array.isArray(raw) ? raw : [
    { name: '1', value: 1 }, { name: '2', value: 1 }, { name: '3', value: 1 }, { name: '4', value: 1 }, { name: '5', value: 1 },
  ]
  const result: Pie3DItemData[] = []
  source.forEach((entry, index) => {
    const item = asRecord(entry)
    const value = resolvePie3DItemValue(item, config, index, node)
    if (!config.showZero && value <= 0) return
    const itemStyle = { ...config.itemStyle, ...asRecord(item.itemStyle) }
    result.push({
      index,
      name: str(item.name ?? item.displayName, `类别${index + 1}`),
      value,
      topColor: str(item.topColor, config.topColors[index % config.topColors.length] || '#38bdf8'),
      bottomColor: str(item.bottomColor, config.bottomColors[index % config.bottomColors.length] || '#1d4ed8'),
      outerArcColor: str(item.outerArcColor, config.outerArcColors[index % config.outerArcColors.length] || '#2563eb'),
      innerArcColor: str(item.innerArcColor, config.innerArcColors[index % config.innerArcColors.length] || '#60a5fa'),
      startFaceColor: str(item.startFaceColor, config.startFaceColors[index % config.startFaceColors.length] || '#3b82f6'),
      endFaceColor: str(item.endFaceColor, config.endFaceColors[index % config.endFaceColors.length] || '#1d4ed8'),
      height: Math.max(0, num(item.height, config.barHeight)),
      offset: Math.max(0, num(item.offset, 0)),
      offsetY: Math.max(0, num(item.offsetY, 0)),
      itemStyle,
      visible: item.visible !== false,
      selectable: item.selectable !== false,
      legendVisible: item.legendVisible !== false,
      raw: item,
    })
  })
  return result
}

export function resolvePie3DLayout(node: Node2D, hoveredIndex: number | null = null, selectedIndices: number[] = [], hiddenIndices: number[] = [], progress = 1) {
  const config = resolvePie3DConfig(node.widgetConfig ?? {}, node)
  const items = getPie3DItems(node, config)
  const hidden = new Set(hiddenIndices)
  const activeItems = items.filter((item) => item.visible && !hidden.has(item.index))
  const total = activeItems.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  const cx = node.width * config.centerX
  const cy = node.height * config.centerY
  const maxR = Math.min(node.width, node.height) / 2
  const outerR = config.outerRadius <= 1 ? config.outerRadius * maxR : config.outerRadius
  const innerR = config.innerRadius <= 1 ? config.innerRadius * maxR : config.innerRadius
  const reveal = Math.max(0, Math.min(1, progress))
  const totalAngle = Math.max(0, config.totalAngle)
  const gapAngle = Math.max(0, config.gapAngle)
  let cursor = config.startAngle
  const slices = items.map((item) => {
    const active = item.visible && !hidden.has(item.index)
    const share = active && total > 0 ? Math.max(0, item.value) / total : 0
    const rawSpan = share * totalAngle
    const span = active ? Math.max(0, Math.min(totalAngle, Math.max(config.minAngle, rawSpan))) * reveal : 0
    const start = config.clockwise ? cursor : cursor - span
    const end = config.clockwise ? cursor + span : cursor
    if (span > 0) cursor += config.clockwise ? span : -span
    const gap = Math.min(gapAngle / 2, span / 2)
    const isHovered = active && hoveredIndex === item.index
    const isSelected = active && selectedIndices.includes(item.index)
    const hover = asRecord(item.raw.hoverStyle)
    const select = asRecord(item.raw.selectStyle)
    const offset = isSelected ? num(select.offset, config.selectStyle.offset) : isHovered ? num(hover.offset, config.hoverStyle.offset) : 0
    const offsetY = isSelected ? num(select.offsetY, config.selectStyle.offsetY) : isHovered ? num(hover.offsetY, config.hoverStyle.offsetY) : 0
    return {
      ...item,
      visible: active,
      startAngle: start + gap,
      endAngle: end - gap,
      span,
      share,
      midAngle: (start + end) / 2,
      innerR,
      outerR,
      offset: offset + item.offset + (active ? config.offset : 0),
      offsetY: offsetY + item.offsetY,
      isHovered,
      isSelected,
      gapAngle,
    }
  })
  return { config, items, slices, total, cx, cy, maxR }
}
