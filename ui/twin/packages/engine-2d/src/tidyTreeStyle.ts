import type { Node2D } from '@twin-studio/schema'
import { callListFunction } from './listStyle'
import { DEFAULT_LOADING_STYLE, createLoadingStyle } from './loadingStyle'

export type TidyTreeRecord = Record<string, any>

function asRecord(v: unknown): TidyTreeRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as TidyTreeRecord) : {}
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
export function tidyCornerArray(v: unknown, fallback: number[] = [0, 0, 0, 0]): number[] {
  if (Array.isArray(v)) {
    const vals = v.map((x) => Math.max(0, num(x, 0)))
    if (vals.length >= 4) return vals.slice(0, 4)
    if (vals.length === 1) return [vals[0]!, vals[0]!, vals[0]!, vals[0]!]
    if (vals.length === 2) return [vals[0]!, vals[1]!, vals[0]!, vals[1]!]
    if (vals.length === 3) return [vals[0]!, vals[1]!, vals[2]!, vals[1]!]
  }
  const n = Math.max(0, num(v, 0))
  if (n > 0) return [n, n, n, n]
  return [...fallback]
}

export const TIDY_TREE_DEFAULT_ITEMS = [
  {
    name: '1',
    children: [
      { name: '1-1', children: [{ name: '1-1-1' }, { name: '1-1-2' }] },
      { name: '1-2', children: [{ name: '1-2-1' }, { name: '1-2-2' }] },
      { name: '1-3', children: [{ name: '1-3-1' }, { name: '1-3-2' }] },
    ],
  },
]

export const DEFAULT_TIDY_ITEM_STYLE: TidyTreeRecord = {
  image: '',
  rotate: 0,
  width: 8,
  height: 8,
  offsetX: 0,
  offsetY: 0,
  draw: '',
  shadowColor: 'rgb(0,0,0)',
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  borderWidth: 1,
  cornerRadius: 4,
  color: 'rgb(105,193,242)',
}

