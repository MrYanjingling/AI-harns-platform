import type { Node2D } from '@twin-studio/schema'
import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  getSunburstLabel,
  mergeSunburstItemStyle,
  mergeSunburstLabelStyle,
  resolveSunburstConfig,
  resolveSunburstLayout,
  type SunburstArc,
  type SunburstConfig,
  type SunburstItemData,
  type SunburstLayout,
} from './sunburstStyle'

export type SunburstImageMap = Record<string, HTMLImageElement | null>

export function collectSunburstImageUrls(config: SunburstConfig, _items: SunburstItemData[]): string[] {
  const urls = new Set<string>()
  const add = (value: unknown) => {
    const raw = typeof value === 'string' ? value.trim() : ''
    if (raw && (/^(https?:|data:|blob:|\/|\.\/)/i.test(raw) || raw.startsWith('drawing.'))) urls.add(raw)
  }
  add(config.toolTipImage)
  add(config.loadingStyle.image)
  return Array.from(urls)
}

function hasPaintValue(value: unknown): boolean {
  return Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim().length > 0
}
function gradientPackToCss(pack: unknown[]): string | null {
  const kind = pack[0]
  if (kind === 'linear') {
    const x1 = Number(pack[1]) || 0
    const y1 = Number(pack[2]) || 0
    const x2 = Number(pack[3]) || 0
    const y2 = Number(pack[4]) || 0
    let deg = (Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI
    if (deg < 0) deg += 360
    const stops: string[] = []
    for (let i = 5; i + 1 < pack.length; i += 2) stops.push(`${String(pack[i + 1] ?? '#69c1f2')} ${Math.round((Number(pack[i]) || 0) * 1000) / 10}%`)
    return stops.length > 0 ? `linear-gradient(${Math.round(deg)}deg, ${stops.join(', ')})` : null
  }
  if (kind === 'radial') {
    const cx = Math.round((Number(pack[1]) || 0.5) * 10000) / 100
    const cy = Math.round((Number(pack[2]) || 0.5) * 10000) / 100
    const stops: string[] = []
    for (let i = 4; i + 1 < pack.length; i += 2) stops.push(`${String(pack[i + 1] ?? '#69c1f2')} ${Math.round((Number(pack[i]) || 0) * 1000) / 10}%`)
    return stops.length > 0 ? `radial-gradient(circle at ${cx}% ${cy}%, ${stops.join(', ')})` : null
  }
  return null
}
function paintValueToCss(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (Array.isArray(value)) {
    const css = gradientPackToCss(value)
    if (css) return css
  }
  return fallback
}
function canvasPaint(ctx: CanvasRenderingContext2D, value: unknown, x: number, y: number, w: number, h: number, fallback: string): string | CanvasGradient {
  const raw = paintValueToCss(value, fallback)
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
  const grad = ctx.createRadialGradient(x + (w * paint.cx) / 100, y + (h * paint.cy) / 100, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75)
  for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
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
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(rest)
  return {
    fontSize: match ? Math.max(6, Number(match[1]) || 14) : 14,
    fontFamily: match ? match[2]!.trim() : rest || 'arial, sans-serif',
    fontWeight,
    fontStyle,
  }
}

function point(cx: number, cy: number, r: number, angle: number) {
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r }
}

