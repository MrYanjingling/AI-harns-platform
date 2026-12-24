import { parsePaint } from './GradientColorPicker'
import { applyChartThemeClass } from './chartCommon'
import { callListFunction } from './listStyle'
import { flattenLayoutLeaves, layoutTreeMapNested, layoutTreeMapNormal, squarify, type TreeMapLayoutNode, type TreeMapRect } from './treeMapLayout'
import { getTreeMapItems, getTreeMapVisibleItems, resolveTreeMapConfig, type TreeMapConfig, type TreeMapItemData } from './treeMapStyle'
import type { Node2D } from '@twin-studio/schema'

export type TreeMapImageMap = Record<string, HTMLImageElement | null>
export interface TreeMapLayerState { items?: TreeMapItemData[]; roots?: TreeMapItemData[] }

export function collectTreeMapImageUrls(config: TreeMapConfig, items: TreeMapItemData[]): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => { const raw = typeof v === 'string' ? v.trim() : ''; if (raw && (/^(https?:|data:|blob:|\/|\.\/)/i.test(raw) || /^(drawing\.|emptyList$|loading$)/i.test(raw))) urls.add(raw) }
  add(config.itemStyle.backgroundImage); add(config.toolTipImage); add(config.emptyStyle.image); add(config.loadingStyle.image)
  const walk = (list: TreeMapItemData[]) => list.forEach((it) => { add(it.backgroundImage); walk(it.children) })
  walk(items)
  return Array.from(urls)
}