export const DEFAULT_TIDY_LABEL_STYLE: TidyTreeRecord = {
  visible: true,
  position: 'top',
  distance: 5,
  align: '',
  vAlign: '',
  offsetX: 0,
  offsetY: 0,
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

export const DEFAULT_TIDY_LINE_STYLE: TidyTreeRecord = {
  color: 'rgb(66,117,255)',
  width: 1,
  pattern: [],
  curveness: 0.5,
}

export const DEFAULT_TIDY_HOVER_STYLE: TidyTreeRecord = {
  focus: 'none',
  blurOpacity: 0.5,
  cursor: 'pointer',
  itemStyle: {},
  labelStyle: {},
  lineStyle: {},
}

export const DEFAULT_TIDY_DISABLED_STYLE: TidyTreeRecord = {
  cursor: 'not-allowed',
  itemStyle: {},
  labelStyle: { color: 'rgba(130,138,161,0.38)', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
  lineStyle: {},
}

export const DEFAULT_TIDY_CHECK_ICON_STYLE: TidyTreeRecord = {
  checkIcon: 'drawing.check',
  uncheckIcon: 'drawing.uncheck',
  halfCheckIcon: 'drawing.halfCheck',
  width: 15,
  height: 15,
  position: 'left',
  distance: 5,
  offsetX: 0,
  offsetY: 0,
}

export const DEFAULT_TIDY_SCROLLBAR_STYLE: TidyTreeRecord = {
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
  stopPropagation: false,
  padding: [0, 0, 0, 0],
  trackStyle: { color: '', cornerRadius: [0, 0, 0, 0], extendSize: 0 },
  autoScrollStyle: { direction: '', step: 1, pauseWhenHover: true, animationType: 'loop', walkDistance: 20, pauseDuration: 1000 },
}

export const DEFAULT_TIDY_LEAVES_STYLE: TidyTreeRecord = {
  itemStyle: {},
  labelStyle: {},
  hoverStyle: {},
}

export const DEFAULT_TIDY_LOADING_STYLE: TidyTreeRecord = DEFAULT_LOADING_STYLE

export const DEFAULT_TIDY_TRANSITION: TidyTreeRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const DEFAULT_TIDY_VALUE_OPTION: TidyTreeRecord = {
  accessKey: 'value',
  accessType: 'a',
  getValue: '',
}

function normalizeItemStyle(raw: unknown, base: TidyTreeRecord = DEFAULT_TIDY_ITEM_STYLE): TidyTreeRecord {
  const r = asRecord(raw)
  const out = { ...base, ...r }
  out.image = str(out.image, str(base.image, ''))
  out.rotate = num(out.rotate, 0)
  out.width = Math.max(0, num(out.width, num(base.width, 8)))
  out.height = Math.max(0, num(out.height, num(base.height, 8)))
  out.offsetX = num(out.offsetX, 0)
  out.offsetY = num(out.offsetY, 0)
  out.draw = str(out.draw, '')
  out.shadowColor = str(out.shadowColor, '')
  out.shadowBlur = Math.max(0, num(out.shadowBlur, num(base.shadowBlur, 0)))
  out.shadowOffsetX = num(out.shadowOffsetX, num(base.shadowOffsetX, 0))
  out.shadowOffsetY = num(out.shadowOffsetY, num(base.shadowOffsetY, 0))
  out.borderWidth = Math.max(0, num(out.borderWidth, num(base.borderWidth, 1)))
  out.cornerRadius = Math.max(0, num(out.cornerRadius, num(base.cornerRadius, 4)))
  out.color = out.color ?? base.color ?? 'rgb(105,193,242)'
  return out
}

function normalizeLabelStyle(raw: unknown, base: TidyTreeRecord = DEFAULT_TIDY_LABEL_STYLE): TidyTreeRecord {
  const r = asRecord(raw)
  const out = { ...clone(base), ...r }
  out.visible = bool(out.visible, bool(base.visible, true))
  out.position = ['top', 'right', 'bottom', 'left', 'inside'].includes(String(out.position)) ? out.position : 'top'
  out.distance = num(out.distance, 5)
  out.align = ['left', 'center', 'right'].includes(String(out.align)) ? out.align : ''
  out.vAlign = ['top', 'middle', 'bottom'].includes(String(out.vAlign)) ? out.vAlign : ''
  out.offsetX = num(out.offsetX, 0)
  out.offsetY = num(out.offsetY, 0)
  out.rotate = num(out.rotate, 0)
  out.color = str(out.color, str(base.color, 'rgb(255,255,255)'))
  out.font = str(out.font, '14px arial, sans-serif')
  out.lineHeight = Math.max(0, num(out.lineHeight, 0))
  out.overflow = ['clip', 'ellipsis', 'break', 'breakWord'].includes(String(out.overflow)) ? out.overflow : 'clip'
  out.ellipsis = str(out.ellipsis, '...')
  out.formatter = str(out.formatter, '')
  out.getFormatter = str(out.getFormatter, '')
  out.rich = Array.isArray(out.rich) ? out.rich : []
  out.padding = tidyCornerArray(out.padding, [0, 0, 0, 0])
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
  return out
}

function normalizeLineStyle(raw: unknown, base: TidyTreeRecord = DEFAULT_TIDY_LINE_STYLE): TidyTreeRecord {
  const r = asRecord(raw)
  const out = { ...base, ...r }
  out.color = str(out.color, str(base.color, ''))
  out.width = Math.max(0, num(out.width, num(base.width, 1)))
  out.pattern = dashPattern(out.pattern)
  out.curveness = Math.max(0, Math.min(1, num(out.curveness, num(base.curveness, 0.5))))
  return out
}

function normalizeRawStyle(raw: unknown): TidyTreeRecord {
  return { ...asRecord(raw) }
}

function normalizeCheckIconStyle(raw: unknown): TidyTreeRecord {
  const r = asRecord(raw)
  return {
    ...clone(DEFAULT_TIDY_CHECK_ICON_STYLE),
    ...r,
    checkIcon: str(r.checkIcon, 'drawing.check') || 'drawing.check',
    uncheckIcon: str(r.uncheckIcon, 'drawing.uncheck') || 'drawing.uncheck',
    halfCheckIcon: str(r.halfCheckIcon, 'drawing.halfCheck') || 'drawing.halfCheck',
    width: Math.max(0, num(r.width, 15)),
    height: Math.max(0, num(r.height, 15)),
    position: ['top', 'left', 'right', 'bottom', 'inside'].includes(String(r.position)) ? r.position : 'left',
    distance: num(r.distance, 5),
    offsetX: num(r.offsetX, 0),
    offsetY: num(r.offsetY, 0),
  }
}

function normalizeScrollbarStyle(raw: unknown): TidyTreeRecord {
  const r = asRecord(raw)
  const track = asRecord(r.trackStyle)
  const auto = asRecord(r.autoScrollStyle)
  return {
    ...clone(DEFAULT_TIDY_SCROLLBAR_STYLE),
    ...r,
    scrollable: bool(r.scrollable, true),
    pannable: bool(r.pannable, true),
    scrollbarColor: r.scrollbarColor ?? DEFAULT_TIDY_SCROLLBAR_STYLE.scrollbarColor,
    scrollbarGap: Math.max(0, num(r.scrollbarGap, 0)),
    scrollbarWidth: Math.max(0, num(r.scrollbarWidth, 4)),
    scrollbarWidthAbsolute: bool(r.scrollbarWidthAbsolute, false),
    scrollbarInteractiveSize: Math.max(0, num(r.scrollbarInteractiveSize, 6)),
    autoHideScrollbar: bool(r.autoHideScrollbar, false),
    scrollSpeed: Math.max(0, num(r.scrollSpeed, 1)),
    momentumScroll: bool(r.momentumScroll, true),
    stopPropagation: bool(r.stopPropagation, false),
    padding: tidyCornerArray(r.padding, [0, 0, 0, 0]),
    trackStyle: { ...asRecord(DEFAULT_TIDY_SCROLLBAR_STYLE.trackStyle), ...track, color: str(track.color, ''), cornerRadius: tidyCornerArray(track.cornerRadius, [0, 0, 0, 0]), extendSize: num(track.extendSize, 0) },
    autoScrollStyle: { ...asRecord(DEFAULT_TIDY_SCROLLBAR_STYLE.autoScrollStyle), ...auto, direction: str(auto.direction, ''), step: num(auto.step, 1), pauseWhenHover: bool(auto.pauseWhenHover, true), animationType: str(auto.animationType, 'loop'), walkDistance: num(auto.walkDistance, 20), pauseDuration: num(auto.pauseDuration, 1000) },
  }
}

export interface TidyTreeConfig {
  [key: string]: unknown
  expandable: boolean
  dynamicLayout: boolean
  lineDashAnimateEnable: boolean
  lineDashDirectionReverse: boolean
  lineDashAnimateSpeed: number
  loading: boolean
  loadingStyle: TidyTreeRecord
  transition: TidyTreeRecord
  valueOption: TidyTreeRecord
  checkMode: string
  checkIconStyle: TidyTreeRecord
  itemStyle: TidyTreeRecord
  labelStyle: TidyTreeRecord
  lineStyle: TidyTreeRecord
  leavesStyle: TidyTreeRecord
  hoverStyle: TidyTreeRecord
  disabledStyle: TidyTreeRecord
  scrollbarStyle: TidyTreeRecord
  padding: number[]
  boundarymode: boolean
  width: number
  height: number
  layout: string
  orient: string
  align: string
  siblingAlign: string
  edgeShape: string
  edgeForkPosition: number
  edgeForkCornerRadius: number
  edgeForkCornerReverse: boolean
  initialTreeDepth: number
  nodeSizeLayout: boolean
  nodeGap: number
  levelGap: number
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  isDisabled: string
  handleEvent: string
}

export function createDefaultTidyTreeConfig(): TidyTreeConfig {
  return {
    expandable: true,
    dynamicLayout: true,
    lineDashAnimateEnable: false,
    lineDashDirectionReverse: false,
    lineDashAnimateSpeed: 1,
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: clone(DEFAULT_TIDY_TRANSITION),
    valueOption: clone(DEFAULT_TIDY_VALUE_OPTION),
    checkMode: '',
    checkIconStyle: clone(DEFAULT_TIDY_CHECK_ICON_STYLE),
    itemStyle: clone(DEFAULT_TIDY_ITEM_STYLE),
    labelStyle: clone(DEFAULT_TIDY_LABEL_STYLE),
    lineStyle: clone(DEFAULT_TIDY_LINE_STYLE),
    leavesStyle: clone(DEFAULT_TIDY_LEAVES_STYLE),
    hoverStyle: clone(DEFAULT_TIDY_HOVER_STYLE),
    disabledStyle: clone(DEFAULT_TIDY_DISABLED_STYLE),
    scrollbarStyle: clone(DEFAULT_TIDY_SCROLLBAR_STYLE),
    padding: [0.1, 0.1, 0.1, 0.1],
    boundarymode: true,
    width: 0,
    height: 0,
    layout: 'orthogonal',
    orient: 'LR',
    align: 'center',
    siblingAlign: 'center',
    edgeShape: 'polyline',
    edgeForkPosition: 0.5,
    edgeForkCornerRadius: 0,
    edgeForkCornerReverse: false,
    initialTreeDepth: -1,
    nodeSizeLayout: false,
    nodeGap: 20,
    levelGap: 60,
    toolTipEnabled: true,
    toolTipFormatter: '',
    getToolTipFormatter: '',
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    isDisabled: '',
    handleEvent: '',
  }
}

export function resolveTidyTreeConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): TidyTreeConfig {
  const wc = asRecord(widgetConfig)
  const hasConfig = wc.tidyTreeConfig && typeof wc.tidyTreeConfig === 'object' && !Array.isArray(wc.tidyTreeConfig)
  const raw = hasConfig ? asRecord(wc.tidyTreeConfig) : asRecord(wc)
  const chart = asRecord(wc.chartConfig)
  const base = createDefaultTidyTreeConfig()
  const rawLoading = asRecord(raw.loadingStyle)
  const rawTransition = asRecord(raw.transition)
  const rawValue = asRecord(raw.valueOption)
  const rawHover = asRecord(raw.hoverStyle)
  const rawDisabled = asRecord(raw.disabledStyle)
  const rawLeaves = asRecord(raw.leavesStyle)
  const layout = raw.layout ?? chart.treeLayout ?? base.layout
  const orient = raw.orient ?? chart.orient ?? base.orient
  const edgeShape = raw.edgeShape ?? (chart.treeEdgeShape === 'curve' ? 'curve' : base.edgeShape)
  const showLabel = chart.showLabel !== undefined ? bool(chart.showLabel, true) : undefined
  const lineWidth = chart.lineWidth !== undefined ? num(chart.lineWidth, 1) : undefined
  const symbolSize = chart.symbolSize !== undefined ? num(chart.symbolSize, 8) : undefined
  return {
    expandable: bool(raw.expandable, true),
    dynamicLayout: bool(raw.dynamicLayout, true),
    lineDashAnimateEnable: bool(raw.lineDashAnimateEnable, false),
    lineDashDirectionReverse: bool(raw.lineDashDirectionReverse, false),
    lineDashAnimateSpeed: Math.max(0, num(raw.lineDashAnimateSpeed, 1)),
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
    valueOption: { accessKey: str(rawValue.accessKey, 'value') || 'value', accessType: str(rawValue.accessType, 'a') || 'a', getValue: str(rawValue.getValue, '') },
    checkMode: ['', 'defalut', 'children', 'descendant', 'all', 'half'].includes(String(raw.checkMode ?? '')) ? String(raw.checkMode ?? '') : '',
    checkIconStyle: normalizeCheckIconStyle(raw.checkIconStyle),
    itemStyle: normalizeItemStyle({ ...(symbolSize !== undefined ? { width: symbolSize, height: symbolSize } : {}), ...(raw.itemStyle as object) }),
    labelStyle: normalizeLabelStyle({ ...(showLabel !== undefined ? { visible: showLabel } : {}), ...asRecord(raw.labelStyle) }),
    lineStyle: normalizeLineStyle({ ...(lineWidth !== undefined ? { width: lineWidth } : {}), ...asRecord(raw.lineStyle) }),
    leavesStyle: {
      itemStyle: normalizeRawStyle(rawLeaves.itemStyle),
      labelStyle: normalizeRawStyle(rawLeaves.labelStyle),
      hoverStyle: normalizeRawStyle(rawLeaves.hoverStyle),
    },
    hoverStyle: {
      focus: ['none', 'self', 'ancestor', 'descendant'].includes(String(rawHover.focus)) ? rawHover.focus : 'none',
      blurOpacity: Math.max(0, Math.min(1, num(rawHover.blurOpacity, 0.5))),
      cursor: str(rawHover.cursor, 'pointer') || 'pointer',
      itemStyle: normalizeRawStyle(rawHover.itemStyle),
      labelStyle: normalizeRawStyle(rawHover.labelStyle),
      lineStyle: normalizeRawStyle(rawHover.lineStyle),
    },
    disabledStyle: {
      cursor: str(rawDisabled.cursor, 'not-allowed') || 'not-allowed',
      itemStyle: normalizeRawStyle(rawDisabled.itemStyle),
      labelStyle: Object.keys(asRecord(rawDisabled.labelStyle)).length > 0 ? normalizeRawStyle(rawDisabled.labelStyle) : clone(DEFAULT_TIDY_DISABLED_STYLE.labelStyle),
      lineStyle: normalizeRawStyle(rawDisabled.lineStyle),
    },
    scrollbarStyle: normalizeScrollbarStyle(raw.scrollbarStyle),
    padding: (() => {
      const p = Array.isArray(raw.padding) ? raw.padding.map((v: unknown) => Math.max(0, num(v, 0))) : [0.1, 0.1, 0.1, 0.1]
      if (p.length >= 4) return p.slice(0, 4)
      if (p.length === 2) return [p[0]!, p[1]!, p[0]!, p[1]!]
      if (p.length === 1) return [p[0]!, p[0]!, p[0]!, p[0]!]
      return [0.1, 0.1, 0.1, 0.1]
    })(),
    boundarymode: bool(raw.boundarymode, true),
    width: Math.max(0, num(raw.width, 0)),
    height: Math.max(0, num(raw.height, 0)),
    layout: ['orthogonal', 'radial'].includes(String(layout)) ? layout : 'orthogonal',
    orient: ['LR', 'RL', 'TB', 'BT'].includes(String(orient)) ? orient : 'LR',
    align: ['center', 'top', 'bottom', 'left', 'right'].includes(String(raw.align ?? base.align)) ? String(raw.align ?? base.align) : 'center',
    siblingAlign: ['center', 'top', 'bottom', 'left', 'right'].includes(String(raw.siblingAlign ?? base.siblingAlign)) ? String(raw.siblingAlign ?? base.siblingAlign) : 'center',
    edgeShape: ['curve', 'polyline'].includes(String(edgeShape)) ? String(edgeShape) : 'polyline',
    edgeForkPosition: Math.max(0, Math.min(1, num(raw.edgeForkPosition, 0.5))),
    edgeForkCornerRadius: Math.max(0, num(raw.edgeForkCornerRadius, 0)),
    edgeForkCornerReverse: bool(raw.edgeForkCornerReverse, false),
    initialTreeDepth: Math.round(num(raw.initialTreeDepth, -1)),
    nodeSizeLayout: bool(raw.nodeSizeLayout, false),
    nodeGap: Math.max(0, num(raw.nodeGap, 20)),
    levelGap: Math.max(0, num(raw.levelGap, 60)),
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipFormatter: str(raw.toolTipFormatter, ''),
    getToolTipFormatter: str(raw.getToolTipFormatter, ''),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    isDisabled: str(raw.isDisabled, ''),
    handleEvent: str(raw.handleEvent, ''),
  }
}

export interface TidyTreeItemData {
  path: string
  name: string
  tag: string
  disabled: boolean
  value: number
  itemStyle: TidyTreeRecord
  labelStyle: TidyTreeRecord
  lineStyle: TidyTreeRecord
  hoverStyle: TidyTreeRecord
  disabledStyle: TidyTreeRecord
  children: TidyTreeItemData[]
  raw: TidyTreeRecord
}

function resolveTidyItemValue(raw: unknown, config: TidyTreeConfig, node?: Node2D): number {
  const r = asRecord(raw)
  const opt = asRecord(config.valueOption)
  const key = str(opt.accessKey, 'value') || 'value'
  if (str(opt.getValue, '').trim()) {
    const view = node ? { width: node.width, height: node.height, id: node.id, name: node.name } : {}
    const custom = callListFunction(str(opt.getValue), ['info', 'data', 'view'], [{ valueData: r }, node, view])
    if (custom !== undefined && custom !== null && Number.isFinite(Number(custom))) return Number(custom)
    return 0
  }
  const rawValue = r[key] ?? (opt.accessType === 'a' || opt.accessType === 'p' ? r[key] : undefined)
  if (rawValue === undefined || rawValue === null || rawValue === '') return 0
  return num(rawValue, 0)
}

function normalizeTreeItem(raw: unknown, path: string, fallbackName: string, config: TidyTreeConfig, node?: Node2D): TidyTreeItemData {
  const r = asRecord(raw)
  const name = str(r.name ?? r.displayName ?? r.title ?? r.label, fallbackName) || fallbackName
  const rawChildren = Array.isArray(r.children) ? r.children : []
  const children = rawChildren.map((entry, index) => normalizeTreeItem(entry, `${path}.${index}`, `${name}-${index + 1}`, config, node))
  const item: TidyTreeItemData = {
    path,
    name,
    tag: str(r.tag, ''),
    disabled: bool(r.disabled, false),
    value: resolveTidyItemValue(r, config, node),
    itemStyle: asRecord(r.itemStyle),
    labelStyle: asRecord(r.labelStyle),
    lineStyle: asRecord(r.lineStyle),
    hoverStyle: asRecord(r.hoverStyle),
    disabledStyle: asRecord(r.disabledStyle),
    children,
    raw: r,
  }
  return item
}

export function normalizeTidyTreeItems(raw: unknown): TidyTreeRecord[] {
  let source: unknown = raw
  if (typeof source === 'string') {
    const trimmed = source.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        source = JSON.parse(trimmed)
      } catch {
        source = raw
      }
    }
  }
  if (source && typeof source === 'object' && !Array.isArray(source)) {
    const obj = source as Record<string, unknown>
    if (obj.treeItems !== undefined) source = obj.treeItems
    else if (obj.dataModel !== undefined) source = obj.dataModel
    else if (obj.datas !== undefined) source = obj.datas
    else if (obj.data !== undefined) source = obj.data
    else if (obj.items !== undefined) source = obj.items
  }
  if (!Array.isArray(source)) return []
  const out: TidyTreeRecord[] = []
  const convert = (entry: unknown): TidyTreeRecord | null => {
    if (typeof entry === 'string') return { name: entry }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null
    const r = { ...(entry as TidyTreeRecord) }
    const name = String(r.name ?? r.displayName ?? r.title ?? r.label ?? '').trim() || '1'
    const rawChildren = Array.isArray(r.children) ? r.children : Array.isArray(r.data) ? r.data : []
    const outEntry: TidyTreeRecord = {
      ...r,
      name,
      displayName: name,
      children: rawChildren.map((child) => convert(child)).filter((child): child is TidyTreeRecord => Boolean(child)),
    }
    if (!Array.isArray(r.children) && rawChildren.length === 0) delete outEntry.children
    return outEntry
  }
  for (const entry of source) {
    const converted = convert(entry)
    if (converted) out.push(converted)
  }
  return out
}

