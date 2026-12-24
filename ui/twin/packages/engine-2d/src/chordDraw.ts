import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  chordNodeLabel,
  getChordLinks,
  getChordNodes,
  resolveChordNodeValue,
  type ChordConfig,
  type ChordLinkItem,
  type ChordNodeItem,
  type ChordRecord,
} from './chordStyle'

export type ChordImageMap = Record<string, HTMLImageElement | null>

export interface ChordNodeLayout {
  key: string
  dataIndex: number
  label: string
  data: ChordNodeItem
  layout: {
    value: number
    angle: number
    startAngle: number
    endAngle: number
    cx: number
    cy: number
    r0: number
    r: number
  }
  edges: ChordEdgeLayout[]
  outEdges: ChordEdgeLayout[]
  inEdges: ChordEdgeLayout[]
}

export interface ChordEdgeLayout {
  key: string
  dataIndex: number
  sourceKey: string
  targetKey: string
  source: string
  target: string
  value: number
  minValue?: number
  node1: ChordNodeLayout
  node2: ChordNodeLayout
  lineStyle?: ChordRecord
  hoverLineStyle?: ChordRecord
  disabled?: boolean
  layout: {
    angles: [number, number, number, number]
    cx: number
    cy: number
    r0: number
  }
}

export interface ChordHit {
  type: 'data'
  node: ChordNodeLayout
}

export interface ChordEdgeHit {
  type: 'edge'
  edge: ChordEdgeLayout
}

export type ChordAnyHit = ChordHit | ChordEdgeHit

export interface ChordLayout {
  rect: { x: number; y: number; width: number; height: number }
  center: { x: number; y: number }
  radius: number
  outerRadius: number
  dataWidth: number
  startAngle: number
  gapAngle: number
  nodes: ChordNodeLayout[]
  edges: ChordEdgeLayout[]
  nodeMap: Map<string, ChordNodeLayout>
}

export interface ChordDrawOptions {
  progress?: number
  hovered?: ChordAnyHit | null
}

function asRecord(v: unknown): ChordRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as ChordRecord) : {}
}

function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function rel(value: number, dimension: number): number {
  return Math.abs(value) <= 1 ? value * dimension : value
}

function parseFont(font: string): { fontSize: number; fontFamily: string; fontWeight: string; fontStyle: string } {
  const raw = (font || '14px arial, sans-serif').trim()
  let rest = raw
  let fontWeight = 'normal'
  let fontStyle = 'normal'
  if (/^italic\s+/i.test(rest)) {
    fontStyle = 'italic'
    rest = rest.replace(/^italic\s+/i, '')
  }
  if (/^bold\s+/i.test(rest)) {
    fontWeight = 'bold'
    rest = rest.replace(/^bold\s+/i, '')
  }
  const m = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(rest)
  return {
    fontSize: m ? Math.max(1, Number(m[1]) || 14) : 14,
    fontFamily: m ? m[2]!.trim() : rest || 'arial, sans-serif',
    fontWeight,
    fontStyle,
  }
}

function fontString(font: string): string {
  const f = parseFont(font)
  const prefix = [f.fontStyle === 'italic' ? 'italic' : '', f.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ')
  return `${prefix ? `${prefix} ` : ''}${f.fontSize}px ${f.fontFamily}`
}

function gradientPackToCss(pack: unknown[]): string | null {
  const kind = pack[0]
  if (kind === 'linear') {
    const x1 = num(pack[1], 0)
    const y1 = num(pack[2], 0)
    const x2 = num(pack[3], 0)
    const y2 = num(pack[4], 0)
    let deg = (Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI
    if (deg < 0) deg += 360
    const stops: string[] = []
    for (let i = 5; i + 1 < pack.length; i += 2) {
      stops.push(`${String(pack[i + 1] ?? '#69c1f2')} ${Math.round(num(pack[i], 0) * 1000) / 10}%`)
    }
    return stops.length > 0 ? `linear-gradient(${Math.round(deg)}deg, ${stops.join(', ')})` : null
  }
  if (kind === 'radial') {
    const cx = Math.round(num(pack[1], 0.5) * 10000) / 100
    const cy = Math.round(num(pack[2], 0.5) * 10000) / 100
    const stops: string[] = []
    for (let i = 4; i + 1 < pack.length; i += 2) {
      stops.push(`${String(pack[i + 1] ?? '#69c1f2')} ${Math.round(num(pack[i], 0) * 1000) / 10}%`)
    }
    return stops.length > 0 ? `radial-gradient(circle at ${cx}% ${cy}%, ${stops.join(', ')})` : null
  }
  return null
}

export function chordColorToCss(value: unknown, fallback = '#69c1f2'): string {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (Array.isArray(value)) {
    const css = gradientPackToCss(value)
    if (css) return css
  }
  return fallback
}

function paintChord(
  ctx: CanvasRenderingContext2D,
  value: unknown,
  rect: { x: number; y: number; width: number; height: number },
  fallback: string,
): string | CanvasGradient {
  let raw = fallback
  if (typeof value === 'string' && value.trim()) raw = value.trim()
  else if (Array.isArray(value)) {
    const css = gradientPackToCss(value)
    if (css) raw = css
  }
  if (!/^(linear-gradient|radial-gradient)\(/i.test(raw)) return raw
  const paint = parsePaint(raw, fallback)
  if (paint.type === 'color') return paint.color
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * Math.max(1, rect.width) + Math.abs(dy) * Math.max(1, rect.height)) / 2
    const cx = rect.x + rect.width / 2
    const cy = rect.y + rect.height / 2
    const grad = ctx.createLinearGradient(cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len)
    for (const stop of paint.stops) grad.addColorStop(clamp(stop.position / 100, 0, 1), stop.color)
    return grad
  }
  const grad = ctx.createRadialGradient(
    rect.x + (rect.width * paint.cx) / 100,
    rect.y + (rect.height * paint.cy) / 100,
    0,
    rect.x + rect.width / 2,
    rect.y + rect.height / 2,
    Math.max(rect.width, rect.height) * 0.75,
  )
  for (const stop of paint.stops) grad.addColorStop(clamp(stop.position / 100, 0, 1), stop.color)
  return grad
}

function mergeStyles(...styles: Array<ChordRecord | undefined>): ChordRecord {
  const out: ChordRecord = {}
  for (const style of styles) {
    if (!style) continue
    for (const [key, value] of Object.entries(style)) {
      if (value !== undefined) out[key] = value
    }
  }
  return out
}

function normalizeVector(x: number, y: number): { x: number; y: number } {
  const len = Math.hypot(x, y)
  if (len <= 1e-9) return { x: 0, y: 0 }
  return { x: x / len, y: y / len }
}

function rotateVector(v: { x: number; y: number }, angle: number): { x: number; y: number } {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }
}

