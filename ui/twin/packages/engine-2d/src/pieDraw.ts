import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import { resolvePieLayout, type PieConfig } from './pieStyle'
import type { Node2D } from '@twin-studio/schema'

export type PieImageMap = Record<string, HTMLImageElement | null>

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}

function finiteOr(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function collectPieImageUrls(config: PieConfig, node?: Node2D): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => {
    if (typeof v === 'string' && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim())
  }
  add(config.backImageStyle.icon)
  add(config.loadingStyle.image)
  add(config.toolTipImage)
  add(config.emptyStyle.image)
  add(config.innerLabelStyle.icon)
  add(config.outerLabelStyle.icon)
  add(config.itemStyle.splitBorderImage)
  add(asRecord(config.legendStyle).icon)
  add(asRecord(asRecord(config.legendStyle).iconStyle).icon)
  for (const item of node?.chartData?.pieItems ?? []) {
    const rec = asRecord(item)
    add(rec.icon)
    add(asRecord(rec.itemStyle).splitBorderImage)
    add(asRecord(rec.innerLabelStyle).icon)
    add(asRecord(rec.outerLabelStyle).icon)
  }
  return Array.from(urls)
}

function parseFont(font: string): {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
} {
  const raw = (font || '14px arial, sans-serif').trim() || '14px arial, sans-serif'
  const tokens = raw.split(/\s+/)
  let fontSize = 14
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  let familyStart = -1
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i] ?? ''
    const sizeMatch = /^(\d+(?:\.\d+)?)px(?:\/.*)?$/i.exec(token)
    if (sizeMatch) {
      fontSize = Math.max(6, Number(sizeMatch[1]) || 14)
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
    for (const stop of p.stops) grad.addColorStop(clamp(stop.position / 100, 0, 1), stop.color)
    return grad
  }
  const grad = ctx.createRadialGradient(x + (w * p.cx) / 100, y + (h * p.cy) / 100, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75)
  for (const stop of p.stops) grad.addColorStop(clamp(stop.position / 100, 0, 1), stop.color)
  return grad
}