export function getTidyTreeItems(node: Node2D | undefined, config?: TidyTreeConfig): TidyTreeItemData[] {
  const cfg = config ?? resolveTidyTreeConfig(node?.widgetConfig ?? {}, node)
  const raw = node?.chartData?.treeItems
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((entry, index) => normalizeTreeItem(entry, `0.${index}`, `1`, cfg, node)).map((item, i) => ({ ...item, path: `0.${i}` }))
  }
  const legacyPie = node?.chartData?.pieItems
  if (Array.isArray(legacyPie) && legacyPie.length > 0) {
    const rootName = node?.text?.trim() || '1'
    const children = legacyPie.map((entry, index) => {
      const rec = asRecord(entry)
      return { name: String(rec.name ?? rec.displayName ?? `节点${index + 1}`), value: num(rec.value, 0), itemStyle: rec.itemStyle, labelStyle: rec.labelStyle }
    })
    return [normalizeTreeItem({ name: rootName, value: children.reduce((sum, c) => sum + num(c.value, 0), 0), children }, '0.0', rootName, cfg, node)]
  }
  return TIDY_TREE_DEFAULT_ITEMS.map((entry, index) => normalizeTreeItem(entry, `0.${index}`, String(entry.name), cfg, node))
}

export function resolveTidyItemStyle(item: TidyTreeItemData | null, config: TidyTreeConfig, flags: { isLeaf?: boolean; hovered?: boolean; disabled?: boolean } = {}): TidyTreeRecord {
  let out = normalizeItemStyle(item?.itemStyle, config.itemStyle)
  if (flags.isLeaf && config.leavesStyle?.itemStyle) out = normalizeItemStyle({ ...item?.itemStyle, ...asRecord(config.leavesStyle.itemStyle) }, config.itemStyle)
  if (flags.disabled) {
    const d = asRecord(config.disabledStyle?.itemStyle)
    const nd = asRecord(item?.disabledStyle?.itemStyle)
    out = normalizeItemStyle({ ...out, ...d, ...nd }, out)
  } else if (flags.hovered) {
    const h = asRecord(config.hoverStyle?.itemStyle)
    const lh = flags.isLeaf ? asRecord(asRecord(config.leavesStyle?.hoverStyle).itemStyle) : {}
    const nh = asRecord(item?.hoverStyle?.itemStyle)
    out = normalizeItemStyle({ ...out, ...h, ...lh, ...nh }, out)
  }
  return out
}

