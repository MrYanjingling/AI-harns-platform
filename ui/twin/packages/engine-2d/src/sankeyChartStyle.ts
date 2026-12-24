import type { Node2D } from '@twin-studio/schema'

export type SankeyRecord = Record<string, any>
export interface SankeyNodeData {
  index: number
  name: string
  raw: SankeyRecord
  value: number
  depth: number
  x: number
  y: number
  dx: number
  dy: number
  color: unknown
  inLinks: SankeyLinkData[]
  outLinks: SankeyLinkData[]
  labelBox: { x: number; y: number; width: number; height: number }
}
export interface SankeyLinkData {
  index: number
  source: string
  target: string
  value: number
  raw: SankeyRecord
  sourceNode: SankeyNodeData
  targetNode: SankeyNodeData
  sy: number
  ty: number
  thickness: number
  color: string
}
export interface SankeyLayout {
  nodes: SankeyNodeData[]
  links: SankeyLinkData[]
  width: number
  height: number
  plot: { x: number; y: number; width: number; height: number }
  maxDepth: number
}

export const SANKEY_CHART_DEFAULT_COLORS = ['rgb(105,193,242)', 'rgb(66,117,255)', 'rgb(20,62,179)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(98,245,242)', 'rgb(104,212,143)', 'rgb(138,117,255)']
export const SANKEY_CHART_DEFAULT_NODES = ['市电', '光伏', '风电', '配电', '生产', '空调', '照明'].map((name) => ({ name }))
export const SANKEY_CHART_DEFAULT_LINKS = [
  { source: '市电', target: '配电', value: 60 },
  { source: '光伏', target: '配电', value: 25 },
  { source: '风电', target: '配电', value: 15 },
  { source: '配电', target: '生产', value: 55 },
  { source: '配电', target: '空调', value: 25 },
  { source: '配电', target: '照明', value: 20 },
]
export const DEFAULT_SANKEY_CONFIG = {
  themeClass: '',
  selectMode: 'none',
  cancelableWhenSingle: true,
  colors: SANKEY_CHART_DEFAULT_COLORS,
  links: SANKEY_CHART_DEFAULT_LINKS,
  title: '',
  draggable: true,
  flowAnimateEnable: false,
  flowAnimateDuration: 5000,
  loading: false,
  loadingStyle: { image: 'drawing.loading', width: 64, height: 64, background: 'rgba(28,37,48,0.80)' },
  transition: { enabled: true, duration: 500, frames: undefined, easing: '' },
  valueOption: { accessKey: '', accessType: 'a', getValue: '' },
  itemStyle: { borderWidth: 0, borderColor: '', borderPattern: [], borderDashOffset: 0, borderCap: 'butt', borderJoin: 'miter', shadowBlur: 0, shadowColor: '', shadowOffsetX: 0, shadowOffsetY: 0, cornerRadius: 0, color: '', draw: '' },
  labelStyle: { visible: true, position: 'right', distance: 5, rotate: 0, color: 'rgb(255,255,255)', font: '14px sans-serif, Arial', overflow: 'clip', ellipsis: '...', borderWidth: 0, borderDashOffset: 0, cornerRadius: 0, shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3, titleFont: '24px sans-serif', titleColor: 'rgb(255,255,255)', titleLineHeight: 60, titleAlign: 'left' },
  lineStyle: { color: 'rgb(255,255,255)', colorType: 'sourceToTarget', opacity: 0.4, curveness: 0.5 },
  flowLabelStyle: { color: 'rgb(255,255,255)', font: '14px sans-serif, Arial', formatter: '{c}', getFormatter: '' },
  flowParticleStyle: { color: 'rgb(255,255,255)', size: 3, opacity: 0.8, density: 1 },
  hoverStyle: { focus: 'adjacency', blurOpacity: 0.2, lineOpacity: 0.8, cursor: 'pointer' },
  selectStyle: { focus: 'adjacency', blurOpacity: 0.2, lineOpacity: 0.8, cursor: 'pointer' },
  levelsStyle: [],
  padding: [0.1, 0.1, 0.1, 0.1],
  vertical: false,
  dataWidth: 20,
  dataGap: 8,
  dataEdgeGap: 0,
  dataAlign: 'justify',
  toolTipEnabled: true,
  toolTipFormatter: '',
  getToolTipFormatter: '',
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  handleEvent: '',
}
export type SankeyChartConfig = typeof DEFAULT_SANKEY_CONFIG & SankeyRecord

