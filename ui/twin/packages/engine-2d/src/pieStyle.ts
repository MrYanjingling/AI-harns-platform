import type { Node2D } from '@twin-studio/schema'
import { callListFunction } from './listStyle'
import { createLoadingStyle } from './loadingStyle'

export type PieRecord = Record<string, any>
function asRecord(v: unknown): PieRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as PieRecord) : {} }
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
function merge(base: PieRecord, raw: unknown): PieRecord { return { ...base, ...asRecord(raw) } }
function colorList(v: unknown, fallback: string[]): string[] {
  return Array.isArray(v) && v.length > 0 ? v.map((x) => String(x ?? '')).filter(Boolean) : [...fallback]
}

export const PIE_DEFAULT_COLORS = ['rgb(105,193,242)', 'rgb(66,117,255)', 'rgb(20,62,179)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(98,245,242)', 'rgb(104,212,143)', 'rgb(138,117,255)']
export const PIE_DEFAULT_BORDER_COLORS = ['rgb(184,179,255)', 'rgb(158,171,255)', 'rgb(158,216,255)', 'rgb(145,242,255)', 'rgb(145,255,248)', 'rgb(255,199,199)', 'rgb(246,227,255)', 'rgb(255,224,184)']

export interface PieConfig {
  [key: string]: unknown
  selectMode: string
  colors: string[]
  borderColors: string[]
  loading: boolean
  showZero: boolean
  avoidLabelOverlap: boolean
  loadingStyle: PieRecord
  transition: PieRecord
  valueOption: PieRecord
  initTransitionType: string
  centerX: number
  centerY: number
  innerRadius: number
  outerRadius: number
  isRose: boolean
  roseType: string
  minRadius: number
  clockwise: boolean
  startAngle: number
  totalAngle: number
  minAngle: number
  gapAngle: number
  minShowLabelAngle: number
  itemStyle: PieRecord
  innerLabelStyle: PieRecord
  outerLabelStyle: PieRecord
  labelLineStyle: PieRecord
  hoverStyle: PieRecord
  selectStyle: PieRecord
  backImageStyle: PieRecord
  emptyStyle: PieRecord
  legendStyle: PieRecord
  showRing: boolean
  ringBackground: string
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  draw: string
  labelLayout: string
  handleEvent: string
}

const DEFAULT_ITEM_STYLE: PieRecord = {
  gradientFromCenter: false,
  color: '',
  innerCornerRadius: 0,
  outerCornerRadius: 0,
  shadowColor: '',
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  draw: '',
  innerBorderVisible: true,
  borderColor: '',
  borderWidth: 0,
  borderPattern: [],
  borderDashOffset: 0,
  borderCap: 'butt',
  borderJoin: 'round',
  splitBorderImage: '',
  splitBorderImageWidth: 0,
}

