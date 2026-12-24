import type { Node2D } from '@twin-studio/schema'

export type CirclePackRecord = Record<string, any>

export const CIRCLE_PACK_DEFAULT_COLORS = [
  'rgb(105,193,242)',
  'rgb(66,117,255)',
  'rgb(20,62,179)',
  'rgb(255,216,59)',
  'rgb(252,182,154)',
  'rgb(98,245,242)',
  'rgb(104,212,143)',
  'rgb(138,117,255)',
]

export const CIRCLE_PACK_DEFAULT_BORDER_COLORS = [
  'rgb(184,179,255)',
  'rgb(158,171,255)',
  'rgb(158,216,255)',
  'rgb(145,242,255)',
  'rgb(145,255,248)',
  'rgb(255,199,199)',
  'rgb(246,227,255)',
  'rgb(255,224,184)',
]

export const CIRCLE_PACK_DEFAULT_ITEMS: CirclePackRecord[] = [
  { name: '1', value: 3 },
  { name: '2', value: 2 },
  { name: '3', value: 1 },
  { name: '4', value: 1 },
  { name: '5', value: 1 },
]

export const DEFAULT_CIRCLE_PACK_ITEM_STYLE: CirclePackRecord = {
  color: '',
  shadowColor: 'rgb(0,0,0)',
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  borderColor: 'rgb(255,255,255)',
  borderWidth: 1,
  borderPattern: [],
  borderDashOffset: 0,
  borderCap: 'butt',
  borderJoin: 'miter',
  innerCornerRadius: 0,
  outerCornerRadius: 0,
}

export const DEFAULT_CIRCLE_PACK_LABEL_STYLE: CirclePackRecord = {
  visible: true,
  align: 'center',
  vAlign: 'middle',
  color: '#fff',
  font: '14px arial, sans-serif',
  lineHeight: 14,
  percentPrecision: 2,
  formatter: '',
  getFormatter: '',
  borderWidth: 0,
  borderDashOffset: 0,
  cornerRadius: 0,
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
  titleFont: '24px sans-serif',
  titleColor: 'rgb(255,255,255)',
  titleLineHeight: 60,
  titleAlign: 'left',
}

export const DEFAULT_CIRCLE_PACK_LOADING_STYLE: CirclePackRecord = {
  image: 'drawing.loading',
  width: 64,
  height: 64,
  background: 'rgba(28,37,48,0.80)',
}

export const DEFAULT_CIRCLE_PACK_EMPTY_STYLE: CirclePackRecord = {
  image: 'drawing.emptyList',
  width: 130,
  height: 135,
}

export const DEFAULT_CIRCLE_PACK_TRANSITION: CirclePackRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const DEFAULT_CIRCLE_PACK_CONFIG = {
  themeClass: '',
  gap: 2,
  clickDrill: false,
  title: '',
  colors: CIRCLE_PACK_DEFAULT_COLORS,
  borderColors: CIRCLE_PACK_DEFAULT_BORDER_COLORS,
  colorsByLevel: false,
  loading: false,
  loadingStyle: DEFAULT_CIRCLE_PACK_LOADING_STYLE,
  transition: DEFAULT_CIRCLE_PACK_TRANSITION,
  itemStyle: DEFAULT_CIRCLE_PACK_ITEM_STYLE,
  labelStyle: DEFAULT_CIRCLE_PACK_LABEL_STYLE,
  emptyStyle: DEFAULT_CIRCLE_PACK_EMPTY_STYLE,
  toolTipEnabled: true,
  toolTipFormatter: '',
  getToolTipFormatter: '',
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  handleEvent: '',
}

export type CirclePackConfig = typeof DEFAULT_CIRCLE_PACK_CONFIG & CirclePackRecord

export interface CirclePackItemData {
  id: string
  name: string
  displayName: string
  value: number
  ownValue: number
  raw: CirclePackRecord
  children: CirclePackItemData[]
  depth: number
  index: number
  path: number[]
  parent: CirclePackItemData | null
  color: string
  borderColor: string
  visible: boolean
  x: number
  y: number
  r: number
  percent: number
  drawIndex: number
}

export interface CirclePackLayout {
  rect: { x: number; y: number; width: number; height: number }
  roots: CirclePackItemData[]
  flat: CirclePackItemData[]
  total: number
}