export function resolveChordLayout(node: Node2D, config: ChordConfig): ChordLayout {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const view = { width, height, id: node.id, name: node.name }
  const nodeItems = getChordNodes(node)
  const linkItems = getChordLinks(node, config)
  const rawNodeMap = new Map<string, ChordNodeItem>()
  for (const item of nodeItems) rawNodeMap.set(chordNodeLabel(item), item)

  const nodes: ChordNodeLayout[] = []
  const nodeMap = new Map<string, ChordNodeLayout>()
  const ensureNode = (label: string, data: ChordNodeItem): ChordNodeLayout => {
    const existing = nodeMap.get(label)
    if (existing) return existing
    const item: ChordNodeLayout = {
      key: label,
      dataIndex: nodes.length,
      label,
      data,
      layout: { value: 0, angle: 0, startAngle: 0, endAngle: 0, cx: 0, cy: 0, r0: 0, r: 0 },
      edges: [],
      outEdges: [],
      inEdges: [],
    }
    nodes.push(item)
    nodeMap.set(label, item)
    return item
  }

  const edgeEntries: Array<{ source: string; target: string; value: number; minValue?: number }> = []
  const mergedMap = new Map<string, { source: string; target: string; value: number; minValue?: number }>()
  for (const link of linkItems) {
    const source = String(link.source ?? '').trim()
    const target = String(link.target ?? '').trim()
    if (!source || !target) continue
    const sourceData = rawNodeMap.get(source)
    const targetData = rawNodeMap.get(target)
    if (!sourceData || !targetData) continue
    ensureNode(source, sourceData)
    ensureNode(target, targetData)
    const value = Math.max(0, num(link.value, 0))
    if (config.linkMerge) {
      const reverseKey = `${target}\u0000${source}`
      const existing = mergedMap.get(reverseKey)
      if (existing) {
        if (existing.value >= value) existing.minValue = value
        else {
          mergedMap.delete(reverseKey)
          mergedMap.set(`${source}\u0000${target}`, { source, target, value, minValue: existing.value })
        }
      } else {
        mergedMap.set(`${source}\u0000${target}`, { source, target, value })
      }
    } else {
      edgeEntries.push({ source, target, value })
    }
  }
  if (config.linkMerge) edgeEntries.push(...mergedMap.values())

  const edges: ChordEdgeLayout[] = []
  edgeEntries.forEach((entry, index) => {
    const node1 = nodeMap.get(entry.source)
    const node2 = nodeMap.get(entry.target)
    if (!node1 || !node2) return
    const rawLink: ChordLinkItem | undefined = linkItems.find((link) => link.source === entry.source && link.target === entry.target)
    const edge: ChordEdgeLayout = {
      key: `${entry.source}->${entry.target}:${index}`,
      dataIndex: index,
      sourceKey: entry.source,
      targetKey: entry.target,
      source: entry.source,
      target: entry.target,
      value: entry.value,
      ...(entry.minValue !== undefined ? { minValue: entry.minValue } : {}),
      node1,
      node2,
      lineStyle: rawLink?.lineStyle,
      hoverLineStyle: rawLink?.hoverStyle && typeof rawLink.hoverStyle === 'object' ? asRecord(asRecord(rawLink.hoverStyle).lineStyle) : undefined,
      disabled: rawLink?.disabled === true,
      layout: { angles: [0, 0, 0, 0], cx: 0, cy: 0, r0: 0 },
    }
    node1.edges.push(edge)
    node1.outEdges.push(edge)
    node2.edges.push(edge)
    node2.inEdges.push(edge)
    edges.push(edge)
  })

  for (const item of nodes) {
    const outSum = item.outEdges.reduce((sum, edge) => sum + edge.value, 0)
    const inSum = item.inEdges.reduce((sum, edge) => sum + (edge.minValue !== undefined ? edge.minValue : edge.value), 0)
    const nodeValue = resolveChordNodeValue(item.data, config.valueOption, node, view) ?? 0
    item.layout.value = Math.max(outSum + inSum, nodeValue, 0)
    item.layout.r0 = 0
  }

  const cx = rel(config.centerX, width)
  const cy = rel(config.centerY, height)
  const radius = Math.max(0, rel(config.radius, Math.min(width, height)))
  const dataWidth = Math.max(0, config.dataWidth)
  const outerRadius = radius + dataWidth
  const gap = (Math.max(0, config.gapAngle) * Math.PI) / 180
  const totalValue = nodes.reduce((sum, item) => sum + item.layout.value, 0)
  const usable = 2 * Math.PI - gap * nodes.length
  const scale = totalValue > 0 ? Math.max(0, usable) / totalValue : 0
  let cursor = -(config.startAngle * Math.PI) / 180
  for (const item of nodes) {
    const angle = item.layout.value * scale
    item.layout.angle = angle
    item.layout.startAngle = cursor
    item.layout.endAngle = cursor + angle
    item.layout.cx = cx
    item.layout.cy = cy
    item.layout.r0 = radius
    item.layout.r = outerRadius
    cursor += angle + gap
  }

  for (const item of nodes) {
    const mid = (item.layout.startAngle + item.layout.endAngle) / 2
    const radialX = cx + Math.cos(mid) * radius
    const radialY = cy + Math.sin(mid) * radius
    const tangent = normalizeVector(...(() => {
      const rotated = rotateVector({ x: cx - radialX, y: cy - radialY }, Math.PI / 2)
      return [rotated.x, rotated.y] as [number, number]
    })())
    const neighborAngle = (edge: ChordEdgeLayout): number => {
      const other = edge.node1 === item ? edge.node2 : edge.node1
      const otherMid = (other.layout.startAngle + other.layout.endAngle) / 2
      const px = cx + Math.cos(otherMid) * radius
      const py = cy + Math.sin(otherMid) * radius
      const vec = normalizeVector(px - radialX, py - radialY)
      return Math.acos(clamp(tangent.x * vec.x + tangent.y * vec.y, -1, 1))
    }
    const sortedEdges = [...item.edges].sort((a, b) => neighborAngle(a) - neighborAngle(b))
    let edgeCursor = item.layout.startAngle
    for (const edge of sortedEdges) {
      if (edge.node1 === item) {
        const amount = edge.value * scale
        edge.layout.angles[0] = edgeCursor
        edge.layout.angles[1] = edgeCursor + amount
        edge.layout.cx = cx
        edge.layout.cy = cy
        edge.layout.r0 = radius
        edgeCursor += amount
      } else {
        const rawAmount = edge.minValue !== undefined ? edge.minValue : edge.value
        const amount = rawAmount * scale
        edge.layout.angles[2] = edgeCursor
        edge.layout.angles[3] = edgeCursor + amount
        edge.layout.cx = cx
        edge.layout.cy = cy
        edge.layout.r0 = radius
        edgeCursor += amount
      }
    }
  }

  return {
    rect: { x: 0, y: 0, width, height },
    center: { x: cx, y: cy },
    radius,
    outerRadius,
    dataWidth,
    startAngle: config.startAngle,
    gapAngle: config.gapAngle,
    nodes,
    edges,
    nodeMap,
  }
}

