import type { Node2D } from '@twin-studio/schema'
import type { CirclePackConfig, CirclePackItemData, CirclePackLayout } from './circlePackStyle'
import { getCirclePackBorderColor, getCirclePackColor, getCirclePackLabel, DEFAULT_CIRCLE_PACK_LABEL_STYLE } from './circlePackStyle'
import { callListFunction } from './listStyle'

export type CirclePackImageMap = Record<string, HTMLImageElement | null>

export function collectCirclePackImageUrls(config: CirclePackConfig): string[] {
  const urls = new Set<string>()
  const add = (value: unknown) => {
    const raw = typeof value === 'string' ? value.trim() : ''
    if (raw && (/^(https?:|data:|blob:|\/|\.\/)/i.test(raw) || raw.startsWith('drawing.'))) urls.add(raw)
  }
  add(config.toolTipImage)
  add(config.loadingStyle.image)
  add(config.emptyStyle.image)
  return Array.from(urls)
}

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}
function num(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.trim()
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw)
  if (m) {
    let c = m[1]!
    if (c.length === 3) c = c.split('').map((ch) => ch + ch).join('')
    const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16)
    return `rgba(${r},${g},${b},${alpha})`
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(raw)
  if (rgb) {
    const parts = rgb[1]!.split(',').map((s) => s.trim())
    if (parts.length >= 3) return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`
  }
  return raw
}

function parseFont(font: string): { fontSize: number; fontFamily: string; fontWeight: string; fontStyle: string } {
  const raw = (font || '14px arial, sans-serif').trim()
  let rest = raw
  let fontWeight = 'normal'
  let fontStyle = 'normal'
  if (/^italic\s+/i.test(rest)) { fontStyle = 'italic'; rest = rest.replace(/^italic\s+/i, '') }
  if (/^bold\s+/i.test(rest)) { fontWeight = 'bold'; rest = rest.replace(/^bold\s+/i, '') }
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(rest)
  return {
    fontSize: match ? Math.max(6, Number(match[1]) || 14) : 14,
    fontFamily: match ? match[2]!.trim() : rest || 'arial, sans-serif',
    fontWeight,
    fontStyle,
  }
}

function applyShadow(ctx: CanvasRenderingContext2D, style: Record<string, any>): void {
  const blur = Math.max(0, num(style.shadowBlur, 0))
  const color = String(style.shadowColor || '')
  if (blur > 0 && color.trim()) {
    ctx.shadowColor = color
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

function formatLabel(node: Node2D, item: CirclePackItemData, style: Record<string, any>): string {
  const name = getCirclePackLabel(item)
  const value = item.value
  const percent = item.percent
  const precision = Math.max(0, Math.min(10, Math.round(num(style.percentPrecision, 2))))
  const percentText = `${(percent * 100).toFixed(precision)}%`
  const apply = (template: string) => template
    .replace(/\{a\}/g, name)
    .replace(/\{b\}/g, String(value))
    .replace(/\{c\}/g, percentText)
    .replace(/\{d\}/g, percentText)
    .replace(/\{value\}/g, String(value))
    .replace(/\{percent\}/g, percentText)
    .replace(/\{name\}/g, name)
  let text = apply(String(style.formatter || '{a}'))
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [
      { name, value, percent, percentText, data: item.raw, item },
      node,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

function drawEmpty(ctx: CanvasRenderingContext2D, node: Node2D, config: CirclePackConfig, images: CirclePackImageMap): void {
  const style = config.emptyStyle
  const imageKey = String(style.image || '')
  const img = imageKey ? images[imageKey] : null
  if (img) {
    const w = Math.max(1, num(style.width, 130))
    const h = Math.max(1, num(style.height, 135))
    ctx.drawImage(img, (node.width - w) / 2, (node.height - h) / 2, w, h)
    return
  }
  ctx.save()
  ctx.fillStyle = 'rgba(148,163,184,0.85)'
  ctx.font = '14px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('空', node.width / 2, node.height / 2)
  ctx.restore()
}

function drawLoading(ctx: CanvasRenderingContext2D, node: Node2D, config: CirclePackConfig, images: CirclePackImageMap): void {
  const style = config.loadingStyle
  const w = Math.max(1, num(style.width, 64))
  const h = Math.max(1, num(style.height, 64))
  const x = (node.width - w) / 2
  const y = (node.height - h) / 2
  const background = String(style.background || '')
  ctx.save()
  if (background) {
    ctx.fillStyle = background
    ctx.fillRect(x, y, w, h)
  }
  const imageKey = String(style.image || '')
  const img = imageKey ? images[imageKey] : null
  if (img) ctx.drawImage(img, x, y, w, h)
  else {
    ctx.strokeStyle = 'rgba(148,163,184,0.9)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.28, 0.2, Math.PI * 1.7)
    ctx.stroke()
  }
  ctx.restore()
}

function drawTitle(ctx: CanvasRenderingContext2D, node: Node2D, config: CirclePackConfig): void {
  const title = String(config.title || node.text || '').trim()
  if (!title) return
  const style = { ...DEFAULT_CIRCLE_PACK_LABEL_STYLE, ...config.labelStyle }
  const align = String(style.titleAlign || 'left')
  const lineHeight = Math.max(0, num(style.titleLineHeight, 60))
  const font = parseFont(String(style.titleFont || '24px sans-serif'))
  ctx.save()
  ctx.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize}px ${font.fontFamily}`
  ctx.fillStyle = String(style.titleColor || 'rgb(255,255,255)')
  ctx.textBaseline = 'middle'
  ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
  const gap = Math.max(0, num(style.titleGap, 0))
  const x = align === 'center' ? node.width / 2 : align === 'right' ? node.width - gap : gap
  ctx.fillText(title, x, lineHeight / 2)
  ctx.restore()
}