export function resolveTidyLabelStyle(item: TidyTreeItemData | null, config: TidyTreeConfig, flags: { isLeaf?: boolean; hovered?: boolean; disabled?: boolean } = {}): TidyTreeRecord {
  let out = normalizeLabelStyle(item?.labelStyle, config.labelStyle)
  if (flags.isLeaf && config.leavesStyle?.labelStyle) out = normalizeLabelStyle({ ...item?.labelStyle, ...asRecord(config.leavesStyle.labelStyle) }, config.labelStyle)
  if (flags.disabled) {
    const d = asRecord(config.disabledStyle?.labelStyle)
    const nd = asRecord(item?.disabledStyle?.labelStyle)
    out = normalizeLabelStyle({ ...out, ...d, ...nd }, out)
  } else if (flags.hovered) {
    const h = asRecord(config.hoverStyle?.labelStyle)
    const lh = flags.isLeaf ? asRecord(asRecord(config.leavesStyle?.hoverStyle).labelStyle) : {}
    const nh = asRecord(item?.hoverStyle?.labelStyle)
    out = normalizeLabelStyle({ ...out, ...h, ...lh, ...nh }, out)
  }
  return out
}

export function resolveTidyLineStyle(item: TidyTreeItemData | null, config: TidyTreeConfig, flags: { hovered?: boolean; disabled?: boolean } = {}): TidyTreeRecord {
  let out = normalizeLineStyle(item?.lineStyle, config.lineStyle)
  if (flags.disabled) out = normalizeLineStyle({ ...out, ...asRecord(config.disabledStyle?.lineStyle), ...asRecord(item?.disabledStyle?.lineStyle) }, out)
  else if (flags.hovered) out = normalizeLineStyle({ ...out, ...asRecord(config.hoverStyle?.lineStyle), ...asRecord(item?.hoverStyle?.lineStyle) }, out)
  return out
}

