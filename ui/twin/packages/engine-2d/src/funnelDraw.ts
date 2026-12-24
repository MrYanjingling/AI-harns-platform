import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  getFunnelItems,
  type FunnelConfig,
  type FunnelDataItem,
  type FunnelRecord,
} from './funnelStyle'

export type FunnelImageMap = Record<string, HTMLImageElement | null>

export interface FunnelPoint {
  x: number
  y: number
}

export interface FunnelLayoutItem {
  key: string
  data: FunnelDataItem
  dataIndex: number
  name: string
  value: number
  percent: number
  color: unknown
  points: [FunnelPoint, FunnelPoint, FunnelPoint, FunnelPoint]
  rowY: number
  rowHeight: number
  contentX: number
  contentWidth: number
  contentMidX: number
  textAnchorPoint: FunnelPoint
  labelText: string
}

export interface FunnelLegendItemLayout {
  index: number
  name: string
  label: string
  color: unknown
  visible: boolean
  data: FunnelDataItem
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
  textW: number
  textH: number
  fontSize: number
}

export interface FunnelLegendLayout {
  visible: boolean
  orientation: string
  box: { x: number; y: number; width: number; height: number }
  reserved: boolean
  items: FunnelLegendItemLayout[]
  overflowX: boolean
  overflowY: boolean
  contentWidth: number
  contentHeight: number
  viewportWidth: number
  viewportHeight: number
  maxScrollX: number
  maxScrollY: number
  padding: [number, number, number, number]
}

export interface FunnelLayout {
  nodeRect: { x: number; y: number; width: number; height: number }
  baseRect: { x: number; y: number; width: number; height: number }
  contentRect: { x: number; y: number; width: number; height: number }
  items: FunnelLayoutItem[]
  padding: [number, number, number, number]
  min: number
  max: number
  gap: number
  legend: FunnelLegendLayout
}

export interface FunnelDrawOptions {
  progress?: number
  hoveredLegendIndex?: number | null
  hiddenLegendIndices?: number[]
  legendScrollX?: number
  legendScrollY?: number
  scrollbarHover?: boolean
  scrollbarPressed?: boolean
}

let measureCanvas: HTMLCanvasElement | null = null
let measureCtx: CanvasRenderingContext2D | null = null

function measureTextWidth(font: string, text: string): number {
  if (typeof document === 'undefined') return text.length * 8
  if (!measureCtx) {
    measureCanvas = document.createElement('canvas')
    measureCtx = measureCanvas.getContext('2d')
  }
  if (!measureCtx) return text.length * 8
  measureCtx.font = fontString(font)
  return measureCtx.measureText(text).width
}

function asRecord(v: unknown): FunnelRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as FunnelRecord) : {}
}

function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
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

function hasPaintValue(value: unknown): boolean {
  return Array.isArray(value) ? value.length > 0 : typeof value === 'string' && value.trim().length > 0
}

export function funnelColorToCss(value: unknown, fallback = '#69c1f2'): string {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (Array.isArray(value)) {
    const css = gradientPackToCss(value)
    if (css) return css
  }
  return fallback
}

function paintFunnel(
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

function adjustColor(value: string, amount: number): string {
  const raw = value.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw)
  if (hex) {
    const h = hex[1]!
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
    const r = parseInt(full.slice(0, 2), 16)
    const g = parseInt(full.slice(2, 4), 16)
    const b = parseInt(full.slice(4, 6), 16)
    const f = amount / 100
    const mix = (c: number) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f))
    return `rgb(${mix(r)},${mix(g)},${mix(b)})`
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(raw)
  if (rgb) {
    const parts = rgb[1]!.split(',').map((x) => Number(x.trim()))
    if (parts.length >= 3 && parts.slice(0, 3).every((x) => Number.isFinite(x))) {
      const f = amount / 100
      const mix = (c: number) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f))
      return `rgb(${mix(parts[0]!)},${mix(parts[1]!)},${mix(parts[2]!)})`
    }
  }
  return raw
}

function normalizeCornerRadii(raw: unknown, fallback = 0): [number, number, number, number] {
  const fallbackNum = Number.isFinite(Number(fallback)) ? Math.max(0, Number(fallback)) : 0
  let values: number[] = []
  if (Array.isArray(raw)) {
    values = raw.map((item) => {
      const n = Number(item)
      return Number.isFinite(n) ? Math.max(0, n) : 0
    })
  } else if (raw !== undefined && raw !== null && raw !== '') {
    const n = Number(raw)
    values = Number.isFinite(n) ? [Math.max(0, n)] : []
  }
  if (values.length >= 4) return [values[0]!, values[1]!, values[2]!, values[3]!]
  if (values.length === 3) return [values[0]!, values[1]!, values[2]!, values[1]!]
  if (values.length === 2) return [values[0]!, values[1]!, values[0]!, values[1]!]
  if (values.length === 1) return [values[0]!, values[0]!, values[0]!, values[0]!]
  return [fallbackNum, fallbackNum, fallbackNum, fallbackNum]
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: unknown) {
  const [tlRaw, trRaw, brRaw, blRaw] = normalizeCornerRadii(radius)
  const limit = Math.max(0, Math.min(Math.abs(w), Math.abs(h)) / 2)
  const tl = Math.min(tlRaw, limit)
  const tr = Math.min(trRaw, limit)
  const br = Math.min(brRaw, limit)
  const bl = Math.min(blRaw, limit)
  ctx.beginPath()
  if (tl <= 0 && tr <= 0 && br <= 0 && bl <= 0) {
    ctx.rect(x, y, w, h)
    return
  }
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + w - tr, y)
  if (tr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + tr)
  ctx.lineTo(x + w, y + h - br)
  if (br > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h)
  ctx.lineTo(x + bl, y + h)
  if (bl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - bl)
  ctx.lineTo(x, y + tl)
  if (tl > 0) ctx.quadraticCurveTo(x, y, x + tl, y)
  ctx.closePath()
}

function roundedPolygonPath(ctx: CanvasRenderingContext2D, points: FunnelPoint[], radius: number) {
  if (points.length < 3) return
  if (radius <= 0) {
    ctx.beginPath()
    ctx.moveTo(points[0]!.x, points[0]!.y)
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i]!.x, points[i]!.y)
    ctx.closePath()
    return
  }
  ctx.beginPath()
  const n = points.length
  for (let i = 0; i < n; i += 1) {
    const prev = points[(i - 1 + n) % n]!
    const cur = points[i]!
    const next = points[(i + 1) % n]!
    const v1x = prev.x - cur.x
    const v1y = prev.y - cur.y
    const v2x = next.x - cur.x
    const v2y = next.y - cur.y
    const l1 = Math.hypot(v1x, v1y)
    const l2 = Math.hypot(v2x, v2y)
    const r = Math.min(radius, l1 / 2, l2 / 2)
    const p1 = l1 > 0 ? { x: cur.x + (v1x / l1) * r, y: cur.y + (v1y / l1) * r } : cur
    const p2 = l2 > 0 ? { x: cur.x + (v2x / l2) * r, y: cur.y + (v2y / l2) * r } : cur
    if (i === 0) ctx.moveTo(p1.x, p1.y)
    else ctx.lineTo(p1.x, p1.y)
    ctx.quadraticCurveTo(cur.x, cur.y, p2.x, p2.y)
  }
  ctx.closePath()
}

function pointsBoundingBox(points: FunnelPoint[]): { x: number; y: number; width: number; height: number } {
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

function pointInPolygon(points: FunnelPoint[], x: number, y: number): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i]!.x
    const yi = points[i]!.y
    const xj = points[j]!.x
    const yj = points[j]!.y
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function formatTemplate(template: string, name: string, value: number, percent: number, precision = 2): string {
  const pct = `${(percent * 100).toFixed(precision)}%`
  return template
    .replace(/\{a\}/g, name)
    .replace(/\{b\}/g, String(value))
    .replace(/\{c\}/g, String(percent))
    .replace(/\{d\}/g, pct)
}