function formatLabel(node: Node2D, name: string, value: number, percent: number, style: Record<string, any>): string {
  const precision = Math.max(0, Math.round(finiteOr(style.percentPrecision, 2)))
  const pct = `${percent.toFixed(precision)}%`
  const template = String(style.formatter || '')
  let text = template
    ? template.replace(/\{a\}/g, name).replace(/\{b\}/g, String(value)).replace(/\{c\}/g, pct).replace(/\{d\}/g, pct)
    : name
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [
      { name, value, percent, text },
      { name, value },
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

function normalizePadding(raw: unknown): [number, number, number, number] {
  if (Array.isArray(raw)) {
    const vals = raw.map((v) => finiteOr(v, 0))
    if (vals.length >= 4) return [vals[0]!, vals[1]!, vals[2]!, vals[3]!]
    if (vals.length === 1) return [vals[0]!, vals[0]!, vals[0]!, vals[0]!]
    if (vals.length === 2) return [vals[0]!, vals[1]!, vals[0]!, vals[1]!]
    if (vals.length === 3) return [vals[0]!, vals[1]!, vals[2]!, vals[1]!]
  }
  const single = finiteOr(raw, 0)
  return [single, single, single, single]
}

function normalizeDash(raw: unknown): number[] {
  if (!Array.isArray(raw)) return []
  return raw.map((v) => Math.max(0, finiteOr(v, 0))).filter((v) => v > 0)
}

function normalizeCornerRadius(raw: unknown): number {
  if (Array.isArray(raw)) return Math.max(0, finiteOr(raw[0], 0))
  return Math.max(0, finiteOr(raw, 0))
}

function measureText(ctx: CanvasRenderingContext2D, text: string, font: string): number {
  ctx.save()
  ctx.font = font
  const width = ctx.measureText(text).width
  ctx.restore()
  return width
}

function truncateLine(ctx: CanvasRenderingContext2D, text: string, font: string, maxWidth: number, ellipsis: string): string {
  if (maxWidth <= 0 || measureText(ctx, text, font) <= maxWidth) return text
  let candidate = text
  while (candidate.length > 0) {
    const next = candidate.slice(0, -1)
    if (measureText(ctx, next + ellipsis, font) <= maxWidth) return next + ellipsis
    candidate = next
  }
  return ellipsis
}

function wrapLine(ctx: CanvasRenderingContext2D, text: string, font: string, maxWidth: number, byWord: boolean): string[] {
  if (maxWidth <= 0 || measureText(ctx, text, font) <= maxWidth) return [text]
  const tokens = byWord ? text.split(/(\s+)/).filter(Boolean) : Array.from(text)
  const lines: string[] = []
  let current = ''
  for (const token of tokens) {
    const candidate = current + token
    if (current && measureText(ctx, candidate, font) > maxWidth) {
      lines.push(current.trimEnd())
      current = token.trimStart()
    } else {
      current = candidate
    }
    while (current && measureText(ctx, current, font) > maxWidth && Array.from(current).length > 1) {
      const chars = Array.from(current)
      let cut = chars.length - 1
      while (cut > 1 && measureText(ctx, chars.slice(0, cut).join(''), font) > maxWidth) cut -= 1
      lines.push(chars.slice(0, cut).join(''))
      current = chars.slice(cut).join('')
    }
  }
  if (current) lines.push(current)
  return lines
}

function traceRoundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  const r = Math.max(0, Math.min(radius, Math.min(Math.abs(w), Math.abs(h)) / 2))
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  if (r > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  if (r > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  if (r > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  if (r > 0) ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function traceRoundedPolygon(ctx: CanvasRenderingContext2D, points: Array<[number, number]>, radii: number[]) {
  const count = points.length
  if (count < 3) return
  const nearPrev: Array<[number, number]> = []
  const nearNext: Array<[number, number]> = []
  for (let i = 0; i < count; i += 1) {
    const p = points[i]!
    const prev = points[(i - 1 + count) % count]!
    const next = points[(i + 1) % count]!
    const prevDx = prev[0] - p[0]
    const prevDy = prev[1] - p[1]
    const nextDx = next[0] - p[0]
    const nextDy = next[1] - p[1]
    const prevLen = Math.hypot(prevDx, prevDy) || 1
    const nextLen = Math.hypot(nextDx, nextDy) || 1
    const trim = Math.min(Math.max(0, radii[i] ?? 0), prevLen / 2, nextLen / 2)
    nearPrev.push([p[0] + (prevDx / prevLen) * trim, p[1] + (prevDy / prevLen) * trim])
    nearNext.push([p[0] + (nextDx / nextLen) * trim, p[1] + (nextDy / nextLen) * trim])
  }
  ctx.beginPath()
  ctx.moveTo(nearNext[0]![0], nearNext[0]![1])
  for (let i = 1; i < count; i += 1) {
    const p = points[i]!
    ctx.lineTo(nearPrev[i]![0], nearPrev[i]![1])
    if ((radii[i] ?? 0) > 0) ctx.quadraticCurveTo(p[0], p[1], nearNext[i]![0], nearNext[i]![1])
  }
  ctx.lineTo(nearPrev[0]![0], nearPrev[0]![1])
  if ((radii[0] ?? 0) > 0) ctx.quadraticCurveTo(points[0]![0], points[0]![1], nearNext[0]![0], nearNext[0]![1])
  ctx.closePath()
}

type PieSlice = ReturnType<typeof resolvePieLayout>['slices'][number]

function traceSlicePath(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  slice: PieSlice,
  innerCornerRadius: number,
  outerCornerRadius: number,
) {
  const startRad = (slice.startAngle * Math.PI) / 180
  const endRad = (slice.endAngle * Math.PI) / 180
  if (outerCornerRadius <= 0 && (slice.innerR <= 0 || innerCornerRadius <= 0)) {
    ctx.beginPath()
    ctx.arc(sx, sy, Math.max(0, slice.outerR), startRad, endRad, false)
    if (slice.innerR > 0) ctx.arc(sx, sy, slice.innerR, endRad, startRad, true)
    else ctx.lineTo(sx, sy)
    ctx.closePath()
    return
  }
  const span = slice.endAngle - slice.startAngle
  const steps = Math.max(4, Math.min(48, Math.ceil(Math.abs(span) / 6)))
  const outerPts: Array<[number, number]> = []
  for (let i = 0; i <= steps; i += 1) {
    const angle = startRad + ((endRad - startRad) * i) / steps
    outerPts.push([sx + Math.cos(angle) * Math.max(0, slice.outerR), sy + Math.sin(angle) * Math.max(0, slice.outerR)])
  }
  const innerPts: Array<[number, number]> = []
  if (slice.innerR > 0) {
    for (let i = 0; i <= steps; i += 1) {
      const angle = endRad - ((endRad - startRad) * i) / steps
      innerPts.push([sx + Math.cos(angle) * slice.innerR, sy + Math.sin(angle) * slice.innerR])
    }
  }
  const points: Array<[number, number]> = [...outerPts, ...(slice.innerR > 0 ? innerPts : [[sx, sy] as [number, number]])]
  const radii = new Array<number>(points.length).fill(0)
  radii[0] = outerCornerRadius
  radii[outerPts.length - 1] = outerCornerRadius
  if (slice.innerR > 0) {
    radii[outerPts.length] = innerCornerRadius
    radii[points.length - 1] = innerCornerRadius
  }
  traceRoundedPolygon(ctx, points, radii)
}

function drawPieLabelBlock(params: {
  ctx: CanvasRenderingContext2D
  node: Node2D
  style: Record<string, any>
  text: string
  anchorX: number
  anchorY: number
  align: 'center' | 'left' | 'right'
  rotation: number
  colorFallback: string
  images: PieImageMap
  slice: PieSlice
  percent: number
  containerWidth: number
  edgeAlign?: 'left' | 'right' | null
  edgeDistance?: number
}) {
  const { ctx, node, style, text, anchorX, anchorY, align, rotation, colorFallback, images, slice, percent } = params
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const spec = fontSpec(font)
  const padding = normalizePadding(style.padding)
  const [padTop, padRight, padBottom, padLeft] = padding
  const lineHeightRaw = finiteOr(style.lineHeight, 0)
  const lineHeight = lineHeightRaw > 0 ? lineHeightRaw : Math.max(font.fontSize * 1.2, 1)
  const widthLimitRaw = finiteOr(style.width, 0)
  const widthLimit = widthLimitRaw > 0 ? widthLimitRaw : undefined
  const heightLimitRaw = finiteOr(style.height, 0)
  const heightLimit = heightLimitRaw > 0 ? heightLimitRaw : undefined
  const overflow = String(style.overflow || 'clip')
  const ellipsis = String(style.ellipsis || '...')
  const rawLines = text.split('\n')
  let lines: string[] = []
  for (const rawLine of rawLines) {
    if (widthLimit === undefined) {
      lines.push(rawLine)
    } else if (overflow === 'ellipsis') {
      lines.push(truncateLine(ctx, rawLine, spec, widthLimit, ellipsis))
    } else if (overflow === 'break' || overflow === 'breakWord') {
      lines.push(...wrapLine(ctx, rawLine, spec, widthLimit, overflow === 'breakWord'))
    } else {
      lines.push(rawLine)
    }
  }
  if (lines.length === 0) lines = ['']
  const naturalWidth = lines.reduce((max, line) => Math.max(max, measureText(ctx, line, spec)), 0)
  let contentWidth = widthLimit ?? naturalWidth
  const fullHeight = lines.length * lineHeight
  let visibleLines = lines
  if (heightLimit !== undefined && fullHeight > heightLimit) {
    const maxLines = Math.max(1, Math.floor(heightLimit / lineHeight))
    visibleLines = lines.slice(0, maxLines)
  }
  const contentHeight = heightLimit ?? Math.max(visibleLines.length, 1) * lineHeight
  const iconImage = style.icon ? images[String(style.icon)] : undefined
  const iconSize = iconImage ? Math.min(font.fontSize, contentHeight) : 0
  if (iconImage && widthLimit === undefined) contentWidth += iconSize + 4
  const boxWidth = contentWidth + padLeft + padRight
  const boxHeight = contentHeight + padTop + padBottom
  let localBoxX = align === 'center' ? -boxWidth / 2 : align === 'left' ? 0 : -boxWidth
  const localBoxY = -boxHeight / 2
  if (params.edgeAlign) {
    const edgeDistance = Math.max(0, params.edgeDistance ?? 0)
    const absX =
      params.edgeAlign === 'left' ? edgeDistance : params.containerWidth - edgeDistance - boxWidth
    localBoxX = absX - anchorX
  }
  ctx.save()
  ctx.translate(anchorX, anchorY)
  if (rotation) ctx.rotate(rotation)
  const shadowColor = String(style.shadowColor || '')
  if (shadowColor) {
    ctx.shadowColor = shadowColor
    ctx.shadowBlur = Math.max(0, finiteOr(style.shadowBlur, 0))
    ctx.shadowOffsetX = finiteOr(style.shadowOffsetX, 0)
    ctx.shadowOffsetY = finiteOr(style.shadowOffsetY, 0)
  }
  const background = String(style.background || '')
  if (background.trim()) {
    ctx.save()
    ctx.fillStyle = paint(ctx, background, localBoxX, localBoxY, boxWidth, boxHeight, 'rgba(0,0,0,0)')
    traceRoundRect(ctx, localBoxX, localBoxY, boxWidth, boxHeight, normalizeCornerRadius(style.cornerRadius))
    ctx.fill()
    ctx.restore()
  }
  const borderWidth = Math.max(0, finiteOr(style.borderWidth, 0))
  if (borderWidth > 0 && String(style.borderColor || '').trim()) {
    ctx.save()
    ctx.strokeStyle = paint(ctx, style.borderColor, localBoxX, localBoxY, boxWidth, boxHeight, 'rgba(0,0,0,0)')
    ctx.lineWidth = borderWidth
    ctx.setLineDash(normalizeDash(style.borderPattern))
    ctx.lineDashOffset = finiteOr(style.borderDashOffset, 0)
    traceRoundRect(ctx, localBoxX, localBoxY, boxWidth, boxHeight, normalizeCornerRadius(style.cornerRadius))
    ctx.stroke()
    ctx.restore()
  }
  const contentLeft = localBoxX + padLeft
  const contentTop = localBoxY + padTop
  let textLeft = contentLeft
  if (iconImage && iconSize > 0) {
    ctx.drawImage(iconImage, contentLeft, contentTop + (contentHeight - iconSize) / 2, iconSize, iconSize)
    textLeft += iconSize + 4
  }
  const drawDefaultText = () => {
    ctx.save()
    if (overflow === 'clip' && (widthLimit !== undefined || heightLimit !== undefined)) {
      ctx.beginPath()
      ctx.rect(textLeft, contentTop, Math.max(0, contentLeft + contentWidth - textLeft), Math.max(0, contentHeight))
      ctx.clip()
    }
    ctx.font = spec
    ctx.textBaseline = 'middle'
    ctx.textAlign = align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'
    ctx.fillStyle = paint(ctx, style.color, localBoxX, localBoxY, boxWidth, boxHeight, colorFallback)
    const anchorTextX =
      align === 'left'
        ? textLeft
        : align === 'right'
          ? contentLeft + contentWidth
          : textLeft + (contentLeft + contentWidth - textLeft) / 2
    visibleLines.forEach((line, idx) => {
      ctx.fillText(line, anchorTextX, contentTop + lineHeight * (idx + 0.5))
    })
    ctx.restore()
  }
  const customDraw = String(style.draw || '').trim()
  if (customDraw) {
    const info = {
      text,
      lines: visibleLines,
      rect: { x: localBoxX, y: localBoxY, width: boxWidth, height: boxHeight },
      style,
      slice,
      index: slice.index,
      name: slice.name,
      value: slice.value,
      percent,
      defaultDraw: drawDefaultText,
    }
    ctx.save()
    callListFunction(customDraw, ['g', 'info', 'data', 'view'], [ctx, info, slice.raw ?? {}, { width: node.width, height: node.height, id: node.id, name: node.name }])
    ctx.restore()
  } else {
    drawDefaultText()
  }
  ctx.restore()
}

function resolveLabelLayoutOverrides(node: Node2D, config: PieConfig, layout: ReturnType<typeof resolvePieLayout>, w: number, h: number) {
  const map = new Map<number, { x: number; y: number }>()
  const code = String(config.labelLayout || '').trim()
  if (!code) return map
  const info = {
    slices: layout.slices,
    items: layout.items,
    total: layout.total,
    center: { x: layout.cx, y: layout.cy },
    rect: { x: 0, y: 0, width: w, height: h },
    params: config,
    config,
  }
  const result = callListFunction(code, ['info', 'data', 'view'], [info, node, { width: w, height: h, id: node.id, name: node.name }])
  if (!result) return map
  const list =
    Array.isArray(result)
      ? result
      : Array.isArray(asRecord(result).labels)
        ? asRecord(result).labels
        : Array.isArray(asRecord(result).positions)
          ? asRecord(result).positions
          : Array.isArray(asRecord(result).items)
            ? asRecord(result).items
            : null
  if (!Array.isArray(list)) return map
  list.forEach((entry, idx) => {
    const rec = asRecord(entry)
    const x = finiteOr(rec.x ?? rec.left, NaN)
    const y = finiteOr(rec.y ?? rec.top, NaN)
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    let index = rec.index !== undefined ? Number(rec.index) : idx
    if (rec.name !== undefined) {
      const found = layout.slices.findIndex((slice) => slice.name === String(rec.name))
      if (found >= 0) index = found
    }
    if (Number.isFinite(index)) map.set(index, { x, y })
  })
  return map
}

function drawPieLegend(
  ctx: CanvasRenderingContext2D,
  layout: ReturnType<typeof resolvePieLayout>,
  w: number,
  h: number,
  images: PieImageMap,
) {
  const legend = asRecord(layout.config.legendStyle)
  if (Object.keys(legend).length === 0) return
  if (legend.visible === false || legend.show === false) return
  const labelStyle = asRecord(legend.labelStyle)
  const iconStyle = asRecord(legend.iconStyle)
  const position = String(legend.position || legend.placement || 'bottom')
  const layoutDirection = String(legend.orientation || legend.orient || legend.layout || '')
  const vertical = position === 'left' || position === 'right' || layoutDirection === 'vertical'
  const font = parseFont(String(labelStyle.font || legend.font || '12px arial, sans-serif'))
  const spec = fontSpec(font)
  const color = String(labelStyle.color || legend.color || 'rgb(203,213,225)')
  const textGap = Math.max(0, finiteOr(legend.iconGap ?? legend.gap ?? iconStyle.gap, 6))
  const itemGap = Math.max(0, finiteOr(legend.itemGap ?? legend.gap, 10))
  const padding = Math.max(0, finiteOr(legend.padding, 8))
  const visibleItems = layout.items.filter((item) => asRecord(item.raw).legendVisible !== false)
  if (visibleItems.length === 0) return
  const entries = visibleItems.map((item) => {
    const raw = asRecord(item.raw)
    const iconRaw = String(raw.icon || legend.icon || legend.iconStyle?.icon || '')
    const image = iconRaw ? images[iconRaw] : undefined
    const iconW = Math.max(0, finiteOr(raw.iconWidth, finiteOr(iconStyle.width, 12)))
    const iconH = Math.max(0, finiteOr(raw.iconHeight, finiteOr(iconStyle.height, 12)))
    const textWidth = measureText(ctx, item.name, spec)
    return {
      item,
      raw,
      iconRaw,
      image,
      iconW,
      iconH,
      textWidth,
      width: (iconRaw && iconW > 0 ? iconW + textGap : 0) + textWidth,
      height: Math.max(font.fontSize, iconRaw && iconH > 0 ? iconH : 0),
    }
  })
  const rowGap = Math.max(0, finiteOr(legend.vGap, 6))
  const totalWidth = vertical
    ? Math.max(...entries.map((entry) => entry.width))
    : entries.reduce((sum, entry) => sum + entry.width, 0) + itemGap * Math.max(0, entries.length - 1)
  const totalHeight = vertical
    ? entries.reduce((sum, entry) => sum + entry.height, 0) + rowGap * Math.max(0, entries.length - 1)
    : Math.max(...entries.map((entry) => entry.height))
  const margin = Math.max(0, finiteOr(legend.margin, 10))
  const boxW = totalWidth + padding * 2
  const boxH = totalHeight + padding * 2
  let startX = (w - boxW) / 2
  let startY = h - margin - boxH
  if (position === 'top') startY = margin
  else if (position === 'left') {
    startX = margin
    startY = (h - boxH) / 2
  } else if (position === 'right') {
    startX = w - margin - boxW
    startY = (h - boxH) / 2
  }
  ctx.save()
  const background = String(legend.background || '')
  if (background.trim()) {
    ctx.fillStyle = paint(ctx, background, startX, startY, boxW, boxH, 'rgba(0,0,0,0)')
    traceRoundRect(ctx, startX, startY, boxW, boxH, Math.max(0, finiteOr(legend.cornerRadius, 4)))
    ctx.fill()
  }
  ctx.font = spec
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  let cursorX = startX + padding
  let cursorY = startY + padding
  for (const entry of entries) {
    const cy = cursorY + entry.height / 2
    let x = cursorX
    if (entry.iconRaw && entry.iconW > 0 && entry.iconH > 0) {
      if (entry.image && entry.image.complete && entry.image.naturalWidth > 0) {
        ctx.drawImage(entry.image, x, cy - entry.iconH / 2, entry.iconW, entry.iconH)
      } else {
        ctx.fillStyle = entry.item.color
        ctx.beginPath()
        ctx.arc(x + entry.iconW / 2, cy, Math.min(entry.iconW, entry.iconH) / 2, 0, Math.PI * 2)
        ctx.fill()
      }
      x += entry.iconW + textGap
    }
    ctx.fillStyle = paint(ctx, color, x, cy - font.fontSize / 2, entry.textWidth, font.fontSize, 'rgb(203,213,225)')
    ctx.fillText(entry.item.name, x, cy)
    if (vertical) {
      cursorY += entry.height + rowGap
    } else {
      cursorX += entry.width + itemGap
    }
  }
  ctx.restore()
}

export function drawPie(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: PieImageMap = {},
  options: { hoveredIndex?: number | null; selectedIndices?: number[]; reveal?: number } = {},
) {
  const layout = resolvePieLayout(node, options.hoveredIndex ?? null, options.selectedIndices ?? [], options.reveal ?? 1)
  const { config, slices, cx, cy, maxR } = layout
  const w = node.width
  const h = node.height
  ctx.save()
  ctx.clearRect(0, 0, w, h)

  // 背景图 / 空态 / 加载态
  const backIcon = config.backImageStyle.icon && images[config.backImageStyle.icon]
  if (backIcon && (slices.length > 0 || config.backImageStyle.isEmptyVisible)) {
    const bw = finiteOr(config.backImageStyle.width, 130)
    const bh = finiteOr(config.backImageStyle.height, 130)
    ctx.drawImage(backIcon, cx - bw / 2 + finiteOr(config.backImageStyle.offsetX, 0), cy - bh / 2 + finiteOr(config.backImageStyle.offsetY, 0), bw, bh)
  }
  if (config.showRing) {
    const outerRaw = finiteOr(config.outerRadius, 0.75)
    const innerRaw = finiteOr(config.innerRadius, 0)
    const ringR = outerRaw <= 1 ? outerRaw * maxR : outerRaw
    const innerR = innerRaw <= 1 ? innerRaw * maxR : innerRaw
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0, ringR), 0, Math.PI * 2)
    ctx.arc(cx, cy, Math.max(0, innerR), 0, Math.PI * 2, true)
    ctx.fillStyle = paint(ctx, config.ringBackground, cx - ringR, cy - ringR, ringR * 2, ringR * 2, 'rgba(148,163,184,0.14)')
    ctx.fill('evenodd')
    ctx.restore()
  }
  if (slices.length === 0) {
    const emptyImage = images[String(config.emptyStyle.image || '')]
    if (emptyImage) {
      const ew = finiteOr(config.emptyStyle.width, 130)
      const eh = finiteOr(config.emptyStyle.height, 135)
      ctx.drawImage(emptyImage, cx - ew / 2 + finiteOr(config.emptyStyle.offsetX, 0), cy - eh / 2 + finiteOr(config.emptyStyle.offsetY, 0), ew, eh)
    }
    if (String(config.emptyStyle.label || '')) {
      ctx.fillStyle = '#94a3b8'
      ctx.font = '12px arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(String(config.emptyStyle.label), cx, cy + finiteOr(config.emptyStyle.height, 135) / 2 + 8)
    }
    drawPieLegend(ctx, layout, w, h, images)
    ctx.restore()
    return
  }

  const itemStyle = config.itemStyle
  const labelOverrides = resolveLabelLayoutOverrides(node, config, layout, w, h)
  const hasHover = options.hoveredIndex !== undefined && options.hoveredIndex !== null

  const outerJobs: Array<{ index: number; dir: number; y: number; height: number }> = []
  if (config.avoidLabelOverlap) {
    for (const slice of slices) {
      if (slice.span <= 0) continue
      const sliceOuter = { ...config.outerLabelStyle, ...asRecord(slice.raw?.outerLabelStyle) }
      if (!sliceOuter.visible || slice.span < Number(config.minShowLabelAngle || 0)) continue
      const override = labelOverrides.get(slice.index)
      if (override) continue
      const midRad = (slice.midAngle * Math.PI) / 180
      const offset = slice.scale + slice.offset
      const sx = cx + Math.cos(midRad) * offset
      const sy = cy + Math.sin(midRad) * offset
      const dir = Math.cos(midRad) >= 0 ? 1 : -1
      const p0 = { x: sx + Math.cos(midRad) * (slice.outerR + 4), y: sy + Math.sin(midRad) * (slice.outerR + 4) }
      const l1 = finiteOr(config.labelLineStyle.length1, 15)
      const l2 = finiteOr(config.labelLineStyle.length2, 15)
      const p2 = { x: p0.x + dir * (l1 + l2), y: p0.y }
      const font = parseFont(String(sliceOuter.font || '14px arial, sans-serif'))
      outerJobs.push({ index: slice.index, dir, y: p2.y + finiteOr(sliceOuter.tangentialOffset, 0), height: font.fontSize * 1.2 + 4 })
    }
    for (const dir of [-1, 1]) {
      const list = outerJobs.filter((job) => job.dir === dir).sort((a, b) => a.y - b.y)
      let prevBottom = -Infinity
      for (const job of list) {
        let y = job.y
        if (y - job.height / 2 < prevBottom + 2) y = prevBottom + 2 + job.height / 2
        y = clamp(y, job.height / 2, h - job.height / 2)
        job.y = y
        prevBottom = y + job.height / 2
      }
    }
  }
  const outerYByIndex = new Map(outerJobs.map((job) => [job.index, job.y]))

  slices.forEach((slice) => {
    if (slice.span <= 0) return
    const midRad = (slice.midAngle * Math.PI) / 180
    const offset = slice.scale + slice.offset
    const ox = Math.cos(midRad) * offset
    const oy = Math.sin(midRad) * offset
    const sx = cx + ox
    const sy = cy + oy
    const sliceItemStyle = { ...itemStyle, ...asRecord(slice.raw?.itemStyle) }
    const sliceInner = { ...config.innerLabelStyle, ...asRecord(slice.raw?.innerLabelStyle) }
    const sliceOuter = { ...config.outerLabelStyle, ...asRecord(slice.raw?.outerLabelStyle) }
    const sliceLabelLine = { ...config.labelLineStyle, ...asRecord(slice.raw?.labelLineStyle) }
    const sliceHover = { ...config.hoverStyle, ...asRecord(slice.raw?.hoverStyle) }
    const innerCorner = Math.max(0, finiteOr(sliceItemStyle.innerCornerRadius, 0))
    const outerCorner = Math.max(0, finiteOr(sliceItemStyle.outerCornerRadius, 0))

    ctx.save()
    const blurOpacity = finiteOr(sliceHover.blurOpacity, 0.5)
    ctx.globalAlpha = hasHover && !slice.isHovered && !slice.isSelected ? clamp(blurOpacity, 0, 1) : 1
    if (sliceItemStyle.shadowColor && (finiteOr(sliceItemStyle.shadowBlur, 0) > 0 || finiteOr(sliceItemStyle.shadowOffsetX, 0) !== 0 || finiteOr(sliceItemStyle.shadowOffsetY, 0) !== 0)) {
      ctx.shadowColor = String(sliceItemStyle.shadowColor)
      ctx.shadowBlur = Math.max(0, finiteOr(sliceItemStyle.shadowBlur, 0))
      ctx.shadowOffsetX = finiteOr(sliceItemStyle.shadowOffsetX, 0)
      ctx.shadowOffsetY = finiteOr(sliceItemStyle.shadowOffsetY, 0)
    }
    traceSlicePath(ctx, sx, sy, slice, innerCorner, outerCorner)
    const fill = sliceItemStyle.gradientFromCenter
      ? (() => {
          const g = ctx.createRadialGradient(sx, sy, slice.innerR, sx, sy, slice.outerR)
          g.addColorStop(0, slice.color)
          const endPaint = paint(ctx, sliceItemStyle.color, sx - slice.outerR, sy - slice.outerR, slice.outerR * 2, slice.outerR * 2, slice.color)
          g.addColorStop(1, typeof endPaint === 'string' ? endPaint : slice.color)
          return g
        })()
      : paint(ctx, slice.color, sx - slice.outerR, sy - slice.outerR, slice.outerR * 2, slice.outerR * 2, '#38bdf8')
    ctx.fillStyle = fill
    ctx.fill()
    const borderWidth = Math.max(0, finiteOr(sliceItemStyle.borderWidth, 0))
    if (borderWidth > 0 && (sliceItemStyle.innerBorderVisible !== false || slice.innerR === 0)) {
      traceSlicePath(ctx, sx, sy, slice, innerCorner, outerCorner)
      ctx.lineWidth = borderWidth
      ctx.strokeStyle = paint(ctx, sliceItemStyle.borderColor || slice.borderColor, sx - slice.outerR, sy - slice.outerR, slice.outerR * 2, slice.outerR * 2, slice.borderColor)
      ctx.setLineDash(normalizeDash(sliceItemStyle.borderPattern))
      ctx.lineDashOffset = finiteOr(sliceItemStyle.borderDashOffset, 0)
      ctx.lineCap = sliceItemStyle.borderCap === 'square' ? 'square' : sliceItemStyle.borderCap === 'round' ? 'round' : 'butt'
      ctx.lineJoin = sliceItemStyle.borderJoin === 'bevel' ? 'bevel' : sliceItemStyle.borderJoin === 'miter' ? 'miter' : 'round'
      ctx.stroke()
    }
    const splitBorderImage = sliceItemStyle.splitBorderImage && images[String(sliceItemStyle.splitBorderImage)]
    const splitBorderWidth = Math.max(0, finiteOr(sliceItemStyle.splitBorderImageWidth, 0))
    if (splitBorderImage && splitBorderWidth > 0) {
      const pattern = ctx.createPattern(splitBorderImage, 'repeat')
      if (pattern) {
        ctx.save()
        traceSlicePath(ctx, sx, sy, slice, innerCorner, outerCorner)
        ctx.strokeStyle = pattern
        ctx.lineWidth = splitBorderWidth
        ctx.setLineDash([])
        ctx.lineCap = sliceItemStyle.borderCap === 'square' ? 'square' : sliceItemStyle.borderCap === 'round' ? 'round' : 'butt'
        ctx.lineJoin = sliceItemStyle.borderJoin === 'bevel' ? 'bevel' : sliceItemStyle.borderJoin === 'miter' ? 'miter' : 'round'
        ctx.stroke()
        ctx.restore()
      }
    }
    const sliceDraw = String(sliceItemStyle.draw || '').trim()
    if (sliceDraw) {
      const percent = slice.share * 100
      const info = {
        slice,
        index: slice.index,
        name: slice.name,
        value: slice.value,
        percent,
        center: { x: sx, y: sy },
        innerRadius: slice.innerR,
        outerRadius: slice.outerR,
        startAngle: slice.startAngle,
        endAngle: slice.endAngle,
        style: sliceItemStyle,
        params: config,
        defaultDraw: () => {
          traceSlicePath(ctx, sx, sy, slice, innerCorner, outerCorner)
          ctx.fillStyle = fill
          ctx.fill()
        },
      }
      callListFunction(sliceDraw, ['g', 'info', 'data', 'view'], [ctx, info, slice.raw ?? {}, { width: node.width, height: node.height, id: node.id, name: node.name }])
    }
    ctx.restore()

    const percent = slice.share * 100
    const override = labelOverrides.get(slice.index)
    // 内部标签
    if (sliceInner.visible && slice.span >= Number(config.minShowLabelAngle || 0)) {
      const text = formatLabel(node, slice.name, slice.value, percent, sliceInner)
      const pos = String(sliceInner.position || 'inside')
      let lx: number
      let ly: number
      if (override) {
        lx = override.x
        ly = override.y
      } else if (pos === 'center') {
        lx = cx
        ly = cy
      } else {
        const labelR = pos === 'tangential' ? slice.outerR - 12 : (slice.innerR + slice.outerR) / 2
        lx = sx + Math.cos(midRad) * labelR
        ly = sy + Math.sin(midRad) * labelR
      }
      const tangentialOffset = finiteOr(sliceInner.tangentialOffset, 0)
      if (tangentialOffset !== 0) {
        lx += -Math.sin(midRad) * tangentialOffset
        ly += Math.cos(midRad) * tangentialOffset
      }
      let rotation = ((finiteOr(sliceInner.rotate, 0)) * Math.PI) / 180
      if (sliceInner.rotateType === 'radial') rotation += midRad + Math.PI / 2
      else if (sliceInner.rotateType === 'tangential') rotation += midRad
      drawPieLabelBlock({
        ctx,
        node,
        style: sliceInner,
        text,
        anchorX: lx,
        anchorY: ly,
        align: 'center',
        rotation,
        colorFallback: 'rgb(255,255,255)',
        images,
        slice,
        percent,
        containerWidth: w,
      })
    }
    // 外部标签 + 引导线
    if (sliceOuter.visible && slice.span >= Number(config.minShowLabelAngle || 0)) {
      const text = formatLabel(node, slice.name, slice.value, percent, sliceOuter)
      const dir = Math.cos(midRad) >= 0 ? 1 : -1
      const p0 = { x: sx + Math.cos(midRad) * (slice.outerR + 4), y: sy + Math.sin(midRad) * (slice.outerR + 4) }
      const l1 = finiteOr(sliceLabelLine.length1, 15)
      const l2 = finiteOr(sliceLabelLine.length2, 15)
      const p1 = { x: p0.x + dir * l1, y: p0.y }
      const p2 = { x: p1.x + dir * l2, y: p1.y }
      if (sliceLabelLine.visible) {
        ctx.save()
        ctx.strokeStyle = paint(ctx, sliceLabelLine.color, p0.x, p0.y, Math.max(1, Math.abs(p2.x - p0.x)), Math.max(1, Math.abs(p2.y - p0.y)), 'rgba(148,163,184,0.55)')
        ctx.lineWidth = Math.max(0, finiteOr(sliceLabelLine.width, 1))
        ctx.lineCap = sliceLabelLine.cap === 'butt' ? 'butt' : sliceLabelLine.cap === 'square' ? 'square' : 'round'
        ctx.lineJoin = sliceLabelLine.join === 'bevel' ? 'bevel' : sliceLabelLine.join === 'miter' ? 'miter' : 'round'
        if (Array.isArray(sliceLabelLine.pattern)) {
          ctx.setLineDash(normalizeDash(sliceLabelLine.pattern))
          ctx.lineDashOffset = finiteOr(sliceLabelLine.dashOffset, 0)
        }
        ctx.beginPath()
        ctx.moveTo(p0.x, p0.y)
        if (sliceLabelLine.smooth) ctx.quadraticCurveTo((p0.x + p1.x) / 2, p1.y, p1.x, p1.y)
        else ctx.lineTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.stroke()
        ctx.restore()
      }
      const dist = finiteOr(sliceOuter.distanceToLabelLine, 5)
      const tangentialOffset = finiteOr(sliceOuter.tangentialOffset, 0)
      let tx = override?.x ?? p2.x + dir * dist
      let ty = override?.y ?? outerYByIndex.get(slice.index) ?? p2.y + tangentialOffset
      const alignTo = String(sliceOuter.alignTo || 'none')
      const edgeAlign = alignTo === 'edge' ? (dir > 0 ? 'right' : 'left') : null
      let rotation = ((finiteOr(sliceOuter.rotate, 0)) * Math.PI) / 180
      if (sliceOuter.rotateType === 'radial') rotation += midRad + Math.PI / 2
      else if (sliceOuter.rotateType === 'tangential') rotation += midRad
      if (sliceOuter.position === 'tangential') rotation += midRad + Math.PI / 2
      drawPieLabelBlock({
        ctx,
        node,
        style: sliceOuter,
        text,
        anchorX: tx,
        anchorY: ty,
        align: dir > 0 ? 'left' : 'right',
        rotation,
        colorFallback: 'rgb(148,163,184)',
        images,
        slice,
        percent,
        containerWidth: w,
        edgeAlign,
        edgeDistance: finiteOr(sliceOuter.edgeDistance, 0),
      })
    }
  })

  drawPieLegend(ctx, layout, w, h, images)

  if (config.loading) {
    const ls = config.loadingStyle
    ctx.save()
    ctx.fillStyle = paint(ctx, ls.background, 0, 0, w, h, 'rgba(28,37,48,0.80)')
    ctx.fillRect(0, 0, w, h)
    const loadingImage = images[String(ls.image || '')]
    const lw = finiteOr(ls.width, 64)
    const lh = finiteOr(ls.height, 64)
    const lx = w / 2 - lw / 2 + finiteOr(ls.offsetX, 0)
    const ly = h / 2 - lh / 2 + finiteOr(ls.offsetY, 0)
    if (loadingImage) {
      ctx.drawImage(loadingImage, lx, ly, lw, lh)
    } else if (!ls.image || String(ls.image) === 'drawing.loading') {
      const cx2 = lx + lw / 2
      const cy2 = ly + lh / 2
      const rr = Math.min(lw, lh) * 0.34
      ctx.save()
      ctx.lineWidth = Math.max(2, rr * 0.22)
      ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(91,181,249,0.18)'
      ctx.beginPath()
      ctx.arc(cx2, cy2, rr, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = '#5bb5f9'
      ctx.beginPath()
      ctx.arc(cx2, cy2, rr, -Math.PI / 2, Math.PI / 6)
      ctx.stroke()
      ctx.globalAlpha = 0.6
      ctx.beginPath()
      ctx.arc(cx2, cy2, rr, Math.PI / 6, Math.PI * 5 / 6)
      ctx.stroke()
      ctx.globalAlpha = 0.35
      ctx.beginPath()
      ctx.arc(cx2, cy2, rr, Math.PI * 5 / 6, Math.PI * 3 / 2)
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
}

export function drawPieForNode(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: PieImageMap = {},
  options: { hoveredIndex?: number | null; selectedIndices?: number[]; reveal?: number } = {},
) {
  drawPie(ctx, node, images, options)
}