const DEFAULT_INNER_LABEL: PieRecord = {
  visible: false,
  position: 'inside',
  rotate: 0,
  tangentialOffset: 0,
  rotateType: 'fromRotate',
  color: 'rgb(255,255,255)',
  font: '14px arial, sans-serif',
  lineHeight: 0,
  overflow: 'clip',
  ellipsis: '...',
  percentPrecision: 2,
  formatter: '',
  getFormatter: '',
  padding: [0, 0, 0, 0],
  width: 0,
  height: 0,
  background: '',
  icon: '',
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

const DEFAULT_OUTER_LABEL: PieRecord = {
  visible: true,
  position: '',
  tangentialOffset: 0,
  rotate: 0,
  rotateType: 'fromRotate',
  color: '',
  font: '14px arial, sans-serif',
  lineHeight: 0,
  overflow: 'clip',
  ellipsis: '...',
  percentPrecision: 2,
  formatter: '',
  getFormatter: '',
  padding: [0, 0, 0, 0],
  width: 0,
  height: 0,
  alignTo: 'none',
  edgeDistance: 0,
  distanceToLabelLine: 5,
  background: '',
  icon: '',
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

const DEFAULT_LABEL_LINE: PieRecord = {
  visible: true,
  smooth: false,
  length1: 15,
  length2: 15,
  color: '',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'round',
  join: 'round',
}

const DEFAULT_HOVER: PieRecord = { scaleSize: 5, focusable: false, blurOpacity: 0.5, cursor: 'pointer' }
const DEFAULT_SELECT: PieRecord = { scaleSize: 10 }
const DEFAULT_BACK: PieRecord = { icon: '', isEmptyVisible: false, width: 130, height: 130, offsetX: 0, offsetY: 0 }
const DEFAULT_EMPTY: PieRecord = { label: '', image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0 }
const DEFAULT_TRANSITION: PieRecord = { enabled: true, duration: 500, frames: 0, easing: '' }

export function createDefaultPieConfig(): PieConfig {
  return {
    selectMode: 'none',
    colors: [...PIE_DEFAULT_COLORS],
    borderColors: [...PIE_DEFAULT_BORDER_COLORS],
    loading: false,
    showZero: true,
    avoidLabelOverlap: true,
    loadingStyle: createLoadingStyle(),
    transition: { ...DEFAULT_TRANSITION },
    valueOption: {},
    initTransitionType: 'expandFromPieStartAngle',
    centerX: 0.5,
    centerY: 0.5,
    innerRadius: 0,
    outerRadius: 0.75,
    isRose: false,
    roseType: 'radius',
    minRadius: 0,
    clockwise: true,
    startAngle: 0,
    totalAngle: 360,
    minAngle: 0,
    gapAngle: 0,
    minShowLabelAngle: 0,
    itemStyle: { ...DEFAULT_ITEM_STYLE, borderPattern: [] },
    innerLabelStyle: { ...DEFAULT_INNER_LABEL, padding: [0, 0, 0, 0], borderPattern: [] },
    outerLabelStyle: { ...DEFAULT_OUTER_LABEL, padding: [0, 0, 0, 0], borderPattern: [] },
    labelLineStyle: { ...DEFAULT_LABEL_LINE, pattern: [] },
    hoverStyle: { ...DEFAULT_HOVER },
    selectStyle: { ...DEFAULT_SELECT },
    backImageStyle: { ...DEFAULT_BACK },
    emptyStyle: { ...DEFAULT_EMPTY },
    legendStyle: {},
    showRing: false,
    ringBackground: '',
    toolTipEnabled: true,
    toolTipFormatter: '',
    getToolTipFormatter: '',
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    draw: '',
    labelLayout: '',
    handleEvent: '',
  }
}

function normalizeStyle(base: PieRecord, raw: unknown, extra: (out: PieRecord) => void): PieRecord {
  const r = asRecord(raw)
  const out = { ...base, ...r }
  extra(out)
  return out
}

export function resolvePieConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): PieConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.pieConfig && typeof wc.pieConfig === 'object' ? asRecord(wc.pieConfig) : wc
  const chart = asRecord(wc.chartConfig)
  const base = createDefaultPieConfig()
  const loadingRaw = asRecord(raw.loadingStyle)
  const transitionRaw = asRecord(raw.transition)
  const itemStyle = normalizeStyle(base.itemStyle, raw.itemStyle ?? { ...asRecord(chart) }, (out) => {
    out.gradientFromCenter = bool(out.gradientFromCenter, false)
    out.innerCornerRadius = Math.max(0, num(out.innerCornerRadius, 0))
    out.outerCornerRadius = Math.max(0, num(out.outerCornerRadius, 0))
    out.innerBorderVisible = bool(out.innerBorderVisible, true)
    out.borderWidth = Math.max(0, num(out.borderWidth ?? chart.pieBorderWidth, 0))
    out.borderColor = str(out.borderColor ?? chart.pieBorderColor, '')
    out.borderPattern = Array.isArray(out.borderPattern) ? out.borderPattern.map((v: unknown) => num(v, 0)) : []
    out.borderDashOffset = num(out.borderDashOffset, 0)
    out.borderCap = str(out.borderCap, 'butt')
    out.borderJoin = str(out.borderJoin, 'round')
    out.shadowBlur = Math.max(0, num(out.shadowBlur, 0))
    out.shadowOffsetX = num(out.shadowOffsetX, 0)
    out.shadowOffsetY = num(out.shadowOffsetY, 0)
    out.splitBorderImage = str(out.splitBorderImage, '')
    out.splitBorderImageWidth = Math.max(0, num(out.splitBorderImageWidth, 0))
    out.draw = str(out.draw, '')
  })
  const innerLabelStyle = normalizeStyle(base.innerLabelStyle, raw.innerLabelStyle ?? { visible: chart.pieInnerLabelVisible, formatter: chart.pieInnerLabelFormatter, color: chart.pieInnerLabelColor }, (out) => {
    out.visible = bool(out.visible, false)
    out.position = str(out.position, 'inside')
    out.rotate = num(out.rotate, 0)
    out.tangentialOffset = num(out.tangentialOffset, 0)
    out.rotateType = str(out.rotateType, 'fromRotate')
    out.color = str(out.color, 'rgb(255,255,255)')
    out.font = str(out.font, '14px arial, sans-serif')
    out.lineHeight = Math.max(0, num(out.lineHeight, 0))
    out.overflow = str(out.overflow, 'clip')
    out.ellipsis = str(out.ellipsis, '...')
    out.percentPrecision = Math.max(0, Math.round(num(out.percentPrecision, 2)))
    out.formatter = str(out.formatter, '')
    out.getFormatter = str(out.getFormatter, '')
    out.padding = Array.isArray(out.padding) ? out.padding : [0, 0, 0, 0]
    out.width = Math.max(0, num(out.width, 0))
    out.height = Math.max(0, num(out.height, 0))
    out.background = str(out.background, '')
    out.icon = str(out.icon, '')
    out.draw = str(out.draw, '')
    out.borderColor = str(out.borderColor, '')
    out.borderWidth = Math.max(0, num(out.borderWidth, 0))
    out.borderPattern = Array.isArray(out.borderPattern) ? out.borderPattern : []
    out.borderDashOffset = num(out.borderDashOffset, 0)
    out.cornerRadius = Math.max(0, num(out.cornerRadius, 0))
    out.shadowColor = str(out.shadowColor, '')
    out.shadowBlur = Math.max(0, num(out.shadowBlur, 6))
    out.shadowOffsetX = num(out.shadowOffsetX, 3)
    out.shadowOffsetY = num(out.shadowOffsetY, 3)
  })
  const outerLabelStyle = normalizeStyle(base.outerLabelStyle, raw.outerLabelStyle ?? { formatter: chart.pieOuterLabelFormatter }, (out) => {
    out.visible = bool(out.visible, true)
    out.position = str(out.position, '')
    out.tangentialOffset = num(out.tangentialOffset, 0)
    out.rotate = num(out.rotate, 0)
    out.rotateType = str(out.rotateType, 'fromRotate')
    out.color = str(out.color, '')
    out.font = str(out.font, '14px arial, sans-serif')
    out.lineHeight = Math.max(0, num(out.lineHeight, 0))
    out.overflow = str(out.overflow, 'clip')
    out.ellipsis = str(out.ellipsis, '...')
    out.percentPrecision = Math.max(0, Math.round(num(out.percentPrecision, 2)))
    out.formatter = str(out.formatter, '')
    out.getFormatter = str(out.getFormatter, '')
    out.padding = Array.isArray(out.padding) ? out.padding : [0, 0, 0, 0]
    out.width = Math.max(0, num(out.width, 0))
    out.height = Math.max(0, num(out.height, 0))
    out.alignTo = str(out.alignTo, 'none')
    out.edgeDistance = Math.max(0, num(out.edgeDistance, 0))
    out.distanceToLabelLine = num(out.distanceToLabelLine, 5)
    out.background = str(out.background, '')
    out.icon = str(out.icon, '')
    out.draw = str(out.draw, '')
    out.borderColor = str(out.borderColor, '')
    out.borderWidth = Math.max(0, num(out.borderWidth, 0))
    out.borderPattern = Array.isArray(out.borderPattern) ? out.borderPattern : []
    out.borderDashOffset = num(out.borderDashOffset, 0)
    out.cornerRadius = Math.max(0, num(out.cornerRadius, 0))
    out.shadowColor = str(out.shadowColor, '')
    out.shadowBlur = Math.max(0, num(out.shadowBlur, 6))
    out.shadowOffsetX = num(out.shadowOffsetX, 3)
    out.shadowOffsetY = num(out.shadowOffsetY, 3)
  })
  const labelLineStyle = normalizeStyle(base.labelLineStyle, raw.labelLineStyle ?? { color: chart.pieLabelLineColor }, (out) => {
    out.visible = bool(out.visible, true)
    out.smooth = bool(out.smooth, false)
    out.length1 = Math.max(0, num(out.length1 ?? chart.labelLineLength, 15))
    out.length2 = Math.max(0, num(out.length2 ?? chart.labelLineLength, 15))
    out.color = str(out.color, '')
    out.width = Math.max(0, num(out.width, 1))
    out.pattern = Array.isArray(out.pattern) ? out.pattern : []
    out.dashOffset = num(out.dashOffset, 0)
    out.cap = str(out.cap, 'round')
    out.join = str(out.join, 'round')
  })
  const hoverStyle = normalizeStyle(base.hoverStyle, raw.hoverStyle, (out) => {
    out.scaleSize = Math.max(0, num(out.scaleSize, 5))
    out.focusable = bool(out.focusable, false)
    out.blurOpacity = Math.max(0, Math.min(1, num(out.blurOpacity, 0.5)))
    out.cursor = str(out.cursor, 'pointer')
  })
  const selectStyle = normalizeStyle(base.selectStyle, raw.selectStyle, (out) => {
    out.scaleSize = Math.max(0, num(out.scaleSize, 10))
  })
  const backImageStyle = normalizeStyle(base.backImageStyle, raw.backImageStyle, (out) => {
    out.icon = str(out.icon, '')
    out.isEmptyVisible = bool(out.isEmptyVisible, false)
    out.width = Math.max(0, num(out.width, 130))
    out.height = Math.max(0, num(out.height, 130))
    out.offsetX = num(out.offsetX, 0)
    out.offsetY = num(out.offsetY, 0)
  })
  const emptyStyle = normalizeStyle(base.emptyStyle, raw.emptyStyle, (out) => {
    out.label = str(out.label, '')
    out.image = str(out.image, 'drawing.emptyList')
    out.width = Math.max(0, num(out.width, 130))
    out.height = Math.max(0, num(out.height, 135))
    out.offsetX = num(out.offsetX, 0)
    out.offsetY = num(out.offsetY, 0)
  })
  const legendStyle = normalizeStyle({}, raw.legendStyle, () => {})
  const outerRadius = Math.max(0, num(raw.outerRadius ?? chart.outerRadius, base.outerRadius))
  const innerRadius = Math.max(0, num(raw.innerRadius ?? chart.innerRadius, base.innerRadius))
  const totalAngle = Math.max(0, num(raw.totalAngle ?? chart.pieTotalAngle, base.totalAngle))
  return {
    selectMode: str(raw.selectMode, base.selectMode),
    colors: colorList(raw.colors ?? chart.colors, base.colors),
    borderColors: colorList(raw.borderColors, base.borderColors),
    loading: bool(raw.loading, base.loading),
    showZero: bool(raw.showZero ?? chart.pieShowZero, base.showZero),
    avoidLabelOverlap: bool(raw.avoidLabelOverlap ?? chart.pieAvoidLabelOverlap, base.avoidLabelOverlap),
    loadingStyle: createLoadingStyle(loadingRaw, base.loadingStyle),
    transition: {
      ...merge(base.transition, transitionRaw),
      enabled: bool(transitionRaw.enabled, true),
      duration: Math.max(0, num(transitionRaw.duration, 500)),
      frames: Math.max(0, num(transitionRaw.frames, 0)),
      easing: str(transitionRaw.easing, ''),
    },
    valueOption: {
      accessKey: str(asRecord(raw.valueOption).accessKey, 'value'),
      accessType: str(asRecord(raw.valueOption).accessType, 'a'),
      getValue: str(asRecord(raw.valueOption).getValue, ''),
    },
    initTransitionType: str(raw.initTransitionType, base.initTransitionType),
    centerX: Math.max(0, num(raw.centerX, num(chart.centerX, base.centerX))),
    centerY: Math.max(0, num(raw.centerY, num(chart.centerY, base.centerY))),
    innerRadius,
    outerRadius,
    isRose: bool(raw.isRose, base.isRose),
    roseType: str(raw.roseType, base.roseType) === 'area' ? 'area' : 'radius',
    minRadius: Math.max(0, num(raw.minRadius, base.minRadius)),
    clockwise: bool(raw.clockwise ?? chart.pieClockwise, base.clockwise),
    startAngle: num(raw.startAngle ?? chart.startAngle, base.startAngle),
    totalAngle,
    minAngle: Math.max(0, num(raw.minAngle ?? chart.pieMinAngle, base.minAngle)),
    gapAngle: Math.max(0, num(raw.gapAngle ?? chart.padAngle, base.gapAngle)),
    minShowLabelAngle: Math.max(0, num(raw.minShowLabelAngle, base.minShowLabelAngle)),
    itemStyle,
    innerLabelStyle,
    outerLabelStyle,
    labelLineStyle,
    hoverStyle,
    selectStyle,
    backImageStyle,
    emptyStyle,
    legendStyle,
    showRing: bool(raw.showRing ?? chart.pieShowRing, base.showRing),
    ringBackground: str(raw.ringBackground ?? chart.pieRingBgColor, base.ringBackground),
    toolTipEnabled: bool(raw.toolTipEnabled, base.toolTipEnabled),
    toolTipFormatter: str(raw.toolTipFormatter, base.toolTipFormatter),
    getToolTipFormatter: str(raw.getToolTipFormatter, base.getToolTipFormatter),
    toolTipImage: str(raw.toolTipImage, base.toolTipImage),
    getToolTipSize: str(raw.getToolTipSize, base.getToolTipSize),
    getToolTipAttr: str(raw.getToolTipAttr, base.getToolTipAttr),
    draw: str(raw.draw, base.draw),
    labelLayout: str(raw.labelLayout, base.labelLayout),
    handleEvent: str(raw.handleEvent, base.handleEvent),
  }
}

