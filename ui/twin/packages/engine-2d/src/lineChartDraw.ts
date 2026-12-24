import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import { drawVisualMapLegend, getVisualMapColor, getVisualMapGradient } from './visualMap'
import { callListFunction } from './listStyle'
import {
  formatLineTick,
  resolveLineChartConfig,
  resolveLineChartLayout,
  getLineSeries,
  type LineAxisConfig,
  type LineAxisScale,
  type LineChartConfig,
  type LineChartLayout,
  type LineSeriesData,
  type LineRecord,
} from './lineChartStyle'

export type LineChartImageMap = Record<string, HTMLImageElement | null>

function asRecord(v: unknown): LineRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as LineRecord) : {}
}
function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') { const l = v.trim().toLowerCase(); if (['false','0','no','off',''].includes(l)) return false; if (['true','1','yes','on'].includes(l)) return true }
  return fallback
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

export function collectLineChartImageUrls(config: LineChartConfig, node?: Node2D): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => {
    if (typeof v === 'string' && v.trim() && !/^drawing\./i.test(v.trim()) && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim())
  }
  add(config.backgroundImage)
  add(config.loadingStyle.image)
  add(config.emptyStyle.image)
  add(config.toolTipImage)
  add(config.toolTipOption.backgroundImage)
  add(asRecord(config.toolTipOption.iconStyle).icon)
  add(asRecord(config.legendStyle.iconStyle).icon)
  add(asRecord(config.legendStyle.itemStyle).backgroundImage)
  add(config.pointerStyle.image)
  add(config.lineStyle.image)
  add(config.itemStyle.image)
  add(config.barStyle.image)
  add(config.scatterStyle.image)
  if (node) {
    for (const s of getLineSeries(node, config)) {
      add(s.lineStyle.image)
      add(s.areaStyle.image)
      add(s.itemStyle.image)
      add(s.barStyle.image)
      add(s.scatterStyle.image)
      add(s.rangeBarStyle.image)
      add(s.legendIcon)
    }
  }
  return Array.from(urls)
}

function parseFont(font: string): { fontSize: number; fontFamily: string; fontWeight: string; fontStyle: string } {
  const raw = (font || '12px arial, sans-serif').trim()
  let rest = raw
  let fontWeight = 'normal'
  let fontStyle = 'normal'
  if (/^italic\s+/i.test(rest)) { fontStyle = 'italic'; rest = rest.replace(/^italic\s+/i, '') }
  if (/^bold\s+/i.test(rest)) { fontWeight = 'bold'; rest = rest.replace(/^bold\s+/i, '') }
  const m = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(rest)
  return { fontSize: m ? Math.max(6, Number(m[1]) || 12) : 12, fontFamily: m ? m[2]!.trim() : rest || 'arial, sans-serif', fontWeight, fontStyle }
}

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.trim()
  if (raw.startsWith('rgb(')) return raw.replace(/^rgb\((.+)\)$/i, (_, body) => `rgba(${body}, ${alpha})`)
  if (raw.startsWith('rgba(')) return raw
  const clean = raw.replace('#', '')
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16)
    const g = parseInt(clean[1]! + clean[1]!, 16)
    const b = parseInt(clean[2]! + clean[2]!, 16)
    return `rgba(${r},${g},${b},${alpha})`
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return `rgba(${r},${g},${b},${alpha})`
  }
  return raw
}

function packPaint(ctx: CanvasRenderingContext2D, pack: unknown[], x: number, y: number, w: number, h: number): CanvasGradient | null {
  const minDim = Math.min(w, h)
  if (pack[0] === 'linear') {
    const grad = ctx.createLinearGradient(x + w * num(pack[1], 0.5), y + h * num(pack[2], 0), x + w * num(pack[3], 0.5), y + h * num(pack[4], 1))
    for (let i = 5; i + 1 < pack.length; i += 2) grad.addColorStop(Math.max(0, Math.min(1, num(pack[i], 0))), String(pack[i + 1] ?? '#69c1f2'))
    return grad
  }
  if (pack[0] === 'radial') {
    let grad: CanvasGradient
    let idx = 4
    if (typeof pack[5] === 'string') {
      const cx = x + w * num(pack[1], 0.5)
      const cy = y + h * num(pack[2], 0.5)
      grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, minDim * num(pack[3], 0.5)))
    } else {
      grad = ctx.createRadialGradient(x + w * num(pack[1], 0.5), y + h * num(pack[2], 0.5), minDim * num(pack[3], 0), x + w * num(pack[4], 0.5), y + h * num(pack[5], 0.5), Math.max(1, minDim * num(pack[6], 0.5)))
      idx = 7
    }
    for (let i = idx; i + 1 < pack.length; i += 2) grad.addColorStop(Math.max(0, Math.min(1, num(pack[i], 0))), String(pack[i + 1] ?? '#69c1f2'))
    return grad
  }
  return null
}

export function linePaint(ctx: CanvasRenderingContext2D, value: unknown, x: number, y: number, w: number, h: number, fallback: string): string | CanvasGradient {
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

export function applyShadow(ctx: CanvasRenderingContext2D, style: LineRecord): void {
  const color = String(style.shadowColor || '').trim()
  const blur = Math.max(0, num(style.shadowBlur, 0))
  if (color && blur > 0) {
    ctx.shadowColor = typeof color === 'string' ? color : String(color)
    ctx.shadowBlur = blur
    ctx.shadowOffsetX = num(style.shadowOffsetX, 0)
    ctx.shadowOffsetY = num(style.shadowOffsetY, 0)
  }
}
function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
}

function formatLabel(raw: string, style: LineRecord, info: Record<string, unknown>): string {
  let text = raw
  if (String(style.formatter || '').trim()) {
    text = String(style.formatter).replace(/\{a\}/g, raw).replace(/\{c\}/g, raw)
  }
  if (String(style.getFormatter || '').trim()) {
    const out = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [info, info.data, info.view])
    if (out !== undefined && out !== null) return String(out)
  }
  return text
}

