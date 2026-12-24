import type { LoadingStyleConfig, Node2D } from '@twin-studio/schema'
import { DEFAULT_LOADING_STYLE, createLoadingStyle } from './loadingStyle'

export type CollapseSpacing = [number, number, number, number]
export type CollapseAlign = 'left' | 'center' | 'right'
export type CollapseVAlign = 'top' | 'middle' | 'bottom'
export type CollapseBlendMode = 'multiply' | 'override' | 'override_rgb' | 'override_a'
export type CollapseCapStyle = 'butt' | 'round' | 'square'
export type CollapseJoinStyle = 'miter' | 'round' | 'bevel'
export type CollapseIconPosition = 'onLabelLeft' | 'onLabelRight' | 'onFoldIconLeft' | 'onFoldIconRight'
export type CollapseAutoScrollDirection = '' | 'h' | 'v'
export type CollapseAnimationType = 'loop' | 'pingpong' | 'walk-stop'

export interface CollapseDataNode {
  displayName: string
  expand?: boolean
  visible?: boolean
  disabled?: boolean
  icon?: string
  blendColor?: string
  body?: string
  children?: CollapseDataNode[]
}

export interface CollapseIconItem {
  icon?: string
  name?: string
  position?: CollapseIconPosition
  width?: number
  height?: number
  offsetX?: number
  offsetY?: number
}

export interface CollapseHeadStyle {
  background?: string
  backgroundImage?: string
  width?: number
  height?: number
  widthFull?: boolean
  icons?: CollapseIconItem[]
  draw?: string
  bottomLineWidth?: number
  bottomLineColor?: string
}

export interface CollapseLabelStyle {
  visible?: boolean
  color?: string
  font?: string
  align?: CollapseAlign
  vAlign?: CollapseVAlign
  offsetX?: number
  offsetY?: number
}

export interface CollapseExpandIconStyle {
  expandIcon?: string
  collapseIcon?: string
  expandIconBlendColor?: string
  collapseIconBlendColor?: string
  expandIconTips?: string
  collapseIconTips?: string
  expandRotation?: number
  collapseRotation?: number
  width?: number
  height?: number
  offsetX?: number
  offsetY?: number
  position?: CollapseAlign
}

export interface CollapseBodyStyle {
  background?: string
  height?: number
  getHeight?: string
  draw?: string
  icon?: string
  iconWidth?: number
  iconHeight?: number
  iconWidthFull?: boolean
  iconHeightFull?: boolean
  iconAlign?: CollapseAlign
  iconVAlign?: CollapseVAlign
}

export interface CollapsePaletteIconStyle {
  icon?: string
  background?: string
  blendColor?: string
  blendMode?: CollapseBlendMode
  width?: number
  height?: number
  margin?: CollapseSpacing
  backgroundCornerRadius?: CollapseSpacing
}

export interface CollapseBorderStyle {
  color?: string
  width?: number
  pattern?: number[]
  dashOffset?: number
  cap?: CollapseCapStyle
  join?: CollapseJoinStyle
  cornerRadius?: CollapseSpacing
}

export interface CollapseStateStyle {
  background?: string
  backgroundImage?: string
  labelColor?: string
  labelFont?: string
  expandIconBlendColor?: string
  collapseIconBlendColor?: string
  bottomLineColor?: string
  icons?: CollapseIconItem[]
  paletteIcon?: string
  paletteIconBlendColor?: string
  paletteIconBackground?: string
  triggerEvent?: boolean
}

export interface CollapseTrackStyle {
  color?: string
  cornerRadius?: CollapseSpacing
  extendSize?: number
}

export interface CollapseAutoScrollStyle {
  direction?: CollapseAutoScrollDirection
  step?: number
  pauseWhenHover?: boolean
  animationType?: CollapseAnimationType
  walkDistance?: number
  pauseDuration?: number
}

export interface CollapseScrollbarStyle {
  scrollbarColor?: string
  scrollbarGap?: number
  scrollbarWidth?: number
  scrollbarWidthAbsolute?: boolean
  scrollbarInteractiveSize?: number
  scrollSpeed?: number
  padding?: CollapseSpacing
  trackStyle?: CollapseTrackStyle
  autoScrollStyle?: CollapseAutoScrollStyle
  scrollable?: boolean
  pannable?: boolean
  autoHideScrollbar?: boolean
  momentumScroll?: boolean
  stopPropagation?: boolean
}

export type CollapseLoadingStyle = Partial<LoadingStyleConfig>

export type ResolvedCollapseHeadStyle = Required<CollapseHeadStyle>
export type ResolvedCollapseLabelStyle = Required<CollapseLabelStyle>
export type ResolvedCollapseExpandIconStyle = Required<CollapseExpandIconStyle>
export type ResolvedCollapseBodyStyle = Required<CollapseBodyStyle>
export type ResolvedCollapsePaletteIconStyle = Required<CollapsePaletteIconStyle>
export type ResolvedCollapseBorderStyle = Required<CollapseBorderStyle>
export type ResolvedCollapseStateStyle = Required<CollapseStateStyle>
export type ResolvedCollapseTrackStyle = Required<CollapseTrackStyle>
export type ResolvedCollapseAutoScrollStyle = Required<CollapseAutoScrollStyle>
export type ResolvedCollapseScrollbarStyle = Omit<Required<CollapseScrollbarStyle>, 'trackStyle' | 'autoScrollStyle'> & {
  trackStyle: ResolvedCollapseTrackStyle
  autoScrollStyle: ResolvedCollapseAutoScrollStyle
}
export type ResolvedCollapseLoadingStyle = Required<CollapseLoadingStyle>