export function formatFunnelLabel(item: FunnelLayoutItem, config: FunnelConfig, _node: Node2D, view: Record<string, unknown>): string {
  const style = config.labelStyle
  let text = style.formatter ? formatTemplate(String(style.formatter || ''), item.name, item.value, item.percent) : item.name
  const code = String(style.getFormatter || '').trim()
  if (code) {
    const custom = callListFunction(code, ['info', 'data', 'view'], [
      { name: item.name, value: item.value, percent: item.percent, data: item.data },
      item.data,
      view,
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

export function formatFunnelTooltip(item: FunnelLayoutItem, config: FunnelConfig, _node: Node2D, view: Record<string, unknown>): string {
  const info = {
    value: item.name,
    name: item.name,
    data: item.data,
    percent: item.percent,
  }
  let template = config.toolTipFormatter || '{a}: {b}'
  const code = config.getToolTipFormatter.trim()
  if (code) {
    const custom = callListFunction(code, ['info', 'data', 'view'], [
      { ...info, value: item.value, name: item.name, percent: item.percent },
      item.data,
      view,
    ])
    if (custom !== undefined && custom !== null) template = String(custom)
  }
  return formatTemplate(template, item.name, item.value, item.percent)
}

interface FunnelRichSegment {
  text: string
  style: FunnelRecord
  tokenType: 'text' | 'image'
  imageKey: string
  imageWidth: number
  imageHeight: number
  width: number
  lineHeight: number
}

interface FunnelRichLine {
  segments: FunnelRichSegment[]
  width: number
  height: number
}

function measureWithFont(ctx: CanvasRenderingContext2D, font: string, text: string): number {
  ctx.save()
  ctx.font = font
  const width = ctx.measureText(text).width
  ctx.restore()
  return width
}

function plainRichText(text: string): string {
  return text.replace(/\{([A-Za-z0-9_-]+)\|([^}]*)\}/g, '$2')
}

function countWrappedPlainLines(text: string, font: string, maxWidth: number, overflow: string): number {
  let count = 0
  for (const rawLine of text.split('\n')) {
    if (!(maxWidth > 0) || measureTextWidth(font, rawLine) <= maxWidth || (overflow !== 'break' && overflow !== 'breakWord')) {
      count += 1
      continue
    }
    if (overflow === 'breakWord' && rawLine.includes(' ')) {
      let current = ''
      for (const word of rawLine.split(' ')) {
        const test = current ? `${current} ${word}` : word
        if (current && measureTextWidth(font, test) > maxWidth) {
          count += 1
          current = word
        } else current = test
      }
      if (current) count += 1
    } else {
      let current = ''
      for (const ch of Array.from(rawLine)) {
        const test = current + ch
        if (current && measureTextWidth(font, test) > maxWidth) {
          count += 1
          current = ch
        } else current = test
      }
      if (current) count += 1
    }
  }
  return Math.max(1, count)
}

function buildRichMap(style: FunnelRecord): Map<string, FunnelRecord> {
  const map = new Map<string, FunnelRecord>()
  if (!Array.isArray(style.rich)) return map
  for (const raw of style.rich) {
    const rec = asRecord(raw)
    const name = String(rec.styleName ?? '').trim()
    if (name) map.set(name, rec)
  }
  return map
}

function makeTextSegment(
  text: string,
  style: FunnelRecord,
  baseFont: string,
  baseLineHeight: number,
): FunnelRichSegment | null {
  if (!text) return null
  const font = fontString(String(style.font || baseFont))
  const width = measureTextWidth(font, text)
  const lineHeight = Math.max(baseLineHeight, num(style.lineHeight, 0))
  return { text, style, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width, lineHeight }
}

function tokenizeRichLine(
  rawLine: string,
  richMap: Map<string, FunnelRecord>,
  baseFont: string,
  baseLineHeight: number,
): FunnelRichSegment[] {
  const segments: FunnelRichSegment[] = []
  const pattern = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(rawLine))) {
    if (match.index > last) {
      const seg = makeTextSegment(rawLine.slice(last, match.index), {}, baseFont, baseLineHeight)
      if (seg) segments.push(seg)
    }
    const name = match[1]!
    const value = match[2] ?? ''
    const rich = richMap.get(name)
    if (!rich) {
      const seg = makeTextSegment(match[0], {}, baseFont, baseLineHeight)
      if (seg) segments.push(seg)
    } else if (String(rich.type || 'text') === 'image') {
      const imageWidth = Math.max(1, num(rich.imageWidth, 12))
      const imageHeight = Math.max(1, num(rich.imageHeight, 12))
      segments.push({
        text: value,
        style: rich,
        tokenType: 'image',
        imageKey: String(rich.image || ''),
        imageWidth,
        imageHeight,
        width: imageWidth,
        lineHeight: Math.max(baseLineHeight, imageHeight),
      })
    } else {
      const seg = makeTextSegment(value, rich, baseFont, baseLineHeight)
      if (seg) segments.push(seg)
    }
    last = pattern.lastIndex
  }
  if (last < rawLine.length) {
    const seg = makeTextSegment(rawLine.slice(last), {}, baseFont, baseLineHeight)
    if (seg) segments.push(seg)
  }
  if (segments.length === 0) {
    const seg = makeTextSegment('', {}, baseFont, baseLineHeight)
    if (seg) segments.push(seg)
  }
  return segments
}

function wrapPlainText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  font: string,
  maxWidth: number,
  overflow: string,
  ellipsis: string,
  lineHeight: number,
): FunnelRichLine[] {
  const lines: FunnelRichSegment[][] = []
  for (const rawLine of rawText.split('\n')) {
    if (maxWidth > 0 && (overflow === 'break' || overflow === 'breakWord')) {
      if (measureWithFont(ctx, font, rawLine) <= maxWidth) {
        lines.push([{ text: rawLine, style: {}, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width: measureWithFont(ctx, font, rawLine), lineHeight }])
        continue
      }
      if (overflow === 'breakWord' && rawLine.includes(' ')) {
        let current = ''
        for (const word of rawLine.split(' ')) {
          const test = current ? `${current} ${word}` : word
          if (current && measureWithFont(ctx, font, test) > maxWidth) {
            lines.push([{ text: current, style: {}, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width: measureWithFont(ctx, font, current), lineHeight }])
            current = word
          } else current = test
        }
        if (current) {
          lines.push([{ text: current, style: {}, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width: measureWithFont(ctx, font, current), lineHeight }])
        }
      } else {
        let current = ''
        for (const ch of Array.from(rawLine)) {
          const test = current + ch
          if (current && measureWithFont(ctx, font, test) > maxWidth) {
            lines.push([{ text: current, style: {}, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width: measureWithFont(ctx, font, current), lineHeight }])
            current = ch
          } else current = test
        }
        if (current) {
          lines.push([{ text: current, style: {}, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width: measureWithFont(ctx, font, current), lineHeight }])
        }
      }
    } else {
      const width = measureWithFont(ctx, font, rawLine)
      lines.push([{ text: rawLine, style: {}, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width, lineHeight }])
    }
  }
  if (lines.length === 0) {
    lines.push([{ text: '', style: {}, tokenType: 'text', imageKey: '', imageWidth: 0, imageHeight: 0, width: 0, lineHeight }])
  }
  const finalLines = maxWidth > 0 && overflow === 'ellipsis'
    ? lines.map((segments) => {
        const line = segments[0]!
        if (line.width <= maxWidth) return segments
        let result = line.text
        while (result.length > 0 && measureWithFont(ctx, font, result + ellipsis) > maxWidth) result = result.slice(0, -1)
        const text = result + ellipsis
        return [{ ...line, text, width: measureWithFont(ctx, font, text) }]
      })
    : lines
  return finalLines.map((segments) => ({
    segments,
    width: segments.reduce((sum, seg) => sum + seg.width, 0),
    height: segments.reduce((max, seg) => Math.max(max, seg.lineHeight), lineHeight),
  }))
}

