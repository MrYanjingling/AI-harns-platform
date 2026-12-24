import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  DEFAULT_TIDY_LABEL_STYLE,
  getTidyTreeItems,
  normalizeTidyTreeItems,
  resolveTidyItemStyle,
  resolveTidyLabelStyle,
  resolveTidyLineStyle,
  resolveTidyTreeConfig,
  resolveTidyTreeLayout,
  type TidyTreeConfig,
  type TidyTreeEdge,
  type TidyTreeItemData,
  type TidyTreeLayoutNode,
  type TidyTreeRecord,
  type TidyTreeResolvedLayout,
} from './tidyTreeStyle'

export type TidyTreeImageMap = Record<string, HTMLImageElement | null>

function asRecord(v: unknown): TidyTreeRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as TidyTreeRecord) : {}
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}

export function collectTidyTreeImageUrls(config: TidyTreeConfig, node?: Node2D): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => {
    if (typeof v === 'string' && v.trim() && !/^drawing\./i.test(v.trim()) && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim())
  }
  add(config.loadingStyle.image)
  add(config.toolTipImage)
  add(config.itemStyle.image)
  add(config.checkIconStyle.checkIcon)
  add(config.checkIconStyle.uncheckIcon)
  add(config.checkIconStyle.halfCheckIcon)
  add(asRecord(config.leavesStyle.itemStyle).image)
  add(asRecord(config.hoverStyle.itemStyle).image)
  add(asRecord(config.disabledStyle.itemStyle).image)
  if (node) {
    const raw = Array.isArray(node.chartData?.treeItems) ? node.chartData!.treeItems : TIDY_SAFE_ITEMS
    const walk = (list: unknown[]) => {
      for (const entry of list) {
        const rec = asRecord(entry)
        add(asRecord(rec.itemStyle).image)
        add(asRecord(rec.hoverStyle).itemStyle ? asRecord(asRecord(rec.hoverStyle).itemStyle).image : undefined)
        add(asRecord(rec.disabledStyle).itemStyle ? asRecord(asRecord(rec.disabledStyle).itemStyle).image : undefined)
        if (Array.isArray(rec.children)) walk(rec.children)
        if (Array.isArray(rec.data)) walk(rec.data)
      }
    }
    walk(raw)
  }
  void getTidyTreeItems
  void normalizeTidyTreeItems
  return Array.from(urls)
}
const TIDY_SAFE_ITEMS: unknown[] = []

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
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(rest)
  return {
    fontSize: match ? Math.max(6, Number(match[1]) || 14) : 14,
    fontFamily: match ? match[2]!.trim() : rest || 'arial, sans-serif',
    fontWeight,
    fontStyle,
  }
}

function packPaint(ctx: CanvasRenderingContext2D, pack: unknown[], x: number, y: number, w: number, h: number): CanvasGradient | null {
  const minDim = Math.min(w, h)
  if (pack[0] === 'linear') {
    const grad = ctx.createLinearGradient(x + w * num(pack[1], 0.5), y + h * num(pack[2], 0), x + w * num(pack[3], 0.5), y + h * num(pack[4], 1))
    for (let i = 5; i + 1 < pack.length; i += 2) grad.addColorStop(Math.max(0, Math.min(1, num(pack[i], 0))), String(pack[i + 1] ?? '#38bdf8'))
    return grad
  }
  if (pack[0] === 'radial') {
    let grad: CanvasGradient
    let startIndex = 4
    if (typeof pack[5] === 'string') {
      const cx = x + w * num(pack[1], 0.5)
      const cy = y + h * num(pack[2], 0.5)
      const rad = Math.max(1, minDim * num(pack[3], 0.5))
      grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
    } else {
      const cx0 = x + w * num(pack[1], 0.5)
      const cy0 = y + h * num(pack[2], 0.5)
      const r0 = minDim * num(pack[3], 0)
      const cx1 = x + w * num(pack[4], 0.5)
      const cy1 = y + h * num(pack[5], 0.5)
      const r1 = Math.max(1, minDim * num(pack[6], 0.5))
      grad = ctx.createRadialGradient(cx0, cy0, r0, cx1, cy1, r1)
      startIndex = 7
    }
    for (let i = startIndex; i + 1 < pack.length; i += 2) grad.addColorStop(Math.max(0, Math.min(1, num(pack[i], 0))), String(pack[i + 1] ?? '#38bdf8'))
    return grad
  }
  return null
}

