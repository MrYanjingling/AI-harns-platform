import type { Node2D } from '@twin-studio/schema'
import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  resolveRingConfig,
  resolveRingLayout,
  type RingConfig,
  type RingLayer,
} from './ringStyle'

export type RingImageMap = Record<string, HTMLImageElement | null>

export function collectRingImageUrls(config: RingConfig): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => {
    if (typeof v === 'string' && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim())
  }
  add(config.loadingStyle.image)
  add(config.toolTipImage)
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

function formatText(node: Node2D, raw: string, value: number, name: string, style: Record<string, any>, config: RingConfig): string {
  let text = raw
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [
      { text: raw, name, value, maxValue: config.maxValue, data: { name, value } },
      { name, value },
      { width: node.width, height: node.height },
    ])
    if (custom !== undefined && custom !== null) return String(custom)
  }
  const template = String(style.formatter || '')
  if (template.trim()) {
    text = template.replace(/\{a\}/g, raw).replace(/\{b\}/g, String(value)).replace(/\{value\}/g, String(value))
  }
  return text
}

function point(cx: number, cy: number, r: number, angle: number) {
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r }
}

function traceArcSector(
  ctx: CanvasRenderingContext2D,
  layer: RingLayer,
  startAngle: number,
  endAngle: number,
  innerCornerRadius: number,
  outerCornerRadius: number,
): void {
  const { cx, cy, r0, r, clockwise } = layer
  const sweep = Math.abs(endAngle - startAngle)
  const dir = clockwise ? 1 : -1
  if (sweep <= 0.0001) return
  if (sweep >= Math.PI * 2 - 0.0001) {
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2, false)
    if (r0 > 0.01) ctx.arc(cx, cy, r0, Math.PI * 2, 0, true)
    ctx.closePath()
    return
  }
  const thickness = Math.max(0, r - r0)
  const oc = Math.max(0, Math.min(outerCornerRadius, thickness / 2))
  const ic = Math.max(0, Math.min(innerCornerRadius, r0 > 0.01 ? Math.min(thickness / 2, r0) : 0))
  const oa = r > 0 ? oc / r : 0
  const ia = r0 > 0 ? ic / r0 : 0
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
  const outerCornerEnd = point(cx, cy, r, endAngle)
  const innerEnd = point(cx, cy, r0, endAngle - dir * ia)
  const innerCornerStart = point(cx, cy, r0, startAngle)
  ctx.moveTo(outerStart.x, outerStart.y)
  ctx.arc(cx, cy, r, aStart, aEnd, dir < 0)
  ctx.quadraticCurveTo(outerCornerEnd.x, outerCornerEnd.y, innerEnd.x, innerEnd.y)
  const iStart = endAngle - dir * ia
  const iEnd = startAngle + dir * ia
  ctx.arc(cx, cy, r0, iStart, iEnd, dir > 0)
  ctx.quadraticCurveTo(innerCornerStart.x, innerCornerStart.y, outerStart.x, outerStart.y)
  ctx.lineJoin = 'round'
  ctx.closePath()
}

function traceOuterOnly(
  ctx: CanvasRenderingContext2D,
  layer: RingLayer,
  startAngle: number,
  endAngle: number,
  outerCornerRadius: number,
): void {
  const { cx, cy, r, clockwise } = layer
  const sweep = Math.abs(endAngle - startAngle)
  if (sweep <= 0.0001) return
  if (sweep >= Math.PI * 2 - 0.0001) {
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2, false)
    return
  }
  const dir = clockwise ? 1 : -1
  const oc = Math.max(0, Math.min(outerCornerRadius, Math.max(0, r - layer.r0) / 2))
  const oa = r > 0 ? oc / r : 0
  ctx.beginPath()
  ctx.arc(cx, cy, r, startAngle + dir * oa, endAngle - dir * oa, dir < 0)
}

