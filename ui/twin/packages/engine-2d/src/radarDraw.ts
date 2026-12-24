import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  DEFAULT_RADAR_AXIS_LABEL,
  DEFAULT_RADAR_AXIS_LINE,
  DEFAULT_RADAR_AXIS_NAME,
  DEFAULT_RADAR_AXIS_TICK,
  DEFAULT_RADAR_LABEL_STYLE,
  getRadarSeries,
  resolveRadarConfig,
  resolveRadarLayout,
  resolveRadarLegendItems,
  resolveSeriesStyles,
  type RadarConfig,
  type RadarRecord,
  type RadarSeriesPoint,
} from './radarStyle'

export type RadarImageMap = Record<string, HTMLImageElement | null>

function asRecord(v: unknown): RadarRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as RadarRecord) : {}
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

export function collectRadarImageUrls(config: RadarConfig, node?: Node2D): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => {
    if (typeof v === 'string' && v.trim() && !/^drawing\./i.test(v.trim()) && (/^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim()))) urls.add(v.trim())
  }
  add(config.loadingStyle.image)
  add(config.toolTipImage)
  add(config.symbolStyle.icon)
  add(asRecord(config.legendStyle.iconStyle).icon)
  add(asRecord(config.legendStyle.itemStyle).backgroundImage)
  add(asRecord(config.legendStyle).toolTipImage)
  add(asRecord(config.toolTipOption).backgroundImage)
  add(asRecord(asRecord(config.toolTipOption).iconStyle).icon)
  if (node) {
    for (const s of getRadarSeries(node, config)) {
      add(s.icon)
      add(asRecord(s.symbolStyle).icon)
    }
  }
  return Array.from(urls)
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

function buildGradientFromPack(ctx: CanvasRenderingContext2D, pack: unknown[], x: number, y: number, w: number, h: number): string | CanvasGradient | null {
  const minDim = Math.min(w, h)
  if (pack[0] === 'linear') {
    const x1 = x + w * num(pack[1], 0.5)
    const y1 = y + h * num(pack[2], 0)
    const x2 = x + w * num(pack[3], 0.5)
    const y2 = y + h * num(pack[4], 1)
    const grad = ctx.createLinearGradient(x1, y1, x2, y2)
    for (let i = 5; i + 1 < pack.length; i += 2) grad.addColorStop(Math.max(0, Math.min(1, num(pack[i], 0))), String(pack[i + 1] ?? '#38bdf8'))
    return grad
  }
  if (pack[0] === 'radial') {
    let grad: CanvasGradient
    let startIndex = 4
    if (typeof pack[5] === 'string') {
      const cx = x + w * num(pack[1], 0.5)
      const cy = y + h * num(pack[2], 0.5)
      const r = minDim * num(pack[3], 0.5)
      grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r))
    } else {
      const cx0 = x + w * num(pack[1], 0.5)
      const cy0 = y + h * num(pack[2], 0.5)
      const r0 = minDim * num(pack[3], 0)
      const cx1 = x + w * num(pack[4], 0.5)
      const cy1 = y + h * num(pack[5], 0.5)
      const r1 = minDim * num(pack[6], 0.5)
      grad = ctx.createRadialGradient(cx0, cy0, r0, cx1, cy1, Math.max(1, r1))
      startIndex = 7
    }
    for (let i = startIndex; i + 1 < pack.length; i += 2) grad.addColorStop(Math.max(0, Math.min(1, num(pack[i], 0))), String(pack[i + 1] ?? '#38bdf8'))
    return grad
  }
  return null
}

function radarPaint(ctx: CanvasRenderingContext2D, value: unknown, x: number, y: number, w: number, h: number, fallback: string): string | CanvasGradient {
  if (Array.isArray(value) && value.length > 0) {
    return buildGradientFromPack(ctx, value, x, y, w, h) ?? fallback
  }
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
  const grad = ctx.createRadialGradient(x + (w * paint.cx) / 100, y + (h * paint.cy) / 100, 0, x + (w * paint.cx) / 100, y + (h * paint.cy) / 100, Math.min(w, h) * 0.5)
  for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
}

function formatText(raw: string, style: RadarRecord, info: Record<string, unknown>, node: Node2D): string {
  let text = raw
  if (String(style.formatter || '').trim()) text = String(style.formatter).replace(/\{a\}/g, raw).replace(/\{value\}/g, raw)
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [{ text: raw, content: raw, ...info }, info, { width: node.width, height: node.height }])
    if (custom !== undefined && custom !== null) return String(custom)
  }
  return text
}

function drawWithShadow(ctx: CanvasRenderingContext2D, style: RadarRecord, fn: () => void): void {
  const shadowBlur = Math.max(0, num(style.shadowBlur, 0))
  const shadowColor = String(style.shadowColor || '').trim()
  ctx.save()
  if (shadowBlur > 0 && shadowColor) {
    ctx.shadowColor = shadowColor
    ctx.shadowBlur = shadowBlur
    ctx.shadowOffsetX = num(style.shadowOffsetX, 0)
    ctx.shadowOffsetY = num(style.shadowOffsetY, 0)
  }
  fn()
  ctx.restore()
}

function measurePadding(style: RadarRecord): [number, number, number, number] {
  const p = Array.isArray(style.padding) ? style.padding.map((v: unknown) => num(v, 0)) : [0, 0, 0, 0]
  if (p.length >= 4) return [p[0]!, p[1]!, p[2]!, p[3]!]
  if (p.length === 2) return [p[0]!, p[1]!, p[0]!, p[1]!]
  if (p.length === 1) return [p[0]!, p[0]!, p[0]!, p[0]!]
  return [0, 0, 0, 0]
}