function treePaint(ctx: CanvasRenderingContext2D, value: unknown, x: number, y: number, w: number, h: number, fallback: string): string | CanvasGradient {
  if (Array.isArray(value) && value.length > 0) return packPaint(ctx, value, x, y, w, h) ?? fallback
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback
  if (!/^(linear-gradient|radial-gradient)\(/i.test(raw)) return raw
  const paint = parsePaint(raw, fallback)
  if (paint.type === 'color') return paint.color
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * w + Math.abs(dy) * h) / 2
    const cx = x + w / 2
    const cy = y + h / 2
    const grad = ctx.createLinearGradient(cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len)
    for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
    return grad
  }
  const cx = x + (w * paint.cx) / 100
  const cy = y + (h * paint.cy) / 100
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.5)
  for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
}

function paddingOf(v: unknown): [number, number, number, number] {
  if (!Array.isArray(v)) return [0, 0, 0, 0]
  const p = v.map((x) => num(x, 0))
  if (p.length >= 4) return [p[0]!, p[1]!, p[2]!, p[3]!]
  if (p.length === 2) return [p[0]!, p[1]!, p[0]!, p[1]!]
  if (p.length === 1) return [p[0]!, p[0]!, p[0]!, p[0]!]
  return [0, 0, 0, 0]
}

function formatTidyText(raw: string, value: number, style: TidyTreeRecord, info: { data: Record<string, unknown>; node: Node2D; view: Record<string, unknown> }): string {
  let text = raw
  if (String(style.formatter || '').trim()) {
    text = String(style.formatter).replace(/\{a\}/g, raw).replace(/\{b\}/g, String(value)).replace(/\{c\}/g, raw)
  }
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [
      { text, content: raw, value, name: raw, data: info.data },
      info.data,
      info.view,
    ])
    if (custom !== undefined && custom !== null) return String(custom)
  }
  return text
}


function drawCdpCheckIcon(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, w: number, h: number): void {
  const sx = w / 16
  const sy = h / 16
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sx, sy)
  if (kind === 'drawing.uncheck') {
    ctx.beginPath()
    if (typeof (ctx as unknown as { roundRect?: (...a: unknown[]) => void }).roundRect === 'function') {
      ;(ctx as unknown as { roundRect: (...a: unknown[]) => void }).roundRect(0, 0, 16, 16, 2)
    } else ctx.rect(0, 0, 16, 16)
    ctx.fillStyle = 'rgba(114,150,212,0.14)'
    ctx.fill()
    ctx.lineWidth = 0.5
    ctx.strokeStyle = 'rgba(179,215,255,0.26)'
    ctx.stroke()
    ctx.restore()
    return
  }
  ctx.beginPath()
  if (typeof (ctx as unknown as { roundRect?: (...a: unknown[]) => void }).roundRect === 'function') {
    ;(ctx as unknown as { roundRect: (...a: unknown[]) => void }).roundRect(0, 0, 16, 16, 2)
  } else ctx.rect(0, 0, 16, 16)
  const grad = ctx.createLinearGradient(0, 0, 0, 16)
  grad.addColorStop(0, 'rgb(43,160,255)')
  grad.addColorStop(1, 'rgb(56,89,255)')
  ctx.fillStyle = grad
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = '#979797'
  ctx.stroke()
  ctx.strokeStyle = 'rgb(255,255,255)'
  ctx.lineWidth = 1.3
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  if (kind === 'drawing.halfCheck') {
    ctx.moveTo(3.57735, 7.98887)
    ctx.lineTo(12.40039, 7.98887)
  } else {
    ctx.moveTo(4.03763, 8.23786)
    ctx.lineTo(7.10341, 11.92345)
    ctx.lineTo(11.94005, 4.05423)
  }
  ctx.stroke()
  ctx.restore()
}