function pointAt(radius: number, angle: number, cx: number, cy: number): { x: number; y: number } {
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius }
}

function buildChordArcPath(
  ctx: CanvasRenderingContext2D,
  node: ChordNodeLayout,
  style: ChordRecord,
) {
  const { cx, cy, r0, r, startAngle, endAngle } = node.layout
  const span = endAngle - startAngle
  ctx.beginPath()
  if (Math.abs(span) <= 1e-9) return
  const outerRadius = Math.max(0.0001, r)
  const innerRadius = Math.max(0, r0)
  const outerCorner = Math.max(0, Math.min(num(style.outerCornerRadius, 0), outerRadius / 2, (span * outerRadius) / 4))
  const innerCorner = innerRadius > 0
    ? Math.max(0, Math.min(num(style.innerCornerRadius, 0), innerRadius / 2, (span * innerRadius) / 4))
    : 0
  const dOuter = outerRadius > 0 ? outerCorner / outerRadius : 0
  const dInner = innerRadius > 0 ? innerCorner / innerRadius : 0

  if (outerCorner <= 0 && innerCorner <= 0) {
    const p0 = pointAt(outerRadius, startAngle, cx, cy)
    ctx.moveTo(p0.x, p0.y)
    ctx.arc(cx, cy, outerRadius, startAngle, endAngle, false)
    if (innerRadius > 0) {
      ctx.lineTo(pointAt(innerRadius, endAngle, cx, cy).x, pointAt(innerRadius, endAngle, cx, cy).y)
      ctx.arc(cx, cy, innerRadius, endAngle, startAngle, true)
    } else {
      ctx.lineTo(cx, cy)
    }
    ctx.closePath()
    return
  }

  const startOutArc = startAngle + dOuter
  const endOutArc = endAngle - dOuter
  const startInArc = startAngle + dInner
  const endInArc = endAngle - dInner
  const outerStart = pointAt(outerRadius, startAngle, cx, cy)
  const outerEnd = pointAt(outerRadius, endAngle, cx, cy)
  const outerArcStart = pointAt(outerRadius, startOutArc, cx, cy)

  if (innerRadius > 0) {
    const innerStart = pointAt(innerRadius, startAngle, cx, cy)
    const innerEnd = pointAt(innerRadius, endAngle, cx, cy)
    const innerArcStart = pointAt(innerRadius, startInArc, cx, cy)
    const innerArcEnd = pointAt(innerRadius, endInArc, cx, cy)
    const outerRadialStart = pointAt(outerRadius - outerCorner, startAngle, cx, cy)
    const outerRadialEnd = pointAt(outerRadius - outerCorner, endAngle, cx, cy)
    const innerRadialStart = pointAt(innerRadius + innerCorner, startAngle, cx, cy)
    const innerRadialEnd = pointAt(innerRadius + innerCorner, endAngle, cx, cy)
    ctx.moveTo(outerArcStart.x, outerArcStart.y)
    ctx.arc(cx, cy, outerRadius, startOutArc, endOutArc, false)
    ctx.quadraticCurveTo(outerEnd.x, outerEnd.y, outerRadialEnd.x, outerRadialEnd.y)
    ctx.lineTo(innerRadialEnd.x, innerRadialEnd.y)
    ctx.quadraticCurveTo(innerEnd.x, innerEnd.y, innerArcEnd.x, innerArcEnd.y)
    ctx.arc(cx, cy, innerRadius, endInArc, startInArc, true)
    ctx.quadraticCurveTo(innerStart.x, innerStart.y, innerRadialStart.x, innerRadialStart.y)
    ctx.lineTo(outerRadialStart.x, outerRadialStart.y)
    ctx.quadraticCurveTo(outerStart.x, outerStart.y, outerArcStart.x, outerArcStart.y)
    ctx.closePath()
    void innerArcStart
  } else {
    ctx.moveTo(outerArcStart.x, outerArcStart.y)
    ctx.arc(cx, cy, outerRadius, startOutArc, endOutArc, false)
    ctx.quadraticCurveTo(outerEnd.x, outerEnd.y, cx, cy)
    ctx.quadraticCurveTo(outerStart.x, outerStart.y, outerArcStart.x, outerArcStart.y)
    ctx.closePath()
  }
}