export interface ResolvedCollapseStyles {
  headStyle: ResolvedCollapseHeadStyle
  labelStyle: ResolvedCollapseLabelStyle
  expandIconStyle: ResolvedCollapseExpandIconStyle
  bodyStyle: ResolvedCollapseBodyStyle
  paletteIconStyle: ResolvedCollapsePaletteIconStyle
  borderStyle: ResolvedCollapseBorderStyle
  hoverStyle: ResolvedCollapseStateStyle
  selectStyle: ResolvedCollapseStateStyle
  disabledStyle: ResolvedCollapseStateStyle
  scrollbarStyle: ResolvedCollapseScrollbarStyle
  loadingStyle: ResolvedCollapseLoadingStyle
}

const HEAD_BG =
  'linear-gradient(180deg, rgba(191,233,255,0.20) 0%, rgba(178,219,255,0.12) 8.696%, rgba(168,200,255,0.10) 92.609%, rgba(67,75,120,0.20) 98.261%)'
const HOVER_BG =
  'linear-gradient(180deg, rgba(191,233,255,0.30) 0%, rgba(178,219,255,0.18) 8.696%, rgba(168,200,255,0.16) 92.609%, rgba(67,75,120,0.20) 98.261%)'
const SELECT_BG = 'linear-gradient(135.39deg, rgb(29,169,245) 0%, rgb(61,94,255) 100%)'
const DISABLED_BG =
  'linear-gradient(180deg, rgba(191,233,255,0.14) 0%, rgba(178,219,255,0.08) 8.696%, rgba(168,200,255,0.07) 92.609%, rgba(67,75,120,0.10) 98.261%)'

export const DEFAULT_COLLAPSE_DATA_MODEL: CollapseDataNode[] = [
  { displayName: 'Panel1', expand: true },
  { displayName: 'Panel2', expand: false },
  { displayName: 'Panel3', expand: false },
  { displayName: 'Panel4', expand: false },
  { displayName: 'Panel5', expand: false },
  { displayName: 'Panel6', expand: false },
]

export const DEFAULT_COLLAPSE_HEAD_STYLE: ResolvedCollapseHeadStyle = {
  background: HEAD_BG,
  backgroundImage: '',
  width: 100,
  height: 36,
  widthFull: true,
  icons: [],
  draw: '',
  bottomLineWidth: 0,
  bottomLineColor: '#ffffff',
}

export const DEFAULT_COLLAPSE_LABEL_STYLE: ResolvedCollapseLabelStyle = {
  visible: true,
  color: 'rgb(99,164,255)',
  font: '12px arial, sans-serif',
  align: 'left',
  vAlign: 'middle',
  offsetX: 15,
  offsetY: 0,
}

export const DEFAULT_COLLAPSE_EXPAND_ICON_STYLE: ResolvedCollapseExpandIconStyle = {
  expandIcon: 'drawing.triangle',
  collapseIcon: '',
  expandIconBlendColor: 'rgb(102,252,255)',
  collapseIconBlendColor: 'rgb(99,164,255)',
  expandIconTips: '',
  collapseIconTips: '',
  expandRotation: 3.14159,
  collapseRotation: 1.5708,
  width: 15,
  height: 15,
  offsetX: -10,
  offsetY: 0,
  position: 'right',
}

export const DEFAULT_COLLAPSE_BODY_STYLE: ResolvedCollapseBodyStyle = {
  background: '',
  height: 130,
  getHeight: '',
  draw: '',
  icon: '',
  iconWidth: 15,
  iconHeight: 15,
  iconWidthFull: true,
  iconHeightFull: true,
  iconAlign: 'center',
  iconVAlign: 'middle',
}

export const DEFAULT_COLLAPSE_PALETTE_ICON_STYLE: ResolvedCollapsePaletteIconStyle = {
  icon: 'drawing.star',
  background: '',
  blendColor: '',
  blendMode: 'multiply',
  width: 10,
  height: 10,
  margin: [0, 0, 0, 0],
  backgroundCornerRadius: [0, 0, 0, 0],
}

export const DEFAULT_COLLAPSE_BORDER_STYLE: ResolvedCollapseBorderStyle = {
  color: '#ffffff',
  width: 0,
  pattern: [],
  dashOffset: 0,
  cap: 'butt',
  join: 'miter',
  cornerRadius: [0, 0, 0, 0],
}

export const DEFAULT_COLLAPSE_HOVER_STYLE: ResolvedCollapseStateStyle = {
  background: HOVER_BG,
  backgroundImage: '',
  labelColor: '',
  labelFont: '12px arial, sans-serif',
  expandIconBlendColor: '',
  collapseIconBlendColor: '',
  bottomLineColor: '',
  icons: [],
  paletteIcon: '',
  paletteIconBlendColor: '',
  paletteIconBackground: '',
  triggerEvent: false,
}

export const DEFAULT_COLLAPSE_SELECT_STYLE: ResolvedCollapseStateStyle = {
  background: SELECT_BG,
  backgroundImage: '',
  labelColor: 'rgb(219,234,255)',
  labelFont: '14px sans-serif, Arial',
  expandIconBlendColor: '',
  collapseIconBlendColor: '',
  bottomLineColor: '',
  icons: [],
  paletteIcon: '',
  paletteIconBlendColor: '',
  paletteIconBackground: '',
  triggerEvent: false,
}