function drawTidyLabel(ctx: CanvasRenderingContext2D, node: Node2D, nodeLayout: TidyTreeLayoutNode, style: TidyTreeRecord, text: string, alpha: number, config: TidyTreeConfig): void {
  if (!style.visible) return
  const item = nodeLayout.item
  const itemStyle = nodeLayout.itemStyle
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const pad = paddingOf(style.padding)
  const lineHeight = num(style.lineHeight, 0) > 0 ? num(style.lineHeight, 0) : Math.max(1, font.fontSize * 1.2)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
  const configuredWidth = num(style.width, 0)
  const availableW = configuredWidth > 0 ? Math.max(1, configuredWidth - pad[1]! - pad[3]!) : 0
  const overflow = String(style.overflow || 'clip')
  const ellipsis = String(style.ellipsis || '...')
  const wrapLine = (line: string): string[] => {
    if (availableW <= 0 || overflow === 'clip' || overflow === 'ellipsis' || ctx.measureText(line).width <= availableW) return [line]
    if (overflow === 'breakWord') {
      const tokens = line.split(/(\s+)/).filter(Boolean)
      const out: string[] = []
      let cur = ''
      for (const token of tokens) {
        if (cur && ctx.measureText(cur + token).width > availableW) { out.push(cur.trimEnd()); cur = token.trimStart() }
        else cur += token
        while (ctx.measureText(cur).width > availableW && cur.length > 1) {
          let cut = cur.length - 1
          while (cut > 1 && ctx.measureText(cur.slice(0, cut)).width > availableW) cut -= 1
          out.push(cur.slice(0, cut)); cur = cur.slice(cut)
        }
      }
      if (cur) out.push(cur)
      return out
    }
    const out: string[] = []
    let cur = ''
    for (const ch of Array.from(line)) {
      if (cur && ctx.measureText(cur + ch).width > availableW) { out.push(cur); cur = ch }
      else cur += ch
    }
    if (cur) out.push(cur)
    return out
  }
  const lines = text.split('\n').flatMap((line) => wrapLine(line))
  const shownLines = overflow === 'ellipsis' && availableW > 0
    ? lines.map((line) => {
        if (ctx.measureText(line).width <= availableW) return line
        let cur = line
        while (cur.length > 1 && ctx.measureText(cur + ellipsis).width > availableW) cur = cur.slice(0, -1)
        return cur + ellipsis
      })
    : lines
  const widths = shownLines.map((line) => ctx.measureText(line).width)
  const contentW = Math.max(0, ...widths)
  const contentH = shownLines.length * lineHeight
  const boxW = (configuredWidth > 0 ? configuredWidth : contentW) + pad[1]! + pad[3]!
  const boxH = (num(style.height, 0) > 0 ? num(style.height, 0) : contentH) + pad[0]! + pad[2]!
  const halfW = Math.max(0, num(itemStyle.width, 8)) / 2
  const halfH = Math.max(0, num(itemStyle.height, 8)) / 2
  const pos = String(style.position || 'top')
  const distance = num(style.distance, 5)
  let anchorX = nodeLayout.x + num(style.offsetX, 0)
  let anchorY = nodeLayout.y + num(style.offsetY, 0)
  let align: CanvasTextAlign = 'center'
  let baseline: CanvasTextBaseline = 'middle'
  if (pos === 'top') {
    anchorY -= halfH + distance
    baseline = 'bottom'
  } else if (pos === 'bottom') {
    anchorY += halfH + distance
    baseline = 'top'
  } else if (pos === 'left') {
    anchorX -= halfW + distance
    align = 'right'
  } else if (pos === 'right') {
    anchorX += halfW + distance
    align = 'left'
  } else if (pos === 'inside') {
    align = 'center'
    baseline = 'middle'
  }
  if (style.align === 'left' || style.align === 'center' || style.align === 'right') align = style.align
  if (style.vAlign === 'top' || style.vAlign === 'middle' || style.vAlign === 'bottom') baseline = style.vAlign === 'middle' ? 'middle' : style.vAlign === 'top' ? 'top' : 'bottom'
  let boxX = anchorX
  if (align === 'center') boxX -= boxW / 2
  else if (align === 'right' || align === 'end') boxX -= boxW
  let boxY = anchorY
  if (baseline === 'middle') boxY -= boxH / 2
  else if (baseline === 'bottom') boxY -= boxH
  const customDraw = String(style.draw || '').trim()
  if (customDraw) {
    ctx.restore()
    callListFunction(customDraw, ['g', 'info', 'data', 'view'], [
      ctx,
      {
        text,
        lines,
        rect: { x: boxX, y: boxY, width: boxW, height: boxH },
        labelRect: { x: boxX, y: boxY, width: boxW, height: boxH },
        data: item.raw,
        style,
        params: config,
        defaultDraw: () => undefined,
      },
      node,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    return
  }
  const rot = (num(style.rotate, 0) * Math.PI) / 180
  if (rot) {
    const cx = boxX + boxW / 2
    const cy = boxY + boxH / 2
    ctx.translate(cx, cy)
    ctx.rotate(rot)
    ctx.translate(-cx, -cy)
  }
  if (String(style.background || '').trim()) {
    ctx.save()
    ctx.fillStyle = treePaint(ctx, style.background, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
    const radius = Math.max(0, num(style.cornerRadius, 0))
    ctx.beginPath()
    if (radius > 0 && typeof (ctx as unknown as { roundRect?: (...a: unknown[]) => void }).roundRect === 'function') {
      ;(ctx as unknown as { roundRect: (...a: unknown[]) => void }).roundRect(boxX, boxY, boxW, boxH, radius)
    } else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.fill()
    ctx.restore()
  }
  const borderWidth = Math.max(0, num(style.borderWidth, 0))
  if (borderWidth > 0 && String(style.borderColor || '').trim()) {
    ctx.save()
    ctx.lineWidth = borderWidth
    ctx.strokeStyle = treePaint(ctx, style.borderColor, boxX, boxY, boxW, boxH, '#ffffff')
    ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => num(v, 0)) : [])
    ctx.lineDashOffset = num(style.borderDashOffset, 0)
    const radius = Math.max(0, num(style.cornerRadius, 0))
    ctx.beginPath()
    if (radius > 0 && typeof (ctx as unknown as { roundRect?: (...a: unknown[]) => void }).roundRect === 'function') {
      ;(ctx as unknown as { roundRect: (...a: unknown[]) => void }).roundRect(boxX, boxY, boxW, boxH, radius)
    } else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.stroke()
    ctx.restore()
  }
  const shadowColor = String(style.shadowColor || '').trim()
  if (shadowColor && num(style.shadowBlur, 0) > 0) {
    ctx.shadowColor = shadowColor
    ctx.shadowBlur = num(style.shadowBlur, 6)
    ctx.shadowOffsetX = num(style.shadowOffsetX, 3)
    ctx.shadowOffsetY = num(style.shadowOffsetY, 3)
  }
  ctx.fillStyle = treePaint(ctx, style.color, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
  ctx.textAlign = align
  ctx.textBaseline = baseline
  const startX = align === 'center' ? boxX + boxW / 2 : align === 'right' || align === 'end' ? boxX + boxW - pad[1]! : boxX + pad[3]!
  const startY = baseline === 'middle' ? boxY + boxH / 2 - contentH / 2 : baseline === 'bottom' ? boxY + boxH - pad[2]! - contentH : boxY + pad[0]!
  if (overflow === 'clip' && configuredWidth > 0) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(boxX + pad[3]!, boxY + pad[0]!, Math.max(1, boxW - pad[1]! - pad[3]!), Math.max(1, boxH - pad[0]! - pad[2]!))
    ctx.clip()
  }
  shownLines.forEach((line, index) => {
    ctx.fillText(line, startX, startY + lineHeight * (index + 0.5))
  })
  if (overflow === 'clip' && configuredWidth > 0) ctx.restore()
  ctx.restore()
  void item
  void config
}

function tidyDisabled(node: Node2D, item: TidyTreeItemData, config: TidyTreeConfig): boolean {
  if (item.disabled) return true
  const code = String(config.isDisabled || '').trim()
  if (!code) return false
  const res = callListFunction(code, ['info', 'data', 'view'], [
    { data: item.raw, name: item.name, value: item.value },
    item.raw,
    { width: node.width, height: node.height, id: node.id, name: node.name },
  ])
  return Boolean(res)
}

function edgePathPolyline(ctx: CanvasRenderingContext2D, edge: TidyTreeEdge, config: TidyTreeConfig): void {
  const p0 = edgePoint(edge.parentX, edge.parentY, edge.parentKey, edge, config, true)
  const p1 = edgePoint(edge.childX, edge.childY, edge.childKey, edge, config, false)
  const orient = edge.orient
  const pos = config.edgeForkCornerReverse ? 1 - config.edgeForkPosition : config.edgeForkPosition
  const horizontal = orient === 'LR' || orient === 'RL'
  const forkPrimary = horizontal ? p0.x + (p1.x - p0.x) * pos : p0.y + (p1.y - p0.y) * pos
  ctx.beginPath()
  ctx.moveTo(p0.x, p0.y)
  if (horizontal) {
    const corner = Math.min(config.edgeForkCornerRadius, Math.abs(p1.y - p0.y) / 2, Math.abs(forkPrimary - p0.x))
    if (corner > 0) {
      const dirX = Math.sign(forkPrimary - p0.x) || 1
      const dirY = Math.sign(p1.y - p0.y) || 1
      ctx.lineTo(forkPrimary - dirX * corner, p0.y)
      ctx.quadraticCurveTo(forkPrimary, p0.y, forkPrimary, p0.y + dirY * corner)
      ctx.lineTo(forkPrimary, p1.y - dirY * corner)
      ctx.quadraticCurveTo(forkPrimary, p1.y, forkPrimary + dirX * corner, p1.y)
    } else {
      ctx.lineTo(forkPrimary, p0.y)
      ctx.lineTo(forkPrimary, p1.y)
    }
    ctx.lineTo(p1.x, p1.y)
  } else {
    const corner = Math.min(config.edgeForkCornerRadius, Math.abs(p1.x - p0.x) / 2, Math.abs(forkPrimary - p0.y))
    if (corner > 0) {
      const dirY = Math.sign(forkPrimary - p0.y) || 1
      const dirX = Math.sign(p1.x - p0.x) || 1
      ctx.lineTo(p0.x, forkPrimary - dirY * corner)
      ctx.quadraticCurveTo(p0.x, forkPrimary, p0.x + dirX * corner, forkPrimary)
      ctx.lineTo(p1.x - dirX * corner, forkPrimary)
      ctx.quadraticCurveTo(p1.x, forkPrimary, p1.x, forkPrimary + dirY * corner)
    } else {
      ctx.lineTo(p0.x, forkPrimary)
      ctx.lineTo(p1.x, forkPrimary)
    }
    ctx.lineTo(p1.x, p1.y)
  }
}

function edgePoint(centerX: number, centerY: number, key: string, edge: TidyTreeEdge, config: TidyTreeConfig, isFrom: boolean): { x: number; y: number } {
  const itemStyle = isFrom ? edge.parentStyle ?? {} : edge.childStyle ?? {}
  const width = Math.max(0, num(itemStyle.width, 8))
  const height = Math.max(0, num(itemStyle.height, 8))
  if (edge.layout === 'radial') return { x: centerX, y: centerY }
  void key
  if (edge.orient === 'LR') return { x: centerX + (isFrom ? width / 2 : -width / 2), y: centerY }
  if (edge.orient === 'RL') return { x: centerX + (isFrom ? -width / 2 : width / 2), y: centerY }
  if (edge.orient === 'TB') return { x: centerX, y: centerY + (isFrom ? height / 2 : -height / 2) }
  if (edge.orient === 'BT') return { x: centerX, y: centerY + (isFrom ? -height / 2 : height / 2) }
  void config
  return { x: centerX, y: centerY }
}

function drawEdge(ctx: CanvasRenderingContext2D, edge: TidyTreeEdge, config: TidyTreeConfig, alpha: number, dashOffset: number, parentStyle: TidyTreeRecord, childStyle: TidyTreeRecord): void {
  const style = edge.style
  const width = Math.max(0, num(style.width, 1))
  const colorRaw = style.color
  if (width <= 0 || !colorRaw) return
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.lineWidth = width
  ctx.strokeStyle = treePaint(ctx, colorRaw, 0, 0, nodeWidthHack(config), nodeHeightHack(config), 'rgb(66,117,255)')
  ctx.setLineDash(Array.isArray(style.pattern) ? style.pattern.map((v: unknown) => num(v, 0)) : [])
  ctx.lineDashOffset = dashOffset + 0
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const styledEdge: TidyTreeEdge = { ...edge, parentStyle, childStyle }
  if (edge.layout === 'radial') {
    const p0 = { x: edge.parentX, y: edge.parentY }
    const p1 = { x: edge.childX, y: edge.childY }
    const dx = p1.x - p0.x
    const dy = p1.y - p0.y
    const curv = num(style.curveness, 0.5)
    const midX = (p0.x + p1.x) / 2
    const midY = (p0.y + p1.y) / 2
    const nx = -dy * curv * 0.35
    const ny = dx * curv * 0.35
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    if (config.edgeShape === 'curve') ctx.quadraticCurveTo(midX + nx, midY + ny, p1.x, p1.y)
    else {
      const rp = Math.hypot(p0.x - config.width * 0, p0.y)
      void rp
      ctx.quadraticCurveTo(midX, midY, p1.x, p1.y)
    }
    ctx.stroke()
    ctx.restore()
    return
  }
  if (config.edgeShape === 'curve') {
    const p0 = edgePoint(edge.parentX, edge.parentY, edge.parentKey, styledEdge, config, true)
    const p1 = edgePoint(edge.childX, edge.childY, edge.childKey, styledEdge, config, false)
    const curv = num(style.curveness, 0.5)
    const horizontal = edge.orient === 'LR' || edge.orient === 'RL'
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    if (horizontal) {
      const midX = p0.x + (p1.x - p0.x) * (0.5 + curv * 0.5)
      const midX2 = p0.x + (p1.x - p0.x) * (0.5 - curv * 0.5)
      ctx.bezierCurveTo(midX, p0.y, midX2, p1.y, p1.x, p1.y)
    } else {
      const midY = p0.y + (p1.y - p0.y) * (0.5 + curv * 0.5)
      const midY2 = p0.y + (p1.y - p0.y) * (0.5 - curv * 0.5)
      ctx.bezierCurveTo(p0.x, midY, p1.x, midY2, p1.x, p1.y)
    }
    ctx.stroke()
  } else {
    edgePathPolyline(ctx, styledEdge, config)
    ctx.stroke()
  }
  ctx.restore()
}
function nodeWidthHack(config: TidyTreeConfig) { return config.width > 0 ? config.width : 300 }
function nodeHeightHack(config: TidyTreeConfig) { return config.height > 0 ? config.height : 300 }


function drawRoundedFill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number, fill: string | CanvasGradient): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

