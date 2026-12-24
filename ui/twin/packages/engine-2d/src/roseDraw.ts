import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import { resolveRoseLayout, rosePrecision, type RoseConfig, type RoseRecord } from './roseStyle'
import type { Node2D } from '@twin-studio/schema'

export type RoseImageMap = Record<string, HTMLImageElement | null>

function num(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }

export function collectRoseImageUrls(config: RoseConfig, items: Array<{ raw: RoseRecord }> = []): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => { if (typeof v === 'string' && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim()) }
  add(config.backImageStyle.icon); add(config.loadingStyle.image); add(config.toolTipImage); add(config.emptyStyle.image)
  add(config.itemStyle.splitBorderImage); add(config.innerLabelStyle.icon); add(config.outerLabelStyle.icon)
  add(config.legendStyle.iconStyle?.icon); add(config.legendStyle.itemStyle?.backgroundImage); add(config.legendStyle.toolTipImage)
  items.forEach((it) => {
    const raw = it.raw ?? {}
    const style = raw.itemStyle && typeof raw.itemStyle === 'object' ? raw.itemStyle : {}
    add(style.splitBorderImage)
    const inner = raw.innerLabelStyle && typeof raw.innerLabelStyle === 'object' ? raw.innerLabelStyle : {}
    const outer = raw.outerLabelStyle && typeof raw.outerLabelStyle === 'object' ? raw.outerLabelStyle : {}
    add(inner.icon); add(outer.icon)
  })
  return Array.from(urls)
}

function parseFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '14px arial, sans-serif').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return { fontSize: match ? Math.max(6, Number(match[1]) || 14) : 14, fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif' }
}