interface TextDrawOptions {
  align?: CanvasTextAlign
  baseline?: CanvasTextBaseline
  rotate?: number
  node: Node2D
  data: Record<string, unknown>
  view?: Record<string, unknown>
  drawParams?: Record<string, unknown>
  skipCustom?: boolean
}

function drawStyledText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, style: RadarRecord, opts: TextDrawOptions): { x: number; y: number; width: number; height: number } {
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const pad = measurePadding(style)
  const lines = text.split('\n')
  const lineHeight = num(style.lineHeight, 0) > 0 ? num(style.lineHeight, 0) : Math.max(1, font.fontSize * 1.2)
  ctx.save()
  ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
  const widths = lines.map((line) => ctx.measureText(line).width)
  const contentW = Math.max(0, ...widths)
  const contentH = lines.length * lineHeight
  const boxW = (num(style.width, 0) > 0 ? num(style.width, 0) : contentW) + pad[1]! + pad[3]!
  const boxH = (num(style.height, 0) > 0 ? num(style.height, 0) : contentH) + pad[0]! + pad[2]!
  const align = opts.align ?? 'left'
  const baseline = opts.baseline ?? 'middle'
  let boxX = x
  if (align === 'center') boxX -= boxW / 2
  else if (align === 'right' || align === 'end') boxX -= boxW
  let boxY = y
  if (baseline === 'middle') boxY -= boxH / 2
  else if (baseline === 'bottom' || baseline === 'alphabetic') boxY -= boxH
  const customDraw = String(style.draw || '').trim()
  if (customDraw && !opts.skipCustom) {
    ctx.restore()
    callListFunction(customDraw, ['g', 'info', 'data', 'view'], [
      ctx,
      {
        text,
        lines,
        rect: { x: boxX, y: boxY, width: boxW, height: boxH },
        labelRect: { x: boxX, y: boxY, width: boxW, height: boxH },
        style,
        data: opts.data,
        drawParams: opts.drawParams ?? {},
        params: opts.node.widgetConfig?.radarConfig ?? {},
        defaultDraw: () => undefined,
      },
      opts.node,
      opts.view ?? { width: opts.node.width, height: opts.node.height, id: opts.node.id, name: opts.node.name },
    ])
    return { x: boxX, y: boxY, width: boxW, height: boxH }
  }
  if (opts.rotate) {
    const cx = boxX + boxW / 2
    const cy = boxY + boxH / 2
    ctx.translate(cx, cy)
    ctx.rotate(opts.rotate)
    ctx.translate(-cx, -cy)
  }
  const background = style.background
  if (typeof background === 'string' && background.trim()) {
    ctx.save()
    ctx.fillStyle = radarPaint(ctx, background, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
    const radius = Math.max(0, num(style.cornerRadius, 0))
    ctx.beginPath()
    if (radius > 0 && typeof (ctx as unknown as { roundRect?: (...args: unknown[]) => void }).roundRect === 'function') {
      ;(ctx as unknown as { roundRect: (...args: unknown[]) => void }).roundRect(boxX, boxY, boxW, boxH, radius)
    } else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.fill()
    ctx.restore()
  }
  const borderWidth = Math.max(0, num(style.borderWidth, 0))
  if (borderWidth > 0 && typeof style.borderColor === 'string' && style.borderColor.trim()) {
    ctx.save()
    ctx.lineWidth = borderWidth
    ctx.strokeStyle = radarPaint(ctx, style.borderColor, boxX, boxY, boxW, boxH, '#ffffff')
    ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => num(v, 0)) : [])
    ctx.lineDashOffset = num(style.borderDashOffset, 0)
    const radius = Math.max(0, num(style.cornerRadius, 0))
    ctx.beginPath()
    if (radius > 0 && typeof (ctx as unknown as { roundRect?: (...args: unknown[]) => void }).roundRect === 'function') {
      ;(ctx as unknown as { roundRect: (...args: unknown[]) => void }).roundRect(boxX, boxY, boxW, boxH, radius)
    } else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.stroke()
    ctx.restore()
  }
  ctx.textAlign = align
  ctx.textBaseline = baseline
  const colorStyle = style.color
  const richStyles = new Map<string, RadarRecord>()
  if (Array.isArray(style.rich)) {
    for (const entry of style.rich) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as RadarRecord
        if (typeof rec.styleName === 'string' && rec.styleName.trim()) richStyles.set(rec.styleName, rec)
      }
    }
  }
  ctx.fillStyle = radarPaint(ctx, colorStyle, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
  const baseFont = ctx.font
  drawWithShadow(ctx, style, () => {
    const startX = align === 'center' ? boxX + boxW / 2 : align === 'right' || align === 'end' ? boxX + boxW - pad[1]! : boxX + pad[3]!
    const startY = baseline === 'middle' ? boxY + boxH / 2 - contentH / 2 : baseline === 'bottom' || baseline === 'alphabetic' ? boxY + boxH - pad[2]! - contentH : boxY + pad[0]!
    lines.forEach((line, index) => {
      let content = line
      if (num(style.width, 0) > 0) {
        const maxTextW = Math.max(0, num(style.width, 0) - 0)
        if (ctx.measureText(content).width > maxTextW) {
          const ellipsis = String(style.ellipsis || '...')
          while (content.length > 1 && ctx.measureText(content + ellipsis).width > maxTextW) content = content.slice(0, -1)
          content += ellipsis
        }
      }
      const lineX = startX
      const lineY = startY + lineHeight * (index + 0.5)
      const richRe = /\{([a-zA-Z0-9_]+)\|([^}]*)\}/g
      if (richStyles.size > 0 && richRe.test(content)) {
        richRe.lastIndex = 0
        const parts: Array<{ text: string; style?: RadarRecord }> = []
        let cursor = 0
        let match: RegExpExecArray | null
        while ((match = richRe.exec(content))) {
          if (match.index > cursor) parts.push({ text: content.slice(cursor, match.index) })
          parts.push({ text: match[2] || '', style: richStyles.get(match[1]!) })
          cursor = match.index + match[0].length
        }
        if (cursor < content.length) parts.push({ text: content.slice(cursor) })
        const widths = parts.map((part) => {
          ctx.font = part.style?.font ? String(part.style.font) : baseFont
          return ctx.measureText(part.text).width
        })
        const totalW = widths.reduce((sum, v) => sum + v, 0)
        let drawX = align === 'center' ? lineX - totalW / 2 : align === 'right' || align === 'end' ? lineX - totalW : lineX
        ctx.save()
        ctx.textAlign = 'left'
        parts.forEach((part, i) => {
          ctx.font = part.style?.font ? String(part.style.font) : baseFont
          if (part.style?.color) ctx.fillStyle = radarPaint(ctx, part.style.color, drawX, lineY, widths[i] || 1, lineHeight, String(style.color || '#ffffff'))
          ctx.fillText(part.text, drawX, lineY)
          drawX += widths[i] || 0
        })
        ctx.restore()
      } else {
        ctx.fillText(content, lineX, lineY)
      }
    })
  })
  ctx.restore()
  return { x: boxX, y: boxY, width: boxW, height: boxH }
}