function ringPaint(
  ctx: CanvasRenderingContext2D,
  layer: RingLayer,
  config: RingConfig,
  style: Record<string, any>,
  colorFallback: string,
): string | CanvasGradient {
  const colorRaw = String(style.color || layer.color || colorFallback)
  const bbox = { x: layer.cx - layer.r, y: layer.cy - layer.r, w: layer.r * 2, h: layer.r * 2 }
  if (style.gradientFromCenter) {
    const parsed = parsePaint(colorRaw, colorFallback)
    const grad = ctx.createRadialGradient(layer.cx, layer.cy, Math.max(0, layer.r0), layer.cx, layer.cy, Math.max(1, layer.r))
    if (parsed.type !== 'color') {
      for (const stop of parsed.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
      return grad
    }
    const rgb = /^rgba?\(([^)]+)\)$/i.exec(colorRaw)
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colorRaw)
    let transparent = 'rgba(255,255,255,0)'
    if (rgb) {
      const [r, g, b] = rgb[1]!.split(',').map((v) => Number(v.trim()))
      if ([r, g, b].every((v) => Number.isFinite(v))) transparent = `rgba(${r},${g},${b},0)`
    } else if (hex) {
      const h = hex[1]!.length === 3 ? hex[1]!.split('').map((c) => c + c).join('') : hex[1]!
      transparent = `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},0)`
    }
    grad.addColorStop(0, colorRaw)
    grad.addColorStop(1, transparent)
    return grad
  }
  return canvasPaint(ctx, colorRaw, bbox.x, bbox.y, bbox.w, bbox.h, config.colors[0] || '#38bdf8')
}