function paint(ctx: CanvasRenderingContext2D, value: unknown, x: number, y: number, w: number, h: number, fallback: string): string | CanvasGradient {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback
  if (!/^(linear-gradient|radial-gradient)\(/i.test(raw)) return raw
  const p = parsePaint(raw, fallback)
  if (p.type === 'color') return p.color
  if (p.type === 'linear') {
    const rad = (p.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * w + Math.abs(dy) * h) / 2
    const cx = x + w / 2
    const cy = y + h / 2
    const grad = ctx.createLinearGradient(cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len)
    for (const stop of p.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
    return grad
  }
  const grad = ctx.createRadialGradient(x + (w * p.cx) / 100, y + (h * p.cy) / 100, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75)
  for (const stop of p.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
}

function fadeColor(value: string, alpha: number): string {
  const raw = String(value || '').trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw)
  if (hex) {
    const h = hex[1]!
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
    const r = parseInt(full.slice(0, 2), 16), g = parseInt(full.slice(2, 4), 16), b = parseInt(full.slice(4, 6), 16)
    return `rgba(${r},${g},${b},${alpha})`
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(raw)
  if (rgb) {
    const parts = rgb[1]!.split(',').map((v) => Number(v.trim()))
    if (parts.length >= 3 && parts.slice(0, 3).every((v) => Number.isFinite(v))) return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`
  }
  return `rgba(255,255,255,${alpha})`
}

function formatLabel(node: Node2D, name: string, value: number, share: number, style: RoseRecord): string {
  const precision = rosePrecision(style.percentPrecision)
  const pct = `${(share * 100).toFixed(precision)}%`
  const template = String(style.formatter || '')
  let text = template
    ? template.replace(/\{a\}/g, name).replace(/\{b\}/g, String(value)).replace(/\{c\}/g, pct).replace(/\{d\}/g, pct)
    : name
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [{ name, value, percent: share * 100, data: style }, { name, value }, { width: node.width, height: node.height }])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

function spreadDigits(value: number[]): number[] {
  return Array.isArray(value) ? value.map((v) => Number(v) || 0) : []
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(Math.abs(r), w / 2, h / 2))
  ctx.beginPath()
  if (radius <= 0) { ctx.rect(x, y, w, h); return }
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function drawFillet(ctx: CanvasRenderingContext2D, center: { x: number; y: number }, radius: number, from: { x: number; y: number }, to: { x: number; y: number }) {
  if (radius <= 0) { ctx.lineTo(to.x, to.y); return }
  const a0 = Math.atan2(from.y - center.y, from.x - center.x)
  let d = Math.atan2(to.y - center.y, to.x - center.x) - a0
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  ctx.arc(center.x, center.y, radius, a0, a0 + d, d < 0)
}

function drawSectorPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, start: number, end: number, innerR: number, outerR: number, innerCorner: number, outerCorner: number) {
  const span = end - start
  if (span <= 0.0001 || outerR <= 0) return
  const full = span >= Math.PI * 2 - 0.0001
  if (full) {
    ctx.beginPath()
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2, false)
    if (innerR > 0) ctx.arc(cx, cy, innerR, Math.PI * 2, 0, true)
    ctx.closePath()
    return
  }
  const thickness = Math.max(0, outerR - innerR)
  const half = span / 2
  const sinHalf = Math.max(0, Math.sin(Math.min(Math.PI / 2, half)))
  const outerCap = sinHalf >= 0.999 ? thickness / 2 : (sinHalf * outerR) / (1 + sinHalf)
  const innerCap = innerR > 0 ? (sinHalf >= 0.999 ? thickness / 2 : (sinHalf * innerR) / Math.max(0.001, 1 - sinHalf)) : 0
  const crO = Math.min(Math.max(0, outerCorner), thickness / 2, outerCap)
  const crI = innerR > 0 ? Math.min(Math.max(0, innerCorner), thickness / 2, innerCap) : 0
  const deltaO = crO > 0 ? Math.asin(Math.min(0.999, crO / Math.max(1e-6, outerR - crO))) : 0
  const deltaI = crI > 0 && innerR > 0 ? Math.asin(Math.min(0.999, crI / Math.max(1e-6, innerR + crI))) : 0
  const point = (radius: number, angle: number) => ({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius })
  const tOuter = crO > 0 ? (outerR - crO) * Math.cos(deltaO) : outerR
  const tInner = crI > 0 ? (innerR + crI) * Math.cos(deltaI) : innerR
  const oStartRadial = point(tOuter, start)
  const oStartArc = point(outerR, start + deltaO)
  const oStartCenter = point(outerR - crO, start + deltaO)
  const oEndRadial = point(tOuter, end)
  const oEndArc = point(outerR, end - deltaO)
  const oEndCenter = point(outerR - crO, end - deltaO)
  ctx.beginPath()
  ctx.moveTo(oStartRadial.x, oStartRadial.y)
  if (crO > 0) drawFillet(ctx, oStartCenter, crO, oStartRadial, oStartArc)
  else ctx.lineTo(oStartArc.x, oStartArc.y)
  ctx.arc(cx, cy, outerR, start + deltaO, end - deltaO, false)
  if (crO > 0) drawFillet(ctx, oEndCenter, crO, oEndArc, oEndRadial)
  else ctx.lineTo(oEndRadial.x, oEndRadial.y)
  if (innerR <= 0) {
    ctx.lineTo(cx, cy)
    ctx.closePath()
    return
  }
  const iEndRadial = point(tInner, end)
  const iEndArc = point(innerR, end - deltaI)
  const iEndCenter = point(innerR + crI, end - deltaI)
  const iStartRadial = point(tInner, start)
  const iStartArc = point(innerR, start + deltaI)
  const iStartCenter = point(innerR + crI, start + deltaI)
  ctx.lineTo(iEndRadial.x, iEndRadial.y)
  if (crI > 0) drawFillet(ctx, iEndCenter, crI, iEndRadial, iEndArc)
  else ctx.lineTo(iEndArc.x, iEndArc.y)
  ctx.arc(cx, cy, innerR, end - deltaI, start + deltaI, true)
  if (crI > 0) drawFillet(ctx, iStartCenter, crI, iStartArc, iStartRadial)
  else ctx.lineTo(iStartRadial.x, iStartRadial.y)
  ctx.closePath()
}

function drawTextBlock(ctx: CanvasRenderingContext2D, text: string, style: RoseRecord, x: number, y: number, align: 'left' | 'right' | 'center', images: RoseImageMap, view: { width: number; height: number; id: string; name: string }, item: unknown, defaultDraw: () => void) {
  void defaultDraw
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const pad = spreadDigits(Array.isArray(style.padding) ? style.padding : [0, 0, 0, 0])
  const pt = pad[0] ?? 0, pr = pad[1] ?? pad[0] ?? 0, pb = pad[2] ?? pad[0] ?? 0, pl = pad[3] ?? pad[1] ?? pad[0] ?? 0
  const hasWidth = Number(style.width) > 0
  const hasHeight = Number(style.height) > 0
  const lineHeight = Number(style.lineHeight) > 0 ? Number(style.lineHeight) : font.fontSize * 1.2
  const overflow = String(style.overflow || 'clip')
  const ellipsis = String(style.ellipsis || '...')
  const icon = style.icon ? images[String(style.icon)] : undefined
  const iconW = icon ? Math.max(0, Number(style.iconWidth) || 16) : 0
  const iconH = icon ? Math.max(0, Number(style.iconHeight) || 16) : 0
  const iconGap = icon ? 4 : 0
  const usableWidth = hasWidth ? Math.max(0, Number(style.width) - pl - pr - iconW - iconGap) : Infinity
  ctx.save()
  ctx.font = `${font.fontSize}px ${font.fontFamily}`
  const fitEllipsis = (line: string, maxW: number) => {
    if (!Number.isFinite(maxW) || ctx.measureText(line).width <= maxW) return line
    let content = line
    while (content.length > 0 && ctx.measureText(content + ellipsis).width > maxW) content = content.slice(0, -1)
    return content + ellipsis
  }
  const wrapByChar = (line: string, maxW: number) => {
    if (!Number.isFinite(maxW) || ctx.measureText(line).width <= maxW) return [line]
    const out: string[] = []
    let current = ''
    for (const ch of Array.from(line)) {
      if (current && ctx.measureText(current + ch).width > maxW) { out.push(current); current = ch }
      else current += ch
    }
    if (current) out.push(current)
    return out.length > 0 ? out : ['']
  }
  const wrapByWord = (line: string, maxW: number) => {
    if (!Number.isFinite(maxW) || ctx.measureText(line).width <= maxW) return [line]
    const out: string[] = []
    let current = ''
    for (const word of line.split(/(\s+)/)) {
      if (!word) continue
      if (current && ctx.measureText(current + word).width > maxW) {
        out.push(current.trimEnd())
        current = word.trimStart()
      } else current += word
    }
    if (current) out.push(current.trimEnd())
    return out.length > 0 ? out : ['']
  }
  const rawLines = String(text).split('\n')
  let lines = rawLines
  if (Number.isFinite(usableWidth)) {
    if (overflow === 'break') lines = rawLines.flatMap((line) => wrapByChar(line, usableWidth))
    else if (overflow === 'breakWord') lines = rawLines.flatMap((line) => wrapByWord(line, usableWidth))
    else if (overflow === 'ellipsis') lines = rawLines.map((line) => fitEllipsis(line, usableWidth))
  }
  const textWidth = Math.max(0, ...lines.map((line) => ctx.measureText(line).width))
  const contentW = Number.isFinite(usableWidth) ? Math.min(textWidth, usableWidth) : textWidth
  const measureW = hasWidth ? Number(style.width) : contentW + iconW + iconGap + pl + pr
  const contentH = lines.length * lineHeight
  const measureH = hasHeight ? Number(style.height) : contentH + pt + pb
  let boxX = x
  if (align === 'right') boxX = x - measureW
  else if (align === 'center') boxX = x - measureW / 2
  const boxY = y - measureH / 2
  const radius = Number(style.cornerRadius) || 0
  if (style.background) {
    ctx.save()
    ctx.fillStyle = paint(ctx, style.background, boxX, boxY, measureW, measureH, 'rgba(0,0,0,0)')
    roundRectPath(ctx, boxX, boxY, measureW, measureH, radius)
    ctx.fill()
    ctx.restore()
  }
  if (Number(style.borderWidth) > 0 && style.borderColor) {
    ctx.save()
    ctx.strokeStyle = paint(ctx, style.borderColor, boxX, boxY, measureW, measureH, 'rgba(0,0,0,0)')
    ctx.lineWidth = Number(style.borderWidth) || 0
    ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map(Number).filter((v: number) => v > 0) : [])
    ctx.lineDashOffset = Number(style.borderDashOffset) || 0
    roundRectPath(ctx, boxX, boxY, measureW, measureH, radius)
    ctx.stroke()
    ctx.restore()
  }
  if (icon) {
    const ix = boxX + pl
    const iy = boxY + (measureH - iconH) / 2
    ctx.drawImage(icon, ix, iy, iconW, iconH)
  }
  const textAreaX = boxX + pl + iconW + iconGap
  const availH = Math.max(0, measureH - pt - pb)
  const textTop = boxY + pt + Math.max(0, (availH - contentH) / 2)
  const drawLines = () => {
    ctx.save()
    if (Number.isFinite(usableWidth) && overflow === 'clip') {
      ctx.beginPath()
      ctx.rect(textAreaX, boxY + pt, usableWidth, availH)
      ctx.clip()
    }
    ctx.font = `${font.fontSize}px ${font.fontFamily}`
    ctx.textAlign = align === 'right' ? 'right' : align === 'center' ? 'center' : 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = paint(ctx, style.color, boxX, boxY, measureW, measureH, 'rgb(255,255,255)')
    if (style.shadowColor) {
      ctx.shadowColor = String(style.shadowColor)
      ctx.shadowBlur = Number(style.shadowBlur) || 0
      ctx.shadowOffsetX = Number(style.shadowOffsetX) || 0
      ctx.shadowOffsetY = Number(style.shadowOffsetY) || 0
    }
    const tx = align === 'right' ? boxX + measureW - pr : align === 'center' ? boxX + measureW / 2 : textAreaX
    lines.forEach((line, index) => {
      ctx.fillText(line, tx, textTop + lineHeight * (index + 0.5))
    })
    ctx.restore()
  }
  drawLines()
  ctx.restore()
  if (String(style.draw || '').trim()) callListFunction(String(style.draw), ['g', 'info', 'data', 'view'], [ctx, { text, lines, rect: { x: boxX, y: boxY, width: measureW, height: measureH }, style }, item, view])
}

function parseBoxPadding(value: unknown, fallback: [number, number, number, number] = [0, 0, 0, 0]): [number, number, number, number] {
  if (Array.isArray(value)) {
    const vals = value.map((v) => Number(v) || 0)
    if (vals.length >= 4) return [vals[0]!, vals[1]!, vals[2]!, vals[3]!]
    if (vals.length === 2) return [vals[0]!, vals[1]!, vals[0]!, vals[1]!]
    if (vals.length === 1) return [vals[0]!, vals[0]!, vals[0]!, vals[0]!]
  }
  const n = Number(value)
  if (Number.isFinite(n) && n > 0) return [n, n, n, n]
  return fallback
}

function measureTextBlockBox(text: string, style: RoseRecord): { width: number; height: number; fontSize: number } {
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const pad = parseBoxPadding(style.padding)
  const lineHeight = Number(style.lineHeight) > 0 ? Number(style.lineHeight) : font.fontSize * 1.2
  const lines = String(text).split('\n')
  const approxW = Math.max(font.fontSize, ...lines.map((line) => line.length * font.fontSize * 0.6))
  const width = Number(style.width) > 0 ? Number(style.width) : approxW + pad[1]! + pad[3]!
  const height = Number(style.height) > 0 ? Number(style.height) : lines.length * lineHeight + pad[0]! + pad[2]!
  return { width, height, fontSize: font.fontSize }
}

function tintImage(ctx: CanvasRenderingContext2D, image: CanvasImageSource, x: number, y: number, w: number, h: number, color: string): void {
  if (w <= 0 || h <= 0) return
  const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  const oc = document.createElement('canvas')
  oc.width = Math.max(1, Math.ceil(w * ratio)); oc.height = Math.max(1, Math.ceil(h * ratio))
  const octx = oc.getContext('2d')
  if (!octx) { ctx.drawImage(image, x, y, w, h); return }
  octx.drawImage(image, 0, 0, oc.width, oc.height)
  octx.globalCompositeOperation = 'source-in'
  octx.fillStyle = color
  octx.fillRect(0, 0, oc.width, oc.height)
  ctx.drawImage(oc, x, y, w, h)
}

export interface RoseLegendLayoutItem {
  index: number
  name: string
  label: string
  color: string
  visible: boolean
  raw: RoseRecord
  value: number
  share: number
  x: number
  y: number
  width: number
  height: number
  iconX: number
  iconY: number
  iconW: number
  iconH: number
  textX: number
  textY: number
  labelWidth: number
  labelHeight: number
}

export interface RoseLegendLayout {
  visible: boolean
  box: { x: number; y: number; width: number; height: number }
  items: RoseLegendLayoutItem[]
  overflowX: boolean
  overflowY: boolean
  contentWidth: number
  contentHeight: number
  padding: [number, number, number, number]
}

export function resolveRoseLegendLayout(
  node: Node2D,
  config: RoseConfig,
  slices: Array<{ index: number; name: string; color: string; visible?: boolean; raw: RoseRecord; value: number; share: number }>,
  images: RoseImageMap = {},
  _options: { hoveredIndex?: number | null } = {},
): RoseLegendLayout {
  void images
  const style = asRecord(config.legendStyle)
  const empty: RoseLegendLayout = { visible: false, box: { x: 0, y: 0, width: 0, height: 0 }, items: [], overflowX: false, overflowY: false, contentWidth: 0, contentHeight: 0, padding: [0, 0, 0, 0] }
  if (!style.visible || slices.length === 0) return empty
  const labelStyle = asRecord(style.labelStyle)
  const iconStyle = asRecord(style.iconStyle)
  const itemStyle = asRecord(style.itemStyle)
  const fontPx = parseFont(String(labelStyle.font || '14px arial, sans-serif')).fontSize
  const iconBaseW = Math.max(0, num(iconStyle.width, 0))
  const iconBaseH = Math.max(0, num(iconStyle.height, 0))
  const iconGap = Math.max(0, num(iconStyle.gap, 10))
  const iconOrientation = String(iconStyle.orientation || 'left')
  const autoSize = Boolean(style.autoSize)
  const baseSize = autoSize ? 0 : Math.max(0, num(style.size, 24))
  const iconW = iconBaseW > 0 ? iconBaseW : baseSize > 0 ? baseSize : 12
  const iconH = iconBaseH > 0 ? iconBaseH : baseSize > 0 ? baseSize : 12
  const itemPad = parseBoxPadding(itemStyle.padding, [0, 0, 0, 0])
  const labelPadding = parseBoxPadding(labelStyle.padding, [0, 0, 0, 0])
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const entries: Array<{
    index: number; name: string; label: string; color: string; visible: boolean; raw: RoseRecord; value: number; share: number
    itemW: number; itemH: number; iconW: number; iconH: number; labelW: number; labelH: number; fontSize: number
  }> = []
  for (const slice of slices) {
    const raw = asRecord(slice.raw)
    const precision = rosePrecision(labelStyle.percentPrecision)
    const pct = `${(slice.share * 100).toFixed(precision)}%`
    let label = labelStyle.formatter
      ? String(labelStyle.formatter).replace(/\{a\}/g, slice.name).replace(/\{b\}/g, String(slice.value)).replace(/\{c\}/g, pct).replace(/\{d\}/g, pct)
      : slice.name
    if (String(labelStyle.getFormatter || '').trim()) {
      const custom = callListFunction(String(labelStyle.getFormatter), ['info', 'data', 'view'], [{ name: slice.name, value: slice.value, percent: slice.share * 100, data: raw }, raw, view])
      if (custom !== undefined && custom !== null) label = String(custom)
    }
    const labelBox = measureTextBlockBox(label, { ...labelStyle, padding: labelPadding })
    let itemContentW = labelBox.width
    let itemContentH = Math.max(labelBox.height, fontPx * 1.2)
    if (iconOrientation === 'top' || iconOrientation === 'bottom') {
      itemContentW = Math.max(iconW, labelBox.width)
      itemContentH = iconH + iconGap + labelBox.height
    } else {
      itemContentW = iconW + iconGap + labelBox.width
      itemContentH = Math.max(iconH, labelBox.height)
    }
    if (!autoSize && baseSize > 0) itemContentH = Math.max(itemContentH, baseSize)
    let customW = 0, customH = 0
    if (String(style.getItemSize || '').trim()) {
      const custom = callListFunction(String(style.getItemSize), ['info', 'data', 'view'], [{ name: slice.name, value: slice.value, index: slice.index, data: raw }, raw, view])
      if (typeof custom === 'number' && Number.isFinite(custom)) customW = customH = Math.max(0, custom)
      else if (custom && typeof custom === 'object' && !Array.isArray(custom)) {
        const rec = custom as { width?: unknown; height?: unknown }
        customW = Math.max(0, num(rec.width, 0)); customH = Math.max(0, num(rec.height, 0))
      }
    }
    itemContentW = Math.max(itemContentW, customW)
    itemContentH = Math.max(itemContentH, customH)
    const itemW = itemContentW + itemPad[1]! + itemPad[3]!
    const itemH = itemContentH + itemPad[0]! + itemPad[2]!
    entries.push({
      index: slice.index, name: slice.name, label, color: slice.color, visible: slice.visible !== false, raw, value: slice.value, share: slice.share,
      itemW, itemH, iconW: Math.min(iconW, itemContentW), iconH: Math.min(iconH, itemContentH), labelW: labelBox.width, labelH: labelBox.height, fontSize: fontPx,
    })
  }
  const orientation = String(style.orientation || 'top')
  const boxDir = String(style.boxDirection || 'left-top')
  const isTopBottom = orientation === 'top' || orientation === 'bottom'
  const verticalFlow = !isTopBottom || boxDir.startsWith('top-') || boxDir.startsWith('bottom-')
  const padding = parseBoxPadding(style.padding, [2, 2, 2, 2])
  const pt = padding[0]!, pr = padding[1]!, pb = padding[2]!, pl = padding[3]!
  const hGap = Math.max(0, num(style.hGap, 20))
  const vGap = Math.max(0, num(style.vGap, 5))
  const maxContentW = autoSize ? Number.POSITIVE_INFINITY : Math.max(0, node.width - pl - pr)
  const placed: Array<{ entry: typeof entries[number]; x: number; y: number }> = []
  let contentW = 0, contentH = 0
  if (!verticalFlow) {
    let x = 0, y = 0, rowH = 0, rowMaxW = 0, hasInRow = false
    for (const entry of entries) {
      const nextW = x + (hasInRow ? hGap : 0) + entry.itemW
      if (Number.isFinite(maxContentW) && hasInRow && nextW > maxContentW) {
        rowMaxW = Math.max(rowMaxW, x)
        x = 0; y += rowH + vGap; rowH = 0; hasInRow = false
      }
      if (hasInRow) x += hGap
      placed.push({ entry, x, y })
      x += entry.itemW
      rowH = Math.max(rowH, entry.itemH)
      hasInRow = true
    }
    contentW = Math.max(rowMaxW, x)
    contentH = y + rowH
  } else {
    let y = 0
    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i]!
      placed.push({ entry, x: 0, y })
      contentW = Math.max(contentW, entry.itemW)
      y += entry.itemH + vGap
    }
    contentH = Math.max(0, y - (entries.length > 0 ? vGap : 0))
  }
  const boxW = autoSize ? contentW + pl + pr : Math.min(node.width, contentW + pl + pr)
  const boxH = autoSize ? contentH + pt + pb : Math.min(node.height, contentH + pt + pb)
  const align = String(style.align || 'center')
  const vAlign = String(style.vAlign || 'middle')
  let boxX = 0, boxY = 0
  if (isTopBottom) {
    boxX = align === 'left' ? 0 : align === 'right' ? node.width - boxW : (node.width - boxW) / 2
    boxY = orientation === 'top' ? 0 : node.height - boxH
  } else {
    boxX = orientation === 'left' ? 0 : node.width - boxW
    boxY = vAlign === 'top' ? 0 : vAlign === 'bottom' ? node.height - boxH : (node.height - boxH) / 2
  }
  const offsetX = num(iconStyle.offsetX, 0)
  const offsetY = num(iconStyle.offsetY, 0)
  const items: RoseLegendLayoutItem[] = placed.map(({ entry, x, y }) => {
    const ix = boxX + pl + x + itemPad[3]!
    const iy = boxY + pt + y + itemPad[0]!
    const contentW = entry.itemW - itemPad[1]! - itemPad[3]!
    const contentH = entry.itemH - itemPad[0]! - itemPad[2]!
    let iconX = ix, iconY = iy + (contentH - entry.iconH) / 2
    let textX = ix + entry.iconW + iconGap, textY = iy + contentH / 2
    if (iconOrientation === 'right') {
      textX = ix; iconX = ix + contentW - entry.iconW
    } else if (iconOrientation === 'top') {
      iconX = ix + (contentW - entry.iconW) / 2
      iconY = iy
      textX = ix + (contentW - entry.labelW) / 2
      textY = iy + entry.iconH + iconGap + entry.labelH / 2
    } else if (iconOrientation === 'bottom') {
      iconX = ix + (contentW - entry.iconW) / 2
      iconY = iy + contentH - entry.iconH
      textX = ix + (contentW - entry.labelW) / 2
      textY = iy + entry.labelH / 2
    }
    iconX += offsetX
    iconY += offsetY
    return {
      index: entry.index, name: entry.name, label: entry.label, color: entry.color, visible: entry.visible, raw: entry.raw,
      value: entry.value, share: entry.share,
      x: boxX + pl + x, y: boxY + pt + y, width: entry.itemW, height: entry.itemH,
      iconX, iconY, iconW: entry.iconW, iconH: entry.iconH,
      textX, textY, labelWidth: entry.labelW, labelHeight: entry.labelH,
    }
  })
  const viewportW = Math.max(0, boxW - pl - pr)
  const viewportH = Math.max(0, boxH - pt - pb)
  return {
    visible: true,
    box: { x: boxX, y: boxY, width: boxW, height: boxH },
    items,
    overflowX: contentW > viewportW + 0.5,
    overflowY: contentH > viewportH + 0.5,
    contentWidth: contentW,
    contentHeight: contentH,
    padding,
  }
}

function drawRoseLegendScrollbar(ctx: CanvasRenderingContext2D, layout: RoseLegendLayout, config: RoseConfig): void {
  const sb = asRecord(asRecord(config.legendStyle).scrollbarStyle)
  if (sb.autoHideScrollbar) return
  if (sb.scrollable === false && sb.pannable === false) return
  const rawWidth = Math.max(0, num(sb.scrollbarWidth, 4))
  if (rawWidth <= 0) return
  const minDim = Math.min(layout.box.width, layout.box.height)
  const width = sb.scrollbarWidthAbsolute ? rawWidth : Math.max(1, Math.round(rawWidth * minDim / 300))
  const interactive = Math.max(width, num(sb.scrollbarInteractiveSize, width))
  const thumbThickness = Math.max(1, width)
  const trackThickness = Math.max(thumbThickness, interactive)
  const gap = Math.max(0, num(sb.scrollbarGap, 0))
  const pad = parseBoxPadding(sb.padding, [0, 0, 0, 0])
  const track = asRecord(sb.trackStyle)
  const trackColor = String(track.color || '') || 'rgba(255,255,255,0.08)'
  const thumbColor = String(sb.scrollbarColor || '') || 'rgba(23,139,255,0.60)'
  const extend = num(track.extendSize, 0)
  const radiusRaw = Array.isArray(track.cornerRadius) ? num(track.cornerRadius[0], 0) : num(track.cornerRadius, 0)
  const auto = asRecord(sb.autoScrollStyle)
  const direction = String(auto.direction || '').toLowerCase()
  const step = num(auto.step, 1)
  const speed = Math.max(0, num(sb.scrollSpeed, 1))
  const momentum = sb.momentumScroll !== false
  const pauseHover = auto.pauseWhenHover !== false
  const animationType = String(auto.animationType || 'loop')
  const pauseDuration = Math.max(0, num(auto.pauseDuration, 1000))
  const walk = Math.max(0.05, Math.min(0.9, num(auto.walkDistance, 20) / 100))
  const drawBar = (vertical: boolean, ratio: number) => {
    const b = layout.box
    const length = vertical
      ? Math.max(0, b.height - pad[0]! - pad[2]! - extend * 2 - gap)
      : Math.max(0, b.width - pad[3]! - pad[1]! - extend * 2 - gap)
    if (length <= 0) return
    const x = vertical ? b.x + b.width - pad[1]! - trackThickness : b.x + pad[3]! + extend
    const y = vertical ? b.y + pad[0]! + extend : b.y + b.height - pad[2]! - trackThickness
    const tw = vertical ? trackThickness : length
    const th = vertical ? length : trackThickness
    const ix = vertical ? x + (trackThickness - thumbThickness) / 2 : x
    const iy = vertical ? y : y + (trackThickness - thumbThickness) / 2
    ctx.save()
    ctx.globalAlpha = sb.stopPropagation ? 0.78 : 0.9
    ctx.fillStyle = paint(ctx, trackColor, x, y, tw, th, 'rgba(255,255,255,0.08)')
    roundRectPath(ctx, x, y, tw, th, radiusRaw); ctx.fill()
    const thumbFactor = (momentum ? 1 : 0.72) * (0.75 + Math.min(1.5, speed) * 0.25) * (pauseHover ? 1.05 : 0.9) * (animationType === 'loop' ? 1 : 0.88)
    const thumbLen = Math.max(thumbThickness, Math.min(length, length * walk * Math.max(0.08, Math.min(1, ratio)) * thumbFactor))
    const shift = vertical ? (direction.includes('down') ? 1 : direction.includes('up') ? -1 : 0) : (direction.includes('right') ? 1 : direction.includes('left') ? -1 : 0)
    const avail = Math.max(0, length - thumbLen)
    const phase = animationType === 'loop' ? 0.15 : 0.08
    const pauseShift = Math.min(0.1, pauseDuration / 20000)
    const offset = avail > 0 ? avail * Math.max(0, Math.min(1, phase + shift * step * 0.03 * Math.max(0.2, speed) + (pauseHover ? pauseShift : -pauseShift))) : 0
    ctx.fillStyle = paint(ctx, thumbColor, x, y, tw, th, 'rgba(23,139,255,0.60)')
    if (vertical) roundRectPath(ctx, ix, iy + offset, thumbThickness, Math.min(length, thumbLen), radiusRaw)
    else roundRectPath(ctx, ix + offset, iy, Math.min(length, thumbLen), thumbThickness, radiusRaw)
    ctx.fill()
    ctx.restore()
  }
  if (layout.overflowY && sb.scrollable !== false) drawBar(true, layout.box.height / Math.max(1, layout.contentHeight + layout.padding[0]! + layout.padding[2]!))
  if (layout.overflowX && sb.pannable !== false) drawBar(false, layout.box.width / Math.max(1, layout.contentWidth + layout.padding[1]! + layout.padding[3]!))
}

function drawLegend(ctx: CanvasRenderingContext2D, node: Node2D, config: RoseConfig, slices: Array<{ index: number; name: string; color: string; visible?: boolean; raw: RoseRecord; value: number; share: number }>, images: RoseImageMap, hoveredLegendIndex: number | null = null) {
  const legend = asRecord(config.legendStyle)
  const layout = resolveRoseLegendLayout(node, config, slices, images)
  if (!layout.visible) return
  const iconStyle = asRecord(legend.iconStyle)
  const itemStyle = asRecord(legend.itemStyle)
  const labelStyleRaw = asRecord(legend.labelStyle)
  const hoverStyle = asRecord(legend.hoverStyle)
  const invisibleStyle = asRecord(legend.invisibleStyle)
  const radius = Array.isArray(iconStyle.cornerRadius) ? num(iconStyle.cornerRadius[0], 0) : num(iconStyle.cornerRadius, 0)
  const bgImageKey = String(itemStyle.backgroundImage || '')
  const bgImage = bgImageKey ? images[bgImageKey] : undefined
  const iconKey = String(iconStyle.icon || '')
  const iconImage = iconKey ? images[iconKey] : undefined
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  ctx.save()
  ctx.beginPath()
  ctx.rect(layout.box.x, layout.box.y, layout.box.width, layout.box.height)
  ctx.clip()
  for (const item of layout.items) {
    const hovered = hoveredLegendIndex === item.index
    const labelStyle = { ...labelStyleRaw }
    if (!item.visible && String(invisibleStyle.labelColor || '').trim()) labelStyle.color = invisibleStyle.labelColor
    else if (hovered && String(hoverStyle.labelColor || '').trim()) labelStyle.color = hoverStyle.labelColor
    if (bgImage) ctx.drawImage(bgImage, item.x, item.y, item.width, item.height)
    const iconColor = !item.visible && String(invisibleStyle.iconColor || '').trim() ? invisibleStyle.iconColor : item.color
    if (String(iconStyle.draw || '').trim()) {
      callListFunction(String(iconStyle.draw), ['g', 'info', 'data', 'view'], [ctx, { rect: { x: item.iconX, y: item.iconY, width: item.iconW, height: item.iconH }, item, color: iconColor }, item.raw, view])
    } else if (iconImage) {
      ctx.save()
      roundRectPath(ctx, item.iconX, item.iconY, item.iconW, item.iconH, radius)
      ctx.clip()
      const blend = iconStyle.iconBlend !== false
      if (blend) tintImage(ctx, iconImage, item.iconX, item.iconY, item.iconW, item.iconH, iconColor)
      else ctx.drawImage(iconImage, item.iconX, item.iconY, item.iconW, item.iconH)
      ctx.restore()
    } else {
      ctx.save()
      ctx.fillStyle = paint(ctx, iconColor, item.iconX, item.iconY, item.iconW, item.iconH, '#38bdf8')
      roundRectPath(ctx, item.iconX, item.iconY, item.iconW, item.iconH, radius)
      ctx.fill()
      ctx.restore()
    }
    drawTextBlock(ctx, item.label, labelStyle, item.textX, item.textY, 'left', images, view, item.raw, () => {})
  }
  ctx.restore()
  drawRoseLegendScrollbar(ctx, layout, config)
}

function drawLoading(ctx: CanvasRenderingContext2D, node: Node2D, config: RoseConfig, images: RoseImageMap) {
  const w = node.width, h = node.height
  const ls = config.loadingStyle
  ctx.save()
  ctx.fillStyle = paint(ctx, ls.background, 0, 0, w, h, 'rgba(28,37,48,0.80)')
  ctx.fillRect(0, 0, w, h)
  const loadingImage = images[String(ls.image || '')]
  const lw = Number(ls.width) || 64
  const lh = Number(ls.height) || 64
  const lx = w / 2 - lw / 2 + (Number(ls.offsetX) || 0)
  const ly = h / 2 - lh / 2 + (Number(ls.offsetY) || 0)
  if (loadingImage) ctx.drawImage(loadingImage, lx, ly, lw, lh)
  else if (!ls.image || String(ls.image) === 'drawing.loading') {
    const cx = lx + lw / 2, cy = ly + lh / 2
    const rr = Math.min(lw, lh) * 0.34
    ctx.lineWidth = Math.max(2, rr * 0.22)
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(91,181,249,0.18)'
    ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = '#5bb5f9'
    ctx.beginPath(); ctx.arc(cx, cy, rr, -Math.PI / 2, Math.PI / 6); ctx.stroke()
    ctx.globalAlpha = 0.6
    ctx.beginPath(); ctx.arc(cx, cy, rr, Math.PI / 6, Math.PI * 5 / 6); ctx.stroke()
    ctx.globalAlpha = 0.35
    ctx.beginPath(); ctx.arc(cx, cy, rr, Math.PI * 5 / 6, Math.PI * 3 / 2); ctx.stroke()
  }
  ctx.restore()
}

export function drawRose(ctx: CanvasRenderingContext2D, node: Node2D, images: RoseImageMap = {}, options: { hoveredIndex?: number | null; selectedIndices?: number[]; progress?: number; hiddenIndices?: number[]; hoveredLegendIndex?: number | null } = {}) {
  const progress = options.progress === undefined ? 1 : Math.max(0, Math.min(1, options.progress))
  const layout = resolveRoseLayout(node, options.hoveredIndex ?? null, options.selectedIndices ?? [], progress, options.hiddenIndices ?? [])
  const { config, slices, cx, cy, maxR } = layout
  const w = node.width, h = node.height
  ctx.save()
  ctx.clearRect(0, 0, w, h)

  const isEmptyState = slices.length === 0 || slices.every((slice) => slice.visible === false)
  const backIcon = config.backImageStyle.icon && images[config.backImageStyle.icon]
  if (backIcon && (!isEmptyState || Boolean(config.backImageStyle.isEmptyVisible))) {
    const bw = Number(config.backImageStyle.width) || 130
    const bh = Number(config.backImageStyle.height) || 130
    ctx.drawImage(backIcon, cx - bw / 2 + (Number(config.backImageStyle.offsetX) || 0), cy - bh / 2 + (Number(config.backImageStyle.offsetY) || 0), bw, bh)
  }
  if (config.showRing) {
    const outerR = config.outerRadius <= 1 ? config.outerRadius * maxR : config.outerRadius
    const innerR = config.innerRadius <= 1 ? config.innerRadius * maxR : config.innerRadius
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0, outerR), 0, Math.PI * 2)
    ctx.arc(cx, cy, Math.max(0, innerR), 0, Math.PI * 2, true)
    ctx.fillStyle = paint(ctx, config.ringBackground, cx - outerR, cy - outerR, outerR * 2, outerR * 2, 'rgba(148,163,184,0.14)')
    ctx.fill('evenodd')
    ctx.restore()
  }
  if (isEmptyState) {
    const emptyImage = images[String(config.emptyStyle.image || '')]
    if (emptyImage) {
      const ew = Number(config.emptyStyle.width) || 130, eh = Number(config.emptyStyle.height) || 135
      ctx.drawImage(emptyImage, cx - ew / 2 + (Number(config.emptyStyle.offsetX) || 0), cy - eh / 2 + (Number(config.emptyStyle.offsetY) || 0), ew, eh)
    }
    if (String(config.emptyStyle.label || '')) {
      ctx.fillStyle = '#94a3b8'
      ctx.font = '12px arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(String(config.emptyStyle.label), cx, cy + (Number(config.emptyStyle.height) || 135) / 2 + 8)
    }
    drawLoading(ctx, node, config, images)
    ctx.restore()
    return
  }

  const itemStyle = config.itemStyle
  const outerLabel = config.outerLabelStyle
  const innerLabel = config.innerLabelStyle
  const labelLine = config.labelLineStyle
  const hasHover = options.hoveredIndex !== undefined && options.hoveredIndex !== null
  const focusable = hasHover && Boolean(config.hoverStyle.focusable)
  const blurRaw = Number(config.hoverStyle.blurOpacity)
  const blurOpacity = Number.isFinite(blurRaw) ? Math.max(0, Math.min(1, blurRaw)) : 0.5
  const outerLabels: Array<{ slice: typeof slices[number]; text: string; x: number; y: number; dir: number; sx: number; sy: number; p0: { x: number; y: number }; p1: { x: number; y: number }; p2: { x: number; y: number }; style: RoseRecord; lineStyle: RoseRecord; rotateRad: number }> = []

  const orderedSlices = [...slices].sort((a, b) => Number(Boolean(a.isHovered || a.isSelected)) - Number(Boolean(b.isHovered || b.isSelected)))
  orderedSlices.forEach((slice) => {
    if (slice.span <= 0 || slice.visibleSpan <= 0) return
    const startRad = (slice.startAngle * Math.PI) / 180
    const endRad = (slice.endAngle * Math.PI) / 180
    const midRad = (slice.midAngle * Math.PI) / 180
    const offset = slice.offset
    const ox = Math.cos(midRad) * offset
    const oy = Math.sin(midRad) * offset
    const sx = cx + ox, sy = cy + oy
    const sliceOuterR = slice.outerR + slice.scale
    const rawStyle = slice.raw.itemStyle && typeof slice.raw.itemStyle === 'object' ? slice.raw.itemStyle : {}
    const rawHover = asRecord(slice.raw.hoverStyle)
    const rawSelect = asRecord(slice.raw.selectStyle)
    const hoverItemStyle = asRecord(rawHover.itemStyle)
    const selectItemStyle = asRecord(rawSelect.itemStyle)
    const activeItemStyle = slice.isSelected ? { ...asRecord(config.selectStyle.itemStyle), ...selectItemStyle } : slice.isHovered ? { ...asRecord(config.hoverStyle.itemStyle), ...hoverItemStyle } : {}
    const style = { ...itemStyle, ...asRecord(rawStyle), ...activeItemStyle }
    const innerEffective: RoseRecord = { ...innerLabel, ...asRecord(slice.raw.innerLabelStyle) }
    const outerEffective: RoseRecord = { ...outerLabel, ...asRecord(slice.raw.outerLabelStyle) }
    const lineEffective: RoseRecord = { ...labelLine, ...asRecord(slice.raw.labelLineStyle) }
    if (slice.isSelected) {
      Object.assign(innerEffective, asRecord(config.selectStyle.innerLabelStyle), asRecord(rawSelect.innerLabelStyle))
      Object.assign(outerEffective, asRecord(config.selectStyle.outerLabelStyle), asRecord(rawSelect.outerLabelStyle))
      Object.assign(lineEffective, asRecord(config.selectStyle.labelLineStyle), asRecord(rawSelect.labelLineStyle))
    } else if (slice.isHovered) {
      Object.assign(innerEffective, asRecord(config.hoverStyle.innerLabelStyle), asRecord(rawHover.innerLabelStyle))
      Object.assign(outerEffective, asRecord(config.hoverStyle.outerLabelStyle), asRecord(rawHover.outerLabelStyle))
      Object.assign(lineEffective, asRecord(config.hoverStyle.labelLineStyle), asRecord(rawHover.labelLineStyle))
    }
    ctx.save()
    ctx.globalAlpha = focusable && !slice.isHovered && !slice.isSelected ? blurOpacity : 1
    if (style.shadowColor && Number(style.shadowBlur) > 0) {
      ctx.shadowColor = String(style.shadowColor)
      ctx.shadowBlur = Number(style.shadowBlur) || 0
      ctx.shadowOffsetX = Number(style.shadowOffsetX) || 0
      ctx.shadowOffsetY = Number(style.shadowOffsetY) || 0
    }
    drawSectorPath(ctx, sx, sy, startRad, endRad, slice.innerR, sliceOuterR, Number(style.innerCornerRadius) || 0, Number(style.outerCornerRadius) || 0)
    const baseColor = strStyle(style.color) || slice.color
    let fill: string | CanvasGradient
    if (style.gradientFromCenter) {
      const rawGrad = String(baseColor || '').trim()
      if (/^(linear|radial)-gradient\(/i.test(rawGrad)) {
        const parsed = parsePaint(rawGrad, slice.color)
        if (parsed.type === 'linear') {
          const g = ctx.createLinearGradient(sx + Math.cos(midRad) * slice.innerR, sy + Math.sin(midRad) * slice.innerR, sx + Math.cos(midRad) * sliceOuterR, sy + Math.sin(midRad) * sliceOuterR)
          for (const stop of parsed.stops) g.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
          fill = g
        } else if (parsed.type === 'radial') {
          const g = ctx.createRadialGradient(sx, sy, slice.innerR, sx, sy, sliceOuterR)
          for (const stop of parsed.stops) g.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
          fill = g
        } else fill = parsed.color
      } else {
        const g = ctx.createRadialGradient(sx, sy, slice.innerR, sx, sy, sliceOuterR)
        g.addColorStop(0, baseColor)
        g.addColorStop(1, fadeColor(baseColor, 0))
        fill = g
      }
    } else {
      fill = paint(ctx, baseColor, sx - sliceOuterR, sy - sliceOuterR, sliceOuterR * 2, sliceOuterR * 2, '#38bdf8')
    }
    ctx.fillStyle = fill
    ctx.fill()
    const borderWidth = Math.max(0, Number(style.borderWidth) || 0)
    if (borderWidth > 0) {
      ctx.save()
      if (!(style.innerBorderVisible !== false || slice.innerR === 0)) {
        const span = endRad - startRad
        const ao = Math.min(span / 4, Math.max(0, Number(style.outerCornerRadius) || 0) / Math.max(1, sliceOuterR))
        ctx.beginPath()
        if (span >= Math.PI * 2 - 0.0001) ctx.arc(sx, sy, sliceOuterR, 0, Math.PI * 2, false)
        else ctx.arc(sx, sy, sliceOuterR, startRad + ao, endRad - ao, false)
      } else {
        drawSectorPath(ctx, sx, sy, startRad, endRad, slice.innerR, sliceOuterR, Number(style.innerCornerRadius) || 0, Number(style.outerCornerRadius) || 0)
      }
      ctx.lineWidth = borderWidth
      ctx.strokeStyle = paint(ctx, style.borderColor || slice.borderColor, sx - sliceOuterR, sy - sliceOuterR, sliceOuterR * 2, sliceOuterR * 2, slice.borderColor)
      ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map(Number).filter((v: number) => v > 0) : [])
      ctx.lineDashOffset = Number(style.borderDashOffset) || 0
      ctx.lineCap = style.borderCap === 'square' ? 'square' : style.borderCap === 'round' ? 'round' : 'butt'
      ctx.lineJoin = style.borderJoin === 'bevel' ? 'bevel' : style.borderJoin === 'miter' ? 'miter' : 'round'
      ctx.stroke()
      ctx.restore()
    }
    const splitIcon = style.splitBorderImage && images[String(style.splitBorderImage)]
    if (splitIcon) {
      const sw = Math.max(1, Number(style.splitBorderImageWidth) || 2)
      ;[startRad, endRad].forEach((a) => {
        const x = sx + Math.cos(a) * ((slice.innerR + sliceOuterR) / 2)
        const y = sy + Math.sin(a) * ((slice.innerR + sliceOuterR) / 2)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(a)
        ctx.drawImage(splitIcon, -sw / 2, -(sliceOuterR - slice.innerR) / 2, sw, Math.max(1, sliceOuterR - slice.innerR))
        ctx.restore()
      })
    }
    ctx.restore()
    if (String(style.draw || '').trim()) {
      const sectorRect = { x: sx - sliceOuterR, y: sy - sliceOuterR, width: sliceOuterR * 2, height: sliceOuterR * 2 }
      callListFunction(String(style.draw), ['g', 'info', 'data', 'view'], [ctx, { data: slice, value: slice.value, percent: slice.share * 100, sectorRect, startAngle: slice.startAngle, endAngle: slice.endAngle, angle: slice.span }, slice.raw, { width: node.width, height: node.height, id: node.id, name: node.name }])
    }

    if (innerEffective.visible && slice.span >= Number(config.minShowLabelAngle || 0)) {
      const pos = String(innerEffective.position || 'inside')
      const labelR = pos === 'center' ? 0 : pos === 'tangential' ? sliceOuterR - 12 : (slice.innerR + sliceOuterR) / 2
      const tang = Number(innerEffective.tangentialOffset) || 0
      const lx = sx + Math.cos(midRad) * labelR - Math.sin(midRad) * tang
      const ly = sy + Math.sin(midRad) * labelR + Math.cos(midRad) * tang
      const text = formatLabel(node, slice.name, slice.value, slice.share, innerEffective)
      ctx.save()
      ctx.translate(lx, ly)
      let rot = (Number(innerEffective.rotate) || 0) * Math.PI / 180
      if (innerEffective.rotateType === 'radial') rot += midRad + Math.PI / 2
      else if (innerEffective.rotateType === 'tangential') rot += midRad
      if (rot) ctx.rotate(rot)
      const align = pos === 'tangential' ? 'left' : 'center'
      drawTextBlock(ctx, text, innerEffective, 0, 0, align, images, { width: node.width, height: node.height, id: node.id, name: node.name }, slice.raw, () => {})
      ctx.restore()
    }
    if (outerEffective.visible && slice.span >= Number(config.minShowLabelAngle || 0)) {
      const text = formatLabel(node, slice.name, slice.value, slice.share, outerEffective)
      const dir = Math.cos(midRad) >= 0 ? 1 : -1
      const p0 = { x: sx + Math.cos(midRad) * (sliceOuterR + 4), y: sy + Math.sin(midRad) * (sliceOuterR + 4) }
      const l1 = Number(lineEffective.length1) || 15
      const l2 = Number(lineEffective.length2) || 15
      const p1 = { x: p0.x + dir * l1, y: p0.y }
      const p2 = { x: p1.x + dir * l2, y: p1.y }
      const alignTo = String(outerEffective.alignTo || 'none')
      const edgeDist = Number(outerEffective.edgeDistance) || 0
      const labelX = alignTo === 'edge' ? (dir > 0 ? node.width - edgeDist - 4 : edgeDist + 4) : p2.x + dir * (Number(outerEffective.distanceToLabelLine) || 0)
      const labelY = p2.y + (Number(outerEffective.tangentialOffset) || 0)
      let rotateRad = (Number(outerEffective.rotate) || 0) * Math.PI / 180
      if (outerEffective.rotateType === 'radial') rotateRad += midRad
      else if (outerEffective.rotateType === 'tangential' || outerEffective.position === 'tangential') rotateRad += midRad + Math.PI / 2
      outerLabels.push({ slice, text, x: labelX, y: labelY, dir: alignTo === 'edge' ? -dir : dir, sx, sy, p0, p1, p2, style: outerEffective, lineStyle: lineEffective, rotateRad })
    }
  })

  if (config.avoidLabelOverlap && outerLabels.length > 1) {
    const sorted = [...outerLabels].sort((a, b) => a.y - b.y)
    const minGap = parseFont(String(outerLabel.font || '14px arial, sans-serif')).fontSize + 4
    for (let i = 1; i < sorted.length; i += 1) {
      const curr = sorted[i]!
      const prev = sorted[i - 1]!
      if (curr.y - prev.y < minGap) curr.y = prev.y + minGap
    }
    const last = sorted[sorted.length - 1]!
    const overflow = last.y - (node.height - 4)
    if (overflow > 0) sorted.forEach((entry) => { entry.y -= overflow })
  }
  outerLabels.forEach((entry) => {
    const lineStyle = entry.lineStyle
    if (lineStyle.visible) {
      ctx.save()
      ctx.strokeStyle = paint(ctx, lineStyle.color, entry.p0.x, entry.p0.y, Math.max(1, Math.abs(entry.p2.x - entry.p0.x)), 20, 'rgba(148,163,184,0.55)')
      ctx.lineWidth = Number(lineStyle.width) || 1
      ctx.lineCap = lineStyle.cap === 'butt' ? 'butt' : lineStyle.cap === 'square' ? 'square' : 'round'
      ctx.lineJoin = lineStyle.join === 'bevel' ? 'bevel' : lineStyle.join === 'miter' ? 'miter' : 'round'
      ctx.setLineDash(Array.isArray(lineStyle.pattern) ? lineStyle.pattern.map(Number).filter((v: number) => v > 0) : [])
      ctx.lineDashOffset = Number(lineStyle.dashOffset) || 0
      ctx.beginPath()
      ctx.moveTo(entry.p0.x, entry.p0.y)
      if (lineStyle.smooth) {
        const bend = (entry.p0.x + entry.p1.x) / 2
        const bendY = entry.p0.y + (entry.p1.y - entry.p0.y) * 0.5 - (entry.y === entry.p0.y ? Math.sign(entry.dir || 1) * 6 : 0)
        ctx.quadraticCurveTo(bend, bendY, entry.p1.x, entry.p1.y)
      } else ctx.lineTo(entry.p1.x, entry.p1.y)
      ctx.lineTo(entry.p2.x, entry.p2.y)
      if (entry.y !== entry.p2.y) ctx.lineTo(entry.x, entry.y)
      ctx.stroke()
      ctx.restore()
    }
    const align = entry.dir > 0 ? 'left' : 'right'
    ctx.save()
    ctx.translate(entry.x, entry.y)
    if (entry.rotateRad) ctx.rotate(entry.rotateRad)
    drawTextBlock(ctx, entry.text, entry.style, 0, 0, align, images, { width: node.width, height: node.height, id: node.id, name: node.name }, entry.slice.raw, () => {})
    ctx.restore()
  })

  drawLegend(ctx, node, config, slices, images, options.hoveredLegendIndex ?? null)
  if (config.loading) drawLoading(ctx, node, config, images)
  ctx.restore()
}

function strStyle(v: unknown): string { return typeof v === 'string' ? v.trim() : '' }
function asRecord(v: unknown): RoseRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as RoseRecord) : {} }

export function drawRoseForNode(ctx: CanvasRenderingContext2D, node: Node2D, images: RoseImageMap = {}, options: { hoveredIndex?: number | null; selectedIndices?: number[]; progress?: number } = {}) {
  drawRose(ctx, node, images, options)
}