function wrapRichLine(
  line: FunnelRichLine,
  maxWidth: number,
  overflow: string,
  baseFont: string,
  baseLineHeight: number,
): FunnelRichLine[] {
  if (!(maxWidth > 0) || line.width <= maxWidth) return [line]
  if (overflow !== 'break' && overflow !== 'breakWord') return [line]
  const result: FunnelRichLine[] = []
  let current: FunnelRichSegment[] = []
  let currentWidth = 0
  const pushCurrent = () => {
    if (current.length === 0) return
    result.push({
      segments: current,
      width: currentWidth,
      height: current.reduce((max, seg) => Math.max(max, seg.lineHeight), baseLineHeight),
    })
    current = []
    currentWidth = 0
  }
  for (const segment of line.segments) {
    if (segment.tokenType === 'image') {
      if (current.length > 0 && currentWidth + segment.width > maxWidth) pushCurrent()
      current.push(segment)
      currentWidth += segment.width
      continue
    }
    const font = fontString(String(segment.style.font || baseFont))
    for (const ch of Array.from(segment.text)) {
      const chWidth = measureTextWidth(font, ch)
      if (current.length > 0 && currentWidth + chWidth > maxWidth) pushCurrent()
      const last = current[current.length - 1]
      if (last && last.tokenType === 'text' && last.style === segment.style) {
        const text = last.text + ch
        last.text = text
        last.width += chWidth
      } else {
        current.push({
          text: ch,
          style: segment.style,
          tokenType: 'text',
          imageKey: '',
          imageWidth: 0,
          imageHeight: 0,
          width: chWidth,
          lineHeight: segment.lineHeight,
        })
      }
      currentWidth += chWidth
    }
  }
  pushCurrent()
  return result.length > 0 ? result : [line]
}

function truncateRichLine(
  line: FunnelRichLine,
  maxWidth: number,
  ellipsis: string,
  baseFont: string,
  baseLineHeight: number,
): FunnelRichLine {
  if (!(maxWidth > 0) || line.width <= maxWidth) return line
  const ellipsisWidth = measureTextWidth(baseFont, ellipsis)
  const segments: FunnelRichSegment[] = []
  let remaining = Math.max(0, maxWidth - ellipsisWidth)
  let truncated = false
  for (const segment of line.segments) {
    if (remaining <= 0) {
      truncated = true
      break
    }
    if (segment.width <= remaining) {
      segments.push(segment)
      remaining -= segment.width
      continue
    }
    truncated = true
    if (segment.tokenType === 'text') {
      const font = fontString(String(segment.style.font || baseFont))
      let text = segment.text
      while (text.length > 0 && measureTextWidth(font, text) > remaining) text = text.slice(0, -1)
      if (text) {
        segments.push({ ...segment, text, width: measureTextWidth(font, text) })
      }
    }
    break
  }
  if (truncated) {
    const ell = makeTextSegment(ellipsis, {}, baseFont, baseLineHeight)
    if (ell) segments.push(ell)
  }
  return {
    segments: segments.length > 0 ? segments : (makeTextSegment(ellipsis, {}, baseFont, baseLineHeight) ? [makeTextSegment(ellipsis, {}, baseFont, baseLineHeight)!] : []),
    width: segments.reduce((sum, seg) => sum + seg.width, 0),
    height: segments.reduce((max, seg) => Math.max(max, seg.lineHeight), baseLineHeight),
  }
}

function paintLabelLine(
  ctx: CanvasRenderingContext2D,
  segments: FunnelRichSegment[],
  line: FunnelRichLine,
  align: string,
  anchorX: number,
  centerY: number,
  baseFont: string,
  fallbackColor: unknown,
  images: FunnelImageMap,
): void {
  let x = align === 'center' ? anchorX - line.width / 2 : align === 'right' ? anchorX - line.width : anchorX
  for (const seg of segments) {
    if (seg.tokenType === 'image') {
      const img = seg.imageKey ? images[seg.imageKey] : undefined
      if (img && img.naturalWidth > 0) {
        ctx.drawImage(img, x, centerY - seg.imageHeight / 2, seg.imageWidth, seg.imageHeight)
      }
      x += seg.width
      continue
    }
    const font = fontString(String(seg.style.font || baseFont))
    const color = seg.style.color !== undefined && seg.style.color !== '' ? seg.style.color : fallbackColor
    const segRect = { x, y: centerY - seg.lineHeight / 2, width: Math.max(1, seg.width), height: seg.lineHeight }
    ctx.font = font
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = paintFunnel(ctx, color, segRect, 'rgb(255,255,255)')
    ctx.fillText(seg.text, x, centerY)
    const strokeWidth = Math.max(0, num(seg.style.strokeWidth, 0))
    if (strokeWidth > 0 && String(seg.style.strokeColor || '').trim()) {
      ctx.save()
      ctx.lineWidth = strokeWidth
      ctx.strokeStyle = paintFunnel(ctx, seg.style.strokeColor, segRect, '#ffffff')
      ctx.strokeText(seg.text, x, centerY)
      ctx.restore()
    }
    const decoration = String(seg.style.decoration || '').trim()
    if (decoration === 'underline' || decoration === 'strikethrough' || decoration === 'overline') {
      const lineY = decoration === 'underline' ? centerY + seg.lineHeight * 0.32 : decoration === 'strikethrough' ? centerY : centerY - seg.lineHeight * 0.32
      ctx.save()
      ctx.strokeStyle = paintFunnel(ctx, color, segRect, 'rgb(255,255,255)')
      ctx.lineWidth = Math.max(1, strokeWidth || 1)
      ctx.beginPath()
      ctx.moveTo(x, lineY)
      ctx.lineTo(x + seg.width, lineY)
      ctx.stroke()
      ctx.restore()
    }
    x += seg.width
  }
}