function asRecord(v: unknown): CirclePackRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as CirclePackRecord) : {}
}
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function num(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }
function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}

export function resolveCirclePackConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): CirclePackConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.circlePackConfig)
  return {
    ...clone(DEFAULT_CIRCLE_PACK_CONFIG),
    ...raw,
    colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? raw.colors.map(String) : [...CIRCLE_PACK_DEFAULT_COLORS],
    borderColors: Array.isArray(raw.borderColors) && raw.borderColors.length > 0 ? raw.borderColors.map(String) : [...CIRCLE_PACK_DEFAULT_BORDER_COLORS],
    gap: Math.max(0, num(raw.gap, 2)),
    clickDrill: bool(raw.clickDrill, false),
    colorsByLevel: bool(raw.colorsByLevel, false),
    loading: bool(raw.loading, false),
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    loadingStyle: { ...clone(DEFAULT_CIRCLE_PACK_LOADING_STYLE), ...asRecord(raw.loadingStyle) },
    transition: { ...clone(DEFAULT_CIRCLE_PACK_TRANSITION), ...asRecord(raw.transition) },
    itemStyle: { ...clone(DEFAULT_CIRCLE_PACK_ITEM_STYLE), ...asRecord(raw.itemStyle) },
    labelStyle: { ...clone(DEFAULT_CIRCLE_PACK_LABEL_STYLE), ...asRecord(raw.labelStyle) },
    emptyStyle: { ...clone(DEFAULT_CIRCLE_PACK_EMPTY_STYLE), ...asRecord(raw.emptyStyle) },
    title: raw.title === undefined || raw.title === null ? '' : String(raw.title),
    toolTipFormatter: raw.toolTipFormatter === undefined || raw.toolTipFormatter === null ? '' : String(raw.toolTipFormatter),
    getToolTipFormatter: raw.getToolTipFormatter === undefined || raw.getToolTipFormatter === null ? '' : String(raw.getToolTipFormatter),
    toolTipImage: raw.toolTipImage === undefined || raw.toolTipImage === null ? '' : String(raw.toolTipImage),
    getToolTipSize: raw.getToolTipSize === undefined || raw.getToolTipSize === null ? '' : String(raw.getToolTipSize),
    getToolTipAttr: raw.getToolTipAttr === undefined || raw.getToolTipAttr === null ? '' : String(raw.getToolTipAttr),
    handleEvent: raw.handleEvent === undefined || raw.handleEvent === null ? '' : String(raw.handleEvent),
  } as CirclePackConfig
}

export function parseCirclePackItemsPayload(input: unknown): Array<Record<string, unknown>> | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try { raw = JSON.parse(trimmed) } catch { raw = input }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.circlePackItems !== undefined) raw = obj.circlePackItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.children !== undefined) raw = [obj]
    else if (obj.name !== undefined || obj.displayName !== undefined || obj.value !== undefined) raw = [obj]
  }
  if (!Array.isArray(raw)) return null
  const convert = (list: unknown[]): Array<Record<string, unknown>> => {
    const out: Array<Record<string, unknown>> = []
    list.forEach((entry, index) => {
      if (entry === null || entry === undefined) return
      if (typeof entry === 'number' || typeof entry === 'string') {
        const n = Number(entry)
        out.push({ name: String(entry), value: Number.isFinite(n) ? n : 0 })
        return
      }
      if (typeof entry !== 'object' || Array.isArray(entry)) return
      const rec = entry as Record<string, unknown>
      const name = String(rec.name ?? rec.displayName ?? rec.label ?? rec.title ?? '').trim() || String(index + 1)
      const item: Record<string, unknown> = { name }
      if (typeof rec.displayName === 'string') item.displayName = rec.displayName
      if (rec.tag !== undefined) item.tag = String(rec.tag ?? '')
      if (rec.visible !== undefined) item.visible = bool(rec.visible, true)
      if (rec.color !== undefined) item.color = String(rec.color ?? '')
      if (rec.borderColor !== undefined) item.borderColor = String(rec.borderColor ?? '')
      if (rec.value !== undefined && Number.isFinite(Number(rec.value))) item.value = Number(rec.value)
      if (rec.itemStyle && typeof rec.itemStyle === 'object' && !Array.isArray(rec.itemStyle)) item.itemStyle = { ...(rec.itemStyle as Record<string, unknown>) }
      if (rec.labelStyle && typeof rec.labelStyle === 'object' && !Array.isArray(rec.labelStyle)) item.labelStyle = { ...(rec.labelStyle as Record<string, unknown>) }
      if (Array.isArray(rec.children)) item.children = convert(rec.children)
      out.push(item)
    })
    return out
  }
  return convert(raw)
}