export function getTidyTreeValue(node: TidyTreeItemData, config: TidyTreeConfig, dataNode: Node2D, view: Record<string, unknown>): number {
  void view
  if (Object.keys(node.raw ?? {}).length > 0) return resolveTidyItemValue(node.raw, config, dataNode)
  return num(node.value, 0)
}

export interface TidyTreeLayoutNode {
  item: TidyTreeItemData
  key: string
  depth: number
  parentKey: string | null
  isLeaf: boolean
  expanded: boolean
  x: number
  y: number
  angle?: number
  radius?: number
  itemStyle: TidyTreeRecord
  labelStyle: TidyTreeRecord
  lineStyle: TidyTreeRecord
  childrenKeys: string[]
}

export interface TidyTreeEdge {
  parentKey: string
  childKey: string
  parentStyle?: TidyTreeRecord
  childStyle?: TidyTreeRecord
  parentX: number
  parentY: number
  childX: number
  childY: number
  style: TidyTreeRecord
  orient: string
  layout: string
  parentDepth: number
  childDepth: number
  parentAngle?: number
  childAngle?: number
}

export interface TidyTreeResolvedLayout {
  config: TidyTreeConfig
  roots: TidyTreeItemData[]
  nodes: TidyTreeLayoutNode[]
  nodeMap: Map<string, TidyTreeLayoutNode>
  edges: TidyTreeEdge[]
  layoutRect: { x: number; y: number; width: number; height: number }
  maxDepth: number
  visibleCount: number
  w: number
  h: number
}

