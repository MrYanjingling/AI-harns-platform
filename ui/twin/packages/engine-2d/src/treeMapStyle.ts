import { callListFunction } from './listStyle'
import type { Node2D } from '@twin-studio/schema'
import { createLoadingStyle } from './loadingStyle'
import { resolveChartThemeColors } from './chartCommon'

export type TreeMapRecord = Record<string, any>
function asRecord(v: unknown): TreeMapRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as TreeMapRecord) : {} }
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

export const TREE_MAP_DEFAULT_COLORS = ['rgb(105,193,242)', 'rgb(66,117,255)', 'rgb(20,62,179)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(98,245,242)', 'rgb(104,212,143)', 'rgb(138,117,255)']
export const TREE_MAP_DEFAULT_ITEMS = [
  {
    name: '1',
    children: [
      { name: '1-1', value: 100 },
      { name: '1-2', value: 100 },
    ],
  },
  {
    name: '2',
    children: [
      { name: '2-1', value: 100 },
      { name: '2-2', value: 100 },
    ],
  },
]

export interface TreeMapConfig {
  [key: string]: unknown
  themeClass: string
  colors: string[]
  treeMapType: string
  title: string
  padding: number[]
  getDataBackground: string
  loading: boolean
  loadingStyle: TreeMapRecord
  valueOption: TreeMapRecord
  itemStyle: TreeMapRecord
  labelStyle: TreeMapRecord
  layeredStyle: TreeMapRecord
  nestedStyle: TreeMapRecord
  borderStyle: TreeMapRecord
  hoverStyle: TreeMapRecord
  emptyStyle: TreeMapRecord
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  isVisible: string
  draw: string
  handleEvent: string
}

const DEFAULT_ITEM_STYLE: TreeMapRecord = { background: '', backgroundImage: '', cornerRadius: 0 }
const DEFAULT_LABEL_STYLE: TreeMapRecord = {
  visible: true, align: 'center', vAlign: 'middle', offsetX: 0, offsetY: 0,
  color: 'rgb(255,255,255)', font: '14px arial, sans-serif', lineHeight: 0,
  formatter: '', getFormatter: '', padding: [0, 0, 0, 0], shadowColor: '', shadowBlur: 6,
  shadowOffsetX: 3, shadowOffsetY: 3, titleFont: '24px sans-serif', titleColor: 'rgb(255,255,255)',
  titleLineHeight: 60, titleGap: 0, titleAlign: 'left',
}
const DEFAULT_LAYERED_STYLE: TreeMapRecord = {
  switchTime: 750, pathHeight: 20, pathBackground: '', pathPlaceholder: '',
  pathLabelFont: '14px arial, sans-serif', pathLabelColor: 'rgb(255,255,255)', pathLabelFormatter: '', getPathLabelFormatter: '',
}
const DEFAULT_NESTED_STYLE: TreeMapRecord = {
  contentPadding: [2, 2, 2, 2], titleHeight: 15, titleLabelFont: '14px arial, sans-serif',
  titleLabelColor: 'rgb(255,255,255)', titleLabelOffsetX: 10, titleLabelFormatter: '', titleLabelGetFormatter: '',
}
const DEFAULT_BORDER_STYLE: TreeMapRecord = { innerWidth: 1, innerColor: 'rgb(255,255,255)', outerWidth: 4, outerColor: 'rgb(255,255,255)' }
const DEFAULT_HOVER_STYLE: TreeMapRecord = { maskColor: 'rgba(255,255,255,0.3)', cursor: 'pointer' }
const DEFAULT_EMPTY_STYLE: TreeMapRecord = { label: '', image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0 }