function buildChordEdgePath(ctx: CanvasRenderingContext2D, edge: ChordEdgeLayout) {
  const { cx, cy, r0, angles } = edge.layout
  const radius = Math.max(0.0001, r0)
  const pts = angles.map((angle, index) => {
    const px = Math.cos(angle) * (radius + 1)
    const py = Math.sin(angle) * (radius + 1)
    let ratio = 0.6
    let delta = Math.abs(angles[3 - index]! - angle)
    if (Math.PI < delta) delta = 2 * Math.PI - delta
    delta *= radius
    if (delta < radius) ratio *= delta / radius
    return {
      x: cx + px,
      y: cy + py,
      cpX: cx + (1 - ratio) * px,
      cpY: cy + (1 - ratio) * py,
    }
  })
  ctx.beginPath()
  ctx.moveTo(pts[0]!.x, pts[0]!.y)
  ctx.arc(cx, cy, radius, angles[0], angles[1], false)
  ctx.bezierCurveTo(pts[1]!.cpX, pts[1]!.cpY, pts[2]!.cpX, pts[2]!.cpY, pts[2]!.x, pts[2]!.y)
  ctx.arc(cx, cy, radius, angles[2], angles[3], false)
  ctx.bezierCurveTo(pts[3]!.cpX, pts[3]!.cpY, pts[0]!.cpX, pts[0]!.cpY, pts[0]!.x, pts[0]!.y)
}