export interface PieItemData {
  index: number
  name: string
  value: number
  color: string
  borderColor: string
  visible: boolean
  selectable: boolean
  offset: number
  raw: PieRecord
}

function readPiePath(source: unknown, path: string): unknown {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return undefined
  const parts = path.split('.').filter(Boolean)
  let cursor: unknown = source
  for (const key of parts) {
    if (!cursor || typeof cursor !== 'object' || Array.isArray(cursor)) return undefined
    cursor = (cursor as Record<string, unknown>)[key]
  }
  return cursor
}

export function resolvePieValue(
  raw: Record<string, unknown>,
  index: number,
  config: PieConfig,
  node?: Node2D,
): number | undefined {
  const option = asRecord(config.valueOption)
  const accessKey = str(option.accessKey, 'value').trim() || 'value'
  const accessType = str(option.accessType, 'a') || 'a'
  if (str(option.getValue, '').trim()) {
    const info = { item: raw, data: raw, index, name: raw.name ?? raw.displayName ?? '', value: raw.value, accessKey, accessType }
    const custom = callListFunction(str(option.getValue, ''), ['info', 'data', 'view'], [
      info,
      raw,
      { width: node?.width ?? 0, height: node?.height ?? 0, id: node?.id, name: node?.name },
    ])
    if (custom !== undefined && custom !== null && custom !== '') {
      const n = Number(custom)
      if (Number.isFinite(n)) return n
    }
  }
  let rawValue: unknown
  if (accessType === 's') {
    rawValue =
      readPiePath(raw.style, accessKey) ??
      readPiePath(raw.itemStyle, accessKey) ??
      readPiePath(raw, accessKey)
  } else if (accessType === 'p') {
    rawValue =
      readPiePath(raw.properties, accessKey) ??
      readPiePath(raw.property, accessKey) ??
      readPiePath(raw, accessKey)
  } else {
    rawValue = readPiePath(raw, accessKey)
  }
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    rawValue = raw.value ?? raw.count
  }
  if (rawValue === undefined || rawValue === null || rawValue === '') return undefined
  const n = Number(rawValue)
  return Number.isFinite(n) ? n : undefined
}