function asRecord(v: unknown): SankeyRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as SankeyRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function num(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }
function bool(v: unknown, fallback: boolean): boolean { return typeof v === 'boolean' ? v : fallback }
function cloneValue<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    if (value === undefined || value === null) continue
    const text = String(value)
    if (text.length > 0) return text
  }
  return ''
}
function cloneColor(v: unknown, fallback: string): unknown {
  if (Array.isArray(v)) return cloneValue(v)
  return typeof v === 'string' && v.length > 0 ? v : fallback
}

export function resolveSankeyChartConfig(widgetConfig: Record<string, any> | undefined, node?: Node2D): SankeyChartConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.sankeyConfig)
  const d = DEFAULT_SANKEY_CONFIG
  return {
    ...clone(d),
    ...raw,
    colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? raw.colors.map((c: unknown) => cloneColor(c, '#69c1f2')) : [...SANKEY_CHART_DEFAULT_COLORS],
    links: Array.isArray(raw.links)
      ? raw.links.map((l: unknown) => ({ ...asRecord(l) }))
      : Array.isArray(node?.chartData?.sankeyLinks)
        ? node!.chartData!.sankeyLinks.map((l: unknown) => ({ ...asRecord(l) }))
        : clone(SANKEY_CHART_DEFAULT_LINKS),
    selectMode: ['none', 'single', 'multiple'].includes(String(raw.selectMode)) ? String(raw.selectMode) : 'none',
    cancelableWhenSingle: bool(raw.cancelableWhenSingle, true),
    draggable: bool(raw.draggable, true),
    flowAnimateEnable: bool(raw.flowAnimateEnable, false),
    flowAnimateDuration: Math.max(0, num(raw.flowAnimateDuration, 5000)),
    loading: bool(raw.loading, false),
    loadingStyle: { ...clone(d.loadingStyle), ...asRecord(raw.loadingStyle) },
    transition: { ...clone(d.transition), ...asRecord(raw.transition) },
    valueOption: { ...clone(d.valueOption), ...asRecord(raw.valueOption) },
    itemStyle: { ...clone(d.itemStyle), ...asRecord(raw.itemStyle) },
    labelStyle: { ...clone(d.labelStyle), ...asRecord(raw.labelStyle) },
    lineStyle: { ...clone(d.lineStyle), ...asRecord(raw.lineStyle) },
    flowLabelStyle: { ...clone(d.flowLabelStyle), ...asRecord(raw.flowLabelStyle) },
    flowParticleStyle: { ...clone(d.flowParticleStyle), ...asRecord(raw.flowParticleStyle) },
    hoverStyle: { ...clone(d.hoverStyle), ...asRecord(raw.hoverStyle) },
    selectStyle: { ...clone(d.selectStyle), ...asRecord(raw.selectStyle) },
    levelsStyle: Array.isArray(raw.levelsStyle) ? raw.levelsStyle : [],
    padding: Array.isArray(raw.padding) ? raw.padding : clone(d.padding),
    vertical: bool(raw.vertical, false),
    dataWidth: Math.max(1, num(raw.dataWidth, 20)),
    dataGap: Math.max(0, num(raw.dataGap, 8)),
    dataEdgeGap: Math.max(0, num(raw.dataEdgeGap, 0)),
    dataAlign: ['justify', 'left', 'right', 'none'].includes(String(raw.dataAlign)) ? String(raw.dataAlign) : 'justify',
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipFormatter: raw.toolTipFormatter === undefined || raw.toolTipFormatter === null ? '' : String(raw.toolTipFormatter),
    getToolTipFormatter: String(raw.getToolTipFormatter ?? ''),
    toolTipImage: String(raw.toolTipImage ?? ''),
    getToolTipSize: String(raw.getToolTipSize ?? ''),
    getToolTipAttr: String(raw.getToolTipAttr ?? ''),
    handleEvent: String(raw.handleEvent ?? ''),
    title: raw.title === undefined || raw.title === null ? '' : String(raw.title),
  } as unknown as SankeyChartConfig
}