function applyShadow(ctx: CanvasRenderingContext2D, style: Record<string, any>): void {
  const blur = Math.max(0, Number(style.shadowBlur) || 0)
  if (blur > 0 && String(style.shadowColor || '').trim()) {
    ctx.shadowColor = String(style.shadowColor)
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

function drawRingLabel(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layer: RingLayer,
  style: Record<string, any>,
  text: string,
  anchor: { x: number; y: number },
  rotate: number,
): void {
  if (!style.visible) return
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const rawPad = Array.isArray(style.padding) ? style.padding.map(Number) : [0, 0, 0, 0]
  const pt = rawPad[0] ?? 0, pr = rawPad[1] ?? 0, pb = rawPad[2] ?? 0, pl = rawPad[3] ?? 0
  const lineH = Number(style.lineHeight) > 0 ? Number(style.lineHeight) : Math.max(1, font.fontSize * 1.2)
  const hasW = Number(style.width) > 0
  const hasH = Number(style.height) > 0
  const contentLimit = hasW ? Math.max(0, Number(style.width) - pl - pr) : Number.POSITIVE_INFINITY
  const overflow = String(style.overflow || 'clip')
  const ellipsis = String(style.ellipsis || '...')
  ctx.save()
  ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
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
      if (current && ctx.measureText(current + word).width > maxW) { out.push(current.trimEnd()); current = word.trimStart() }
      else current += word
    }
    if (current) out.push(current.trimEnd())
    return out.length > 0 ? out : ['']
  }
  const rawLines = String(text).split('\n')
  let lines = rawLines
  if (Number.isFinite(contentLimit)) {
    if (overflow === 'break') lines = rawLines.flatMap((line) => wrapByChar(line, contentLimit))
    else if (overflow === 'breakWord') lines = rawLines.flatMap((line) => wrapByWord(line, contentLimit))
    else if (overflow === 'ellipsis') lines = rawLines.map((line) => fitEllipsis(line, contentLimit))
  }
  const contentW = Math.max(0, ...lines.map((line) => ctx.measureText(line).width))
  const contentH = lines.length * lineH
  const boxW = hasW ? Number(style.width) : contentW + pl + pr
  const boxH = hasH ? Number(style.height) : contentH + pt + pb
  const x = anchor.x + Number(style.offsetX || 0)
  const y = anchor.y + Number(style.offsetY || 0)
  const boxX = x - boxW / 2
  const boxY = y - boxH / 2
  ctx.translate(x, y)
  if (rotate) ctx.rotate(rotate)
  ctx.translate(-x, -y)
  clearShadow(ctx)
  if (style.shadowColor && Number(style.shadowBlur) > 0) {
    ctx.shadowColor = String(style.shadowColor)
    ctx.shadowBlur = Number(style.shadowBlur) || 0
    ctx.shadowOffsetX = Number(style.shadowOffsetX) || 0
    ctx.shadowOffsetY = Number(style.shadowOffsetY) || 0
  }
  if (String(style.background || '').trim()) {
    ctx.save()
    clearShadow(ctx)
    ctx.fillStyle = canvasPaint(ctx, style.background, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
    const radius = Math.max(0, Number(style.cornerRadius) || 0)
    ctx.beginPath()
    if (radius > 0 && typeof (ctx as any).roundRect === 'function') (ctx as any).roundRect(boxX, boxY, boxW, boxH, radius)
    else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.fill()
    ctx.restore()
  }
  if (Number(style.borderWidth) > 0 && String(style.borderColor || '').trim()) {
    ctx.save()
    clearShadow(ctx)
    ctx.lineWidth = Number(style.borderWidth) || 0
    ctx.strokeStyle = String(style.borderColor)
    ctx.setLineDash(Array.isArray(style.borderPattern) ? style.borderPattern.map(Number) : [])
    ctx.lineDashOffset = Number(style.borderDashOffset) || 0
    const radius = Math.max(0, Number(style.cornerRadius) || 0)
    ctx.beginPath()
    if (radius > 0 && typeof (ctx as any).roundRect === 'function') (ctx as any).roundRect(boxX, boxY, boxW, boxH, radius)
    else ctx.rect(boxX, boxY, boxW, boxH)
    ctx.stroke()
    ctx.restore()
  }
  const customDraw = String(style.draw || '').trim()
  if (customDraw) {
    callListFunction(customDraw, ['g', 'info', 'data', 'view'], [
      ctx,
      {
        text, lines,
        rect: { x: boxX, y: boxY, width: boxW, height: boxH },
        labelRect: { x: boxX, y: boxY, width: boxW, height: boxH },
        data: layer,
        style,
        params: { config: node.widgetConfig?.ringConfig ?? {} },
        defaultDraw: () => undefined,
      },
      node,
      { width: node.width, height: node.height },
    ])
    ctx.restore()
    return
  }
  const richMap = new Map<string, Record<string, unknown>>()
  if (Array.isArray(style.rich)) {
    for (const entry of style.rich) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as Record<string, unknown>
        if (typeof rec.styleName === 'string' && rec.styleName.trim()) richMap.set(rec.styleName, rec)
      }
    }
  }
  const textTop = boxY + pt + Math.max(0, (Math.max(0, boxH - pt - pb) - contentH) / 2)
  const centerX = boxX + pl + (hasW ? Math.max(0, boxW - pl - pr) : contentW) / 2
  ctx.textBaseline = 'middle'
  ctx.fillStyle = canvasPaint(ctx, style.color, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
  ctx.save()
  if (Number.isFinite(contentLimit) && overflow === 'clip') {
    ctx.beginPath()
    ctx.rect(centerX - contentLimit / 2, boxY + pt, contentLimit, Math.max(0, boxH - pt - pb))
    ctx.clip()
  }
  const baseFont = ctx.font
  const richRe = /\{([a-zA-Z0-9_]+)\|([^}]*)\}/g
  lines.forEach((line, index) => {
    const lineY = textTop + lineH * (index + 0.5)
    if (richMap.size > 0 && richRe.test(line)) {
      richRe.lastIndex = 0
      const parts: Array<{ text: string; style?: Record<string, unknown> }> = []
      let cursor = 0
      let match: RegExpExecArray | null
      while ((match = richRe.exec(line))) {
        if (match.index > cursor) parts.push({ text: line.slice(cursor, match.index) })
        parts.push({ text: match[2] || '', style: richMap.get(match[1]!) })
        cursor = match.index + match[0].length
      }
      if (cursor < line.length) parts.push({ text: line.slice(cursor) })
      const widths = parts.map((part) => {
        ctx.font = part.style?.font ? String(part.style.font) : baseFont
        return ctx.measureText(part.text).width
      })
      const totalW = widths.reduce((sum, v) => sum + v, 0)
      let drawX = centerX - totalW / 2
      ctx.textAlign = 'left'
      parts.forEach((part, i) => {
        ctx.font = part.style?.font ? String(part.style.font) : baseFont
        ctx.fillStyle = part.style?.color ? canvasPaint(ctx, part.style.color, drawX, lineY, widths[i] || 1, lineH, String(style.color || '#ffffff')) : canvasPaint(ctx, style.color, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
        ctx.fillText(part.text, drawX, lineY)
        drawX += widths[i] || 0
      })
    } else {
      ctx.font = baseFont
      ctx.textAlign = 'center'
      ctx.fillText(line, centerX, lineY)
    }
  })
  ctx.restore()
  ctx.restore()
}