export function getPieItems(node: Node2D, config: PieConfig): PieItemData[] {
  const raw = node.chartData?.pieItems
  const source = Array.isArray(raw) ? raw : [
    { name: '1', value: 1 }, { name: '2', value: 1 }, { name: '3', value: 1 }, { name: '4', value: 1 }, { name: '5', value: 1 },
  ]
  const result: PieItemData[] = []
  source.forEach((entry, index) => {
    const item = asRecord(entry)
    const value = resolvePieValue(item, index, config, node) ?? num(item.value, 0)
    if (!config.showZero && value <= 0) return
    if (item.visible === false) return
    result.push({
      index,
      name: str(item.name ?? item.displayName, `类别${index + 1}`),
      value,
      color: str(item.color, str(asRecord(item.itemStyle).color, config.colors[index % config.colors.length] || '#38bdf8')),
      borderColor: str(asRecord(item.itemStyle).borderColor, config.borderColors[index % config.borderColors.length] || '#ffffff'),
      visible: item.visible !== false,
      selectable: item.selectable !== false,
      offset: num(item.offset, 0),
      raw: item,
    })
  })
  return result
}

export function resolvePieLayout(node: Node2D, hoveredIndex: number | null = null, selectedIndices: number[] = [], reveal = 1) {
  const config = resolvePieConfig(node.widgetConfig ?? {}, node)
  const items = getPieItems(node, config)
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  const cx = node.width * config.centerX
  const cy = node.height * config.centerY
  const maxR = Math.min(node.width, node.height) / 2
  const outerRaw = config.outerRadius
  const innerRaw = config.innerRadius
  const outerR = outerRaw <= 1 ? outerRaw * maxR : outerRaw
  const innerR = innerRaw <= 1 ? innerRaw * maxR : innerRaw
  const revealAmount = Math.max(0, Math.min(1, Number.isFinite(reveal) ? reveal : 1))
  const expandFromArc = config.initTransitionType === 'expandFromArcStartAngle'
  let cursor = config.startAngle
  const slices = items.map((item) => {
    const share = total > 0 ? Math.max(0, item.value) / total : 0
    const rawSpan = share * config.totalAngle
    const span = Math.max(0, Math.min(config.totalAngle, Math.max(config.minAngle, rawSpan)))
    const drawSpan = revealAmount < 1 ? span * revealAmount : span
    const start = config.clockwise ? cursor : cursor - drawSpan
    const end = config.clockwise ? cursor + drawSpan : cursor
    const advance = revealAmount < 1 && expandFromArc ? span : drawSpan
    cursor += config.clockwise ? advance : -advance
    const gap = Math.min(config.gapAngle / 2, drawSpan / 2)
    const isHovered = hoveredIndex === item.index
    const isSelected = selectedIndices.includes(item.index)
    const itemHover = asRecord(asRecord(item.raw).hoverStyle)
    const itemSelect = asRecord(asRecord(item.raw).selectStyle)
    const scale = isSelected ? num(itemSelect.scaleSize, config.selectStyle.scaleSize) : isHovered ? num(itemHover.scaleSize, config.hoverStyle.scaleSize) : 0
    const roseRatio = config.isRose ? (config.roseType === 'area' ? Math.sqrt(share) : share) : 1
    const itemOuter = Math.max(innerR, config.minRadius + (outerR - config.minRadius) * (config.isRose ? Math.max(0.2, roseRatio) : 1))
    return {
      ...item,
      startAngle: start + gap,
      endAngle: end - gap,
      span: drawSpan,
      share,
      midAngle: (start + end) / 2,
      innerR,
      outerR: itemOuter,
      isHovered,
      isSelected,
      scale,
    }
  })
  return { config, items, slices, total, cx, cy, maxR }
}