function drawSimpleLabel(
  ctx: CanvasRenderingContext2D,
  _node: Node2D,
  _view: Record<string, unknown>,
  style: FunnelRecord,
  content: string,
  anchor: FunnelPoint,
  position: string,
  data: FunnelDataItem,
  images: FunnelImageMap,
): { x: number; y: number; width: number; height: number } | null {
  if (!style.visible) return null
  ctx.save()
  const rawText = content
  const baseFont = fontString(String(style.font || '14px arial, sans-serif'))
  const parsedFont = parseFont(baseFont)
  const fontSize = parsedFont.fontSize
  const lineHeight = Math.max(1, num(style.lineHeight, 0) || fontSize)
  const padding = Array.isArray(style.padding) ? style.padding.map((x: unknown) => num(x, 0)) : [0, 0, 0, 0]
  const padTop = Math.max(0, padding[0] ?? 0)
  const padRight = Math.max(0, padding[1] ?? 0)
  const padBottom = Math.max(0, padding[2] ?? 0)
  const padLeft = Math.max(0, padding[3] ?? 0)
  const maxWidth = Math.max(0, num(style.width, 0) - padLeft - padRight)
  const overflow = String(style.overflow || 'clip')
  const ellipsis = String(style.ellipsis ?? '...')
  const richMap = buildRichMap(style)
  const richActive = richMap.size > 0 && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(rawText)
  let lines: FunnelRichLine[] = []
  if (richActive) {
    for (const rawLine of rawText.split('\n')) {
      const segments = tokenizeRichLine(rawLine, richMap, baseFont, lineHeight)
      const line: FunnelRichLine = {
        segments,
        width: segments.reduce((sum, seg) => sum + seg.width, 0),
        height: segments.reduce((max, seg) => Math.max(max, seg.lineHeight), lineHeight),
      }
      lines.push(...wrapRichLine(line, maxWidth, overflow, baseFont, lineHeight))
    }
    if (lines.length === 0) {
      lines = [{ segments: [], width: 0, height: lineHeight }]
    }
    if (maxWidth > 0 && overflow === 'ellipsis') {
      lines = lines.map((line) => truncateRichLine(line, maxWidth, ellipsis, baseFont, lineHeight))
    }
  } else {
    lines = wrapPlainText(ctx, rawText, baseFont, maxWidth, overflow, ellipsis, lineHeight)
  }
  const contentWidth = Math.max(0, ...lines.map((line) => line.width))
  const contentHeight = lines.reduce((sum, line) => sum + line.height, 0) || lineHeight
  const boxWidth = Math.max(1, num(style.width, 0) || contentWidth + padLeft + padRight)
  const boxHeight = Math.max(1, num(style.height, 0) || contentHeight + padTop + padBottom)
  let relX = 0
  let relY = -boxHeight / 2
  if (position === 'left') relX = -boxWidth
  else if (position === 'inside') relX = -boxWidth / 2
  const rect = { x: anchor.x + relX, y: anchor.y + relY, width: boxWidth, height: boxHeight }
  const rotate = (num(style.rotate, 0) * Math.PI) / 180

  const paintLabel = () => {
    ctx.save()
    ctx.translate(anchor.x, anchor.y)
    if (rotate) ctx.rotate(rotate)
    const localRect = { x: relX, y: relY, width: boxWidth, height: boxHeight }
    const shadowColor = style.shadowColor
    if (typeof shadowColor === 'string' && shadowColor.trim()) {
      ctx.shadowColor = funnelColorToCss(shadowColor, 'rgba(0,0,0,0.35)')
      ctx.shadowBlur = Math.max(0, num(style.shadowBlur, 6))
      ctx.shadowOffsetX = num(style.shadowOffsetX, 3)
      ctx.shadowOffsetY = num(style.shadowOffsetY, 3)
    }
    const background = style.background
    const hasBackground = Array.isArray(background) ? background.length > 0 : String(background ?? '').trim().length > 0
    if (hasBackground) {
      ctx.save()
      roundRect(ctx, localRect.x, localRect.y, localRect.width, localRect.height, style.cornerRadius)
      ctx.fillStyle = paintFunnel(ctx, background, localRect, 'rgba(0,0,0,0)')
      ctx.fill()
      ctx.restore()
    }
    const borderColor = String(style.borderColor || '').trim()
    const borderWidth = Math.max(0, num(style.borderWidth, 0))
    if (borderColor && borderWidth > 0) {
      ctx.save()
      roundRect(ctx, localRect.x, localRect.y, localRect.width, localRect.height, style.cornerRadius)
      ctx.lineWidth = borderWidth
      ctx.strokeStyle = paintFunnel(ctx, borderColor, localRect, borderColor)
      const pattern = Array.isArray(style.borderPattern) ? style.borderPattern.map((x: unknown) => num(x, 0)).filter((x: number) => x > 0) : []
      if (pattern.length > 0) {
        ctx.setLineDash(pattern.length === 1 ? [pattern[0]!, pattern[0]!] : pattern)
        ctx.lineDashOffset = num(style.borderDashOffset, 0)
      }
      ctx.stroke()
      ctx.restore()
    }
    const shouldClip = maxWidth > 0 || num(style.height, 0) > 0
    if (shouldClip) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(localRect.x + padLeft, localRect.y + padTop, Math.max(0, localRect.width - padLeft - padRight), Math.max(0, localRect.height - padTop - padBottom))
      ctx.clip()
    }
    const align = position === 'left' ? 'right' : position === 'inside' ? 'center' : 'left'
    const anchorX = align === 'center'
      ? localRect.x + localRect.width / 2
      : align === 'right'
        ? localRect.x + localRect.width - padRight
        : localRect.x + padLeft
    let cursorY = localRect.y + padTop
    for (const line of lines) {
      const centerY = cursorY + line.height / 2
      paintLabelLine(ctx, line.segments, line, align, anchorX, centerY, baseFont, style.color, images)
      cursorY += line.height
    }
    if (shouldClip) ctx.restore()
    ctx.restore()
  }
  const drawCode = String(style.draw || '').trim()
  if (drawCode) {
    callListFunction(drawCode, ['g', 'info', 'data', 'view'], [
      ctx,
      { rect, content: rawText, text: rawText, style, anchor, data, defaultDraw: paintLabel },
      data,
      _view,
    ])
  } else paintLabel()
  ctx.restore()
  return rect
}

