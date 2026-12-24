import type { Node2D } from '@twin-studio/schema'
import { parsePaint } from './GradientColorPicker'
import { compileListFunction } from './listStyle'
import { getRankItems, RANK_CHART_DEFAULT_ICONS, type RankChartConfig, type RankSnapshot, type RankSourceItem } from './rankChartStyle'
import { VECTOR_ICON_CATALOG } from './vector-icons'

export type RankImageMap = Record<string, HTMLImageElement | null>
export interface RankRowLayout { item: RankSourceItem; index: number; rank: number; backgroundIndex: number; rankIcon?: string; x: number; y: number; width: number; height: number; fullWidth: number; color: string }
export interface RankAnimationRowInput { item: RankSourceItem; index: number; rankIcon?: string; offsetY?: number }
export interface RankLayout {
  snapshot: RankSnapshot | null
  rows: RankRowLayout[]
  plot: { x: number; y: number; width: number; height: number }
  padding: [number, number, number, number]
  maxNum: number
  ticks: number[]
  axisBaseline: number
  axisPosition: 'top' | 'bottom'
}

function asRecord(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }
function num(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }
function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') { const l = v.trim().toLowerCase(); if (['false', '0', 'no', 'off', ''].includes(l)) return false; if (['true', '1', 'yes', 'on'].includes(l)) return true }
  return fallback
}
function parseFont(font: string): { fontSize: number; fontFamily: string; fontWeight: string } {
  const raw = (font || '12px arial, sans-serif').trim(); let rest = raw; let fontWeight = 'normal'
  if (/^bold\s+/i.test(rest)) { fontWeight = 'bold'; rest = rest.replace(/^bold\s+/i, '') }
  const m = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(rest)
  return { fontSize: m ? Math.max(6, Number(m[1]) || 12) : 12, fontFamily: m ? m[2]!.trim() : rest || 'arial, sans-serif', fontWeight }
}
function cornerRadii(radius: unknown, fallback = 0): [number, number, number, number] {
  if (Array.isArray(radius)) {
    return [num(radius[0], 0), num(radius[1], 0), num(radius[2], 0), num(radius[3], 0)]
  }
  const r = num(radius, fallback)
  return [r, r, r, r]
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: unknown, fallback = 0) {
  const [rtl, rtr, rbr, rbl] = cornerRadii(radius, fallback)
  const limit = Math.min(Math.abs(w) / 2, Math.abs(h) / 2)
  const tl = Math.max(0, Math.min(rtl, limit)), tr = Math.max(0, Math.min(rtr, limit)), br = Math.max(0, Math.min(rbr, limit)), bl = Math.max(0, Math.min(rbl, limit))
  ctx.beginPath()
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + w - tr, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr)
  ctx.lineTo(x + w, y + h - br)
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h)
  ctx.lineTo(x + bl, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl)
  ctx.lineTo(x, y + tl)
  ctx.quadraticCurveTo(x, y, x + tl, y)
  ctx.closePath()
}
function parseDashPattern(v: unknown): number[] {
  const list = Array.isArray(v) ? v.map((x) => Number(x)) : typeof v === 'string' ? v.split(/[,\s]+/).map((x) => Number(x)) : []
  return list.filter((x) => Number.isFinite(x) && x >= 0)
}
function applyDash(ctx: CanvasRenderingContext2D, style: Record<string, any>) {
  const pattern = parseDashPattern(style.pattern)
  ctx.setLineDash(pattern)
  ctx.lineDashOffset = num(style.dashOffset, 0)
}
function paintRank(ctx: CanvasRenderingContext2D, value: unknown, rect: { x: number; y: number; width: number; height: number }, fallback: string): string | CanvasGradient {
  if (Array.isArray(value)) {
    const kind = String(value[0] ?? '')
    const stops: Array<{ position: number; color: string }> = []
    for (let i = 5; i + 1 < value.length; i += 2) {
      const color = String(value[i + 1] ?? '').trim()
      if (!color) continue
      stops.push({ position: Math.max(0, Math.min(1, num(value[i], 0))), color })
    }
    if (stops.length > 0 && (kind === 'linear' || kind === 'radial')) {
      const maxR = Math.max(1, Math.max(Math.abs(rect.width), Math.abs(rect.height)))
      const grad = kind === 'radial'
        ? ctx.createRadialGradient(rect.x + rect.width / 2, rect.y + rect.height / 2, 0, rect.x + rect.width / 2, rect.y + rect.height / 2, maxR / 2)
        : ctx.createLinearGradient(
            rect.x + num(value[1], 0) * rect.width,
            rect.y + num(value[2], 0) * rect.height,
            rect.x + num(value[3], 1) * rect.width,
            rect.y + num(value[4], 0) * rect.height,
          )
      for (const stop of stops) grad.addColorStop(stop.position, stop.color)
      return grad
    }
    return fallback
  }
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return fallback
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
    for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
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
  for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
}
function splitLines(text: string): string[] { return String(text ?? '').split('\n') }
function measureTextBlock(ctx: CanvasRenderingContext2D, lines: string[], lineHeight: number): { width: number; height: number } {
  let width = 0
  for (const line of lines) width = Math.max(width, ctx.measureText(line).width)
  return { width, height: Math.max(1, lines.length) * lineHeight }
}
function drawTextLines(ctx: CanvasRenderingContext2D, lines: string[], x: number, centerY: number, lineHeight: number) {
  const startY = centerY - ((lines.length - 1) * lineHeight) / 2
  lines.forEach((line, i) => ctx.fillText(line, x, startY + i * lineHeight))
}
function callRankFunction(code: string | undefined, argNames: string[], args: unknown[]): { called: boolean; value: any } {
  const trimmed = (code ?? '').trim()
  if (!trimmed) return { called: false, value: undefined }
  const fn = compileListFunction(trimmed, argNames)
  if (!fn) return { called: false, value: undefined }
  try { return { called: true, value: fn(...args) } } catch (error) { console.warn('[rank] function failed:', error); return { called: true, value: undefined } }
}

