import { callListFunction } from './listStyle'
import type { Node2D } from '@twin-studio/schema'
import { createLoadingStyle } from './loadingStyle'

export type RoseRecord = Record<string, any>
function asRecord(v: unknown): RoseRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as RoseRecord) : {} }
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

export const ROSE_DEFAULT_COLORS = ['rgb(105,193,242)', 'rgb(66,117,255)', 'rgb(20,62,179)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(98,245,242)', 'rgb(104,212,143)', 'rgb(138,117,255)']
export const ROSE_DEFAULT_BORDER_COLORS = ['rgb(184,179,255)', 'rgb(158,171,255)', 'rgb(158,216,255)', 'rgb(145,242,255)', 'rgb(145,255,248)', 'rgb(255,199,199)', 'rgb(246,227,255)', 'rgb(255,224,184)']
export const ROSE_DEFAULT_ITEMS = [1, 2, 3, 4, 5, 6, 7, 8].map((n, index) => ({ name: String(n), value: 100 - index * 10 }))

export interface RoseConfig {
  [key: string]: unknown
  selectMode: string
  colors: string[]
  borderColors: string[]
  loading: boolean
  showZero: boolean
  avoidLabelOverlap: boolean
  loadingStyle: RoseRecord
  transition: RoseRecord
  valueOption: RoseRecord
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
  itemStyle: RoseRecord
  innerLabelStyle: RoseRecord
  outerLabelStyle: RoseRecord
  labelLineStyle: RoseRecord
  hoverStyle: RoseRecord
  selectStyle: RoseRecord
  backImageStyle: RoseRecord
  emptyStyle: RoseRecord
  legendStyle: RoseRecord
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

const DEFAULT_ITEM_STYLE: RoseRecord = {
  gradientFromCenter: false, color: '', innerCornerRadius: 2, outerCornerRadius: 10, shadowColor: '',
  shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, draw: '', innerBorderVisible: true,
  borderColor: '', borderWidth: 0, borderPattern: [], borderDashOffset: 0, borderCap: 'butt', borderJoin: 'round',
  splitBorderImage: '', splitBorderImageWidth: 0,
}
const DEFAULT_INNER_LABEL: RoseRecord = {
  visible: false, position: 'inside', rotate: 0, tangentialOffset: 0, rotateType: 'fromRotate',
  color: 'rgb(255,255,255)', font: '14px arial, sans-serif', lineHeight: 0, overflow: 'clip', ellipsis: '...',
  percentPrecision: 2, formatter: '', getFormatter: '', padding: [0, 0, 0, 0], width: 0, height: 0,
  background: '', icon: '', draw: '', borderColor: '', borderWidth: 0, borderPattern: [], borderDashOffset: 0,
  cornerRadius: 0, shadowColor: '', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3,
}
const DEFAULT_OUTER_LABEL: RoseRecord = {
  ...DEFAULT_INNER_LABEL, visible: false, position: '', alignTo: 'none', edgeDistance: 0, distanceToLabelLine: 5,
  color: '',
}
const DEFAULT_LABEL_LINE: RoseRecord = {
  visible: true, smooth: false, length1: 15, length2: 15, color: '', width: 1, pattern: [], dashOffset: 0, cap: 'round', join: 'round',
}
const DEFAULT_HOVER: RoseRecord = { scaleSize: 5, focusable: false, blurOpacity: 0.5, cursor: 'pointer' }
const DEFAULT_SELECT: RoseRecord = { scaleSize: 10 }
const DEFAULT_BACK: RoseRecord = { icon: '', isEmptyVisible: false, width: 130, height: 130, offsetX: 0, offsetY: 0 }
const DEFAULT_EMPTY: RoseRecord = { label: '', image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0 }
const DEFAULT_TRANSITION: RoseRecord = { enabled: true, duration: 500, frames: 0, easing: '' }
const DEFAULT_LEGEND_LABEL: RoseRecord = {
  font: '14px arial, sans-serif', overflow: 'clip', ellipsis: '...', padding: [0, 0, 0, 0],
  borderWidth: 0, borderDashOffset: 0, cornerRadius: 0,
}
const DEFAULT_LEGEND_ICON: RoseRecord = { orientation: 'left', width: 12, height: 12, cornerRadius: 2, gap: 10, iconBlend: true }
const DEFAULT_LEGEND_SCROLLBAR: RoseRecord = {
  scrollable: true, pannable: true, scrollbarColor: 'rgba(23,139,255,0.60)', scrollbarGap: 0,
  scrollbarWidth: 4, scrollbarWidthAbsolute: false, scrollbarInteractiveSize: 6, autoHideScrollbar: false,
  scrollSpeed: 1, momentumScroll: true, stopPropagation: false,
}
const DEFAULT_LEGEND: RoseRecord = {
  visible: false,
  orientation: 'top', boxDirection: 'left-top', autoSize: false, visibleToggleEnabled: true, size: 24,
  align: 'center', vAlign: 'middle', hGap: 20, vGap: 5, padding: [2, 2, 2, 2], toolTipEnabled: true,
  labelStyle: { ...DEFAULT_LEGEND_LABEL }, iconStyle: { ...DEFAULT_LEGEND_ICON },
  invisibleStyle: { labelColor: 'rgb(207,207,207)', iconColor: 'rgb(207,207,207)' },
  scrollbarStyle: { ...DEFAULT_LEGEND_SCROLLBAR },
}

export function createDefaultRoseConfig(): RoseConfig {
  return {
    selectMode: 'none',
    colors: [...ROSE_DEFAULT_COLORS],
    borderColors: [...ROSE_DEFAULT_BORDER_COLORS],
    loading: false,
    showZero: true,
    avoidLabelOverlap: true,
    loadingStyle: createLoadingStyle(),
    transition: { ...DEFAULT_TRANSITION },
    valueOption: { accessKey: 'value', accessType: 'a', getValue: '' },
    initTransitionType: 'expandFromArcStartAngle',
    centerX: 0.5, centerY: 0.5, innerRadius: 15, outerRadius: 90,
    isRose: true, roseType: 'radius', minRadius: 0,
    clockwise: true, startAngle: 90, totalAngle: 360, minAngle: 0, gapAngle: 0, minShowLabelAngle: 0,
    itemStyle: { ...DEFAULT_ITEM_STYLE, borderPattern: [] },
    innerLabelStyle: { ...DEFAULT_INNER_LABEL, padding: [0, 0, 0, 0], borderPattern: [] },
    outerLabelStyle: { ...DEFAULT_OUTER_LABEL, padding: [0, 0, 0, 0], borderPattern: [] },
    labelLineStyle: { ...DEFAULT_LABEL_LINE, pattern: [] },
    hoverStyle: { ...DEFAULT_HOVER },
    selectStyle: { ...DEFAULT_SELECT },
    backImageStyle: { ...DEFAULT_BACK },
    emptyStyle: { ...DEFAULT_EMPTY },
    legendStyle: { ...DEFAULT_LEGEND },
    showRing: false,
    ringBackground: '',
    toolTipEnabled: true, toolTipFormatter: '', getToolTipFormatter: '', toolTipImage: '', getToolTipSize: '', getToolTipAttr: '',
    draw: '', labelLayout: '', handleEvent: '',
  }
}

function normalizeLabel(base: RoseRecord, raw: unknown): RoseRecord {
  const r = asRecord(raw)
  const out = { ...base, ...r }
  out.visible = bool(out.visible, false)
  out.position = str(out.position, base.position || 'inside')
  out.rotate = num(out.rotate, 0)
  out.tangentialOffset = num(out.tangentialOffset, 0)
  out.rotateType = str(out.rotateType, 'fromRotate')
  out.color = str(out.color, base.color || '')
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
  return out
}

export function resolveRoseConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): RoseConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.roseConfig && typeof wc.roseConfig === 'object' ? asRecord(wc.roseConfig) : {}
  const base = createDefaultRoseConfig()
  const itemRaw = asRecord(raw.itemStyle)
  const itemStyle = { ...DEFAULT_ITEM_STYLE, ...itemRaw }
  itemStyle.gradientFromCenter = bool(itemStyle.gradientFromCenter, false)
  itemStyle.color = str(itemStyle.color, '')
  itemStyle.innerCornerRadius = Math.max(0, num(itemStyle.innerCornerRadius, 2))
  itemStyle.outerCornerRadius = Math.max(0, num(itemStyle.outerCornerRadius, 10))
  itemStyle.shadowColor = str(itemStyle.shadowColor, '')
  itemStyle.shadowBlur = Math.max(0, num(itemStyle.shadowBlur, 0))
  itemStyle.shadowOffsetX = num(itemStyle.shadowOffsetX, 0)
  itemStyle.shadowOffsetY = num(itemStyle.shadowOffsetY, 0)
  itemStyle.draw = str(itemStyle.draw, '')
  itemStyle.innerBorderVisible = bool(itemStyle.innerBorderVisible, true)
  itemStyle.borderColor = str(itemStyle.borderColor, '')
  itemStyle.borderWidth = Math.max(0, num(itemStyle.borderWidth, 0))
  itemStyle.borderPattern = Array.isArray(itemStyle.borderPattern) ? itemStyle.borderPattern.map((v: unknown) => num(v, 0)) : []
  itemStyle.borderDashOffset = num(itemStyle.borderDashOffset, 0)
  itemStyle.borderCap = str(itemStyle.borderCap, 'butt')
  itemStyle.borderJoin = str(itemStyle.borderJoin, 'round')
  itemStyle.splitBorderImage = str(itemStyle.splitBorderImage, '')
  itemStyle.splitBorderImageWidth = Math.max(0, num(itemStyle.splitBorderImageWidth, 0))

  const loadingRaw = asRecord(raw.loadingStyle)
  const transitionRaw = asRecord(raw.transition)
  const valueRaw = asRecord(raw.valueOption)
  const legendRaw = asRecord(raw.legendStyle)
  return {
    selectMode: str(raw.selectMode, base.selectMode),
    colors: colorList(raw.colors, base.colors),
    borderColors: colorList(raw.borderColors, base.borderColors),
    loading: bool(raw.loading, base.loading),
    showZero: bool(raw.showZero, base.showZero),
    avoidLabelOverlap: bool(raw.avoidLabelOverlap, base.avoidLabelOverlap),
    loadingStyle: createLoadingStyle(loadingRaw, base.loadingStyle),
    transition: { ...DEFAULT_TRANSITION, ...transitionRaw, enabled: bool(transitionRaw.enabled, true), duration: Math.max(0, num(transitionRaw.duration, 500)), frames: Math.max(0, num(transitionRaw.frames, 0)), easing: str(transitionRaw.easing, '') },
    valueOption: { accessKey: str(valueRaw.accessKey, 'value'), accessType: str(valueRaw.accessType, 'a'), getValue: str(valueRaw.getValue, '') },
    initTransitionType: str(raw.initTransitionType, base.initTransitionType),
    centerX: Math.max(0, num(raw.centerX, base.centerX)),
    centerY: Math.max(0, num(raw.centerY, base.centerY)),
    innerRadius: Math.max(0, num(raw.innerRadius, base.innerRadius)),
    outerRadius: Math.max(0, num(raw.outerRadius, base.outerRadius)),
    isRose: bool(raw.isRose, base.isRose),
    roseType: str(raw.roseType, base.roseType) === 'area' ? 'area' : 'radius',
    minRadius: Math.max(0, num(raw.minRadius, base.minRadius)),
    clockwise: bool(raw.clockwise, base.clockwise),
    startAngle: num(raw.startAngle, base.startAngle),
    totalAngle: Math.max(0, num(raw.totalAngle, base.totalAngle)),
    minAngle: Math.max(0, num(raw.minAngle, base.minAngle)),
    gapAngle: Math.max(0, num(raw.gapAngle, base.gapAngle)),
    minShowLabelAngle: Math.max(0, num(raw.minShowLabelAngle, base.minShowLabelAngle)),
    itemStyle,
    innerLabelStyle: normalizeLabel(DEFAULT_INNER_LABEL, raw.innerLabelStyle),
    outerLabelStyle: normalizeLabel(DEFAULT_OUTER_LABEL, raw.outerLabelStyle),
    labelLineStyle: { ...DEFAULT_LABEL_LINE, ...asRecord(raw.labelLineStyle), visible: bool(asRecord(raw.labelLineStyle).visible, true), smooth: bool(asRecord(raw.labelLineStyle).smooth, false), length1: Math.max(0, num(asRecord(raw.labelLineStyle).length1, 15)), length2: Math.max(0, num(asRecord(raw.labelLineStyle).length2, 15)), color: str(asRecord(raw.labelLineStyle).color, ''), width: Math.max(0, num(asRecord(raw.labelLineStyle).width, 1)), pattern: Array.isArray(asRecord(raw.labelLineStyle).pattern) ? asRecord(raw.labelLineStyle).pattern : [], dashOffset: num(asRecord(raw.labelLineStyle).dashOffset, 0), cap: str(asRecord(raw.labelLineStyle).cap, 'round'), join: str(asRecord(raw.labelLineStyle).join, 'round') },
    hoverStyle: { ...DEFAULT_HOVER, ...asRecord(raw.hoverStyle), scaleSize: Math.max(0, num(asRecord(raw.hoverStyle).scaleSize, 5)), focusable: bool(asRecord(raw.hoverStyle).focusable, false), blurOpacity: Math.max(0, Math.min(1, num(asRecord(raw.hoverStyle).blurOpacity, 0.5))), cursor: str(asRecord(raw.hoverStyle).cursor, 'pointer') },
    selectStyle: { ...DEFAULT_SELECT, ...asRecord(raw.selectStyle), scaleSize: Math.max(0, num(asRecord(raw.selectStyle).scaleSize, 10)) },
    backImageStyle: { ...DEFAULT_BACK, ...asRecord(raw.backImageStyle), icon: str(asRecord(raw.backImageStyle).icon, ''), isEmptyVisible: bool(asRecord(raw.backImageStyle).isEmptyVisible, false), width: Math.max(0, num(asRecord(raw.backImageStyle).width, 130)), height: Math.max(0, num(asRecord(raw.backImageStyle).height, 130)), offsetX: num(asRecord(raw.backImageStyle).offsetX, 0), offsetY: num(asRecord(raw.backImageStyle).offsetY, 0) },
    emptyStyle: { ...DEFAULT_EMPTY, ...asRecord(raw.emptyStyle), label: str(asRecord(raw.emptyStyle).label, ''), image: str(asRecord(raw.emptyStyle).image, 'drawing.emptyList'), width: Math.max(0, num(asRecord(raw.emptyStyle).width, 130)), height: Math.max(0, num(asRecord(raw.emptyStyle).height, 135)), offsetX: num(asRecord(raw.emptyStyle).offsetX, 0), offsetY: num(asRecord(raw.emptyStyle).offsetY, 0) },
    legendStyle: {
      ...DEFAULT_LEGEND, ...legendRaw,
      padding: Array.isArray(legendRaw.padding) ? legendRaw.padding : DEFAULT_LEGEND.padding,
      labelStyle: { ...DEFAULT_LEGEND_LABEL, ...asRecord(legendRaw.labelStyle) },
      iconStyle: { ...DEFAULT_LEGEND_ICON, ...asRecord(legendRaw.iconStyle) },
      hoverStyle: { ...asRecord(legendRaw.hoverStyle) },
      invisibleStyle: { ...DEFAULT_LEGEND.invisibleStyle, ...asRecord(legendRaw.invisibleStyle) },
      scrollbarStyle: { ...DEFAULT_LEGEND_SCROLLBAR, ...asRecord(legendRaw.scrollbarStyle) },
      itemStyle: { ...asRecord(legendRaw.itemStyle) },
      toolTipEnabled: bool(legendRaw.toolTipEnabled, true),
    },
    showRing: bool(raw.showRing, base.showRing),
    ringBackground: str(raw.ringBackground, base.ringBackground),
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

export interface RoseItemData {
  index: number
  name: string
  value: number
  color: string
  borderColor: string
  visible: boolean
  selectable: boolean
  offset: number
  raw: RoseRecord
}

function resolveItemValue(item: RoseRecord, config: RoseConfig, index: number, view?: Record<string, unknown>): number {
  const opt = asRecord(config.valueOption)
  const key = str(opt.accessKey, 'value') || 'value'
  const accessType = str(opt.accessType, 'a') || 'a'
  const styleSource = accessType === 's' ? asRecord(item.itemStyle) : item
  if (str(opt.getValue, '').trim()) {
    const custom = callListFunction(str(opt.getValue), ['info', 'data', 'view'], [{ name: str(item.name ?? item.displayName, String(index + 1)), value: num(styleSource[key], 0), index, data: item }, item, view])
    if (custom !== undefined && custom !== null && Number.isFinite(Number(custom))) return Number(custom)
  }
  return num(styleSource[key] ?? item.value, 0)
}

export function rosePrecision(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 2
}

export function getRoseItems(node: Node2D, config: RoseConfig): RoseItemData[] {
  const raw = node.chartData?.pieItems
  const source = Array.isArray(raw) ? raw : ROSE_DEFAULT_ITEMS
  const result: RoseItemData[] = []
  for (const [index, entry] of source.entries()) {
    const item = asRecord(entry)
    const value = resolveItemValue(item, config, index, { width: node.width, height: node.height, id: node.id, name: node.name })
    if (!config.showZero && value <= 0) continue
    const itemStyle = asRecord(item.itemStyle)
    result.push({
      index,
      name: str(item.name ?? item.displayName, `类别${index + 1}`),
      value,
      color: str(item.color, str(itemStyle.color, config.colors[index % config.colors.length] || '#38bdf8')),
      borderColor: str(itemStyle.borderColor, config.borderColors[index % config.borderColors.length] || '#ffffff'),
      visible: item.visible !== false,
      selectable: item.selectable !== false,
      offset: num(item.offset, 0),
      raw: item,
    })
  }
  return result
}

export function resolveRoseLayout(node: Node2D, hoveredIndex: number | null = null, selectedIndices: number[] = [], progress = 1, hiddenIndices: number[] = []) {
  const config = resolveRoseConfig(node.widgetConfig ?? {}, node)
  const items = getRoseItems(node, config)
  const hidden = new Set(hiddenIndices)
  const activeItems = items.filter((item) => item.visible && !hidden.has(item.index))
  const total = activeItems.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  const maxValue = activeItems.reduce((max, item) => Math.max(max, Math.max(0, item.value)), 0)
  const cx = node.width * config.centerX
  const cy = node.height * config.centerY
  const maxR = Math.min(node.width, node.height) / 2
  const outerR = config.outerRadius <= 1 ? config.outerRadius * maxR : config.outerRadius
  const innerR = config.innerRadius <= 1 ? config.innerRadius * maxR : config.innerRadius
  const minR = config.minRadius <= 1 ? config.minRadius * maxR : config.minRadius
  const activeCount = activeItems.length
  const gap = Math.max(0, config.gapAngle)
  const totalSpan = config.totalAngle === 360 ? Math.max(0, 360 - Math.max(0, activeCount - 1) * gap) : Math.max(0, config.totalAngle - activeCount * gap)
  const spanMap = new Map<number, number>()
  if (config.isRose && config.roseType === 'area') {
    const each = activeCount > 0 ? totalSpan / activeCount : 0
    for (const item of activeItems) spanMap.set(item.index, each)
  } else {
    const rawSpans = activeItems.map((item) => (total > 0 ? (Math.max(0, item.value) / total) * totalSpan : activeCount > 0 ? totalSpan / activeCount : 0))
    let deficit = 0
    rawSpans.forEach((span) => { if (span < config.minAngle) deficit += config.minAngle - span })
    const donorTotal = rawSpans.reduce((sum, span) => sum + (span > config.minAngle ? span - config.minAngle : 0), 0)
    rawSpans.forEach((span, i) => {
      if (span < config.minAngle) spanMap.set(activeItems[i]!.index, config.minAngle)
      else {
        const trim = deficit > 0 && donorTotal > 0 ? ((span - config.minAngle) / donorTotal) * deficit : 0
        spanMap.set(activeItems[i]!.index, Math.max(config.minAngle, span - trim))
      }
    })
  }
  const dir = config.clockwise ? 1 : -1
  let cursor = -config.startAngle
  const slices = items.map((item) => {
    const active = item.visible && !hidden.has(item.index)
    const span = active ? Math.max(0, spanMap.get(item.index) ?? 0) : 0
    const start = config.clockwise ? cursor : cursor - span
    const end = config.clockwise ? cursor + span : cursor
    if (span > 0) cursor += dir * (span + gap)
    const share = total > 0 ? Math.max(0, item.value) / total : 0
    const isHovered = active && hoveredIndex === item.index
    const isSelected = active && selectedIndices.includes(item.index)
    const itemHover = asRecord(item.raw.hoverStyle)
    const itemSelect = asRecord(item.raw.selectStyle)
    const scale = isSelected ? num(itemSelect.scaleSize, config.selectStyle.scaleSize) : isHovered ? num(itemHover.scaleSize, config.hoverStyle.scaleSize) : 0
    const ratio = maxValue > 0 ? Math.max(0, item.value) / maxValue : 1
    const rawOuter = config.isRose ? innerR + (outerR - innerR) * ratio : outerR
    const itemOuter = Math.max(innerR, config.isRose && config.minRadius > 0 ? Math.max(rawOuter, minR) : rawOuter)
    const reveal = Math.max(0, Math.min(1, progress))
    const revealSpan = span * reveal
    const isArcMode = config.initTransitionType === 'expandFromArcStartAngle'
    const revealBase = isArcMode ? (config.clockwise ? start : end) : config.startAngle
    const rStart = config.clockwise ? revealBase : revealBase - revealSpan
    const rEnd = config.clockwise ? revealBase + revealSpan : revealBase
    return {
      ...item,
      visible: active,
      startAngle: rStart,
      endAngle: rEnd,
      span,
      visibleSpan: active ? revealSpan : 0,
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