export const DEFAULT_COLLAPSE_DISABLED_STYLE: ResolvedCollapseStateStyle = {
  background: DISABLED_BG,
  backgroundImage: '',
  labelColor: 'rgba(135,151,173,0.40)',
  labelFont: '12px arial, sans-serif',
  expandIconBlendColor: 'rgba(135,151,173,0.40)',
  collapseIconBlendColor: 'rgba(135,151,173,0.40)',
  bottomLineColor: '',
  icons: [],
  paletteIcon: '',
  paletteIconBlendColor: '',
  paletteIconBackground: '',
  triggerEvent: false,
}

export const DEFAULT_COLLAPSE_TRACK_STYLE: ResolvedCollapseTrackStyle = {
  color: '',
  cornerRadius: [0, 0, 0, 0],
  extendSize: 0,
}

export const DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE: ResolvedCollapseAutoScrollStyle = {
  direction: '',
  step: 1,
  pauseWhenHover: true,
  animationType: 'loop',
  walkDistance: 20,
  pauseDuration: 1000,
}

export const DEFAULT_COLLAPSE_SCROLLBAR_STYLE: ResolvedCollapseScrollbarStyle = {
  scrollbarColor: '#0097f7',
  scrollbarGap: 0,
  scrollbarWidth: 5,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0],
  trackStyle: DEFAULT_COLLAPSE_TRACK_STYLE,
  autoScrollStyle: DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE,
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
}

export const DEFAULT_COLLAPSE_LOADING_STYLE: ResolvedCollapseLoadingStyle = DEFAULT_LOADING_STYLE

function finiteNumber(value: unknown, fallback: number): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

export function normalizeCollapseSpacing(value: unknown, fallback: CollapseSpacing = [0, 0, 0, 0]): CollapseSpacing {
  if (typeof value === 'number') {
    const num = finiteNumber(value, fallback[0])
    return [num, num, num, num]
  }
  if (Array.isArray(value) && value.length > 0) {
    const nums = value.map((item, idx) => finiteNumber(item, fallback[idx] ?? fallback[0]))
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0]
  }
  return [...fallback] as CollapseSpacing
}

function boolValue(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', '', 'off', 'no'].includes(lower)) return false
    if (['true', '1', 'on', 'yes'].includes(lower)) return true
  }
  return value === undefined || value === null ? fallback : Boolean(value)
}

function stringValue(value: unknown, fallback = ''): string {
  if (value === undefined || value === null) return fallback
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return fallback
}

function cloneIconItem(item: CollapseIconItem): CollapseIconItem {
  return { ...item }
}

function normalizeIconItems(value: unknown): CollapseIconItem[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      icon: stringValue(item.icon),
      name: stringValue(item.name),
      position: (['onLabelLeft', 'onLabelRight', 'onFoldIconLeft', 'onFoldIconRight'].includes(String(item.position))
        ? item.position
        : undefined) as CollapseIconPosition | undefined,
      width: item.width === undefined ? undefined : finiteNumber(item.width, 16),
      height: item.height === undefined ? undefined : finiteNumber(item.height, 16),
      offsetX: item.offsetX === undefined ? undefined : finiteNumber(item.offsetX, 0),
      offsetY: item.offsetY === undefined ? undefined : finiteNumber(item.offsetY, 0),
    }))
}

function normalizeCollapseDataNode(raw: unknown, index: number): CollapseDataNode | null {
  if (typeof raw === 'string') {
    const text = raw.trim()
    if (!text) return null
    if ((text.startsWith('[') && text.endsWith(']')) || (text.startsWith('{') && text.endsWith('}'))) {
      try {
        const parsed: unknown = JSON.parse(text)
        const list = Array.isArray(parsed) ? parsed : [parsed]
        const mapped = list.map((item, idx) => normalizeCollapseDataNode(item, idx)).filter(Boolean)
        if (mapped.length > 0) return mapped[0]!
      } catch {
        // keep plain string
      }
    }
    const sep = text.indexOf('|')
    return sep >= 0
      ? { displayName: text.slice(0, sep), body: text.slice(sep + 1) }
      : { displayName: text }
  }
  if (!raw || typeof raw !== 'object') return null
  const rec = raw as Record<string, unknown>
  const props = rec.p && typeof rec.p === 'object' ? (rec.p as Record<string, unknown>) : undefined
  const styles = rec.s && typeof rec.s === 'object' ? (rec.s as Record<string, unknown>) : undefined
  const displayName = stringValue(
    rec.displayName ?? rec.name ?? rec.title ?? rec.label ?? props?.displayName ?? props?.name ?? '',
  )
  const rawExpand = rec.expand ?? styles?.expand
  const rawChildren = rec.children ?? rec.nodes ?? rec.subs ?? rec.comps
  const node: CollapseDataNode = {
    displayName: displayName || `Panel${index + 1}`,
  }
  if (typeof rawExpand === 'boolean') node.expand = rawExpand
  else if (typeof rawExpand === 'string') node.expand = boolValue(rawExpand, false)
  if (rec.visible !== undefined) node.visible = boolValue(rec.visible, true)
  if (rec.disabled !== undefined) node.disabled = boolValue(rec.disabled, false)
  if (rec.icon !== undefined) node.icon = stringValue(rec.icon)
  if (rec.blendColor !== undefined) node.blendColor = stringValue(rec.blendColor)
  if (rec.body !== undefined) node.body = stringValue(rec.body)
  else if (rec.content !== undefined) node.body = stringValue(rec.content)
  if (Array.isArray(rawChildren)) {
    const children = rawChildren
      .map((item, idx) => normalizeCollapseDataNode(item, idx))
      .filter((item): item is CollapseDataNode => Boolean(item))
    if (children.length > 0) node.children = children
  }
  return node
}

function cloneCollapseData(items: CollapseDataNode[]): CollapseDataNode[] {
  return items.map((item) => ({
    ...item,
    ...(item.children ? { children: cloneCollapseData(item.children) } : {}),
  }))
}