function traceArcSector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r0Input: number,
  rInput: number,
  startAngle: number,
  endAngle: number,
  innerCornerRadius: number,
  outerCornerRadius: number,
): void {
  const r0 = Math.max(0, Math.min(r0Input, rInput))
  const r = Math.max(r0, rInput)
  const sweep = Math.abs(endAngle - startAngle)
  if (sweep <= 0.0001 || r <= 0.01) return
  if (sweep >= Math.PI * 2 - 0.0001) {
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2, false)
    if (r0 > 0.01) ctx.arc(cx, cy, r0, Math.PI * 2, 0, true)
    ctx.closePath()
    return
  }
  const dir = endAngle >= startAngle ? 1 : -1
  const thickness = Math.max(0, r - r0)
  const oc = Math.max(0, Math.min(outerCornerRadius, thickness / 2))
  const ic = Math.max(0, Math.min(innerCornerRadius, r0 > 0.01 ? Math.min(thickness / 2, r0) : 0))
  const oa = r > 0 ? Math.min(sweep / 2, oc / r) : 0
  const ia = r0 > 0 ? Math.min(sweep / 2, ic / r0) : 0
  const aStart = startAngle + dir * oa
  const aEnd = endAngle - dir * oa
  ctx.beginPath()
  if (r0 <= 0.01) {
    const pStart = point(cx, cy, r, startAngle)
    ctx.moveTo(cx, cy)
    ctx.lineTo(pStart.x, pStart.y)
    ctx.arc(cx, cy, r, startAngle, endAngle, dir < 0)
    ctx.lineTo(cx, cy)
    ctx.closePath()
    return
  }
  const outerStart = point(cx, cy, r, aStart)
  const outerEnd = point(cx, cy, r, aEnd)
  const innerEnd = point(cx, cy, r0, endAngle - dir * ia)
  const innerStart = point(cx, cy, r0, startAngle + dir * ia)
  ctx.moveTo(outerStart.x, outerStart.y)
  ctx.arc(cx, cy, r, aStart, aEnd, dir < 0)
  ctx.quadraticCurveTo(outerEnd.x, outerEnd.y, innerEnd.x, innerEnd.y)
  ctx.arc(cx, cy, r0, endAngle - dir * ia, startAngle + dir * ia, dir > 0)
  ctx.quadraticCurveTo(innerStart.x, innerStart.y, outerStart.x, outerStart.y)
  ctx.lineJoin = 'round'
  ctx.closePath()
}

function applyShadow(ctx: CanvasRenderingContext2D, style: Record<string, any>): void {
  const blur = Math.max(0, Number(style.shadowBlur) || 0)
  const color = String(style.shadowColor || '')
  if (blur > 0 && color.trim()) {
    ctx.shadowColor = color
    ctx.shadowBlur = blur
    ctx.shadowOffsetX = Number(style.shadowOffsetX) || 0
    ctx.shadowOffsetY = Number(style.shadowOffsetY) || 0
  }
}

function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
}

function arcPaint(ctx: CanvasRenderingContext2D, arc: SunburstArc, style: Record<string, any>, fallback: unknown): string | CanvasGradient {
  const raw = paintValueToCss(hasPaintValue(style.color) ? style.color : hasPaintValue(arc.color) ? arc.color : fallback, '#69c1f2')
  if (style.gradientFromCenter) {
    const paint = parsePaint(raw, '#69c1f2')
    if (paint.type !== 'color') {
      const grad = ctx.createRadialGradient(arc.cx, arc.cy, Math.max(0, arc.r0), arc.cx, arc.cy, Math.max(1, arc.r))
      for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
      return grad
    }
  }
  const box = Math.max(1, arc.r * 2)
  return canvasPaint(ctx, raw, arc.cx - arc.r, arc.cy - arc.r, box, box, '#69c1f2')
}

function formatLabel(node: Node2D, arc: SunburstArc, style: Record<string, any>): string {
  const name = getSunburstLabel(arc.item)
  let text = String(style.formatter || name)
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [
      { name, value: arc.value, percent: arc.percent, data: arc.item.raw, item: arc.item },
      node,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  const percent = `${(arc.percent * 100).toFixed(2)}%`
  return text
    .replace(/\{a\}/g, name)
    .replace(/\{b\}/g, String(arc.value))
    .replace(/\{c\}/g, percent)
    .replace(/\{value\}/g, String(arc.value))
    .replace(/\{percent\}/g, percent)
    .replace(/\{name\}/g, name)
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, overflow: string, ellipsis: string): string[] {
  const lines = String(text).split('\n')
  if (maxWidth <= 0) return lines
  const out: string[] = []
  const ell = ellipsis || '...'
  for (const line of lines) {
    if (overflow === 'break' || overflow === 'breakWord') {
      const words = overflow === 'breakWord' ? line.split(/(\s+)/) : Array.from(line)
      let current = ''
      for (const word of words) {
        const next = current + word
        if (current && ctx.measureText(next).width > maxWidth) {
          out.push(current)
          current = word.trimStart()
        } else {
          current = next
        }
      }
      if (current) out.push(current)
      continue
    }
    if (ctx.measureText(line).width <= maxWidth || overflow !== 'ellipsis') {
      out.push(line)
      continue
    }
    let lo = 0
    let hi = line.length
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2)
      if (ctx.measureText(line.slice(0, mid) + ell).width <= maxWidth) lo = mid
      else hi = mid - 1
    }
    out.push(lo > 0 ? line.slice(0, lo) + ell : ell)
  }
  return out
}