function drawTidyScrollbars(ctx: CanvasRenderingContext2D, config: TidyTreeConfig, w: number, h: number): void {
  const sb = asRecord(config.scrollbarStyle)
  if (sb.scrollable === false && sb.pannable === false) return
  if (sb.autoHideScrollbar) return
  const rawWidth = Math.max(0, num(sb.scrollbarWidth, 4))
  if (rawWidth <= 0) return
  const minDim = Math.min(w, h)
  const width = sb.scrollbarWidthAbsolute ? rawWidth : Math.max(1, Math.round(rawWidth * minDim / 300))
  const interactive = Math.max(width, num(sb.scrollbarInteractiveSize, width))
  const gap = Math.max(0, num(sb.scrollbarGap, 0))
  const padRaw = Array.isArray(sb.padding) ? sb.padding : [0, 0, 0, 0]
  const pad = [num(padRaw[0], 0), num(padRaw[1], 0), num(padRaw[2], 0), num(padRaw[3], 0)]
  const track = asRecord(sb.trackStyle)
  const trackColor = str(track.color, '') || 'rgba(255,255,255,0.08)'
  const thumbColor = str(sb.scrollbarColor, '') || 'rgba(23,139,255,0.60)'
  const extend = num(track.extendSize, 0)
  const radiusRaw = Array.isArray(track.cornerRadius) ? num(track.cornerRadius[0], 0) : num(track.cornerRadius, 0)
  const radius = Math.max(0, radiusRaw)
  const auto = asRecord(sb.autoScrollStyle)
  const direction = str(auto.direction, '').toLowerCase()
  const step = num(auto.step, 1)
  const walk = Math.max(0.05, Math.min(0.9, num(auto.walkDistance, 20) / 100))
  const drawBar = (vertical: boolean) => {
    const length = vertical
      ? Math.max(0, h - pad[0]! - pad[2]! - extend * 2)
      : Math.max(0, w - pad[3]! - pad[1]! - extend * 2)
    if (length <= 0) return
    const thickness = Math.max(width, interactive * 0.75)
    const x = vertical ? w - pad[1]! - gap - thickness : pad[3]! + extend
    const y = vertical ? pad[0]! + extend : h - pad[2]! - gap - thickness
    const tw = vertical ? thickness : length
    const th = vertical ? length : thickness
    const trackFill = treePaint(ctx, trackColor, x, y, tw, th, 'rgba(255,255,255,0.08)')
    drawRoundedFill(ctx, x, y, tw, th, radius, trackFill)
    const thumbLen = Math.max(thickness, length * walk)
    const shiftDir = vertical ? (direction.includes('down') ? 1 : direction.includes('up') ? -1 : 0) : (direction.includes('right') ? 1 : direction.includes('left') ? -1 : 0)
    const available = Math.max(0, length - thumbLen)
    const offset = available * Math.max(-0.5, Math.min(0.5, shiftDir * step * 0.05)) + (available > 0 ? available * 0.25 : 0)
    const thumbFill = treePaint(ctx, thumbColor, x, y, tw, th, 'rgba(23,139,255,0.60)')
    if (vertical) drawRoundedFill(ctx, x, y + offset, thickness, Math.min(length, thumbLen), radius, thumbFill)
    else drawRoundedFill(ctx, x + offset, y, Math.min(length, thumbLen), thickness, radius, thumbFill)
  }
  if (sb.scrollable !== false) drawBar(true)
  if (sb.pannable !== false) drawBar(false)
}

