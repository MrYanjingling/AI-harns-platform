import type { Node2D } from '@twin-studio/schema'

import { createLoadingStyle } from './loadingStyle'

export type FunnelRecord = Record<string, any>

export interface FunnelDataItem extends FunnelRecord {
  displayName?: string
  name?: string
  tag?: string
  value?: number
  icon?: string
  iconWidth?: number
  iconHeight?: number
  legendVisible?: boolean
}

export interface FunnelConfig extends FunnelRecord {
  themeClass: string
  colors: unknown[]
  padding: [number, number, number, number]
  min: number
  max: number
  gap: number
  funnelAlign: string
  loading: boolean
  loadingStyle: FunnelRecord
  transition: FunnelRecord
  labelStyle: FunnelRecord
  labelLineStyle: FunnelRecord
  funnelStyle: FunnelRecord
  legendStyle: FunnelRecord
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  handleEvent: string
}

export const FUNNEL_DEFAULT_COLORS = [
  '#69c1f2',
  'rgb(66,117,255)',
  'rgb(20,62,179)',
  'rgb(255,216,59)',
  'rgb(252,182,154)',
  'rgb(98,245,242)',
  '#68d48f',
  'rgb(138,117,255)',
]

export const FUNNEL_DEFAULT_ITEMS: FunnelDataItem[] = [
  { displayName: 'data_0', value: 100 },
  { displayName: 'data_1', value: 70 },
  { displayName: 'data_2', value: 65 },
  { displayName: 'data_3', value: 32 },
  { displayName: 'data_4', value: 21 },
]