function pointOnCircle(cx: number, cy: number, r: number, angle: number) {
  return { x: cx + Math.cos(angle) * r, y: cy - Math.sin(angle) * r }
}

function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, width: number, height: number, color: string | CanvasGradient, direction: 1 | -1): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(direction === 1 ? Math.PI / 2 - angle : Math.PI * 1.5 - angle)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(width / 2, height)
  ctx.lineTo(-width / 2, height)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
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

function drawRadarLabel(ctx: CanvasRenderingContext2D, node: Node2D, point: RadarSeriesPoint, seriesIndex: number, seriesRaw: RadarRecord, style: RadarRecord, config: RadarConfig, layout: ReturnType<typeof resolveRadarLayout>): void {
  if (!style.visible) return
  const rawText = String(point.value)
  const info = { name: layout.series[seriesIndex]?.name ?? '', value: point.value, values: layout.series[seriesIndex]?.value ?? [], indicator: layout.indicators[point.indicatorIndex]?.name ?? '', index: point.indicatorIndex, dataIndex: seriesIndex, maxValue: layout.axes[point.indicatorIndex]?.scale.max }
  const content = formatText(rawText, style, info, node)
  const centerX = layout.cx
  const centerY = layout.cy
  const dx = point.x - centerX
  const dy = point.y - centerY
  const len = Math.hypot(dx, dy)
  const dirX = len > 0 ? dx / len : 0
  const dirY = len > 0 ? dy / len : -1
  const offset = num(style.offset, 0)
  const baseX = point.x + dirX * offset
  const baseY = point.y + dirY * offset
  const distance = num(style.distance, 5)
  const position = String(style.position || 'top')
  let anchorX = baseX
  let anchorY = baseY
  let align: CanvasTextAlign = 'center'
  let baseline: CanvasTextBaseline = 'middle'
  if (position === 'top') {
    anchorY -= distance
    baseline = 'bottom'
  } else if (position === 'bottom') {
    anchorY += distance
    baseline = 'top'
  } else if (position === 'left') {
    anchorX -= distance
    align = 'right'
  } else if (position === 'right') {
    anchorX += distance
    align = 'left'
  } else if (position === 'inside') {
    align = 'center'
    baseline = 'middle'
  }
  if (style.align === 'left' || style.align === 'center' || style.align === 'right') align = style.align
  if (style.vAlign === 'top' || style.vAlign === 'middle' || style.vAlign === 'bottom') baseline = style.vAlign === 'middle' ? 'middle' : style.vAlign === 'top' ? 'top' : 'bottom'
  if (style.relativeToName) {
    const name = layout.names[point.indicatorIndex]
    if (name) {
      anchorX = name.x
      anchorY = name.y
    }
  }
  drawStyledText(ctx, content, anchorX, anchorY, style, {
    align,
    baseline,
    rotate: (num(style.rotate, 0) * Math.PI) / 180,
    node,
    data: { ...seriesRaw, pointIndex: point.index, point, value: point.value, indicator: layout.indicators[point.indicatorIndex] },
    drawParams: { index: seriesIndex, pointIndex: point.index, config },
  })
}