export function parseSankeyNodesPayload(input: unknown): Array<Record<string, unknown>> | null {
  let raw: unknown = input
  if (typeof raw === 'string') { const t = raw.trim(); if (t.startsWith('[') || t.startsWith('{')) { try { raw = JSON.parse(t) } catch { raw = input } } }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) { const o = raw as Record<string, unknown>; if (o.sankeyNodes !== undefined) raw = o.sankeyNodes; else if (o.nodes !== undefined) raw = o.nodes; else if (o.dataModel !== undefined) raw = o.dataModel; else if (o.name !== undefined || o.displayName !== undefined || o.id !== undefined || o.tag !== undefined || o.label !== undefined || o.title !== undefined) raw = [raw] }
  if (!Array.isArray(raw)) return null
  return raw.map((entry, idx) => {
    if (typeof entry === 'string' || typeof entry === 'number') return { name: String(entry) }
    const r = asRecord(entry)
    const item: Record<string, unknown> = { ...cloneValue(r) }
    item.name = String(firstNonEmpty(r.name, r.displayName, r.label, r.title) || `node${idx + 1}`)
    if (r.id !== undefined && r.id !== null) item.id = String(r.id)
    if (r.tag !== undefined && r.tag !== null) item.tag = String(r.tag)
    if (r.displayName !== undefined && r.displayName !== null) item.displayName = String(r.displayName)
    if (r.label !== undefined && r.label !== null) item.label = String(r.label)
    if (r.title !== undefined && r.title !== null) item.title = String(r.title)
    if (r.value !== undefined && r.value !== null && r.value !== '' && Number.isFinite(Number(r.value))) item.value = Number(r.value)
    if (r.depth !== undefined && r.depth !== null && r.depth !== '' && Number.isFinite(Number(r.depth))) item.depth = Number(r.depth)
    if (r.visible !== undefined) item.visible = r.visible !== false
    if (r.itemStyle !== undefined) item.itemStyle = { ...asRecord(r.itemStyle) }
    if (r.labelStyle !== undefined) item.labelStyle = { ...asRecord(r.labelStyle) }
    if (r.lineStyle !== undefined) item.lineStyle = { ...asRecord(r.lineStyle) }
    if (r.hoverStyle !== undefined) item.hoverStyle = { ...asRecord(r.hoverStyle) }
    if (r.selectStyle !== undefined) item.selectStyle = { ...asRecord(r.selectStyle) }
    if (r.offset !== undefined) item.offset = { ...asRecord(r.offset) }
    return item
  })
}
export function parseSankeyLinksPayload(input: unknown): Array<Record<string, unknown>> | null {
  let raw: unknown = input
  if (typeof raw === 'string') { const t = raw.trim(); if (t.startsWith('[') || t.startsWith('{')) { try { raw = JSON.parse(t) } catch { raw = input } } }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) { const o = raw as Record<string, unknown>; if (o.sankeyLinks !== undefined) raw = o.sankeyLinks; else if (o.links !== undefined) raw = o.links; else if (o.source !== undefined || o.target !== undefined) raw = [raw] }
  if (!Array.isArray(raw)) return null
  return raw.map((entry) => {
    const r = asRecord(entry)
    const item: Record<string, unknown> = { ...cloneValue(r) }
    item.source = String(r.source ?? '')
    item.target = String(r.target ?? '')
    item.value = Number.isFinite(Number(r.value)) ? Number(r.value) : 0
    if (r.name !== undefined && r.name !== null) item.name = String(r.name)
    if (r.disabled !== undefined) item.disabled = Boolean(r.disabled)
    if (r.lineStyle !== undefined) item.lineStyle = { ...asRecord(r.lineStyle) }
    if (r.labelStyle !== undefined) item.labelStyle = { ...asRecord(r.labelStyle) }
    if (r.hoverStyle !== undefined) item.hoverStyle = { ...asRecord(r.hoverStyle) }
    if (r.selectStyle !== undefined) item.selectStyle = { ...asRecord(r.selectStyle) }
    if (r.visible !== undefined) item.visible = r.visible !== false
    return item
  })
}
export function parseSankeyGraphPayload(input: unknown): { nodes?: Array<Record<string, unknown>>; links?: Array<Record<string, unknown>> } | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const t = raw.trim()
    if (t.startsWith('[') || t.startsWith('{')) {
      try { raw = JSON.parse(t) } catch { raw = input }
    }
  }
  if (Array.isArray(raw)) {
    if (raw.length === 0) return { links: [] }
    const nodesRaw: unknown[] = []
    const linksRaw: unknown[] = []
    for (const entry of raw) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry) && ('source' in (entry as Record<string, unknown>) || 'target' in (entry as Record<string, unknown>))) {
        linksRaw.push(entry)
      } else {
        nodesRaw.push(entry)
      }
    }
    const nodes = nodesRaw.length > 0 ? parseSankeyNodesPayload(nodesRaw) ?? undefined : undefined
    const links = linksRaw.length > 0 ? parseSankeyLinksPayload(linksRaw) ?? undefined : undefined
    if (!nodes && !links) return null
    return { ...(nodes ? { nodes } : {}), ...(links ? { links } : {}) }
  }
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const nodesRaw = obj.nodes ?? obj.sankeyNodes ?? obj.dataModel ?? obj.datas
  const linksRaw = obj.links ?? obj.sankeyLinks ?? obj.edges
  const nodes = nodesRaw !== undefined ? parseSankeyNodesPayload(nodesRaw) ?? undefined : undefined
  const links = linksRaw !== undefined ? parseSankeyLinksPayload(linksRaw) ?? undefined : undefined
  if (!nodes && !links) {
    if ('source' in obj || 'target' in obj) {
      const link = parseSankeyLinksPayload([obj])
      return link ? { links: link } : null
    }
    if ('name' in obj || 'displayName' in obj) {
      const node = parseSankeyNodesPayload([obj])
      return node ? { nodes: node } : null
    }
    return null
  }
  return { ...(nodes ? { nodes } : {}), ...(links ? { links } : {}) }
}