export const FUNNEL_DEFAULT_LABEL_STYLE: FunnelRecord = {
  visible: true,
  color: 'rgb(255,255,255)',
  font: '14px arial, sans-serif',
  position: 'inside',
  rotate: 0,
  overflow: 'clip',
  ellipsis: '...',
  lineHeight: 0,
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

export const FUNNEL_DEFAULT_LABEL_LINE_STYLE: FunnelRecord = {
  visible: true,
  length: 6,
  color: '',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'butt',
}

export const FUNNEL_DEFAULT_FUNNEL_STYLE: FunnelRecord = {
  type: '',
  cornerRadius: 5,
  topColor: '',
  brightness: 30,
  perspectiveRatio: 0.1,
}

export const FUNNEL_DEFAULT_LEGEND_LABEL_STYLE: FunnelRecord = {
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

export const FUNNEL_DEFAULT_LEGEND_STYLE: FunnelRecord = {
  visible: false,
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
  labelStyle: { ...FUNNEL_DEFAULT_LEGEND_LABEL_STYLE },
  itemStyle: { padding: [0, 0, 0, 0], backgroundImage: '' },
  iconStyle: {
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
  },
  hoverStyle: { labelColor: '' },
  invisibleStyle: { labelColor: 'rgb(207,207,207)', iconColor: 'rgb(207,207,207)' },
  scrollbarStyle: {
    scrollable: true,
    pannable: true,
    scrollbarColor: 'rgba(23,139,255,0.60)',
    scrollbarGap: 0,
    scrollbarWidth: 4,
    scrollbarWidthAbsolute: false,
    scrollbarInteractiveSize: 6,
    autoHideScrollbar: false,
    scrollSpeed: 1,
    momentumScroll: true,
    padding: [0, 0, 0, 0],
    trackStyle: { color: '', cornerRadius: 0, extendSize: 0 },
    hoverStyle: { color: '', cornerRadius: 0, extendSize: 0 },
    pressedStyle: { color: '', cornerRadius: 0, extendSize: 0 },
    autoScrollStyle: {
      direction: '',
      step: 1,
      pauseWhenHover: true,
      animationType: 'loop',
      pauseDuration: 1000,
      walkDistance: 20,
    },
    stopPropagation: false,
  },
  toolTipEnabled: true,
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  getItemSize: '',
  handleEvent: '',
}

export const FUNNEL_DEFAULT_TRANSITION: FunnelRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

function asRecord(v: unknown): FunnelRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as FunnelRecord) : {}
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function intOrUndefined(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? Math.trunc(n) : undefined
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

function paintValue(v: unknown, fallback: string | unknown[]): string | unknown[] {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return clone(v)
  return Array.isArray(fallback) ? clone(fallback) : fallback
}

function parseCorner4(v: unknown, fallback: [number, number, number, number]): [number, number, number, number] {
  if (Array.isArray(v)) {
    const nums = v.map((x) => Math.max(0, num(x, 0)))
    if (nums.length >= 4) return [nums[0]!, nums[1]!, nums[2]!, nums[3]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
  }
  if (typeof v === 'number' && Number.isFinite(v)) {
    const n = Math.max(0, v)
    return [n, n, n, n]
  }
  return [...fallback]
}

function normalizeTransition(rawValue: unknown): FunnelRecord {
  const raw = asRecord(rawValue)
  return {
    enabled: bool(raw.enabled, true),
    duration: Math.max(0, num(raw.duration, 500)),
    frames: intOrUndefined(raw.frames) !== undefined ? Math.max(0, intOrUndefined(raw.frames)!) : undefined,
    easing: str(raw.easing, ''),
  }
}

function normalizeLabelStyle(rawValue: unknown): FunnelRecord {
  const raw = asRecord(rawValue)
  const base = FUNNEL_DEFAULT_LABEL_STYLE
  const out: FunnelRecord = { ...base, ...raw }
  out.visible = bool(out.visible, true)
  out.color = paintValue(out.color, 'rgb(255,255,255)')
  out.font = str(out.font, '14px arial, sans-serif')
  const pos = str(out.position, 'inside')
  out.position = pos === 'left' || pos === 'right' || pos === 'inside' ? pos : 'inside'
  out.rotate = num(out.rotate, 0)
  const overflow = str(out.overflow, 'clip')
  out.overflow = overflow === 'clip' || overflow === 'ellipsis' || overflow === 'break' || overflow === 'breakWord' ? overflow : 'clip'
  out.ellipsis = str(out.ellipsis, '...')
  out.lineHeight = Math.max(0, num(out.lineHeight, 0))
  out.formatter = str(out.formatter, '')
  out.getFormatter = str(out.getFormatter, '')
  out.rich = Array.isArray(raw.rich) ? clone(raw.rich) : []
  out.padding = parseCorner4(raw.padding, [0, 0, 0, 0])
  out.width = Math.max(0, num(out.width, 0))
  out.height = Math.max(0, num(out.height, 0))
  out.background = paintValue(out.background, '')
  out.draw = str(out.draw, '')
  out.borderColor = str(out.borderColor, '')
  out.borderWidth = Math.max(0, num(out.borderWidth, 0))
  out.borderPattern = Array.isArray(raw.borderPattern)
    ? raw.borderPattern.map((x: unknown) => Math.max(0, num(x, 0))).filter((x: number) => x > 0)
    : []
  out.borderDashOffset = num(out.borderDashOffset, 0)
  out.cornerRadius = parseCorner4(out.cornerRadius, [0, 0, 0, 0])
  out.shadowColor = str(out.shadowColor, '')
  out.shadowBlur = Math.max(0, num(out.shadowBlur, 6))
  out.shadowOffsetX = num(out.shadowOffsetX, 3)
  out.shadowOffsetY = num(out.shadowOffsetY, 3)
  return out
}

function normalizeLabelLineStyle(rawValue: unknown): FunnelRecord {
  const raw = asRecord(rawValue)
  const out: FunnelRecord = { ...FUNNEL_DEFAULT_LABEL_LINE_STYLE, ...raw }
  out.visible = bool(out.visible, true)
  out.length = Math.max(0, num(out.length, 6))
  out.color = str(out.color, '')
  out.width = Math.max(0, num(out.width, 1))
  out.pattern = Array.isArray(raw.pattern)
    ? raw.pattern.map((x: unknown) => Math.max(0, num(x, 0))).filter((x: number) => x > 0)
    : []
  out.dashOffset = num(out.dashOffset, 0)
  const cap = str(out.cap, 'butt')
  out.cap = cap === 'butt' || cap === 'round' || cap === 'square' ? cap : 'butt'
  return out
}

function normalizeFunnelStyle(rawValue: unknown): FunnelRecord {
  const raw = asRecord(rawValue)
  const out: FunnelRecord = { ...FUNNEL_DEFAULT_FUNNEL_STYLE, ...raw }
  out.type = str(out.type, '') === 'cone3d' ? 'cone3d' : ''
  out.cornerRadius = Math.max(0, num(out.cornerRadius, 5))
  out.topColor = paintValue(out.topColor, '')
  out.brightness = num(out.brightness, 30)
  out.perspectiveRatio = Math.max(0, Math.min(1, num(out.perspectiveRatio, 0.1)))
  return out
}

function normalizeLegendStyle(rawValue: unknown): FunnelRecord {
  const raw = asRecord(rawValue)
  const base = FUNNEL_DEFAULT_LEGEND_STYLE
  const out: FunnelRecord = { ...base, ...raw }
  out.visible = bool(raw.visible, false)
  const orientation = str(raw.orientation, 'top')
  out.orientation = orientation === 'top' || orientation === 'right' || orientation === 'bottom' || orientation === 'left' ? orientation : 'top'
  const boxDirection = str(raw.boxDirection, 'left-top')
  out.boxDirection = boxDirection
  out.autoSize = bool(raw.autoSize, false)
  out.visibleToggleEnabled = bool(raw.visibleToggleEnabled, true)
  out.size = Math.max(0, num(raw.size, 24))
  out.themeClass = str(raw.themeClass, '')
  const align = str(raw.align, 'center')
  out.align = align === 'left' || align === 'right' || align === 'center' ? align : 'center'
  const vAlign = str(raw.vAlign, 'middle')
  out.vAlign = vAlign === 'top' || vAlign === 'bottom' || vAlign === 'middle' ? vAlign : 'middle'
  out.hGap = Math.max(0, num(raw.hGap, 20))
  out.vGap = Math.max(0, num(raw.vGap, 5))
  out.padding = parseCorner4(raw.padding, [2, 2, 2, 2])

  const rawLabel = asRecord(raw.labelStyle)
  out.labelStyle = { ...FUNNEL_DEFAULT_LEGEND_LABEL_STYLE, ...rawLabel }
  out.labelStyle.color = paintValue(rawLabel.color, '')
  out.labelStyle.font = str(rawLabel.font, '14px arial, sans-serif')
  out.labelStyle.lineHeight = Math.max(0, num(rawLabel.lineHeight, 0))
  out.labelStyle.percentPrecision = Math.max(0, Math.round(num(rawLabel.percentPrecision, 2)))
  out.labelStyle.formatter = str(rawLabel.formatter, '')
  out.labelStyle.getFormatter = str(rawLabel.getFormatter, '')
  const overflow = str(rawLabel.overflow, 'clip')
  out.labelStyle.overflow = overflow === 'clip' || overflow === 'ellipsis' || overflow === 'break' || overflow === 'breakWord' ? overflow : 'clip'
  out.labelStyle.ellipsis = str(rawLabel.ellipsis, '...')
  out.labelStyle.rich = Array.isArray(rawLabel.rich) ? clone(rawLabel.rich) : []
  out.labelStyle.padding = parseCorner4(rawLabel.padding, [0, 0, 0, 0])
  out.labelStyle.width = Math.max(0, num(rawLabel.width, 0))
  out.labelStyle.height = Math.max(0, num(rawLabel.height, 0))
  out.labelStyle.background = paintValue(rawLabel.background, '')
  out.labelStyle.draw = str(rawLabel.draw, '')
  out.labelStyle.borderColor = str(rawLabel.borderColor, '')
  out.labelStyle.borderWidth = Math.max(0, num(rawLabel.borderWidth, 0))
  out.labelStyle.borderPattern = Array.isArray(rawLabel.borderPattern) ? rawLabel.borderPattern.map((x: unknown) => Math.max(0, num(x, 0))).filter((x: number) => x > 0) : []
  out.labelStyle.borderDashOffset = num(rawLabel.borderDashOffset, 0)
  out.labelStyle.cornerRadius = parseCorner4(rawLabel.cornerRadius, [0, 0, 0, 0])

  const rawItem = asRecord(raw.itemStyle)
  out.itemStyle = { padding: parseCorner4(rawItem.padding, [0, 0, 0, 0]), backgroundImage: str(rawItem.backgroundImage, '') }

  const rawIcon = asRecord(raw.iconStyle)
  out.iconStyle = { ...base.iconStyle, ...rawIcon }
  const iconOrientation = str(rawIcon.orientation, 'left')
  out.iconStyle.orientation = ['left', 'right', 'top', 'bottom'].includes(iconOrientation) ? iconOrientation : 'left'
  out.iconStyle.gap = Math.max(0, num(rawIcon.gap, 10))
  out.iconStyle.icon = str(rawIcon.icon, '')
  out.iconStyle.iconBlend = bool(rawIcon.iconBlend, true)
  out.iconStyle.width = Math.max(0, num(rawIcon.width, 12))
  out.iconStyle.height = Math.max(0, num(rawIcon.height, 12))
  out.iconStyle.offsetX = num(rawIcon.offsetX, 0)
  out.iconStyle.offsetY = num(rawIcon.offsetY, 0)
  out.iconStyle.cornerRadius = parseCorner4(rawIcon.cornerRadius, [2, 2, 2, 2])
  out.iconStyle.draw = str(rawIcon.draw, '')

  const rawHover = asRecord(raw.hoverStyle)
  out.hoverStyle = { labelColor: str(rawHover.labelColor, '') }
  const rawInvisible = asRecord(raw.invisibleStyle)
  out.invisibleStyle = {
    labelColor: paintValue(rawInvisible.labelColor, 'rgb(207,207,207)'),
    iconColor: paintValue(rawInvisible.iconColor, 'rgb(207,207,207)'),
  }

  const rawSb = asRecord(raw.scrollbarStyle)
  const baseSb = base.scrollbarStyle as FunnelRecord
  const rawTrack = asRecord(rawSb.trackStyle)
  const rawScrollHover = asRecord(rawSb.hoverStyle)
  const rawPressed = asRecord(rawSb.pressedStyle)
  const rawAuto = asRecord(rawSb.autoScrollStyle)
  out.scrollbarStyle = {
    ...baseSb,
    ...rawSb,
    scrollable: bool(rawSb.scrollable, true),
    pannable: bool(rawSb.pannable, true),
    scrollbarColor: paintValue(rawSb.scrollbarColor, 'rgba(23,139,255,0.60)'),
    scrollbarGap: Math.max(0, num(rawSb.scrollbarGap, 0)),
    scrollbarWidth: Math.max(0, num(rawSb.scrollbarWidth, 4)),
    scrollbarWidthAbsolute: bool(rawSb.scrollbarWidthAbsolute, false),
    scrollbarInteractiveSize: Math.max(0, num(rawSb.scrollbarInteractiveSize, 6)),
    autoHideScrollbar: bool(rawSb.autoHideScrollbar, false),
    scrollSpeed: Math.max(0, num(rawSb.scrollSpeed, 1)),
    momentumScroll: bool(rawSb.momentumScroll, true),
    padding: parseCorner4(rawSb.padding, [0, 0, 0, 0]),
    trackStyle: {
      color: paintValue(rawTrack.color, ''),
      cornerRadius: parseCorner4(rawTrack.cornerRadius, [0, 0, 0, 0]),
      extendSize: num(rawTrack.extendSize, 0),
    },
    hoverStyle: {
      color: paintValue(rawScrollHover.color, ''),
      cornerRadius: parseCorner4(rawScrollHover.cornerRadius, [0, 0, 0, 0]),
      extendSize: num(rawScrollHover.extendSize, 0),
    },
    pressedStyle: {
      color: paintValue(rawPressed.color, ''),
      cornerRadius: parseCorner4(rawPressed.cornerRadius, [0, 0, 0, 0]),
      extendSize: num(rawPressed.extendSize, 0),
    },
    autoScrollStyle: {
      direction: str(rawAuto.direction, ''),
      step: num(rawAuto.step, 1),
      pauseWhenHover: bool(rawAuto.pauseWhenHover, true),
      animationType: str(rawAuto.animationType, 'loop'),
      pauseDuration: Math.max(0, num(rawAuto.pauseDuration, 1000)),
      walkDistance: num(rawAuto.walkDistance, 20),
    },
    stopPropagation: bool(rawSb.stopPropagation, false),
  }

  out.toolTipEnabled = bool(raw.toolTipEnabled, true)
  out.toolTipImage = str(raw.toolTipImage, '')
  out.getToolTipSize = str(raw.getToolTipSize, '')
  out.getToolTipAttr = str(raw.getToolTipAttr, '')
  out.getItemSize = str(raw.getItemSize, '')
  out.handleEvent = str(raw.handleEvent, '')
  return out
}

export function createDefaultFunnelConfig(): FunnelConfig {
  return {
    themeClass: '',
    colors: [...FUNNEL_DEFAULT_COLORS],
    padding: [5, 5, 5, 5],
    min: 10,
    max: 100,
    gap: 2,
    funnelAlign: 'center',
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: { ...FUNNEL_DEFAULT_TRANSITION },
    labelStyle: clone(FUNNEL_DEFAULT_LABEL_STYLE),
    labelLineStyle: clone(FUNNEL_DEFAULT_LABEL_LINE_STYLE),
    funnelStyle: clone(FUNNEL_DEFAULT_FUNNEL_STYLE),
    legendStyle: clone(FUNNEL_DEFAULT_LEGEND_STYLE),
    toolTipEnabled: true,
    toolTipFormatter: '{a}: {b}',
    getToolTipFormatter: '',
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    handleEvent: '',
  }
}

export function resolveFunnelConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): FunnelConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.funnelConfig)
  const defaults = createDefaultFunnelConfig()
  const align = str(raw.funnelAlign, 'center')
  return {
    themeClass: str(raw.themeClass, ''),
    colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? clone(raw.colors) : [...FUNNEL_DEFAULT_COLORS],
    padding: parseCorner4(raw.padding, defaults.padding),
    min: Math.max(0, num(raw.min, defaults.min)),
    max: Math.max(1, num(raw.max, defaults.max)),
    gap: Math.max(0, num(raw.gap, defaults.gap)),
    funnelAlign: align === 'left' || align === 'right' || align === 'center' ? align : 'center',
    loading: bool(raw.loading, false),
    loadingStyle: createLoadingStyle(raw.loadingStyle),
    transition: normalizeTransition(raw.transition),
    labelStyle: normalizeLabelStyle(raw.labelStyle),
    labelLineStyle: normalizeLabelLineStyle(raw.labelLineStyle),
    funnelStyle: normalizeFunnelStyle(raw.funnelStyle),
    legendStyle: normalizeLegendStyle(raw.legendStyle),
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipFormatter: str(raw.toolTipFormatter, defaults.toolTipFormatter),
    getToolTipFormatter: str(raw.getToolTipFormatter, ''),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    handleEvent: str(raw.handleEvent, str(wc.handleEvent, '')),
  }
}