function asRecord(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }
function parseFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '14px arial, sans-serif').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return { fontSize: match ? Math.max(6, Number(match[1]) || 14) : 14, fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif' }
}
function paint(ctx: CanvasRenderingContext2D, value: unknown, rect: TreeMapRect, fallback: string): string | CanvasGradient {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback
  if (!/^(linear-gradient|radial-gradient)\(/i.test(raw)) return raw
  const p = parsePaint(raw, fallback)
  if (p.type === 'color') return p.color
  if (p.type === 'linear') {
    const rad = (p.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * rect.width + Math.abs(dy) * rect.height) / 2
    const cx = rect.x + rect.width / 2
    const cy = rect.y + rect.height / 2
    const grad = ctx.createLinearGradient(cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len)
    for (const stop of p.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
    return grad
  }
  const grad = ctx.createRadialGradient(rect.x + (rect.width * p.cx) / 100, rect.y + (rect.height * p.cy) / 100, 0, rect.x + rect.width / 2, rect.y + rect.height / 2, Math.max(rect.width, rect.height) * 0.75)
  for (const stop of p.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
}
function radiusList(value: unknown): [number, number, number, number] {
  if (typeof value === 'number') return [Math.max(0, value), Math.max(0, value), Math.max(0, value), Math.max(0, value)]
  if (Array.isArray(value)) {
    const list = value.map((v) => Math.max(0, Number(v) || 0))
    if (list.length === 0) return [0, 0, 0, 0]
    if (list.length === 1) return [list[0]!, list[0]!, list[0]!, list[0]!]
    if (list.length === 2) return [list[0]!, list[1]!, list[0]!, list[1]!]
    if (list.length === 3) return [list[0]!, list[1]!, list[2]!, list[1]!]
    return [list[0]!, list[1]!, list[2]!, list[3]!]
  }
  if (value && typeof value === 'object') {
    const r = asRecord(value)
    return [Number(r.top ?? r[0] ?? 0) || 0, Number(r.right ?? r[1] ?? 0) || 0, Number(r.bottom ?? r[2] ?? 0) || 0, Number(r.left ?? r[3] ?? 0) || 0]
  }
  return [0, 0, 0, 0]
}
function roundedRectPath(ctx: CanvasRenderingContext2D, rect: TreeMapRect, radius: [number, number, number, number]) {
  const [tl, tr, br, bl] = radius.map((r) => Math.max(0, Math.min(r, rect.width / 2, rect.height / 2))) as [number, number, number, number]
  ctx.beginPath()
  ctx.moveTo(rect.x + tl, rect.y)
  ctx.lineTo(rect.x + rect.width - tr, rect.y)
  if (tr > 0) ctx.quadraticCurveTo(rect.x + rect.width, rect.y, rect.x + rect.width, rect.y + tr)
  ctx.lineTo(rect.x + rect.width, rect.y + rect.height - br)
  if (br > 0) ctx.quadraticCurveTo(rect.x + rect.width, rect.y + rect.height, rect.x + rect.width - br, rect.y + rect.height)
  ctx.lineTo(rect.x + bl, rect.y + rect.height)
  if (bl > 0) ctx.quadraticCurveTo(rect.x, rect.y + rect.height, rect.x, rect.y + rect.height - bl)
  ctx.lineTo(rect.x, rect.y + tl)
  if (tl > 0) ctx.quadraticCurveTo(rect.x, rect.y, rect.x + tl, rect.y)
  ctx.closePath()
}
function formatLabelText(node: Node2D, item: TreeMapItemData, config: TreeMapConfig): string {
  const style = config.labelStyle
  const name = item.name
  let text = String(style.formatter || name)
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [{ name, value: item.value }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text.replace(/\{a\}/g, name).replace(/\{b\}/g, String(item.value))
}
function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (maxWidth <= 0 || ctx.measureText(text).width <= maxWidth) return text
  const ellipsis = '...'
  let lo = 0, hi = text.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (ctx.measureText(text.slice(0, mid) + ellipsis).width <= maxWidth) lo = mid
    else hi = mid - 1
  }
  return lo > 0 ? text.slice(0, lo) + ellipsis : ellipsis
}
function drawLabel(ctx: CanvasRenderingContext2D, node: Node2D, item: TreeMapItemData, rect: TreeMapRect, config: TreeMapConfig) {
  const style = config.labelStyle
  if (!style.visible || rect.width <= 1 || rect.height <= 1) return
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const padding = Array.isArray(style.padding) ? style.padding.map((v: unknown) => Number(v) || 0) : [0, 0, 0, 0]
  const pt = padding[0] ?? 0, pr = padding[1] ?? pt, pb = padding[2] ?? pt, pl = padding[3] ?? pr
  const box = { x: rect.x + pl, y: rect.y + pt, width: Math.max(0, rect.width - pl - pr), height: Math.max(0, rect.height - pt - pb) }
  const text = formatLabelText(node, item, config)
  ctx.save()
  ctx.beginPath()
  ctx.rect(box.x, box.y, box.width, box.height)
  ctx.clip()
  ctx.font = `${font.fontSize}px ${font.fontFamily}`
  const displayLines = text.split('\n').map((line) => truncateText(ctx, line, box.width))
  const lineHeight = Math.max(1, Number(style.lineHeight) > 0 ? Number(style.lineHeight) : font.fontSize * 1.2)
  const totalH = displayLines.length * lineHeight
  const align = String(style.align || 'center')
  const vAlign = String(style.vAlign || 'middle')
  const tx = box.x + (align === 'left' ? 0 : align === 'right' ? box.width : box.width / 2) + (Number(style.offsetX) || 0)
  const blockTop = box.y + (vAlign === 'top' ? 0 : vAlign === 'bottom' ? Math.max(0, box.height - totalH) : Math.max(0, (box.height - totalH) / 2)) + (Number(style.offsetY) || 0)
  ctx.textAlign = align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = paint(ctx, style.color, rect, 'rgb(255,255,255)')
  if (style.shadowColor) {
    ctx.shadowColor = String(style.shadowColor)
    ctx.shadowBlur = Number(style.shadowBlur) || 0
    ctx.shadowOffsetX = Number(style.shadowOffsetX) || 0
    ctx.shadowOffsetY = Number(style.shadowOffsetY) || 0
  }
  displayLines.forEach((line, idx) => {
    ctx.fillText(line, tx, blockTop + lineHeight * (idx + 0.5))
  })
  ctx.restore()
}
function drawNestedTitle(ctx: CanvasRenderingContext2D, node: Node2D, item: TreeMapItemData, rect: TreeMapRect, config: TreeMapConfig) {
  const nested = config.nestedStyle
  if (!nested.titleLabelColor) return
  const titleH = Math.max(0, Number(nested.titleHeight) || 0)
  if (titleH <= 0) return
  const fontInfo = parseFont(String(nested.titleLabelFont || '14px arial, sans-serif'))
  let text = String(nested.titleLabelFormatter || item.name)
  if (String(nested.titleLabelGetFormatter || '').trim()) {
    const custom = callListFunction(String(nested.titleLabelGetFormatter), ['info', 'data', 'view'], [{ name: item.name, value: item.value }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  text = text.replace(/\{a\}/g, item.name).replace(/\{b\}/g, String(item.value))
  ctx.save()
  ctx.font = `${fontInfo.fontSize}px ${fontInfo.fontFamily}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = paint(ctx, nested.titleLabelColor, rect, 'rgb(255,255,255)')
  ctx.fillText(text, rect.x + (Number(nested.titleLabelOffsetX) || 0), rect.y + titleH / 2)
  ctx.restore()
}
function resolveItemBackground(node: Node2D, item: TreeMapItemData, config: TreeMapConfig): unknown {
  const own = item.background || asRecord(item.raw.itemStyle).background || config.itemStyle.background
  if (own) return own
  if (String(config.getDataBackground || '').trim()) {
    const custom = callListFunction(String(config.getDataBackground), ['info', 'data', 'view'], [{ data: item.raw }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null) return custom
  }
  const colors = config.colors.length > 0 ? config.colors : ['#69c1f2']
  return colors[Math.max(0, item.siblingIndex) % colors.length]
}
function drawTileDefault(ctx: CanvasRenderingContext2D, node: Node2D, item: TreeMapItemData, rect: TreeMapRect, config: TreeMapConfig, images: TreeMapImageMap, hovered: boolean, showLabel: boolean) {
  if (rect.width <= 0 || rect.height <= 0) return
  const imageUrl = item.backgroundImage || config.itemStyle.backgroundImage
  const image = imageUrl ? images[imageUrl] : null
  const radiusVal = item.cornerRadius && (typeof item.cornerRadius === 'number' ? item.cornerRadius > 0 : true) ? item.cornerRadius : config.itemStyle.cornerRadius
  const radius = radiusList(radiusVal)
  ctx.save()
  if (image) {
    ctx.save(); roundedRectPath(ctx, rect, radius); ctx.clip(); ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height); ctx.restore()
  } else {
    roundedRectPath(ctx, rect, radius)
    ctx.fillStyle = paint(ctx, resolveItemBackground(node, item, config), rect, '#69c1f2')
    ctx.fill()
  }
  if (hovered && config.hoverStyle.maskColor) {
    roundedRectPath(ctx, rect, radius)
    ctx.fillStyle = paint(ctx, config.hoverStyle.maskColor, rect, 'rgba(255,255,255,0.3)')
    ctx.fill()
  }
  ctx.restore()
  if (showLabel) drawLabel(ctx, node, item, rect, config)
}
function drawTile(ctx: CanvasRenderingContext2D, node: Node2D, item: TreeMapItemData, rect: TreeMapRect, config: TreeMapConfig, images: TreeMapImageMap, hovered: boolean, view: { width: number; height: number; id: string; name: string }, showLabel = true) {
  const defaultDraw = () => drawTileDefault(ctx, node, item, rect, config, images, hovered, showLabel)
  if (String(config.draw || '').trim()) {
    callListFunction(String(config.draw), ['g', 'info', 'data', 'view'], [ctx, { rect, data: item.raw, isHovering: hovered, params: config, defaultDraw }, node, view])
  } else defaultDraw()
}
function drawInnerBorders(ctx: CanvasRenderingContext2D, rect: TreeMapRect, container: TreeMapRect, width: number, color: unknown) {
  if (width <= 0 || !color) return
  const segments: number[][] = []
  if (rect.y - 0.5 > container.y) segments.push([rect.x, rect.y, rect.x + rect.width, rect.y])
  if (rect.x + rect.width + 0.5 < container.x + container.width) segments.push([rect.x + rect.width, rect.y, rect.x + rect.width, rect.y + rect.height])
  if (rect.y + rect.height + 0.5 < container.y + container.height) segments.push([rect.x + rect.width, rect.y + rect.height, rect.x, rect.y + rect.height])
  if (rect.x - 0.5 > container.x) segments.push([rect.x, rect.y + rect.height, rect.x, rect.y])
  if (segments.length === 0) return
  ctx.save()
  ctx.strokeStyle = paint(ctx, color, rect, 'rgba(255,255,255,0)')
  ctx.lineWidth = width
  for (const seg of segments) {
    ctx.beginPath()
    ctx.moveTo(seg[0]!, seg[1]!)
    ctx.lineTo(seg[2]!, seg[3]!)
    ctx.stroke()
  }
  ctx.restore()
}
function drawBorder(ctx: CanvasRenderingContext2D, rect: TreeMapRect, width: number, color: unknown, inset = false) {
  if (width <= 0 || !color) return
  ctx.save()
  ctx.strokeStyle = paint(ctx, color, rect, 'rgba(255,255,255,0)')
  ctx.lineWidth = width
  const offset = width / 2
  if (inset) ctx.strokeRect(rect.x + offset, rect.y + offset, Math.max(0, rect.width - width), Math.max(0, rect.height - width))
  else ctx.strokeRect(rect.x, rect.y, rect.width, rect.height)
  ctx.restore()
}
function drawEmpty(ctx: CanvasRenderingContext2D, _node: Node2D, config: TreeMapConfig, images: TreeMapImageMap, rect: TreeMapRect) {
  const es = config.emptyStyle
  const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2
  const image = es.image ? images[String(es.image)] : null
  if (image) {
    const ew = Number(es.width) || 130, eh = Number(es.height) || 135
    ctx.drawImage(image, cx - ew / 2 + (Number(es.offsetX) || 0), cy - eh / 2 + (Number(es.offsetY) || 0), ew, eh)
  }
  if (es.label) {
    ctx.save(); ctx.font = '12px arial, sans-serif'; ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(String(es.label), cx + (Number(es.offsetX) || 0), cy + (Number(es.offsetY) || 0))
    ctx.restore()
  }
}
function drawLoading(ctx: CanvasRenderingContext2D, node: Node2D, config: TreeMapConfig, images: TreeMapImageMap) {
  if (!config.loading) return
  const w = node.width, h = node.height
  const ls = config.loadingStyle
  ctx.save()
  ctx.fillStyle = paint(ctx, ls.background, { x: 0, y: 0, width: w, height: h }, 'rgba(28,37,48,0.80)')
  ctx.fillRect(0, 0, w, h)
  const image = images[String(ls.image || '')]
  const lw = Number(ls.width) || 64, lh = Number(ls.height) || 64
  const lx = w / 2 - lw / 2 + (Number(ls.offsetX) || 0)
  const ly = h / 2 - lh / 2 + (Number(ls.offsetY) || 0)
  if (image) ctx.drawImage(image, lx, ly, lw, lh)
  else if (!ls.image || String(ls.image) === 'drawing.loading') {
    const cx = lx + lw / 2, cy = ly + lh / 2, rr = Math.min(lw, lh) * 0.34
    ctx.lineWidth = Math.max(2, rr * 0.22); ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(91,181,249,0.18)'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = '#5bb5f9'; ctx.beginPath(); ctx.arc(cx, cy, rr, -Math.PI / 2, Math.PI / 6); ctx.stroke()
    ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(cx, cy, rr, Math.PI / 6, Math.PI * 5 / 6); ctx.stroke()
    ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(cx, cy, rr, Math.PI * 5 / 6, Math.PI * 3 / 2); ctx.stroke()
  }
  ctx.restore()
}
function drawPathBar(ctx: CanvasRenderingContext2D, node: Node2D, config: TreeMapConfig, rect: TreeMapRect, roots: TreeMapItemData[]) {
  const ls = config.layeredStyle
  const pathH = Math.max(0, Number(ls.pathHeight) || 0)
  if (pathH <= 0) return
  const bar: TreeMapRect = { x: rect.x, y: rect.y, width: rect.width, height: pathH }
  ctx.save()
  if (ls.pathBackground) {
    ctx.fillStyle = paint(ctx, ls.pathBackground, bar, 'rgba(0,0,0,0)')
    ctx.fillRect(bar.x, bar.y, bar.width, bar.height)
  }
  if (ls.pathLabelColor) {
    const names = roots.map((r) => r.name)
    let text = String(ls.pathLabelFormatter || '{a}')
    if (String(ls.getPathLabelFormatter || '').trim()) {
      const custom = callListFunction(String(ls.getPathLabelFormatter), ['info', 'data', 'view'], [{ router: names }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    text = text.replace(/\{a\}/g, names.join(' / '))
    if (names.length === 0 && ls.pathPlaceholder) text = String(ls.pathPlaceholder)
    const font = parseFont(String(ls.pathLabelFont || '14px arial, sans-serif'))
    ctx.font = `${font.fontSize}px ${font.fontFamily}`
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.fillStyle = paint(ctx, ls.pathLabelColor, bar, 'rgb(255,255,255)')
    ctx.fillText(text, bar.x + 4, bar.y + bar.height / 2)
  }
  ctx.restore()
}
function drawTitle(ctx: CanvasRenderingContext2D, _node: Node2D, config: TreeMapConfig, rect: TreeMapRect) {
  if (!config.title) return
  const style = config.labelStyle
  const lineH = Math.max(0, Number(style.titleLineHeight) || 0)
  if (lineH <= 0) return
  const align = String(style.titleAlign || 'left')
  const gap = Number(style.titleGap) || 0
  const box: TreeMapRect = {
    x: rect.x + (align === 'left' ? gap : 0),
    y: rect.y,
    width: Math.max(0, rect.width - (align === 'right' ? gap : 0)),
    height: lineH,
  }
  const font = parseFont(String(style.titleFont || '24px sans-serif'))
  ctx.save()
  ctx.font = `${font.fontSize}px ${font.fontFamily}`
  ctx.textBaseline = 'middle'
  ctx.textAlign = align === 'right' ? 'right' : align === 'center' ? 'center' : 'left'
  ctx.fillStyle = paint(ctx, style.titleColor, box, 'rgb(255,255,255)')
  const tx = align === 'right' ? box.x + box.width : align === 'center' ? box.x + box.width / 2 : box.x
  ctx.fillText(config.title, tx, box.y + box.height / 2)
  ctx.restore()
}

function contentTypeRectForNode(layoutNode: TreeMapLayoutNode, config: TreeMapConfig): TreeMapRect {
  const nested = config.nestedStyle
  const padding = Array.isArray(nested.contentPadding) ? nested.contentPadding.map((v: unknown) => Math.max(0, Number(v) || 0)) : [2, 2, 2, 2]
  const top = padding[0] ?? 2
  const right = padding[1] ?? top
  const bottom = padding[2] ?? top
  const left = padding[3] ?? right
  const titleHeight = Math.max(0, Number(nested.titleHeight) || 0)
  const r = layoutNode.rect
  return {
    x: r.x + left,
    y: r.y + titleHeight + top,
    width: Math.max(0, r.width - left - right),
    height: Math.max(0, r.height - titleHeight - top - bottom),
  }
}

export interface TreeMapDrawOptions {
  hoveredIndex?: number | null
  layer?: TreeMapLayerState
  layerOpacity?: number
}

export function drawTreeMap(ctx: CanvasRenderingContext2D, node: Node2D, images: TreeMapImageMap = {}, options: TreeMapDrawOptions = {}) {
  const config = resolveTreeMapConfig(node.widgetConfig ?? {}, node)
  const items = getTreeMapItems(node, config)
  const visibleRoots = getTreeMapVisibleItems(items)
  const w = node.width, h = node.height
  const view = { width: w, height: h, id: node.id, name: node.name }
  const padding = config.padding
  const pt = padding[0] ?? 0, pr = padding[1] ?? pt, pb = padding[2] ?? pt, pl = padding[3] ?? pr
  const layoutRect: TreeMapRect = { x: pl, y: pt, width: Math.max(0, w - pl - pr), height: Math.max(0, h - pt - pb) }
  const hoveredIndex = options.hoveredIndex ?? null
  const isHovered = (item: TreeMapItemData) => hoveredIndex !== null && item.index === hoveredIndex

  ctx.save()
  ctx.clearRect(0, 0, w, h)
  applyChartThemeClass(ctx.canvas, config.themeClass)

  if (visibleRoots.length === 0) {
    drawEmpty(ctx, node, config, images, layoutRect)
    drawTitle(ctx, node, config, { x: 0, y: 0, width: w, height: h })
    drawLoading(ctx, node, config, images)
    ctx.restore()
    return
  }

  if (config.treeMapType === 'nested') {
    const roots = layoutTreeMapNested(visibleRoots, layoutRect, config)
    const walk = (nodes: TreeMapLayoutNode[], depth: number, containerRect: TreeMapRect) => {
      nodes.forEach((layoutNode) => {
        const item = layoutNode.item
        const tileRect = layoutNode.rect
        drawTile(ctx, node, item, tileRect, config, images, isHovered(item), view, layoutNode.children.length === 0)
        if (config.borderStyle.innerColor) {
          drawInnerBorders(ctx, tileRect, containerRect, Number(config.borderStyle.innerWidth) || 0, config.borderStyle.innerColor)
        }
        if (layoutNode.children.length > 0) {
          drawNestedTitle(ctx, node, item, tileRect, config)
          walk(layoutNode.children, depth + 1, contentTypeRectForNode(layoutNode, config))
        }
      })
    }
    walk(roots, 0, layoutRect)
    if (config.borderStyle.outerColor) {
      const rootRects = squarify(visibleRoots, layoutRect)
      visibleRoots.forEach((root) => {
        const r = rootRects.get(root)
        if (r) drawBorder(ctx, r, Number(config.borderStyle.outerWidth) || 0, config.borderStyle.outerColor)
      })
    }
  } else if (config.treeMapType === 'layered') {
    const pathH = Math.max(0, Number(config.layeredStyle.pathHeight) || 0)
    const contentRect: TreeMapRect = { x: layoutRect.x, y: layoutRect.y + pathH, width: layoutRect.width, height: Math.max(0, layoutRect.height - pathH) }
    const activeItems = options.layer?.items && options.layer.items.length > 0 ? options.layer.items.filter((it) => it.visible) : visibleRoots
    const pathRoots = options.layer?.roots ?? []
    drawPathBar(ctx, node, config, layoutRect, pathRoots)
    const rects = squarify(activeItems, contentRect)
    const layerOpacity = options.layerOpacity === undefined ? 1 : Math.max(0, Math.min(1, options.layerOpacity))
    activeItems.forEach((item) => {
      const tileRect = rects.get(item) ?? { x: contentRect.x, y: contentRect.y, width: 0, height: 0 }
      ctx.save()
      ctx.globalAlpha *= layerOpacity
      drawTile(ctx, node, item, tileRect, config, images, isHovered(item), view)
      if (config.borderStyle.innerColor) drawInnerBorders(ctx, tileRect, contentRect, Number(config.borderStyle.innerWidth) || 0, config.borderStyle.innerColor)
      ctx.restore()
    })
  } else {
    const roots = layoutTreeMapNormal(visibleRoots, layoutRect)
    const leaves = flattenLayoutLeaves(roots)
    leaves.forEach((layoutNode) => {
      drawTile(ctx, node, layoutNode.item, layoutNode.rect, config, images, isHovered(layoutNode.item), view)
      if (config.borderStyle.innerColor) drawInnerBorders(ctx, layoutNode.rect, layoutRect, Number(config.borderStyle.innerWidth) || 0, config.borderStyle.innerColor)
    })
    if (config.borderStyle.outerColor) {
      roots.forEach((root) => drawBorder(ctx, root.rect, Number(config.borderStyle.outerWidth) || 0, config.borderStyle.outerColor))
    }
  }

  drawTitle(ctx, node, config, { x: 0, y: 0, width: w, height: h })
  drawLoading(ctx, node, config, images)
  ctx.restore()
}

export function getTreeMapHoverCursor(config: TreeMapConfig): string {
  return String(config.hoverStyle.cursor || 'pointer')
}