function extractDataList(value: unknown): unknown {
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return []
    if ((text.startsWith('[') && text.endsWith(']')) || (text.startsWith('{') && text.endsWith('}'))) {
      try {
        return extractDataList(JSON.parse(text))
      } catch {
        return []
      }
    }
    return [{ displayName: text }]
  }
  if (Array.isArray(value)) return value
  if (!value || typeof value !== 'object') return []
  const obj = value as Record<string, unknown>
  if (Array.isArray(obj.dataModel)) return obj.dataModel
  if (Array.isArray(obj.dm)) return obj.dm
  if (Array.isArray(obj.items)) return obj.items
  if (Array.isArray(obj.nodes)) return obj.nodes
  if (Array.isArray(obj.rows)) return obj.rows
  if (Array.isArray(obj.list)) return obj.list
  if (Array.isArray(obj.data)) return obj.data
  if (Array.isArray(obj.d)) return obj.d
  if (obj.data && typeof obj.data === 'object') return extractDataList(obj.data)
  if (obj.dataModel && typeof obj.dataModel === 'object') return extractDataList(obj.dataModel)
  return []
}

export function mergeCollapseBindingData(
  value: unknown,
  staticItems: CollapseDataNode[] = DEFAULT_COLLAPSE_DATA_MODEL,
): CollapseDataNode[] {
  const rawList = extractDataList(value)
  if (!Array.isArray(rawList)) return cloneCollapseData(staticItems)
  const existing = Array.isArray(staticItems) ? staticItems : []
  const used = new Set<number>()
  let fallbackCursor = 0
  const findStatic = (entry: unknown, _index: number): number => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : null
    const name = rec ? stringValue(rec.displayName ?? rec.name ?? rec.title ?? rec.label, '') : stringValue(entry, '')
    if (name) {
      const found = existing.findIndex((item, idx) => !used.has(idx) && (item.displayName === name || String((item as unknown as Record<string, unknown>).name ?? '') === name))
      if (found >= 0) return found
    }
    for (let idx = fallbackCursor; idx < existing.length; idx += 1) {
      if (!used.has(idx)) {
        fallbackCursor = idx + 1
        return idx
      }
    }
    return -1
  }
  const build = (entries: unknown[]): CollapseDataNode[] => entries.map((entry, index) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : null
    const matchIndex = findStatic(entry, index)
    const matched = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    const out: CollapseDataNode = matched ? { ...matched } : { displayName: `Panel${index + 1}` }
    if (rec) {
      const rawName = rec.displayName ?? rec.name ?? rec.title ?? rec.label
      if (rawName !== undefined) out.displayName = stringValue(rawName, out.displayName) || `Panel${index + 1}`
      if (rec.body !== undefined || rec.content !== undefined) out.body = stringValue(rec.body ?? rec.content, '')
      if (Array.isArray(rec.children ?? rec.nodes ?? rec.subs ?? rec.comps)) {
        out.children = build((rec.children ?? rec.nodes ?? rec.subs ?? rec.comps) as unknown[])
      }
    } else {
      const text = stringValue(entry, '')
      if (text) out.displayName = text
    }
    if (!out.displayName) out.displayName = `Panel${index + 1}`
    return out
  })
  return build(rawList)
}

export function normalizeCollapseDataModel(
  value: unknown,
  fallback: CollapseDataNode[] = DEFAULT_COLLAPSE_DATA_MODEL,
): CollapseDataNode[] {
  if (value === undefined || value === null) return cloneCollapseData(fallback)
  const rawList = extractDataList(value)
  if (!Array.isArray(rawList)) return cloneCollapseData(fallback)
  const mapped = rawList
    .map((item, idx) => normalizeCollapseDataNode(item, idx))
    .filter((item): item is CollapseDataNode => Boolean(item))
  return mapped
}

export function resolveCollapseDataModel(node: Node2D): CollapseDataNode[] {
  const wc = node.widgetConfig as Record<string, unknown> | undefined
  if (!wc) return cloneCollapseData(DEFAULT_COLLAPSE_DATA_MODEL)
  if (wc.dataModel !== undefined) return normalizeCollapseDataModel(wc.dataModel)
  if (Array.isArray(wc.items) && wc.items.length > 0) return normalizeCollapseDataModel(wc.items)
  return cloneCollapseData(DEFAULT_COLLAPSE_DATA_MODEL)
}

function mergeStyle<T extends Record<string, unknown>>(
  defaults: T,
  stored: unknown,
  legacy?: Partial<T>,
): T {
  const result: Record<string, unknown> = { ...defaults }
  if (legacy) {
    for (const key of Object.keys(defaults)) {
      if (legacy[key] !== undefined) result[key] = legacy[key]
    }
  }
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
    const rec = stored as Record<string, unknown>
    for (const key of Object.keys(defaults)) {
      if (rec[key] !== undefined) result[key] = rec[key]
    }
  }
  return result as T
}

function normalizeStateStyle(value: unknown, defaults: ResolvedCollapseStateStyle): ResolvedCollapseStateStyle {
  const merged = mergeStyle(defaults, value)
  return {
    ...merged,
    icons: normalizeIconItems(merged.icons),
  }
}

function normalizeHeadStyle(value: unknown): ResolvedCollapseHeadStyle {
  const merged = mergeStyle(DEFAULT_COLLAPSE_HEAD_STYLE, value)
  return {
    ...merged,
    width: finiteNumber(merged.width, 100),
    height: finiteNumber(merged.height, 36),
    widthFull: boolValue(merged.widthFull, true),
    icons: normalizeIconItems(merged.icons),
    bottomLineWidth: finiteNumber(merged.bottomLineWidth, 0),
  }
}