function richStyleMap(style: LineRecord): Map<string, LineRecord> {
  const map = new Map<string, LineRecord>()
  const rich = Array.isArray(style.rich) ? style.rich : []
  for (const entry of rich) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const rec = entry as LineRecord
    const name = String(rec.styleName || '').trim()
    if (name) map.set(name, rec)
  }
  return map
}
function lineFontSpec(style: LineRecord, fallback?: string): string {
  if (fallback && fallback.trim()) return fallback.trim()
  const font = parseFont(String(style.font || '14px sans-serif, Arial'))
  return `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
}
function richLineWidth(ctx: CanvasRenderingContext2D, line: string, richMap: Map<string, LineRecord>, baseFont: string): number {
  const re = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  let cursor = 0
  let width = 0
  let match: RegExpExecArray | null
  while ((match = re.exec(line))) {
    if (match.index > cursor) {
      ctx.font = baseFont
      width += ctx.measureText(line.slice(cursor, match.index)).width
    }
    const rec = richMap.get(match[1]!)
    ctx.font = lineFontSpec(rec ?? {}, rec?.font ? String(rec.font) : baseFont)
    width += ctx.measureText(match[2] || '').width
    cursor = match.index + match[0].length
  }
  if (cursor < line.length) {
    ctx.font = baseFont
    width += ctx.measureText(line.slice(cursor)).width
  }
  return width
}
function drawRichLine(ctx: CanvasRenderingContext2D, line: string, x: number, y: number, align: CanvasTextAlign, richMap: Map<string, LineRecord>, baseFont: string, baseColor: string): void {
  const re = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  const total = richLineWidth(ctx, line, richMap, baseFont)
  let cursorX = align === 'center' ? x - total / 2 : align === 'right' || align === 'end' ? x - total : x
  const baseAlign = ctx.textAlign
  ctx.textAlign = 'left'
  let cursor = 0
  let match: RegExpExecArray | null
  const draw = (text: string, style: LineRecord | undefined) => {
    if (!text) return
    const rec = style ?? {}
    ctx.font = lineFontSpec(rec, rec.font ? String(rec.font) : baseFont)
    ctx.fillStyle = String(rec.color || baseColor)
    ctx.fillText(text, cursorX, y)
    cursorX += ctx.measureText(text).width
  }
  while ((match = re.exec(line))) {
    if (match.index > cursor) draw(line.slice(cursor, match.index), undefined)
    draw(match[2] || '', richMap.get(match[1]!))
    cursor = match.index + match[0].length
  }
  if (cursor < line.length) draw(line.slice(cursor), undefined)
  ctx.textAlign = baseAlign
}

function drawTextBlock(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, style: LineRecord, align: CanvasTextAlign, baseline: CanvasTextBaseline, node: Node2D, info: Record<string, unknown>, rotateRad = 0): void {
  const font = parseFont(String(style.font || '12px arial, sans-serif'))
  const padding = Array.isArray(style.padding) ? style.padding.map((v: unknown) => num(v, 0)) : [0, 0, 0, 0]
  const pt = padding[0] ?? 0
  const pr = padding[1] ?? 0
  const pb = padding[2] ?? 0
  const pl = padding[3] ?? 0
  const lines = text.split('\n')
  const lineHeight = num(style.lineHeight, 0) > 0 ? num(style.lineHeight, 0) : Math.max(1, font.fontSize * 1.2)
  ctx.save()
  ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
  const widths = lines.map((l) => ctx.measureText(l).width)
  const contentW = Math.max(0, ...widths)
  const contentH = lines.length * lineHeight
  const boxW = (num(style.width, 0) > 0 ? num(style.width, 0) : contentW) + pl + pr
  const boxH = (num(style.height, 0) > 0 ? num(style.height, 0) : contentH) + pt + pb
  let boxX = x
  if (align === 'center') boxX -= boxW / 2
  else if (align === 'right' || align === 'end') boxX -= boxW
  let boxY = y
  if (baseline === 'middle') boxY -= boxH / 2
  else if (baseline === 'bottom' || baseline === 'alphabetic') boxY -= boxH
  const customDraw = String(style.draw || '').trim()
  if (customDraw && style.draw) {
    ctx.restore()
    callListFunction(customDraw, ['g', 'info', 'data', 'view'], [ctx, { text, lines, rect: { x: boxX, y: boxY, width: boxW, height: boxH }, style, data: info.data, defaultDraw: () => undefined }, node, info.view])
    return
  }
  if (rotateRad) {
    const cx = boxX + boxW / 2
    const cy = boxY + boxH / 2
    ctx.translate(cx, cy)
    ctx.rotate(rotateRad)
    ctx.translate(-cx, -cy)
  }
  if (String(style.background || '').trim()) {
    ctx.fillStyle = linePaint(ctx, style.background, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
    const r = Math.max(0, num(style.cornerRadius, 0))
    ctx.beginPath()
    if (r > 0 && typeof (ctx as unknown as { roundRect?: (...a: unknown[]) => void }).roundRect === 'function') (ctx as unknown as { roundRect: (...a: unknown[]) => void }).roundRect(boxX, boxY, boxW, boxH, r)
    else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.fill()
  }
  const bw = Math.max(0, num(style.borderWidth, 0))
  if (bw > 0 && String(style.borderColor || '').trim()) {
    ctx.lineWidth = bw
    ctx.strokeStyle = linePaint(ctx, style.borderColor, boxX, boxY, boxW, boxH, '#fff')
    ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => num(v, 0)) : [])
    ctx.lineDashOffset = num(style.borderDashOffset, 0)
    ctx.strokeRect(boxX, boxY, boxW, boxH)
  }
  applyShadow(ctx, style)
  ctx.fillStyle = linePaint(ctx, style.color, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
  ctx.textAlign = align
  ctx.textBaseline = baseline
  const startX = align === 'center' ? boxX + boxW / 2 : align === 'right' || align === 'end' ? boxX + boxW - pr : boxX + pl
  const startY = baseline === 'middle' ? boxY + boxH / 2 - contentH / 2 : baseline === 'bottom' || baseline === 'alphabetic' ? boxY + boxH - pb - contentH : boxY + pt
  const richMap = richStyleMap(style)
  const baseFont = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
  const baseColor = String(style.color || '#fff')
  let content0 = ''
  const overflow = String(style.overflow || 'ellipsis')
  lines.forEach((line, i) => {
    content0 = line
    const maxW = num(style.width, 0)
    if (maxW > 0 && overflow !== 'none' && overflow !== 'clip') {
      ctx.font = baseFont
      if (ctx.measureText(content0).width > maxW) {
        const ell = String(style.ellipsis || '...')
        while (content0.length > 1 && ctx.measureText(content0 + ell).width > maxW) content0 = content0.slice(0, -1)
        content0 += ell
      }
    }
    const lineX = startX
    const lineY = startY + lineHeight * (i + 0.5)
    if (maxW > 0 && overflow === 'clip') {
      ctx.save()
      ctx.beginPath()
      const clipW = maxW - pr - pl
      const clipX = align === 'center' ? lineX - clipW / 2 : align === 'right' || align === 'end' ? lineX - clipW : lineX
      ctx.rect(clipX, lineY - lineHeight / 2, Math.max(1, clipW), lineHeight)
      ctx.clip()
      if (richMap.size > 0 && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(content0)) {
        drawRichLine(ctx, content0, lineX, lineY, align, richMap, baseFont, baseColor)
      } else {
        ctx.font = baseFont
        ctx.fillStyle = linePaint(ctx, style.color, boxX, boxY, boxW, boxH, baseColor)
        ctx.fillText(content0, lineX, lineY)
      }
      ctx.restore()
    } else if (richMap.size > 0 && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(content0)) {
      drawRichLine(ctx, content0, lineX, lineY, align, richMap, baseFont, baseColor)
    } else {
      ctx.font = baseFont
      ctx.fillStyle = linePaint(ctx, style.color, boxX, boxY, boxW, boxH, baseColor)
      ctx.fillText(content0, lineX, lineY)
    }
  })
  ctx.restore()
}

function drawAxisLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, style: LineRecord, align: CanvasTextAlign, baseline: CanvasTextBaseline, node: Node2D, info: Record<string, unknown>): void {
  const formatted = formatLabel(text, style, info)
  const rotate = (num(style.angle, 0) * Math.PI) / 180
  drawTextBlock(ctx, formatted, x + num(style.offsetX, 0), y + num(style.offsetY, 0), style, align, baseline, node, info, rotate)
}

function scaleForSeries(layout: LineChartLayout, series: LineSeriesData): LineAxisScale {
  const idx = layout.yAxes.length > 0 ? Math.max(0, Math.min(layout.yAxes.length - 1, series.yAxisIndex)) : 0
  return layout.yAxes[idx]?.scale ?? layout.yScale
}
function axisForSeries(layout: LineChartLayout, series: LineSeriesData): LineAxisConfig | null {
  const idx = layout.yAxes.length > 0 ? Math.max(0, Math.min(layout.yAxes.length - 1, series.yAxisIndex)) : 0
  return layout.yAxes[idx]?.axis ?? layout.yAxis
}
function mapSeriesY(layout: LineChartLayout, series: LineSeriesData, value: number): number {
  const scale = scaleForSeries(layout, series)
  const axis = axisForSeries(layout, series)
  const isLog = axis?.type === 'log' && scale.min > 0 && scale.max > 0
  let t: number
  if (isLog) t = (Math.log10(Math.max(value, 1e-12)) - Math.log10(scale.min)) / (Math.log10(scale.max) - Math.log10(scale.min) || 1)
  else t = (value - scale.min) / (scale.max - scale.min || 1)
  if (axis?.reverse) t = 1 - t
  return layout.plot.y + layout.plot.height - Math.max(0, Math.min(1, t)) * layout.plot.height
}
function xAxisEntryForSeries(layout: LineChartLayout, series: LineSeriesData): { axis: LineAxisConfig | null; scale: LineAxisScale } {
  const idx = layout.xScales && layout.xScales.length > 0 ? Math.max(0, Math.min(layout.xScales.length - 1, series.xAxisIndex)) : 0
  const entry = layout.xScales?.[idx]
  return { axis: entry?.axis ?? layout.xAxis, scale: entry?.scale ?? layout.yScale }
}
function mapSeriesX(layout: LineChartLayout, series: LineSeriesData, value: number): number {
  const { axis, scale } = xAxisEntryForSeries(layout, series)
  const isLog = axis?.type === 'log' && scale.min > 0 && scale.max > 0
  let t: number
  if (isLog) t = (Math.log10(Math.max(value, 1e-12)) - Math.log10(scale.min)) / (Math.log10(scale.max) - Math.log10(scale.min) || 1)
  else t = (value - scale.min) / (scale.max - scale.min || 1)
  if (axis?.reverse) t = 1 - t
  return layout.plot.x + Math.max(0, Math.min(1, t)) * layout.plot.width
}
function drawPointShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  type: string,
  fill: string | CanvasGradient,
  border: string | CanvasGradient,
  borderWidth: number,
  image: HTMLImageElement | null,
): void {
  ctx.save()
  if (image) {
    ctx.drawImage(image, x - w / 2, y - h / 2, Math.max(1, w), Math.max(1, h))
  } else {
    ctx.fillStyle = fill
    ctx.strokeStyle = border
    ctx.lineWidth = Math.max(0, borderWidth)
    ctx.beginPath()
    if (type === 'rect') ctx.rect(x - w / 2, y - h / 2, w, h)
    else if (type === 'triangle') {
      ctx.moveTo(x, y - h / 2)
      ctx.lineTo(x + w / 2, y + h / 2)
      ctx.lineTo(x - w / 2, y + h / 2)
      ctx.closePath()
    } else if (type === 'diamond') {
      ctx.moveTo(x, y - h / 2)
      ctx.lineTo(x + w / 2, y)
      ctx.lineTo(x, y + h / 2)
      ctx.lineTo(x - w / 2, y)
      ctx.closePath()
    } else ctx.arc(x, y, Math.max(0.5, Math.min(w, h) / 2), 0, Math.PI * 2)
    ctx.fill()
    if (ctx.lineWidth > 0) ctx.stroke()
  }
  ctx.restore()
}
function drawSeriesMarkLines(ctx: CanvasRenderingContext2D, layout: LineChartLayout, series: LineSeriesData, onTop: boolean): void {
  const lines = series.markLines.filter((item) => bool(item.onTop, false) === onTop)
  for (const item of lines) {
    const type = String(item.type || '')
    const values = series.data.filter((v) => Number.isFinite(v))
    let value = item.value !== undefined && item.value !== null ? Number(item.value) : Number.NaN
    if (type === 'min') value = Math.min(...values)
    else if (type === 'max') value = Math.max(...values)
    else if (type === 'average') value = values.length ? values.reduce((a, b) => a + b, 0) / values.length : Number.NaN
    if (!Number.isFinite(value)) continue
    const y = mapSeriesY(layout, series, value)
    if (y < layout.plot.y || y > layout.plot.y + layout.plot.height) continue
    const lineStyle: LineRecord = { ...asRecord(item.lineStyle), color: item.color || asRecord(item.lineStyle).color || series.color }
    ctx.save()
    ctx.strokeStyle = linePaint(ctx, lineStyle.color, layout.plot.x, y, layout.plot.width, 1, series.color)
    ctx.lineWidth = Math.max(0, num(lineStyle.width, 1))
    ctx.setLineDash(Array.isArray(lineStyle.pattern) ? lineStyle.pattern.map((v: unknown) => num(v, 0)) : [])
    ctx.beginPath()
    ctx.moveTo(layout.plot.x, y)
    ctx.lineTo(layout.plot.x + layout.plot.width, y)
    ctx.stroke()
    ctx.restore()
    const labelStyle = asRecord(item.labelStyle)
    if (labelStyle.visible !== false && item.name) {
      drawTextBlock(ctx, String(item.name), layout.plot.x + layout.plot.width - 4, y - 4, { ...labelStyle, color: labelStyle.color || series.color }, 'right', 'bottom', { id: '' } as Node2D, { data: item, name: item.name })
    }
  }
}

function parseChartColor(raw: unknown): [number, number, number] | null {
  let value: unknown = raw
  if (Array.isArray(raw)) value = [...raw].reverse().find((entry) => typeof entry === 'string' && /^(#|rgb)/i.test(entry))
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed)
  if (hex) {
    const v = hex[1]!.length === 3 ? hex[1]!.split('').map((c) => c + c).join('') : hex[1]!
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)]
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(trimmed)
  if (rgb) {
    const parts = rgb[1]!.split(',').map((x) => Number(x.trim()))
    if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) return [parts[0]!, parts[1]!, parts[2]!]
  }
  return null
}
export function chartColorWithBrightness(raw: unknown, brightness: number, fallback = '#69c1f2'): string {
  const rgb = parseChartColor(raw)
  if (!rgb) return fallback
  const b = Math.max(-1, Math.min(1, Number.isFinite(brightness) ? brightness / 100 : 0))
  const target = b >= 0 ? 255 : 0
  const t = Math.abs(b)
  const mix = (c: number) => Math.round(c + (target - c) * t)
  return `rgb(${mix(rgb[0])}, ${mix(rgb[1])}, ${mix(rgb[2])})`
}
export function makeTintedBarImage(image: HTMLImageElement, rawColor: unknown, fallback: string): CanvasImageSource {
  const rgb = parseChartColor(rawColor) ?? parseChartColor(fallback) ?? [105, 193, 242]
  const color = typeof rawColor === 'string' ? rawColor : typeof fallback === 'string' ? fallback : `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
  if (typeof document === 'undefined') return image
  try {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, image.width || 1)
    canvas.height = Math.max(1, image.height || 1)
    const ctx = canvas.getContext('2d')
    if (!ctx) return image
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = color
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    return canvas
  } catch {
    return image
  }
}
export function barCornerRadius(raw: unknown): number {
  if (Array.isArray(raw)) {
    const vals = raw.map((v) => Math.max(0, num(v, 0)))
    return Math.max(0, ...vals)
  }
  return Math.max(0, num(raw, 0))
}
export function drawBarRoundedFill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number): void {
  const r = Math.max(0, Math.min(radius, Math.min(w, h) / 2))
  ctx.beginPath()
  if (r > 0 && typeof (ctx as unknown as { roundRect?: (...a: unknown[]) => void }).roundRect === 'function') {
    ;(ctx as unknown as { roundRect: (...a: unknown[]) => void }).roundRect(x, y, w, h, r)
  } else {
    ctx.rect(x, y, w, h)
  }
  ctx.fill()
}
export function drawBarZebra(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, style: LineRecord, color: unknown): void {
  const angle = (num(style.zebraAngle, 45) * Math.PI) / 180
  const lineWidth = Math.max(1, num(style.zebraLineWidth, 6))
  const gap = Math.max(1, num(style.zebraGap, 2))
  const cx = x + w / 2
  const cy = y + h / 2
  const span = Math.hypot(w, h) + lineWidth * 2
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.translate(cx, cy)
  ctx.rotate(angle)
  ctx.strokeStyle = chartColorWithBrightness(color, 45, 'rgba(255,255,255,0.45)')
  ctx.lineWidth = lineWidth
  for (let offset = -span; offset <= span; offset += lineWidth + gap) {
    ctx.beginPath()
    ctx.moveTo(offset, -span)
    ctx.lineTo(offset, span)
    ctx.stroke()
  }
  ctx.restore()
}
function drawBarSeries(
  ctx: CanvasRenderingContext2D,
  layout: LineChartLayout,
  entry: { series: LineSeriesData; points: Array<{ x: number; y: number; value: number; defined: boolean; index: number; color: string }> },
  images: LineChartImageMap,
  progress: number,
  node: Node2D,
): void {
  const { series, points } = entry
  const { plot, config } = layout
  const horizontal = Boolean(layout.horizontal)
  const isPercent = series.type === 'percentBar'
  const isRange = series.type === 'rangeBar'
  const style = isRange ? series.rangeBarStyle : series.barStyle
  const waterfall = series.waterfallStyle
  const waterfallEnabled = series.type === 'bar' && bool(waterfall.enabled, false)
  const band = horizontal
    ? (layout.yPositions && layout.yPositions.length > 1 ? Math.abs(layout.yPositions[1]! - layout.yPositions[0]!) : plot.height / 4)
    : (layout.xPositions.length > 1 ? Math.abs(layout.xPositions[1]! - layout.xPositions[0]!) : plot.width / 4)
  const barTypes = new Set(['bar', 'percentBar', 'histogram', 'rangeBar'])
  const barEntries = layout.seriesLayout.filter((e) => barTypes.has(e.series.type))
  const slotKeyFor = (s: LineSeriesData) => s.type === 'percentBar'
    ? (s.stack ? `stack:${s.stack}` : 'percentBar')
    : (s.stack ? `stack:${s.stack}` : `series:${s.index}`)
  const slotKeys = Array.from(new Set(barEntries.map((e) => slotKeyFor(e.series))))
  const slotIndex = Math.max(0, slotKeys.indexOf(slotKeyFor(series)))
  const slotCount = Math.max(1, slotKeys.length)
  const categoryPadding = Math.max(0, num(style.categoryPadding, 0))
  const bound = Math.max(1, (band - categoryPadding * 2) / slotCount)
  const configuredBarWidth = series.barWidth > 0 ? series.barWidth : num(style.barWidth, 0)
  const barW = Math.max(1, configuredBarWidth > 0 ? (configuredBarWidth <= 1 ? bound * configuredBarWidth : configuredBarWidth) : Math.min(40, 0.6 * bound))
  const barGap = num(style.barGap, 0)
  const slotOffset = barGap > 0
    ? (() => {
        const total = slotCount * barW + (slotCount - 1) * barGap
        return -total / 2 + slotIndex * (barW + barGap) + barW / 2
      })()
    : -band / 2 + categoryPadding + slotIndex * bound + bound / 2
  const border = asRecord(style.borderStyle)
  const borderColor = border.color ? linePaint(ctx, border.color, plot.x, plot.y, plot.width, plot.height, series.color) : ''
  const borderWidth = Math.max(0, num(border.width, 0))
  const stackKey = series.stack
  const stackPeers = layout.seriesLayout.filter((e) => e.series.index !== series.index && e.series.stack === stackKey && stackKey && e.series.type === series.type)
  const prevStackBase = (i: number) => {
    let base = 0
    const peers = isPercent
      ? layout.seriesLayout.filter((e) => e.series.index !== series.index && e.series.type === 'percentBar' && (!stackKey || e.series.stack === stackKey))
      : stackPeers
    for (const peer of peers) {
      if (peer.series.index > series.index) continue
      const v = peer.points[i]?.value
      if (typeof v === 'number' && Number.isFinite(v)) base += v
    }
    return base
  }
  const percentTotal = (i: number) => {
    let total = 0
    for (const e of layout.seriesLayout) {
      if (e.series.type !== 'percentBar') continue
      if (stackKey && e.series.stack !== stackKey) continue
      const v = e.points[i]?.value
      if (typeof v === 'number' && Number.isFinite(v)) total += Math.abs(v)
    }
    return total || 1
  }
  let waterfallRunning = 0
  const seriesColorFallback = typeof series.color === 'string' ? series.color : '#69c1f2'
  for (const p of points) {
    if (!p.defined) continue
    const value = p.value
    const categoryStyle = Array.isArray((node.chartData as any)?.categoryStyles) ? asRecord((node.chartData as any).categoryStyles[p.index]) : {}
    const pointStyle = { ...style, ...asRecord(categoryStyle.barStyle) }
    let base = 0
    let end = value
    let percentMode = false
    if (isPercent) {
      percentMode = true
      base = prevStackBase(p.index)
      end = base + value
    } else if (waterfallEnabled) {
      base = waterfallRunning
      end = waterfallRunning + value
      waterfallRunning = end
    } else if (stackKey) {
      base = prevStackBase(p.index)
      end = base + value
    } else if (isRange) {
      base = 0
      end = value
    }
    let rectX: number
    let rectY: number
    let rectW: number
    let rectH: number
    if (horizontal) {
      let x0: number
      let x1: number
      if (percentMode) {
        const total = percentTotal(p.index)
        x0 = plot.x + (base / total) * plot.width
        x1 = plot.x + (end / total) * plot.width
      } else {
        x0 = mapSeriesX(layout, series, base)
        x1 = mapSeriesX(layout, series, end)
      }
      x1 = x0 + (x1 - x0) * progress
      rectX = Math.min(x0, x1)
      rectY = p.y + slotOffset + series.barOffset - barW / 2
      rectW = Math.max(1, Math.abs(x1 - x0))
      rectH = barW
    } else {
      let y0: number
      let y1: number
      if (percentMode) {
        const total = percentTotal(p.index)
        y0 = plot.y + plot.height - (base / total) * plot.height
        y1 = plot.y + plot.height - (end / total) * plot.height
      } else {
        y0 = mapSeriesY(layout, series, base)
        y1 = mapSeriesY(layout, series, end)
      }
      y1 = y0 + (y1 - y0) * progress
      rectX = p.x + slotOffset + series.barOffset - barW / 2
      rectY = Math.min(y0, y1)
      rectW = barW
      rectH = Math.max(1, Math.abs(y1 - y0))
    }
    const fitColor = pointStyle.fitColors && Array.isArray(config.colors) && config.colors.length > 0
      ? String(config.colors[p.index % config.colors.length])
      : ''
    const visualColor = getVisualMapColor(config.visualMap, p.value, fitColor || seriesColorFallback)
    const baseColor = waterfallEnabled ? (waterfall.waterfallColor || visualColor) : visualColor
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    const info = {
      value: p.value,
      index: p.index,
      seriesData: series,
      series,
      valueData: series.raw,
      valueList: series.data,
      rect: { x: rectX, y: rectY, width: rectW, height: rectH },
      style: pointStyle,
    }
    const extend = Math.max(0, num(pointStyle.areaExtendSize, 0))
    const areaRect = horizontal
      ? { x: plot.x, y: rectY - extend, width: plot.width, height: rectH + extend * 2 }
      : { x: rectX - extend, y: plot.y, width: rectW + extend * 2, height: plot.height }
    const areaColor = pointStyle.areaColor
    const areaImage = pointStyle.areaImage ? (images[String(pointStyle.areaImage)] ?? null) : null
    if (areaColor || areaImage) {
      ctx.save()
      if (areaImage) {
        const pattern = ctx.createPattern(areaImage, 'repeat')
        ctx.fillStyle = pattern ?? linePaint(ctx, areaColor || baseColor, areaRect.x, areaRect.y, areaRect.width, areaRect.height, seriesColorFallback)
      } else {
        ctx.fillStyle = linePaint(ctx, areaColor, areaRect.x, areaRect.y, areaRect.width, areaRect.height, seriesColorFallback)
      }
      ctx.fillRect(areaRect.x, areaRect.y, areaRect.width, areaRect.height)
      const areaBorder = asRecord(pointStyle.areaBorderStyle)
      const areaBorderWidth = Math.max(0, num(areaBorder.width, 0))
      if (areaBorderWidth > 0 && areaBorder.color) {
        ctx.strokeStyle = linePaint(ctx, areaBorder.color, areaRect.x, areaRect.y, areaRect.width, areaRect.height, seriesColorFallback)
        ctx.lineWidth = areaBorderWidth
        ctx.setLineDash(Array.isArray(areaBorder.pattern) ? areaBorder.pattern.map((v: unknown) => num(v, 0)) : [])
        ctx.strokeRect(areaRect.x, areaRect.y, areaRect.width, areaRect.height)
      }
      ctx.restore()
    }
    if (bool(pointStyle.containerVisible, false)) {
      const opacity = Math.max(0, Math.min(1, num(pointStyle.containerOpacity, 0.15)))
      ctx.save()
      ctx.globalAlpha = opacity
      ctx.fillStyle = linePaint(ctx, baseColor, plot.x, plot.y, plot.width, plot.height, seriesColorFallback)
      if (horizontal) ctx.fillRect(plot.x, rectY, plot.width, rectH)
      else ctx.fillRect(rectX, plot.y, rectW, plot.height)
      ctx.restore()
    }
    let fillValue: unknown = baseColor
    if (String(pointStyle.getBackground || '').trim()) {
      const custom = callListFunction(String(pointStyle.getBackground), ['info', 'data', 'view'], [info, series.raw, view])
      if (custom !== undefined && custom !== null) fillValue = custom
    }
    let fill: string | CanvasGradient | CanvasPattern = linePaint(ctx, fillValue, rectX, rectY, rectW, rectH, seriesColorFallback)
    const barImage = pointStyle.image ? (images[String(pointStyle.image)] ?? null) : null
    if (barImage) {
      const source = pointStyle.imageBlend ? makeTintedBarImage(barImage, baseColor, seriesColorFallback) : barImage
      const pattern = ctx.createPattern(source, 'repeat')
      if (pattern) fill = pattern
    }
    const barType = String(pointStyle.barType || '')
    const radius = barCornerRadius(border.cornerRadius)
    ctx.save()
    applyShadow(ctx, pointStyle)
    if (barType === 'cuboid') {
      const depth = Math.max(1, Math.min(rectW, rectH) * Math.max(0.02, num(pointStyle.perspectiveRatio, 0.25)) * 0.5)
      const dx = Math.min(depth, rectW / 2)
      const dy = Math.min(depth, rectH / 2)
      const frontX = rectX
      const frontY = rectY + dy
      const frontW = Math.max(1, rectW - dx)
      const frontH = Math.max(1, rectH - dy)
      ctx.fillStyle = fill
      ctx.fillRect(frontX, frontY, frontW, frontH)
      ctx.fillStyle = chartColorWithBrightness(baseColor, num(pointStyle.cuboidTopBrightness, -30), '#365a9e')
      ctx.beginPath()
      ctx.moveTo(frontX, frontY)
      ctx.lineTo(frontX + dx, rectY)
      ctx.lineTo(rectX + rectW, rectY)
      ctx.lineTo(rectX + rectW - dx, frontY)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = chartColorWithBrightness(baseColor, num(pointStyle.cuboidRightBrightness, -15), '#4470b8')
      ctx.beginPath()
      ctx.moveTo(rectX + rectW - dx, frontY)
      ctx.lineTo(rectX + rectW, rectY)
      ctx.lineTo(rectX + rectW, rectY + rectH - dy)
      ctx.lineTo(rectX + rectW - dx, rectY + rectH)
      ctx.closePath()
      ctx.fill()
    } else if (barType === 'cylinder') {
      const bright = Math.max(0, num(pointStyle.cylinderBrightness, 30))
      const light = chartColorWithBrightness(baseColor, bright, '#69c1f2')
      const dark = chartColorWithBrightness(baseColor, -bright * 0.65, '#355da8')
      const topColor = chartColorWithBrightness(baseColor, num(pointStyle.cylinderTopBrightness, -15), '#4f82cf')
      if (horizontal) {
        const capRx = Math.min(rectW * 0.4, Math.max(1, rectH * Math.max(0.05, num(pointStyle.perspectiveRatio, 0.25)) * 0.5))
        const grad = ctx.createLinearGradient(0, rectY, 0, rectY + rectH)
        grad.addColorStop(0, light)
        grad.addColorStop(0.5, typeof baseColor === 'string' ? baseColor : '#69c1f2')
        grad.addColorStop(1, dark)
        ctx.fillStyle = grad
        ctx.fillRect(rectX + capRx, rectY, Math.max(1, rectW - capRx), rectH)
        ctx.fillStyle = topColor
        ctx.beginPath()
        ctx.ellipse(rectX + rectW - capRx, rectY + rectH / 2, capRx, rectH / 2, 0, 0, Math.PI * 2)
        ctx.fill()
      } else {
        const capRy = Math.min(rectH * 0.4, Math.max(1, rectW * Math.max(0.05, num(pointStyle.perspectiveRatio, 0.25)) * 0.5))
        const grad = ctx.createLinearGradient(rectX, 0, rectX + rectW, 0)
        grad.addColorStop(0, light)
        grad.addColorStop(0.5, typeof baseColor === 'string' ? baseColor : '#69c1f2')
        grad.addColorStop(1, dark)
        ctx.fillStyle = grad
        ctx.fillRect(rectX, rectY + capRy, rectW, Math.max(1, rectH - capRy))
        ctx.fillStyle = topColor
        ctx.beginPath()
        ctx.ellipse(rectX + rectW / 2, rectY + capRy, rectW / 2, capRy, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (barType === 'dash-line') {
      ctx.save()
      ctx.globalAlpha = 0.22
      ctx.fillStyle = fill
      drawBarRoundedFill(ctx, rectX, rectY, rectW, rectH, radius)
      ctx.restore()
      const pattern = Array.isArray(pointStyle.dashPattern) && pointStyle.dashPattern.length > 0
        ? pointStyle.dashPattern.map((v: unknown) => Math.max(0, num(v, 0))).filter((v: number) => v > 0)
        : [3, 2]
      ctx.strokeStyle = linePaint(ctx, baseColor, rectX, rectY, rectW, rectH, seriesColorFallback)
      ctx.lineWidth = Math.max(1, borderWidth || 1.5)
      ctx.setLineDash(pattern)
      ctx.strokeRect(rectX, rectY, rectW, rectH)
      ctx.setLineDash([])
    } else {
      ctx.fillStyle = fill
      drawBarRoundedFill(ctx, rectX, rectY, rectW, rectH, radius)
    }
    if (barType === 'zebra-line') {
      drawBarZebra(ctx, rectX, rectY, rectW, rectH, pointStyle, baseColor)
    }
    if (barType === 'tower') {
      const ratio = Math.max(0, Math.min(1, num(pointStyle.towerRatio, 0.75)))
      ctx.save()
      ctx.fillStyle = chartColorWithBrightness(baseColor, 28, '#6ea2f0')
      if (horizontal) {
        const towerW = Math.max(1, rectW * ratio)
        ctx.fillRect(rectX + rectW - towerW, rectY, towerW, rectH)
      } else {
        const towerH = Math.max(1, rectH * ratio)
        ctx.fillRect(rectX, rectY, rectW, towerH)
      }
      ctx.restore()
    }
    if (barType === 'top-line') {
      const lineW = Math.max(0, num(pointStyle.topLineWidth, 2))
      if (lineW > 0) {
        ctx.save()
        const lineColor = pointStyle.topLineColor
          ? linePaint(ctx, pointStyle.topLineColor, rectX, rectY, rectW, rectH, seriesColorFallback)
          : chartColorWithBrightness(baseColor, num(pointStyle.topLineBrightness, 30), '#9bd0ff')
        ctx.fillStyle = lineColor
        if (horizontal) ctx.fillRect(Math.max(rectX, rectX + rectW - lineW), rectY, Math.min(lineW, rectW), rectH)
        else ctx.fillRect(rectX, rectY, rectW, Math.min(lineW, rectH))
        ctx.restore()
      }
    }
    const pointBorder = asRecord(pointStyle.borderStyle)
    const pointBorderColor = pointBorder.color ? linePaint(ctx, pointBorder.color, rectX, rectY, rectW, rectH, seriesColorFallback) : borderColor
    const pointBorderWidth = Math.max(0, num(pointBorder.width, borderWidth))
    if (pointBorderWidth > 0 && pointBorderColor && barType !== 'dash-line') {
      ctx.strokeStyle = pointBorderColor
      ctx.lineWidth = pointBorderWidth
      ctx.setLineDash(Array.isArray(pointBorder.pattern) ? pointBorder.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.strokeRect(rectX, rectY, rectW, rectH)
      ctx.setLineDash([])
    }
    if (String(pointStyle.draw || '').trim()) {
      callListFunction(String(pointStyle.draw), ['g', 'info', 'data', 'view'], [ctx, info, series.raw, view])
    }
    ctx.restore()
  }
}
function drawCandlestickSeries(ctx: CanvasRenderingContext2D, layout: LineChartLayout, entry: { series: LineSeriesData; points: Array<{ x: number; y: number; value: number; defined: boolean; index: number; color: string }> }, progress: number): void {
  const { series, points } = entry
  const { plot } = layout
  const style = series.candlestickStyle
  const lineStyle = asRecord(style.lineStyle)
  const band = layout.xPositions.length > 1 ? Math.abs(layout.xPositions[1]! - layout.xPositions[0]!) : plot.width / 4
  const width = Math.max(1, num(style.width, 0) || band * 0.6)
  const rawRows = Array.isArray(series.raw?.ohlcRows) ? series.raw!.ohlcRows as Array<Record<string, unknown>> : []
  let prev = Number.NaN
  for (const p of points) {
    if (!p.defined) { prev = Number.NaN; continue }
    const row = rawRows[p.index]
    const close = row && Number.isFinite(Number(row.close)) ? Number(row.close) : p.value
    const open = row && Number.isFinite(Number(row.open)) ? Number(row.open) : (Number.isFinite(prev) ? prev : close * 0.94)
    const high = row && Number.isFinite(Number(row.high)) ? Number(row.high) : Math.max(open, close) * 1.08
    const low = row && Number.isFinite(Number(row.low)) ? Number(row.low) : Math.min(open, close) * 0.92
    prev = close
    const up = close >= open
    const color = up ? (lineStyle.color || series.color) : (style.negativeColor || '#ef4444')
    const yOpen = mapSeriesY(layout, series, open)
    const yClose = mapSeriesY(layout, series, close)
    const yHigh = mapSeriesY(layout, series, high)
    const yLow = mapSeriesY(layout, series, low)
    const y1 = yOpen + (yClose - yOpen) * progress
    const yh = yOpen + (yHigh - yOpen) * progress
    const yl = yOpen + (yLow - yOpen) * progress
    ctx.save()
    ctx.strokeStyle = linePaint(ctx, color, p.x, Math.min(yh, yl), width, Math.abs(yl - yh), series.color)
    ctx.fillStyle = linePaint(ctx, color, p.x, Math.min(y1, yOpen), width, Math.abs(y1 - yOpen), series.color)
    ctx.lineWidth = Math.max(1, num(lineStyle.width, 1))
    ctx.setLineDash(Array.isArray(lineStyle.pattern) ? lineStyle.pattern.map((v: unknown) => num(v, 0)) : [])
    ctx.beginPath()
    ctx.moveTo(p.x, yh)
    ctx.lineTo(p.x, yl)
    ctx.stroke()
    const top = Math.min(y1, yOpen)
    const h = Math.max(1, Math.abs(y1 - yOpen))
    ctx.fillRect(p.x - width / 2, top, width, h)
    ctx.strokeRect(p.x - width / 2, top, width, h)
    ctx.restore()
  }
}
function drawBoxplotSeries(ctx: CanvasRenderingContext2D, layout: LineChartLayout, entry: { series: LineSeriesData; points: Array<{ x: number; y: number; value: number; defined: boolean; index: number; color: string }> }, progress: number): void {
  const { series, points } = entry
  const style = series.boxplotStyle
  const band = layout.xPositions.length > 1 ? Math.abs(layout.xPositions[1]! - layout.xPositions[0]!) : layout.plot.width / 4
  const width = Math.max(1, num(style.width, 20) || band * 0.5)
  const endHalf = Math.max(0, num(style.endLineLength, 12)) / 2
  const border = asRecord(style.borderStyle)
  const median = asRecord(style.medianLineStyle)
  const mean = asRecord(style.meanLineStyle)
  const rawRows = Array.isArray(series.raw?.boxplotRows) ? series.raw!.boxplotRows as Array<Record<string, unknown>> : []
  for (const p of points) {
    if (!p.defined) continue
    const rec = rawRows[p.index] ?? rawRows[p.index % Math.max(1, rawRows.length)] ?? {}
    const arr = Array.isArray(rec.values) ? (rec.values as unknown[]).map((v) => Number(v)) : []
    const v = p.value
    const min = Number.isFinite(arr[0]) ? arr[0]! : v * 0.72
    const q1 = Number.isFinite(arr[1]) ? arr[1]! : v * 0.86
    const med = Number.isFinite(arr[2]) ? arr[2]! : v
    const q3 = Number.isFinite(arr[3]) ? arr[3]! : v * 1.12
    const max = Number.isFinite(arr[4]) ? arr[4]! : v * 1.26
    const meanVal = Number.isFinite(arr[5]) ? arr[5]! : Number.NaN
    const yLow = mapSeriesY(layout, series, min)
    const yQ1 = mapSeriesY(layout, series, q1)
    const yQ2 = mapSeriesY(layout, series, med)
    const yQ3 = mapSeriesY(layout, series, q3)
    const yHigh = mapSeriesY(layout, series, max)
    const yy = (y: number) => yLow + (y - yLow) * progress
    const yl = yy(yLow), yh = yy(yHigh), y1 = yy(yQ1), y2 = yy(yQ2), y3 = yy(yQ3)
    const top = Math.min(y1, y3)
    const h = Math.max(1, Math.abs(y1 - y3))
    const boxLeft = p.x - width / 2
    const borderColor = String(border.color || series.color)
    const borderWidth = Math.max(0.5, num(border.width, 1))
    ctx.save()
    applyShadow(ctx, style)
    if (style.lowerBackground) {
      ctx.fillStyle = linePaint(ctx, style.lowerBackground, boxLeft, y2, width, Math.max(1, Math.abs(y2 - y3)), style.lowerBackground)
      ctx.fillRect(boxLeft, Math.min(y2, y3), width, Math.max(1, Math.abs(y2 - y3)))
    }
    if (style.upperBackground) {
      ctx.fillStyle = linePaint(ctx, style.upperBackground, boxLeft, top, width, Math.max(1, Math.abs(y2 - y1)), style.upperBackground)
      ctx.fillRect(boxLeft, Math.min(y2, y1), width, Math.max(1, Math.abs(y2 - y1)))
    }
    ctx.strokeStyle = linePaint(ctx, borderColor, boxLeft, top, width, h, series.color)
    ctx.lineWidth = borderWidth
    ctx.setLineDash(Array.isArray(border.pattern) ? border.pattern.map((v: unknown) => num(v, 0)) : [])
    ctx.beginPath()
    ctx.rect(boxLeft, top, width, h)
    ctx.moveTo(p.x, yl)
    ctx.lineTo(p.x, y1)
    ctx.moveTo(p.x, y3)
    ctx.lineTo(p.x, yh)
    const cap = endHalf > 0 ? endHalf : width / 4
    ctx.moveTo(p.x - cap, yl)
    ctx.lineTo(p.x + cap, yl)
    ctx.moveTo(p.x - cap, yh)
    ctx.lineTo(p.x + cap, yh)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = linePaint(ctx, String(median.color || borderColor), boxLeft, y2, width, 1, series.color)
    ctx.lineWidth = Math.max(0.5, num(median.width, borderWidth))
    ctx.setLineDash(Array.isArray(median.pattern) ? median.pattern.map((v: unknown) => num(v, 0)) : [])
    ctx.beginPath()
    ctx.moveTo(boxLeft, y2)
    ctx.lineTo(boxLeft + width, y2)
    ctx.stroke()
    if (Number.isFinite(meanVal)) {
      const yMean = yy(mapSeriesY(layout, series, meanVal))
      ctx.strokeStyle = linePaint(ctx, String(mean.color || borderColor), boxLeft, yMean, width, 1, series.color)
      ctx.lineWidth = Math.max(0.5, num(mean.width, borderWidth))
      ctx.setLineDash(Array.isArray(mean.pattern) ? mean.pattern.map((v: unknown) => num(v, 0)) : [2, 2])
      ctx.beginPath()
      ctx.moveTo(boxLeft, yMean)
      ctx.lineTo(boxLeft + width, yMean)
      ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.restore()
  }
}
function drawScatterSeries(ctx: CanvasRenderingContext2D, layout: LineChartLayout, entry: { series: LineSeriesData; points: Array<{ x: number; y: number; value: number; defined: boolean; index: number; color: string }> }, images: LineChartImageMap, progress: number, dotMode = false, bubbleMode = false, node?: Node2D): void {
  const { series, points } = entry
  const style = series.scatterStyle
  const baseSize = Math.max(1, num(style.size, 5))
  const maxSize = num(style.maxSize, 0)
  let bubbleRange: [number, number] | null = null
  if ((bubbleMode || dotMode) && maxSize > 0 && maxSize !== baseSize) {
    let minVal = Number.POSITIVE_INFINITY
    let maxVal = Number.NEGATIVE_INFINITY
    for (const peer of layout.seriesLayout) {
      if (peer.series.yAxisIndex !== series.yAxisIndex) continue
      for (const pt of peer.points) {
        if (!pt.defined || !Number.isFinite(pt.value)) continue
        minVal = Math.min(minVal, pt.value)
        maxVal = Math.max(maxVal, pt.value)
      }
    }
    if (Number.isFinite(minVal) && Number.isFinite(maxVal) && maxVal > minVal) bubbleRange = [minVal, maxVal]
  }
  for (const p of points) {
    if (!p.defined) continue
    const category = layout.categories[p.index] ?? ''
    const info = {
      data: series.raw,
      seriesData: series,
      value: p.value,
      index: p.index,
      name: series.displayName,
      seriesName: series.displayName,
      category,
      rawValue: series.data[p.index],
    }
    const view = node ? { width: node.width, height: node.height, id: node.id, name: node.name } : undefined
    let size = baseSize
    if ((dotMode || bubbleMode) && String(style.getSize || '').trim()) {
      const custom = callListFunction(String(style.getSize), ['info', 'data', 'view'], [info, series.raw, view])
      if (custom !== undefined && custom !== null && Number.isFinite(Number(custom))) size = Math.max(1, Number(custom))
    } else if (bubbleMode || (dotMode && maxSize > 0)) {
      if (bubbleRange) {
        const ratio = Math.max(0, Math.min(1, (p.value - bubbleRange[0]) / (bubbleRange[1] - bubbleRange[0])))
        size = Math.max(1, baseSize + ratio * (maxSize - baseSize))
      }
    }
    const backgroundRaw = dotMode && String(style.getBackground || '').trim()
      ? callListFunction(String(style.getBackground), ['info', 'data', 'view'], [info, series.raw, view])
      : (dotMode && style.fitColors ? series.color : (style.background || series.color))
    const borderRaw = dotMode && String(style.getBorderColor || '').trim()
      ? callListFunction(String(style.getBorderColor), ['info', 'data', 'view'], [info, series.raw, view])
      : (style.borderColor || series.color)
    const y = p.y + (p.y - layout.plot.y) * (progress - 1)
    const paintX = bubbleMode ? p.x - size / 2 : p.x
    const paintY = bubbleMode ? y - size / 2 : y
    const background = linePaint(ctx, backgroundRaw, paintX, paintY, size, size, series.color)
    const borderColor = linePaint(ctx, borderRaw, paintX, paintY, size, size, series.color)
    let image: HTMLImageElement | null = style.image ? (images[String(style.image)] ?? null) : null
    if (dotMode && image && (style.imageBlend || style.fitColors) && typeof document !== 'undefined') {
      try {
        const px = Math.max(1, Math.ceil(size))
        const tinted = document.createElement('canvas')
        tinted.width = px
        tinted.height = px
        const tctx = tinted.getContext('2d')
        if (tctx) {
          tctx.drawImage(image, 0, 0, px, px)
          tctx.globalCompositeOperation = 'source-atop'
          tctx.fillStyle = typeof background === 'string' ? background : series.color
          tctx.fillRect(0, 0, px, px)
          image = tinted as unknown as HTMLImageElement
        }
      } catch {
        // keep original image
      }
    }
    drawPointShape(ctx, p.x, y, size, size, String(style.type || 'circle'), background, borderColor, num(style.borderWidth, 1), image)
    if (dotMode && String(style.draw || '').trim()) {
      callListFunction(String(style.draw), ['g', 'info', 'data', 'view'], [
        ctx,
        { ...info, x: p.x, y, size, point: { x: p.x, y, size }, item: series.raw, series },
        series.raw,
        view,
      ])
    }
  }
}
function drawAxisMarkLines(ctx: CanvasRenderingContext2D, layout: LineChartLayout, axis: LineAxisConfig, isX: boolean, scale?: LineAxisScale, axisIndex = 0): void {
  for (const item of axis.markLines) {
    const lineStyle = asRecord(item.lineStyle)
    ctx.save()
    ctx.strokeStyle = linePaint(ctx, item.color || lineStyle.color || 'rgba(145,175,255,0.5)', layout.plot.x, layout.plot.y, layout.plot.width, layout.plot.height, 'rgba(145,175,255,0.5)')
    ctx.lineWidth = Math.max(0, num(lineStyle.width, 1))
    ctx.setLineDash(Array.isArray(lineStyle.pattern) ? lineStyle.pattern.map((v: unknown) => num(v, 0)) : [])
    if (isX) {
      const value = Number(item.value)
      const idx = layout.xLabels.findIndex((l) => String(l) === String(item.value))
      const x = Number.isFinite(value) && !Number.isNaN(value) && layout.xPositions[Math.round(value)] !== undefined ? layout.xPositions[Math.round(value)]! : idx >= 0 ? layout.xPositions[idx]! : layout.plot.x
      ctx.beginPath()
      ctx.moveTo(x, layout.plot.y)
      ctx.lineTo(x, layout.plot.y + layout.plot.height)
      ctx.stroke()
    } else if (scale) {
      const y = mapSeriesY(layout, { yAxisIndex: axisIndex } as LineSeriesData, Number(item.value))
      ctx.beginPath()
      ctx.moveTo(layout.plot.x, y)
      ctx.lineTo(layout.plot.x + layout.plot.width, y)
      ctx.stroke()
    }
    ctx.restore()
  }
}
function drawUnitLabel(ctx: CanvasRenderingContext2D, layout: LineChartLayout, axis: LineAxisConfig, isX: boolean, node: Node2D): void {
  const style = asRecord(axis.unitLabelStyle)
  if (!style.label) return
  const { plot } = layout
  const pos = String(style.position || '')
  let x = plot.x + plot.width / 2
  let y = isX ? plot.y + plot.height + 18 : plot.y + plot.height / 2
  let align: CanvasTextAlign = 'center'
  let baseline: CanvasTextBaseline = 'middle'
  if (pos === 'top') { y = plot.y - 16; baseline = 'bottom' }
  else if (pos === 'bottom') { y = plot.y + plot.height + 18; baseline = 'top' }
  else if (pos === 'left') { x = plot.x - 28; align = 'right'; y = plot.y + plot.height / 2 }
  else if (pos === 'right') { x = plot.x + plot.width + 28; align = 'left'; y = plot.y + plot.height / 2 }
  else if (pos === 'inside') { x = plot.x + plot.width / 2; y = plot.y + plot.height / 2 }
  drawTextBlock(ctx, String(style.label), x + num(style.offsetX, 0), y + num(style.offsetY, 0), style, align, baseline, node, { data: {}, label: style.label })
}
function drawHorizontalAxis(ctx: CanvasRenderingContext2D, layout: LineChartLayout, node: Node2D): void {
  const { plot, categories, yPositions = [], xScales = [] } = layout
  const xAxes = layout.xAxes.length > 0 ? layout.xAxes : (layout.xAxis ? [layout.xAxis] : [])
  xAxes.forEach((axis, axisIndex) => {
    if (!axis || !axis.visible) return
    const entry = xScales[axisIndex]
    const scale = entry?.scale ?? layout.yScale
    const baseY = axis.position === 'top' ? plot.y : plot.y + plot.height
    const splitLine = axis.splitLine
    const axisLine = axis.axisLine
    const axisTick = axis.axisTick
    const axisLabel = axis.axisLabel
    const interval = Math.max(0, Math.round(num(axisLabel.interval, 0)))
    scale.ticks.forEach((tick, tickIndex) => {
      const x = mapSeriesX(layout, { xAxisIndex: axisIndex } as LineSeriesData, tick)
      if (splitLine.visible && String(splitLine.color || '').trim() && !(num(splitLine.interval, 0) > 0 && tickIndex % Math.round(num(splitLine.interval, 0)) !== 0)) {
        ctx.save()
        ctx.lineWidth = Math.max(0, num(splitLine.width, 1))
        ctx.strokeStyle = linePaint(ctx, splitLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.3)')
        ctx.setLineDash(Array.isArray(splitLine.pattern) ? splitLine.pattern.map((v: unknown) => num(v, 0)) : [])
        ctx.beginPath(); ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.height); ctx.stroke()
        ctx.restore()
      }
      if (axisTick.visible && !(num(axisTick.interval, 0) > 0 && tickIndex % Math.round(num(axisTick.interval, 0)) !== 0)) {
        ctx.save()
        ctx.lineWidth = Math.max(0, num(axisTick.width, 1))
        ctx.strokeStyle = linePaint(ctx, axisTick.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.5)')
        const len = Math.max(0, num(axisTick.length, 3))
        const dir = axisTick.inside ? -1 : 1
        ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, baseY + dir * len); ctx.stroke()
        ctx.restore()
      }
      if (axisLabel.visible && !(interval > 1 && tickIndex % interval !== 0)) {
        const gap = Math.max(0, num(axisLabel.axisGap, 10))
        const dir = axis.position === 'top' ? -1 : 1
        drawAxisLabel(ctx, formatLineTick(tick), x, baseY + dir * gap, axisLabel, 'center', dir > 0 ? 'top' : 'bottom', node, { data: { value: tick }, value: tick })
      }
    })
    if (axisLine.visible && String(axisLine.color || '').trim()) {
      ctx.save()
      ctx.lineWidth = Math.max(0, num(axisLine.width, 1))
      ctx.strokeStyle = linePaint(ctx, axisLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(0,128,255,0.5)')
      ctx.beginPath(); ctx.moveTo(plot.x, baseY); ctx.lineTo(plot.x + plot.width, baseY); ctx.stroke()
      ctx.restore()
    }
    drawUnitLabel(ctx, layout, axis, true, node)
  })
  const yAxis = layout.yAxis
  if (yAxis && yAxis.visible) {
    const right = yAxis.position === 'right'
    const baseX = right ? plot.x + plot.width : plot.x
    const interval = Math.max(0, Math.round(num(yAxis.axisLabel.interval, 0)))
    if (yAxis.splitLine.visible && String(yAxis.splitLine.color || '').trim()) {
      categories.forEach((_, i) => {
        if (num(yAxis.splitLine.interval, 0) > 0 && i % Math.round(num(yAxis.splitLine.interval, 0)) !== 0) return
        const y = yPositions[i] ?? plot.y
        ctx.save()
        ctx.lineWidth = Math.max(0, num(yAxis.splitLine.width, 1))
        ctx.strokeStyle = linePaint(ctx, yAxis.splitLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.3)')
        ctx.setLineDash(Array.isArray(yAxis.splitLine.pattern) ? yAxis.splitLine.pattern.map((v: unknown) => num(v, 0)) : [])
        ctx.beginPath(); ctx.moveTo(plot.x, y); ctx.lineTo(plot.x + plot.width, y); ctx.stroke()
        ctx.restore()
      })
    }
    if (yAxis.axisLine.visible && String(yAxis.axisLine.color || '').trim()) {
      ctx.save()
      ctx.lineWidth = Math.max(0, num(yAxis.axisLine.width, 1))
      ctx.strokeStyle = linePaint(ctx, yAxis.axisLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(0,128,255,0.5)')
      ctx.beginPath(); ctx.moveTo(baseX, plot.y); ctx.lineTo(baseX, plot.y + plot.height); ctx.stroke()
      ctx.restore()
    }
    if (yAxis.axisTick.visible) {
      ctx.save()
      ctx.lineWidth = Math.max(0, num(yAxis.axisTick.width, 1))
      ctx.strokeStyle = linePaint(ctx, yAxis.axisTick.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.5)')
      const len = Math.max(0, num(yAxis.axisTick.length, 3))
      const dir = right ? 1 : -1
      yPositions.forEach((y) => {
        ctx.beginPath(); ctx.moveTo(baseX, y); ctx.lineTo(baseX + dir * len * (yAxis.axisTick.inside ? -1 : 1), y); ctx.stroke()
      })
      ctx.restore()
    }
    if (yAxis.axisLabel.visible) {
      const gap = Math.max(0, num(yAxis.axisLabel.axisGap, 6))
      const align: CanvasTextAlign = right ? 'left' : 'right'
      categories.forEach((label, i) => {
        if (interval > 1 && i % interval !== 0) return
        const y = yPositions[i] ?? plot.y
        drawAxisLabel(ctx, label, baseX + (right ? gap : -gap), y, yAxis.axisLabel, align, 'middle', node, { data: { name: label, value: label, index: i }, label, value: label })
      })
    }
    drawUnitLabel(ctx, layout, yAxis, false, node)
  }
}

function drawAxis(ctx: CanvasRenderingContext2D, layout: LineChartLayout, isX: boolean, node: Node2D, pointerIndex: number | null = null): void {
  if (layout.horizontal) { drawHorizontalAxis(ctx, layout, node); return }
  const { plot } = layout
  if (isX) {
    const xAxes = layout.xAxes.length > 0 ? layout.xAxes : (layout.xAxis ? [layout.xAxis] : [])
    xAxes.forEach((axis) => {
      if (!axis || !axis.visible) return
      const axisLine = axis.axisLine
      const axisTick = axis.axisTick
      const splitLine = axis.splitLine
      const axisLabel = axis.axisLabel
      const baseY = axis.position === 'top' ? plot.y : plot.y + plot.height
      const interval = Math.max(0, Math.round(num(axisLabel.interval, 0)))
      const tickInterval = Math.max(0, Math.round(num(axisTick.interval, 0)))
      const splitInterval = Math.max(0, Math.round(num(splitLine.interval, 0)))
      if (splitLine.visible) {
        for (let i = 0; i < layout.xPositions.length; i += 1) {
          if (splitInterval > 0 && i % splitInterval !== 0) continue
          const x = layout.xPositions[i]!
          if (String(splitLine.color || '').trim()) {
            ctx.save()
            ctx.lineWidth = Math.max(0, num(splitLine.width, 1))
            ctx.strokeStyle = linePaint(ctx, splitLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.3)')
            ctx.setLineDash(Array.isArray(splitLine.pattern) ? splitLine.pattern.map((v: unknown) => num(v, 0)) : [])
            ctx.lineDashOffset = num(splitLine.dashOffset, 0)
            ctx.beginPath(); ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.height); ctx.stroke()
            ctx.restore()
          }
        }
      }
      const axisLineY = axisLine.onZero ? mapSeriesY(layout, { yAxisIndex: 0 } as LineSeriesData, 0) : baseY
      const lineY = axisLine.onZero && axisLineY >= plot.y && axisLineY <= plot.y + plot.height ? axisLineY : baseY
      if (axisLine.visible && String(axisLine.color || '').trim()) {
        ctx.save()
        ctx.lineWidth = Math.max(0, num(axisLine.width, 1))
        ctx.strokeStyle = linePaint(ctx, axisLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(0,128,255,0.5)')
        ctx.setLineDash(Array.isArray(axisLine.pattern) ? axisLine.pattern.map((v: unknown) => num(v, 0)) : [])
        const extend = Math.max(0, num(axis.extendSize, 0))
        ctx.beginPath(); ctx.moveTo(plot.x, lineY); ctx.lineTo(plot.x + plot.width + extend, lineY); ctx.stroke()
        ctx.restore()
      }
      if (axisTick.visible) {
        ctx.save()
        ctx.lineWidth = Math.max(0, num(axisTick.width, 1))
        ctx.strokeStyle = linePaint(ctx, axisTick.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.5)')
        for (let i = 0; i < layout.xPositions.length; i += 1) {
          if (tickInterval > 0 && i % tickInterval !== 0) continue
          const x = layout.xPositions[i]!
          const len = Math.max(0, num(axisTick.length, 3))
          const dir = axisTick.inside ? -1 : 1
          ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, baseY + dir * len); ctx.stroke()
        }
        ctx.restore()
      }
      if (axisLabel.visible) {
        const gap = Math.max(0, num(axisLabel.axisGap, 10))
        const dir = axis.position === 'top' ? -1 : 1
        layout.xLabels.forEach((label, i) => {
          if (interval > 1 && i % interval !== 0) return
          const x = layout.xPositions[i] ?? plot.x
          drawAxisLabel(ctx, label, x, baseY + dir * gap, axisLabel, 'center', dir > 0 ? 'top' : 'bottom', node, { data: { name: label, value: label, index: i }, label, value: label })
        })
      }
      drawAxisMarkLines(ctx, layout, axis, true)
      drawUnitLabel(ctx, layout, axis, true, node)
    })
    void pointerIndex
    return
  }
  const yEntries = layout.yAxes.length > 0 ? layout.yAxes : (layout.yAxis ? [{ axis: layout.yAxis, scale: layout.yScale }] : [])
  yEntries.forEach((entry, axisIndex) => {
    const axis = entry.axis
    const scale = entry.scale
    if (!axis || !axis.visible) return
    const axisLine = axis.axisLine
    const axisTick = axis.axisTick
    const splitLine = axis.splitLine
    const axisLabel = axis.axisLabel
    const right = axis.position === 'right'
    const baseX = right ? plot.x + plot.width + axisIndex * 24 : plot.x - axisIndex * 24
    const interval = Math.max(0, Math.round(num(axisLabel.interval, 0)))
    const tickInterval = Math.max(0, Math.round(num(axisTick.interval, 0)))
    const splitInterval = Math.max(0, Math.round(num(splitLine.interval, 0)))
    const mapTickY = (tick: number) => mapSeriesY(layout, { yAxisIndex: axisIndex } as LineSeriesData, tick)
    scale.ticks.forEach((tick, tickIndex) => {
      const y = mapTickY(tick)
      if (splitLine.visible && String(splitLine.color || '').trim()) {
        if (!(splitInterval > 0 && tickIndex % splitInterval !== 0)) {
          ctx.save()
          ctx.lineWidth = Math.max(0, num(splitLine.width, 1))
          ctx.strokeStyle = linePaint(ctx, splitLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.3)')
          ctx.setLineDash(Array.isArray(splitLine.pattern) ? splitLine.pattern.map((v: unknown) => num(v, 0)) : [])
          ctx.lineDashOffset = num(splitLine.dashOffset, 0)
          ctx.beginPath(); ctx.moveTo(plot.x, y); ctx.lineTo(plot.x + plot.width, y); ctx.stroke()
          ctx.restore()
        }
      }
      if (splitLine.visible && num(splitLine.minorLineCount, 0) > 0 && tickIndex < scale.ticks.length - 1) {
        const nextY = mapTickY(scale.ticks[tickIndex + 1]!)
        const count = Math.max(1, Math.round(num(splitLine.minorLineCount, 0)))
        const minor = asRecord(splitLine.minorLineStyle)
        for (let m = 1; m <= count; m += 1) {
          const my = y + (nextY - y) * (m / (count + 1))
          ctx.save()
          ctx.lineWidth = Math.max(0, num(minor.width, 1))
          ctx.strokeStyle = linePaint(ctx, minor.color || splitLine.color, plot.x, my, plot.width, 1, 'rgba(145,175,255,0.15)')
          ctx.setLineDash(Array.isArray(minor.pattern) ? minor.pattern.map((v: unknown) => num(v, 0)) : [])
          ctx.beginPath(); ctx.moveTo(plot.x, my); ctx.lineTo(plot.x + plot.width, my); ctx.stroke()
          ctx.restore()
        }
      }
      if (axisTick.visible) {
        if (!(tickInterval > 0 && tickIndex % tickInterval !== 0)) {
          ctx.save()
          ctx.lineWidth = Math.max(0, num(axisTick.width, 1))
          ctx.strokeStyle = linePaint(ctx, axisTick.color, plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.5)')
          const len = Math.max(0, num(axisTick.length, 3))
          const dir = right ? 1 : -1
          ctx.beginPath(); ctx.moveTo(baseX, y); ctx.lineTo(baseX + dir * len * (axisTick.inside ? -1 : 1), y); ctx.stroke()
          ctx.restore()
        }
      }
      if (axisLabel.visible) {
        if (!(interval > 1 && tickIndex % interval !== 0)) {
          const gap = Math.max(0, num(axisLabel.axisGap, 6))
          const align: CanvasTextAlign = right ? 'left' : 'right'
          drawAxisLabel(ctx, formatLineTick(tick), baseX + (right ? gap : -gap), y, axisLabel, align, 'middle', node, { data: { value: tick }, value: tick })
        }
      }
    })
    if (axisLine.visible && String(axisLine.color || '').trim()) {
      ctx.save()
      ctx.lineWidth = Math.max(0, num(axisLine.width, 1))
      ctx.strokeStyle = linePaint(ctx, axisLine.color, plot.x, plot.y, plot.width, plot.height, 'rgba(0,128,255,0.5)')
      ctx.setLineDash(Array.isArray(axisLine.pattern) ? axisLine.pattern.map((v: unknown) => num(v, 0)) : [])
      const extend = Math.max(0, num(axis.extendSize, 0))
      ctx.beginPath(); ctx.moveTo(baseX, plot.y - extend); ctx.lineTo(baseX, plot.y + plot.height); ctx.stroke()
      ctx.restore()
    }
    drawAxisMarkLines(ctx, layout, axis, false, scale, axisIndex)
    drawUnitLabel(ctx, layout, axis, false, node)
    const breakStyle = asRecord(axis.breakStyle)
    if (bool(breakStyle.visible, false)) {
      const by = plot.y + plot.height / 2
      const size = Math.max(2, num(breakStyle.size, 8))
      ctx.save()
      ctx.strokeStyle = linePaint(ctx, breakStyle.color || 'rgb(121,165,209)', baseX - size, by, size * 2, size, 'rgb(121,165,209)')
      ctx.lineWidth = Math.max(0.5, num(breakStyle.width, 1))
      ctx.beginPath()
      ctx.moveTo(baseX - size, by + size / 2)
      ctx.lineTo(baseX + size, by - size / 2)
      ctx.stroke()
      ctx.restore()
    }
  })
  void pointerIndex
}

function drawSeries(ctx: CanvasRenderingContext2D, layout: LineChartLayout, node: Node2D, images: LineChartImageMap, hoverIndex: number | null, progress: number, pointerIndex: number | null, dotMode = false, bubbleMode = false): void {
  const { plot, config } = layout
  const focus = asRecord(config.focusStyle)
  const focusEnabled = bool(focus.focusable, false) || bool(asRecord(config.hoverStyle).focusable, false)
  const blurOpacity = Math.max(0, Math.min(1, num(focus.blurOpacity, num(asRecord(config.hoverStyle).blurOpacity, 0.5))))
  for (const entry of layout.seriesLayout) {
    const { series, points } = entry
    ctx.save()
    if (hoverIndex !== null && focusEnabled && series.index !== hoverIndex) ctx.globalAlpha = blurOpacity
    if (series.clip) {
      ctx.beginPath()
      ctx.rect(plot.x, plot.y, plot.width, plot.height)
      ctx.clip()
    }
    const lineStyle = series.lineStyle
    const color = String(lineStyle.color || series.color)
    const stackedLine = Boolean(series.stack) && (series.type === 'line' || series.type === 'area')
    const stackPeers = stackedLine
      ? layout.seriesLayout.filter((e) => e.series.index < series.index && e.series.stack === series.stack && (e.series.type === 'line' || e.series.type === 'area'))
      : []
    const stackBaseAt = (i: number) => {
      let base = 0
      for (const peer of stackPeers) {
        const v = peer.points[i]?.value
        if (typeof v === 'number' && Number.isFinite(v)) base += v
      }
      return base
    }
    const drawPoints = points.map((p, i) => {
      const x = plot.x + (p.x - plot.x) * progress
      if (!p.defined) return { ...p, x, y: Number.NaN, baseY: Number.NaN }
      if (stackedLine) {
        const base = stackBaseAt(i)
        const yRaw = mapSeriesY(layout, series, base + p.value)
        const baseRaw = mapSeriesY(layout, series, base)
        return {
          ...p,
          x,
          y: plot.y + plot.height - (plot.y + plot.height - yRaw) * progress,
          baseY: plot.y + plot.height - (plot.y + plot.height - baseRaw) * progress,
        }
      }
      return {
        ...p,
        x,
        y: plot.y + plot.height - (plot.y + plot.height - p.y) * progress,
        baseY: plot.y + plot.height,
      }
    })
    if (series.bottomPainter) callListFunction(series.bottomPainter, ['g', 'info', 'data', 'view'], [ctx, { series, layout }, series.raw, node])
    drawSeriesMarkLines(ctx, layout, series, false)
    if (series.type === 'line' || series.type === 'area') {
      const areaStyle = series.areaStyle
      if (areaStyle.color || areaStyle.image) {
        const areaPoints = drawPoints.filter((p) => p.defined)
        if (areaPoints.length >= 2) {
          const scale = scaleForSeries(layout, series)
          let baseY = layout.horizontal ? plot.x : plot.y + plot.height
          const origin = String(areaStyle.origin || 'auto')
          if (layout.horizontal) {
            if (origin === 'start') baseY = areaPoints[0]!.x
            else if (origin === 'end') baseY = areaPoints[areaPoints.length - 1]!.x
            else baseY = plot.x
          } else {
            if (origin === 'start') baseY = areaPoints[0]!.y
            else if (origin === 'end') baseY = areaPoints[areaPoints.length - 1]!.y
            else if (origin === 'previous') {
              const prevEntry = layout.seriesLayout[layout.seriesLayout.findIndex((e) => e.series.index === series.index) - 1]
              if (prevEntry?.points[0]) baseY = prevEntry.points[0].y
            } else if (origin === 'another') {
              const other = layout.seriesLayout.find((e) => String(e.series.tag) === String(areaStyle.anotherTag))
              if (other?.points[0]) baseY = other.points[0].y
            } else if (scale.min <= 0 && scale.max >= 0) baseY = mapSeriesY(layout, series, 0)
          }
          ctx.save()
          ctx.beginPath()
          if (layout.horizontal) {
            ctx.moveTo(baseY, areaPoints[0]!.y)
            areaPoints.forEach((p) => ctx.lineTo(p.x, p.y))
            ctx.lineTo(baseY, areaPoints[areaPoints.length - 1]!.y)
          } else if (stackedLine) {
            ctx.moveTo(areaPoints[0]!.x, areaPoints[0]!.y)
            areaPoints.forEach((p) => ctx.lineTo(p.x, p.y))
            for (let i = areaPoints.length - 1; i >= 0; i -= 1) {
              const base = Number.isFinite(areaPoints[i]!.baseY) ? areaPoints[i]!.baseY : baseY
              ctx.lineTo(areaPoints[i]!.x, base)
            }
          } else {
            ctx.moveTo(areaPoints[0]!.x, baseY)
            areaPoints.forEach((p) => ctx.lineTo(p.x, p.y))
            ctx.lineTo(areaPoints[areaPoints.length - 1]!.x, baseY)
          }
          ctx.closePath()
          const areaImage = areaStyle.image ? (images[String(areaStyle.image)] ?? null) : null
          if (areaImage) {
            const pattern = ctx.createPattern(areaImage, 'repeat')
            ctx.fillStyle = pattern ?? linePaint(ctx, areaStyle.color, plot.x, plot.y, plot.width, plot.height, hexToRgba(color, 0.25))
          } else {
            ctx.fillStyle = linePaint(ctx, areaStyle.color, plot.x, plot.y, plot.width, plot.height, hexToRgba(color, 0.25))
          }
          ctx.fill()
          ctx.restore()
        }
      }
      const segments: Array<typeof drawPoints> = []
      let current: typeof drawPoints = []
      for (const p of drawPoints) {
        if (p.defined) current.push(p)
        else { if (current.length > 0) segments.push(current); current = [] }
      }
      if (current.length > 0) segments.push(current)
      if (series.connectNulls) {
        const defined = drawPoints.filter((p) => p.defined)
        if (defined.length > 0) segments.splice(0, segments.length, defined)
      }
      const width = Math.max(0, num(lineStyle.width, 1))
      if (width > 0) {
        ctx.save()
        ctx.lineWidth = width
        ctx.strokeStyle = getVisualMapGradient(ctx, config.visualMap, plot, linePaint(ctx, color, plot.x, plot.y, plot.width, plot.height, series.color) as string)
        ctx.lineCap = ['butt', 'round', 'square'].includes(String(lineStyle.cap)) ? lineStyle.cap : 'butt'
        ctx.lineJoin = ['miter', 'round', 'bevel'].includes(String(lineStyle.join)) ? lineStyle.join : 'round'
        const lineDash = Array.isArray(lineStyle.pattern) ? lineStyle.pattern.map((v: unknown) => num(v, 0)) : []
        ctx.setLineDash(lineDash)
        ctx.lineDashOffset = num(lineStyle.dashOffset, 0)
        applyShadow(ctx, lineStyle)
        const splitDash = asRecord(lineStyle.splitDashStyle)
        const splitValue = num(splitDash.splitValue, 0)
        const firstSplitPattern = Array.isArray(splitDash.firstPattern) ? splitDash.firstPattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
        const secondSplitPattern = Array.isArray(splitDash.secondPattern) ? splitDash.secondPattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
        const useSplitDash = splitValue > 0 && (firstSplitPattern.length > 0 || secondSplitPattern.length > 0) && !series.smooth && !series.step
        for (const seg of segments) {
          if (seg.length < 2) continue
          const curve = series.smooth > 0
          const step = series.step
          if (useSplitDash) {
            const drawPiece = (a: { x: number; y: number; value?: number }, b: { x: number; y: number; value?: number }, low: boolean) => {
              ctx.beginPath()
              ctx.moveTo(a.x, a.y)
              ctx.lineTo(b.x, b.y)
              ctx.setLineDash(low ? firstSplitPattern : secondSplitPattern)
              ctx.stroke()
            }
            for (let si = 1; si < seg.length; si += 1) {
              const p0 = seg[si - 1]!
              const p1 = seg[si]!
              const v0 = Number(p0.value)
              const v1 = Number(p1.value)
              const low0 = !Number.isFinite(v0) || v0 <= splitValue
              const low1 = !Number.isFinite(v1) || v1 <= splitValue
              if (low0 !== low1) {
                const denom = Number.isFinite(v1) ? v1 - v0 : 1
                const t = Math.max(0, Math.min(1, Math.abs(denom) > 1e-12 ? (splitValue - v0) / denom : 0.5))
                const mid = { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t, value: splitValue }
                drawPiece(p0, mid, low0)
                drawPiece(mid, p1, low1)
              } else {
                drawPiece(p0, p1, low0)
              }
            }
            ctx.setLineDash(lineDash)
            continue
          }
          ctx.beginPath()
          ctx.moveTo(seg[0]!.x, seg[0]!.y)
          if (step) {
            for (let i = 1; i < seg.length; i += 1) {
              const prev = seg[i - 1]!
              const cur = seg[i]!
              if (step === 'start') { ctx.lineTo(prev.x, cur.y); ctx.lineTo(cur.x, cur.y) }
              else if (step === 'end') { ctx.lineTo(cur.x, prev.y); ctx.lineTo(cur.x, cur.y) }
              else { const midX = (prev.x + cur.x) / 2; ctx.lineTo(midX, prev.y); ctx.lineTo(midX, cur.y); ctx.lineTo(cur.x, cur.y) }
            }
          } else if (curve) {
            for (let i = 1; i < seg.length; i += 1) {
              const p0 = seg[i - 2] || seg[i - 1]!
              const p1 = seg[i - 1]!
              const p2 = seg[i]!
              const p3 = seg[i + 1] || p2
              const t = (series.smooth * 0.5) * 0.45
              const cp1x = p1.x + (p2.x - p0.x) * t
              const cp1y = p1.y + (p2.y - p0.y) * t
              const cp2x = p2.x - (p3.x - p1.x) * t
              const cp2y = p2.y - (p3.y - p1.y) * t
              ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y)
            }
          } else {
            for (let i = 1; i < seg.length; i += 1) ctx.lineTo(seg[i]!.x, seg[i]!.y)
          }
          ctx.stroke()
        }
        ctx.restore()
      }
    } else if (series.type === 'scatter') {
      drawScatterSeries(ctx, layout, entry, images, progress, dotMode, bubbleMode, node)
    } else if (series.type === 'bar' || series.type === 'percentBar' || series.type === 'histogram' || series.type === 'rangeBar') {
      drawBarSeries(ctx, layout, entry, images, progress, node)
    } else if (series.type === 'candlestick') {
      drawCandlestickSeries(ctx, layout, entry, progress)
    } else if (series.type === 'boxplot') {
      drawBoxplotSeries(ctx, layout, entry, progress)
    }
    const symbolVisible = series.itemStyle.visible
    if (symbolVisible && series.type !== 'scatter') {
      for (const p of drawPoints) {
        if (!p.defined) continue
        const x = p.x + num(series.itemStyle.offsetX, 0)
        const y = p.y + num(series.itemStyle.offsetY, 0)
        const w = Math.max(0, num(series.itemStyle.width, 5))
        const h = Math.max(0, num(series.itemStyle.height, 5))
        const image = series.itemStyle.image ? (images[String(series.itemStyle.image)] ?? null) : null
        const fill = linePaint(ctx, series.itemStyle.background || getVisualMapColor(config.visualMap, p.value, color), x - w / 2, y - h / 2, w, h, color)
        const borderColor = linePaint(ctx, series.itemStyle.borderColor || color, x - w / 2, y - h / 2, w, h, color)
        drawPointShape(ctx, x, y, w, h, String(series.itemStyle.type || 'circle'), fill, borderColor, num(series.itemStyle.borderWidth, 1), image)
      }
    }
    if (series.labelStyle.visible) {
      const labelStyle = series.labelStyle
      const labelFont = parseFont(String(labelStyle.font || '14px sans-serif, Arial'))
      const visiblePointCount = drawPoints.filter((p) => p.defined).length
      const fitCount = Math.max(1, Math.floor((layout.horizontal ? plot.height : plot.width) / Math.max(36, labelFont.fontSize * 3.2)))
      const intervalStep = labelStyle.useInterval && visiblePointCount > fitCount ? Math.ceil(visiblePointCount / fitCount) : 1
      const stackPeersForLabel = series.stack
        ? layout.seriesLayout.filter((e) => e.series.index < series.index && e.series.stack === series.stack && (e.series.type === 'bar' || e.series.type === 'percentBar' || e.series.type === 'histogram' || e.series.type === 'rangeBar' || ((series.type === 'line' || series.type === 'area') && (e.series.type === 'line' || e.series.type === 'area'))))
        : []
      if (labelStyle.clip) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(plot.x, plot.y, plot.width, plot.height)
        ctx.clip()
      }
      let visibleIndex = 0
      for (const p of drawPoints) {
        if (!p.defined) continue
        const thisVisibleIndex = visibleIndex
        visibleIndex += 1
        if (intervalStep > 1 && thisVisibleIndex % intervalStep !== 0) continue
        const style = labelStyle
        const pos = String(style.position || 'top')
        let x = p.x + num(style.offsetX, 0)
        let y = p.y + num(style.offsetY, 0)
        if (style.useStack !== false && series.stack && !layout.horizontal) {
          let stackBase = 0
          for (const peer of stackPeersForLabel) {
            const peerValue = peer.points[p.index]?.value
            if (typeof peerValue === 'number' && Number.isFinite(peerValue)) stackBase += peerValue
          }
          if (series.type === 'percentBar') {
            let total = 0
            for (const peer of layout.seriesLayout) {
              if (peer.series.type !== 'percentBar') continue
              if (series.stack && peer.series.stack !== series.stack) continue
              const peerValue = peer.points[p.index]?.value
              if (typeof peerValue === 'number' && Number.isFinite(peerValue)) total += Math.abs(peerValue)
            }
            const denom = total || 1
            const yRaw = plot.y + plot.height - ((stackBase + p.value) / denom) * plot.height
            y = plot.y + plot.height - (plot.y + plot.height - yRaw) * progress + num(style.offsetY, 0)
          } else {
            const yRaw = mapSeriesY(layout, series, stackBase + p.value)
            y = plot.y + plot.height - (plot.y + plot.height - yRaw) * progress + num(style.offsetY, 0)
          }
        }
        let align: CanvasTextAlign = 'center'
        let baseline: CanvasTextBaseline = 'middle'
        if (pos === 'bottom') { y += 8; baseline = 'top' }
        else if (pos === 'left') { x -= 8; align = 'right' }
        else if (pos === 'right') { x += 8; align = 'left' }
        else if (pos.startsWith('inside')) { y -= 4; baseline = 'bottom'; align = 'center' }
        else { y -= 8; baseline = 'bottom' }
        const info = { data: { name: series.name, value: p.value, category: layout.categories[p.index], series: series.displayName }, value: p.value, name: series.displayName, category: layout.categories[p.index], index: p.index }
        const customValue = series.getValue ? callListFunction(series.getValue, ['info', 'data', 'view'], [info, info.data, node]) : undefined
        const precision = Math.max(0, Math.round(num(style.precision, 0)))
        const numericValue = precision > 0 && Number.isFinite(p.value) ? p.value.toFixed(Math.min(12, precision)) : formatLineTick(p.value)
        const raw = customValue !== undefined && customValue !== null ? String(customValue) : numericValue
        let colorStyle: LineRecord = style.fitColors && !style.color ? { ...style, color } : style
        if (String(style.getColor || '').trim()) {
          const customColor = callListFunction(String(style.getColor), ['info', 'data', 'view'], [info, info.data, node])
          if (customColor !== undefined && customColor !== null && String(customColor).trim()) colorStyle = { ...colorStyle, color: String(customColor) }
        }
        drawTextBlock(ctx, formatLabel(raw, colorStyle, info), x, y, colorStyle, align, baseline, node, info)
      }
      if (labelStyle.clip) ctx.restore()
    }
    drawSeriesMarkLines(ctx, layout, series, true)
    if (series.topPainter) callListFunction(series.topPainter, ['g', 'info', 'data', 'view'], [ctx, { series, layout }, series.raw, node])
    ctx.restore()
  }
  void pointerIndex
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: unknown): void {
  const vals = Array.isArray(radius) ? radius.map((v: unknown) => Math.max(0, num(v, 0))) : [Math.max(0, num(radius, 0))]
  const r = vals.length >= 4 ? vals : vals.length === 1 ? [vals[0]!, vals[0]!, vals[0]!, vals[0]!] : [vals[0] ?? 0, vals[1] ?? vals[0] ?? 0, vals[0] ?? 0, vals[1] ?? vals[0] ?? 0]
  const [tl, tr, br, bl] = r.map((v) => Math.min(v, Math.abs(w) / 2, Math.abs(h) / 2)) as [number, number, number, number]
  ctx.beginPath()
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
function normalizeLegendPadding(raw: unknown, fallback: number[]): number[] {
  if (Array.isArray(raw) && raw.length > 0) {
    const vals = raw.map((v: unknown) => Math.max(0, num(v, 0)))
    if (vals.length === 1) return [vals[0]!, vals[0]!, vals[0]!, vals[0]!]
    if (vals.length === 2) return [vals[0]!, vals[1]!, vals[0]!, vals[1]!]
    if (vals.length === 3) return [vals[0]!, vals[1]!, vals[2]!, vals[1]!]
    return [vals[0]!, vals[1]!, vals[2]!, vals[3]!]
  }
  return [...fallback]
}
export function drawLegend(ctx: CanvasRenderingContext2D, layout: LineChartLayout, node: Node2D, images: LineChartImageMap): void {
  const { config } = layout
  if (!layout.legendItems.length) return
  const ls = config.legendStyle
  const iconStyle = asRecord(ls.iconStyle)
  const labelStyle = asRecord(ls.labelStyle)
  const itemStyle = asRecord(ls.itemStyle)
  const invisible = asRecord(ls.invisibleStyle)
  const iconW = Math.max(0, num(iconStyle.width, 12))
  const iconH = Math.max(0, num(iconStyle.height, 12))
  const gap = Math.max(0, num(iconStyle.gap, 10))
  const iconOffX = num(iconStyle.offsetX, 0)
  const iconOffY = num(iconStyle.offsetY, 0)
  const iconOrientation = String(iconStyle.orientation || 'left')
  const iconKey = String(iconStyle.icon || '')
  const itemPad = normalizeLegendPadding(itemStyle.padding, [0, 0, 0, 0]) as [number, number, number, number]
  const [ipt, ipr, ipb, ipl] = itemPad
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const labelFont = parseFont(String(labelStyle.font || '14px arial, sans-serif'))
  const labelTextFor = (seriesIndex: number, name: string): { text: string; series: LineSeriesData | undefined; lastValue: unknown } => {
    const series = layout.series.find((s) => s.index === seriesIndex)
    const lastValue = series && series.data.length > 0 ? series.data[series.data.length - 1] : 0
    let text = String(labelStyle.formatter || '').trim()
      ? String(labelStyle.formatter).replace(/\{a\}/g, name).replace(/\{b\}/g, String(lastValue)).replace(/\{c\}/g, String(lastValue))
      : name
    if (String(labelStyle.getFormatter || '').trim()) {
      const custom = callListFunction(String(labelStyle.getFormatter), ['info', 'data', 'view'], [
        { name, value: lastValue, data: series?.raw, seriesIndex, series },
        series?.raw,
        view,
      ])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    return { text: text || name, series, lastValue }
  }
  for (const item of layout.legendItems) {
    const itemX = item.x + ipl
    const itemY = item.y + ipt
    const itemW = Math.max(0, item.width - ipl - ipr)
    const itemH = Math.max(0, item.height - ipt - ipb)
    const iconColor = item.visible ? item.color : String(invisible.iconColor || 'rgb(207,207,207)')
    const iconBg = linePaint(ctx, iconColor, itemX, itemY, Math.max(1, iconW), Math.max(1, iconH), '#69c1f2')
    const bgKey = String(itemStyle.backgroundImage || '')
    if (bgKey && images[bgKey]) {
      const bg = images[bgKey]!
      ctx.save()
      ctx.beginPath()
      ctx.rect(item.x, item.y, item.width, item.height)
      ctx.clip()
      ctx.drawImage(bg, item.x, item.y, item.width, item.height)
      ctx.restore()
    }
    const { text: labelText, series, lastValue } = labelTextFor(item.seriesIndex, item.name)
    const labelColor = item.visible ? String(labelStyle.color || '#cbd5e1') : String(invisible.labelColor || 'rgb(207,207,207)')
    const labels = labelText.split('\n')
    const measuredW = Math.max(1, ...labels.map((ln) => ln.length * labelFont.fontSize * 0.62))
    const rawLabelW = Math.max(0, num(labelStyle.width, 0))
    const rawLabelH = Math.max(0, num(labelStyle.height, 0))
    const lineHeight = Math.max(1, num(labelStyle.lineHeight, 0) > 0 ? num(labelStyle.lineHeight, 0) : labelFont.fontSize * 1.2)
    const labelBoxW = rawLabelW > 0 ? rawLabelW : measuredW + num(Array.isArray(labelStyle.padding) ? labelStyle.padding[1] : 0, 0) + num(Array.isArray(labelStyle.padding) ? labelStyle.padding[3] : 0, 0)
    const labelBoxH = rawLabelH > 0 ? rawLabelH : labels.length * lineHeight + num(Array.isArray(labelStyle.padding) ? labelStyle.padding[0] : 0, 0) + num(Array.isArray(labelStyle.padding) ? labelStyle.padding[2] : 0, 0)
    const vertical = iconOrientation === 'top' || iconOrientation === 'bottom'
    const contentW = vertical ? Math.max(iconW, labelBoxW) : iconW + gap + labelBoxW
    const contentH = vertical ? iconH + gap + labelBoxH : Math.max(iconH, labelBoxH)
    const startX = itemX + Math.max(0, (itemW - contentW) / 2)
    const startY = itemY + Math.max(0, (itemH - contentH) / 2)
    let iconX = startX
    let iconY = startY + Math.max(0, (contentH - iconH) / 2)
    let labelX = startX + iconW + gap
    let labelY = startY + Math.max(0, (contentH - labelBoxH) / 2)
    let labelAlign: CanvasTextAlign = 'left'
    if (iconOrientation === 'right') {
      iconX = startX + contentW - iconW
      labelX = startX
    } else if (iconOrientation === 'top') {
      iconX = startX + Math.max(0, (contentW - iconW) / 2)
      iconY = startY
      labelX = startX
      labelY = startY + iconH + gap
    } else if (iconOrientation === 'bottom') {
      iconX = startX + Math.max(0, (contentW - iconW) / 2)
      iconY = startY + contentH - iconH
      labelX = startX
      labelY = startY
    }
    iconX += iconOffX
    iconY += iconOffY
    void labelAlign
    void labelY
    // legend icon
    const image = iconKey ? (images[iconKey] ?? null) : null
    if (String(iconStyle.draw || '').trim()) {
      callListFunction(String(iconStyle.draw), ['g', 'info', 'data', 'view'], [
        ctx,
        { rect: { x: iconX, y: iconY, width: iconW, height: iconH }, color: iconColor, item, series: series?.raw },
        series?.raw,
        view,
      ])
    } else if (image) {
      ctx.save()
      const paintedIcon = iconStyle.iconBlend !== false ? makeTintedBarImage(image, iconColor, item.color) : image
      ctx.drawImage(paintedIcon, iconX, iconY, Math.max(1, iconW), Math.max(1, iconH))
      ctx.restore()
    } else {
      ctx.save()
      ctx.fillStyle = iconBg
      roundRectPath(ctx, iconX, iconY, Math.max(1, iconW), Math.max(1, iconH), iconStyle.cornerRadius)
      ctx.fill()
      ctx.restore()
    }
    // legend label block; drawTextBlock handles padding/background/border/draw/rich/shadow
    const labelStyleForItem = {
      ...labelStyle,
      color: labelColor,
      width: rawLabelW,
      height: rawLabelH,
    }
    const info = { data: series?.raw, series: series, name: item.name, value: lastValue, index: item.seriesIndex, label: labelText, item }
    drawTextBlock(ctx, labelText, labelX, labelY + labelBoxH / 2, labelStyleForItem, labelAlign, 'middle', node, info)
    void labelBoxW
    void labelBoxH
  }
}

export function drawLineChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: LineChartImageMap = {},
  options: { layout?: LineChartLayout; pointerIndex?: number | null; progress?: number; pointerX?: number | null; hoveredSeries?: number | null; dotMode?: boolean; bubbleMode?: boolean } = {},
): void {
  const config = options.layout?.config ?? resolveLineChartConfig(node.widgetConfig ?? {}, node)
  const layout = options.layout ?? resolveLineChartLayout(node, config)
  const { plot, w, h } = layout
  const progress = options.progress === undefined ? 1 : Math.max(0, Math.min(1, Number(options.progress) || 0))
  ctx.save()
  ctx.clearRect(0, 0, w, h)
  if (String(config.isVisible || '').trim()) {
    const visible = callListFunction(String(config.isVisible), ['info', 'data', 'view'], [
      { data: node.chartData, categories: layout.categories, series: layout.series },
      node,
      { width: w, height: h, id: node.id, name: node.name },
    ])
    if (!visible) {
      ctx.restore()
      return
    }
  }
  if (config.backgroundImage && images[config.backgroundImage]) ctx.drawImage(images[config.backgroundImage]!, 0, 0, w, h)
  if (config.bottomPainter) callListFunction(config.bottomPainter, ['g', 'info', 'data', 'view'], [ctx, { node, layout }, node, {}])
  const pointerIndex = options.pointerIndex ?? null
  const ps = config.pointerStyle
  const drawPointer = () => {
    if (!config.toolTipEnabled || pointerIndex === null) return
    const horizontalPointer = Boolean(layout.horizontal)
    const pos = horizontalPointer ? layout.yPositions?.[pointerIndex] : layout.xPositions[pointerIndex]
    if (pos === undefined) return
    ctx.save()
    if (ps.color) {
      ctx.fillStyle = linePaint(ctx, ps.color, horizontalPointer ? plot.x : pos, horizontalPointer ? pos : plot.y, horizontalPointer ? plot.width : 1, horizontalPointer ? 1 : plot.height, 'rgba(29,74,140,0.3)')
      if (ps.type === 'background') {
        if (horizontalPointer) {
          const band = layout.yPositions && layout.yPositions.length > 1 ? Math.abs(layout.yPositions[1]! - layout.yPositions[0]!) : plot.height / 4
          ctx.fillRect(plot.x, pos - band / 2, plot.width, band)
        } else {
          const band = layout.xPositions.length > 1 ? Math.abs(layout.xPositions[1]! - layout.xPositions[0]!) : plot.width / 4
          ctx.fillRect(pos - band / 2, plot.y, band, plot.height)
        }
      }
    }
    if (ps.type === 'line' || ps.type === 'cross') {
      const ls = asRecord(ps.lineStyle)
      ctx.strokeStyle = linePaint(ctx, ls.color || ls.shadowColor || 'rgba(145,175,255,0.5)', plot.x, plot.y, plot.width, plot.height, 'rgba(145,175,255,0.5)')
      ctx.lineWidth = Math.max(0, num(ls.width, 1))
      ctx.lineCap = ['butt', 'round', 'square'].includes(String(ls.cap)) ? ls.cap : 'butt'
      ctx.setLineDash(Array.isArray(ls.pattern) ? ls.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.lineDashOffset = num(ls.dashOffset, 0)
      applyShadow(ctx, ls)
      ctx.beginPath()
      if (horizontalPointer) { ctx.moveTo(plot.x, pos); ctx.lineTo(plot.x + plot.width, pos) }
      else { ctx.moveTo(pos, plot.y); ctx.lineTo(pos, plot.y + plot.height) }
      ctx.stroke()
    }
    const pointerImage = ps.image ? images[String(ps.image)] ?? null : null
    if (pointerImage) {
      const size = 16
      const ix = horizontalPointer ? plot.x + plot.width / 2 : pos
      const iy = horizontalPointer ? pos : plot.y + plot.height / 2
      ctx.save()
      ctx.drawImage(pointerImage, ix - size / 2, iy - size / 2, size, size)
      ctx.restore()
    }
    ctx.restore()
  }
  if (!ps.onTop) drawPointer()
  drawAxis(ctx, layout, true, node, pointerIndex)
  drawAxis(ctx, layout, false, node, pointerIndex)
  drawSeries(ctx, layout, node, images, options.hoveredSeries ?? null, progress, pointerIndex, options.dotMode ?? false, options.bubbleMode ?? false)
  if (ps.onTop) drawPointer()
  drawLegend(ctx, layout, node, images)
  drawVisualMapLegend(ctx, config.visualMap, node, { x: plot.x, y: plot.y, width: plot.width, height: plot.height })
  if (config.topPainter) callListFunction(config.topPainter, ['g', 'info', 'data', 'view'], [ctx, { node, layout }, node, {}])
  if (layout.seriesLayout.every((s) => s.points.every((p) => !p.defined)) || layout.series.length === 0) {
    const es = config.emptyStyle
    const ew = Math.max(0, num(es.width, 130))
    const eh = Math.max(0, num(es.height, 135))
    const image = es.image ? images[String(es.image)] : null
    const ex = w / 2 - ew / 2 + num(es.offsetX, 0)
    const ey = h / 2 - eh / 2 + num(es.offsetY, 0)
    if (image) ctx.drawImage(image, ex, ey, ew, eh)
  }
  if (config.loading) {
    const ls = config.loadingStyle
    ctx.fillStyle = linePaint(ctx, ls.background, 0, 0, w, h, 'rgba(28,37,48,0.8)')
    ctx.fillRect(0, 0, w, h)
    const lw = Math.max(1, num(ls.width, 64))
    const lh = Math.max(1, num(ls.height, 64))
    const lx = w / 2 - lw / 2 + num(ls.offsetX, 0)
    const ly = h / 2 - lh / 2 + num(ls.offsetY, 0)
    const img = ls.image ? images[String(ls.image)] : null
    if (img) ctx.drawImage(img, lx, ly, lw, lh)
    else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = Math.max(2, Math.min(lw, lh) * 0.08)
      ctx.beginPath()
      ctx.arc(w / 2 + num(ls.offsetX, 0), h / 2 + num(ls.offsetY, 0), Math.max(6, Math.min(lw, lh) * 0.3), 0, Math.PI * 1.4)
      ctx.stroke()
    }
  }
  void clearShadow
  ctx.restore()
}

export { drawTextBlock }