const SANKEY_NODE_STYLE_KEYS = ['itemStyle', 'labelStyle', 'offset', 'lineStyle', 'hoverStyle', 'selectStyle'] as const
const SANKEY_LINK_STYLE_KEYS = ['lineStyle', 'labelStyle', 'hoverStyle', 'selectStyle'] as const
const SANKEY_IDENTITY_KEYS = ['id', 'tag', 'name', 'displayName', 'label', 'title'] as const

export function mergeSankeyBindingData(node: Node2D, input: unknown): { nodes?: Array<Record<string, unknown>>; links?: Array<Record<string, unknown>> } | null {
  const payload = parseSankeyGraphPayload(input)
  if (!payload) return null
  const out: { nodes?: Array<Record<string, unknown>>; links?: Array<Record<string, unknown>> } = {}
  const existingNodes = Array.isArray(asRecord(node.chartData).sankeyNodes)
    ? parseSankeyNodesPayload(asRecord(node.chartData).sankeyNodes) ?? []
    : getSankeyNodes(node).map((entry) => ({ ...entry }))
  const rawConfig = asRecord(asRecord(node.widgetConfig).sankeyConfig)
  const existingLinks = Array.isArray(rawConfig.links)
    ? parseSankeyLinksPayload(rawConfig.links) ?? []
    : parseSankeyLinksPayload(asRecord(node.chartData).sankeyLinks) ?? []

  if (payload.nodes) {
    const template = existingNodes[0]
    const used = new Set<number>()
    const mergedNodes: Array<Record<string, unknown>> = []
    payload.nodes.forEach((entry, index) => {
      const incomingValues = new Set<string>()
      for (const key of SANKEY_IDENTITY_KEYS) {
        const value = firstNonEmpty(entry[key]).trim()
        if (value) incomingValues.add(value)
      }
      const incomingName = firstNonEmpty(entry.name, entry.displayName, entry.label, entry.title).trim()
      if (incomingName) incomingValues.add(incomingName)
      let staticIdx = -1
      if (incomingValues.size > 0) {
        staticIdx = existingNodes.findIndex((item, i) => {
          if (used.has(i)) return false
          for (const key of SANKEY_IDENTITY_KEYS) {
            const value = firstNonEmpty(item?.[key]).trim()
            if (value && incomingValues.has(value)) return true
          }
          return false
        })
      }
      if (staticIdx < 0 && index < existingNodes.length && !used.has(index)) staticIdx = index
      const staticItem = staticIdx >= 0 ? existingNodes[staticIdx] : undefined
      if (staticIdx >= 0) used.add(staticIdx)
      const base: Record<string, unknown> = staticItem
        ? cloneValue(staticItem)
        : { name: incomingName || `node${index + 1}` }
      if (!staticItem && template) {
        for (const key of SANKEY_NODE_STYLE_KEYS) {
          if (base[key] === undefined && template[key] !== undefined) base[key] = cloneValue(template[key])
        }
      }
      if (incomingName && !(staticItem && incomingName === `node${index + 1}`)) base.name = incomingName
      if (entry.displayName !== undefined && entry.displayName !== null) base.displayName = String(entry.displayName)
      if (entry.id !== undefined && entry.id !== null && entry.id !== '') base.id = String(entry.id)
      if (entry.tag !== undefined && entry.tag !== null) base.tag = String(entry.tag)
      if (entry.value !== undefined && entry.value !== null && entry.value !== '' && Number.isFinite(Number(entry.value))) base.value = Number(entry.value)
      if (entry.depth !== undefined && entry.depth !== null && entry.depth !== '' && Number.isFinite(Number(entry.depth))) base.depth = Number(entry.depth)
      for (const key of SANKEY_NODE_STYLE_KEYS) {
        if (staticItem && staticItem[key] !== undefined) base[key] = cloneValue(staticItem[key])
        else if (staticItem) delete base[key]
      }
      mergedNodes.push(base)
    })
    out.nodes = mergedNodes
  }

  if (payload.links) {
    const template = existingLinks[0]
    const used = new Set<number>()
    const mergedLinks: Array<Record<string, unknown>> = []
    payload.links.forEach((entry, index) => {
      const source = String(entry.source ?? '').trim()
      const target = String(entry.target ?? '').trim()
      let staticIdx = existingLinks.findIndex((item, i) => !used.has(i) && String(item.source ?? '').trim() === source && String(item.target ?? '').trim() === target)
      if (staticIdx < 0 && index < existingLinks.length && !used.has(index)) staticIdx = index
      const staticItem = staticIdx >= 0 ? existingLinks[staticIdx] : undefined
      if (staticIdx >= 0) used.add(staticIdx)
      const base: Record<string, unknown> = staticItem ? { ...staticItem } : { source, target, value: 0 }
      if (!staticItem && template) {
        for (const key of SANKEY_LINK_STYLE_KEYS) {
          if (base[key] === undefined && template[key] !== undefined) base[key] = cloneValue(template[key])
        }
      }
      base.source = source
      base.target = target
      const valueRaw = entry.value ?? entry.count
      if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) base.value = Math.max(0, Number(valueRaw))
      else if (!staticItem) base.value = 0
      if (entry.name !== undefined && entry.name !== null) base.name = String(entry.name)
      if (entry.disabled !== undefined) base.disabled = Boolean(entry.disabled)
      for (const key of SANKEY_LINK_STYLE_KEYS) {
        if (entry[key] !== undefined && entry[key] !== null) base[key] = cloneValue(entry[key])
        else if (staticItem && staticItem[key] !== undefined) base[key] = cloneValue(staticItem[key])
        else if (staticItem) delete base[key]
      }
      mergedLinks.push(base)
    })
    out.links = mergedLinks
    if (!payload.nodes) {
      const template = existingNodes[0]
      const usedNodes = new Set<number>()
      const seen = new Set<string>()
      const derivedNodes: Array<Record<string, unknown>> = []
      for (const link of mergedLinks) {
        for (const endpoint of [link.source, link.target]) {
          const name = String(endpoint ?? '').trim()
          if (!name || seen.has(name)) continue
          seen.add(name)
          const staticIdx = existingNodes.findIndex((item, i) => {
            if (usedNodes.has(i)) return false
            for (const key of SANKEY_IDENTITY_KEYS) {
              if (firstNonEmpty(item?.[key]).trim() === name) return true
            }
            return false
          })
          const staticItem = staticIdx >= 0 ? existingNodes[staticIdx] : undefined
          if (staticIdx >= 0) usedNodes.add(staticIdx)
          const base: Record<string, unknown> = staticItem ? cloneValue(staticItem) : { name }
          if (!staticItem && template) {
            for (const key of SANKEY_NODE_STYLE_KEYS) {
              if (base[key] === undefined && template[key] !== undefined) base[key] = cloneValue(template[key])
            }
          }
          base.name = name
          derivedNodes.push(base)
        }
      }
      out.nodes = derivedNodes
    }
  }
  return out.nodes || out.links ? out : null
}