function normalizeLabelStyle(value: unknown): ResolvedCollapseLabelStyle {
  const merged = mergeStyle(DEFAULT_COLLAPSE_LABEL_STYLE, value)
  return {
    ...merged,
    visible: boolValue(merged.visible, true),
    align: (['left', 'center', 'right'].includes(String(merged.align)) ? merged.align : 'left') as CollapseAlign,
    vAlign: (['top', 'middle', 'bottom'].includes(String(merged.vAlign)) ? merged.vAlign : 'middle') as CollapseVAlign,
    offsetX: finiteNumber(merged.offsetX, 15),
    offsetY: finiteNumber(merged.offsetY, 0),
  }
}

function normalizeExpandIconStyle(value: unknown): ResolvedCollapseExpandIconStyle {
  const merged = mergeStyle(DEFAULT_COLLAPSE_EXPAND_ICON_STYLE, value)
  return {
    ...merged,
    width: finiteNumber(merged.width, 15),
    height: finiteNumber(merged.height, 15),
    offsetX: finiteNumber(merged.offsetX, -10),
    offsetY: finiteNumber(merged.offsetY, 0),
    expandRotation: finiteNumber(merged.expandRotation, 3.14159),
    collapseRotation: finiteNumber(merged.collapseRotation, 1.5708),
    position: (['left', 'center', 'right'].includes(String(merged.position)) ? merged.position : 'right') as CollapseAlign,
  }
}

function normalizeBodyStyle(value: unknown): ResolvedCollapseBodyStyle {
  const merged = mergeStyle(DEFAULT_COLLAPSE_BODY_STYLE, value)
  return {
    ...merged,
    height: finiteNumber(merged.height, 130),
    iconWidth: finiteNumber(merged.iconWidth, 15),
    iconHeight: finiteNumber(merged.iconHeight, 15),
    iconWidthFull: boolValue(merged.iconWidthFull, false),
    iconHeightFull: boolValue(merged.iconHeightFull, false),
    iconAlign: (['left', 'center', 'right'].includes(String(merged.iconAlign)) ? merged.iconAlign : 'center') as CollapseAlign,
    iconVAlign: (['top', 'middle', 'bottom'].includes(String(merged.iconVAlign)) ? merged.iconVAlign : 'middle') as CollapseVAlign,
  }
}

function normalizePaletteIconStyle(value: unknown): ResolvedCollapsePaletteIconStyle {
  const merged = mergeStyle(DEFAULT_COLLAPSE_PALETTE_ICON_STYLE, value)
  return {
    ...merged,
    width: finiteNumber(merged.width, 10),
    height: finiteNumber(merged.height, 10),
    blendMode: (['multiply', 'override', 'override_rgb', 'override_a'].includes(String(merged.blendMode))
      ? merged.blendMode
      : 'multiply') as CollapseBlendMode,
    margin: normalizeCollapseSpacing(merged.margin),
    backgroundCornerRadius: normalizeCollapseSpacing(merged.backgroundCornerRadius),
  }
}

function normalizeBorderStyle(value: unknown): ResolvedCollapseBorderStyle {
  const merged = mergeStyle(DEFAULT_COLLAPSE_BORDER_STYLE, value)
  const pattern = Array.isArray(merged.pattern)
    ? merged.pattern.map((n) => finiteNumber(n, 0)).filter((n) => n >= 0)
    : []
  return {
    ...merged,
    width: Math.max(0, finiteNumber(merged.width, 0)),
    pattern,
    dashOffset: finiteNumber(merged.dashOffset, 0),
    cap: (['butt', 'round', 'square'].includes(String(merged.cap)) ? merged.cap : 'butt') as CollapseCapStyle,
    join: (['miter', 'round', 'bevel'].includes(String(merged.join)) ? merged.join : 'miter') as CollapseJoinStyle,
    cornerRadius: normalizeCollapseSpacing(merged.cornerRadius),
  }
}

function normalizeAutoScrollStyle(value: unknown): ResolvedCollapseAutoScrollStyle {
  const rec = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  const direction = rec.direction === 'h' || rec.direction === 'v' ? rec.direction : ''
  const animationType =
    rec.animationType === 'pingpong' || rec.animationType === 'walk-stop'
      ? rec.animationType
      : 'loop'
  return {
    direction,
    step: Math.max(0, finiteNumber(rec.step, 1)),
    pauseWhenHover: boolValue(rec.pauseWhenHover, true),
    animationType,
    walkDistance: Math.max(1, finiteNumber(rec.walkDistance, 20)),
    pauseDuration: Math.max(0, finiteNumber(rec.pauseDuration, 1000)),
  }
}

function normalizeScrollbarStyle(value: unknown): ResolvedCollapseScrollbarStyle {
  const merged = mergeStyle(DEFAULT_COLLAPSE_SCROLLBAR_STYLE, value)
  const rec = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    ...merged,
    scrollbarGap: Math.max(0, finiteNumber(merged.scrollbarGap, 0)),
    scrollbarWidth: Math.max(1, finiteNumber(merged.scrollbarWidth, 5)),
    scrollbarInteractiveSize: Math.max(0, finiteNumber(merged.scrollbarInteractiveSize, 6)),
    scrollSpeed: Math.max(0, finiteNumber(merged.scrollSpeed, 1)),
    padding: normalizeCollapseSpacing(merged.padding),
    trackStyle: {
      ...mergeStyle(DEFAULT_COLLAPSE_TRACK_STYLE, rec.trackStyle),
      cornerRadius: normalizeCollapseSpacing(
        (rec.trackStyle as Record<string, unknown> | undefined)?.cornerRadius,
        [0, 0, 0, 0],
      ),
    },
    autoScrollStyle: normalizeAutoScrollStyle(merged.autoScrollStyle),
    scrollable: boolValue(merged.scrollable, true),
    pannable: boolValue(merged.pannable, true),
    autoHideScrollbar: boolValue(merged.autoHideScrollbar, false),
    momentumScroll: boolValue(merged.momentumScroll, true),
    stopPropagation: boolValue(merged.stopPropagation, false),
  }
}