export function funnelItemText(item: FunnelDataItem): string {
  const raw = item.displayName ?? item.name ?? item.label ?? item.title
  return raw === undefined || raw === null ? '' : String(raw)
}

export function normalizeFunnelItem(raw: unknown, index: number): FunnelDataItem {
  const rec = asRecord(raw)
  const rawName = rec.displayName ?? rec.name ?? rec.label ?? rec.title
  const displayName = rawName === undefined || rawName === null || rawName === '' ? `data_${index}` : String(rawName)
  const valueRaw = rec.value ?? rec.count
  const value = valueRaw === undefined || valueRaw === null || valueRaw === '' || !Number.isFinite(Number(valueRaw))
    ? 0
    : Number(valueRaw)
  const item: FunnelDataItem = { ...rec, displayName, value }
  if (rec.name !== undefined && rec.name !== null) item.name = String(rec.name)
  if (rec.tag !== undefined && rec.tag !== null) item.tag = String(rec.tag)
  if (rec.icon !== undefined && rec.icon !== null) item.icon = String(rec.icon)
  if (rec.iconWidth !== undefined && rec.iconWidth !== null && Number.isFinite(Number(rec.iconWidth))) item.iconWidth = Number(rec.iconWidth)
  if (rec.iconHeight !== undefined && rec.iconHeight !== null && Number.isFinite(Number(rec.iconHeight))) item.iconHeight = Number(rec.iconHeight)
  if (rec.legendVisible !== undefined) item.legendVisible = Boolean(rec.legendVisible)
  return item
}