export function drawTidyTree(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: TidyTreeImageMap = {},
  options: {
    layout?: TidyTreeResolvedLayout
    expanded?: Record<string, boolean>
    hoveredKey?: string | null
    selectedKeys?: string[]
    progress?: number
    dashOffset?: number
  } = {},
): void {
  const config = options.layout?.config ?? resolveTidyTreeConfig(node.widgetConfig ?? {}, node)
  const layout = options.layout ?? resolveTidyTreeLayout(node, config, { expanded: options.expanded })
  const w = layout.w
  const h = layout.h
  const progress = options.progress === undefined ? 1 : Math.max(0, Math.min(1, Number(options.progress) || 0))
  const hoveredKey = options.hoveredKey ?? null
  const selectedKeys = options.selectedKeys ?? []
  const dashOffset = options.dashOffset ?? 0
  ctx.save()
  ctx.clearRect(0, 0, w, h)

  const focusMode = String(config.hoverStyle.focus || 'none')
  const hoveredNode = hoveredKey ? layout.nodeMap.get(hoveredKey) : undefined
  const focusSet = new Set<string>()
  if (hoveredNode && focusMode !== 'none') {
    if (focusMode === 'self') focusSet.add(hoveredNode.key)
    else if (focusMode === 'ancestor') {
      focusSet.add(hoveredNode.key)
      let cur: TidyTreeLayoutNode | undefined = hoveredNode
      while (cur?.parentKey) {
        const parent: TidyTreeLayoutNode | undefined = layout.nodeMap.get(cur.parentKey)
        if (!parent) break
        focusSet.add(parent.key)
        cur = parent
      }
    } else if (focusMode === 'descendant') {
      focusSet.add(hoveredNode.key)
      const stack = [hoveredNode]
      while (stack.length) {
        const cur = stack.pop()!
        for (const childKey of cur.childrenKeys) {
          const child = layout.nodeMap.get(childKey)
          if (child) {
            focusSet.add(child.key)
            stack.push(child)
          }
        }
      }
    }
  }
  const focusActive = Boolean(hoveredNode && focusMode !== 'none')
  const blurOpacity = Math.max(0, Math.min(1, num(config.hoverStyle.blurOpacity, 0.5)))

  const disabledMap = new Map<string, boolean>()
  for (const n of layout.nodes) disabledMap.set(n.key, tidyDisabled(node, n.item, config))
  const nodeStyleCache = new Map<string, TidyTreeRecord>()
  const labelStyleCache = new Map<string, TidyTreeRecord>()
  const lineStyleCache = new Map<string, TidyTreeRecord>()
  for (const n of layout.nodes) {
    const hovered = n.key === hoveredKey
    const disabled = disabledMap.get(n.key) ?? false
    nodeStyleCache.set(n.key, resolveTidyItemStyle(n.item, config, { isLeaf: n.isLeaf, hovered, disabled }))
    labelStyleCache.set(n.key, resolveTidyLabelStyle(n.item, config, { isLeaf: n.isLeaf, hovered, disabled }))
    lineStyleCache.set(n.key, resolveTidyLineStyle(n.item, config, { hovered, disabled }))
  }

  for (const edge of layout.edges) {
    const parentNode = layout.nodeMap.get(edge.parentKey)
    const childNode = layout.nodeMap.get(edge.childKey)
    if (!parentNode || !childNode) continue
    const focusMember = !focusActive || focusSet.has(edge.parentKey) || focusSet.has(edge.childKey)
    const alpha = focusActive && !focusMember ? blurOpacity : 1
    const style = lineStyleCache.get(edge.parentKey) ?? edge.style
    drawEdge(ctx, { ...edge, style }, config, alpha, dashOffset, nodeStyleCache.get(edge.parentKey) ?? parentNode.itemStyle, nodeStyleCache.get(edge.childKey) ?? childNode.itemStyle)
  }

  for (const n of layout.nodes) {
    const focusMember = !focusActive || focusSet.has(n.key)
    const alpha = (focusActive && !focusMember ? blurOpacity : 1) * progress
    const itemStyle = nodeStyleCache.get(n.key) ?? n.itemStyle
    const width = Math.max(0, num(itemStyle.width, 8))
    const height = Math.max(0, num(itemStyle.height, 8))
    const x = n.x
    const y = n.y
    const disabled = disabledMap.get(n.key) ?? false
    const hovered = n.key === hoveredKey
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    if (num(itemStyle.rotate, 0)) ctx.rotate((num(itemStyle.rotate, 0) * Math.PI) / 180)
    const shadowColor = String(itemStyle.shadowColor || '').trim()
    if (shadowColor && num(itemStyle.shadowBlur, 0) > 0) {
      ctx.shadowColor = shadowColor
      ctx.shadowBlur = num(itemStyle.shadowBlur, 0)
      ctx.shadowOffsetX = num(itemStyle.shadowOffsetX, 0)
      ctx.shadowOffsetY = num(itemStyle.shadowOffsetY, 0)
    }
    const customDraw = String(itemStyle.draw || '').trim()
    const defaultDraw = () => {
      ctx.save()
      if (shadowColor && num(itemStyle.shadowBlur, 0) > 0) {
        ctx.shadowColor = shadowColor
        ctx.shadowBlur = num(itemStyle.shadowBlur, 0)
        ctx.shadowOffsetX = num(itemStyle.shadowOffsetX, 0)
        ctx.shadowOffsetY = num(itemStyle.shadowOffsetY, 0)
      }
      const imageUrl = String(itemStyle.image || '').trim()
      const image = imageUrl ? images[imageUrl] : null
      if (image) {
        ctx.drawImage(image, -width / 2, -height / 2, Math.max(1, width), Math.max(1, height))
      } else if (itemStyle.color) {
        const radius = Math.max(0, num(itemStyle.cornerRadius, 4))
        const borderWidth = Math.max(0, num(itemStyle.borderWidth, 1))
        const collapsed = n.item.children.length > 0 && !n.expanded
        ctx.beginPath()
        if (radius > 0 && typeof (ctx as unknown as { roundRect?: (...a: unknown[]) => void }).roundRect === 'function') {
          ;(ctx as unknown as { roundRect: (...a: unknown[]) => void }).roundRect(-width / 2, -height / 2, width, height, radius)
        } else ctx.rect(-width / 2, -height / 2, width, height)
        if (collapsed) {
          ctx.fillStyle = treePaint(ctx, itemStyle.color, -width / 2, -height / 2, width, height, 'rgb(105,193,242)')
          ctx.fill()
        } else if (borderWidth > 0) {
          ctx.lineWidth = borderWidth
          ctx.strokeStyle = treePaint(ctx, itemStyle.color, -width / 2, -height / 2, width, height, 'rgb(105,193,242)')
          ctx.stroke()
        }
      }
      ctx.restore()
    }
    if (customDraw) {
      callListFunction(customDraw, ['g', 'info', 'data', 'view'], [
        ctx,
        { rect: { x: -width / 2, y: -height / 2, width, height }, data: n.item.raw, params: config, defaultDraw },
        node,
        { width: node.width, height: node.height, id: node.id, name: node.name },
      ])
    } else defaultDraw()
    ctx.restore()

    if (config.checkMode && !disabled) {
      const ci = config.checkIconStyle
      const cw = Math.max(0, num(ci.width, 15))
      const ch = Math.max(0, num(ci.height, 15))
      const pos = String(ci.position || 'left')
      const dist = num(ci.distance, 5)
      let cx = x + num(ci.offsetX, 0)
      let cy = y + num(ci.offsetY, 0)
      if (pos === 'left') cx = x - width / 2 - dist - cw / 2
      else if (pos === 'right') cx = x + width / 2 + dist + cw / 2
      else if (pos === 'top') cy = y - height / 2 - dist - ch / 2
      else if (pos === 'bottom') cy = y + height / 2 + dist + ch / 2
      const descendantKeys = collectDescendantKeys(n, layout.nodeMap)
      const selectedSelf = selectedKeys.includes(n.key)
      const selectedDesc = descendantKeys.filter((k) => selectedKeys.includes(k)).length
      const half = !selectedSelf && selectedDesc > 0 && selectedDesc < descendantKeys.length
      const iconKey = selectedSelf || selectedDesc === descendantKeys.length ? String(ci.checkIcon || '') : half ? String(ci.halfCheckIcon || '') : String(ci.uncheckIcon || '')
      ctx.save()
      ctx.globalAlpha = alpha * (disabled ? 0.5 : 1)
      const img = iconKey && !/^drawing\./i.test(iconKey) ? images[iconKey] : null
      if (img) {
        ctx.drawImage(img, cx - cw / 2, cy - ch / 2, cw, ch)
      } else {
        const tokenKey = iconKey || (selectedSelf || selectedDesc === descendantKeys.length ? 'drawing.check' : half ? 'drawing.halfCheck' : 'drawing.uncheck')
        drawCdpCheckIcon(ctx, tokenKey, cx - cw / 2, cy - ch / 2, cw, ch)
      }
      ctx.restore()
    }

    const labelStyle = labelStyleCache.get(n.key) ?? n.labelStyle
    if (labelStyle.visible) {
      const labelInfo = { data: n.item.raw, node, view: { width: node.width, height: node.height, id: node.id, name: node.name } }
      const text = formatTidyText(n.item.name, n.item.value, labelStyle, labelInfo)
      drawTidyLabel(ctx, node, n, labelStyle, text, alpha, config)
    }
    void hovered
    void disabled
  }

  drawTidyScrollbars(ctx, config, w, h)

  if (config.loading) {
    const ls = config.loadingStyle
    ctx.save()
    ctx.fillStyle = treePaint(ctx, ls.background, 0, 0, w, h, 'rgba(28,37,48,0.80)')
    ctx.fillRect(0, 0, w, h)
    const lw = Math.max(1, num(ls.width, 64))
    const lh = Math.max(1, num(ls.height, 64))
    const lx = w / 2 - lw / 2 + num(ls.offsetX, 0)
    const ly = h / 2 - lh / 2 + num(ls.offsetY, 0)
    const imageKey = String(ls.image || '')
    const image = images[imageKey]
    if (image) ctx.drawImage(image, lx, ly, lw, lh)
    else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = Math.max(2, Math.min(lw, lh) * 0.08)
      ctx.beginPath()
      ctx.arc(w / 2 + num(ls.offsetX, 0), h / 2 + num(ls.offsetY, 0), Math.max(6, Math.min(lw, lh) * 0.3), 0, Math.PI * 1.4)
      ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
}

function collectDescendantKeys(node: TidyTreeLayoutNode, map: Map<string, TidyTreeLayoutNode>): string[] {
  const out: string[] = []
  const stack = [node]
  while (stack.length) {
    const cur = stack.pop()!
    for (const childKey of cur.childrenKeys) {
      const child = map.get(childKey)
      if (child) {
        out.push(childKey)
        stack.push(child)
      }
    }
  }
  return out
}

export function tidyTreeLabelStyleWithDefaults(style: TidyTreeRecord): TidyTreeRecord {
  return { ...DEFAULT_TIDY_LABEL_STYLE, ...style }
}
