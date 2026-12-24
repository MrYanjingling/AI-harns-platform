import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import { resolvePie3DLayout, type Pie3DConfig, type Pie3DRecord } from './pie3dStyle'
import type { Node2D } from '@twin-studio/schema'

export type Pie3DImageMap = Record<string, HTMLImageElement | null>

export function collectPie3DImageUrls(config: Pie3DConfig): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => { if (typeof v === 'string' && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim()) }
  add(config.backImageStyle.icon); add(config.loadingStyle.image); add(config.toolTipImage); add(config.emptyStyle.image)
  add(config.innerLabelStyle.icon); add(config.outerLabelStyle.icon)
  const legend = config.legendStyle ?? {}
  add((legend as Pie3DRecord).iconStyle?.icon)
  add((legend as Pie3DRecord).itemStyle?.backgroundImage)
  add((legend as Pie3DRecord).toolTipImage)
  return Array.from(urls)
}

function asRecord(v: unknown): Pie3DRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Pie3DRecord) : {}
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}
function precisionOf(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 2
}
function parseFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '14px arial, sans-serif').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return { fontSize: match ? Math.max(6, Number(match[1]) || 14) : 14, fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif' }
}
function parsePadding(v: unknown): [number, number, number, number] {
  if (Array.isArray(v)) {
    const p = v.map((x) => Number(x) || 0)
    if (p.length >= 4) return [p[0]!, p[1]!, p[2]!, p[3]!]
    if (p.length === 2) return [p[0]!, p[1]!, p[0]!, p[1]!]
    if (p.length === 1) return [p[0]!, p[0]!, p[0]!, p[0]!]
  }
  const n = Number(v) || 0
  return [n, n, n, n]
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
    const g = ctx.createLinearGradient(cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len)
    for (const s of p.stops) g.addColorStop(Math.max(0, Math.min(1, s.position / 100)), s.color)
    return g
  }
  const g = ctx.createRadialGradient(x + (w * p.cx) / 100, y + (h * p.cy) / 100, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75)
  for (const s of p.stops) g.addColorStop(Math.max(0, Math.min(1, s.position / 100)), s.color)
  return g
}

function shadeSingle(color: string, amount: number): string {
  if (!amount) return color
  const factor = 1 - Math.max(0, Math.min(1, amount))
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i.exec(color)
  if (rgb) {
    const alpha = rgb[4] !== undefined ? Number(rgb[4]) : 1
    return `rgba(${Math.round(Number(rgb[1]) * factor)},${Math.round(Number(rgb[2]) * factor)},${Math.round(Number(rgb[3]) * factor)},${Number.isFinite(alpha) ? alpha : 1})`
  }
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())
  if (hex) {
    const h = hex[1]!.length === 3 ? hex[1]!.split('').map((c) => c + c).join('') : hex[1]!
    return `rgb(${Math.round(parseInt(h.slice(0, 2), 16) * factor)},${Math.round(parseInt(h.slice(2, 4), 16) * factor)},${Math.round(parseInt(h.slice(4, 6), 16) * factor)})`
  }
  return color
}