function edgeBounds(edge: ChordEdgeLayout): { x: number; y: number; width: number; height: number } {
  const { cx, cy, r0, angles } = edge.layout
  let minX = cx
  let maxX = cx
  let minY = cy
  let maxY = cy
  for (const angle of angles) {
    for (const radius of [r0, r0 + 1]) {
      const x = cx + Math.cos(angle) * radius
      const y = cy + Math.sin(angle) * radius
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

function nodeBounds(node: ChordNodeLayout): { x: number; y: number; width: number; height: number } {
  const { cx, cy, r0, r, startAngle, endAngle } = node.layout
  const points = [
    pointAt(r0, startAngle, cx, cy),
    pointAt(r, startAngle, cx, cy),
    pointAt(r, endAngle, cx, cy),
    pointAt(r0, endAngle, cx, cy),
  ]
  const mid = (startAngle + endAngle) / 2
  points.push(pointAt(r, mid, cx, cy), pointAt(r0, mid, cx, cy))
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

let scratchCtx: CanvasRenderingContext2D | null = null
function getScratchContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null
  if (!scratchCtx) {
    const canvas = document.createElement('canvas')
    scratchCtx = canvas.getContext('2d')
  }
  return scratchCtx
}

function pointInBuiltPath(build: (ctx: CanvasRenderingContext2D) => void, x: number, y: number): boolean {
  const ctx = getScratchContext()
  if (!ctx) return false
  ctx.save()
  try {
    build(ctx)
    return ctx.isPointInPath(x, y)
  } finally {
    ctx.restore()
  }
}

function hitNodeAnalytic(node: ChordNodeLayout, x: number, y: number): boolean {
  const { cx, cy, r0, r, startAngle, endAngle } = node.layout
  const dx = x - cx
  const dy = y - cy
  const dist = Math.hypot(dx, dy)
  if (dist < r0 || dist > r) return false
  let angle = Math.atan2(dy, dx)
  while (angle < startAngle) angle += 2 * Math.PI
  while (angle > startAngle + 2 * Math.PI) angle -= 2 * Math.PI
  return angle >= startAngle && angle <= endAngle
}

export function hitTestChord(layout: ChordLayout, x: number, y: number, config: ChordConfig): ChordAnyHit | null {
  for (const node of layout.nodes) {
    if (pointInBuiltPath((ctx) => buildChordArcPath(ctx, node, mergeStyles(config.itemStyle, node.data.itemStyle)), x, y) || hitNodeAnalytic(node, x, y)) {
      return { type: 'data', node }
    }
  }
  for (const edge of layout.edges) {
    if (edge.disabled) continue
    if (pointInBuiltPath((ctx) => buildChordEdgePath(ctx, edge), x, y)) {
      return { type: 'edge', edge }
    }
  }
  return null
}

function nodeStyle(node: ChordNodeLayout, config: ChordConfig, hoveredNode: boolean): ChordRecord {
  const nodeHover = asRecord(node.data.hoverStyle)
  return mergeStyles(
    config.itemStyle,
    node.data.itemStyle,
    hoveredNode ? config.hoverStyle.itemStyle : undefined,
    hoveredNode ? nodeHover.itemStyle : undefined,
  )
}

function nodeLabelStyle(node: ChordNodeLayout, config: ChordConfig, hoveredNode: boolean): ChordRecord {
  const nodeHover = asRecord(node.data.hoverStyle)
  return mergeStyles(
    config.labelStyle,
    node.data.labelStyle,
    hoveredNode ? config.hoverStyle.labelStyle : undefined,
    hoveredNode ? nodeHover.labelStyle : undefined,
  )
}

function edgeLineStyle(edge: ChordEdgeLayout, config: ChordConfig, hoveredEdge: boolean): ChordRecord {
  return mergeStyles(
    config.lineStyle,
    edge.lineStyle,
    hoveredEdge ? config.hoverStyle.lineStyle : undefined,
    hoveredEdge ? edge.hoverLineStyle : undefined,
  )
}

function drawChordEdge(
  ctx: CanvasRenderingContext2D,
  edge: ChordEdgeLayout,
  config: ChordConfig,
  hovered: ChordAnyHit | null,
  alphaMultiplier: number,
) {
  const hoveredEdge = !edge.disabled && hovered?.type === 'edge' && hovered.edge === edge
  const hoveredNode = hovered?.type === 'data' ? hovered.node : null
  const sourceStyle = nodeStyle(edge.node1, config, hoveredNode === edge.node1)
  const sourceColor = hasPaintValue(sourceStyle.color)
    ? sourceStyle.color
    : config.colors[edge.node1.dataIndex % Math.max(1, config.colors.length)] ?? '#69c1f2'
  const style = edgeLineStyle(edge, config, hoveredEdge)
  const color = hasPaintValue(style.color) ? style.color : sourceColor
  const opacity = clamp(num(style.opacity, BaseOpacity(config)), 0, 1)
  const baseAlpha = alphaMultiplier * (hoveredEdge ? clamp(num(config.hoverStyle.lineOpacity, 0.8), 0, 1) : opacity)
  const alpha = baseAlpha * (edge.disabled ? 0.45 : 1)
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = alpha
  buildChordEdgePath(ctx, edge)
  ctx.fillStyle = paintChord(ctx, color, edgeBounds(edge), '#69c1f2')
  ctx.fill()
  ctx.restore()
}

function BaseOpacity(config: ChordConfig): number {
  return num(config.lineStyle.opacity, 0.5)
}

function hasPaintValue(value: unknown): boolean {
  return Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim().length > 0
}

function drawChordNode(
  ctx: CanvasRenderingContext2D,
  node: ChordNodeLayout,
  config: ChordConfig,
  hoveredNode: boolean,
  alphaMultiplier: number,
) {
  const style = nodeStyle(node, config, hoveredNode)
  const color = style.color || config.colors[node.dataIndex % Math.max(1, config.colors.length)] || '#69c1f2'
  const bounds = nodeBounds(node)
  ctx.save()
  ctx.globalAlpha = alphaMultiplier
  const shadowColor = String(style.shadowColor || '').trim()
  const shadowBlur = Math.max(0, num(style.shadowBlur, 0))
  if (shadowColor && shadowBlur > 0) {
    ctx.shadowColor = chordColorToCss(shadowColor, shadowColor)
    ctx.shadowBlur = shadowBlur
    ctx.shadowOffsetX = num(style.shadowOffsetX, 0)
    ctx.shadowOffsetY = num(style.shadowOffsetY, 0)
  }
  buildChordArcPath(ctx, node, style)
  ctx.fillStyle = paintChord(ctx, color, bounds, '#69c1f2')
  ctx.fill()
  const borderWidth = Math.max(0, num(style.borderWidth, 0))
  const borderColor = String(style.borderColor || '').trim()
  if (borderWidth > 0 && borderColor) {
    buildChordArcPath(ctx, node, style)
    ctx.lineWidth = borderWidth
    ctx.lineCap = 'square'
    ctx.strokeStyle = chordColorToCss(borderColor, borderColor)
    const pattern = Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
    if (pattern.length > 0) {
      ctx.setLineDash(pattern.length === 1 ? [pattern[0]!, pattern[0]!] : pattern)
      ctx.lineDashOffset = num(style.borderDashOffset, 0)
    }
    ctx.stroke()
  }
  ctx.restore()
}

function measureLabel(ctx: CanvasRenderingContext2D, font: string, text: string): { width: number; height: number } {
  ctx.save()
  ctx.font = font
  const width = ctx.measureText(text).width
  const parsed = parseFont(font)
  ctx.restore()
  return { width, height: parsed.fontSize * 1.2 }
}

function drawCurvedChordLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  node: ChordNodeLayout,
  style: ChordRecord,
  config: ChordConfig,
) {
  if (!label) return
  const { cx, cy, r, startAngle, endAngle } = node.layout
  const radius = Math.max(0.0001, r + num(style.gap, 5))
  const font = fontString(String(style.font || '14px arial, sans-serif'))
  if (Math.abs(endAngle - startAngle) <= 1e-9) return
  const step = Math.PI / 180
  const points: Array<[number, number]> = []
  let angle = startAngle
  while (angle < endAngle) {
    const p = pointAt(radius, angle, cx, cy)
    points.push([p.x, p.y])
    angle += step
  }
  const endPoint = pointAt(radius, endAngle, cx, cy)
  points.push([endPoint.x, endPoint.y])
  if (points.length < 2) return
  let totalLength = 0
  for (let i = 1; i < points.length; i += 1) {
    totalLength += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1])
  }
  ctx.save()
  ctx.font = font
  const parsed = parseFont(font)
  const charWidths = Array.from(label).map((ch) => ctx.measureText(ch).width)
  const textWidth = charWidths.reduce((sum, w) => sum + w, 0)
  const midAngle = (startAngle + endAngle) / 2
  const midPoint = pointAt(radius, midAngle, cx, cy)
  const invert = Math.atan2(midPoint.y - cy, midPoint.x - cx) > 0
  let displayText = label
  let widths = charWidths
  if (totalLength < textWidth) {
    const ellipsis = '…'
    const ellWidth = ctx.measureText(ellipsis).width
    let acc = 0
    let cut = 0
    for (let i = 0; i < charWidths.length; i += 1) {
      if (acc + charWidths[i]! + ellWidth > totalLength) break
      acc += charWidths[i]!
      cut = i + 1
    }
    displayText = Array.from(label).slice(0, cut).join('') + ellipsis
    widths = Array.from(displayText).map((ch) => ctx.measureText(ch).width)
  }
  if (invert) {
    displayText = Array.from(displayText).reverse().join('')
    widths = [...widths].reverse()
  }
  const drawWidth = widths.reduce((sum, w) => sum + w, 0)
  let cursor = Math.max(0, (totalLength - drawWidth) / 2)
  ctx.fillStyle = paintChord(ctx, style.color || 'rgb(255,255,255)', { x: node.layout.cx - r, y: node.layout.cy - r, width: r * 2, height: r * 2 }, 'rgb(255,255,255)')
  ctx.textAlign = 'center'
  ctx.textBaseline = invert ? 'bottom' : 'top'
  const rect = { x: node.layout.cx - r, y: node.layout.cy - r, width: r * 2, height: r * 2 }
  void rect
  ctx.fillStyle = paintChord(ctx, style.color || 'rgb(255,255,255)', { x: node.layout.cx - r, y: node.layout.cy - r, width: r * 2, height: r * 2 }, 'rgb(255,255,255)')
  const chars = Array.from(displayText)
  chars.forEach((ch, index) => {
    const w = widths[index] ?? 0
    const targetDist = clamp(cursor + w / 2, 0, totalLength)
    let dist = 0
    let pos = points[0]!
    let tangent = 0
    for (let i = 1; i < points.length; i += 1) {
      const seg = Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1])
      if (dist + seg >= targetDist || i === points.length - 1) {
        const ratio = seg > 0 ? (targetDist - dist) / seg : 0
        pos = [
          points[i - 1]![0] + (points[i]![0] - points[i - 1]![0]) * ratio,
          points[i - 1]![1] + (points[i]![1] - points[i - 1]![1]) * ratio,
        ]
        tangent = Math.atan2(points[i]![1] - points[i - 1]![1], points[i]![0] - points[i - 1]![0])
        break
      }
      dist += seg
    }
    ctx.save()
    ctx.translate(pos[0], pos[1])
    ctx.rotate(tangent + (invert ? -Math.PI : 0))
    ctx.fillText(ch, 0, 0)
    ctx.restore()
    cursor += w
  })
  ctx.restore()
  void parsed
  void config
}

