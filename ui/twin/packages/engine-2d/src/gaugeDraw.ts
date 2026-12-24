import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import { resolveGaugeConfig, resolveGaugeValues, type GaugeConfig, type GaugeValues } from './gaugeStyle'
import type { Node2D } from '@twin-studio/schema'

export type GaugeImageMap = Record<string, HTMLImageElement | null>

export interface GaugeDrawOptions {
  skipPointer?: boolean
  pointerOnly?: boolean
}

export function collectGaugeImageUrls(config: GaugeConfig): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => { if (typeof v === 'string' && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim()) }
  if (/^(https?:|data:|blob:|\/|\.\/)/i.test(config.pointerIcon)) add(config.pointerIcon)
  for (const tick of config.iconTicks) add(tick.icon)
  return Array.from(urls)
}

function canvasPaint(ctx: CanvasRenderingContext2D, value: unknown, x: number, y: number, w: number, h: number, fallback: string): string | CanvasGradient {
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
  const grad = ctx.createRadialGradient(x + (w * paint.cx) / 100, y + (h * paint.cy) / 100, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75)
  for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
}

function finiteOr(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function parseFont(font: string): {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
} {
  const raw = (font || '12px arial, sans-serif').trim() || '12px arial, sans-serif'
  const tokens = raw.split(/\s+/)
  let fontSize = 12
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  let familyStart = -1
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i] ?? ''
    const sizeMatch = /^(\d+(?:\.\d+)?)px(?:\/.*)?$/i.exec(token)
    if (sizeMatch) {
      fontSize = Math.max(6, Number(sizeMatch[1]) || 12)
      familyStart = i + 1
      break
    }
    const lower = token.toLowerCase()
    if (lower === 'italic' || lower === 'oblique') fontStyle = 'italic'
    else if (lower === 'bold' || lower === 'normal' || /^[1-9]00$/.test(lower)) {
      if (lower === 'bold' || (/^[1-9]00$/.test(lower) && Number(lower) >= 600)) fontWeight = 'bold'
    }
  }
  const fontFamily =
    familyStart >= 0 && familyStart < tokens.length
      ? tokens.slice(familyStart).join(' ')
      : familyStart === -1
        ? raw
        : 'arial, sans-serif'
  return { fontSize, fontFamily: fontFamily || 'arial, sans-serif', fontWeight, fontStyle }
}

function fontSpec(font: ReturnType<typeof parseFont>): string {
  const prefix = [font.fontStyle === 'italic' ? 'italic' : '', font.fontWeight === 'bold' ? 'bold' : '']
    .filter(Boolean)
    .join(' ')
  return `${prefix ? `${prefix} ` : ''}${font.fontSize}px ${font.fontFamily}`
}

function arcBounds(cx: number, cy: number, radius: number, startRad: number, endRad: number) {
  const points: Array<[number, number]> = [[cx, cy]]
  const steps = 18
  for (let i = 0; i <= steps; i += 1) {
    const angle = startRad + ((endRad - startRad) * i) / steps
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius])
  }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [px, py] of points) {
    minX = Math.min(minX, px)
    minY = Math.min(minY, py)
    maxX = Math.max(maxX, px)
    maxY = Math.max(maxY, py)
  }
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) }
}

function valueToAngle(value: number, config: GaugeConfig, values: GaugeValues): number {
  const span = Math.max(0.0001, config.max - config.min)
  const ratio = Math.max(0, Math.min(1, (value - config.min) / span))
  return config.clockwise ? config.startAngle + values.sweepAngle * ratio : config.endAngle - values.sweepAngle * ratio
}

function lineColorForValue(line: Record<string, any>, value: number): string {
  const splitValues = Array.isArray(line.splitValues) ? line.splitValues.map(Number) : []
  const splitColors = Array.isArray(line.splitColors) ? line.splitColors.map(String) : []
  if (splitValues.length === 0 || splitColors.length === 0) return ''
  let idx = 0
  while (idx < splitValues.length && value > splitValues[idx]!) idx += 1
  return splitColors[Math.min(idx, splitColors.length - 1)] || ''
}