export function drawRing(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: RingImageMap = {},
  options: { hoveredIndex?: number | null; selectedIndices?: number[]; progress?: number } = {},
): void {
  const config = resolveRingConfig(node.widgetConfig ?? {}, node)
  const layout = resolveRingLayout(node, config)
  const { layers, cx, cy, totalAngleRad, startRad } = layout
  const w = node.width
  const h = node.height
  const hoveredIndex = options.hoveredIndex ?? null
  const progress = options.progress === undefined ? 1 : Math.max(0, Math.min(1, Number(options.progress) || 0))
  ctx.save()
  ctx.clearRect(0, 0, w, h)

  const fullStart = startRad
  const fullEnd = startRad + (config.clockwise ? totalAngleRad : -totalAngleRad)
  const focusActive = Boolean(config.hoverStyle?.focus) && hoveredIndex !== null && hoveredIndex !== undefined
  const blurOpacity = Math.max(0, Math.min(1, Number(config.hoverStyle?.blurOpacity ?? 0.5)))

  // 1. 圆环背景（CDP ringBackground，逐层整圈背景轨道）
  if (config.showRing && String(config.ringBackground || '').trim()) {
    ctx.save()
    ctx.fillStyle = canvasPaint(ctx, config.ringBackground, 0, 0, w, h, 'rgba(51,153,255,0.2)')
    for (const layer of layers) {
      const style = layer.itemStyle
      traceArcSector(
        ctx,
        layer,
        fullStart,
        fullEnd,
        Number(style.innerCornerRadius) || 0,
        Number(style.outerCornerRadius) || 0,
      )
      ctx.fill('evenodd')
    }
    ctx.restore()
  }

  const drawLayer = (layer: RingLayer, alpha: number, hovered: boolean) => {
    const hoverItem = layer.hoverStyle || {}
    const hoverItemStyle = hovered && hoverItem.itemStyle && typeof hoverItem.itemStyle === 'object' ? hoverItem.itemStyle : {}
    const hoverCfgItemStyle = hovered && config.hoverStyle?.itemStyle && typeof config.hoverStyle.itemStyle === 'object' ? config.hoverStyle.itemStyle : {}
    const itemStyle = { ...layer.itemStyle, ...hoverCfgItemStyle, ...hoverItemStyle }
    const angle = layer.angle * progress
    if (angle <= 0.0001) return
    const startAngle = layer.startAngle
    const endAngle = startAngle + (layer.clockwise ? angle : -angle)
    ctx.save()
    ctx.globalAlpha = alpha
    applyShadow(ctx, itemStyle)
    ctx.beginPath()
    traceArcSector(
      ctx,
      layer,
      startAngle,
      endAngle,
      Number(itemStyle.innerCornerRadius) || 0,
      Number(itemStyle.outerCornerRadius) || 0,
    )
    ctx.fillStyle = ringPaint(ctx, layer, config, itemStyle, config.colors[layer.index % config.colors.length] || '#38bdf8')
    ctx.fill('evenodd')
    clearShadow(ctx)
    const borderWidth = Math.max(0, Number(itemStyle.borderWidth) || 0)
    if (borderWidth > 0) {
      ctx.save()
      applyShadow(ctx, itemStyle)
      ctx.lineWidth = borderWidth
      const borderColor = String(itemStyle.borderColor || layer.borderColor || config.borderColors[layer.index % config.borderColors.length] || '#ffffff')
      ctx.strokeStyle = canvasPaint(ctx, borderColor, layer.cx - layer.r, layer.cy - layer.r, layer.r * 2, layer.r * 2, '#ffffff')
      const pattern = Array.isArray(itemStyle.borderPattern) ? itemStyle.borderPattern.map(Number).filter((v: number) => v > 0) : []
      ctx.setLineDash(pattern)
      ctx.lineDashOffset = Number(itemStyle.borderDashOffset) || 0
      ctx.lineCap = itemStyle.borderCap === 'round' || itemStyle.borderCap === 'square' ? itemStyle.borderCap : 'butt'
      ctx.lineJoin = itemStyle.borderJoin === 'round' || itemStyle.borderJoin === 'bevel' ? itemStyle.borderJoin : 'miter'
      if (itemStyle.innerBorderVisible === false) {
        traceOuterOnly(ctx, layer, startAngle, endAngle, Number(itemStyle.outerCornerRadius) || 0)
      } else {
        traceArcSector(
          ctx,
          layer,
          startAngle,
          endAngle,
          Number(itemStyle.innerCornerRadius) || 0,
          Number(itemStyle.outerCornerRadius) || 0,
        )
      }
      ctx.stroke()
      ctx.restore()
    }

    // 环名称标签（位于圆弧起点）
    const labelStyleRaw = layer.labelStyle
    const hoverLabel = hovered && hoverItem.labelStyle && typeof hoverItem.labelStyle === 'object' ? hoverItem.labelStyle : {}
    const hoverCfgLabel = hovered && config.hoverStyle?.labelStyle && typeof config.hoverStyle.labelStyle === 'object' ? config.hoverStyle.labelStyle : {}
    const labelStyle = { ...labelStyleRaw, ...hoverCfgLabel, ...hoverLabel }
    if (labelStyle.visible) {
      const angleAt = startAngle
      const midR = (layer.r + layer.r0) / 2
      const anchor = point(layer.cx, layer.cy, midR, angleAt)
      const baseRot = layer.clockwise ? angleAt - Math.PI / 2 : angleAt + Math.PI / 2
      const xProject = anchor.x - layer.cx
      const rawRot = (labelStyle.rotate ? Number(labelStyle.rotate) : 0) * Math.PI / 180
      const alignFlip = xProject >= 0 ? 0 : Math.PI
      drawRingLabel(
        ctx,
        node,
        layer,
        labelStyle,
        formatText(node, layer.name, layer.value, layer.name, labelStyle, config),
        anchor,
        baseRot + rawRot + alignFlip,
      )
    }

    // 数值标签（位于圆弧终点）
    const valueStyleRaw = layer.valueLabelStyle
    if (valueStyleRaw.visible) {
      const angleAt = endAngle
      const midR = (layer.r + layer.r0) / 2
      const anchor = point(layer.cx, layer.cy, midR, angleAt)
      const baseRot = layer.clockwise ? angleAt + Math.PI / 2 : angleAt - Math.PI / 2
      const xProject = anchor.x - layer.cx
      const rawRot = (valueStyleRaw.rotate ? Number(valueStyleRaw.rotate) : 0) * Math.PI / 180
      const alignFlip = xProject >= 0 ? 0 : Math.PI
      const rawValue = String(layer.value)
      drawRingLabel(
        ctx,
        node,
        layer,
        valueStyleRaw,
        formatText(node, rawValue, layer.value, layer.name, valueStyleRaw, config),
        anchor,
        baseRot + rawRot + alignFlip,
      )
    }
    ctx.restore()
  }

  if (focusActive) {
    for (const layer of layers) {
      drawLayer(layer, layer.index === hoveredIndex ? 1 : blurOpacity, layer.index === hoveredIndex)
    }
  } else {
    for (const layer of layers) {
      drawLayer(layer, 1, layer.index === hoveredIndex)
    }
  }

  if (config.loading) {
    const ls = config.loadingStyle
    ctx.save()
    ctx.fillStyle = canvasPaint(ctx, ls.background, 0, 0, w, h, 'rgba(28,37,48,0.80)')
    ctx.fillRect(0, 0, w, h)
    const imageKey = String(ls.image || '')
    const image = images[imageKey]
    const lw = Math.max(1, Number(ls.width) || 64)
    const lh = Math.max(1, Number(ls.height) || 64)
    const lx = w / 2 - lw / 2 + (Number(ls.offsetX) || 0)
    const ly = h / 2 - lh / 2 + (Number(ls.offsetY) || 0)
    if (image) {
      ctx.drawImage(image, lx, ly, lw, lh)
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = Math.max(2, Math.min(lw, lh) * 0.08)
      ctx.beginPath()
      ctx.arc(w / 2 + (Number(ls.offsetX) || 0), h / 2 + (Number(ls.offsetY) || 0), Math.max(6, Math.min(lw, lh) * 0.3), 0, Math.PI * 1.4)
      ctx.stroke()
    }
    ctx.restore()
  }

  if (config.draw.trim()) {
    const info = {
      rect: { x: 0, y: 0, width: w, height: h },
      center: { x: cx, y: cy },
      innerRadius: layout.innerR,
      outerRadius: layout.outerR,
      startAngle: config.startAngle,
      totalAngle: config.totalAngle,
      maxValue: config.maxValue,
      datas: layers.map((layer) => ({
        data: {
          name: layer.name,
          displayName: layer.name,
          value: layer.value,
          maxValue: layer.maxValue,
        },
        name: layer.name,
        value: layer.value,
        maxValue: layer.maxValue,
        layout: {
          angle: layer.angle * progress,
          startAngle: layer.startAngle,
          endAngle: layer.startAngle + (layer.clockwise ? layer.angle * progress : -layer.angle * progress),
          clockwise: layer.clockwise,
          cx: layer.cx,
          cy: layer.cy,
          r0: layer.r0,
          r: layer.r,
        },
      })),
      params: config,
      defaultDraw: () => undefined,
    }
    callListFunction(config.draw, ['g', 'info', 'data', 'view'], [ctx, info, node, { width: w, height: h, id: node.id, name: node.name }])
  }
  ctx.restore()
}