function drawChordNodeLabel(
  ctx: CanvasRenderingContext2D,
  node: ChordNodeLayout,
  config: ChordConfig,
  hoveredNode: boolean,
) {
  const style = nodeLabelStyle(node, config, hoveredNode)
  const label = chordNodeLabel(node.data)
  if (!label) return
  const gap = num(style.gap, 5)
  if (style.surround) {
    drawCurvedChordLabel(ctx, label, node, style, config)
    return
  }
  const mid = (node.layout.startAngle + node.layout.endAngle) / 2
  const anchor = pointAt(node.layout.r + gap, mid, node.layout.cx, node.layout.cy)
  let angle = Math.atan2(anchor.y - node.layout.cy, anchor.x - node.layout.cx)
  if (angle < 0) angle += 2 * Math.PI
  const isLeft = anchor.x < node.layout.cx
  if (isLeft) angle -= Math.PI
  const font = fontString(String(style.font || '14px arial, sans-serif'))
  ctx.save()
  ctx.font = font
  const size = measureLabel(ctx, font, label)
  const align = isLeft ? 'right' : 'left'
  const box = align === 'right'
    ? { x: -size.width, y: -size.height / 2, width: size.width, height: size.height }
    : { x: 0, y: -size.height / 2, width: size.width, height: size.height }
  ctx.translate(anchor.x, anchor.y)
  ctx.rotate(angle)
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = paintChord(ctx, style.color || 'rgb(255,255,255)', box, 'rgb(255,255,255)')
  ctx.fillText(label, 0, 0)
  ctx.restore()
}