export function createDefaultTreeMapConfig(): TreeMapConfig {
  return {
    themeClass: '',
    colors: [...TREE_MAP_DEFAULT_COLORS],
    treeMapType: 'normal',
    title: '',
    padding: [0, 0, 0, 0],
    getDataBackground: '',
    loading: false,
    loadingStyle: createLoadingStyle(),
    valueOption: { accessKey: 'value', accessType: 'a', getValue: '' },
    itemStyle: { ...DEFAULT_ITEM_STYLE },
    labelStyle: { ...DEFAULT_LABEL_STYLE, padding: [0, 0, 0, 0] },
    layeredStyle: { ...DEFAULT_LAYERED_STYLE },
    nestedStyle: { ...DEFAULT_NESTED_STYLE, contentPadding: [2, 2, 2, 2] },
    borderStyle: { ...DEFAULT_BORDER_STYLE },
    hoverStyle: { ...DEFAULT_HOVER_STYLE },
    emptyStyle: { ...DEFAULT_EMPTY_STYLE },
    toolTipEnabled: true, toolTipFormatter: '', getToolTipFormatter: '', toolTipImage: '',
    getToolTipSize: '', getToolTipAttr: '', isVisible: '', draw: '', handleEvent: '',
  }
}

function normalizeStyle(base: TreeMapRecord, raw: unknown, mutator: (out: TreeMapRecord) => void): TreeMapRecord {
  const out = { ...base, ...asRecord(raw) }
  mutator(out)
  return out
}

function normalizePadding(v: unknown, fallback: number[]): number[] {
  if (Array.isArray(v) && v.length > 0) {
    const list = v.map((x) => Math.max(0, num(x, 0)))
    if (list.length === 1) return [list[0]!, list[0]!, list[0]!, list[0]!]
    while (list.length < 4) list.push(list[list.length - 1] ?? 0)
    return list.slice(0, 4)
  }
  return [...fallback]
}