export function getFunnelItems(node: Node2D): FunnelDataItem[] {
  const chartData = asRecord(node.chartData)
  if (Array.isArray(chartData.funnelItems)) {
    return chartData.funnelItems.map((entry, index) => normalizeFunnelItem(entry, index))
  }
  if (Array.isArray(chartData.pieItems)) {
    return chartData.pieItems.map((entry: unknown, index: number) => {
      const rec = asRecord(entry)
      return normalizeFunnelItem({ displayName: rec.displayName ?? rec.name, value: rec.value, ...(rec.tag !== undefined ? { tag: rec.tag } : {}) }, index)
    })
  }
  return clone(FUNNEL_DEFAULT_ITEMS)
}

function extractFunnelRawItems(input: unknown): unknown[] | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        return null
      }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.funnelItems !== undefined) raw = obj.funnelItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.values !== undefined) raw = obj.values
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.d)) {
      return obj.d.map((entry) => {
        const rec = asRecord(entry)
        const p = asRecord(rec.p)
        const a = asRecord(rec.a)
        const s = asRecord(rec.s)
        return {
          id: p.id ?? rec.id ?? rec.i,
          displayName: p.displayName ?? p.name ?? p.label ?? p.title ?? rec.displayName ?? rec.name ?? rec.label ?? rec.title,
          tag: p.tag ?? rec.tag,
          value: a.value ?? s.value ?? rec.value ?? p.value,
          icon: p.icon ?? rec.icon,
          iconWidth: s.iconWidth ?? rec.iconWidth,
          iconHeight: s.iconHeight ?? rec.iconHeight,
          legendVisible: s.legendVisible ?? rec.legendVisible,
        }
      })
    }
    if (
      obj.displayName !== undefined ||
      obj.name !== undefined ||
      obj.value !== undefined ||
      obj.tag !== undefined
    ) {
      return [obj]
    }
  }
  if (Array.isArray(raw)) return raw
  return null
}