function buildTicks(config: RankChartConfig): number[] {
  const axis = asRecord(config.xAxisStyle)
  const maxNum = Math.max(1, num(config.maxNum, 1))
  const splitRaw = num(axis.splitNumber, 0)
  const split = splitRaw > 0 ? Math.max(1, Math.round(splitRaw)) : 5
  let interval = maxNum / split
  const minInterval = num(axis.minInterval, 0)
  if (minInterval > 0) interval = Math.max(interval, minInterval)
  const count = Math.floor(maxNum / interval + 1e-9)
  if (count < 1) return [0, maxNum]
  const ticks = Array.from({ length: count + 1 }, (_, i) => Math.round(i * interval * 1e6) / 1e6)
  if (ticks[ticks.length - 1]! < maxNum - 1e-6) ticks.push(maxNum)
  return ticks
}
function axisBandHeight(config: RankChartConfig): number {
  const axis = asRecord(config.xAxisStyle)
  const label = asRecord(axis.axisLabel)
  const tick = asRecord(axis.axisTick)
  const font = parseFont(String(label.font || '12px arial, sans-serif'))
  const lineHeight = num(label.lineHeight, 0) || Math.ceil(font.fontSize * 1.2)
  const labelH = bool(label.visible, true) ? lineHeight : 0
  const tickLen = bool(tick.visible, true) ? Math.max(0, num(tick.length, 3)) : 0
  const gap = bool(label.visible, true) ? Math.max(0, num(label.axisGap, 2)) : 0
  const manual = num(axis.size, 0)
  if (manual > 0) return manual
  return Math.max(0, tickLen + gap + labelH + Math.max(0, num(axis.extendSize, 0)))
}