export function resolveTreeMapConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): TreeMapConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.treeMapConfig && typeof wc.treeMapConfig === 'object' ? asRecord(wc.treeMapConfig) : {}
  const base = createDefaultTreeMapConfig()
  const loadingRaw = asRecord(raw.loadingStyle)
  const valueRaw = asRecord(raw.valueOption)
  const itemStyle = normalizeStyle(DEFAULT_ITEM_STYLE, raw.itemStyle, (out) => {
    out.background = str(out.background, '')
    out.backgroundImage = str(out.backgroundImage, '')
    out.cornerRadius = out.cornerRadius ?? 0
  })
  const labelStyle = normalizeStyle(DEFAULT_LABEL_STYLE, raw.labelStyle, (out) => {
    out.visible = bool(out.visible, true)
    out.align = str(out.align, 'center')
    out.vAlign = str(out.vAlign, 'middle')
    out.offsetX = num(out.offsetX, 0)
    out.offsetY = num(out.offsetY, 0)
    out.color = str(out.color, 'rgb(255,255,255)')
    out.font = str(out.font, '14px arial, sans-serif')
    out.lineHeight = Math.max(0, num(out.lineHeight, 0))
    out.formatter = str(out.formatter, '')
    out.getFormatter = str(out.getFormatter, '')
    out.padding = normalizePadding(out.padding, [0, 0, 0, 0])
    out.shadowColor = str(out.shadowColor, '')
    out.shadowBlur = Math.max(0, num(out.shadowBlur, 6))
    out.shadowOffsetX = num(out.shadowOffsetX, 3)
    out.shadowOffsetY = num(out.shadowOffsetY, 3)
    out.titleFont = str(out.titleFont, '24px sans-serif')
    out.titleColor = str(out.titleColor, 'rgb(255,255,255)')
    out.titleLineHeight = Math.max(0, num(out.titleLineHeight, 60))
    out.titleGap = Math.max(0, num(out.titleGap, 0))
    out.titleAlign = str(out.titleAlign, 'left')
  })
  const layeredStyle = normalizeStyle(DEFAULT_LAYERED_STYLE, raw.layeredStyle, (out) => {
    out.switchTime = Math.max(0, num(out.switchTime, 750))
    out.pathHeight = Math.max(0, num(out.pathHeight, 20))
    out.pathBackground = str(out.pathBackground, '')
    out.pathPlaceholder = str(out.pathPlaceholder, '')
    out.pathLabelFont = str(out.pathLabelFont, '14px arial, sans-serif')
    out.pathLabelColor = str(out.pathLabelColor, '')
    out.pathLabelFormatter = str(out.pathLabelFormatter, '')
    out.getPathLabelFormatter = str(out.getPathLabelFormatter, '')
  })
  const nestedStyle = normalizeStyle(DEFAULT_NESTED_STYLE, raw.nestedStyle, (out) => {
    out.contentPadding = normalizePadding(out.contentPadding, [2, 2, 2, 2])
    out.titleHeight = Math.max(0, num(out.titleHeight, 15))
    out.titleLabelFont = str(out.titleLabelFont, '14px arial, sans-serif')
    out.titleLabelColor = str(out.titleLabelColor, '')
    out.titleLabelOffsetX = num(out.titleLabelOffsetX, 10)
    out.titleLabelFormatter = str(out.titleLabelFormatter, '')
    out.titleLabelGetFormatter = str(out.titleLabelGetFormatter, '')
  })
  const borderStyle = normalizeStyle(DEFAULT_BORDER_STYLE, raw.borderStyle, (out) => {
    out.innerWidth = Math.max(0, num(out.innerWidth, 1))
    out.innerColor = str(out.innerColor, '')
    out.outerWidth = Math.max(0, num(out.outerWidth, 4))
    out.outerColor = str(out.outerColor, '')
  })
  const hoverStyle = normalizeStyle(DEFAULT_HOVER_STYLE, raw.hoverStyle, (out) => {
    out.maskColor = str(out.maskColor, 'rgba(255,255,255,0.3)')
    out.cursor = str(out.cursor, 'pointer')
  })
  const emptyStyle = normalizeStyle(DEFAULT_EMPTY_STYLE, raw.emptyStyle, (out) => {
    out.label = str(out.label, '')
    out.image = str(out.image, 'drawing.emptyList')
    out.width = Math.max(0, num(out.width, 130))
    out.height = Math.max(0, num(out.height, 135))
    out.offsetX = num(out.offsetX, 0)
    out.offsetY = num(out.offsetY, 0)
  })
  const type = str(raw.treeMapType, 'normal')
  return {
    themeClass: str(raw.themeClass, ''),
    colors: resolveChartThemeColors(raw, Array.isArray(raw.colors) && raw.colors.length > 0 ? raw.colors.map((v: unknown) => String(v ?? '')).filter(Boolean) : [...base.colors]),
    treeMapType: type === 'layered' || type === 'nested' ? type : 'normal',
    title: str(raw.title, ''),
    padding: normalizePadding(raw.padding, [0, 0, 0, 0]),
    getDataBackground: str(raw.getDataBackground, ''),
    loading: bool(raw.loading, false),
    loadingStyle: createLoadingStyle(loadingRaw, base.loadingStyle),
    valueOption: { accessKey: str(valueRaw.accessKey, 'value') || 'value', accessType: str(valueRaw.accessType, 'a') || 'a', getValue: str(valueRaw.getValue, '') },
    itemStyle,
    labelStyle,
    layeredStyle,
    nestedStyle,
    borderStyle,
    hoverStyle,
    emptyStyle,
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipFormatter: str(raw.toolTipFormatter, ''),
    getToolTipFormatter: str(raw.getToolTipFormatter, ''),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    isVisible: str(raw.isVisible, ''),
    draw: str(raw.draw, ''),
    handleEvent: str(raw.handleEvent, ''),
  }
}

export interface TreeMapItemData {
  index: number
  name: string
  tag: string
  value: number
  hasValue: boolean
  visible: boolean
  background: string
  backgroundImage: string
  cornerRadius: unknown
  children: TreeMapItemData[]
  parent: TreeMapItemData | null
  rootParent: TreeMapItemData | null
  siblingIndex: number
  depth: number
  raw: TreeMapRecord
}