export function parseFunnelItemsPayload(input: unknown): FunnelDataItem[] | null {
  const raw = extractFunnelRawItems(input)
  if (!raw) return null
  const output: FunnelDataItem[] = []
  raw.forEach((entry, index) => {
    if (entry === null || entry === undefined) return
    if (typeof entry === 'number') {
      output.push(normalizeFunnelItem({ displayName: `data_${output.length}`, value: entry }, output.length))
      return
    }
    if (typeof entry === 'string') {
      output.push(normalizeFunnelItem({ displayName: entry, value: 0 }, output.length))
      return
    }
    if (typeof entry === 'object' && !Array.isArray(entry)) {
      output.push(normalizeFunnelItem(entry, index))
    }
  })
  return output
}

const FUNNEL_ITEM_STYLE_KEYS = new Set(['icon', 'iconWidth', 'iconHeight', 'legendVisible', 'visible'])
const FUNNEL_IDENTITY_KEYS = ['id', 'tag', 'name', 'displayName', 'label', 'title'] as const

export function mergeFunnelBindingItems(node: Node2D, input: unknown): FunnelDataItem[] | null {
  const rawItems = extractFunnelRawItems(input)
  if (!rawItems) return null
  const existing = Array.isArray(node.chartData?.funnelItems)
    ? (node.chartData?.funnelItems as Array<Record<string, unknown>>)
    : []
  const template = existing[0]
  const used = new Set<number>()
  const output: FunnelDataItem[] = []

  const pickTemplateStyle = (base: FunnelDataItem) => {
    if (!template) return
    for (const key of FUNNEL_ITEM_STYLE_KEYS) {
      if (base[key] === undefined && template[key] !== undefined) base[key] = clone(template[key])
    }
  }

  rawItems.forEach((entry, index) => {
    if (entry === null || entry === undefined) return
    const rec = typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : undefined
    const incomingName = rec
      ? String(rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? '').trim()
      : typeof entry === 'string'
        ? entry.trim()
        : ''
    const incomingValues = new Set<string>()
    if (incomingName) incomingValues.add(incomingName)
    if (rec) {
      for (const key of FUNNEL_IDENTITY_KEYS) {
        const incomingValue = rec[key]
        if (incomingValue !== undefined && incomingValue !== null && incomingValue !== '') {
          incomingValues.add(String(incomingValue))
        }
      }
    }
    let staticIdx = -1
    if (incomingValues.size > 0) {
      staticIdx = existing.findIndex((item, i) => {
        if (used.has(i)) return false
        for (const key of FUNNEL_IDENTITY_KEYS) {
          const staticValue = item?.[key]
          if (staticValue !== undefined && staticValue !== null && staticValue !== '' && incomingValues.has(String(staticValue))) {
            return true
          }
        }
        return false
      })
    }
    if (staticIdx < 0 && index < existing.length && !used.has(index)) staticIdx = index
    const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
    if (staticIdx >= 0) used.add(staticIdx)

    const base: FunnelDataItem = staticItem
      ? clone(staticItem) as FunnelDataItem
      : normalizeFunnelItem({ displayName: `data_${index}`, value: 0 }, index)
    pickTemplateStyle(base)

    if (rec) {
      if (rec.id !== undefined && rec.id !== null && rec.id !== '') base.id = String(rec.id)
      const displayName = rec.displayName ?? rec.name ?? rec.label ?? rec.title
      if (displayName !== undefined && displayName !== null) base.displayName = String(displayName)
      if (rec.tag !== undefined && rec.tag !== null) base.tag = String(rec.tag)
      const valueRaw = rec.value ?? rec.count
      if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) {
        base.value = Number(valueRaw)
      }
      for (const key of FUNNEL_ITEM_STYLE_KEYS) {
        if (staticItem && staticItem[key] !== undefined) base[key] = clone(staticItem[key])
        else if (staticItem) delete base[key]
      }
    } else if (typeof entry === 'number' && Number.isFinite(entry)) {
      base.value = entry
    } else if (typeof entry === 'string') {
      base.displayName = entry
    }
    if (!base.displayName) base.displayName = `data_${index}`
    output.push(base)
  })
  return output
}

export function createFunnelNodeDataDefaults(): { chartData: Record<string, unknown>; widgetConfig: Record<string, unknown> } {
  return {
    chartData: {
      sourceMode: 'static',
      funnelItems: clone(FUNNEL_DEFAULT_ITEMS),
    },
    widgetConfig: {
      funnelConfig: createDefaultFunnelConfig() as unknown as Record<string, unknown>,
    },
  }
}