interface SunburstRichSegment {
  text: string
  style: Record<string, any>
  font: string
  width: number
}
function sunburstRichMap(style: Record<string, any>): Map<string, Record<string, any>> {
  const map = new Map<string, Record<string, any>>()
  if (!Array.isArray(style.rich)) return map
  for (const entry of style.rich) {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, any> : null
    const name = rec ? String(rec.styleName || '').trim() : ''
    if (name && rec) map.set(name, rec)
  }
  return map
}
function parseSunburstRichLine(ctx: CanvasRenderingContext2D, line: string, richMap: Map<string, Record<string, any>>, baseFont: string, baseColor: unknown): SunburstRichSegment[] {
  const segments: SunburstRichSegment[] = []
  const pattern = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  let last = 0
  let match: RegExpExecArray | null
  const pushText = (value: string, style: Record<string, any>) => {
    if (!value) return
    const font = `${style.font || baseFont}`
    ctx.save()
    ctx.font = font
    const width = ctx.measureText(value).width
    ctx.restore()
    segments.push({ text: value, style: { ...style, color: style.color ?? baseColor }, font, width })
  }
  while ((match = pattern.exec(line))) {
    if (match.index > last) pushText(line.slice(last, match.index), {})
    const rich = richMap.get(match[1]!)
    if (rich && String(rich.type || 'text') !== 'image') pushText(match[2] ?? '', rich)
    else pushText(match[0], {})
    last = pattern.lastIndex
  }
  if (last < line.length) pushText(line.slice(last), {})
  if (segments.length === 0) pushText('', {})
  return segments
}