export function resolveRankChartLayout(node: Node2D, config: RankChartConfig, snapshotIndex = 0, animatedRows?: RankAnimationRowInput[]): RankLayout {
  const items = getRankItems(node)
  const snapshot = items[Math.min(Math.max(0, snapshotIndex), Math.max(0, items.length - 1))] ?? null
  const padding = config.padding as [number, number, number, number]
  const [pt, pr, pb, pl] = padding
  const axis = asRecord(config.xAxisStyle)
  const axisPosition: 'top' | 'bottom' = axis.position === 'top' ? 'top' : 'bottom'
  const bodyGap = Math.max(0, num(axis.bodyGap, 2))
  const maxNum = Math.max(1, num(config.maxNum, 1))
  const ticks = buildTicks(config)
  const band = axisBandHeight(config)
  const topReserve = axisPosition === 'top' ? band + bodyGap : 0
  const bottomNeeded = axisPosition === 'bottom' ? band + bodyGap : 0
  const bottomOverflow = Math.max(0, bottomNeeded - pb)
  const plotX = pl
  const plotY = pt + topReserve
  const plotW = Math.max(0, node.width - pl - pr)
  const plotH = Math.max(0, node.height - plotY - pb - bottomOverflow)
  const plot = { x: plotX, y: plotY, width: plotW, height: plotH }
  const axisBaseline = axisPosition === 'top' ? plot.y - bodyGap : plot.y + plot.height + bodyGap
  const maxNumSafe = Math.max(1, maxNum)
  const rankIcons = Array.isArray(config.rankIcons) && config.rankIcons.length > 0 ? config.rankIcons : RANK_CHART_DEFAULT_ICONS
  const rowStep = Math.max(2, num(config.barHeight, 20)) + Math.max(0, num(config.barLineGap, 15))
  const rows: RankRowLayout[] = []
  if (animatedRows) {
    animatedRows.forEach((entry, rank) => {
      const item = entry.item
      const barW = Math.max(0, Math.min(plot.width, (Math.max(0, num(item.num, 0)) / maxNumSafe) * plot.width))
      const color = String((config.colors[entry.index % Math.max(1, config.colors.length)] ?? '#69c1f2'))
      rows.push({
        item, index: entry.index, rank, backgroundIndex: rank, rankIcon: entry.rankIcon,
        x: plot.x, y: plot.y + rank * rowStep + num(entry.offsetY, 0), width: barW, height: num(config.barHeight, 20), fullWidth: plot.width, color,
      })
    })
  } else {
    const source = snapshot ? snapshot.dataSource.filter((it) => it.visible !== false && (!config.ignoreZero || it.num !== 0)) : []
    source.forEach((item, index) => {
      const rankIcon = config.rankIconFollow ? rankIcons[index] ?? undefined : undefined
      const barW = Math.max(0, Math.min(plot.width, (Math.max(0, num(item.num, 0)) / maxNumSafe) * plot.width))
      const color = String((config.colors[index % Math.max(1, config.colors.length)] ?? '#69c1f2'))
      rows.push({
        item, index, rank: index, backgroundIndex: index, rankIcon,
        x: plot.x, y: plot.y + index * rowStep, width: barW, height: num(config.barHeight, 20), fullWidth: plot.width, color,
      })
    })
  }
  return { snapshot, rows, plot, padding, maxNum: maxNumSafe, ticks, axisBaseline, axisPosition }
}