function normalizeLoadingStyle(value: unknown): ResolvedCollapseLoadingStyle {
  return createLoadingStyle(value, DEFAULT_COLLAPSE_LOADING_STYLE)
}

function legacyStylesFromWidget(node: Node2D, wc: Record<string, unknown>): {
  headStyle: Partial<ResolvedCollapseHeadStyle>
  labelStyle: Partial<ResolvedCollapseLabelStyle>
  expandIconStyle: Partial<ResolvedCollapseExpandIconStyle>
  bodyStyle: Partial<ResolvedCollapseBodyStyle>
  paletteIconStyle: Partial<ResolvedCollapsePaletteIconStyle>
  hoverStyle: Partial<ResolvedCollapseStateStyle>
  selectStyle: Partial<ResolvedCollapseStateStyle>
  disabledStyle: Partial<ResolvedCollapseStateStyle>
  borderStyle: Partial<ResolvedCollapseBorderStyle>
  loadingStyle: Partial<ResolvedCollapseLoadingStyle>
} {
  return {
    headStyle: {
      ...(wc.tableHeaderColor ? { background: stringValue(wc.tableHeaderColor) } : {}),
      ...(wc.headRowHeight !== undefined ? { height: finiteNumber(wc.headRowHeight, 36) } : {}),
      ...(wc.headWidth !== undefined ? { width: finiteNumber(wc.headWidth, 100) } : {}),
      ...(wc.headWidthFull !== undefined ? { widthFull: boolValue(wc.headWidthFull, true) } : {}),
      ...(wc.headBottomLineWidth !== undefined ? { bottomLineWidth: finiteNumber(wc.headBottomLineWidth, 0) } : {}),
    },
    labelStyle: {
      ...(wc.headLabelVisible !== undefined ? { visible: boolValue(wc.headLabelVisible, true) } : {}),
      ...(wc.headTextColor ? { color: stringValue(wc.headTextColor) } : {}),
      ...(wc.headFontSize !== undefined ? { font: `${finiteNumber(wc.headFontSize, 12)}px ${stringValue(node.fontFamily, 'sans-serif')}` } : {}),
      ...(wc.headTextVAlign ? { vAlign: wc.headTextVAlign as CollapseVAlign } : {}),
      ...(wc.headLabelOffsetX !== undefined ? { offsetX: finiteNumber(wc.headLabelOffsetX, 15) } : {}),
      ...(wc.headLabelOffsetY !== undefined ? { offsetY: finiteNumber(wc.headLabelOffsetY, 0) } : {}),
    },
    expandIconStyle: {
      ...(wc.expandIconPosition ? { position: wc.expandIconPosition as CollapseAlign } : {}),
      ...(wc.expandIcon ? { expandIcon: stringValue(wc.expandIcon) } : {}),
      ...(wc.expandIconColor ? { expandIconBlendColor: stringValue(wc.expandIconColor) } : {}),
      ...(wc.collapseIconColor ? { collapseIconBlendColor: stringValue(wc.collapseIconColor) } : {}),
      ...(wc.expandIconWidth !== undefined ? { width: finiteNumber(wc.expandIconWidth, 15) } : {}),
      ...(wc.expandIconHeight !== undefined ? { height: finiteNumber(wc.expandIconHeight, 15) } : {}),
      ...(wc.expandIconOffsetX !== undefined ? { offsetX: finiteNumber(wc.expandIconOffsetX, -10) } : {}),
      ...(wc.expandIconOffsetY !== undefined ? { offsetY: finiteNumber(wc.expandIconOffsetY, 0) } : {}),
      ...(wc.expandRotation !== undefined ? { expandRotation: finiteNumber(wc.expandRotation, 3.14159) } : {}),
      ...(wc.collapseRotation !== undefined ? { collapseRotation: finiteNumber(wc.collapseRotation, 1.5708) } : {}),
    },
    bodyStyle: {
      ...(wc.bodyHeight !== undefined ? { height: finiteNumber(wc.bodyHeight, 130) } : {}),
      ...(wc.bodyIconWidth !== undefined ? { iconWidth: finiteNumber(wc.bodyIconWidth, 15) } : {}),
      ...(wc.bodyIconHeight !== undefined ? { iconHeight: finiteNumber(wc.bodyIconHeight, 15) } : {}),
      ...(wc.bodyIconAlign ? { iconAlign: wc.bodyIconAlign as CollapseAlign } : {}),
      ...(wc.bodyIconVAlign ? { iconVAlign: wc.bodyIconVAlign as CollapseVAlign } : {}),
    },
    paletteIconStyle: {
      ...(wc.paletteIconWidth !== undefined ? { width: finiteNumber(wc.paletteIconWidth, 10) } : {}),
      ...(wc.paletteIconHeight !== undefined ? { height: finiteNumber(wc.paletteIconHeight, 10) } : {}),
    },
    hoverStyle: {
      ...(wc.hoverBgColor ? { background: stringValue(wc.hoverBgColor) } : {}),
      ...(wc.hoverTextColor ? { labelColor: stringValue(wc.hoverTextColor) } : {}),
    },
    selectStyle: {
      ...(wc.activeColor ? { background: stringValue(wc.activeColor) } : {}),
      ...(wc.activeTextColor ? { labelColor: stringValue(wc.activeTextColor) } : {}),
    },
    disabledStyle: {
      ...(wc.disabledBgColor ? { background: stringValue(wc.disabledBgColor) } : {}),
      ...(wc.disabledTextColor ? { labelColor: stringValue(wc.disabledTextColor) } : {}),
      ...(wc.disabledIconColor
        ? {
            expandIconBlendColor: stringValue(wc.disabledIconColor),
            collapseIconBlendColor: stringValue(wc.disabledIconColor),
          }
        : {}),
    },
    borderStyle: {
      color: stringValue(node.stroke, '#ffffff'),
      width: finiteNumber(node.strokeWidth, 0),
      cornerRadius: normalizeCollapseSpacing(node.cornerRadius ?? 0),
    },
    loadingStyle: {
      ...(wc.loadingImage ? { image: stringValue(wc.loadingImage) } : {}),
      ...(wc.loadingBackground ? { background: stringValue(wc.loadingBackground) } : {}),
      ...(wc.loadingWidth !== undefined ? { width: finiteNumber(wc.loadingWidth, 64) } : {}),
      ...(wc.loadingHeight !== undefined ? { height: finiteNumber(wc.loadingHeight, 64) } : {}),
    },
  }
}