function drawArcLabel(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  arc: SunburstArc,
  style: Record<string, any>,
  config: SunburstConfig,
  isHovered: boolean,
): void {
  if (!style.visible) return
  if (arc.angle < (Math.max(0, config.minShowLabelAngle) * Math.PI) / 180) return
  const text = formatLabel(node, arc, style)
  if (!text) return
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const padding = Array.isArray(style.padding) ? style.padding.map((v: unknown) => Number(v) || 0) : [0, 0, 0, 0]
  const pt = padding[0] ?? 0
  const pr = padding[1] ?? pt
  const pb = padding[2] ?? pt
  const pl = padding[3] ?? pr
  ctx.save()
  ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
  const rawMaxWidth = Number(style.width) > 0 ? Number(style.width) - pl - pr : 0
  const richMap = sunburstRichMap(style)
  const richActive = richMap.size > 0 && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(text)
  const layoutText = richActive ? text.replace(/\{([A-Za-z0-9_-]+)\|([^}]*)\}/g, '$2') : text
  const lines = fitText(ctx, layoutText, rawMaxWidth, String(style.overflow || 'clip'), String(style.ellipsis || '...'))
  const contentW = Math.max(0, ...lines.map((l) => ctx.measureText(l).width))
  const lineH = Number(style.lineHeight) > 0 ? Number(style.lineHeight) : Math.max(1, font.fontSize * 1.2)
  const contentH = lines.length * lineH
  const boxW = (Number(style.width) > 0 ? Number(style.width) : contentW + pl + pr)
  const boxH = (Number(style.height) > 0 ? Number(style.height) : contentH + pt + pb)
  const inside = style.position !== 'outside'
  const radius = inside ? (arc.r0 + arc.r) / 2 : arc.r + Math.max(0, Number(style.distance) || 0)
  const anchor = point(arc.cx, arc.cy, radius, arc.midAngle)
  const x = anchor.x + (inside ? 0 : 0)
  const y = anchor.y
  const align = String(style.align || 'center')
  const vAlign = String(style.vAlign || 'middle')
  const boxX = x - (align === 'left' ? 0 : align === 'right' ? boxW : boxW / 2)
  const boxY = y - (vAlign === 'top' ? 0 : vAlign === 'bottom' ? boxH : boxH / 2)
  let rotation = 0
  if (style.rotateType === 'tangential') rotation = arc.midAngle + Math.PI / 2
  else if (style.rotateType === 'radial') rotation = arc.midAngle + (arc.midAngle > Math.PI / 2 && arc.midAngle < (Math.PI * 3) / 2 ? Math.PI : 0)
  else rotation = (Number(style.rotate) || 0) * Math.PI / 180
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.translate(-x, -y)
  clearShadow(ctx)
  if (String(style.background || '').trim()) {
    ctx.save()
    ctx.fillStyle = canvasPaint(ctx, style.background, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
    const cr = Math.max(0, Number(style.cornerRadius) || 0)
    ctx.beginPath()
    if (cr > 0 && typeof (ctx as any).roundRect === 'function') (ctx as any).roundRect(boxX, boxY, boxW, boxH, cr)
    else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.fill()
    ctx.restore()
  }
  if (Number(style.borderWidth) > 0 && String(style.borderColor || '').trim()) {
    ctx.save()
    ctx.strokeStyle = String(style.borderColor)
    ctx.lineWidth = Math.max(0, Number(style.borderWidth) || 0)
    ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map(Number) : [])
    ctx.lineDashOffset = Number(style.borderDashOffset) || 0
    ctx.beginPath()
    if (typeof (ctx as any).roundRect === 'function') (ctx as any).roundRect(boxX, boxY, boxW, boxH, Math.max(0, Number(style.cornerRadius) || 0))
    else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.stroke()
    ctx.restore()
  }
  if (style.shadowColor && Number(style.shadowBlur) > 0) applyShadow(ctx, style)
  ctx.textAlign = align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'
  ctx.textBaseline = 'middle'
  const textX = align === 'left' ? boxX + pl : align === 'right' ? boxX + boxW - pr : boxX + boxW / 2
  const totalH = lines.length * lineH
  const startY = boxY + pt + (boxH - pt - pb - totalH) / 2 + lineH / 2
  const shouldClip = Number(style.width) > 0 || Number(style.height) > 0 || String(style.overflow || 'clip') === 'clip'
  if (shouldClip) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(boxX + pl, boxY + pt, Math.max(0, boxW - pl - pr), Math.max(0, boxH - pt - pb))
    ctx.clip()
  }
  const baseColor = style.color || 'rgb(255,255,255)'
  const rawLines = text.split('\n')
  lines.forEach((line, idx) => {
    const lineY = startY + idx * lineH
    if (richActive && rawLines[idx] !== undefined && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(rawLines[idx]!)) {
      const segments = parseSunburstRichLine(ctx, rawLines[idx]!, richMap, `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`, baseColor)
      const lineWidth = segments.reduce((sum, seg) => sum + seg.width, 0)
      let x = textX
      if (align === 'left') x = boxX + pl
      else if (align === 'right') x = boxX + boxW - pr - lineWidth
      else x = boxX + boxW / 2 - lineWidth / 2
      for (const seg of segments) {
        ctx.save()
        ctx.font = seg.font
        ctx.fillStyle = canvasPaint(ctx, seg.style.color ?? baseColor, x, lineY - lineH / 2, Math.max(1, seg.width), lineH, 'rgb(255,255,255)')
        ctx.textAlign = 'left'
        ctx.fillText(seg.text, x, lineY)
        ctx.restore()
        x += seg.width
      }
    } else {
      ctx.fillStyle = canvasPaint(ctx, baseColor, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
      ctx.fillText(line, textX, lineY)
    }
  })
  if (shouldClip) ctx.restore()
  clearShadow(ctx)
  const customDraw = String(style.draw || '').trim()
  if (customDraw) {
    const sectorBox = { x: Math.min(arc.cx - arc.r, arc.cx + arc.r), y: Math.min(arc.cy - arc.r, arc.cy + arc.r), width: arc.r * 2, height: arc.r * 2 }
    callListFunction(customDraw, ['g', 'info', 'data', 'view'], [
      ctx,
      { data: arc.item.raw, value: arc.value, percent: arc.percent, item: arc.item, sectorRect: sectorBox, startAngle: arc.startAngle, endAngle: arc.endAngle, angle: arc.angle, labelRect: { x: boxX, y: boxY, width: boxW, height: boxH }, isHovering: isHovered },
      node,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
  }
  ctx.restore()
}

function isArcRelated(hovered: SunburstLayout['arcs'][number] | null, arc: SunburstArc, focus: string): boolean {
  if (!hovered) return true
  if (focus === 'none') return true
  if (hovered.item.id === arc.item.id) return true
  if (focus === 'self') return false
  if (focus === 'ancestor') {
    let parent = hovered.item.parent
    while (parent) {
      if (parent.id === arc.item.id) return true
      parent = parent.parent
    }
    return false
  }
  if (focus === 'descendant') {
    let parent = arc.item.parent
    while (parent) {
      if (parent.id === hovered.item.id) return true
      parent = parent.parent
    }
    return false
  }
  return true
}

export interface DrawSunburstOptions {
  currentRootId?: string | null
  hoveredId?: string | null
  progress?: number
}

export function drawSunburst(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  _images: SunburstImageMap = {},
  options: DrawSunburstOptions = {},
): SunburstLayout {
  const config = resolveSunburstConfig(node.widgetConfig ?? {}, node)
  const layout = resolveSunburstLayout(node, config, undefined, options.currentRootId)
  const progress = Math.max(0, Math.min(1, options.progress ?? 1))
  ctx.save()
  ctx.clearRect(0, 0, node.width, node.height)
  if (config.showRing && config.ringBackground.trim()) {
    const r0 = Math.max(0, ...layout.arcs.map((arc) => Math.min(arc.r0, arc.r)))
    const r = Math.max(layout.innerRadius, ...layout.arcs.map((arc) => Math.max(arc.r0, arc.r)))
    if (r > r0) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(layout.cx, layout.cy, r, 0, Math.PI * 2, false)
      ctx.arc(layout.cx, layout.cy, r0, Math.PI * 2, 0, true)
      ctx.closePath()
      ctx.fillStyle = canvasPaint(ctx, config.ringBackground, layout.cx - r, layout.cy - r, r * 2, r * 2, 'rgba(0,0,0,0)')
      ctx.fill()
      ctx.restore()
    }
  }
  const hoveredArc = options.hoveredId ? layout.arcs.find((arc) => arc.item.id === options.hoveredId) ?? null : null
  const focus = config.hoverStyle.focus
  const blurOpacity = Math.max(0, Math.min(1, config.hoverStyle.blurOpacity))
  layout.arcs.forEach((baseArc) => {
    const arc: SunburstArc = progress < 1
      ? { ...baseArc, endAngle: baseArc.startAngle + (baseArc.endAngle - baseArc.startAngle) * progress, angle: baseArc.angle * progress, midAngle: baseArc.startAngle + (baseArc.endAngle - baseArc.startAngle) * progress / 2 }
      : baseArc
    if (arc.angle <= 0.00001) return
    const isHovered = hoveredArc?.item.id === arc.item.id
    const related = isArcRelated(hoveredArc, arc, focus)
    if (!related && blurOpacity <= 0) return
    const style = mergeSunburstItemStyle(config, arc.depth, arc.item, isHovered)
    ctx.save()
    ctx.globalAlpha *= related ? 1 : blurOpacity
    applyShadow(ctx, style)
    traceArcSector(ctx, arc.cx, arc.cy, arc.r0, arc.r, arc.startAngle, arc.endAngle, Number(style.innerCornerRadius) || 0, Number(style.outerCornerRadius) || 0)
    ctx.fillStyle = arcPaint(ctx, arc, style, arc.color)
    ctx.fill()
    clearShadow(ctx)
    if ((Number(style.borderWidth) || 0) > 0) {
      ctx.strokeStyle = canvasPaint(ctx, style.borderColor || arc.borderColor, arc.cx - arc.r, arc.cy - arc.r, arc.r * 2, arc.r * 2, '#ffffff')
      ctx.lineWidth = Math.max(0, Number(style.borderWidth) || 0)
      ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map(Number) : [])
      ctx.lineDashOffset = Number(style.borderDashOffset) || 0
      ctx.lineCap = (style.borderCap === 'round' || style.borderCap === 'square' ? style.borderCap : 'butt') as CanvasLineCap
      ctx.lineJoin = (style.borderJoin === 'round' || style.borderJoin === 'bevel' ? style.borderJoin : 'miter') as CanvasLineJoin
      if (style.innerBorderVisible === false) {
        ctx.beginPath()
        ctx.arc(arc.cx, arc.cy, Math.max(0.1, arc.r), arc.startAngle, arc.endAngle, arc.endAngle < arc.startAngle)
        ctx.stroke()
      } else {
        ctx.stroke()
      }
    }
    const customDraw = String(style.draw || '').trim()
    if (customDraw) {
      const sectorRect = { x: arc.cx - arc.r, y: arc.cy - arc.r, width: arc.r * 2, height: arc.r * 2 }
      callListFunction(customDraw, ['g', 'info', 'data', 'view'], [
        ctx,
        { data: arc.item.raw, value: arc.value, percent: arc.percent, item: arc.item, sectorRect, startAngle: arc.startAngle, endAngle: arc.endAngle, angle: arc.angle, isHovering: isHovered },
        node,
        { width: node.width, height: node.height, id: node.id, name: node.name },
      ])
    }
    ctx.restore()
  })
  if (progress >= 1) {
    layout.arcs.forEach((arc) => {
      const isHovered = hoveredArc?.item.id === arc.item.id
      const related = isArcRelated(hoveredArc, arc, focus)
      if (!related && blurOpacity <= 0) return
      const style = mergeSunburstLabelStyle(config, arc.depth, arc.item, isHovered)
      ctx.save()
      ctx.globalAlpha *= related ? 1 : blurOpacity
      drawArcLabel(ctx, node, arc, style, config, isHovered)
      ctx.restore()
    })
  }
  if (progress >= 1 && String(config.draw || '').trim()) {
    callListFunction(config.draw, ['g', 'info', 'data', 'view'], [
      ctx,
      { center: { x: layout.cx, y: layout.cy }, radius: { innerRadius: layout.innerRadius, outerRadius: layout.outerRadius }, startAngle: layout.startAngle, totalAngle: layout.totalAngle, data: node },
      node,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
  }
  if (config.loading) {
    const ls = config.loadingStyle
    ctx.save()
    ctx.fillStyle = canvasPaint(ctx, ls.background, 0, 0, node.width, node.height, 'rgba(28,37,48,0.80)')
    ctx.fillRect(0, 0, node.width, node.height)
    const imgUrl = String(ls.image || '')
    const img = imgUrl ? _images[imgUrl] : null
    const lw = Math.max(1, Number(ls.width) || 64)
    const lh = Math.max(1, Number(ls.height) || 64)
    const lx = node.width / 2 - lw / 2 + (Number(ls.offsetX) || 0)
    const ly = node.height / 2 - lh / 2 + (Number(ls.offsetY) || 0)
    if (img) ctx.drawImage(img, lx, ly, lw, lh)
    ctx.restore()
  }
  ctx.restore()
  return layout
}