function shade(color: string, amount: number): string {
  if (!amount) return color
  if (/^(linear-gradient|radial-gradient)\(/i.test(color)) {
    return color.replace(/rgba?\([^)]*\)|#[0-9a-f]{3,6}/gi, (token) => shadeSingle(token, amount))
  }
  return shadeSingle(color, amount)
}

function fadeColor(color: string, alpha: number): string {
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(color)
  if (rgb) return `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${alpha})`
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())
  if (hex) {
    const h = hex[1]!.length === 3 ? hex[1]!.split('').map((c) => c + c).join('') : hex[1]!
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${alpha})`
  }
  return `rgba(255,255,255,${alpha})`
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

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  if (radius <= 0) { ctx.rect(x, y, w, h); return }
  ctx.moveTo(x + radius, y); ctx.lineTo(x + w - radius, y); ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius); ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius); ctx.quadraticCurveTo(x, y, x + radius, y); ctx.closePath()
}

function formatLabel(node: Node2D, name: string, value: number, percent: number, style: Pie3DRecord): string {
  const precision = precisionOf(style.percentPrecision)
  const pct = `${percent.toFixed(precision)}%`
  let text = String(style.formatter || '')
    ? String(style.formatter).replace(/\{a\}/g, name).replace(/\{b\}/g, String(value)).replace(/\{c\}/g, pct).replace(/\{d\}/g, pct)
    : name
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [{ name, value, percent, data: { name, value } }, { name, value }, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

function drawLabelBlock(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  text: string,
  style: Pie3DRecord,
  x: number,
  y: number,
  align: 'left' | 'right' | 'center',
  rotateRad: number,
  item: unknown,
  images: Pie3DImageMap,
  view: { width: number; height: number; id: string; name: string },
): void {
  void node
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const [pt, pr, pb, pl] = parsePadding(style.padding)
  const lineH = num(style.lineHeight, 0) > 0 ? num(style.lineHeight, 0) : font.fontSize * 1.2
  const hasW = num(style.width, 0) > 0
  const hasH = num(style.height, 0) > 0
  const icon = style.icon ? images[str(style.icon)] : undefined
  const iconW = icon ? Math.max(0, num(style.iconWidth, 16)) : 0
  const iconH = icon ? Math.max(0, num(style.iconHeight, 16)) : 0
  const iconGap = icon ? 4 : 0
  const limit = hasW ? Math.max(0, num(style.width, 0) - pl - pr - iconW - iconGap) : Number.POSITIVE_INFINITY
  const overflow = String(style.overflow || 'clip')
  const ellipsis = String(style.ellipsis || '...')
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
    const out: string[] = []; let current = ''
    for (const ch of Array.from(line)) {
      if (current && ctx.measureText(current + ch).width > maxW) { out.push(current); current = ch } else current += ch
    }
    if (current) out.push(current)
    return out.length > 0 ? out : ['']
  }
  const wrapByWord = (line: string, maxW: number) => {
    if (!Number.isFinite(maxW) || ctx.measureText(line).width <= maxW) return [line]
    const out: string[] = []; let current = ''
    for (const word of line.split(/(\s+)/)) {
      if (!word) continue
      if (current && ctx.measureText(current + word).width > maxW) { out.push(current.trimEnd()); current = word.trimStart() } else current += word
    }
    if (current) out.push(current.trimEnd())
    return out.length > 0 ? out : ['']
  }
  const rawLines = String(text).split('\n')
  let lines = rawLines
  if (Number.isFinite(limit)) {
    if (overflow === 'break') lines = rawLines.flatMap((line) => wrapByChar(line, limit))
    else if (overflow === 'breakWord') lines = rawLines.flatMap((line) => wrapByWord(line, limit))
    else if (overflow === 'ellipsis') lines = rawLines.map((line) => fitEllipsis(line, limit))
  }
  const textWidth = Math.max(0, ...lines.map((line) => ctx.measureText(line).width))
  const contentW = Number.isFinite(limit) ? Math.min(textWidth, limit) : textWidth
  const boxW = hasW ? num(style.width, 0) : contentW + iconW + iconGap + pl + pr
  const contentH = lines.length * lineH
  const boxH = hasH ? num(style.height, 0) : contentH + pt + pb
  let boxX = x
  if (align === 'right') boxX -= boxW
  else if (align === 'center') boxX -= boxW / 2
  const boxY = y - boxH / 2
  const radius = Math.max(0, num(style.cornerRadius, 0))
  ctx.save()
  ctx.translate(x, y)
  if (rotateRad) ctx.rotate(rotateRad)
  ctx.translate(-x, -y)
  if (String(style.shadowColor || '').trim() && num(style.shadowBlur, 0) > 0) {
    ctx.shadowColor = String(style.shadowColor); ctx.shadowBlur = num(style.shadowBlur, 0); ctx.shadowOffsetX = num(style.shadowOffsetX, 0); ctx.shadowOffsetY = num(style.shadowOffsetY, 0)
  }
  if (String(style.background || '').trim()) {
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0
    ctx.fillStyle = paint(ctx, style.background, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
    roundRectPath(ctx, boxX, boxY, boxW, boxH, radius); ctx.fill(); ctx.restore()
  }
  if (num(style.borderWidth, 0) > 0 && String(style.borderColor || '').trim()) {
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0
    ctx.strokeStyle = paint(ctx, style.borderColor, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
    ctx.lineWidth = num(style.borderWidth, 0)
    const pattern = Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
    ctx.setLineDash(pattern); ctx.lineDashOffset = num(style.borderDashOffset, 0)
    roundRectPath(ctx, boxX, boxY, boxW, boxH, radius); ctx.stroke(); ctx.restore()
  }
  if (icon) ctx.drawImage(icon, boxX + pl, boxY + (boxH - iconH) / 2, iconW, iconH)
  const textAreaX = boxX + pl + iconW + iconGap
  const availH = Math.max(0, boxH - pt - pb)
  const textTop = boxY + pt + Math.max(0, (availH - contentH) / 2)
  const richMap = new Map<string, Pie3DRecord>()
  if (Array.isArray(style.rich)) {
    for (const entry of style.rich) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as Pie3DRecord
        if (typeof rec.styleName === 'string' && rec.styleName.trim()) richMap.set(rec.styleName, rec)
      }
    }
  }
  const richRe = /\{([a-zA-Z0-9_]+)\|([^}]*)\}/g
  const baseFont = `${font.fontSize}px ${font.fontFamily}`
  const drawDefault = () => {
    ctx.save()
    ctx.font = baseFont
    ctx.textBaseline = 'middle'
    ctx.fillStyle = paint(ctx, style.color, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
    if (Number.isFinite(limit) && overflow === 'clip') {
      ctx.beginPath(); ctx.rect(textAreaX, boxY + pt, limit, availH); ctx.clip()
    }
    lines.forEach((line, index) => {
      const lineY = textTop + lineH * (index + 0.5)
      if (richMap.size > 0 && richRe.test(line)) {
        richRe.lastIndex = 0
        const parts: Array<{ text: string; style?: Pie3DRecord }> = []
        let cursor = 0; let match: RegExpExecArray | null
        while ((match = richRe.exec(line))) {
          if (match.index > cursor) parts.push({ text: line.slice(cursor, match.index) })
          parts.push({ text: match[2] || '', style: richMap.get(match[1]!) })
          cursor = match.index + match[0].length
        }
        if (cursor < line.length) parts.push({ text: line.slice(cursor) })
        const widths = parts.map((part) => { ctx.font = part.style?.font ? String(part.style.font) : baseFont; return ctx.measureText(part.text).width })
        const totalW = widths.reduce((a, b) => a + b, 0)
        let drawX = align === 'center' ? boxX + boxW / 2 - totalW / 2 : align === 'right' ? boxX + boxW - pr - totalW : textAreaX
        ctx.textAlign = 'left'
        parts.forEach((part, i) => {
          ctx.font = part.style?.font ? String(part.style.font) : baseFont
          ctx.fillStyle = part.style?.color ? paint(ctx, part.style.color, drawX, lineY, widths[i] || 1, lineH, String(style.color || '#fff')) : paint(ctx, style.color, boxX, boxY, boxW, boxH, 'rgb(255,255,255)')
          ctx.fillText(part.text, drawX, lineY); drawX += widths[i] || 0
        })
      } else {
        ctx.font = baseFont
        ctx.textAlign = align === 'right' ? 'right' : align === 'center' ? 'center' : 'left'
        const tx = align === 'right' ? boxX + boxW - pr : align === 'center' ? boxX + boxW / 2 : textAreaX
        ctx.fillText(line, tx, lineY)
      }
    })
    ctx.restore()
  }
  drawDefault()
  if (String(style.draw || '').trim()) {
    callListFunction(String(style.draw), ['g', 'info', 'data', 'view'], [ctx, { text, lines, rect: { x: boxX, y: boxY, width: boxW, height: boxH }, labelRect: { x: boxX, y: boxY, width: boxW, height: boxH }, style, data: item, defaultDraw: drawDefault }, item, view])
  }
  ctx.restore()
  ctx.restore()
}

export interface Pie3DLegendLayoutItem {
  index: number
  name: string
  label: string
  color: string
  visible: boolean
  raw: Pie3DRecord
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
}

export interface Pie3DLegendLayout {
  visible: boolean
  box: { x: number; y: number; width: number; height: number }
  items: Pie3DLegendLayoutItem[]
  overflowX: boolean
  overflowY: boolean
  contentWidth: number
  contentHeight: number
  padding: [number, number, number, number]
}

function measureLegendLabel(text: string, style: Pie3DRecord): { width: number; height: number; fontSize: number } {
  const font = parseFont(String(style.font || '14px arial, sans-serif'))
  const [pt, pr, pb, pl] = parsePadding(style.padding)
  const lineH = num(style.lineHeight, 0) > 0 ? num(style.lineHeight, 0) : font.fontSize * 1.2
  const lines = String(text).split('\n')
  const approxW = Math.max(font.fontSize, ...lines.map((line) => line.length * font.fontSize * 0.6))
  return {
    width: num(style.width, 0) > 0 ? num(style.width, 0) : approxW + pl + pr,
    height: num(style.height, 0) > 0 ? num(style.height, 0) : lines.length * lineH + pt + pb,
    fontSize: font.fontSize,
  }
}

export function resolvePie3DLegendLayout(
  node: Node2D,
  config: Pie3DConfig,
  slices: Array<{ index: number; name: string; value: number; share: number; visible?: boolean; legendVisible?: boolean; color?: string; topColor?: string; raw?: Pie3DRecord }>,
  images: Pie3DImageMap = {},
): Pie3DLegendLayout {
  void images
  const style = asRecord(config.legendStyle)
  const empty: Pie3DLegendLayout = { visible: false, box: { x: 0, y: 0, width: 0, height: 0 }, items: [], overflowX: false, overflowY: false, contentWidth: 0, contentHeight: 0, padding: [0, 0, 0, 0] }
  const legendSlices = slices.filter((slice) => slice.legendVisible !== false)
  if (style.visible !== true || legendSlices.length === 0) return empty
  const labelStyle = asRecord(style.labelStyle)
  const iconStyle = asRecord(style.iconStyle)
  const itemStyle = asRecord(style.itemStyle)
  const fontPx = parseFont(String(labelStyle.font || '14px arial, sans-serif')).fontSize
  const autoSize = Boolean(style.autoSize)
  const baseSize = autoSize ? 0 : Math.max(0, num(style.size, 24))
  const iconBaseW = Math.max(0, num(iconStyle.width, 0))
  const iconBaseH = Math.max(0, num(iconStyle.height, 0))
  const iconW = iconBaseW > 0 ? iconBaseW : baseSize > 0 ? baseSize : 12
  const iconH = iconBaseH > 0 ? iconBaseH : baseSize > 0 ? baseSize : 12
  const iconGap = Math.max(0, num(iconStyle.gap, 10))
  const iconOrientation = String(iconStyle.orientation || 'left')
  const itemPad = parsePadding(itemStyle.padding)
  const hGap = Math.max(0, num(style.hGap, 20))
  const vGap = Math.max(0, num(style.vGap, 5))
  const legendPad = parsePadding(style.padding)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const entries: Array<{ slice: typeof slices[number]; label: string; labelW: number; labelH: number; itemW: number; itemH: number; iconW: number; iconH: number; fontSize: number }> = []
  for (const slice of legendSlices) {
    const raw = asRecord(slice.raw)
    const precision = precisionOf(labelStyle.percentPrecision)
    const pct = `${(slice.share * 100).toFixed(precision)}%`
    let label = String(labelStyle.formatter || '')
      ? String(labelStyle.formatter).replace(/\{a\}/g, slice.name).replace(/\{b\}/g, String(slice.value)).replace(/\{c\}/g, pct).replace(/\{d\}/g, pct)
      : slice.name
    if (String(labelStyle.getFormatter || '').trim()) {
      const custom = callListFunction(String(labelStyle.getFormatter), ['info', 'data', 'view'], [{ name: slice.name, value: slice.value, percent: slice.share * 100, data: raw }, raw, view])
      if (custom !== undefined && custom !== null) label = String(custom)
    }
    const box = measureLegendLabel(label, labelStyle)
    let contentW = box.width
    let contentH = Math.max(box.height, fontPx * 1.2)
    if (iconOrientation === 'top' || iconOrientation === 'bottom') {
      contentW = Math.max(iconW, box.width)
      contentH = iconH + iconGap + box.height
    } else {
      contentW = iconW + iconGap + box.width
      contentH = Math.max(iconH, box.height)
    }
    if (baseSize > 0) contentH = Math.max(contentH, baseSize)
    if (String(style.getItemSize || '').trim()) {
      const custom = callListFunction(String(style.getItemSize), ['info', 'data', 'view'], [{ name: slice.name, value: slice.value, index: slice.index, data: raw }, raw, view])
      if (typeof custom === 'number' && Number.isFinite(custom)) { contentW = Math.max(contentW, custom); contentH = Math.max(contentH, custom) }
      else if (custom && typeof custom === 'object' && !Array.isArray(custom)) {
        const rec = custom as { width?: unknown; height?: unknown }
        contentW = Math.max(contentW, num(rec.width, 0)); contentH = Math.max(contentH, num(rec.height, 0))
      }
    }
    entries.push({ slice, label, labelW: box.width, labelH: box.height, itemW: contentW + itemPad[1]! + itemPad[3]!, itemH: contentH + itemPad[0]! + itemPad[2]!, iconW, iconH, fontSize: fontPx })
  }
  const orientation = String(style.orientation || 'top')
  const boxDir = String(style.boxDirection || 'left-top')
  const isTopBottom = orientation === 'top' || orientation === 'bottom'
  const verticalFlow = !isTopBottom || boxDir.startsWith('top-') || boxDir.startsWith('bottom-')
  const maxContentW = autoSize ? Number.POSITIVE_INFINITY : Math.max(0, node.width - legendPad[1]! - legendPad[3]!)
  const placed: Array<{ entry: typeof entries[number]; x: number; y: number }> = []
  let contentW = 0, contentH = 0
  if (!verticalFlow) {
    let x = 0, y = 0, rowH = 0, rowMaxW = 0, hasInRow = false
    for (const entry of entries) {
      const nextW = x + (hasInRow ? hGap : 0) + entry.itemW
      if (Number.isFinite(maxContentW) && hasInRow && nextW > maxContentW) {
        rowMaxW = Math.max(rowMaxW, x); x = 0; y += rowH + vGap; rowH = 0; hasInRow = false
      }
      if (hasInRow) x += hGap
      placed.push({ entry, x, y })
      x += entry.itemW; rowH = Math.max(rowH, entry.itemH); hasInRow = true
    }
    contentW = Math.max(rowMaxW, x); contentH = y + rowH
  } else {
    let y = 0
    for (const entry of entries) {
      placed.push({ entry, x: 0, y }); contentW = Math.max(contentW, entry.itemW); y += entry.itemH + vGap
    }
    contentH = Math.max(0, y - (entries.length > 0 ? vGap : 0))
  }
  const boxW = autoSize ? contentW + legendPad[1]! + legendPad[3]! : Math.min(node.width, contentW + legendPad[1]! + legendPad[3]!)
  const boxH = autoSize ? contentH + legendPad[0]! + legendPad[2]! : Math.min(node.height, contentH + legendPad[0]! + legendPad[2]!)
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
  const items: Pie3DLegendLayoutItem[] = placed.map(({ entry, x, y }) => {
    const { slice: sl, label, labelW, labelH, itemW, itemH, iconW: iw, iconH: ih } = entry
    const raw = asRecord(sl.raw)
    const baseColor = str(raw.topColor || sl.topColor || sl.color, '')
    const color = baseColor || config.topColors[sl.index % config.topColors.length] || '#38bdf8'
    const ix = boxX + legendPad[3]! + x + itemPad[3]!
    const iy = boxY + legendPad[0]! + y + itemPad[0]!
    const contentW2 = itemW - itemPad[1]! - itemPad[3]!
    const contentH2 = itemH - itemPad[0]! - itemPad[2]!
    let iconX = ix, iconY = iy + (contentH2 - ih) / 2
    let textX = ix + iw + iconGap, textY = iy + contentH2 / 2
    if (iconOrientation === 'right') { textX = ix; iconX = ix + contentW2 - iw }
    else if (iconOrientation === 'top') {
      iconX = ix + (contentW2 - iw) / 2; iconY = iy
      textX = ix + (contentW2 - labelW) / 2; textY = iy + ih + iconGap + labelH / 2
    } else if (iconOrientation === 'bottom') {
      iconX = ix + (contentW2 - iw) / 2; iconY = iy + contentH2 - ih
      textX = ix + (contentW2 - labelW) / 2; textY = iy + labelH / 2
    }
    iconX += offsetX; iconY += offsetY
    return {
      index: sl.index, name: sl.name, label, color, visible: sl.visible !== false, raw, value: sl.value, share: sl.share,
      x: boxX + legendPad[3]! + x, y: boxY + legendPad[0]! + y, width: itemW, height: itemH,
      iconX, iconY, iconW: iw, iconH: ih, textX, textY,
    }
  })
  const viewportW = Math.max(0, boxW - legendPad[1]! - legendPad[3]!)
  const viewportH = Math.max(0, boxH - legendPad[0]! - legendPad[2]!)
  return {
    visible: true,
    box: { x: boxX, y: boxY, width: boxW, height: boxH },
    items,
    overflowX: contentW > viewportW + 0.5,
    overflowY: contentH > viewportH + 0.5,
    contentWidth: contentW,
    contentHeight: contentH,
    padding: legendPad,
  }
}

function drawPie3DLegend(ctx: CanvasRenderingContext2D, node: Node2D, config: Pie3DConfig, layout: Pie3DLegendLayout, images: Pie3DImageMap, hoveredLegendIndex: number | null) {
  if (!layout.visible) return
  const style = asRecord(config.legendStyle)
  const iconStyle = asRecord(style.iconStyle)
  const itemStyle = asRecord(style.itemStyle)
  const labelStyleRaw = asRecord(style.labelStyle)
  const hoverStyle = asRecord(style.hoverStyle)
  const invisibleStyle = asRecord(style.invisibleStyle)
  const iconCornerRaw = Array.isArray(iconStyle.cornerRadius) ? num(iconStyle.cornerRadius[0], 0) : num(iconStyle.cornerRadius, 0)
  const bgImageKey = str(itemStyle.backgroundImage)
  const bgImage = bgImageKey ? images[bgImageKey] : undefined
  const iconKey = str(iconStyle.icon)
  const iconImage = iconKey ? images[iconKey] : undefined
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  ctx.save()
  ctx.beginPath(); ctx.rect(layout.box.x, layout.box.y, layout.box.width, layout.box.height); ctx.clip()
  for (const item of layout.items) {
    const hovered = hoveredLegendIndex === item.index
    const labelStyle: Pie3DRecord = { ...labelStyleRaw }
    if (!item.visible && String(invisibleStyle.labelColor || '').trim()) labelStyle.color = invisibleStyle.labelColor
    else if (hovered && String(hoverStyle.labelColor || '').trim()) labelStyle.color = hoverStyle.labelColor
    else if (!String(labelStyle.color || '').trim()) labelStyle.color = 'rgb(203,213,225)'
    if (bgImage) ctx.drawImage(bgImage, item.x, item.y, item.width, item.height)
    const iconColor = !item.visible && String(invisibleStyle.iconColor || '').trim() ? invisibleStyle.iconColor : item.color
    if (String(iconStyle.draw || '').trim()) {
      callListFunction(String(iconStyle.draw), ['g', 'info', 'data', 'view'], [ctx, { rect: { x: item.iconX, y: item.iconY, width: item.iconW, height: item.iconH }, item, color: iconColor }, item.raw, view])
    } else if (iconImage) {
      ctx.save(); roundRectPath(ctx, item.iconX, item.iconY, item.iconW, item.iconH, iconCornerRaw); ctx.clip()
      if (iconStyle.iconBlend !== false) tintImage(ctx, iconImage, item.iconX, item.iconY, item.iconW, item.iconH, iconColor)
      else ctx.drawImage(iconImage, item.iconX, item.iconY, item.iconW, item.iconH)
      ctx.restore()
    } else {
      ctx.save(); ctx.fillStyle = paint(ctx, iconColor, item.iconX, item.iconY, item.iconW, item.iconH, '#38bdf8')
      roundRectPath(ctx, item.iconX, item.iconY, item.iconW, item.iconH, iconCornerRaw); ctx.fill(); ctx.restore()
    }
    drawLabelBlock(ctx, node, item.label, labelStyle, item.textX, item.textY, 'left', 0, item.raw, images, view)
  }
  ctx.restore()
  const sb = asRecord(style.scrollbarStyle)
  if (!sb.autoHideScrollbar && (sb.scrollable !== false || sb.pannable !== false)) {
    const rawWidth = Math.max(0, num(sb.scrollbarWidth, 4))
    if (rawWidth > 0) {
      const minDim = Math.min(layout.box.width, layout.box.height)
      const thumbThickness = Math.max(1, sb.scrollbarWidthAbsolute ? rawWidth : Math.round(rawWidth * minDim / 300))
      const trackThickness = Math.max(thumbThickness, num(sb.scrollbarInteractiveSize, thumbThickness))
      const gap = Math.max(0, num(sb.scrollbarGap, 0))
      const sbPad = parsePadding(sb.padding)
      const track = asRecord(sb.trackStyle)
      const trackColor = String(track.color || '') || 'rgba(255,255,255,0.08)'
      const thumbColor = String(sb.scrollbarColor || '') || 'rgba(23,139,255,0.60)'
      const extend = num(track.extendSize, 0)
      const radius = Array.isArray(track.cornerRadius) ? num(track.cornerRadius[0], 0) : 0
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
          ? Math.max(0, b.height - sbPad[0] - sbPad[2] - extend * 2 - gap)
          : Math.max(0, b.width - sbPad[3] - sbPad[1] - extend * 2 - gap)
        if (length <= 0) return
        const x = vertical ? b.x + b.width - sbPad[1] - trackThickness : b.x + sbPad[3] + extend
        const y = vertical ? b.y + sbPad[0] + extend : b.y + b.height - sbPad[2] - trackThickness
        const ix = vertical ? x + (trackThickness - thumbThickness) / 2 : x
        const iy = vertical ? y : y + (trackThickness - thumbThickness) / 2
        ctx.save()
        ctx.globalAlpha = sb.stopPropagation ? 0.78 : 0.9
        ctx.fillStyle = paint(ctx, trackColor, x, y, vertical ? trackThickness : length, vertical ? length : trackThickness, 'rgba(255,255,255,0.08)')
        roundRectPath(ctx, x, y, vertical ? trackThickness : length, vertical ? length : trackThickness, radius); ctx.fill()
        const thumbFactor = (momentum ? 1 : 0.72) * (0.75 + Math.min(1.5, speed) * 0.25) * (pauseHover ? 1.05 : 0.9) * (animationType === 'loop' ? 1 : 0.88)
        const thumbLen = Math.max(thumbThickness, Math.min(length, length * walk * Math.max(0.08, Math.min(1, ratio)) * thumbFactor))
        const shiftDir = vertical ? (direction.includes('down') ? 1 : direction.includes('up') ? -1 : 0) : (direction.includes('right') ? 1 : direction.includes('left') ? -1 : 0)
        const avail = Math.max(0, length - thumbLen)
        const phase = animationType === 'loop' ? 0.15 : 0.08
        const pauseShift = Math.min(0.1, pauseDuration / 20000)
        const offset = avail > 0 ? avail * Math.max(0, Math.min(1, phase + shiftDir * step * 0.03 * Math.max(0.2, speed) + (pauseHover ? pauseShift : -pauseShift))) : 0
        ctx.fillStyle = paint(ctx, thumbColor, x, y, vertical ? trackThickness : length, vertical ? length : trackThickness, 'rgba(23,139,255,0.60)')
        if (vertical) roundRectPath(ctx, ix, iy + offset, thumbThickness, Math.min(length, thumbLen), radius)
        else roundRectPath(ctx, ix + offset, iy, Math.min(length, thumbLen), thumbThickness, radius)
        ctx.fill(); ctx.restore()
      }
      if (layout.overflowY && sb.scrollable !== false) drawBar(true, layout.box.height / Math.max(1, layout.contentHeight + layout.padding[0] + layout.padding[2]))
      if (layout.overflowX && sb.pannable !== false) drawBar(false, layout.box.width / Math.max(1, layout.contentWidth + layout.padding[1] + layout.padding[3]))
    }
  }
}

export function drawPie3D(ctx: CanvasRenderingContext2D, node: Node2D, images: Pie3DImageMap = {}, options: { hoveredIndex?: number | null; selectedIndices?: number[]; hiddenIndices?: number[]; progress?: number; hoveredLegendIndex?: number | null } = {}) {
  const progress = options.progress === undefined ? 1 : Math.max(0, Math.min(1, options.progress))
  const layout = resolvePie3DLayout(node, options.hoveredIndex ?? null, options.selectedIndices ?? [], options.hiddenIndices ?? [], progress)
  const { config, slices, cx, cy, maxR } = layout
  const w = node.width
  const h = node.height
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const rx = Math.min(maxR, Number(config.outerRadius) <= 1 ? Number(config.outerRadius) * maxR : Number(config.outerRadius))
  const rIn = Math.min(rx, Number(config.innerRadius) <= 1 ? Number(config.innerRadius) * maxR : Number(config.innerRadius))
  const scaleY = Math.max(0.25, Math.min(0.9, 0.275 * Math.max(0.1, Number(config.scale) || 2)))
  const ry = rx * scaleY
  const rInY = rIn * scaleY
  const outerLabel = config.outerLabelStyle
  const innerLabel = config.innerLabelStyle
  const labelLine = config.labelLineStyle
  const hasHover = options.hoveredIndex !== undefined && options.hoveredIndex !== null
  const focusable = Boolean(config.hoverStyle.focusable)
  const blurRaw = Number(config.hoverStyle.blurOpacity)
  const blurOpacity = Number.isFinite(blurRaw) ? Math.max(0, Math.min(1, blurRaw)) : 0.5
  const isEmptyState = slices.length === 0 || slices.every((slice) => slice.visible === false)
  const view = { width: w, height: h, id: node.id, name: node.name }

  ctx.save()
  ctx.clearRect(0, 0, w, h)

  const backIcon = config.backImageStyle.icon && images[config.backImageStyle.icon]
  if (backIcon && (!isEmptyState || Boolean(config.backImageStyle.isEmptyVisible))) {
    const bw = Number(config.backImageStyle.width) || 130
    const bh = Number(config.backImageStyle.height) || 130
    ctx.drawImage(backIcon, cx - bw / 2 + (Number(config.backImageStyle.offsetX) || 0), cy - bh / 2 + (Number(config.backImageStyle.offsetY) || 0), bw, bh)
  }

  if (isEmptyState) {
    const emptyImage = images[String(config.emptyStyle.image || '')]
    if (emptyImage) {
      const ew = Number(config.emptyStyle.width) || 130
      const eh = Number(config.emptyStyle.height) || 135
      ctx.drawImage(emptyImage, cx - ew / 2 + (Number(config.emptyStyle.offsetX) || 0), cy - eh / 2 + (Number(config.emptyStyle.offsetY) || 0), ew, eh)
    }
    if (String(config.emptyStyle.label || '')) {
      ctx.fillStyle = '#94a3b8'
      ctx.font = '12px arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(String(config.emptyStyle.label), cx, cy + (Number(config.emptyStyle.height) || 135) / 2 + 8)
    }
    ctx.restore()
    return
  }

  const drawWall = (from: number, to: number, radius: number, ryRadius: number, fill: string | CanvasGradient, borderColor: string, borderWidth: number, depth: number, ox: number, oy: number) => {
    if (to - from < 0.002 || radius <= 0) return
    const a0 = toRad(from)
    const a1 = toRad(to)
    const steps = Math.max(2, Math.ceil((to - from) / 4))
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= steps; i += 1) {
      const a = a0 + ((a1 - a0) * i) / steps
      const px = cx + ox + Math.cos(a) * radius
      const py = cy + oy + Math.sin(a) * ryRadius - depth
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    }
    for (let i = steps; i >= 0; i -= 1) {
      const a = a0 + ((a1 - a0) * i) / steps
      const px = cx + ox + Math.cos(a) * radius
      const py = cy + oy + Math.sin(a) * ryRadius
      ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    if (borderWidth > 0 && borderColor) {
      ctx.strokeStyle = paint(ctx, borderColor, cx + ox - radius, cy + oy - depth, radius * 2, ryRadius * 2 + depth, '#ffffff')
      ctx.lineWidth = borderWidth
      ctx.stroke()
    }
    ctx.restore()
  }

  const ordered = [...slices].sort((a, b) => Math.sin(toRad(a.midAngle)) - Math.sin(toRad(b.midAngle)))
  const outerLabels: Array<{ slice: typeof slices[number]; text: string; x: number; y: number; dir: number; style: Pie3DRecord; lineStyle: Pie3DRecord; rotateRad: number; p0: { x: number; y: number }; p1: { x: number; y: number }; p2: { x: number; y: number } }> = []

  ordered.forEach((slice) => {
    if (slice.span <= 0 || !slice.visible) return
    const a0 = toRad(slice.startAngle)
    const a1 = toRad(slice.endAngle)
    const mid = toRad(slice.midAngle)
    const ox = Math.cos(mid) * slice.offset
    const oy = Math.sin(mid) * slice.offset * scaleY + slice.offsetY
    const depth = Math.max(0, slice.height)
    const raw = slice.raw
    const itemStyle = slice.itemStyle
    const topColor = String(raw.topColor || slice.topColor)
    const bottomColor = String(raw.bottomColor || slice.bottomColor)
    const outerColor = String(raw.outerArcColor || slice.outerArcColor)
    const innerColor = String(raw.innerArcColor || slice.innerArcColor)
    const startColor = String(raw.startFaceColor || slice.startFaceColor)
    const endColor = String(raw.endFaceColor || slice.endFaceColor)
    const innerEffective: Pie3DRecord = { ...innerLabel, ...asRecord(raw.innerLabelStyle) }
    const outerEffective: Pie3DRecord = { ...outerLabel, ...asRecord(raw.outerLabelStyle) }
    const lineEffective: Pie3DRecord = { ...labelLine, ...asRecord(raw.labelLineStyle) }
    ctx.save()
    ctx.globalAlpha = focusable && hasHover && !slice.isHovered && !slice.isSelected ? blurOpacity : 1

    if (config.bottomVisible) {
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, a0, a1, false)
      if (rIn > 0.5) ctx.ellipse(cx + ox, cy + oy, rIn, rInY, 0, a1, a0, true)
      else ctx.lineTo(cx + ox, cy + oy)
      ctx.closePath()
      ctx.fillStyle = paint(ctx, shade(bottomColor, num(itemStyle.bottomFaceBlacknessValue, 0)), cx + ox - rx, cy + oy - ry, rx * 2, ry * 2, '#2563eb')
      ctx.fill()
      const bottomBorderW = num(itemStyle.bottomFaceBorderWidth, 0)
      if (bottomBorderW > 0 && String(itemStyle.bottomFaceBorderColor || '').trim()) {
        ctx.strokeStyle = paint(ctx, itemStyle.bottomFaceBorderColor, cx + ox - rx, cy + oy - ry, rx * 2, ry * 2, '#ffffff')
        ctx.lineWidth = bottomBorderW
        ctx.stroke()
      }
      ctx.restore()
    }
    const outerBorderW = num(itemStyle.outerFaceBorderWidth, 0)
    drawWall(slice.startAngle, slice.endAngle, rx, ry, paint(ctx, shade(outerColor, num(itemStyle.outerFaceBlacknessValue, 0.28)), cx + ox - rx, cy + oy - depth, rx * 2, ry * 2 + depth, '#2563eb'), String(itemStyle.outerFaceBorderColor || ''), outerBorderW, depth, ox, oy)
    if (rIn > 0.5) {
      const innerBorderW = num(itemStyle.innerFaceBorderWidth, 0)
      drawWall(slice.startAngle, slice.endAngle, rIn, rInY, paint(ctx, shade(innerColor, num(itemStyle.innerFaceBlacknessValue, 0.28)), cx + ox - rIn, cy + oy - depth, rIn * 2, rInY * 2 + depth, '#60a5fa'), String(itemStyle.innerFaceBorderColor || ''), innerBorderW, depth, ox, oy)
    }
    const startBorderW = num(itemStyle.startFaceBorderWidth, 0)
    const endBorderW = num(itemStyle.endFaceBorderWidth, 0)
    const drawSideFace = (angle: number, color: string, blackness: number, borderColor: string, borderWidth: number, dirOffset: number) => {
      const a = toRad(angle)
      const x1 = cx + ox + Math.cos(a) * rIn
      const y1 = cy + oy + Math.sin(a) * rInY
      const x2 = cx + ox + Math.cos(a) * rx
      const y2 = cy + oy + Math.sin(a) * ry
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(x1 + dirOffset, y1 - depth)
      ctx.lineTo(x2 + dirOffset, y2 - depth)
      ctx.lineTo(x2 + dirOffset, y2)
      ctx.lineTo(x1 + dirOffset, y1)
      ctx.closePath()
      ctx.fillStyle = paint(ctx, shade(color, blackness), Math.min(x1, x2), y1 - depth, Math.max(1, Math.abs(x2 - x1)), depth + Math.max(1, Math.abs(y2 - y1)), '#3b82f6')
      ctx.fill()
      if (borderWidth > 0 && borderColor) {
        ctx.strokeStyle = paint(ctx, borderColor, Math.min(x1, x2), y1 - depth, Math.max(1, Math.abs(x2 - x1)), depth + Math.max(1, Math.abs(y2 - y1)), '#ffffff')
        ctx.lineWidth = borderWidth
        ctx.stroke()
      }
      ctx.restore()
    }
    const startBlack = num(itemStyle.startFaceBlacknessValue, 0.06)
    const endBlack = num(itemStyle.endFaceBlacknessValue, 0.3)
    drawSideFace(slice.endAngle, endColor, endBlack, String(itemStyle.endFaceBorderColor || ''), endBorderW, 0)
    drawSideFace(slice.startAngle, startColor, startBlack, String(itemStyle.startFaceBorderColor || ''), startBorderW, 0)
    ctx.beginPath()
    ctx.ellipse(cx + ox, cy + oy - depth, rx, ry, 0, a0, a1, false)
    if (rIn > 0.5) ctx.ellipse(cx + ox, cy + oy - depth, rIn, rInY, 0, a1, a0, true)
    else ctx.lineTo(cx + ox, cy + oy - depth)
    ctx.closePath()
    ctx.fillStyle = paint(ctx, shade(topColor, num(itemStyle.topFaceBlacknessValue, 0)), cx + ox - rx, cy + oy - depth - ry, rx * 2, ry * 2, '#38bdf8')
    ctx.fill()
    const topBorderW = num(itemStyle.topFaceBorderWidth, 0)
    if (topBorderW > 0 && String(itemStyle.topFaceBorderColor || '').trim()) {
      ctx.strokeStyle = paint(ctx, itemStyle.topFaceBorderColor, cx + ox - rx, cy + oy - depth - ry, rx * 2, ry * 2, '#ffffff')
      ctx.lineWidth = topBorderW
      ctx.stroke()
    }
    ctx.restore()

    const percent = slice.share * 100
    if (innerEffective.visible && slice.span >= Number(config.minShowLabelAngle || 0)) {
      const position = String(innerEffective.position || 'inside')
      const baseR = position === 'center' ? 0 : rIn > 0.5 ? (rIn + rx) / 2 : rx * 0.55
      const radius = position === 'tangential' ? rx - 12 : baseR
      const tang = num(innerEffective.tangentialOffset, 0)
      const lx = cx + ox + Math.cos(mid) * radius - Math.sin(mid) * tang
      const ly = cy + oy - depth + Math.sin(mid) * radius * scaleY + Math.cos(mid) * tang
      const text = formatLabel(node, slice.name, slice.value, percent, innerEffective)
      let rot = num(innerEffective.rotate, 0) * Math.PI / 180
      if (innerEffective.rotateType === 'radial') rot += mid + Math.PI / 2
      else if (innerEffective.rotateType === 'tangential') rot += mid
      drawLabelBlock(ctx, node, text, innerEffective, lx, ly, position === 'tangential' ? 'left' : 'center', rot, raw, images, view)
    }
    if (outerEffective.visible && slice.span >= Number(config.minShowLabelAngle || 0)) {
      const text = formatLabel(node, slice.name, slice.value, percent, outerEffective)
      const dir = Math.cos(mid) >= 0 ? 1 : -1
      const p0 = { x: cx + ox + Math.cos(mid) * (rx + 4), y: cy + oy - depth + Math.sin(mid) * (ry + 4) }
      const l1 = num(lineEffective.length1, 15)
      const l2 = num(lineEffective.length2, 7)
      const p1 = { x: p0.x + dir * l1, y: p0.y }
      const p2 = { x: p1.x + dir * l2, y: p1.y }
      const alignTo = String(outerEffective.alignTo || 'none')
      const edgeDist = num(outerEffective.edgeDistance, 0)
      const labelX = alignTo === 'edge' ? (dir > 0 ? w - edgeDist - 4 : edgeDist + 4) : p2.x + dir * num(outerEffective.distanceToLabelLine, 2)
      const labelY = p2.y + num(outerEffective.tangentialOffset, 0)
      let rotateRad = num(outerEffective.rotate, 0) * Math.PI / 180
      if (outerEffective.rotateType === 'radial') rotateRad += mid
      else if (outerEffective.rotateType === 'tangential' || outerEffective.position === 'tangential') rotateRad += mid + Math.PI / 2
      outerLabels.push({ slice, text, x: labelX, y: labelY, dir: alignTo === 'edge' ? -dir : dir, style: outerEffective, lineStyle: lineEffective, rotateRad, p0, p1, p2 })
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
    const overflow = last.y - (h - 4)
    if (overflow > 0) sorted.forEach((entry) => { entry.y -= overflow })
  }
  outerLabels.forEach((entry) => {
    const lineStyle = entry.lineStyle
    if (lineStyle.visible) {
      ctx.save()
      ctx.strokeStyle = paint(ctx, lineStyle.color, entry.p0.x, entry.p0.y, Math.max(1, Math.abs(entry.p2.x - entry.p0.x)), 20, 'rgba(148,163,184,0.55)')
      ctx.lineWidth = Math.max(0, num(lineStyle.width, 2))
      ctx.lineCap = lineStyle.cap === 'butt' ? 'butt' : lineStyle.cap === 'square' ? 'square' : 'round'
      ctx.lineJoin = lineStyle.join === 'bevel' ? 'bevel' : lineStyle.join === 'miter' ? 'miter' : 'round'
      const pattern = Array.isArray(lineStyle.pattern) ? lineStyle.pattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
      ctx.setLineDash(pattern)
      ctx.lineDashOffset = num(lineStyle.dashOffset, 0)
      ctx.beginPath(); ctx.moveTo(entry.p0.x, entry.p0.y)
      if (lineStyle.smooth) {
        const bendY = entry.p0.y + (entry.p1.y - entry.p0.y) * 0.5 - (entry.y === entry.p0.y ? Math.sign(entry.dir || 1) * 6 : 0)
        ctx.quadraticCurveTo((entry.p0.x + entry.p1.x) / 2, bendY, entry.p1.x, entry.p1.y)
      } else ctx.lineTo(entry.p1.x, entry.p1.y)
      ctx.lineTo(entry.p2.x, entry.p2.y)
      if (entry.y !== entry.p2.y) ctx.lineTo(entry.x, entry.y)
      ctx.stroke(); ctx.restore()
    }
    const align = entry.dir > 0 ? 'left' : 'right'
    drawLabelBlock(ctx, node, entry.text, entry.style, entry.x, entry.y, align, entry.rotateRad, entry.slice.raw, images, view)
  })

  const legendLayout = resolvePie3DLegendLayout(node, config, slices.map((slice) => ({ ...slice, color: slice.topColor })), images)
  drawPie3DLegend(ctx, node, config, legendLayout, images, options.hoveredLegendIndex ?? null)

  if (config.loading) {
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
    else {
      const cx2 = lx + lw / 2; const cy2 = ly + lh / 2; const rr = Math.min(lw, lh) * 0.34
      ctx.lineWidth = Math.max(2, rr * 0.22); ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(91,181,249,0.18)'; ctx.beginPath(); ctx.arc(cx2, cy2, rr, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = '#5bb5f9'; ctx.beginPath(); ctx.arc(cx2, cy2, rr, -Math.PI / 2, Math.PI / 6); ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
  void fadeColor
}

export function drawPie3DForNode(ctx: CanvasRenderingContext2D, node: Node2D, images: Pie3DImageMap = {}, options: { hoveredIndex?: number | null; selectedIndices?: number[]; hiddenIndices?: number[]; progress?: number; hoveredLegendIndex?: number | null } = {}) {
  drawPie3D(ctx, node, images, options)
}