function drawChordLoading(ctx: CanvasRenderingContext2D, node: Node2D, config: ChordConfig, images: ChordImageMap): void {
  const style = config.loadingStyle
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const background = String(style.background || '')
  if (background) {
    ctx.save()
    ctx.fillStyle = paintChord(ctx, background, { x: 0, y: 0, width, height }, 'rgba(28,37,48,0.80)')
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }
  const w = Math.max(1, num(style.width, 64))
  const h = Math.max(1, num(style.height, 64))
  const x = width / 2 - w / 2 + num(style.offsetX, 0)
  const y = height / 2 - h / 2 + num(style.offsetY, 0)
  const imageKey = String(style.image || '')
  const img = imageKey ? images[imageKey] : null
  if (img && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h)
    return
  }
  if (!imageKey || imageKey === 'drawing.loading') {
    ctx.save()
    const cx = x + w / 2
    const cy = y + h / 2
    const radius = Math.min(w, h) * 0.34
    ctx.lineWidth = Math.max(2, radius * 0.22)
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(91,181,249,0.18)'
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#5bb5f9'
    ctx.beginPath()
    ctx.arc(cx, cy, radius, -Math.PI / 2, Math.PI / 6)
    ctx.stroke()
    ctx.restore()
  }
}

export function drawChordChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: ChordLayout,
  config: ChordConfig,
  images: ChordImageMap = {},
  options: ChordDrawOptions = {},
): void {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const progress = clamp(options.progress ?? 1, 0, 1)
  const hovered = options.hovered ?? null
  const focusable = Boolean(hovered && config.hoverStyle.focusable)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  if (progress < 1 && layout.nodes.length > 0) {
    const first = layout.nodes[0]!
    ctx.beginPath()
    ctx.moveTo(layout.center.x, layout.center.y)
    ctx.arc(layout.center.x, layout.center.y, Math.min(width, height) / 2, first.layout.startAngle, first.layout.startAngle + 2 * Math.PI * progress, false)
    ctx.lineTo(layout.center.x, layout.center.y)
    ctx.clip()
  }

  const highlightedEdge = (edge: ChordEdgeLayout): boolean => {
    if (!hovered) return false
    if (hovered.type === 'edge') return hovered.edge === edge
    return edge.node1 === hovered.node || edge.node2 === hovered.node
  }
  const highlightedNode = (item: ChordNodeLayout): boolean => {
    if (!hovered) return false
    if (hovered.type === 'data') return hovered.node === item
    return hovered.edge.node1 === item || hovered.edge.node2 === item
  }

  const hoveredDataNode = hovered?.type === 'data' ? hovered.node : null
  const drawPass = (onlyHighlighted: boolean, blurred: boolean) => {
    const passAlpha = blurred ? clamp(num(config.hoverStyle.blurOpacity, 0.1), 0, 1) : 1
    ctx.save()
    ctx.globalAlpha = passAlpha
    for (const nodeItem of layout.nodes) {
      const hi = highlightedNode(nodeItem)
      if (onlyHighlighted ? !hi : hi) continue
      for (const edge of nodeItem.outEdges) {
        const eHi = highlightedEdge(edge)
        if (onlyHighlighted ? !eHi : eHi) continue
        drawChordEdge(ctx, edge, config, hovered, passAlpha)
      }
    }
    for (const nodeItem of layout.nodes) {
      const hi = highlightedNode(nodeItem)
      if (onlyHighlighted ? !hi : hi) continue
      const nodeHovered = hoveredDataNode === nodeItem
      drawChordNode(ctx, nodeItem, config, nodeHovered, passAlpha)
      drawChordNodeLabel(ctx, nodeItem, config, nodeHovered)
    }
    ctx.restore()
  }

  if (focusable) {
    drawPass(false, true)
    drawPass(true, false)
  } else {
    drawPass(false, false)
  }

  if (config.loading) drawChordLoading(ctx, node, config, images)
  ctx.restore()
}