function buildItems(list: CirclePackRecord[], parent: CirclePackItemData | null, depth: number, path: number[], counter: { n: number }): CirclePackItemData[] {
  const result: CirclePackItemData[] = []
  list.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object' || raw.visible === false) return
    const childrenRaw = Array.isArray(raw.children) ? raw.children.map(asRecord) : []
    const index = counter.n
    counter.n += 1
    const node: CirclePackItemData = {
      id: `${path.join('-') || 'r'}-${idx}`,
      name: String(raw.name ?? raw.displayName ?? raw.label ?? idx + 1),
      displayName: String(raw.displayName ?? raw.name ?? raw.label ?? idx + 1),
      value: 0,
      ownValue: num(raw.value, 0),
      raw,
      children: [],
      depth,
      index,
      path: [...path, idx],
      parent,
      color: String(raw.color ?? asRecord(raw.itemStyle).color ?? ''),
      borderColor: String(raw.borderColor ?? asRecord(raw.itemStyle).borderColor ?? ''),
      visible: raw.visible !== false,
      x: 0,
      y: 0,
      r: 0,
      percent: 0,
      drawIndex: 0,
    }
    node.children = buildItems(childrenRaw, node, depth + 1, node.path, counter)
    node.value = node.children.length > 0
      ? node.children.reduce((sum, child) => sum + Math.max(0, child.value), 0)
      : Math.max(0, Number.isFinite(Number(raw.value)) ? Number(raw.value) : 0)
    result.push(node)
  })
  return result
}

export function getCirclePackItems(node: Node2D, _config?: CirclePackConfig): CirclePackItemData[] {
  const chartData = asRecord(node.chartData)
  let source: unknown = chartData.circlePackItems
  if (!Array.isArray(source) || source.length === 0) source = chartData.pieItems
  if (!Array.isArray(source) || source.length === 0) source = CIRCLE_PACK_DEFAULT_ITEMS
  const parsed = parseCirclePackItemsPayload(source) ?? parseCirclePackItemsPayload(CIRCLE_PACK_DEFAULT_ITEMS) ?? []
  const roots = buildItems(parsed, null, 0, [], { n: 0 })
  return roots
}

interface Packed { x: number; y: number; r: number }

function packLevel(weights: number[], R: number, gap: number): Packed[] | null {
  const n = weights.length
  if (n === 0) return []
  if (R <= 0) return null
  const safeWeights = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0.0001))
  const totalArea = safeWeights.reduce((s, w) => s + w, 0)
  const order = safeWeights.map((w, i) => ({ i, raw: Math.sqrt(w / totalArea) })).sort((a, b) => b.raw - a.raw)
  let scale = Math.max(1e-4, R * 0.92)
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const ordered = order.map((o) => ({ i: o.i, r: Math.max(0.2, o.raw * scale) }))
    const placed: Packed[] = []
    let ok = true
    for (const item of ordered) {
      const r = item.r
      let pos: { x: number; y: number } | null = null
      if (placed.length === 0) pos = { x: 0, y: 0 }
      else {
        const angles = 24
        outer: for (let pi = 0; pi < placed.length; pi += 1) {
          const p = placed[pi]!
          for (let ai = 0; ai < angles; ai += 1) {
            const ang = (ai / angles) * Math.PI * 2
            const dist = p.r + r + gap
            const cx = p.x + Math.cos(ang) * dist
            const cy = p.y + Math.sin(ang) * dist
            if (Math.hypot(cx, cy) + r > R + 0.01) continue
            let good = true
            for (let j = 0; j < placed.length; j += 1) {
              const q = placed[j]!
              if (Math.hypot(cx - q.x, cy - q.y) < q.r + r + gap - 0.01) { good = false; break }
            }
            if (good) { pos = { x: cx, y: cy }; break outer }
          }
        }
        if (!pos) {
          // Spiral fallback for tight packs
          for (let step = 1; step <= 80 && !pos; step += 1) {
            const dist = (step / 80) * R
            const count = Math.max(12, step * 2)
            for (let ai = 0; ai < count; ai += 1) {
              const ang = (ai / count) * Math.PI * 2 + step * 0.37
              const cx = Math.cos(ang) * dist
              const cy = Math.sin(ang) * dist
              if (Math.hypot(cx, cy) + r > R + 0.01) continue
              let good = true
              for (const q of placed) {
                if (Math.hypot(cx - q.x, cy - q.y) < q.r + r + gap - 0.01) { good = false; break }
              }
              if (good) { pos = { x: cx, y: cy }; break }
            }
          }
        }
      }
      if (!pos) { ok = false; break }
      placed.push({ x: pos.x, y: pos.y, r })
    }
    if (ok) {
      const result: Packed[] = new Array(n)
      ordered.forEach((o, k) => { result[o.i] = { ...placed[k]!, r: itemRadius(weights[o.i]!, totalArea, scale) } })
      return result
    }
    scale *= 0.92
  }
  // Last-resort uniform equal grid in a single row (never overlaps in practice for supported data)
  const radius = Math.max(0.5, R / Math.max(2, n * 2))
  return safeWeights.map((_, i) => ({ x: -R + radius + i * radius * 2, y: 0, r: radius }))
}