export function resolveCollapseStyles(node: Node2D): ResolvedCollapseStyles {
  const wc = (node.widgetConfig as Record<string, unknown> | undefined) ?? {}
  const legacy = legacyStylesFromWidget(node, wc)
  const headStyle = {
    ...mergeStyle(DEFAULT_COLLAPSE_HEAD_STYLE, wc.headStyle, legacy.headStyle),
  }
  const labelStyle = {
    ...mergeStyle(DEFAULT_COLLAPSE_LABEL_STYLE, wc.labelStyle, legacy.labelStyle),
  }
  const expandIconStyle = {
    ...mergeStyle(DEFAULT_COLLAPSE_EXPAND_ICON_STYLE, wc.expandIconStyle, legacy.expandIconStyle),
  }
  const bodyStyle = {
    ...mergeStyle(DEFAULT_COLLAPSE_BODY_STYLE, wc.bodyStyle, legacy.bodyStyle),
  }
  const paletteIconStyle = {
    ...mergeStyle(DEFAULT_COLLAPSE_PALETTE_ICON_STYLE, wc.paletteIconStyle, legacy.paletteIconStyle),
  }
  const hoverStyle = normalizeStateStyle(
    wc.hoverStyle !== undefined
      ? mergeStyle(DEFAULT_COLLAPSE_HOVER_STYLE, wc.hoverStyle, legacy.hoverStyle)
      : legacy.hoverStyle,
    DEFAULT_COLLAPSE_HOVER_STYLE,
  )
  const selectStyle = normalizeStateStyle(
    wc.selectStyle !== undefined
      ? mergeStyle(DEFAULT_COLLAPSE_SELECT_STYLE, wc.selectStyle, legacy.selectStyle)
      : legacy.selectStyle,
    DEFAULT_COLLAPSE_SELECT_STYLE,
  )
  const disabledStyle = normalizeStateStyle(
    wc.disabledStyle !== undefined
      ? mergeStyle(DEFAULT_COLLAPSE_DISABLED_STYLE, wc.disabledStyle, legacy.disabledStyle)
      : legacy.disabledStyle,
    DEFAULT_COLLAPSE_DISABLED_STYLE,
  )
  const borderStyle = {
    ...mergeStyle(DEFAULT_COLLAPSE_BORDER_STYLE, wc.borderStyle, legacy.borderStyle),
  }
  const scrollbarStyle = normalizeScrollbarStyle(wc.scrollbarStyle)
  const loadingStyle = normalizeLoadingStyle(
    wc.loadingStyle !== undefined
      ? mergeStyle(DEFAULT_COLLAPSE_LOADING_STYLE, wc.loadingStyle, legacy.loadingStyle)
      : legacy.loadingStyle,
  )
  return {
    headStyle: normalizeHeadStyle(headStyle),
    labelStyle: normalizeLabelStyle(labelStyle),
    expandIconStyle: normalizeExpandIconStyle(expandIconStyle),
    bodyStyle: normalizeBodyStyle(bodyStyle),
    paletteIconStyle: normalizePaletteIconStyle(paletteIconStyle),
    borderStyle: normalizeBorderStyle(borderStyle),
    hoverStyle,
    selectStyle,
    disabledStyle,
    scrollbarStyle,
    loadingStyle,
  }
}

export interface CollapseFontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export function parseCollapseFont(
  font: string | undefined,
  fallbackSize = 12,
  fallbackFamily = 'sans-serif',
): CollapseFontParts {
  const raw = (font ?? '').trim()
  if (!raw) {
    return {
      fontSize: fallbackSize,
      fontFamily: fallbackFamily,
      fontWeight: 'normal',
      fontStyle: 'normal',
    }
  }
  const sizeMatch = /(\d+(?:\.\d+)?)px/i.exec(raw)
  const fontSize = sizeMatch ? Math.max(1, Number(sizeMatch[1])) : fallbackSize
  const lower = raw.toLowerCase()
  const fontWeight: 'normal' | 'bold' = /\b(bold|[6-9]00)\b/.test(lower) ? 'bold' : 'normal'
  const fontStyle: 'normal' | 'italic' = /\b(italic|oblique)\b/.test(lower) ? 'italic' : 'normal'
  const sizeEnd = sizeMatch ? sizeMatch.index + sizeMatch[0].length : 0
  const afterSize = sizeMatch ? raw.slice(sizeEnd).trim() : raw
  const fontFamily = afterSize || fallbackFamily
  return { fontSize, fontFamily, fontWeight, fontStyle }
}