function formatTokens(template: string, tokens: string[]): string {
  return template.replace(/\{([a-d])\}/g, (whole, key: string) => {
    const idx = key.charCodeAt(0) - 97
    return idx >= 0 && idx < tokens.length ? String(tokens[idx] ?? '') : whole
  })
}

export function formatChordDataTooltip(node: ChordNodeLayout, config: ChordConfig, component: Node2D, view: Record<string, unknown>): string {
  const name = node.label
  const value = node.layout.value
  const info = { type: 'data', data: node.data, name, value }
  let template = config.dataToolTipFormatter || '{a}: {b}'
  const code = config.getToolTipFormatter.trim()
  if (code) {
    const custom = callListFunction(code, ['info', 'data', 'view'], [info, component, view])
    if (custom !== undefined && custom !== null) template = String(custom)
  }
  return formatTokens(template, [name, String(value)])
}

export function formatChordEdgeTooltip(edge: ChordEdgeLayout, config: ChordConfig, component: Node2D, view: Record<string, unknown>): string {
  const isMerge = edge.minValue !== undefined
  const sourceName = edge.node1.label
  const targetName = edge.node2.label
  const sourceValue = edge.value
  const targetValue = isMerge ? edge.minValue! : edge.value
  const info = {
    type: 'edge',
    isMergeEdge: isMerge,
    sourceData: edge.node1.data,
    sourceValue,
    targetData: edge.node2.data,
    targetValue,
  }
  let template = config.edgeToolTipFormatter || (isMerge ? '{a} -> {c}: {b}\n{c} -> {a}: {d}' : '{a} -> {c}: {b}')
  const code = config.getToolTipFormatter.trim()
  if (code) {
    const custom = callListFunction(code, ['info', 'data', 'view'], [info, component, view])
    if (custom !== undefined && custom !== null) template = String(custom)
  }
  return formatTokens(template, [sourceName, String(sourceValue), targetName, String(targetValue)])
}

export function collectChordImageKeys(config: ChordConfig): string[] {
  const keys = new Set<string>()
  const add = (value: unknown) => {
    const raw = typeof value === 'string' ? value.trim() : ''
    if (!raw) return
    if (/^(https?:|data:|blob:|\/|\.\/)/i.test(raw) || /^(drawing\.|emptyList$|loading$)/i.test(raw)) keys.add(raw)
  }
  add(config.loadingStyle?.image)
  add(config.toolTipImage)
  return Array.from(keys)
}