export function drawCirclePack(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: CirclePackLayout,
  config: CirclePackConfig,
  images: CirclePackImageMap,
  options: { progress?: number; hovered?: CirclePackItemData | null } = {},
): void {
  const progress = Math.max(0, Math.min(1, options.progress ?? 1))
  if (config.loading) { drawLoading(ctx, node, config, images); return }
  if (layout.flat.length === 0) { drawEmpty(ctx, node, config, images); return }
  drawTitle(ctx, node, config)
  const itemStyle = config.itemStyle
  for (const item of layout.flat) {
    if (item.r <= 0.1) continue
    const style = { ...itemStyle, ...asRecord(item.raw.itemStyle) }
    const radius = Math.max(0.1, item.r * (0.25 + 0.75 * progress))
    const color = String(style.color || getCirclePackColor(config, item))
    const borderColor = getCirclePackBorderColor(config, item)
    const borderWidth = Math.max(0, num(style.borderWidth, 0))
    ctx.save()
    applyShadow(ctx, style)
    ctx.beginPath()
    ctx.arc(item.x, item.y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    if (borderWidth > 0) {
      ctx.strokeStyle = String(style.borderColor || borderColor)
      ctx.lineWidth = borderWidth
      const dash = Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => Math.max(0, num(v, 0))) : []
      ctx.setLineDash(dash)
      ctx.lineDashOffset = num(style.borderDashOffset, 0)
      ctx.lineCap = (String(style.borderCap || 'butt') as CanvasLineCap)
      ctx.lineJoin = (String(style.borderJoin || 'miter') as CanvasLineJoin)
      ctx.stroke()
      ctx.setLineDash([])
    }
    clearShadow(ctx)
    const draw = String(style.draw || '').trim()
    if (draw) {
      callListFunction(draw, ['g', 'info', 'data', 'view'], [ctx, { data: item.raw, value: item.value, percent: item.percent, rect: { x: item.x - radius, y: item.y - radius, width: radius * 2, height: radius * 2 }, circle: { x: item.x, y: item.y, r: radius } }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    }
    ctx.restore()
  }
  for (let i = layout.flat.length - 1; i >= 0; i -= 1) {
    const item = layout.flat[i]!
    const label = { ...config.labelStyle, ...asRecord(item.raw.labelStyle) }
    if (!label.visible || item.r <= 1) continue
    if (num(label.borderWidth, 0) > 0 && label.borderColor) {
      // text border is handled using strokeText below
    }
    const font = parseFont(String(label.font || '14px arial, sans-serif'))
    const text = formatLabel(node, item, label)
    if (!text) continue
    const color = String(label.color || getCirclePackColor(config, item))
    ctx.save()
    ctx.beginPath()
    ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2)
    ctx.clip()
    if (num(label.shadowBlur, 0) > 0 && label.shadowColor) {
      applyShadow(ctx, label)
    }
    ctx.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize}px ${font.fontFamily}`
    ctx.fillStyle = color
    const align = String(label.align || 'center')
    const vAlign = String(label.vAlign || 'middle')
    ctx.textAlign = align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'
    ctx.textBaseline = 'middle'
    const tx = align === 'left' ? item.x - item.r + 4 : align === 'right' ? item.x + item.r - 4 : item.x
    const lines = text.split('\n')
    const lineHeight = Math.max(1, num(label.lineHeight, 0) > 0 ? num(label.lineHeight, 0) : font.fontSize * 1.2)
    const totalH = lines.length * lineHeight
    const blockTop = vAlign === 'top' ? item.y - item.r + 4 : vAlign === 'bottom' ? item.y + item.r - 4 - totalH : item.y - totalH / 2
    const borderWidth = Math.max(0, num(label.borderWidth, 0))
    const borderColor = String(label.borderColor || '')
    if (borderWidth > 0 && borderColor) {
      ctx.strokeStyle = borderColor
      ctx.lineWidth = borderWidth
      ctx.lineJoin = 'round'
      ctx.setLineDash(Array.isArray(label.borderPattern) ? label.borderPattern.map((v: unknown) => Math.max(0, num(v, 0))) : [])
      ctx.lineDashOffset = num(label.borderDashOffset, 0)
    }
    lines.forEach((line, idx) => {
      const ly = blockTop + lineHeight * (idx + 0.5)
      if (borderWidth > 0 && borderColor) ctx.strokeText(line, tx, ly)
      ctx.fillText(line, tx, ly)
    })
    ctx.restore()
  }
}

export function getCirclePackTooltipText(node: Node2D, item: CirclePackItemData, config: CirclePackConfig): string {
  let info: Record<string, unknown> = { name: getCirclePackLabel(item), value: item.value, percent: item.percent, data: item.raw }
  if (config.getToolTipAttr.trim()) {
    const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (attr && typeof attr === 'object' && !Array.isArray(attr)) info = { ...info, ...(attr as Record<string, unknown>) }
    else if (typeof attr === 'string' && attr.trim()) info = { ...info, text: attr }
  }
  const precision = Math.max(0, Math.min(10, Math.round(num(config.labelStyle.percentPrecision, 2))))
  const percentText = `${(item.percent * 100).toFixed(precision)}%`
  const template = String(config.toolTipFormatter || '').trim() || '{a}: {b}'
  let text = template
    .replace(/\{a\}/g, getCirclePackLabel(item))
    .replace(/\{b\}/g, String(item.value))
    .replace(/\{c\}/g, percentText)
    .replace(/\{d\}/g, percentText)
  if (typeof info.text === 'string' && info.text) text = info.text
  if (config.getToolTipFormatter.trim()) {
    const custom = callListFunction(config.getToolTipFormatter, ['info', 'data', 'view'], [info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

export function getCirclePackHoverColor(color: string): string {
  return hexToRgba(color, 0.85)
}