function itemRadius(weight: number, totalArea: number, scale: number): number {
  return Math.max(0.2, Math.sqrt((Number.isFinite(weight) && weight > 0 ? weight : 0.0001) / totalArea) * scale)
}

function layoutNodes(nodes: CirclePackItemData[], cx: number, cy: number, R: number, gap: number): void {
  if (nodes.length === 0) return
  const packed = packLevel(nodes.map((n) => n.value), R, gap) ?? []
  nodes.forEach((node, i) => {
    const p = packed[i]
    if (!p) return
    node.x = cx + p.x
    node.y = cy + p.y
    node.r = p.r
    if (node.children.length > 0) {
      layoutNodes(node.children, node.x, node.y, Math.max(0, node.r - gap), gap)
    }
  })
}

export function resolveCirclePackLayout(node: Node2D, config?: CirclePackConfig, rootsInput?: CirclePackItemData[], focusRoot?: CirclePackItemData | null): CirclePackLayout {
  const cfg = config ?? resolveCirclePackConfig(node.widgetConfig ?? {}, node)
  const items = rootsInput ?? getCirclePackItems(node, cfg)
  const roots = focusRoot ? [focusRoot] : items
  const total = roots.reduce((sum, root) => sum + Math.max(0, root.value), 0)
  const width = Math.max(0, node.width)
  const height = Math.max(0, node.height)
  const rect = { x: 0, y: 0, width, height }
  const cx = width / 2
  const cy = height / 2
  const R = Math.max(0, Math.min(width, height) / 2 - 2)
  layoutNodes(roots, cx, cy, R, cfg.gap)
  const flat: CirclePackItemData[] = []
  const queue: CirclePackItemData[] = [...roots]
  let drawIndex = 0
  while (queue.length > 0) {
    const item = queue.shift()!
    item.percent = total > 0 ? item.value / total : 0
    item.drawIndex = drawIndex
    drawIndex += 1
    flat.push(item)
    for (const child of item.children) queue.push(child)
  }
  return { rect, roots, flat, total }
}

export function getCirclePackLabel(item: CirclePackItemData): string {
  return item.displayName || item.name || ''
}

export function getCirclePackColor(config: CirclePackConfig, item: CirclePackItemData): string {
  const index = config.colorsByLevel ? item.depth : item.drawIndex
  const palette = config.colors.length > 0 ? config.colors : CIRCLE_PACK_DEFAULT_COLORS
  const own = item.color || asRecord(item.raw.itemStyle).color
  return String(own || palette[index % palette.length] || palette[0])
}

export function getCirclePackBorderColor(config: CirclePackConfig, item: CirclePackItemData): string {
  const index = config.colorsByLevel ? item.depth : item.drawIndex
  const palette = config.borderColors.length > 0 ? config.borderColors : CIRCLE_PACK_DEFAULT_BORDER_COLORS
  const own = item.borderColor
  return String(own || palette[index % palette.length] || palette[0])
}
