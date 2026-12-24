import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import type { SankeyChartConfig, SankeyLinkData, SankeyNodeData, SankeyRecord } from './sankeyChartStyle'

export type SankeyImageMap = Record<string, HTMLImageElement | null>
export type SankeyHover = { type: 'node' | 'label' | 'edge'; node?: SankeyNodeData; link?: SankeyLinkData } | null

function asRecord(v: unknown): SankeyRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as SankeyRecord) : {}
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}
function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    if (value === undefined || value === null) continue
    const text = String(value)
    if (text.length > 0) return text
  }
  return ''
}
function mergeStyle(...styles: Array<SankeyRecord | undefined>): SankeyRecord {
  const out: SankeyRecord = {}
  for (const style of styles) {
    if (!style) continue
    for (const [key, value] of Object.entries(style)) {
      if (value !== undefined) out[key] = value
    }
  }
  return out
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
function colorToCss(value: unknown, fallback = '#69c1f2'): string {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (Array.isArray(value)) {
    const css = gradientPackToCss(value)
    if (css) return css
  }
  return fallback
}
function solidColor(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim() && !/^(linear|radial)-gradient\(/i.test(value.trim())) return value.trim()
  if (Array.isArray(value)) {
    const start = value[0] === 'linear' ? 5 : value[0] === 'radial' ? 4 : 0
    for (let i = start; i + 1 < value.length; i += 2) {
      const color = value[i + 1]
      if (typeof color === 'string' && color.trim()) return color.trim()
    }
  }
  return fallback
}
function paintValue(ctx: CanvasRenderingContext2D, value: unknown, rect: { x: number; y: number; width: number; height: number }, fallback: string): string | CanvasGradient {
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
function normalizeRadii(raw: unknown): [number, number, number, number] {
  if (Array.isArray(raw)) {
    const nums = raw.map((v) => Math.max(0, num(v, 0)))
    if (nums.length >= 4) return [nums[0]!, nums[1]!, nums[2]!, nums[3]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
  }
  const r = Math.max(0, num(raw, 0))
  return [r, r, r, r]
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: unknown) {
  const [tlRaw, trRaw, brRaw, blRaw] = normalizeRadii(radius)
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

function linkGeometry(link: SankeyLinkData, config: SankeyChartConfig) {
  const vertical = config.vertical
  const gap = config.dataEdgeGap
  const curve = clamp(num(config.lineStyle.curveness, 0.5), 0, 1)
  const s = link.sourceNode
  const t = link.targetNode
  const thickness = Math.max(0.5, link.thickness)
  const gapValue = Math.max(0, num(gap, 0))
  if (vertical) {
    const x1 = s.x + link.sy
    const y1 = s.y + s.dy + gapValue
    const x2 = t.x + link.ty
    const y2 = t.y - gapValue
    return {
      vertical: true,
      x1,
      y1,
      x2,
      y2,
      c1x: x1,
      c1y: y1 + (y2 - y1) * curve,
      c2x: x2,
      c2y: y2 - (y2 - y1) * curve,
      thickness,
    }
  }
  const x1 = s.x + s.dx + gapValue
  const y1 = s.y + link.sy
  const x2 = t.x - gapValue
  const y2 = t.y + link.ty
  return {
    vertical: false,
    x1,
    y1,
    x2,
    y2,
    c1x: x1 + (x2 - x1) * curve,
    c1y: y1,
    c2x: x2 - (x2 - x1) * curve,
    c2y: y2,
    thickness,
  }
}

function linkPath(ctx: CanvasRenderingContext2D, link: SankeyLinkData, config: SankeyChartConfig): void {
  const g = linkGeometry(link, config)
  const ext = g.thickness
  ctx.beginPath()
  ctx.moveTo(g.x1, g.y1)
  ctx.bezierCurveTo(g.c1x, g.c1y, g.c2x, g.c2y, g.x2, g.y2)
  if (g.vertical) {
    ctx.lineTo(g.x2 + ext, g.y2)
    ctx.bezierCurveTo(g.c2x + ext, g.c2y, g.c1x + ext, g.c1y, g.x1 + ext, g.y1)
  } else {
    ctx.lineTo(g.x2, g.y2 + ext)
    ctx.bezierCurveTo(g.c2x, g.c2y + ext, g.c1x, g.c1y + ext, g.x1, g.y1 + ext)
  }
  ctx.closePath()
}

function linkPoint(link: SankeyLinkData, config: SankeyChartConfig, t: number): { x: number; y: number; angle: number } {
  const g = linkGeometry(link, config)
  const mt = 1 - t
  const x = mt * mt * mt * g.x1 + 3 * mt * mt * t * g.c1x + 3 * mt * t * t * g.c2x + t * t * t * g.x2 + (g.vertical ? g.thickness / 2 : 0)
  const y = mt * mt * mt * g.y1 + 3 * mt * mt * t * g.c1y + 3 * mt * t * t * g.c2y + t * t * t * g.y2 + (g.vertical ? 0 : g.thickness / 2)
  const dx = 3 * mt * mt * (g.c1x - g.x1) + 6 * mt * t * (g.c2x - g.c1x) + 3 * t * t * (g.x2 - g.c2x)
  const dy = 3 * mt * mt * (g.c1y - g.y1) + 6 * mt * t * (g.c2y - g.c1y) + 3 * t * t * (g.y2 - g.c2y)
  return { x, y, angle: Math.atan2(dy, dx) }
}

function levelInfo(config: SankeyChartConfig, depth: number): SankeyRecord {
  const levels = Array.isArray(config.levelsStyle) ? (config.levelsStyle as unknown[]) : []
  const found = levels.find((entry) => num(asRecord(entry).depth, -1) === depth)
  return found ? asRecord(found) : {}
}

function stateStyle(base: SankeyRecord, level: SankeyRecord, rawNode: SankeyRecord, key: string, config: SankeyChartConfig, hovered: boolean, selected: boolean): SankeyRecord {
  let style = mergeStyle(base, asRecord(level[key]), asRecord(rawNode[key]))
  if (selected) {
    style = mergeStyle(style, asRecord(asRecord(config.selectStyle)[key]), asRecord(asRecord(level.selectStyle)[key]), asRecord(asRecord(rawNode.selectStyle)[key]))
  }
  if (hovered) {
    style = mergeStyle(style, asRecord(asRecord(config.hoverStyle)[key]), asRecord(asRecord(level.hoverStyle)[key]), asRecord(asRecord(rawNode.hoverStyle)[key]))
  }
  return style
}

function nodeItemStyle(node: SankeyNodeData, config: SankeyChartConfig, hovered: boolean, selected: boolean): SankeyRecord {
  const level = levelInfo(config, node.depth)
  return stateStyle(asRecord(config.itemStyle), level, node.raw, 'itemStyle', config, hovered, selected)
}
function nodeLabelStyle(node: SankeyNodeData, config: SankeyChartConfig, hovered: boolean, selected: boolean): SankeyRecord {
  const level = levelInfo(config, node.depth)
  return stateStyle(asRecord(config.labelStyle), level, node.raw, 'labelStyle', config, hovered, selected)
}
function nodeColor(style: SankeyRecord, node: SankeyNodeData, config: SankeyChartConfig): unknown {
  return hasPaintValue(style.color) ? style.color : node.color || config.colors[node.index % Math.max(1, config.colors.length)] || '#69c1f2'
}
function linkLineStyle(link: SankeyLinkData, config: SankeyChartConfig, hovered: boolean, selected: boolean): SankeyRecord {
  const level = levelInfo(config, link.sourceNode.depth)
  let style = mergeStyle(asRecord(config.lineStyle), asRecord(level.lineStyle), asRecord(link.raw.lineStyle))
  if (selected) {
    style = mergeStyle(style, asRecord(asRecord(config.selectStyle).lineStyle), asRecord(asRecord(level.selectStyle).lineStyle), asRecord(asRecord(link.raw.selectStyle).lineStyle))
  }
  if (hovered) {
    style = mergeStyle(style, asRecord(asRecord(config.hoverStyle).lineStyle), asRecord(asRecord(level.hoverStyle).lineStyle), asRecord(asRecord(link.raw.hoverStyle).lineStyle))
  }
  return style
}

function linkLabelStyle(link: SankeyLinkData, config: SankeyChartConfig): SankeyRecord {
  return mergeStyle(asRecord(config.flowLabelStyle), asRecord(link.raw.labelStyle))
}

function drawEdge(ctx: CanvasRenderingContext2D, link: SankeyLinkData, config: SankeyChartConfig, nodeStyles: Map<SankeyNodeData, SankeyRecord>, hoveredEdge: SankeyLinkData | null, selectedEdge: boolean, alpha: number): void {
  const style = linkLineStyle(link, config, hoveredEdge === link, selectedEdge)
  const srcNodeColor = nodeColor(nodeStyles.get(link.sourceNode) ?? {}, link.sourceNode, config)
  const tgtNodeColor = nodeColor(nodeStyles.get(link.targetNode) ?? {}, link.targetNode, config)
  const ct = String(style.colorType || config.lineStyle.colorType || 'sourceToTarget')
  const xs = [link.sourceNode.x, link.targetNode.x]
  const ys = [link.sourceNode.y, link.targetNode.y]
  const rect = {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(1, Math.abs(link.targetNode.x - link.sourceNode.x)),
    height: Math.max(1, Math.abs(link.targetNode.y - link.sourceNode.y)),
  }
  let fill: string | CanvasGradient
  if (ct === 'source') fill = paintValue(ctx, srcNodeColor, rect, '#69c1f2')
  else if (ct === 'target') fill = paintValue(ctx, tgtNodeColor, rect, '#69c1f2')
  else if (ct === 'sourceToTarget') {
    const sc = solidColor(srcNodeColor, '#69c1f2')
    const tc = solidColor(tgtNodeColor, '#69c1f2')
    if (config.vertical) {
      const grad = ctx.createLinearGradient(link.sourceNode.x + link.sourceNode.dx / 2, link.sourceNode.y + link.sourceNode.dy, link.targetNode.x + link.targetNode.dx / 2, link.targetNode.y)
      grad.addColorStop(0, sc)
      grad.addColorStop(1, tc)
      fill = grad
    } else {
      const grad = ctx.createLinearGradient(link.sourceNode.x + link.sourceNode.dx, link.sourceNode.y + link.sourceNode.dy / 2, link.targetNode.x, link.targetNode.y + link.targetNode.dy / 2)
      grad.addColorStop(0, sc)
      grad.addColorStop(1, tc)
      fill = grad
    }
  } else {
    fill = paintValue(ctx, style.color || config.lineStyle.color || '#fff', rect, '#fff')
  }
  const opacity = clamp(num(style.opacity, 0.4), 0, 1)
  ctx.save()
  ctx.globalAlpha = alpha * opacity
  linkPath(ctx, link, config)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

interface SankeyRichSegment {
  text: string
  style: SankeyRecord
  font: string
  width: number
}

function sankeyRichMap(style: SankeyRecord): Map<string, SankeyRecord> {
  const map = new Map<string, SankeyRecord>()
  if (!Array.isArray(style.rich)) return map
  for (const entry of style.rich) {
    const rec = asRecord(entry)
    const name = String(rec.styleName || '').trim()
    if (name) map.set(name, rec)
  }
  return map
}

function parseSankeyRichLine(ctx: CanvasRenderingContext2D, line: string, richMap: Map<string, SankeyRecord>, baseFont: string, baseColor: unknown): SankeyRichSegment[] {
  const segments: SankeyRichSegment[] = []
  const pattern = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  let last = 0
  let match: RegExpExecArray | null
  const pushText = (value: string, style: SankeyRecord) => {
    if (!value) return
    const font = fontString(String(style.font || baseFont))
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

function drawNodeLabel(
  ctx: CanvasRenderingContext2D,
  node: SankeyNodeData,
  style: SankeyRecord,
  view: Record<string, unknown>,
  images: SankeyImageMap,
): void {
  if (!(style.visible !== false)) return
  const raw = node.raw
  let text = firstNonEmpty(raw.displayName, raw.name, node.name)
  const formatter = String(style.formatter || '')
  if (formatter) {
    text = formatter
      .replace(/\{a\}/g, text)
      .replace(/\{b\}/g, String(node.value))
      .replace(/\{c\}/g, String(node.value))
  }
  const formatterCode = String(style.getFormatter || '').trim()
  if (formatterCode) {
    const custom = callListFunction(formatterCode, ['info', 'data', 'view'], [
      { name: text, value: node.value, data: raw, text },
      raw,
      view,
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  const baseFont = fontString(String(style.font || '14px sans-serif, Arial'))
  const parsedFont = parseFont(baseFont)
  const lineHeight = Math.max(1, num(style.lineHeight, 0) || parsedFont.fontSize)
  const padRaw = Array.isArray(style.padding) ? style.padding.map((v: unknown) => num(v, 0)) : [0, 0, 0, 0]
  const padTop = padRaw[0] ?? 0
  const padRight = padRaw[1] ?? 0
  const padBottom = padRaw[2] ?? 0
  const padLeft = padRaw[3] ?? 0
  const maxContentWidth = Math.max(0, num(style.width, 0) - padLeft - padRight)
  const overflow = String(style.overflow || 'clip')
  const ellipsis = String(style.ellipsis ?? '...')
  const richMap = sankeyRichMap(style)
  const richActive = richMap.size > 0 && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(text)
  const layoutText = richActive ? text.replace(/\{([A-Za-z0-9_-]+)\|([^}]*)\}/g, '$2') : text
  const richCanRender = richActive && (maxContentWidth <= 0 || layoutText.split('\n').every((line) => {
    ctx.save()
    ctx.font = baseFont
    const width = ctx.measureText(line).width
    ctx.restore()
    return width <= maxContentWidth || overflow === 'clip'
  }))
  const linesRaw = layoutText.split('\n')
  const lines: string[] = []
  ctx.save()
  ctx.font = baseFont
  for (const rawLine of linesRaw) {
    if (maxContentWidth > 0 && (overflow === 'break' || overflow === 'breakWord')) {
      if (ctx.measureText(rawLine).width <= maxContentWidth) {
        lines.push(rawLine)
        continue
      }
      if (overflow === 'breakWord' && rawLine.includes(' ')) {
        let current = ''
        for (const word of rawLine.split(' ')) {
          const test = current ? `${current} ${word}` : word
          if (current && ctx.measureText(test).width > maxContentWidth) {
            lines.push(current)
            current = word
          } else current = test
        }
        if (current) lines.push(current)
      } else {
        let current = ''
        for (const ch of Array.from(rawLine)) {
          const test = current + ch
          if (current && ctx.measureText(test).width > maxContentWidth) {
            lines.push(current)
            current = ch
          } else current = test
        }
        if (current) lines.push(current)
      }
    } else lines.push(rawLine)
  }
  const finalLines = maxContentWidth > 0 && overflow === 'ellipsis'
    ? lines.map((line) => {
        if (ctx.measureText(line).width <= maxContentWidth) return line
        let result = line
        while (result.length > 0 && ctx.measureText(result + ellipsis).width > maxContentWidth) result = result.slice(0, -1)
        return result + ellipsis
      })
    : lines
  ctx.restore()
  ctx.save()
  ctx.font = baseFont
  const contentWidth = Math.max(0, ...finalLines.map((line) => ctx.measureText(line).width))
  ctx.restore()
  const contentHeight = Math.max(1, finalLines.length) * lineHeight
  const boxW = Math.max(1, num(style.width, 0) || contentWidth + padLeft + padRight)
  const boxH = Math.max(1, num(style.height, 0) || contentHeight + padTop + padBottom)
  const position = String(style.position || 'right')
  const distance = num(style.distance, 5)
  const offsetX = num(style.offsetX, 0)
  const offsetY = num(style.offsetY, 0)
  let anchorX = node.x + node.dx + distance
  let anchorY = node.y + node.dy / 2
  let defaultAlign = 'left'
  let defaultVAlign = 'middle'
  if (position === 'left') {
    anchorX = node.x - distance
    defaultAlign = 'right'
  } else if (position === 'top') {
    anchorX = node.x + node.dx / 2
    anchorY = node.y - distance
    defaultAlign = 'center'
    defaultVAlign = 'bottom'
  } else if (position === 'bottom') {
    anchorX = node.x + node.dx / 2
    anchorY = node.y + node.dy + distance
    defaultAlign = 'center'
    defaultVAlign = 'top'
  } else if (position === 'inside') {
    anchorX = node.x + node.dx / 2
    anchorY = node.y + node.dy / 2
    defaultAlign = 'center'
    defaultVAlign = 'middle'
  }
  anchorX += offsetX
  anchorY += offsetY
  const align = String(style.align || defaultAlign)
  const vAlign = String(style.vAlign || defaultVAlign)
  const boxX = align === 'left' ? anchorX : align === 'right' ? anchorX - boxW : anchorX - boxW / 2
  const boxY = vAlign === 'top' ? anchorY : vAlign === 'bottom' ? anchorY - boxH : anchorY - boxH / 2
  const rect = { x: boxX, y: boxY, width: boxW, height: boxH }
  node.labelBox = rect
  const rotate = (num(style.rotate, 0) * Math.PI) / 180
  const paintLabel = () => {
    ctx.save()
    const shadowColor = String(style.shadowColor || '').trim()
    const shadowBlur = Math.max(0, num(style.shadowBlur, 0))
    if (shadowColor && shadowBlur > 0) {
      ctx.shadowColor = colorToCss(shadowColor, shadowColor)
      ctx.shadowBlur = shadowBlur
      ctx.shadowOffsetX = num(style.shadowOffsetX, 0)
      ctx.shadowOffsetY = num(style.shadowOffsetY, 0)
    }
    if (rotate) {
      const cx = boxX + boxW / 2
      const cy = boxY + boxH / 2
      ctx.translate(cx, cy)
      ctx.rotate(rotate)
      ctx.translate(-cx, -cy)
    }
    ctx.save()
    if (hasPaintValue(style.background)) {
      roundRect(ctx, boxX, boxY, boxW, boxH, style.cornerRadius)
      ctx.fillStyle = paintValue(ctx, style.background, rect, 'rgba(0,0,0,0)')
      ctx.fill()
    }
    const borderWidth = Math.max(0, num(style.borderWidth, 0))
    if (borderWidth > 0 && hasPaintValue(style.borderColor)) {
      roundRect(ctx, boxX, boxY, boxW, boxH, style.cornerRadius)
      ctx.lineWidth = borderWidth
      ctx.strokeStyle = paintValue(ctx, style.borderColor, rect, '#fff')
      const pattern = Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
      if (pattern.length > 0) {
        ctx.setLineDash(pattern.length === 1 ? [pattern[0]!, pattern[0]!] : pattern)
        ctx.lineDashOffset = num(style.borderDashOffset, 0)
      }
      ctx.stroke()
    }
    ctx.restore()
    const clipNeeded = maxContentWidth > 0 || num(style.height, 0) > 0
    if (clipNeeded) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(boxX + padLeft, boxY + padTop, Math.max(0, boxW - padLeft - padRight), Math.max(0, boxH - padTop - padBottom))
      ctx.clip()
    }
    ctx.textBaseline = 'middle'
    ctx.textAlign = (align === 'center' ? 'center' : align === 'right' ? 'right' : 'left') as CanvasTextAlign
    const textX = align === 'left' ? boxX + padLeft : align === 'right' ? boxX + boxW - padRight : boxX + boxW / 2
    const baseColor = style.color || 'rgb(255,255,255)'
    ctx.fillStyle = paintValue(ctx, baseColor, rect, 'rgb(255,255,255)')
    const rawLines = text.split('\n')
    finalLines.forEach((line, index) => {
      const textY = boxY + padTop + index * lineHeight + lineHeight / 2
      if (richCanRender && rawLines[index] !== undefined && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(rawLines[index]!)) {
        const segments = parseSankeyRichLine(ctx, rawLines[index]!, richMap, baseFont, baseColor)
        const lineWidth = segments.reduce((sum, seg) => sum + seg.width, 0)
        let x = align === 'right' ? textX - lineWidth : align === 'center' ? textX - lineWidth / 2 : textX
        for (const seg of segments) {
          ctx.save()
          ctx.font = seg.font
          ctx.fillStyle = paintValue(ctx, seg.style.color ?? baseColor, { x, y: textY - lineHeight / 2, width: Math.max(1, seg.width), height: lineHeight }, 'rgb(255,255,255)')
          ctx.textAlign = 'left'
          ctx.fillText(seg.text, x, textY)
          ctx.restore()
          x += seg.width
        }
      } else {
        ctx.font = baseFont
        ctx.fillStyle = paintValue(ctx, baseColor, rect, 'rgb(255,255,255)')
        ctx.fillText(line, textX, textY)
      }
    })
    if (clipNeeded) ctx.restore()
    ctx.restore()
  }
  const drawCode = String(style.draw || '').trim()
  if (drawCode) {
    const info = {
      data: raw,
      node: raw,
      rect,
      labelRect: rect,
      content: text,
      text,
      value: node.value,
      style,
      defaultDraw: paintLabel,
    }
    callListFunction(drawCode, ['g', 'info', 'data', 'view'], [ctx, info, raw, view])
  } else paintLabel()
  void images
}

function drawSankeyTitle(ctx: CanvasRenderingContext2D, node: Node2D, config: SankeyChartConfig): void {
  const title = String(config.title || '').trim()
  if (!title) return
  const style = asRecord(config.labelStyle)
  const font = String(style.titleFont || '24px sans-serif')
  const lineHeight = Math.max(1, num(style.titleLineHeight, 60))
  const align = String(style.titleAlign || 'left')
  const gap = Math.max(0, num(style.titleGap, 0))
  ctx.save()
  ctx.font = font
  ctx.fillStyle = colorToCss(style.titleColor || 'rgb(255,255,255)', '#fff')
  ctx.textBaseline = 'middle'
  ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
  const x = align === 'center' ? node.width / 2 : align === 'right' ? Math.max(0, node.width - gap) : Math.max(0, gap)
  ctx.fillText(title, x, Math.max(12, lineHeight / 2))
  ctx.restore()
}

function drawSankeyLoading(ctx: CanvasRenderingContext2D, node: Node2D, config: SankeyChartConfig, images: SankeyImageMap): void {
  const style = asRecord(config.loadingStyle)
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  if (hasPaintValue(style.background)) {
    ctx.save()
    ctx.fillStyle = paintValue(ctx, style.background, { x: 0, y: 0, width, height }, 'rgba(28,37,48,0.8)')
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
    ctx.restore()
  }
}

function flowText(link: SankeyLinkData, config: SankeyChartConfig, view: Record<string, unknown>): string {
  const style = linkLabelStyle(link, config)
  let template = String(style.formatter || '{c}')
  const code = String(style.getFormatter || '').trim()
  if (code) {
    const custom = callListFunction(code, ['info', 'data', 'view'], [
      { sourceData: link.sourceNode.raw, targetData: link.targetNode.raw, value: link.value },
      link.raw,
      view,
    ])
    if (custom !== undefined && custom !== null) template = String(custom)
  }
  return template
    .replace(/\{a\}/g, link.sourceNode.name)
    .replace(/\{b\}/g, link.targetNode.name)
    .replace(/\{c\}/g, String(link.value))
}

export function drawSankeyChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: ReturnType<typeof import('./sankeyChartStyle').resolveSankeyLayout>,
  config: SankeyChartConfig,
  images: SankeyImageMap,
  options: { progress?: number; hover?: SankeyHover; selected?: Set<string>; flowProgress?: number } = {},
): void {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const view = { width, height, id: node.id, name: node.name }
  const progress = clamp(options.progress ?? 1, 0, 1)
  if (config.loading) {
    drawSankeyLoading(ctx, node, config, images)
    return
  }
  const hover = options.hover ?? null
  const selected = options.selected ?? new Set<string>()
  const hoverNode = hover?.type === 'node' || hover?.type === 'label' ? hover.node ?? null : null
  const hoverEdge = hover?.type === 'edge' ? hover.link ?? null : null
  const hoverActive = Boolean(hoverNode || hoverEdge)
  const selectedActive = selected.size > 0
  const hoverConfig = asRecord(config.hoverStyle)
  const selectConfig = asRecord(config.selectStyle)
  const hoverFocus = hoverActive ? String(hoverConfig.focus || 'adjacency') : 'none'
  const selectFocus = selectedActive ? String(selectConfig.focus || 'adjacency') : 'none'
  const hoverBlur = clamp(num(hoverConfig.blurOpacity, 0.2), 0, 1)
  const selectBlur = clamp(num(selectConfig.blurOpacity, 0.2), 0, 1)
  const hoverLineOpacity = clamp(num(hoverConfig.lineOpacity, 0.8), 0, 1)
  const selectLineOpacity = clamp(num(selectConfig.lineOpacity, 0.8), 0, 1)

  const collectActive = (focus: string, anchorNodes: SankeyNodeData[], anchorEdges: SankeyLinkData[]) => {
    const nodeSet = new Set<SankeyNodeData>()
    const edgeSet = new Set<SankeyLinkData>()
    for (const node of anchorNodes) nodeSet.add(node)
    for (const edge of anchorEdges) edgeSet.add(edge)
    if (focus === 'adjacency') {
      for (const node of anchorNodes) {
        for (const edge of node.inLinks) {
          edgeSet.add(edge)
          nodeSet.add(edge.sourceNode)
          nodeSet.add(edge.targetNode)
        }
        for (const edge of node.outLinks) {
          edgeSet.add(edge)
          nodeSet.add(edge.sourceNode)
          nodeSet.add(edge.targetNode)
        }
      }
    } else if (focus === 'self') {
      for (const edge of anchorEdges) edgeSet.add(edge)
    }
    return { nodeSet, edgeSet }
  }
  const selectedNodes = layout.nodes.filter((n) => selected.has(n.name) || selected.has(String(n.index)))
  const active = { nodeSet: new Set<SankeyNodeData>(), edgeSet: new Set<SankeyLinkData>() }
  if (hoverNode) {
    const hoverSets = collectActive(hoverFocus, [hoverNode], [])
    for (const n of hoverSets.nodeSet) active.nodeSet.add(n)
    for (const e of hoverSets.edgeSet) active.edgeSet.add(e)
  } else if (hoverEdge) {
    active.nodeSet.add(hoverEdge.sourceNode)
    active.nodeSet.add(hoverEdge.targetNode)
    active.edgeSet.add(hoverEdge)
  }
  const selectedActiveSets = collectActive(selectFocus, selectedNodes, [])
  for (const n of selectedActiveSets.nodeSet) active.nodeSet.add(n)
  for (const e of selectedActiveSets.edgeSet) active.edgeSet.add(e)
  const hasFocus = (hoverActive && hoverFocus !== 'none') || (selectedActive && selectFocus !== 'none')
  const blurForNode = (n: SankeyNodeData): number => {
    if (!hasFocus || active.nodeSet.has(n)) return 1
    return (hoverActive && hoverFocus !== 'none' ? hoverBlur : selectBlur)
  }
  const blurForEdge = (link: SankeyLinkData): number => {
    if (!hasFocus || active.edgeSet.has(link)) return 1
    return (hoverActive && hoverFocus !== 'none' ? hoverBlur : selectBlur)
  }
  const selectedNodeSet = new Set(selectedNodes)

  const nodeStyles = new Map<SankeyNodeData, SankeyRecord>()
  for (const n of layout.nodes) {
    nodeStyles.set(n, nodeItemStyle(n, config, hoverNode === n, selectedNodeSet.has(n)))
  }

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  drawSankeyTitle(ctx, node, config)
  if (progress < 1) {
    ctx.beginPath()
    ctx.rect(0, 0, width * progress, height)
    ctx.clip()
  }
  // edges
  for (const link of layout.links) {
    const disabled = asRecord(link.raw).disabled === true
    const edgeHovered = !disabled && hoverEdge === link
    const edgeSelected = !disabled && selectedNodes.some((n) => n === link.sourceNode || n === link.targetNode)
    let alpha = blurForEdge(link)
    if (disabled) alpha *= 0.45
    if (edgeHovered) alpha *= hoverLineOpacity
    else if (edgeSelected && selectedActive) alpha *= selectLineOpacity
    drawEdge(ctx, link, config, nodeStyles, edgeHovered ? link : null, edgeSelected, progress * alpha)
  }
  // nodes
  for (const n of layout.nodes) {
    const style = nodeStyles.get(n) ?? {}
    const color = nodeColor(style, n, config)
    const alpha = progress * blurForNode(n)
    const rect = { x: n.x, y: n.y, width: Math.max(1, n.dx), height: Math.max(1, n.dy) }
    ctx.save()
    ctx.globalAlpha = alpha
    const shadowBlur = Math.max(0, num(style.shadowBlur, 0))
    if (shadowBlur > 0 && hasPaintValue(style.shadowColor)) {
      ctx.shadowColor = solidColor(style.shadowColor, 'rgba(0,0,0,0.35)')
      ctx.shadowBlur = shadowBlur
      ctx.shadowOffsetX = num(style.shadowOffsetX, 0)
      ctx.shadowOffsetY = num(style.shadowOffsetY, 0)
    }
    const paintNode = () => {
      ctx.save()
      roundRect(ctx, n.x, n.y, rect.width, rect.height, style.cornerRadius)
      ctx.fillStyle = paintValue(ctx, color, rect, '#69c1f2')
      ctx.fill()
      ctx.restore()
      const bw = Math.max(0, num(style.borderWidth, 0))
      if (bw > 0 && hasPaintValue(style.borderColor)) {
        ctx.save()
        roundRect(ctx, n.x, n.y, rect.width, rect.height, style.cornerRadius)
        ctx.lineWidth = bw
        ctx.strokeStyle = paintValue(ctx, style.borderColor, rect, '#fff')
        const cap = String(style.borderCap || 'butt')
        ctx.lineCap = cap === 'round' || cap === 'square' ? cap : 'butt'
        const join = String(style.borderJoin || 'miter')
        ctx.lineJoin = join === 'round' || join === 'bevel' ? join : 'miter'
        const pattern = Array.isArray(style.borderPattern) ? style.borderPattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
        if (pattern.length > 0) {
          ctx.setLineDash(pattern.length === 1 ? [pattern[0]!, pattern[0]!] : pattern)
          ctx.lineDashOffset = num(style.borderDashOffset, 0)
        }
        ctx.stroke()
        ctx.restore()
      }
    }
    const drawCode = String(style.draw || '').trim()
    if (drawCode) {
      callListFunction(drawCode, ['g', 'info', 'data', 'view'], [
        ctx,
        { data: n.raw, node: n.raw, rect, style, value: n.value, defaultDraw: paintNode },
        n.raw,
        view,
      ])
    } else paintNode()
    ctx.restore()
  }
  // labels
  for (const n of layout.nodes) {
    const style = nodeLabelStyle(n, config, hoverNode === n, selectedNodeSet.has(n))
    const alpha = progress * blurForNode(n)
    ctx.save()
    ctx.globalAlpha = alpha
    drawNodeLabel(ctx, n, style, view, images)
    ctx.restore()
  }
  // flow animation
  if (config.flowAnimateEnable && progress >= 1) {
    const phase = clamp(options.flowProgress ?? 0.5, 0, 1)
    const particleStyle = asRecord(config.flowParticleStyle)
    layout.links.forEach((link) => {
      const flowStyle = linkLabelStyle(link, config)
      const fontSize = parseFont(String(flowStyle.font || '14px sans-serif, Arial')).fontSize
      const text = flowText(link, config, view)
      if (text) {
        const point = linkPoint(link, config, phase)
        ctx.save()
        ctx.globalAlpha = progress * clamp(num(flowStyle.opacity, 1), 0, 1)
        ctx.fillStyle = paintValue(ctx, flowStyle.color || '#fff', { x: point.x - 40, y: point.y - 10, width: 80, height: 20 }, '#fff')
        ctx.font = fontString(String(flowStyle.font || `${fontSize}px sans-serif, Arial`))
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.translate(point.x, point.y)
        ctx.rotate(point.angle)
        ctx.fillText(text, 0, 0)
        ctx.restore()
      }
      if (hasPaintValue(particleStyle.color) || num(particleStyle.size, 0) > 0 || num(particleStyle.density, 0) > 0) {
        const size = Math.max(1, num(particleStyle.size, 3))
        const opacity = clamp(num(particleStyle.opacity, 0.8), 0, 1)
        const density = Math.max(1, Math.round(num(particleStyle.density, 1)))
        ctx.save()
        ctx.fillStyle = paintValue(ctx, particleStyle.color || '#fff', { x: 0, y: 0, width: 16, height: 16 }, '#fff')
        ctx.globalAlpha = progress * opacity
        for (let k = 0; k < density; k += 1) {
          const t = (phase + k / density) % 1
          const point = linkPoint(link, config, t)
          ctx.beginPath()
          ctx.arc(point.x, point.y, size, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
    })
  }
  ctx.restore()
}

let scratchCtx: CanvasRenderingContext2D | null = null
function getScratchContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null
  if (!scratchCtx) {
    const canvas = document.createElement('canvas')
    scratchCtx = canvas.getContext('2d')
  }
  return scratchCtx
}
function pointInLink(link: SankeyLinkData, config: SankeyChartConfig, x: number, y: number): boolean {
  const ctx = getScratchContext()
  if (ctx) {
    ctx.save()
    try {
      linkPath(ctx, link, config)
      return ctx.isPointInPath(x, y)
    } finally {
      ctx.restore()
    }
  }
  const g = linkGeometry(link, config)
  const samples = 24
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let i = 0; i <= samples; i += 1) {
    const point = linkPoint(link, config, i / samples)
    const edge = g.vertical ? g.thickness : g.thickness
    const half = edge / 2
    minX = Math.min(minX, point.x - half)
    maxX = Math.max(maxX, point.x + half)
    minY = Math.min(minY, point.y - half)
    maxY = Math.max(maxY, point.y + half)
  }
  return x >= minX && x <= maxX && y >= minY && y <= maxY
}

export function findSankeyHit(
  layout: ReturnType<typeof import('./sankeyChartStyle').resolveSankeyLayout>,
  chartHeight: number,
  x: number,
  y: number,
  config?: SankeyChartConfig,
): SankeyHover {
  void chartHeight
  for (const n of layout.nodes) {
    const b = n.labelBox
    if (b.width > 0 && x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) return { type: 'label', node: n }
  }
  for (const n of layout.nodes) {
    if (x >= n.x && x <= n.x + n.dx && y >= n.y && y <= n.y + n.dy) return { type: 'node', node: n }
  }
  if (config) {
    for (let i = layout.links.length - 1; i >= 0; i -= 1) {
      const link = layout.links[i]!
      if (asRecord(link.raw).disabled === true) continue
      if (pointInLink(link, config, x, y)) return { type: 'edge', link }
    }
  }
  return null
}