function resolveFitColor(config: GaugeConfig, values: GaugeValues): string {
  for (const line of config.lines) {
    if (line.fitValueColor) {
      return lineColorForValue(line, values.value) || String(line.color || '')
    }
  }
  return ''
}

function drawGaugePointer(
  ctx: CanvasRenderingContext2D,
  config: GaugeConfig,
  values: GaugeValues,
  cx: number,
  cy: number,
  images: GaugeImageMap,
  fitColor: string,
) {
  if (!config.pointerVisible) return
  const angle = (values.valueAngle * Math.PI) / 180
  const pw = config.pointerWidth
  const ph = config.pointerHeight
  const ox = config.pointerOffsetX
  const oy = config.pointerOffsetY
  ctx.save()
  ctx.translate(cx + ox, cy + oy)
  ctx.rotate(angle)
  const pointerImage = images[config.pointerIcon]
  if (config.pointerIcon === 'drawing.gauge_pointer' || !config.pointerIcon) {
    const sx = pw / 80
    const sy = ph / 20
    const color = canvasPaint(ctx, fitColor || config.pointerColor, -pw / 2, -ph / 2, pw, ph, 'rgb(105,193,242)')
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineWidth = 3.5 * sy
    ctx.beginPath()
    ctx.ellipse(8 * sx - 8 * sx, 0, 4.6 * sx, 4.7 * sy, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(12.6 * sx - 8 * sx, -2 * sy)
    ctx.lineTo(76.6 * sx - 8 * sx, 0)
    ctx.lineTo(12.6 * sx - 8 * sx, 2 * sy)
    ctx.closePath()
    ctx.fill()
  } else if (pointerImage && pointerImage.complete && pointerImage.naturalWidth > 0) {
    ctx.drawImage(pointerImage, -pw / 2, -ph / 2, pw, ph)
  }
  ctx.restore()
}

export function drawGauge(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: GaugeConfig,
  values: GaugeValues,
  images: GaugeImageMap = {},
  options: GaugeDrawOptions = {},
) {
  const cx = width / 2
  const cy = height / 2
  const maxR = Math.min(width, height) / 2
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const radiusOf = (r: number) => (r <= 1 ? r * maxR : r)
  const fitColor = resolveFitColor(config, values)

  if (options.pointerOnly) {
    drawGaugePointer(ctx, config, values, cx, cy, images, fitColor)
    return
  }

  ctx.save()
  ctx.clearRect(0, 0, width, height)

  // 背景弧线
  for (const line of config.lines) {
    const lineW = Math.max(0, finiteOr(line.width, 0))
    const r = Math.max(0, radiusOf(finiteOr(line.radius, 1)) - lineW / 2)
    const cap = String(line.cap || 'butt')
    const splitValues = Array.isArray(line.splitValues) ? line.splitValues.map(Number) : []
    const splitColors = Array.isArray(line.splitColors) ? line.splitColors.map(String) : []
    const fullBounds = { x: cx - r, y: cy - r, w: r * 2, h: r * 2 }
    ctx.save()
    ctx.lineWidth = lineW
    ctx.lineCap = (cap === 'round' || cap === 'square' ? cap : 'butt') as CanvasLineCap
    if (splitValues.length > 0 && splitColors.length > 0) {
      let prev = config.min
      for (let i = 0; i < splitValues.length; i += 1) {
        const to = Math.max(prev, Math.min(config.max, splitValues[i]!))
        const a0 = toRad(valueToAngle(prev, config, values))
        const a1 = toRad(valueToAngle(to, config, values))
        if (Math.abs(a1 - a0) > 0.0001) {
          const bounds = line.gradientAlongShape === false ? arcBounds(cx, cy, r, a0, a1) : fullBounds
          ctx.beginPath()
          ctx.strokeStyle = canvasPaint(ctx, splitColors[Math.min(i, splitColors.length - 1)], bounds.x, bounds.y, bounds.w, bounds.h, 'rgb(66,117,255)')
          ctx.arc(cx, cy, r, a0, a1, !config.clockwise)
          ctx.stroke()
        }
        prev = to
      }
      if (prev < config.max) {
        const a0 = toRad(valueToAngle(prev, config, values))
        const a1 = toRad(valueToAngle(config.max, config, values))
        if (Math.abs(a1 - a0) > 0.0001) {
          const bounds = line.gradientAlongShape === false ? arcBounds(cx, cy, r, a0, a1) : fullBounds
          ctx.beginPath()
          ctx.strokeStyle = canvasPaint(ctx, splitColors[splitColors.length - 1], bounds.x, bounds.y, bounds.w, bounds.h, 'rgb(66,117,255)')
          ctx.arc(cx, cy, r, a0, a1, !config.clockwise)
          ctx.stroke()
        }
      }
    } else {
      const color = line.fitValueColor ? (lineColorForValue(line, values.value) || String(line.color || 'rgb(66,117,255)')) : line.color
      const startRad = toRad(config.startAngle)
      const endRad = toRad(config.endAngle)
      const bounds = line.gradientAlongShape === false ? arcBounds(cx, cy, r, startRad, endRad) : fullBounds
      ctx.beginPath()
      ctx.strokeStyle = canvasPaint(ctx, color, bounds.x, bounds.y, bounds.w, bounds.h, 'rgb(66,117,255)')
      ctx.arc(cx, cy, r, startRad, endRad, config.endAngle < config.startAngle)
      ctx.stroke()
    }
    ctx.restore()
  }

  // 数值进度弧
  if (config.valueLineVisible) {
    const vlW = Math.max(0, finiteOr(config.valueLineWidth, 0))
    const vlR = Math.max(0, radiusOf(finiteOr(config.valueLineRadius, 1)) - vlW / 2)
    const a0Deg = config.clockwise ? config.startAngle : config.endAngle
    const a1Deg = values.valueAngle
    const a0 = toRad(a0Deg)
    const a1 = toRad(a1Deg)
    if (Math.abs(a1 - a0) > 0.0001) {
      const fullBounds = { x: cx - vlR, y: cy - vlR, w: vlR * 2, h: vlR * 2 }
      const bounds = config.gradientAlongShape === false ? arcBounds(cx, cy, vlR, a0, a1) : fullBounds
      ctx.save()
      ctx.lineWidth = vlW
      ctx.lineCap = config.valueLineCap === 'square' ? 'square' : config.valueLineCap === 'butt' ? 'butt' : 'round'
      ctx.strokeStyle = canvasPaint(ctx, fitColor || config.valueLineColor, bounds.x, bounds.y, bounds.w, bounds.h, 'rgb(98,245,242)')
      ctx.beginPath()
      ctx.arc(cx, cy, vlR, a0, a1, !config.clockwise)
      ctx.stroke()
      ctx.restore()
    }
  }

  // 刻度线
  for (const tick of config.ticks) {
    const intervalRaw = Number(tick.interval)
    const interval = Number.isFinite(intervalRaw) ? Math.max(0.0001, intervalRaw) : 2
    const radius = radiusOf(finiteOr(tick.radius, 0.85))
    const length = Math.max(0, finiteOr(tick.length, 7))
    const width = Math.max(0, finiteOr(tick.width, 1))
    if (width <= 0 || length <= 0) continue
    const position = tick.position === 'outside' ? 'outside' : 'inside'
    const baseColor = String(tick.color || 'rgb(20,62,179)')
    let count = 0
    for (let v = config.min; v <= config.max + 0.000001; v += interval) {
      const angle = toRad(valueToAngle(v, config, values))
      const rIn = position === 'outside' ? radius : radius - length
      const rOut = position === 'outside' ? radius + length : radius
      let color = baseColor
      if (String(tick.getColor || '').trim()) {
        const custom = callListFunction(String(tick.getColor), ['info', 'data', 'view'], [{ value: v, tick, index: count }, { value: v }, { width, height }])
        if (custom !== undefined && custom !== null) color = String(custom)
      }
      ctx.save()
      ctx.strokeStyle = canvasPaint(ctx, color, cx - radius, cy - radius, radius * 2, radius * 2, baseColor)
      ctx.lineWidth = width
      ctx.lineCap = 'butt'
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(angle) * rIn, cy + Math.sin(angle) * rIn)
      ctx.lineTo(cx + Math.cos(angle) * rOut, cy + Math.sin(angle) * rOut)
      ctx.stroke()
      ctx.restore()
      count += 1
      if (count > 200) break
    }
  }

  // 图标刻度
  for (const tick of config.iconTicks) {
    const intervalRaw = Number(tick.interval)
    const interval = Number.isFinite(intervalRaw) ? Math.max(0.0001, intervalRaw) : 10
    const radius = radiusOf(finiteOr(tick.radius, 0.8))
    const iw = Math.max(0, finiteOr(tick.width, 16))
    const ih = Math.max(0, finiteOr(tick.height, 16))
    const image = images[String(tick.icon || '')]
    let count = 0
    for (let v = config.min; v <= config.max + 0.000001; v += interval) {
      const angleDeg = valueToAngle(v, config, values)
      const angle = toRad(angleDeg)
      const px = cx + Math.cos(angle) * radius
      const py = cy + Math.sin(angle) * radius
      ctx.save()
      ctx.translate(px, py)
      if (tick.autoRotate !== false) ctx.rotate(angle + Math.PI / 2)
      if (image && image.complete && image.naturalWidth > 0) {
        ctx.drawImage(image, -iw / 2, -ih / 2, iw, ih)
      } else if (tick.iconColor) {
        ctx.fillStyle = canvasPaint(ctx, tick.iconColor, px - iw / 2, py - ih / 2, iw, ih, '#5bb5f9')
        ctx.beginPath()
        ctx.arc(0, 0, Math.min(iw, ih) / 2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
      count += 1
      if (count > 120) break
    }
  }

  // 标签
  for (const label of config.labels) {
    const intervalRaw = Number(label.interval)
    const interval = Number.isFinite(intervalRaw) ? Math.max(0.0001, intervalRaw) : 10
    const radius = radiusOf(finiteOr(label.radius, 0.65))
    const font = parseFont(String(label.font || '12px arial, sans-serif'))
    const baseColor = String(label.color || 'rgb(121,165,209)')
    let count = 0
    for (let v = config.min; v <= config.max + 0.000001; v += interval) {
      const angle = toRad(valueToAngle(v, config, values))
      let text = String(label.formatter || '{value}').replace(/\{value\}/g, String(Number(v.toFixed(2)))).replace(/\{a\}/g, String(Number(v.toFixed(2))))
      if (String(label.getFormatter || '').trim()) {
        const custom = callListFunction(String(label.getFormatter), ['info', 'data', 'view'], [{ value: v, label, index: count }, { value: v }, { width, height }])
        if (custom !== undefined && custom !== null) text = String(custom)
      }
      let color = baseColor
      if (String(label.getColor || '').trim()) {
        const custom = callListFunction(String(label.getColor), ['info', 'data', 'view'], [{ value: v, label, index: count }, { value: v }, { width, height }])
        if (custom !== undefined && custom !== null) color = String(custom)
      }
      const px = cx + Math.cos(angle) * radius
      const py = cy + Math.sin(angle) * radius
      ctx.save()
      ctx.font = fontSpec(font)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = canvasPaint(ctx, color, px - 40, py - font.fontSize, 80, font.fontSize * 2, baseColor)
      ctx.fillText(text, px, py)
      ctx.restore()
      count += 1
      if (count > 120) break
    }
  }

  if (!options.skipPointer) {
    drawGaugePointer(ctx, config, values, cx, cy, images, fitColor)
  }
  ctx.restore()
}

export function drawGaugeForNode(ctx: CanvasRenderingContext2D, node: Node2D, images: GaugeImageMap = {}) {
  const config = resolveGaugeConfig(node.widgetConfig ?? {}, node)
  const values = resolveGaugeValues(node)
  drawGauge(ctx, node.width, node.height, config, values, images)
}