function formatTickNumber(value: number, precision: unknown): string {
  if (precision !== null && precision !== undefined && Number.isFinite(Number(precision)) && String(precision).trim() !== '') {
    return value.toFixed(Math.max(0, Math.min(10, Math.round(Number(precision)))))
  }
  return String(Math.round(value * 1e6) / 1e6)
}
function resolveTickLabel(style: Record<string, any>, tick: number, index: number, node: Node2D, view: Record<string, unknown>): string {
  let text = formatTickNumber(tick, style.precision)
  const getFormatter = callRankFunction(String(style.getFormatter ?? ''), ['info', 'data', 'view'], [{ value: tick, tick, index, text }, node, view])
  if (getFormatter.called && getFormatter.value !== undefined && getFormatter.value !== null) return String(getFormatter.value)
  const formatter = String(style.formatter ?? '')
  if (formatter) {
    text = formatter.replace(/\{value\}/g, text).replace(/\{a\}/g, text).replace(/\{b\}/g, text)
  }
  return text
}
function drawRankAxis(ctx: CanvasRenderingContext2D, node: Node2D, layout: RankLayout, config: RankChartConfig, images: RankImageMap) {
  const axis = asRecord(config.xAxisStyle)
  if (!bool(axis.visible, true)) return
  const { plot, ticks, maxNum, axisBaseline, axisPosition } = layout
  const position = axisPosition
  const splitLine = asRecord(axis.splitLine)
  const axisLine = asRecord(axis.axisLine)
  const axisTick = asRecord(axis.axisTick)
  const axisLabel = asRecord(axis.axisLabel)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const tickX = (value: number) => plot.x + (maxNum > 0 ? value / maxNum : 0) * plot.width
  const splitInterval = Math.max(1, Math.round(num(splitLine.interval, 0) || 1))
  if (bool(splitLine.visible, false)) {
    const areaWidth = Math.max(0, num(splitLine.areaWidth, 0))
    const areaColor = splitLine.areaColor
    const areaImage = String(splitLine.areaImage ?? '')
    const areaImg = areaImage ? images[areaImage] : null
    const paintSplitArea = (x: number) => {
      if (!(areaWidth > 0) || (!areaColor && !areaImage)) return
      const bandW = Math.max(1, areaWidth > 1 ? areaWidth : Math.max(1, (plot.width / Math.max(1, ticks.length - 1)) * areaWidth))
      ctx.save()
      if (areaImage && areaImg && areaImg.naturalWidth > 0) ctx.drawImage(areaImg, x - bandW / 2, plot.y, bandW, plot.height)
      else {
        ctx.fillStyle = paintRank(ctx, areaColor, { x: x - bandW / 2, y: plot.y, width: bandW, height: plot.height }, 'transparent')
        ctx.fillRect(x - bandW / 2, plot.y, bandW, plot.height)
      }
      ctx.restore()
    }
    ticks.forEach((tick, idx) => {
      if (idx % splitInterval !== 0) return
      const x = tickX(tick)
      paintSplitArea(x)
      ctx.save()
      ctx.strokeStyle = paintRank(ctx, splitLine.color, { x: plot.x, y: plot.y, width: plot.width, height: plot.height }, 'rgba(145,175,255,0.30)')
      ctx.lineWidth = Math.max(0, num(splitLine.width, 1))
      applyDash(ctx, splitLine)
      ctx.beginPath(); ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.height); ctx.stroke(); ctx.restore()
    })
    const minorCount = Math.max(0, Math.round(num(splitLine.minorLineCount, 0)))
    const minorStyle = asRecord(splitLine.minorLineStyle)
    if (minorCount > 0 && num(minorStyle.width, 1) > 0 && minorStyle.color) {
      ctx.save()
      ctx.strokeStyle = paintRank(ctx, minorStyle.color, { x: plot.x, y: plot.y, width: plot.width, height: plot.height }, 'transparent')
      ctx.lineWidth = Math.max(0, num(minorStyle.width, 1))
      applyDash(ctx, minorStyle)
      ctx.beginPath()
      for (let i = 1; i < ticks.length; i += 1) {
        const x0 = tickX(ticks[i - 1]!), x1 = tickX(ticks[i]!)
        for (let n = 1; n <= minorCount; n += 1) {
          const x = x0 + ((x1 - x0) * n) / (minorCount + 1)
          ctx.moveTo(x, plot.y); ctx.lineTo(x, plot.y + plot.height)
        }
      }
      ctx.stroke(); ctx.restore()
    }
  }
  if (bool(axisLine.visible, true)) {
    ctx.save()
    ctx.strokeStyle = paintRank(ctx, axisLine.color, { x: plot.x, y: axisBaseline, width: plot.width, height: 1 }, 'rgba(0,128,255,0.50)')
    ctx.lineWidth = Math.max(0, num(axisLine.width, 1))
    applyDash(ctx, axisLine)
    ctx.beginPath(); ctx.moveTo(plot.x, axisBaseline); ctx.lineTo(plot.x + plot.width, axisBaseline); ctx.stroke(); ctx.restore()
  }
  const tickInterval = Math.max(1, Math.round(num(axisTick.interval, 0) || 1))
  const tickVisible = bool(axisTick.visible, true)
  const tickLength = Math.max(0, num(axisTick.length, 3))
  if (tickVisible) {
    ctx.save()
    ctx.strokeStyle = paintRank(ctx, axisTick.color, { x: plot.x, y: plot.y, width: plot.width, height: plot.height }, 'rgba(0,128,255,0.50)')
    ctx.lineWidth = Math.max(0, num(axisTick.width, 1))
    applyDash(ctx, axisTick)
    ctx.beginPath()
    ticks.forEach((tick, idx) => {
      if (idx % tickInterval !== 0) return
      const x = tickX(tick)
      const inside = bool(axisTick.inside, false)
      const up = position === 'top' ? !inside : inside
      ctx.moveTo(x, axisBaseline); ctx.lineTo(x, axisBaseline + (up ? -tickLength : tickLength))
    })
    ctx.stroke(); ctx.restore()
  }
  if (!bool(axisLabel.visible, true)) return
  const font = parseFont(String(axisLabel.font || '12px arial, sans-serif'))
  const labelLineHeight = num(axisLabel.lineHeight, 0) || Math.ceil(font.fontSize * 1.2)
  const axisGap = Math.max(0, num(axisLabel.axisGap, 2))
  const labelInterval = Math.max(1, Math.round(num(axisLabel.interval, 0) || 1))
  const angle = num(axisLabel.angle, 0)
  const tickOuter = tickVisible && !bool(axisTick.inside, false) ? tickLength : 0
  const labelOffsetX = num(axisLabel.offsetX, 0)
  const labelOffsetY = num(axisLabel.offsetY, 0)
  const labelColor = axisLabel.color ?? 'rgb(121,165,209)'
  ticks.forEach((tick, idx) => {
    if (idx % labelInterval !== 0) return
    const text = resolveTickLabel(axisLabel, tick, idx, node, view)
    const lines = splitLines(text)
    ctx.save()
    ctx.font = `${font.fontWeight} ${font.fontSize}px ${font.fontFamily}`
    const metrics = measureTextBlock(ctx, lines, labelLineHeight)
    const padding = Array.isArray(axisLabel.padding) ? axisLabel.padding.map((v: unknown) => num(v, 0)) : [0, 0, 0, 0]
    const padTop = padding[0] ?? 0, padRight = padding[1] ?? 0, padBottom = padding[2] ?? 0, padLeft = padding[3] ?? 0
    const boxW = num(axisLabel.width, 0) > 0 ? num(axisLabel.width, 0) : metrics.width + padLeft + padRight
    const boxH = num(axisLabel.height, 0) > 0 ? num(axisLabel.height, 0) : metrics.height + padTop + padBottom
    const centerY = position === 'bottom'
      ? axisBaseline + tickOuter + axisGap + labelOffsetY + boxH / 2
      : axisBaseline - tickOuter - axisGap + labelOffsetY - boxH / 2
    const anchorX = tickX(tick) + labelOffsetX
    const drawInfo = { text, value: tick, tick, index: idx, rect: { x: anchorX - boxW / 2, y: centerY - boxH / 2, width: boxW, height: boxH }, params: axisLabel }
    const custom = callRankFunction(String(axisLabel.draw ?? ''), ['g', 'info', 'data', 'view'], [ctx, drawInfo, node, view])
    if (!custom.called) {
      ctx.translate(anchorX, centerY)
      if (angle) ctx.rotate((angle * Math.PI) / 180)
      const boxX = -boxW / 2, boxY = -boxH / 2
      const background = axisLabel.background
      const radius = Math.max(0, num(axisLabel.cornerRadius, 0))
      ctx.save()
      if (background) {
        ctx.fillStyle = paintRank(ctx, background, { x: boxX, y: boxY, width: boxW, height: boxH }, 'transparent')
        roundRect(ctx, boxX, boxY, boxW, boxH, radius); ctx.fill()
      }
      if (num(axisLabel.borderWidth, 0) > 0 && axisLabel.borderColor) {
        ctx.strokeStyle = paintRank(ctx, axisLabel.borderColor, { x: boxX, y: boxY, width: boxW, height: boxH }, 'transparent')
        ctx.lineWidth = Math.max(0, num(axisLabel.borderWidth, 0))
        applyDash(ctx, { pattern: axisLabel.borderPattern, dashOffset: axisLabel.borderDashOffset })
        roundRect(ctx, boxX, boxY, boxW, boxH, radius); ctx.stroke()
      }
      ctx.restore()
      const shadowBlur = Math.max(0, num(axisLabel.shadowBlur, 0))
      if (shadowBlur > 0 && axisLabel.shadowColor) {
        ctx.shadowColor = String(axisLabel.shadowColor); ctx.shadowBlur = shadowBlur
        ctx.shadowOffsetX = num(axisLabel.shadowOffsetX, 0); ctx.shadowOffsetY = num(axisLabel.shadowOffsetY, 0)
      }
      ctx.fillStyle = paintRank(ctx, labelColor, { x: boxX, y: boxY, width: boxW, height: boxH }, 'rgb(121,165,209)')
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      drawTextLines(ctx, lines, 0, 0, labelLineHeight)
    }
    ctx.restore()
  })
}