function parsePaddingRect(config: TidyTreeConfig, w: number, h: number) {
  const p = config.padding
  const top = p[0]! <= 1 ? p[0]! * h : p[0]!
  const right = p[1]! <= 1 ? p[1]! * w : p[1]!
  const bottom = p[2]! <= 1 ? p[2]! * h : p[2]!
  const left = p[3]! <= 1 ? p[3]! * w : p[3]!
  const width = Math.max(0, config.width > 0 ? config.width : w - left - right)
  const height = Math.max(0, config.height > 0 ? config.height : h - top - bottom)
  return { x: left, y: top, width, height }
}

export function resolveTidyTreeLayout(node: Node2D, config: TidyTreeConfig, options: { expanded?: Record<string, boolean>; roots?: TidyTreeItemData[] } = {}): TidyTreeResolvedLayout {
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const roots = options.roots ?? getTidyTreeItems(node, config)
  const root = roots[0]
  const layoutRect = parsePaddingRect(config, w, h)
  if (!root) {
    return { config, roots: [], nodes: [], nodeMap: new Map(), edges: [], layoutRect, maxDepth: 0, visibleCount: 0, w, h }
  }
  const maxDepthLimit = config.initialTreeDepth < 0 ? Number.POSITIVE_INFINITY : config.initialTreeDepth
  const isNodeExpanded = (nodeItem: TidyTreeItemData, depth: number): boolean => {
    if (nodeItem.children.length === 0) return false
    const key = nodeItem.path
    if (options.expanded && key in options.expanded) return options.expanded[key]!
    return depth < maxDepthLimit
  }
  const visibleRoots: TidyTreeItemData[] = [root]
  const entries: Array<{ item: TidyTreeItemData; depth: number; parentKey: string | null; expanded: boolean }> = []
  const walk = (item: TidyTreeItemData, depth: number, parentKey: string | null) => {
    const expanded = isNodeExpanded(item, depth)
    entries.push({ item, depth, parentKey, expanded })
    if (expanded) for (const child of item.children) walk(child, depth + 1, item.path)
  }
  walk(root, 0, null)
  const maxDepth = entries.reduce((m, e) => Math.max(m, e.depth), 0)
  const leafEntries = entries.map((e) => {
    const isLeaf = e.item.children.length === 0
    return { ...e, isLeaf }
  })
  const visibleNodes: TidyTreeLayoutNode[] = leafEntries.map((e) => {
    const itemStyle = resolveTidyItemStyle(e.item, config, { isLeaf: e.isLeaf })
    return {
      item: e.item,
      key: e.item.path,
      depth: e.depth,
      parentKey: e.parentKey,
      isLeaf: e.isLeaf,
      expanded: e.expanded,
      x: layoutRect.x + layoutRect.width / 2,
      y: layoutRect.y + layoutRect.height / 2,
      itemStyle,
      labelStyle: resolveTidyLabelStyle(e.item, config, { isLeaf: e.isLeaf }),
      lineStyle: resolveTidyLineStyle(e.item, config),
      childrenKeys: e.expanded ? e.item.children.map((c) => c.path) : [],
    }
  })
  const visibleMap = new Map(visibleNodes.map((n) => [n.key, n]))
  const layoutOne = (layoutType: string) => {
    if (layoutType === 'radial') {
      const cx = layoutRect.x + layoutRect.width / 2
      const cy = layoutRect.y + layoutRect.height / 2
      const leaves = visibleNodes.filter((n) => n.childrenKeys.length === 0)
      const leafCount = Math.max(1, leaves.length)
      const angleMap = new Map<string, number>()
      let leafCursor = 0
      const startAngle = -Math.PI / 2
      const assignAngle = (nodeKey: string): number => {
        const node = visibleMap.get(nodeKey)!
        if (node.childrenKeys.length === 0) {
          const angle = startAngle + (leafCursor * Math.PI * 2) / leafCount
          leafCursor += 1
          angleMap.set(nodeKey, angle)
          return angle
        }
        const childAngles = node.childrenKeys.map(assignAngle)
        let first = childAngles[0]!
        let last = childAngles[childAngles.length - 1]!
        if (last < first) last += Math.PI * 2
        let mid = (first + last) / 2
        if (mid > Math.PI) mid -= Math.PI * 2
        angleMap.set(nodeKey, mid)
        return mid
      }
      assignAngle(root.path)
      const maxRadius = Math.max(10, Math.min(layoutRect.width, layoutRect.height) / 2 - 8)
      const yScale = (layoutRect.height / Math.max(1, layoutRect.width + 1e-6)) >= 0.75 ? 1 : 1
      void yScale
      for (const n of visibleNodes) {
        const angle = angleMap.get(n.key) ?? startAngle
        const radius = maxDepth > 0 ? (maxRadius * n.depth) / maxDepth : 0
        n.angle = angle
        n.radius = radius
        n.x = cx + Math.cos(angle) * radius
        n.y = cy + Math.sin(angle) * radius
      }
      return
    }
    const orient = config.orient
    const horizontal = orient === 'LR' || orient === 'RL'
    const crossAvail = horizontal ? layoutRect.height : layoutRect.width
    const depthAvail = horizontal ? layoutRect.width : layoutRect.height
    const dynamic = config.dynamicLayout !== false
    const useNodeSize = dynamic && Boolean(config.nodeSizeLayout)
    const rawNodeGap = Math.max(0, config.nodeGap)
    const nodeCrossSize = (n: TidyTreeLayoutNode) => horizontal ? Math.max(0, num(n.itemStyle.height, 0)) : Math.max(0, num(n.itemStyle.width, 0))
    const layoutCrossSize = (n: TidyTreeLayoutNode) => useNodeSize ? nodeCrossSize(n) : 0
    const maxCrossSize = visibleNodes.reduce((m, n) => Math.max(m, nodeCrossSize(n)), 0)
    const leafCount = Math.max(1, visibleNodes.filter((n) => n.childrenKeys.length === 0).length)
    const nodeGap = dynamic
      ? rawNodeGap
      : leafCount > 1 ? Math.max(0, (crossAvail - maxCrossSize) / leafCount) : 0
    let cursor = 0
    const crossCenters = new Map<string, number>()
    const assignCross = (nodeKey: string): { first: number; last: number } => {
      const node = visibleMap.get(nodeKey)!
      if (node.childrenKeys.length === 0) {
        const size = layoutCrossSize(node)
        const center = cursor + size / 2
        cursor += size + nodeGap
        crossCenters.set(nodeKey, center)
        return { first: center, last: center }
      }
      const ranges = node.childrenKeys.map((key) => assignCross(key))
      const siblingAlign = config.siblingAlign
      const center = siblingAlign === 'top' || siblingAlign === 'left'
        ? ranges[0]!.first
        : siblingAlign === 'bottom' || siblingAlign === 'right'
          ? ranges[ranges.length - 1]!.last
          : (ranges[0]!.first + ranges[ranges.length - 1]!.last) / 2
      crossCenters.set(nodeKey, center)
      return { first: ranges[0]!.first, last: ranges[ranges.length - 1]!.last }
    }
    assignCross(root.path)
    const contentCross = Math.max(0, cursor - nodeGap)
    const crossScale = contentCross > crossAvail && contentCross > 0 ? crossAvail / contentCross : 1
    const scaledCross = contentCross * crossScale
    const align = config.align
    const centerOffset = align === 'top' || align === 'left'
      ? maxCrossSize / 2
      : align === 'bottom' || align === 'right'
        ? Math.max(0, crossAvail - maxCrossSize / 2 - scaledCross)
        : Math.max(0, (crossAvail - scaledCross) / 2)
    const mapCross = (center: number) => centerOffset + center * crossScale
    const maxDepthSize = visibleNodes.reduce((m, n) => Math.max(m, horizontal ? num(n.itemStyle.width, 0) : num(n.itemStyle.height, 0)), 0)
    const rawDepthStep = Math.max(0, config.levelGap) + (config.nodeSizeLayout ? maxDepthSize : 0)
    const depthStep = maxDepth > 0
      ? dynamic ? Math.min(rawDepthStep, depthAvail / maxDepth) : depthAvail / (maxDepth + 1)
      : 0
    const depthTotal = depthStep * maxDepth
    const depthOffset = maxDepth > 0 ? Math.max(0, (depthAvail - depthTotal) / 2) : depthAvail / 2
    const primarySign = orient === 'RL' || orient === 'BT' ? -1 : 1
    for (const n of visibleNodes) {
      const cross = mapCross(crossCenters.get(n.key) ?? 0)
      const depthPos = maxDepth > 0 ? depthOffset + n.depth * depthStep : depthAvail / 2
      if (horizontal) {
        const x = orient === 'RL' ? layoutRect.x + layoutRect.width - depthPos : layoutRect.x + depthPos
        const y = layoutRect.y + cross
        n.x = x
        n.y = y
      } else {
        const y = orient === 'BT' ? layoutRect.y + layoutRect.height - depthPos : layoutRect.y + depthPos
        const x = layoutRect.x + cross
        n.x = x
        n.y = y
      }
      void primarySign
    }
  }
  layoutOne(config.layout)
  for (const n of visibleNodes) {
    n.x += n.itemStyle.offsetX
    n.y += n.itemStyle.offsetY
  }
  const nodeMap = new Map(visibleNodes.map((n) => [n.key, n]))
  const edges: TidyTreeEdge[] = []
  for (const parent of visibleNodes) {
    if (parent.childrenKeys.length === 0) continue
    for (const childKey of parent.childrenKeys) {
      const child = nodeMap.get(childKey)
      if (!child) continue
      edges.push({
        parentKey: parent.key,
        childKey: child.key,
        parentX: parent.x,
        parentY: parent.y,
        childX: child.x,
        childY: child.y,
        style: resolveTidyLineStyle(parent.item, config),
        orient: config.orient,
        layout: config.layout,
        parentDepth: parent.depth,
        childDepth: child.depth,
        parentAngle: parent.angle,
        childAngle: child.angle,
      })
    }
  }
  return { config, roots: visibleRoots, nodes: visibleNodes, nodeMap, edges, layoutRect, maxDepth, visibleCount: visibleNodes.length, w, h }
}

export function tidyTreeTooltipPayload(item: TidyTreeItemData, value: number) {
  return { name: item.name, displayName: item.name, value, data: item.raw }
}

export function isTidyTreeGameDisabled(_node: Node2D, item: TidyTreeItemData, config: TidyTreeConfig): boolean {
  if (item.disabled) return true
  if (String(config.isDisabled || '').trim()) return false
  return false
}