export function getSankeyNodes(node: Node2D): Array<Record<string, unknown>> {
  const parsed = parseSankeyNodesPayload(asRecord(node.chartData).sankeyNodes)
  return parsed && parsed.length > 0 ? parsed : clone(SANKEY_CHART_DEFAULT_NODES)
}
export function getSankeyLinks(node: Node2D, config?: SankeyChartConfig): Array<Record<string, unknown>> {
  if (config && Array.isArray(config.links)) {
    const parsed = parseSankeyLinksPayload(config.links)
    if (parsed) return parsed
  }
  const parsed = parseSankeyLinksPayload(asRecord(node.chartData).sankeyLinks)
  return parsed && parsed.length > 0 ? parsed : clone(SANKEY_CHART_DEFAULT_LINKS)
}

export function resolveSankeyLayout(node: Node2D, config: SankeyChartConfig, offsets: Record<string, { x?: number; y?: number }> = {}): SankeyLayout {
  const width = Math.max(0, node.width), height = Math.max(0, node.height)
  const padRaw = config.padding
  const parsePad = (v: unknown, size: number) => { const n = num(v, 0); return Math.abs(n) <= 1 ? n * size : n }
  const pT = parsePad(Array.isArray(padRaw) ? padRaw[0] : 0.1, height)
  const pR = parsePad(Array.isArray(padRaw) ? padRaw[1] : 0.1, width)
  const pB = parsePad(Array.isArray(padRaw) ? padRaw[2] : 0.1, height)
  const pL = parsePad(Array.isArray(padRaw) ? padRaw[3] : 0.1, width)
  const plot = { x: pL, y: pT, width: Math.max(0, width - pL - pR), height: Math.max(0, height - pT - pB) }
  const rawNodes = getSankeyNodes(node)
  const rawLinks = getSankeyLinks(node, config)
  const vertical = config.vertical
  const nodeMap = new Map<string, SankeyNodeData>()
  const nodes: SankeyNodeData[] = []
  rawNodes.forEach((raw, index) => {
    const name = firstNonEmpty(raw.name, raw.displayName) || String(index + 1)
    if (raw.visible === false) return
    const itemStyle = asRecord(raw.itemStyle)
    const node: SankeyNodeData = {
      index, name, raw, value: 0, depth: 0, x: 0, y: 0, dx: 0, dy: 0,
      color: itemStyle.color || config.colors[index % Math.max(1, config.colors.length)] || '#69c1f2',
      inLinks: [], outLinks: [], labelBox: { x: 0, y: 0, width: 0, height: 0 },
    }
    nodes.push(node); nodeMap.set(name, node)
  })
  const links: SankeyLinkData[] = []
  rawLinks.forEach((raw, index) => {
    if (raw.visible === false) return
    const sourceName = String(raw.source ?? '').trim()
    const targetName = String(raw.target ?? '').trim()
    if (!sourceName || !targetName) return
    const source = nodeMap.get(sourceName)
    const target = nodeMap.get(targetName)
    if (!source || !target || source === target) return
    const value = Math.max(0, num(raw.value, 0))
    const link: SankeyLinkData = { index, source: source.name, target: target.name, value, raw, sourceNode: source, targetNode: target, sy: 0, ty: 0, thickness: 0, color: config.lineStyle.color }
    source.outLinks.push(link); target.inLinks.push(link); links.push(link)
  })
  // node values = max(sum in, sum out, own value if leaf)
  nodes.forEach((n) => {
    const inSum = n.inLinks.reduce((s, l) => s + l.value, 0)
    const outSum = n.outLinks.reduce((s, l) => s + l.value, 0)
    const own = Number.isFinite(Number(asRecord(n.raw).value)) ? Number(asRecord(n.raw).value) : 0
    n.value = Math.max(inSum, outSum, own)
  })
  // topological depth
  const remaining = new Map(nodes.map((n) => [n.name, n.inLinks.filter((l) => l.sourceNode !== n).length]))
  const queue = nodes.filter((n) => (remaining.get(n.name) ?? 0) === 0)
  let depth = 0
  const visited = new Set<string>()
  while (queue.length > 0) {
    const layer = queue.splice(0)
    for (const n of layer) {
      visited.add(n.name)
      const rawDepth = asRecord(n.raw).depth
      n.depth = Number.isFinite(Number(rawDepth)) ? Number(rawDepth) : depth
      for (const l of n.outLinks) {
        const t = l.targetNode
        const rem = (remaining.get(t.name) ?? 1) - 1
        remaining.set(t.name, rem)
        if (rem === 0) queue.push(t)
      }
    }
    depth += 1
  }
  nodes.forEach((n) => { if (!visited.has(n.name)) n.depth = 0 })
  const maxDepth = Math.max(0, ...nodes.map((n) => n.depth))
  if (config.dataAlign === 'justify') nodes.forEach((n) => { if (n.outLinks.length === 0) n.depth = maxDepth })
  else if (config.dataAlign === 'right') nodes.forEach((n) => { n.depth = Math.max(0, maxDepth - n.depth) })
  const columns = new Map<number, SankeyNodeData[]>()
  nodes.forEach((n) => { const list = columns.get(n.depth) ?? []; list.push(n); columns.set(n.depth, list) })
  const spanX = vertical ? plot.height : plot.width
  const spanY = vertical ? plot.width : plot.height
  const thickAxis = config.dataWidth
  const depthSpan = Math.max(0, spanX - thickAxis)
  const depthStep = maxDepth > 0 ? depthSpan / maxDepth : 0
  let minScale = Number.POSITIVE_INFINITY
  for (const list of columns.values()) {
    const totalValue = list.reduce((s, n) => s + (n.value || 1), 0)
    const available = spanY - Math.max(0, list.length - 1) * config.dataGap
    const scale = available / Math.max(1, totalValue)
    if (scale < minScale) minScale = scale
  }
  if (!Number.isFinite(minScale)) minScale = 1
  const scale = Math.max(0, minScale)
  for (const [d, list] of Array.from(columns.entries()).sort((a, b) => a[0] - b[0])) {
    const totalLen = list.reduce((sum, n) => sum + Math.max(1, (n.value || 1) * scale), 0) + Math.max(0, list.length - 1) * config.dataGap
    const start = (vertical ? plot.x : plot.y) + Math.max(0, (spanY - totalLen) / 2)
    let cursor = start
    for (const n of list) {
      const len = Math.max(1, (n.value || 1) * scale)
      if (vertical) { n.x = cursor; n.y = plot.y + d * depthStep; n.dx = len; n.dy = thickAxis }
      else { n.x = plot.x + d * depthStep; n.y = cursor; n.dx = thickAxis; n.dy = len }
      cursor += len + config.dataGap
    }
  }
  for (const n of nodes) {
    const rawOffset = asRecord(n.raw.offset)
    const dragOffset = offsets[n.name] ?? {}
    n.x += num(rawOffset.x, 0) + num(dragOffset.x, 0)
    n.y += num(rawOffset.y, 0) + num(dragOffset.y, 0)
  }
  // port positions
  const linkScale = scale
  for (const n of nodes) {
    n.outLinks.sort((a, b) => (vertical ? a.targetNode.x - b.targetNode.x : a.targetNode.y - b.targetNode.y))
    n.inLinks.sort((a, b) => (vertical ? a.sourceNode.x - b.sourceNode.x : a.sourceNode.y - b.sourceNode.y))
    let inCursor = 0
    for (const l of n.inLinks) {
      l.thickness = Math.max(0.5, l.value * linkScale)
      l.ty = inCursor; inCursor += l.thickness
    }
    let outCursor = 0
    for (const l of n.outLinks) {
      l.thickness = Math.max(0.5, l.value * linkScale)
      l.sy = outCursor; outCursor += l.thickness
    }
  }
  return { nodes, links, width, height, plot, maxDepth }
}