export function serializeCollapseFont(parts: CollapseFontParts): string {
  const tokens: string[] = []
  if (parts.fontStyle === 'italic') tokens.push('italic')
  if (parts.fontWeight === 'bold') tokens.push('bold')
  tokens.push(`${Math.max(1, parts.fontSize)}px`)
  tokens.push(parts.fontFamily.trim() || 'sans-serif')
  return tokens.join(' ')
}

export function resolveCollapseStateField(
  style: ResolvedCollapseStateStyle,
  key: keyof ResolvedCollapseStateStyle,
  fallback: string | string[],
): string {
  const value = style[key]
  if (typeof value === 'string' && value.trim()) return value
  if (typeof fallback === 'string') return fallback
  return fallback[0] ?? ''
}

export function resolveCollapseStateIcons(
  style: ResolvedCollapseStateStyle,
  fallback: CollapseIconItem[],
): CollapseIconItem[] {
  return style.icons.length > 0 ? style.icons.map(cloneIconItem) : fallback.map(cloneIconItem)
}

export function collapseImageIsUrl(value: string | undefined): boolean {
  const raw = (value ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(raw)
}

export function isCollapseFunction(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function runCollapseFunction(
  code: string | undefined,
  argNames: string[],
  args: unknown[],
): unknown {
  if (!isCollapseFunction(code)) return undefined
  try {
    const trimmed = code.trim()
    if (/^(function\b|\(?[\w,\s]*\)?\s*=>)/.test(trimmed)) {
      const factory = new Function(`return (${trimmed})`)
      const callable = factory()
      if (typeof callable === 'function') return callable(...args)
    }
    const fn = new Function(...argNames, trimmed)
    return fn(...args)
  } catch {
    return undefined
  }
}

export function resolveCollapseBodyHeight(
  bodyStyle: ResolvedCollapseBodyStyle,
  data: CollapseDataNode,
  node: Node2D,
  index: number,
): number {
  if (isCollapseFunction(bodyStyle.getHeight)) {
    const result = runCollapseFunction(bodyStyle.getHeight, ['info', 'data', 'view'], [
      { data, index },
      node,
      {},
    ])
    const num = Number(result)
    if (Number.isFinite(num)) return Math.max(0, num)
  }
  return Math.max(0, finiteNumber(bodyStyle.height, 130))
}

export function fireCollapseNodeEvent(
  node: Node2D,
  onNodeEvent: ((nodeId: string, trigger: string) => void) | undefined,
  trigger: string,
) {
  onNodeEvent?.(node.id, trigger)
}


export function buildCollapseNodeKey(parentKey: string, index: number): string {
  return `${parentKey ? `${parentKey}/` : ''}${index}`
}

function hasExplicitCollapseExpand(nodes: CollapseDataNode[]): boolean {
  return nodes.some(
    (item) => typeof item.expand === 'boolean' || (item.children ? hasExplicitCollapseExpand(item.children) : false),
  )
}

function collectExplicitExpanded(nodes: CollapseDataNode[], parentKey = '', out: Set<string> = new Set()): Set<string> {
  nodes.forEach((item, index) => {
    const key = buildCollapseNodeKey(parentKey, index)
    if (item.expand === true) out.add(key)
    if (item.children) collectExplicitExpanded(item.children, key, out)
  })
  return out
}

function collectAllCollapseKeys(nodes: CollapseDataNode[], parentKey = '', out: string[] = []): string[] {
  nodes.forEach((item, index) => {
    const key = buildCollapseNodeKey(parentKey, index)
    out.push(key)
    if (item.children) collectAllCollapseKeys(item.children, key, out)
  })
  return out
}

function findCollapseKeyByTitle(
  nodes: CollapseDataNode[],
  title: string,
  parentKey = '',
): string | undefined {
  for (let i = 0; i < nodes.length; i++) {
    const item = nodes[i]!
    const key = buildCollapseNodeKey(parentKey, i)
    if (item.displayName === title) return key
    if (item.children) {
      const child = findCollapseKeyByTitle(item.children, title, key)
      if (child) return child
    }
  }
  return undefined
}

export function resolveCollapseExpandedKeys(node: Node2D, data: CollapseDataNode[]): Set<string> {
  const wc = node.widgetConfig as Record<string, unknown> | undefined
  if (wc?.collapsed === true) return new Set()
  if (hasExplicitCollapseExpand(data)) return collectExplicitExpanded(data)
  const firstVisible = data.find((item) => item.visible !== false)
  const selectedKey = typeof node.selectedOption === 'string' ? findCollapseKeyByTitle(data, node.selectedOption) : undefined
  if (wc?.accordion !== false) {
    const key = selectedKey ?? (firstVisible ? buildCollapseNodeKey('', data.indexOf(firstVisible)) : undefined)
    return new Set(key ? [key] : [])
  }
  return new Set(collectAllCollapseKeys(data))
}

export function applyCollapseExpandedFlags(
  nodes: CollapseDataNode[],
  expanded: Set<string>,
  parentKey = '',
): CollapseDataNode[] {
  return nodes.map((item, index) => {
    const key = buildCollapseNodeKey(parentKey, index)
    return {
      ...item,
      expand: expanded.has(key),
      ...(item.children
        ? { children: applyCollapseExpandedFlags(item.children, expanded, key) }
        : {}),
    }
  })
}