function resolveItemValue(raw: TreeMapRecord, config: TreeMapConfig, node: Node2D): number | undefined {
  const opt = asRecord(config.valueOption)
  const key = str(opt.accessKey, 'value') || 'value'
  if (str(opt.getValue, '').trim()) {
    const custom = callListFunction(str(opt.getValue), ['info', 'data', 'view'], [{ valueData: raw }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null && Number.isFinite(Number(custom))) return Number(custom)
    return undefined
  }
  const rawValue = raw[key] ?? (opt.accessType === 'a' || opt.accessType === 'p' ? raw[key] : undefined)
  if (rawValue === undefined || rawValue === null || rawValue === '') return undefined
  const n = Number(rawValue)
  return Number.isFinite(n) ? n : undefined
}

function itemVisible(raw: TreeMapRecord, config: TreeMapConfig, node: Node2D): boolean {
  if (str(config.isVisible, '').trim()) {
    const result = callListFunction(str(config.isVisible), ['info', 'data', 'view'], [{ data: raw }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    return result === undefined || result === null ? false : Boolean(result)
  }
  return raw.visible !== false
}

export function getTreeMapItems(node: Node2D, config?: TreeMapConfig): TreeMapItemData[] {
  const cfg = config ?? resolveTreeMapConfig(node.widgetConfig ?? {}, node)
  const chartData = node.chartData as (Record<string, unknown> | undefined) | undefined
  let source: unknown[]
  if (Array.isArray(chartData?.treeMapItems) && chartData!.treeMapItems.length > 0) source = chartData!.treeMapItems as unknown[]
  else if (Array.isArray(chartData?.pieItems) && chartData!.pieItems.length > 0) source = chartData!.pieItems as unknown[]
  else source = TREE_MAP_DEFAULT_ITEMS
  let counter = 0
  const build = (list: unknown[], parent: TreeMapItemData | null, depth: number, rootParent: TreeMapItemData | null, parentRawChildren: unknown[]): TreeMapItemData[] => {
    const result: TreeMapItemData[] = []
    list.forEach((entry, idx) => {
      const raw = asRecord(entry)
      const name = str(raw.displayName ?? raw.name ?? raw.label ?? raw.title, `类别${idx + 1}`)
      const childrenRaw = Array.isArray(raw.children) ? raw.children : []
      const hasChildren = childrenRaw.length > 0
      const val = resolveItemValue(raw, cfg, node)
      const item: TreeMapItemData = {
        index: counter++,
        name,
        tag: str(raw.tag, ''),
        value: val ?? 0,
        hasValue: val !== undefined,
        visible: itemVisible(raw, cfg, node),
        background: str(raw.background, ''),
        backgroundImage: str(raw.backgroundImage, ''),
        cornerRadius: raw.cornerRadius ?? 0,
        children: [],
        parent,
        rootParent,
        siblingIndex: idx,
        depth,
        raw,
      }
      if (parent && parentRawChildren) {
        // sibling index is relative to the parent's visible children, resolved later
        item.siblingIndex = idx
      }
      if (hasChildren) {
        const children = build(childrenRaw, item, depth + 1, rootParent ?? item, childrenRaw)
        item.children = children
        if (val === undefined) item.value = children.reduce((sum, c) => sum + Math.max(0, c.value), 0)
        if (item.rootParent !== rootParent) item.rootParent = rootParent ?? item
      } else if (!hasChildren) {
        item.value = Math.max(0, item.value)
      }
      result.push(item)
    })
    return result
  }
  const items = build(source, null, 0, null, source)
  // fix rootParent and siblingIndex after build so colors follow visible sibling order
  const fix = (list: TreeMapItemData[], parent: TreeMapItemData | null, root: TreeMapItemData | null) => {
    const visible = list.filter((it) => it.visible)
    list.forEach((it) => {
      it.siblingIndex = visible.indexOf(it)
      it.parent = parent
      it.rootParent = root ?? it
      it.value = Math.max(0, it.value)
      if (it.children.length > 0) fix(it.children, it, root ?? it)
    })
  }
  fix(items, null, null)
  const recompute = (list: TreeMapItemData[]) => {
    list.forEach((it) => {
      recompute(it.children)
      if (it.children.length > 0 && !it.hasValue) it.value = it.children.filter((c) => c.visible).reduce((sum, c) => sum + Math.max(0, c.value), 0)
    })
  }
  recompute(items)
  return items
}

export function getTreeMapVisibleItems(items: TreeMapItemData[]): TreeMapItemData[] {
  return items.filter((it) => it.visible)
}

export function getTreeMapLeaves(items: TreeMapItemData[]): TreeMapItemData[] {
  const out: TreeMapItemData[] = []
  const walk = (list: TreeMapItemData[]) => {
    list.forEach((it) => {
      if (!it.visible) return
      const children = it.children.filter((c) => c.visible)
      if (children.length > 0) walk(children)
      else out.push(it)
    })
  }
  walk(items)
  return out
}

export function getTreeMapLabel(item: TreeMapItemData): string {
  return item.name || item.tag || ''
}