function drawRankLoading(ctx: CanvasRenderingContext2D, node: Node2D, config: RankChartConfig, images: RankImageMap) {
  const ls = asRecord(config.loadingStyle)
  const rect = { x: 0, y: 0, width: node.width, height: node.height }
  const background = ls.background
  if (background) {
    ctx.save(); ctx.fillStyle = paintRank(ctx, background, rect, 'rgba(28,37,48,0.80)'); ctx.fillRect(0, 0, node.width, node.height); ctx.restore()
  }
  const w = Math.max(1, num(ls.width, 64)), h = Math.max(1, num(ls.height, 64))
  const x = node.width / 2 - w / 2 + num(ls.offsetX, 0)
  const y = node.height / 2 - h / 2 + num(ls.offsetY, 0)
  const key = String(ls.image ?? '')
  const img = key ? images[key] : null
  if (img && img.naturalWidth > 0) ctx.drawImage(img, x, y, w, h)
}

function drawRankIcon(ctx: CanvasRenderingContext2D, _node: Node2D, row: RankRowLayout, barW: number, config: RankChartConfig, images: RankImageMap) {
  const iconStyle = asRecord(config.iconStyle)
  if (!bool(iconStyle.visible, true)) return
  const iw = Math.max(0, num(iconStyle.width, 16)), ih = Math.max(0, num(iconStyle.height, 16))
  if (iw <= 0 || ih <= 0) return
  const pos = String(iconStyle.position || 'barLeft')
  const offsetX = num(iconStyle.offsetX, 0), offsetY = num(iconStyle.offsetY, 0)
  let ix = row.x
  if (pos === 'barLeft') ix = row.x - iw + offsetX
  else if (pos === 'inBar') ix = row.x + barW - iw + offsetX
  else if (pos === 'barRight') ix = row.x + barW + offsetX
  const iy = row.y + (row.height - ih) / 2 + offsetY
  if (pos === 'inBar' && !(barW >= iw - offsetX)) return
  const key = row.rankIcon ?? row.item.icon ?? ''
  if (!key) return
  const bgKey = String(iconStyle.backgroundImage ?? '')
  const bgW = Math.max(0, num(iconStyle.backgroundImageWidth, 0))
  const bgH = Math.max(0, num(iconStyle.backgroundImageHeight, 0))
  if (bgKey && bgW > 0 && bgH > 0) {
    const bgImg = images[bgKey]
    if (bgImg && bgImg.naturalWidth > 0) ctx.drawImage(bgImg, ix + (iw - bgW) / 2, iy + (ih - bgH) / 2, bgW, bgH)
  }
  const radius = Math.max(0, num(iconStyle.cornerRadius, 0))
  ctx.save()
  if (radius > 0) { roundRect(ctx, ix, iy, iw, ih, radius); ctx.clip() }
  const img = images[key]
  if (img && img.naturalWidth > 0) {
    ctx.drawImage(img, ix, iy, iw, ih)
  } else if (key === 'drawing.gold' || key === 'drawing.silver' || key === 'drawing.copper') {
    const colors = ['#f6c343', '#c0c6d4', '#c47a45']
    const idx = key === 'drawing.gold' ? 0 : key === 'drawing.silver' ? 1 : 2
    ctx.fillStyle = colors[idx]!; ctx.beginPath(); ctx.arc(ix + iw / 2, iy + ih / 2, Math.min(iw, ih) / 2, 0, Math.PI * 2); ctx.fill()
  } else {
    const vector = VECTOR_ICON_CATALOG.find((i) => i.id === key)
    if (vector) {
      ctx.translate(ix, iy); ctx.scale(iw / 24, ih / 24)
      ctx.fillStyle = row.color; ctx.strokeStyle = row.color; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.lineCap = 'round'
      try { ctx.fill(new Path2D(vector.path)) } catch { /* ignore */ }
    } else {
      ctx.fillStyle = row.color; ctx.beginPath(); ctx.arc(ix + iw / 2, iy + ih / 2, Math.min(iw, ih) / 2, 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.restore()
}

function drawRankDefaultRow(ctx: CanvasRenderingContext2D, node: Node2D, _layout: RankLayout, row: RankRowLayout, config: RankChartConfig, images: RankImageMap, progress: number, maxLabelWidth: number) {
  const barStyle = asRecord(config.barStyle)
  const labelStyle = asRecord(config.labelStyle)
  const numLabelStyle = asRecord(config.numLabelStyle)
  const barW = Math.max(0, row.width * progress)
  const barRect = { x: row.x, y: row.y, width: barW, height: row.height }
  const rankBackgrounds = Array.isArray(config.rankBackgrounds) ? config.rankBackgrounds : null
  const backgroundValue = rankBackgrounds && rankBackgrounds[row.backgroundIndex] !== undefined ? rankBackgrounds[row.backgroundIndex] : barStyle.background
  if (barStyle.bottomBackgroundImage || barStyle.bottomBackground) {
    ctx.save()
    const trackRect = { x: row.x, y: row.y, width: row.fullWidth, height: row.height }
    if (barStyle.bottomBackgroundImage) {
      const img = images[String(barStyle.bottomBackgroundImage)]
      if (img && img.naturalWidth > 0) ctx.drawImage(img, row.x, row.y, row.fullWidth, row.height)
    } else {
      ctx.fillStyle = paintRank(ctx, barStyle.bottomBackground, trackRect, row.color)
      roundRect(ctx, row.x, row.y, row.fullWidth, row.height, barStyle.cornerRadius, 2); ctx.fill()
    }
    ctx.restore()
  }
  ctx.save()
  const blur = Math.max(0, num(barStyle.shadowBlur, 0))
  if (blur > 0 && barStyle.shadowColor) {
    ctx.shadowColor = String(barStyle.shadowColor)
    ctx.shadowBlur = blur
    ctx.shadowOffsetX = num(barStyle.shadowOffsetX, 0)
    ctx.shadowOffsetY = num(barStyle.shadowOffsetY, 0)
  }
  ctx.fillStyle = paintRank(ctx, backgroundValue, barRect, row.color)
  roundRect(ctx, row.x, row.y, barW, row.height, barStyle.cornerRadius, 2); ctx.fill()
  ctx.restore()
  drawRankIcon(ctx, node, row, barW, config, images)
  if (bool(labelStyle.visible, true) && labelStyle.color !== '') {
    const font = parseFont(String(labelStyle.font || '12px arial, sans-serif'))
    const pos = String(labelStyle.position || 'inBar')
    const align = String(labelStyle.align || 'right')
    const offsetX = num(labelStyle.offsetX, 0), offsetY = num(labelStyle.offsetY, 0)
    const lines = splitLines(row.item.label)
    ctx.save()
    ctx.font = `${font.fontWeight} ${font.fontSize}px ${font.fontFamily}`
    const metrics = measureTextBlock(ctx, lines, Math.ceil(font.fontSize * 1.2))
    const centerY = row.y + row.height / 2 + offsetY
    let drawLabel = true
    if (pos === 'inBar' && !(barW >= metrics.width - offsetX)) drawLabel = false
    if (drawLabel) {
      let anchorX = row.x + offsetX
      let textAlign: CanvasTextAlign = 'left'
      if (pos === 'barLeft') {
        anchorX = row.x + offsetX
        if (align === 'center' && maxLabelWidth > 0) { anchorX = row.x + offsetX - maxLabelWidth / 2; textAlign = 'center' }
        else if (align === 'left' && maxLabelWidth > 0) { anchorX = row.x + offsetX - maxLabelWidth; textAlign = 'left' }
        else { textAlign = align === 'center' ? 'center' : align === 'left' ? 'left' : 'right' }
      } else if (pos === 'inBar') {
        anchorX = row.x + barW + offsetX; textAlign = 'right'
      } else {
        anchorX = row.x + barW + offsetX; textAlign = 'left'
      }
      ctx.fillStyle = paintRank(ctx, labelStyle.color, { x: row.x, y: row.y, width: row.fullWidth, height: row.height }, 'rgb(255,255,255)')
      ctx.textAlign = textAlign; ctx.textBaseline = 'middle'
      if (pos === 'inBar') {
        ctx.save(); ctx.beginPath(); ctx.rect(row.x, row.y, barW, row.height); ctx.clip()
        drawTextLines(ctx, lines, anchorX, centerY, Math.ceil(font.fontSize * 1.2))
        ctx.restore()
      } else {
        drawTextLines(ctx, lines, anchorX, centerY, Math.ceil(font.fontSize * 1.2))
      }
    }
    ctx.restore()
  }
  if (bool(numLabelStyle.visible, true) && numLabelStyle.color !== '') {
    const font = parseFont(String(numLabelStyle.font || '12px sans-serif, Arial'))
    const decimal = Math.max(0, Math.min(10, Math.round(num(numLabelStyle.decimal, 2))))
    let text = Number(row.item.num).toFixed(decimal)
    if (bool(numLabelStyle.separatorVisible, false)) {
      const sep = String(numLabelStyle.separator || ',')
      const gap = Math.max(0, num(numLabelStyle.separatorGap, 2))
      const [intPart, frac] = text.split('.')
      text = (intPart ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, sep + ' '.repeat(gap)) + (frac !== undefined ? `.${frac}` : '')
    }
    const pos = String(numLabelStyle.position || 'barRight')
    const offsetX = num(numLabelStyle.offsetX, 0), offsetY = num(numLabelStyle.offsetY, 0)
    ctx.save()
    ctx.font = `${font.fontWeight} ${font.fontSize}px ${font.fontFamily}`
    ctx.fillStyle = paintRank(ctx, numLabelStyle.color, { x: row.x, y: row.y, width: row.fullWidth, height: row.height }, 'rgb(121,165,209)')
    ctx.textBaseline = 'middle'
    let anchorX = row.x + barW + offsetX
    let textAlign: CanvasTextAlign = 'left'
    if (pos === 'barLeft') { anchorX = row.x + offsetX; textAlign = 'right' }
    else if (pos === 'inBar') { anchorX = row.x + barW + offsetX; textAlign = 'right' }
    else { anchorX = row.x + barW + offsetX; textAlign = 'left' }
    ctx.textAlign = textAlign
    ctx.fillText(text, anchorX, row.y + row.height / 2 + offsetY)
    ctx.restore()
  }
}

export function drawRankChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: RankLayout,
  config: RankChartConfig,
  images: RankImageMap,
  options: { progress?: number; hovered?: RankRowLayout | null } = {},
): void {
  if (config.loading) { drawRankLoading(ctx, node, config, images); return }
  const progress = Math.max(0, Math.min(1, options.progress ?? 1))
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const labelStyle = asRecord(config.labelStyle)
  const labelFont = parseFont(String(labelStyle.font || '12px arial, sans-serif'))
  let maxLabelWidth = 0
  if (bool(labelStyle.visible, true) && labelStyle.color !== '' && labelStyle.position === 'barLeft' && (labelStyle.align === 'left' || labelStyle.align === 'center')) {
    ctx.save()
    ctx.font = `${labelFont.fontWeight} ${labelFont.fontSize}px ${labelFont.fontFamily}`
    for (const row of layout.rows) {
      const lines = splitLines(row.item.label)
      maxLabelWidth = Math.max(maxLabelWidth, measureTextBlock(ctx, lines, Math.ceil(labelFont.fontSize * 1.2)).width)
    }
    ctx.restore()
  }
  drawRankAxis(ctx, node, layout, config, images)
  ctx.save()
  const clipHeight = Math.max(0, node.height - layout.padding[2])
  ctx.beginPath(); ctx.rect(0, 0, node.width, clipHeight); ctx.clip()
  layout.rows.forEach((row, rankIndex) => {
    const rowInfo = { ...row.item, rankIcon: row.rankIcon, percent: layout.maxNum > 0 ? row.item.num / layout.maxNum : 0, visible: row.item.visible !== false }
    const barW = Math.max(0, row.width * progress)
    const barRect = { x: row.x, y: row.y, width: barW, height: row.height }
    const rect = { x: row.x, y: row.y, width: row.fullWidth, height: row.height }
    const defaultDraw = () => drawRankDefaultRow(ctx, node, layout, row, config, images, progress, maxLabelWidth)
    const drawCode = String(config.draw ?? '').trim()
    if (drawCode) {
      const result = callRankFunction(drawCode, ['g', 'info', 'data', 'view'], [ctx, { rect, barRect, row: rowInfo, index: rankIndex, params: config, defaultDraw }, node, view])
      if (!result.called) defaultDraw()
      if (typeof result.value === 'function') result.value()
    } else {
      defaultDraw()
    }
  })
  ctx.restore()
}

export function findRankRowAt(layout: RankLayout, x: number, y: number): RankRowLayout | null {
  return layout.rows.find((r) => x >= r.x && x <= r.x + r.fullWidth && y >= r.y && y <= r.y + r.height) ?? null
}