function resolveLegendLabel(
  style: FunnelRecord,
  item: FunnelDataItem,
  _index: number,
  value: number,
  percent: number,
  _node: Node2D,
  view: Record<string, unknown>,
): string {
  const precision = Math.max(0, Math.round(num(style.percentPrecision, 2)))
  let text = String(item.displayName ?? item.name ?? '')
  if (String(style.formatter || '').trim()) text = formatTemplate(String(style.formatter), text, value, percent, precision)
  const code = String(style.getFormatter || '').trim()
  if (code) {
    const custom = callListFunction(code, ['info', 'data', 'view'], [
      { name: text, value, percent, data: item },
      item,
      view,
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

function resolveLegendLayout(
  node: Node2D,
  config: FunnelConfig,
  originalItems: Array<{ item: FunnelDataItem; index: number; value: number; percent: number; color: unknown }>,
  _images: FunnelImageMap,
): FunnelLegendLayout {
  const legend = config.legendStyle
  const empty: FunnelLegendLayout = {
    visible: false,
    orientation: String(legend.orientation || 'top'),
    box: { x: 0, y: 0, width: 0, height: 0 },
    reserved: false,
    items: [],
    overflowX: false,
    overflowY: false,
    contentWidth: 0,
    contentHeight: 0,
    viewportWidth: 0,
    viewportHeight: 0,
    maxScrollX: 0,
    maxScrollY: 0,
    padding: [0, 0, 0, 0],
  }
  if (!legend.visible) return empty
  const orientation = String(legend.orientation || 'top')
  const labelStyle = asRecord(legend.labelStyle)
  const iconStyle = asRecord(legend.iconStyle)
  const itemStyle = asRecord(legend.itemStyle)
  const parsedFont = parseFont(String(labelStyle.font || '14px arial, sans-serif'))
  const fontPx = parsedFont.fontSize
  const iconBaseW = Math.max(0, num(iconStyle.width, 0))
  const iconBaseH = Math.max(0, num(iconStyle.height, 0))
  const iconGap = Math.max(0, num(iconStyle.gap, 10))
  const iconOrientation = String(iconStyle.orientation || 'left')
  const autoSize = Boolean(legend.autoSize)
  const baseSize = autoSize ? 0 : Math.max(0, num(legend.size, 24))
  const iconW = iconBaseW > 0 ? iconBaseW : baseSize > 0 ? baseSize : 12
  const iconH = iconBaseH > 0 ? iconBaseH : baseSize > 0 ? baseSize : 12
  const itemPadRaw = Array.isArray(itemStyle.padding) ? itemStyle.padding.map((x: unknown) => num(x, 0)) : [0, 0, 0, 0]
  const itemPad = [itemPadRaw[0] ?? 0, itemPadRaw[1] ?? 0, itemPadRaw[2] ?? 0, itemPadRaw[3] ?? 0]
  const labelPadding = Array.isArray(labelStyle.padding) ? labelStyle.padding.map((x: unknown) => num(x, 0)) : [0, 0, 0, 0]
  const labelPad = [labelPadding[0] ?? 0, labelPadding[1] ?? 0, labelPadding[2] ?? 0, labelPadding[3] ?? 0]
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }

  const entries = originalItems.filter(({ item }) => item.legendVisible !== false).map(({ item, index, value, percent, color }) => {
    const label = resolveLegendLabel(labelStyle, item, index, value, percent, node, view)
    const labelText = label || String(item.displayName ?? '')
    const perIconW = item.iconWidth !== undefined && Number.isFinite(Number(item.iconWidth)) && Number(item.iconWidth) > 0 ? Number(item.iconWidth) : iconW
    const perIconH = item.iconHeight !== undefined && Number.isFinite(Number(item.iconHeight)) && Number(item.iconHeight) > 0 ? Number(item.iconHeight) : iconH
    const plainLabel = plainRichText(labelText)
    const labelFont = String(labelStyle.font || '14px arial, sans-serif')
    const labelLines = plainLabel.split('\n')
    const labelW = Math.max(0, ...labelLines.map((line) => measureTextWidth(labelFont, line)))
    const lineHeight = Math.max(1, num(labelStyle.lineHeight, 0) || fontPx)
    const labelContentMaxWidth = Math.max(0, num(labelStyle.width, 0) - labelPad[1]! - labelPad[3]!)
    const labelLineCount = labelContentMaxWidth > 0
      ? countWrappedPlainLines(plainLabel, labelFont, labelContentMaxWidth, String(labelStyle.overflow || 'clip'))
      : labelLines.length
    const labelH = Math.max(1, labelLineCount) * lineHeight
    const labelBoxW = Math.max(1, num(labelStyle.width, 0) || labelW + labelPad[1]! + labelPad[3]!)
    const labelBoxH = Math.max(1, num(labelStyle.height, 0) || labelH + labelPad[0]! + labelPad[2]!)
    let itemContentW = labelBoxW
    let itemContentH = Math.max(labelBoxH, fontPx * 1.2)
    if (iconOrientation === 'top' || iconOrientation === 'bottom') {
      itemContentW = Math.max(perIconW, labelBoxW)
      itemContentH = perIconH + iconGap + labelBoxH
    } else {
      itemContentW = perIconW + iconGap + labelBoxW
      itemContentH = Math.max(perIconH, labelBoxH)
    }
    if (!autoSize && baseSize > 0) itemContentH = Math.max(itemContentH, baseSize)
    let customW = 0
    let customH = 0
    if (String(legend.getItemSize || '').trim()) {
      const custom = callListFunction(String(legend.getItemSize), ['info', 'data', 'view'], [
        { name: label, value, index, data: item },
        item,
        view,
      ])
      if (typeof custom === 'number' && Number.isFinite(custom)) customW = customH = Math.max(0, custom)
      else if (custom && typeof custom === 'object' && !Array.isArray(custom)) {
        const rec = custom as { width?: unknown; height?: unknown }
        customW = Math.max(0, num(rec.width, 0))
        customH = Math.max(0, num(rec.height, 0))
      }
    }
    itemContentW = Math.max(itemContentW, customW)
    itemContentH = Math.max(itemContentH, customH)
    const itemW = itemContentW + itemPad[1]! + itemPad[3]!
    const itemH = itemContentH + itemPad[0]! + itemPad[2]!
    return { item, index, value, percent, color, label: labelText, lineHeight, labelW: Math.min(labelBoxW, itemContentW), labelH: labelBoxH, itemW, itemH, iconW: Math.min(perIconW, itemContentW), iconH: Math.min(perIconH, itemContentH) }
  })

  const isTopBottom = orientation === 'top' || orientation === 'bottom'
  const boxDir = String(legend.boxDirection || 'left-top')
  const verticalFlow = !isTopBottom || boxDir.startsWith('top-') || boxDir.startsWith('bottom-')
  const padRaw = Array.isArray(legend.padding) ? legend.padding.map((x: unknown) => num(x, 0)) : [2, 2, 2, 2]
  const padding: [number, number, number, number] = [padRaw[0] ?? 2, padRaw[1] ?? 2, padRaw[2] ?? 2, padRaw[3] ?? 2]
  const [pt, pr, pb, pl] = padding
  const hGap = Math.max(0, num(legend.hGap, 20))
  const vGap = Math.max(0, num(legend.vGap, 5))
  const maxContentW = autoSize ? Infinity : Math.max(0, node.width - pl - pr)
  const placed: Array<{ entry: typeof entries[number]; x: number; y: number }> = []
  let contentW = 0
  let contentH = 0
  if (!verticalFlow) {
    let x = 0
    let y = 0
    let rowH = 0
    let rowMaxW = 0
    let hasInRow = false
    for (const entry of entries) {
      const nextW = x + (hasInRow ? hGap : 0) + entry.itemW
      if (Number.isFinite(maxContentW) && hasInRow && nextW > maxContentW) {
        rowMaxW = Math.max(rowMaxW, x)
        x = 0
        y += rowH + vGap
        rowH = 0
        hasInRow = false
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
    for (const entry of entries) {
      placed.push({ entry, x: 0, y })
      contentW = Math.max(contentW, entry.itemW)
      y += entry.itemH + vGap
    }
    contentH = Math.max(0, y - (entries.length > 0 ? vGap : 0))
  }
  const autoBoxW = contentW + pl + pr
  const autoBoxH = contentH + pt + pb
  const boxW = autoSize ? autoBoxW : Math.min(node.width, Math.max(contentW + pl + pr, isTopBottom ? node.width : num(legend.size, 24)))
  const boxH = autoSize ? autoBoxH : Math.min(node.height, Math.max(contentH + pt + pb, isTopBottom ? num(legend.size, 24) : node.height))
  const align = String(legend.align || 'center')
  const vAlign = String(legend.vAlign || 'middle')
  let boxX = 0
  let boxY = 0
  if (isTopBottom) {
    boxX = align === 'left' ? 0 : align === 'right' ? node.width - boxW : (node.width - boxW) / 2
    boxY = orientation === 'top' ? 0 : node.height - boxH
  } else {
    boxX = orientation === 'left' ? 0 : node.width - boxW
    boxY = vAlign === 'top' ? 0 : vAlign === 'bottom' ? node.height - boxH : (node.height - boxH) / 2
  }
  const innerW = Math.max(0, boxW - pl - pr)
  const innerH = Math.max(0, boxH - pt - pb)
  const contentOffsetX = align === 'left' ? 0 : align === 'right' ? Math.max(0, innerW - contentW) : Math.max(0, (innerW - contentW) / 2)
  const contentOffsetY = vAlign === 'top' ? 0 : vAlign === 'bottom' ? Math.max(0, innerH - contentH) : Math.max(0, (innerH - contentH) / 2)
  const offsetX = num(iconStyle.offsetX, 0)
  const offsetY = num(iconStyle.offsetY, 0)
  const items: FunnelLegendItemLayout[] = placed.map(({ entry, x, y }) => {
    const ix = boxX + pl + contentOffsetX + x + itemPad[3]!
    const iy = boxY + pt + contentOffsetY + y + itemPad[0]!
    const innerW = entry.itemW - itemPad[1]! - itemPad[3]!
    const innerH = entry.itemH - itemPad[0]! - itemPad[2]!
    let iconX = ix
    let iconY = iy + (innerH - entry.iconH) / 2
    let textX = ix + entry.iconW + iconGap
    let textY = iy + innerH / 2
    if (iconOrientation === 'right') {
      textX = ix
      iconX = ix + innerW - entry.iconW
    } else if (iconOrientation === 'top') {
      iconX = ix + (innerW - entry.iconW) / 2
      iconY = iy
      textX = ix + (innerW - entry.labelW) / 2
      textY = iy + entry.iconH + iconGap + entry.labelH / 2
    } else if (iconOrientation === 'bottom') {
      iconX = ix + (innerW - entry.iconW) / 2
      iconY = iy + innerH - entry.iconH
      textX = ix + (innerW - entry.labelW) / 2
      textY = iy + entry.labelH / 2
    }
    iconX += offsetX
    iconY += offsetY
    return {
      index: entry.index,
      name: entry.label,
      label: entry.label,
      color: entry.color,
      visible: (entry.item as Record<string, unknown>).visible !== false,
      data: entry.item,
      x: boxX + pl + contentOffsetX + x,
      y: boxY + pt + contentOffsetY + y,
      width: entry.itemW,
      height: entry.itemH,
      iconX,
      iconY,
      iconW: entry.iconW,
      iconH: entry.iconH,
      textX,
      textY,
      textW: entry.labelW,
      textH: entry.labelH,
      fontSize: fontPx,
    }
  })
  const viewportW = innerW
  const viewportH = innerH
  const overflowX = contentW > viewportW + 0.5
  const overflowY = contentH > viewportH + 0.5
  return {
    visible: true,
    orientation,
    box: { x: boxX, y: boxY, width: boxW, height: boxH },
    reserved: Boolean(legend.size || legend.autoSize),
    items,
    overflowX,
    overflowY,
    contentWidth: contentW,
    contentHeight: contentH,
    viewportWidth: viewportW,
    viewportHeight: viewportH,
    maxScrollX: overflowX ? Math.max(0, contentW - viewportW) : 0,
    maxScrollY: overflowY ? Math.max(0, contentH - viewportH) : 0,
    padding,
  }
}

function computeFunnelEntries(node: Node2D, config: FunnelConfig) {
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const rawItems = getFunnelItems(node)
  const min = config.min
  const max = config.max
  const original = rawItems.map((item, index) => {
    const rawValue = Number(item.value ?? 0)
    const clamped = Math.max(min, Math.min(max, Number.isFinite(rawValue) ? rawValue : 0))
    const percent = max > 0 ? clamped / max : 0
    const color = config.colors.length > 0 ? config.colors[index % config.colors.length] : '#69c1f2'
    return {
      item,
      index,
      name: String(item.displayName ?? item.name ?? `data_${index}`),
      value: clamped,
      rawValue: Number.isFinite(rawValue) ? rawValue : 0,
      percent,
      color,
    }
  })
  const sorted = [...original].sort((a, b) => (a.percent > b.percent ? -1 : 1))
  return { original, sorted, view }
}

function resolveLegendReservedRect(node: Node2D, legend: FunnelLegendLayout): { x: number; y: number; width: number; height: number } {
  const base = { x: 0, y: 0, width: node.width, height: node.height }
  if (!legend.visible || !legend.reserved) return base
  const orientation = legend.orientation
  const c = orientation === 'top' || orientation === 'bottom'
    ? Math.min(node.height, Math.max(legend.box.height, 0))
    : Math.min(node.width, Math.max(legend.box.width, 0))
  if (orientation === 'top') return { x: base.x, y: c, width: base.width, height: Math.max(0, base.height - c) }
  if (orientation === 'bottom') return { x: base.x, y: 0, width: base.width, height: Math.max(0, base.height - c) }
  if (orientation === 'left') return { x: c, y: base.y, width: Math.max(0, base.width - c), height: base.height }
  return { x: 0, y: base.y, width: Math.max(0, base.width - c), height: base.height }
}

export function resolveFunnelLayout(node: Node2D, config: FunnelConfig, images: FunnelImageMap = {}): FunnelLayout {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const { original, sorted, view } = computeFunnelEntries(node, config)
  const legend = resolveLegendLayout(node, config, original, images)
  const baseRect = resolveLegendReservedRect(node, legend)
  const funnelStyle = config.funnelStyle
  const perspective = funnelStyle.type === 'cone3d' ? Math.max(0, num(funnelStyle.perspectiveRatio, 0.1)) : 0
  const rawPad = config.padding as [number, number, number, number]
  const [topRaw, right, bottom, left] = rawPad
  const top = topRaw + (perspective * width) / 2
  const contentRect = {
    x: baseRect.x + left,
    y: baseRect.y + top,
    width: Math.max(0, baseRect.width - left - right),
    height: Math.max(0, baseRect.height - top - bottom),
  }
  const items: FunnelLayoutItem[] = []
  const count = sorted.length
  const rowHeight = count > 0 ? Math.max(0, (contentRect.height - config.gap * (count - 1)) / count) : 0
  const midX = contentRect.x + contentRect.width / 2
  sorted.forEach((entry, idx) => {
    const nextPercent = idx + 1 < count ? sorted[idx + 1]!.percent : config.max > 0 ? config.min / config.max : 0
    const rowY = contentRect.y + idx * (rowHeight + config.gap)
    const p = entry.percent
    const q = nextPercent
    const x = contentRect.x
    const w = contentRect.width
    let points: [FunnelPoint, FunnelPoint, FunnelPoint, FunnelPoint]
    if (config.funnelAlign === 'left') {
      points = [
        { x, y: rowY },
        { x: x + w * p, y: rowY },
        { x: x + w * q, y: rowY + rowHeight },
        { x, y: rowY + rowHeight },
      ]
    } else if (config.funnelAlign === 'right') {
      points = [
        { x: x + w * (1 - p), y: rowY },
        { x: x + w, y: rowY },
        { x: x + w, y: rowY + rowHeight },
        { x: x + w * (1 - q), y: rowY + rowHeight },
      ]
    } else {
      points = [
        { x: midX - (w * p) / 2, y: rowY },
        { x: midX + (w * p) / 2, y: rowY },
        { x: midX + (w * q) / 2, y: rowY + rowHeight },
        { x: midX - (w * q) / 2, y: rowY + rowHeight },
      ]
    }
    const lineLength = config.labelLineStyle.visible ? Math.max(0, num(config.labelLineStyle.length, 6)) : 0
    const position = String(config.labelStyle.position || 'inside')
    const leftEdge = (points[3].x + points[0].x) / 2
    const rightEdge = (points[2].x + points[1].x) / 2
    const shapeMidX = (leftEdge + rightEdge) / 2
    const anchorX = position === 'left' ? leftEdge - lineLength : position === 'right' ? rightEdge + lineLength : shapeMidX
    const anchor = { x: anchorX, y: rowY + rowHeight / 2 }
    const item: FunnelLayoutItem = {
      key: `${entry.index}`,
      data: entry.item,
      dataIndex: entry.index,
      name: entry.name,
      value: entry.value,
      percent: entry.percent,
      color: entry.color,
      points,
      rowY,
      rowHeight,
      contentX: x,
      contentWidth: w,
      contentMidX: midX,
      textAnchorPoint: anchor,
      labelText: entry.name,
    }
    item.labelText = formatFunnelLabel(item, config, node, view)
    items.push(item)
  })
  return {
    nodeRect: { x: 0, y: 0, width, height },
    baseRect,
    contentRect,
    items,
    padding: rawPad,
    min: config.min,
    max: config.max,
    gap: config.gap,
    legend,
  }
}

export function hitTestFunnel(layout: FunnelLayout, x: number, y: number, hiddenIndices?: number[]): FunnelLayoutItem | null {
  const hidden = hiddenIndices && hiddenIndices.length > 0 ? new Set(hiddenIndices) : null
  for (let i = layout.items.length - 1; i >= 0; i -= 1) {
    const item = layout.items[i]!
    if (hidden?.has(item.dataIndex)) continue
    if (pointInPolygon(item.points, x, y)) return item
  }
  return null
}

export function pointInFunnelLegendBox(layout: FunnelLayout, x: number, y: number): boolean {
  const box = layout.legend.box
  return layout.legend.visible && box.width > 0 && box.height > 0 && x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height
}

export function clampFunnelLegendScroll(layout: FunnelLayout, x: number, y: number): { x: number; y: number } {
  const maxX = layout.legend.visible ? layout.legend.maxScrollX : 0
  const maxY = layout.legend.visible ? layout.legend.maxScrollY : 0
  return {
    x: Math.max(0, Math.min(maxX, Number.isFinite(x) ? x : 0)),
    y: Math.max(0, Math.min(maxY, Number.isFinite(y) ? y : 0)),
  }
}

export function hitTestFunnelLegend(
  layout: FunnelLayout,
  x: number,
  y: number,
  scroll?: { x?: number; y?: number },
): FunnelLegendItemLayout | null {
  if (!pointInFunnelLegendBox(layout, x, y)) return null
  const sx = scroll?.x ?? 0
  const sy = scroll?.y ?? 0
  const px = x + sx
  const py = y + sy
  for (const item of layout.legend.items) {
    if (px >= item.x && px <= item.x + item.width && py >= item.y && py <= item.y + item.height) return item
  }
  return null
}

function drawFunnelShape(ctx: CanvasRenderingContext2D, item: FunnelLayoutItem, config: FunnelConfig): void {
  const style = config.funnelStyle
  const color = item.color
  const fallback = funnelColorToCss(color, '#69c1f2')
  const rect = pointsBoundingBox(item.points)
  if (style.type === 'cone3d') {
    const h = item.points
    const [r, tr, a, n] = [h[0], h[1], h[2], h[3]]
    const b = Math.max(0, num(style.perspectiveRatio, 0.1))
    const topWidth = tr.x - r.x
    const topRx = topWidth / 2
    const topRy = (topWidth * b) / 2
    const topCx = r.x + topWidth / 2
    const bottomCx = (a.x + n.x) / 2
    const bottomRx = (a.x - n.x) / 2
    const bottomRy = (bottomRx * b)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(r.x, r.y)
    const topCenter = { x: topCx, y: r.y }
    ctx.ellipse(topCenter.x, topCenter.y, Math.max(0, topRx), Math.max(0, topRy), 0, Math.PI, 2 * Math.PI)
    ctx.lineTo(a.x, a.y)
    ctx.ellipse(bottomCx, n.y, Math.max(0, bottomRx), Math.max(0, bottomRy), 0, 0, Math.PI)
    ctx.closePath()
    const gradBottom = adjustColor(fallback, num(style.brightness, 30) || 30)
    const sideColor = item.color
    const sideCss = funnelColorToCss(sideColor, fallback)
    if (Array.isArray(sideColor) || /^(linear-gradient|radial-gradient)\(/i.test(sideCss)) {
      ctx.fillStyle = paintFunnel(ctx, sideColor, rect, fallback)
    } else {
      const sidePaint = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.height)
      sidePaint.addColorStop(0, sideCss)
      sidePaint.addColorStop(0.5, gradBottom)
      sidePaint.addColorStop(1, sideCss)
      ctx.fillStyle = sidePaint
    }
    ctx.fill()
    const topRaw = style.topColor
    const hasTopColor = Array.isArray(topRaw) ? topRaw.length > 0 : String(topRaw ?? '').trim().length > 0
    const topFill = hasTopColor ? topRaw : color
    ctx.beginPath()
    ctx.ellipse(topCenter.x, topCenter.y, Math.max(0, topRx), Math.max(0, topRy), 0, 0, Math.PI * 2)
    ctx.fillStyle = paintFunnel(ctx, topFill, { x: rect.x, y: rect.y - topRy, width: rect.width, height: Math.max(1, topRy * 2) }, fallback)
    ctx.fill()
    ctx.restore()
    return
  }
  const cornerRadius = Math.max(0, num(style.cornerRadius, 5))
  ctx.save()
  roundedPolygonPath(ctx, item.points, cornerRadius)
  ctx.fillStyle = paintFunnel(ctx, color, rect, fallback)
  ctx.fill()
  ctx.restore()
}

function drawFunnelLegendScrollbar(
  ctx: CanvasRenderingContext2D,
  layout: FunnelLayout,
  config: FunnelConfig,
  options: FunnelDrawOptions,
): void {
  const legend = config.legendStyle
  const sb = asRecord(legend.scrollbarStyle)
  const legendLayout = layout.legend
  if (!legendLayout.visible) return
  if (legendLayout.maxScrollX <= 0 && legendLayout.maxScrollY <= 0) return
  if (sb.scrollable === false && sb.pannable === false) return
  const visible = !sb.autoHideScrollbar || Boolean(options.scrollbarHover) || Boolean(options.scrollbarPressed)
  if (!visible) return
  const rawWidth = Math.max(0, num(sb.scrollbarWidth, 4))
  if (rawWidth <= 0) return
  const minDim = Math.min(legendLayout.box.width, legendLayout.box.height)
  const width = sb.scrollbarWidthAbsolute ? rawWidth : Math.max(1, Math.round(rawWidth * minDim / 300))
  const interactive = Math.max(width, num(sb.scrollbarInteractiveSize, width))
  const gap = Math.max(0, num(sb.scrollbarGap, 0))
  const pad = normalizeCornerRadii(sb.padding, 0)
  const track = asRecord(sb.trackStyle)
  const hover = asRecord(sb.hoverStyle)
  const pressed = asRecord(sb.pressedStyle)
  const state = options.scrollbarPressed ? pressed : options.scrollbarHover ? hover : {}
  const trackColor = hasPaintValue(track.color) ? track.color : 'rgba(255,255,255,0.08)'
  const thumbColor = hasPaintValue(state.color)
    ? state.color
    : hasPaintValue(sb.scrollbarColor)
      ? sb.scrollbarColor
      : 'rgba(23,139,255,0.60)'
  const trackRadius = track.cornerRadius
  const thumbRadius = state.cornerRadius !== undefined ? state.cornerRadius : trackRadius
  const extendRaw = state.extendSize !== undefined ? num(state.extendSize, 0) : num(track.extendSize, 0)
  const extend = Math.max(0, extendRaw)
  const drawBar = (
    vertical: boolean,
    viewportSize: number,
    contentSize: number,
    scroll: number,
    maxScroll: number,
  ) => {
    const box = legendLayout.box
    const length = vertical
      ? Math.max(0, box.height - pad[0] - pad[2] - extend * 2 - gap)
      : Math.max(0, box.width - pad[3] - pad[1] - extend * 2 - gap)
    if (length <= 0) return
    const x = vertical ? box.x + box.width - pad[1] - interactive - gap : box.x + pad[3] + extend
    const y = vertical ? box.y + pad[0] + extend : box.y + box.height - pad[2] - interactive - gap
    const tw = vertical ? interactive : length
    const th = vertical ? length : interactive
    ctx.save()
    roundRect(ctx, x, y, tw, th, trackRadius)
    ctx.fillStyle = paintFunnel(ctx, trackColor, { x, y, width: tw, height: th }, 'rgba(255,255,255,0.08)')
    ctx.fill()
    const ratio = viewportSize / Math.max(1, contentSize)
    const thumbLen = Math.max(width, Math.min(length, length * Math.max(0.08, Math.min(1, ratio))))
    const progress = maxScroll > 0 ? Math.max(0, Math.min(1, scroll / maxScroll)) : 0
    const thumbX = vertical ? x + (interactive - width) / 2 : x + (length - thumbLen) * progress
    const thumbY = vertical ? y + (length - thumbLen) * progress : y + (interactive - width) / 2
    roundRect(ctx, thumbX, thumbY, vertical ? width : thumbLen, vertical ? thumbLen : width, thumbRadius)
    ctx.fillStyle = paintFunnel(ctx, thumbColor, { x: thumbX, y: thumbY, width: vertical ? width : thumbLen, height: vertical ? thumbLen : width }, 'rgba(23,139,255,0.60)')
    ctx.fill()
    ctx.restore()
  }
  if (legendLayout.overflowY && legendLayout.maxScrollY > 0 && sb.scrollable !== false) {
    drawBar(true, legendLayout.viewportHeight, legendLayout.contentHeight, options.legendScrollY ?? 0, legendLayout.maxScrollY)
  }
  if (legendLayout.overflowX && legendLayout.maxScrollX > 0 && (sb.scrollable !== false || sb.pannable !== false)) {
    drawBar(false, legendLayout.viewportWidth, legendLayout.contentWidth, options.legendScrollX ?? 0, legendLayout.maxScrollX)
  }
}

function drawFunnelLegend(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: FunnelLayout,
  config: FunnelConfig,
  images: FunnelImageMap,
  options: FunnelDrawOptions,
): void {
  const legendLayout = layout.legend
  if (!legendLayout.visible) return
  const legend = config.legendStyle
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const labelStyleBase = asRecord(legend.labelStyle)
  const iconStyle = asRecord(legend.iconStyle)
  const itemStyle = asRecord(legend.itemStyle)
  const hoverStyle = asRecord(legend.hoverStyle)
  const invisibleStyle = asRecord(legend.invisibleStyle)
  const radius = iconStyle.cornerRadius
  const bgImageKey = String(itemStyle.backgroundImage || '')
  const bgImage = bgImageKey ? images[bgImageKey] : undefined
  const iconKey = String(iconStyle.icon || '')
  const iconImage = iconKey ? images[iconKey] : undefined
  const hiddenSet = new Set(options.hiddenLegendIndices ?? [])
  const scrollX = options.legendScrollX ?? 0
  const scrollY = options.legendScrollY ?? 0
  ctx.save()
  ctx.beginPath()
  ctx.rect(legendLayout.box.x, legendLayout.box.y, legendLayout.box.width, legendLayout.box.height)
  ctx.clip()
  ctx.translate(-scrollX, -scrollY)
  for (const item of legendLayout.items) {
    const hidden = !item.visible || hiddenSet.has(item.index)
    const hovered = options.hoveredLegendIndex === item.index
    const labelStyle: FunnelRecord = { ...labelStyleBase, visible: true }
    if (hidden && hasPaintValue(invisibleStyle.labelColor)) labelStyle.color = invisibleStyle.labelColor
    else if (hovered && hasPaintValue(hoverStyle.labelColor)) labelStyle.color = hoverStyle.labelColor
    if (!hasPaintValue(labelStyle.color)) labelStyle.color = 'rgb(255,255,255)'
    if (bgImage) ctx.drawImage(bgImage, item.x, item.y, item.width, item.height)
    const iconColor = hidden && hasPaintValue(invisibleStyle.iconColor) ? invisibleStyle.iconColor : item.color
    const customIconDraw = String(iconStyle.draw || '').trim()
    if (customIconDraw) {
      callListFunction(customIconDraw, ['g', 'info', 'data', 'view'], [
        ctx,
        { rect: { x: item.iconX, y: item.iconY, width: item.iconW, height: item.iconH }, item, color: iconColor },
        item.data,
        view,
      ])
    } else if (iconImage) {
      ctx.save()
      roundRect(ctx, item.iconX, item.iconY, item.iconW, item.iconH, radius)
      ctx.clip()
      if (iconStyle.iconBlend !== false) {
        ctx.drawImage(iconImage, item.iconX, item.iconY, item.iconW, item.iconH)
        ctx.globalCompositeOperation = 'source-atop'
        ctx.fillStyle = paintFunnel(ctx, iconColor, { x: item.iconX, y: item.iconY, width: item.iconW, height: item.iconH }, '#69c1f2')
        ctx.fillRect(item.iconX, item.iconY, item.iconW, item.iconH)
      } else {
        ctx.drawImage(iconImage, item.iconX, item.iconY, item.iconW, item.iconH)
      }
      ctx.restore()
    } else {
      ctx.save()
      ctx.fillStyle = paintFunnel(ctx, iconColor, { x: item.iconX, y: item.iconY, width: item.iconW, height: item.iconH }, '#69c1f2')
      roundRect(ctx, item.iconX, item.iconY, item.iconW, item.iconH, radius)
      ctx.fill()
      ctx.restore()
    }
    drawSimpleLabel(
      ctx,
      node,
      view,
      labelStyle,
      item.label,
      { x: item.textX, y: item.textY },
      'right',
      item.data,
      images,
    )
  }
  ctx.restore()
  drawFunnelLegendScrollbar(ctx, layout, config, options)
}

function drawFunnelLoading(ctx: CanvasRenderingContext2D, node: Node2D, config: FunnelConfig, images: FunnelImageMap): void {
  const style = config.loadingStyle
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const background = String(style.background || '')
  if (background) {
    ctx.save()
    ctx.fillStyle = paintFunnel(ctx, background, { x: 0, y: 0, width, height }, 'rgba(28,37,48,0.80)')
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
    ctx.globalAlpha = 0.6
    ctx.beginPath()
    ctx.arc(cx, cy, radius, Math.PI / 6, (Math.PI * 5) / 6)
    ctx.stroke()
    ctx.restore()
  }
}

function drawFunnelLabelLine(
  ctx: CanvasRenderingContext2D,
  _node: Node2D,
  item: FunnelLayoutItem,
  config: FunnelConfig,
): void {
  const style = config.labelLineStyle
  if (!style.visible) return
  const length = Math.max(0, num(style.length, 6))
  if (length <= 0) return
  const position = String(config.labelStyle.position || 'inside')
  if (position === 'inside') return
  const anchor = item.textAnchorPoint
  const lx = anchor.x
  const ly = anchor.y
  ctx.save()
  ctx.beginPath()
  const width = Math.max(0, num(style.width, 1))
  ctx.lineWidth = width
  const pattern = Array.isArray(style.pattern) ? style.pattern.map((x: unknown) => num(x, 0)).filter((x: number) => x > 0) : []
  if (pattern.length > 0) {
    ctx.setLineDash(pattern.length === 1 ? [pattern[0]!, pattern[0]!] : pattern)
    ctx.lineDashOffset = num(style.dashOffset, 0)
  }
  const cap = String(style.cap || 'butt')
  ctx.lineCap = cap === 'round' || cap === 'square' ? cap : 'butt'
  ctx.moveTo(lx, ly)
  if (position === 'right') ctx.lineTo(lx - length, ly)
  else ctx.lineTo(lx + length, ly)
  const strokeRect = { x: Math.min(lx, lx + length), y: ly - Math.max(1, width), width: length, height: Math.max(2, width * 2) }
  const rawColor = Array.isArray(style.color) || String(style.color ?? '').trim() ? style.color : item.color
  ctx.strokeStyle = paintFunnel(ctx, rawColor, strokeRect, '#69c1f2')
  ctx.stroke()
  ctx.restore()
}

export function drawFunnelChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: FunnelLayout,
  config: FunnelConfig,
  images: FunnelImageMap = {},
  options: FunnelDrawOptions = {},
): void {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const view = { width, height, id: node.id, name: node.name }
  const progress = Math.max(0, Math.min(1, options.progress ?? 1))
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()

  const hiddenSet = new Set(options.hiddenLegendIndices ?? [])
  drawFunnelLegend(ctx, node, layout, config, images, options)

  for (let i = layout.items.length - 1; i >= 0; i -= 1) {
    const item = layout.items[i]!
    if (hiddenSet.has(item.dataIndex)) continue
    ctx.save()
    ctx.globalAlpha = progress
    drawFunnelShape(ctx, item, config)
    drawFunnelLabelLine(ctx, node, item, config)
    if (config.labelStyle.visible) {
      const content = item.labelText
      if (content) {
        drawSimpleLabel(
          ctx,
          node,
          view,
          config.labelStyle,
          content,
          item.textAnchorPoint,
          String(config.labelStyle.position || 'inside'),
          item.data,
          images,
        )
      }
    }
    ctx.restore()
  }

  if (config.loading) drawFunnelLoading(ctx, node, config, images)
  ctx.restore()
}

export function collectFunnelImageKeys(config: FunnelConfig, node: Node2D): string[] {
  const keys = new Set<string>()
  const add = (value: unknown) => {
    const raw = typeof value === 'string' ? value.trim() : ''
    if (!raw) return
    if (/^(https?:|data:|blob:|\/|\.\/)/i.test(raw) || /^(drawing\.|emptyList$|loading$)/i.test(raw)) keys.add(raw)
  }
  const addRich = (style: unknown) => {
    const rich = asRecord(style).rich
    if (!Array.isArray(rich)) return
    for (const entry of rich) {
      const rec = asRecord(entry)
      if (String(rec.type || 'text') === 'image') add(rec.image)
    }
  }
  add(config.loadingStyle?.image)
  add(config.toolTipImage)
  addRich(config.labelStyle)
  const legend = config.legendStyle
  add(asRecord(legend.iconStyle).icon)
  add(asRecord(legend.itemStyle).backgroundImage)
  add(legend.toolTipImage)
  addRich(legend.labelStyle)
  for (const item of getFunnelItems(node)) {
    add(item.icon)
  }
  return Array.from(keys)
}