export function drawRadar(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: RadarImageMap = {},
  options: { hoveredSeriesIndex?: number | null; hoveredLegendIndex?: number | null; layout?: ReturnType<typeof resolveRadarLayout>; progress?: number } = {},
): void {
  const config = options.layout?.config ?? resolveRadarConfig(node.widgetConfig ?? {}, node)
  const layout = options.layout ?? resolveRadarLayout(node, config)
  const { cx, cy, innerR, outerR, splitNumber } = layout
  const w = layout.w
  const h = layout.h
  const progress = options.progress === undefined ? 1 : Math.max(0, Math.min(1, Number(options.progress) || 0))
  const hoveredSeriesIndex = options.hoveredSeriesIndex ?? null
  const hoveredLegendIndex = options.hoveredLegendIndex ?? null
  const maxRadius = outerR
  ctx.save()
  ctx.clearRect(0, 0, w, h)

  const ringPoints = (level: number) => {
    const radius = innerR + (outerR - innerR) * (level / splitNumber)
    return layout.axes.map((axis) => pointOnCircle(cx, cy, radius, axis.angle))
  }
  const traceRing = (level: number) => {
    if (config.isCircle) {
      const radius = innerR + (outerR - innerR) * (level / splitNumber)
      ctx.arc(cx, cy, Math.max(0.001, radius), 0, Math.PI * 2, false)
    } else {
      const pts = ringPoints(level)
      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      })
      ctx.closePath()
    }
  }

  const splitArea = config.splitArea
  const splitLine = config.splitLine
  const splitColors = Array.isArray(splitArea.color) ? splitArea.color.map((v: unknown) => String(v)) : []
  if (splitArea.visible && splitColors.length > 0) {
    for (let level = 0; level < splitNumber; level += 1) {
      const color = splitColors[level % splitColors.length]
      if (!color) continue
      ctx.save()
      ctx.beginPath()
      if (config.isCircle) {
        const rOuter = innerR + (outerR - innerR) * ((level + 1) / splitNumber)
        const rInner = innerR + (outerR - innerR) * (level / splitNumber)
        ctx.arc(cx, cy, Math.max(0.001, rOuter), 0, Math.PI * 2, false)
        if (rInner > 0.001) ctx.arc(cx, cy, rInner, Math.PI * 2, 0, true)
      } else {
        const outerPts = ringPoints(level + 1)
        const innerPts = ringPoints(level)
        outerPts.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        })
        ctx.closePath()
        innerPts.slice().reverse().forEach((p) => ctx.lineTo(p.x, p.y))
        ctx.closePath()
      }
      ctx.fillStyle = radarPaint(ctx, color, cx - maxRadius, cy - maxRadius, maxRadius * 2, maxRadius * 2, 'rgba(0,0,0,0)')
      ctx.fill('evenodd')
      ctx.restore()
    }
  }
  if (splitLine.visible && String(splitLine.color || '').trim()) {
    const width = Math.max(0, num(splitLine.width, 1))
    if (width > 0) {
      ctx.save()
      ctx.lineWidth = width
      ctx.strokeStyle = radarPaint(ctx, splitLine.color, cx - maxRadius, cy - maxRadius, maxRadius * 2, maxRadius * 2, 'rgba(0,0,0,0)')
      ctx.setLineDash(Array.isArray(splitLine.pattern) ? splitLine.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.lineDashOffset = num(splitLine.dashOffset, 0)
      ctx.lineCap = ['butt', 'round', 'square'].includes(String(splitLine.cap)) ? splitLine.cap : 'round'
      ctx.lineJoin = ['miter', 'round', 'bevel'].includes(String(splitLine.join)) ? splitLine.join : 'round'
      for (let level = 0; level <= splitNumber; level += 1) {
        if (innerR <= 0.001 && level === 0) continue
        ctx.beginPath()
        traceRing(level)
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  const axisNameStyle = { ...DEFAULT_RADAR_AXIS_NAME, ...config.axisName }
  const axisLabelStyle = { ...DEFAULT_RADAR_AXIS_LABEL, ...config.axisLabel }
  const axisLineStyle = { ...DEFAULT_RADAR_AXIS_LINE, ...config.axisLine }
  const axisTickStyle = { ...DEFAULT_RADAR_AXIS_TICK, ...config.axisTick }

  if (axisLineStyle.visible) {
    const lineColorRaw = axisLineStyle.color
    const width = Math.max(0, num(axisLineStyle.width, 1))
    if (width > 0 && lineColorRaw) {
      ctx.save()
      ctx.lineWidth = width
      ctx.strokeStyle = radarPaint(ctx, lineColorRaw, cx - maxRadius, cy - maxRadius, maxRadius * 2, maxRadius * 2, 'rgba(86,96,214,0.5)')
      ctx.setLineDash(Array.isArray(axisLineStyle.pattern) ? axisLineStyle.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.lineDashOffset = num(axisLineStyle.dashOffset, 0)
      ctx.lineCap = ['butt', 'round', 'square'].includes(String(axisLineStyle.cap)) ? axisLineStyle.cap : 'round'
      ctx.lineJoin = ['miter', 'round', 'bevel'].includes(String(axisLineStyle.join)) ? axisLineStyle.join : 'round'
      for (const axis of layout.axes) {
        const p0 = pointOnCircle(cx, cy, innerR, axis.angle)
        const p1 = pointOnCircle(cx, cy, outerR, axis.angle)
        ctx.beginPath()
        ctx.moveTo(p0.x, p0.y)
        ctx.lineTo(p1.x, p1.y)
        ctx.stroke()
      }
      ctx.restore()
    }
    const symbolColor = radarPaint(ctx, axisLineStyle.color, cx - maxRadius, cy - maxRadius, maxRadius * 2, maxRadius * 2, 'rgba(86,96,214,0.5)')
    for (const axis of layout.axes) {
      if (axisLineStyle.innerSymbol === 'arrow') {
        const p = pointOnCircle(cx, cy, innerR + num(axisLineStyle.innerSymbolOffset, 0), axis.angle)
        drawArrow(ctx, p.x, p.y, axis.angle, Math.max(0, num(axisLineStyle.innerSymbolWidth, 10)), Math.max(0, num(axisLineStyle.innerSymbolHeight, 15)), symbolColor, 1)
      }
      if (axisLineStyle.outerSymbol === 'arrow') {
        const p = pointOnCircle(cx, cy, outerR + num(axisLineStyle.outerSymbolOffset, 0), axis.angle)
        drawArrow(ctx, p.x, p.y, axis.angle, Math.max(0, num(axisLineStyle.outerSymbolWidth, 10)), Math.max(0, num(axisLineStyle.outerSymbolHeight, 15)), symbolColor, -1)
      }
    }
  }

  if (axisTickStyle.visible) {
    const tickLen = Math.max(0, num(axisTickStyle.length, 5))
    const tickWidth = Math.max(0, num(axisTickStyle.width, 1))
    if (tickLen > 0 && tickWidth > 0 && axisTickStyle.color) {
      ctx.save()
      ctx.lineWidth = tickWidth
      ctx.strokeStyle = radarPaint(ctx, axisTickStyle.color, cx - maxRadius, cy - maxRadius, maxRadius * 2, maxRadius * 2, 'rgba(86,96,214,0.5)')
      ctx.setLineDash(Array.isArray(axisTickStyle.pattern) ? axisTickStyle.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.lineDashOffset = num(axisTickStyle.dashOffset, 0)
      ctx.lineCap = ['butt', 'round', 'square'].includes(String(axisTickStyle.cap)) ? axisTickStyle.cap : 'round'
      ctx.lineJoin = ['miter', 'round', 'bevel'].includes(String(axisTickStyle.join)) ? axisTickStyle.join : 'round'
      for (const axis of layout.axes) {
        const perpX = Math.sin(axis.angle)
        const perpY = Math.cos(axis.angle)
        for (let level = 0; level <= splitNumber; level += 1) {
          const r = innerR + (outerR - innerR) * (level / splitNumber)
          const p = pointOnCircle(cx, cy, r, axis.angle)
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x + perpX * tickLen, p.y + perpY * tickLen)
          ctx.stroke()
        }
      }
      ctx.restore()
    }
  }

  if (axisLabelStyle.visible) {
    for (const axis of layout.axes) {
      for (let level = 0; level <= splitNumber; level += 1) {
        if (level === 0 && !axisLabelStyle.minLabelVisible) continue
        if (level === splitNumber && !axisLabelStyle.maxLabelVisible) continue
        const tickValue = axis.scale.min + axis.scale.interval * level
        const rounded = Number(tickValue.toFixed(6))
        const rawText = String(rounded)
        const info = { name: axis.indicator.name, value: rounded, indicator: axis.indicator, indicatorIndex: axis.index, tickIndex: level, raw: rounded }
        const content = formatText(rawText, axisLabelStyle, info, node)
        const radius = innerR + (outerR - innerR) * (level / splitNumber)
        const p = pointOnCircle(cx, cy, radius, axis.angle)
        const gap = num(axisLabelStyle.gapToLine, 8)
        const anchorX = p.x + Math.sin(axis.angle) * gap
        const anchorY = p.y + Math.cos(axis.angle) * gap
        let align: CanvasTextAlign = 'center'
        let baseline: CanvasTextBaseline = 'middle'
        const cos = Math.cos(axis.angle)
        const sin = Math.sin(axis.angle)
        if (Math.abs(sin - 1) < 1e-3) {
          align = 'center'
          baseline = 'bottom'
        } else if (Math.abs(sin + 1) < 1e-3) {
          align = 'center'
          baseline = 'top'
        } else if (cos >= 0) {
          align = 'left'
          baseline = 'middle'
        } else {
          align = 'right'
          baseline = 'middle'
        }
        if (axisLabelStyle.align === 'left' || axisLabelStyle.align === 'center' || axisLabelStyle.align === 'right') align = axisLabelStyle.align
        if (axisLabelStyle.vAlign === 'top' || axisLabelStyle.vAlign === 'middle' || axisLabelStyle.vAlign === 'bottom') baseline = axisLabelStyle.vAlign === 'middle' ? 'middle' : axisLabelStyle.vAlign === 'top' ? 'top' : 'bottom'
        drawStyledText(ctx, content, anchorX, anchorY, axisLabelStyle, {
          align,
          baseline,
          rotate: (num(axisLabelStyle.rotate, 0) * Math.PI) / 180,
          node,
          data: { indicator: axis.indicator, tickIndex: level, value: rounded },
          drawParams: { indicatorIndex: axis.index, tickIndex: level, config },
        })
      }
    }
  }

  if (axisNameStyle.visible) {
    for (const axis of layout.axes) {
      const style = { ...axisNameStyle, color: axis.indicator.color || axisNameStyle.color }
      const info = { name: axis.indicator.name, indicator: axis.indicator, indicatorIndex: axis.index, value: axis.indicator.name }
      const content = formatText(axis.indicator.name, style, info, node)
      const p = pointOnCircle(cx, cy, outerR + num(config.nameGap, 15), axis.angle)
      let align: CanvasTextAlign = 'center'
      let baseline: CanvasTextBaseline = 'middle'
      const cos = Math.cos(axis.angle)
      const sin = Math.sin(axis.angle)
      if (Math.abs(sin - 1) < 1e-3) {
        align = 'center'
        baseline = 'bottom'
      } else if (Math.abs(sin + 1) < 1e-3) {
        align = 'center'
        baseline = 'top'
      } else if (cos >= 0) {
        align = 'left'
        baseline = 'middle'
      } else {
        align = 'right'
        baseline = 'middle'
      }
      drawStyledText(ctx, content, p.x, p.y, style, {
        align,
        baseline,
        node,
        data: { indicator: axis.indicator, indicatorIndex: axis.index },
        drawParams: { indicatorIndex: axis.index, config },
      })
    }
  }

  const visibleSeries = layout.seriesGeometry.filter((entry) => entry.series.visible)
  for (const entry of visibleSeries) {
    const { series, points } = entry
    const hovered = hoveredSeriesIndex === series.index
    const styles = resolveSeriesStyles(series, config, hovered)
    const color = series.lineStyle.color && typeof series.lineStyle.color === 'string' ? series.lineStyle.color : entry.color
    const drawnPoints = points.map((p) => {
      const t = Math.max(0, Math.min(1, progress))
      return { ...p, x: cx + (p.x - cx) * t, y: cy + (p.y - cy) * t, radius: p.radius * t }
    })
    const bbox = (() => {
      const xs = drawnPoints.map((p) => p.x)
      const ys = drawnPoints.map((p) => p.y)
      const minX = Math.min(...xs)
      const maxX = Math.max(...xs)
      const minY = Math.min(...ys)
      const maxY = Math.max(...ys)
      return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) }
    })()

    if (styles.areaStyle.visible && styles.areaStyle.opacity > 0 && drawnPoints.length >= 3) {
      const areaValue = styles.areaStyle.color
      ctx.save()
      ctx.beginPath()
      drawnPoints.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      })
      ctx.closePath()
      ctx.globalAlpha = Math.max(0, Math.min(1, num(styles.areaStyle.opacity, 0.5)))
      const fallbackColor = config.colors[series.index % config.colors.length] || '#38bdf8'
      const fillPaint = areaValue
        ? radarPaint(ctx, areaValue, bbox.x, bbox.y, bbox.w, bbox.h, fallbackColor)
        : radarPaint(ctx, config.areaFillColors[series.index % config.areaFillColors.length], bbox.x, bbox.y, bbox.w, bbox.h, fallbackColor)
      ctx.fillStyle = fillPaint
      ctx.fill()
      ctx.restore()
    }

    const lineWidth = Math.max(0, num(styles.lineStyle.width, 1))
    if (lineWidth > 0 && drawnPoints.length >= 2) {
      const lineColor = styles.lineStyle.color && typeof styles.lineStyle.color === 'string' && styles.lineStyle.color.trim() ? styles.lineStyle.color : color
      ctx.save()
      ctx.beginPath()
      drawnPoints.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      })
      ctx.closePath()
      ctx.lineWidth = lineWidth
      ctx.strokeStyle = radarPaint(ctx, lineColor, bbox.x, bbox.y, bbox.w, bbox.h, entry.color)
      ctx.setLineDash(Array.isArray(styles.lineStyle.pattern) ? styles.lineStyle.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.lineDashOffset = num(styles.lineStyle.dashOffset, 0)
      ctx.lineCap = ['butt', 'round', 'square'].includes(String(styles.lineStyle.cap)) ? styles.lineStyle.cap : 'round'
      ctx.lineJoin = ['miter', 'round', 'bevel'].includes(String(styles.lineStyle.join)) ? styles.lineStyle.join : 'round'
      ctx.stroke()
      ctx.restore()
    }

    if (styles.labelStyle.visible) {
      for (const point of drawnPoints) {
        if (point.missing) continue
        drawRadarLabel(ctx, node, point, series.index, series.raw, styles.labelStyle, config, layout)
      }
    }

    for (const point of drawnPoints) {
      if (point.missing) continue
      const sym = styles.symbolStyle
      const width = Math.max(0, num(sym.width, 5))
      const height = Math.max(0, num(sym.height, 5))
      const icon = String(sym.icon || '').trim()
      if (!icon && width <= 0) continue
      const dx = point.x - cx
      const dy = point.y - cy
      const len = Math.hypot(dx, dy)
      const ox = len > 0 ? dx / len : 0
      const oy = len > 0 ? dy / len : -1
      const offset = num(sym.offset, 0)
      const sx = point.x + ox * offset
      const sy = point.y + oy * offset
      if (icon) {
        const image = images[icon]
        if (image) {
          ctx.save()
          if (String(sym.shadowColor || '').trim() && num(sym.shadowBlur, 0) > 0) {
            ctx.shadowColor = String(sym.shadowColor)
            ctx.shadowBlur = Math.max(0, num(sym.shadowBlur, 0))
            ctx.shadowOffsetX = num(sym.shadowOffsetX, 0)
            ctx.shadowOffsetY = num(sym.shadowOffsetY, 0)
          }
          ctx.drawImage(image, sx - width / 2, sy - height / 2, Math.max(1, width), Math.max(1, height))
          ctx.restore()
        }
      } else {
        const r = Math.max(0, width / 2)
        if (r <= 0) continue
        ctx.save()
        if (String(sym.shadowColor || '').trim() && num(sym.shadowBlur, 0) > 0) {
          ctx.shadowColor = String(sym.shadowColor)
          ctx.shadowBlur = Math.max(0, num(sym.shadowBlur, 0))
          ctx.shadowOffsetX = num(sym.shadowOffsetX, 0)
          ctx.shadowOffsetY = num(sym.shadowOffsetY, 0)
        }
        ctx.beginPath()
        ctx.ellipse(sx, sy, r, Math.max(0.5, height / 2), 0, 0, Math.PI * 2)
        ctx.fillStyle = radarPaint(ctx, sym.color || color, sx - r, sy - r, r * 2, r * 2, color)
        ctx.fill()
        const borderWidth = Math.max(0, num(sym.borderWidth, 0))
        if (borderWidth > 0 && sym.borderColor) {
          ctx.lineWidth = borderWidth
          ctx.strokeStyle = radarPaint(ctx, sym.borderColor, sx - r, sy - r, r * 2, r * 2, color)
          ctx.stroke()
        }
        ctx.restore()
      }
    }
  }

  const legend = resolveRadarLegendItems(node, config, layout.series)
  if (legend.visible) {
    const legendStyle = config.legendStyle
    const iconStyle = asRecord(legendStyle.iconStyle)
    const labelStyleRaw = asRecord(legendStyle.labelStyle)
    const itemStyle = asRecord(legendStyle.itemStyle)
    const invisibleStyle = asRecord(legendStyle.invisibleStyle)
    const hoverStyle = asRecord(legendStyle.hoverStyle)
    const iconW = Math.max(0, num(iconStyle.width, 12))
    const iconH = Math.max(0, num(iconStyle.height, 12))
    const iconGap = Math.max(0, num(iconStyle.gap, 10))
    const iconCornerRaw = Array.isArray(iconStyle.cornerRadius) ? num(iconStyle.cornerRadius[0], 0) : num(iconStyle.cornerRadius, 0)
    const bgImageKey = String(itemStyle.backgroundImage || '')
    const bgImage = bgImageKey ? images[bgImageKey] : undefined
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    const layoutBox = legend.box
    ctx.save()
    ctx.beginPath()
    ctx.rect(layoutBox.x, layoutBox.y, layoutBox.width, layoutBox.height)
    ctx.clip()
    for (const item of legend.items) {
      const seriesIndex = Number(item.seriesIndex) || 0
      const seriesColor = config.colors[seriesIndex % config.colors.length] || '#38bdf8'
      const visible = item.visible !== false
      const hovered = hoveredLegendIndex === seriesIndex
      const itemW = Number(item.width) || 0
      const itemH = Number(item.height) || 0
      const itemX = Number(item.x) || 0
      const itemY = Number(item.y) || 0
      const itemIconW = Math.max(0, Number(item.iconWidth) || iconW)
      const itemIconH = Math.max(0, Number(item.iconHeight) || iconH)
      const iconX = Number(item.iconX ?? item.x + iconStyle.offsetX) || 0
      const iconY = Number(item.iconY ?? item.y + iconStyle.offsetY) || 0
      const iconColor = !visible ? (String(invisibleStyle.iconColor || '') || seriesColor) : seriesColor
      if (bgImage) ctx.drawImage(bgImage, itemX, itemY, itemW, itemH)
      const customDraw = String(iconStyle.draw || '').trim()
      const iconKey = String(item.icon || iconStyle.icon || '').trim()
      const iconImage = iconKey ? images[iconKey] : undefined
      if (customDraw) {
        callListFunction(customDraw, ['g', 'info', 'data', 'view'], [ctx, { rect: { x: iconX, y: iconY, width: itemIconW, height: itemIconH }, color: iconColor, name: item.label, series: layout.series[seriesIndex] }, layout.series[seriesIndex]?.raw, view])
      } else if (iconImage) {
        ctx.save()
        const r = Math.max(0, Math.min(iconCornerRaw, itemIconW / 2, itemIconH / 2))
        ctx.beginPath()
        if (r > 0) {
          ctx.moveTo(iconX + r, iconY); ctx.lineTo(iconX + itemIconW - r, iconY); ctx.quadraticCurveTo(iconX + itemIconW, iconY, iconX + itemIconW, iconY + r)
          ctx.lineTo(iconX + itemIconW, iconY + itemIconH - r); ctx.quadraticCurveTo(iconX + itemIconW, iconY + itemIconH, iconX + itemIconW - r, iconY + itemIconH)
          ctx.lineTo(iconX + r, iconY + itemIconH); ctx.quadraticCurveTo(iconX, iconY + itemIconH, iconX, iconY + itemIconH - r)
          ctx.lineTo(iconX, iconY + r); ctx.quadraticCurveTo(iconX, iconY, iconX + r, iconY); ctx.closePath()
        } else ctx.rect(iconX, iconY, itemIconW, itemIconH)
        ctx.clip()
        if (iconStyle.iconBlend !== false) tintImage(ctx, iconImage, iconX, iconY, itemIconW, itemIconH, iconColor)
        else ctx.drawImage(iconImage, iconX, iconY, itemIconW, itemIconH)
        ctx.restore()
      } else {
        ctx.save()
        const r = Math.max(0, Math.min(iconCornerRaw, itemIconW / 2, itemIconH / 2))
        ctx.beginPath()
        if (r > 0) {
          ctx.moveTo(iconX + r, iconY); ctx.lineTo(iconX + itemIconW - r, iconY); ctx.quadraticCurveTo(iconX + itemIconW, iconY, iconX + itemIconW, iconY + r)
          ctx.lineTo(iconX + itemIconW, iconY + itemIconH - r); ctx.quadraticCurveTo(iconX + itemIconW, iconY + itemIconH, iconX + itemIconW - r, iconY + itemIconH)
          ctx.lineTo(iconX + r, iconY + itemIconH); ctx.quadraticCurveTo(iconX, iconY + itemIconH, iconX, iconY + itemIconH - r)
          ctx.lineTo(iconX, iconY + r); ctx.quadraticCurveTo(iconX, iconY, iconX + r, iconY); ctx.closePath()
        } else ctx.rect(iconX, iconY, itemIconW, itemIconH)
        ctx.fillStyle = iconColor
        ctx.fill()
        if (!visible) {
          ctx.strokeStyle = 'rgba(255,255,255,0.65)'
          ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(iconX, iconY + itemIconH); ctx.lineTo(iconX + itemIconW, iconY); ctx.stroke()
        }
        ctx.restore()
      }
      const textStyle: RadarRecord = { ...DEFAULT_RADAR_LABEL_STYLE, ...labelStyleRaw }
      textStyle.color = !visible
        ? (String(invisibleStyle.labelColor || '') || String(labelStyleRaw.color || '') || 'rgb(203,213,225)')
        : hovered && String(hoverStyle.labelColor || '').trim()
          ? hoverStyle.labelColor
          : (String(labelStyleRaw.color || '') || String(legendStyle.labelColor || '') || 'rgb(203,213,225)')
      const text = String(item.label ?? item.name ?? '')
      const textX = Number(item.textX ?? itemX + itemIconW + iconGap) || 0
      const textY = Number(item.textY ?? itemY + itemH / 2) || 0
      drawStyledText(ctx, text, textX, textY, textStyle, {
        align: 'left',
        baseline: 'middle',
        node,
        data: { name: item.name, dataIndex: seriesIndex, visible },
        view,
      })
    }
    ctx.restore()
    const scroll = asRecord(legendStyle.scrollbarStyle)
    if (!scroll.autoHideScrollbar && (scroll.scrollable !== false || scroll.pannable !== false)) {
      const rawWidth = Math.max(0, num(scroll.scrollbarWidth, 5))
      if (rawWidth > 0) {
        const sbWidth = scroll.scrollbarWidthAbsolute ? rawWidth : Math.max(1, Math.round(rawWidth * Math.min(layoutBox.width, layoutBox.height) / 300))
        const thumbThickness = Math.max(1, sbWidth)
        const trackThickness = Math.max(thumbThickness, num(scroll.scrollbarInteractiveSize, sbWidth))
        const gap = Math.max(0, num(scroll.scrollbarGap, 0))
        const sbPad = Array.isArray(scroll.padding) ? scroll.padding.map((v: unknown) => num(v, 0)) : [0, 0, 0, 0]
        const track = asRecord(scroll.trackStyle)
        const trackColor = String(track.color || '') || 'rgba(255,255,255,0.08)'
        const thumbColor = String(scroll.scrollbarColor || '') || '#0097f7'
        const extend = num(track.extendSize, 0)
        const radius = Array.isArray(track.cornerRadius) ? num(track.cornerRadius[0], 0) : 0
        const auto = asRecord(scroll.autoScrollStyle)
        const direction = String(auto.direction || '').toLowerCase()
        const step = num(auto.step, 1)
        const speed = Math.max(0, num(scroll.scrollSpeed, 1))
        const momentum = scroll.momentumScroll !== false
        const pauseHover = auto.pauseWhenHover !== false
        const animationType = String(auto.animationType || 'loop')
        const pauseDuration = Math.max(0, num(auto.pauseDuration, 1000))
        const walk = Math.max(0.05, Math.min(0.9, num(auto.walkDistance, 20) / 100))
        const fillBar = (x: number, y: number, w: number, h: number) => {
          ctx.beginPath()
          if (radius > 0 && typeof (ctx as unknown as { roundRect?: (...args: unknown[]) => void }).roundRect === 'function') (ctx as unknown as { roundRect: (...args: unknown[]) => void }).roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2))
          else ctx.rect(x, y, w, h)
          ctx.fill()
        }
        const drawBar = (vertical: boolean, ratio: number) => {
          const length = vertical
            ? Math.max(0, layoutBox.height - num(sbPad[0], 0) - num(sbPad[2], 0) - extend * 2 - gap)
            : Math.max(0, layoutBox.width - num(sbPad[3], 0) - num(sbPad[1], 0) - extend * 2 - gap)
          if (length <= 0) return
          const x = vertical ? layoutBox.x + layoutBox.width - num(sbPad[1], 0) - trackThickness : layoutBox.x + num(sbPad[3], 0) + extend
          const y = vertical ? layoutBox.y + num(sbPad[0], 0) + extend : layoutBox.y + layoutBox.height - num(sbPad[2], 0) - trackThickness
          const ix = vertical ? x + (trackThickness - thumbThickness) / 2 : x
          const iy = vertical ? y : y + (trackThickness - thumbThickness) / 2
          ctx.save()
          ctx.globalAlpha = scroll.stopPropagation ? 0.78 : 0.9
          ctx.fillStyle = radarPaint(ctx, trackColor, x, y, vertical ? trackThickness : length, vertical ? length : trackThickness, 'rgba(255,255,255,0.08)')
          fillBar(x, y, vertical ? trackThickness : length, vertical ? length : trackThickness)
          const thumbFactor = (momentum ? 1 : 0.72) * (0.75 + Math.min(1.5, speed) * 0.25) * (pauseHover ? 1.05 : 0.9) * (animationType === 'loop' ? 1 : 0.88)
          const thumbLen = Math.max(thumbThickness, Math.min(length, length * walk * Math.max(0.08, Math.min(1, ratio)) * thumbFactor))
          const shiftDir = vertical ? (direction.includes('down') ? 1 : direction.includes('up') ? -1 : 0) : (direction.includes('right') ? 1 : direction.includes('left') ? -1 : 0)
          const avail = Math.max(0, length - thumbLen)
          const phase = animationType === 'loop' ? 0.15 : 0.08
          const pauseShift = Math.min(0.1, pauseDuration / 20000)
          const offset = avail > 0 ? avail * Math.max(0, Math.min(1, phase + shiftDir * step * 0.03 * Math.max(0.2, speed) + (pauseHover ? pauseShift : -pauseShift))) : 0
          ctx.fillStyle = radarPaint(ctx, thumbColor, x, y, vertical ? trackThickness : length, vertical ? length : trackThickness, '#0097f7')
          if (vertical) fillBar(ix, iy + offset, thumbThickness, Math.min(length, thumbLen))
          else fillBar(ix + offset, iy, Math.min(length, thumbLen), thumbThickness)
          ctx.restore()
        }
        if (legend.overflowY && scroll.scrollable !== false) drawBar(true, layoutBox.height / Math.max(1, legend.contentHeight + (legend.padding[0] ?? 0) + (legend.padding[2] ?? 0)))
        if (legend.overflowX && scroll.pannable !== false) drawBar(false, layoutBox.width / Math.max(1, legend.contentWidth + (legend.padding[1] ?? 0) + (legend.padding[3] ?? 0)))
      }
    }
  }

  if (config.loading) {
    const ls = config.loadingStyle
    ctx.save()
    const bg = ls.background
    ctx.fillStyle = radarPaint(ctx, bg, 0, 0, w, h, 'rgba(28,37,48,0.80)')
    ctx.fillRect(0, 0, w, h)
    const lw = Math.max(1, num(ls.width, 64))
    const lh = Math.max(1, num(ls.height, 64))
    const lx = w / 2 - lw / 2 + num(ls.offsetX, 0)
    const ly = h / 2 - lh / 2 + num(ls.offsetY, 0)
    const imageKey = String(ls.image || '')
    const image = images[imageKey]
    if (image) {
      ctx.drawImage(image, lx, ly, lw, lh)
    } else {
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

