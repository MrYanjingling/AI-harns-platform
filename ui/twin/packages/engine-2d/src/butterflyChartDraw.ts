import type { Node2D } from '@twin-studio/schema'

import { callListFunction } from './listStyle'
import {
  applyShadow,
  barCornerRadius,
  chartColorWithBrightness,
  drawBarRoundedFill,
  drawBarZebra,
  drawLegend,
  drawTextBlock,
  linePaint,
  makeTintedBarImage,
  type LineChartImageMap,
} from './lineChartDraw'
import { formatLineTick, resolveLineChartLayout, type LineRecord } from './lineChartStyle'
import { drawVisualMapLegend, getVisualMapColor } from './visualMap'
import {
  getButterflyChartCategories,
  getButterflyChartSeries,
  type ButterflyChartConfig,
  type ButterflySeriesData,
} from './butterflyChartStyle'

export type ButterflyImageMap = Record<string, HTMLImageElement | null>
export type ButterflySide = 'left' | 'right'
export interface ButterflyBarInfo {
  series: ButterflySeriesData
  pointIndex: number
  category: string
  side: ButterflySide
  value: number
  x: number
  y: number
  width: number
  height: number
}
export interface ButterflyChartLayout {
  categories: string[]
  series: ButterflySeriesData[]
  width: number
  height: number
  plot: { x: number; y: number; width: number; height: number }
  leftRect: { x: number; y: number; width: number; height: number }
  rightRect: { x: number; y: number; width: number; height: number }
  centerX: number
  centerGap: number
  yPositions: number[]
  maxValue: number
  ticks: number[]
  bars: ButterflyBarInfo[]
}

function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}
function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function normalizePadding(raw: unknown, fallback: number[] = [0, 0, 0, 0]): [number, number, number, number] {
  if (Array.isArray(raw) && raw.length > 0) {
    const vals = raw.map((v) => Math.max(0, num(v, 0)))
    if (vals.length === 1) return [vals[0]!, vals[0]!, vals[0]!, vals[0]!]
    if (vals.length === 2) return [vals[0]!, vals[1]!, vals[0]!, vals[1]!]
    if (vals.length === 3) return [vals[0]!, vals[1]!, vals[2]!, vals[1]!]
    return [vals[0]!, vals[1]!, vals[2]!, vals[3]!]
  }
  return [fallback[0] ?? 0, fallback[1] ?? 0, fallback[2] ?? 0, fallback[3] ?? 0]
}
function niceTicks(max: number, splitNumber = 5): { maxValue: number; ticks: number[] } {
  const count = Math.max(1, Math.min(20, Math.round(splitNumber) || 5))
  if (!Number.isFinite(max) || max <= 0) return { maxValue: 1, ticks: Array.from({ length: count + 1 }, (_, i) => i / count) }
  const exp = Math.floor(Math.log10(max))
  const pow = 10 ** exp
  const frac = max / pow
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10
  const maxValue = nice * pow
  const step = maxValue / count
  const ticks: number[] = []
  for (let i = 0; i <= count; i += 1) ticks.push(Math.round(i * step * 1e6) / 1e6)
  return { maxValue, ticks }
}
function sideForSeries(series: ButterflySeriesData, index: number): ButterflySide {
  const pos = String(asRecord(series.raw.position) || series.raw.position || '')
  if (pos === 'left' || pos === 'right') return pos
  return index % 2 === 0 ? 'left' : 'right'
}
function formatButterflyValue(raw: string, style: LineRecord, info: Record<string, unknown>, node: Node2D): string {
  let text = raw
  if (String(style.formatter || '').trim()) {
    text = String(style.formatter).replace(/\{a\}/g, raw).replace(/\{b\}/g, raw).replace(/\{c\}/g, raw)
  }
  if (String(style.getFormatter || '').trim()) {
    const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [
      info,
      asRecord(info.data),
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

export function resolveButterflyChartLayout(node: Node2D, config: ButterflyChartConfig): ButterflyChartLayout {
  const categories = getButterflyChartCategories(node)
  const series = getButterflyChartSeries(node, config)
  const xAxis = asRecord(config.xAxisList[0])
  const yAxis = asRecord(config.yAxisList[0])
  const width = Math.max(0, node.width)
  const height = Math.max(0, node.height)
  const [padTop, padRight, padBottom, padLeft] = normalizePadding(config.padding, [0, 0, 0, 0])
  const legendVisible = bool(asRecord(config.legendStyle).visible, true)
  const legendSize = legendVisible ? Math.max(0, num(asRecord(config.legendStyle).size, 24)) : 0
  const xLabel = asRecord(xAxis.axisLabel)
  const xLabelVisible = bool(xLabel.visible, true)
  const xLabelGap = Math.max(0, num(xLabel.axisGap, 14))
  const top = 16 + padTop + legendSize
  const bottom = Math.max(28, 20 + (xLabelVisible ? xLabelGap : 0) + num(xLabel.font && /(\d+(?:\.\d+)?)px/.exec(String(xLabel.font))?.[1], 12)) + padBottom
  const sidePad = 14
  const rawGap = num(asRecord(series[0]?.raw).barGap, num(series[0]?.barStyle?.barGap, 0))
  const centerGap = Math.min(160, Math.max(42, Math.round(width * 0.16) + Math.max(0, rawGap)))
  const centerX = width / 2
  const plot = {
    x: sidePad + padLeft,
    y: top,
    width: Math.max(0, width - sidePad * 2 - padLeft - padRight),
    height: Math.max(0, height - top - bottom),
  }
  const leftRect = { x: plot.x, y: top, width: Math.max(0, centerX - centerGap / 2 - plot.x), height: plot.height }
  const rightRect = {
    x: centerX + centerGap / 2,
    y: top,
    width: Math.max(0, width - sidePad - padRight - (centerX + centerGap / 2)),
    height: plot.height,
  }
  const maxRaw = Math.max(0, ...series.flatMap((s) => s.data.map((v) => (Number.isFinite(v) ? Math.abs(v) : 0))))
  const { maxValue, ticks } = niceTicks(maxRaw, num(xAxis.splitNumber, 5))
  const count = Math.max(1, categories.length)
  const band = plot.height / count
  const basePositions = categories.map((_, i) => plot.y + (i + 0.5) * band)
  const yPositions = bool(yAxis.reverse, false) ? basePositions.map((_, i) => basePositions[count - 1 - i]!) : basePositions
  const bars: ButterflyBarInfo[] = []
  const visibleSeries = series.filter((s) => s.visible)
  visibleSeries.forEach((s, idx) => {
    const side = sideForSeries(s, idx)
    const style = s.barStyle
    const categoryPadding = Math.max(0, num(asRecord(s.raw).categoryPadding, num(style.categoryPadding, 0)))
    const bandInner = Math.max(2, band - categoryPadding * 2)
    const fraction = Math.max(0.05, Math.min(0.95, num(style.barWidth, 0) > 0 && num(style.barWidth, 0) <= 1 ? num(style.barWidth, 0.5) : 0.52))
    const h = Math.max(2, bandInner * fraction)
    categories.forEach((category, i) => {
      const value = Math.abs(Number(s.data[i] ?? 0))
      if (!Number.isFinite(value)) return
      if (!bool(style.fitColors, false) && value === 0 && config.showZero === false) return
      const ratio = Math.max(0, Math.min(1, value / maxValue))
      const y = (yPositions[i] ?? 0) - h / 2 + num(s.raw.barOffset, 0)
      if (side === 'left') {
        const w = ratio * leftRect.width
        bars.push({ series: s, pointIndex: i, category, side, value, x: leftRect.x + leftRect.width - w, y, width: w, height: h })
      } else {
        const w = ratio * rightRect.width
        bars.push({ series: s, pointIndex: i, category, side, value, x: rightRect.x, y, width: w, height: h })
      }
    })
  })
  return { categories, series, width, height, plot, leftRect, rightRect, centerX, centerGap, yPositions, maxValue, ticks, bars }
}

function drawPointer(
  ctx: CanvasRenderingContext2D,
  layout: ButterflyChartLayout,
  config: ButterflyChartConfig,
  images: ButterflyImageMap,
  pointerIndex: number | null,
): void {
  if (!config.toolTipEnabled || pointerIndex === null) return
  const y = layout.yPositions[pointerIndex]
  if (y === undefined) return
  const ps = asRecord(config.pointerStyle)
  const band = layout.plot.height / Math.max(1, layout.categories.length)
  const type = String(ps.type || 'background')
  ctx.save()
  if (type === 'background') {
    const color = String(ps.color || 'rgba(99,164,255,0.30)')
    ctx.fillStyle = linePaint(ctx, color, layout.leftRect.x, y - band / 2, layout.plot.width, band, 'rgba(99,164,255,0.30)')
    ctx.fillRect(layout.leftRect.x, y - band / 2, layout.leftRect.width, band)
    ctx.fillRect(layout.rightRect.x, y - band / 2, layout.rightRect.width, band)
  } else if (type === 'line' || type === 'cross') {
    const ls = asRecord(ps.lineStyle)
    ctx.strokeStyle = linePaint(ctx, ls.color || ps.color || 'rgba(145,175,255,0.5)', layout.leftRect.x, y, layout.plot.width, 1, 'rgba(145,175,255,0.5)')
    ctx.lineWidth = Math.max(0.5, num(ls.width, 1))
    ctx.lineCap = ['butt', 'round', 'square'].includes(String(ls.cap)) ? (String(ls.cap) as CanvasLineCap) : 'butt'
    ctx.setLineDash(Array.isArray(ls.pattern) ? ls.pattern.map((v: unknown) => num(v, 0)) : [])
    ctx.lineDashOffset = num(ls.dashOffset, 0)
    applyShadow(ctx, ls)
    ctx.beginPath()
    ctx.moveTo(layout.leftRect.x, y)
    ctx.lineTo(layout.leftRect.x + layout.leftRect.width, y)
    ctx.moveTo(layout.rightRect.x, y)
    ctx.lineTo(layout.rightRect.x + layout.rightRect.width, y)
    if (type === 'cross') {
      ctx.moveTo(layout.centerX, y - band / 2)
      ctx.lineTo(layout.centerX, y + band / 2)
    }
    ctx.stroke()
  }
  const imageKey = String(ps.image || '')
  const pointerImage = imageKey ? images[imageKey] ?? null : null
  if (pointerImage) {
    const size = 16
    ctx.drawImage(pointerImage, layout.centerX - size / 2, y - size / 2, size, size)
  }
  ctx.restore()
}

function drawBar(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  bar: ButterflyBarInfo,
  layout: ButterflyChartLayout,
  config: ButterflyChartConfig,
  images: ButterflyImageMap,
  progress: number,
  hovered: ButterflyBarInfo | null,
): void {
  const s = bar.series
  const style = s.barStyle
  const categoryStyles = Array.isArray((node.chartData as any)?.categoryStyles) ? ((node.chartData as any).categoryStyles as unknown[]) : []
  const pointStyle = { ...style, ...asRecord(asRecord(categoryStyles[bar.pointIndex]).barStyle) }
  const rawBarStyle = asRecord(asRecord(s.raw).barStyle)
  const mergedStyle = { ...pointStyle, ...rawBarStyle }
  const fitColor = mergedStyle.fitColors && Array.isArray(config.colors) && config.colors.length > 0
    ? String(config.colors[bar.pointIndex % config.colors.length])
    : ''
  const visualColor = getVisualMapColor(config.visualMap, bar.value, fitColor || s.color)
  const baseColor = visualColor || s.color
  const w = Math.max(0, bar.width * progress)
  const x = bar.side === 'left' ? bar.x + bar.width - w : bar.x
  const radius = barCornerRadius(asRecord(mergedStyle.borderStyle).cornerRadius ?? mergedStyle.cornerRadius)
  const border = asRecord(mergedStyle.borderStyle)
  const borderWidth = Math.max(0, num(border.width, 0))
  const extra = {
    value: bar.value,
    index: bar.pointIndex,
    category: bar.category,
    seriesData: s,
    series: s,
    data: s.raw,
    side: bar.side,
    rect: { x, y: bar.y, width: w, height: bar.height },
    style: mergedStyle,
  }
  let fillValue: unknown = baseColor
  if (String(mergedStyle.getBackground || '').trim()) {
    const custom = callListFunction(String(mergedStyle.getBackground), ['info', 'data', 'view'], [
      extra,
      s.raw,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null) fillValue = custom
  }
  // Area extension behind the bar
  const extend = Math.max(0, num(mergedStyle.areaExtendSize, 0))
  const areaColor = mergedStyle.areaColor
  const areaImage = mergedStyle.areaImage ? images[String(mergedStyle.areaImage)] ?? null : null
  if (areaColor || areaImage) {
    const rect = bar.side === 'left'
      ? { x: layout.leftRect.x, y: bar.y - extend, width: layout.leftRect.width, height: bar.height + extend * 2 }
      : { x: layout.rightRect.x, y: bar.y - extend, width: layout.rightRect.width, height: bar.height + extend * 2 }
    ctx.save()
    if (areaImage) {
      const pattern = ctx.createPattern(areaImage, 'repeat')
      ctx.fillStyle = pattern ?? linePaint(ctx, areaColor || baseColor, rect.x, rect.y, rect.width, rect.height, s.color)
    } else {
      ctx.fillStyle = linePaint(ctx, areaColor, rect.x, rect.y, rect.width, rect.height, s.color)
    }
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
    const areaBorder = asRecord(mergedStyle.areaBorderStyle)
    const areaBorderWidth = Math.max(0, num(areaBorder.width, 0))
    if (areaBorderWidth > 0 && areaBorder.color) {
      ctx.strokeStyle = linePaint(ctx, areaBorder.color, rect.x, rect.y, rect.width, rect.height, s.color)
      ctx.lineWidth = areaBorderWidth
      ctx.setLineDash(Array.isArray(areaBorder.pattern) ? areaBorder.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.strokeRect(rect.x, rect.y, rect.width, rect.height)
    }
    ctx.restore()
  }
  if (bool(mergedStyle.containerVisible, false)) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, num(mergedStyle.containerOpacity, 0.15)))
    ctx.fillStyle = linePaint(ctx, baseColor, layout.leftRect.x, bar.y, layout.leftRect.width, bar.height, s.color)
    const rect = bar.side === 'left' ? layout.leftRect : layout.rightRect
    ctx.fillRect(rect.x, bar.y, rect.width, bar.height)
    ctx.restore()
  }
  let fill: string | CanvasGradient | CanvasPattern = linePaint(ctx, fillValue, x, bar.y, w, bar.height, s.color)
  const barImage = mergedStyle.image ? images[String(mergedStyle.image)] ?? null : null
  if (barImage) {
    const source = mergedStyle.imageBlend ? makeTintedBarImage(barImage, baseColor, s.color) : barImage
    const pattern = ctx.createPattern(source, 'repeat')
    if (pattern) fill = pattern
  }
  const barType = String(mergedStyle.barType || '')
  const focusable = bool(asRecord(config.hoverStyle).focusable, false) || bool(asRecord(config.focusStyle).focusable, false)
  const blur = Math.max(0, Math.min(1, num(asRecord(config.hoverStyle).blurOpacity, num(asRecord(config.focusStyle).blurOpacity, 0.5))))
  ctx.save()
  if (focusable && hovered && hovered !== bar) ctx.globalAlpha = blur
  applyShadow(ctx, mergedStyle)
  if (barType === 'cuboid') {
    const depth = Math.max(1, Math.min(w, bar.height) * Math.max(0.02, num(mergedStyle.perspectiveRatio, 0.25)) * 0.5)
    const dx = Math.min(depth, w / 2)
    const dy = Math.min(depth, bar.height / 2)
    ctx.fillStyle = fill
    ctx.fillRect(x, bar.y + dy, Math.max(1, w - dx), Math.max(1, bar.height - dy))
    ctx.fillStyle = chartColorWithBrightness(baseColor, num(mergedStyle.cuboidTopBrightness, -30), '#365a9e')
    ctx.beginPath()
    ctx.moveTo(x, bar.y + dy)
    ctx.lineTo(x + dx, bar.y)
    ctx.lineTo(x + w, bar.y)
    ctx.lineTo(x + w - dx, bar.y + dy)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = chartColorWithBrightness(baseColor, num(mergedStyle.cuboidRightBrightness, -15), '#4470b8')
    ctx.beginPath()
    ctx.moveTo(x + w - dx, bar.y + dy)
    ctx.lineTo(x + w, bar.y)
    ctx.lineTo(x + w, bar.y + bar.height - dy)
    ctx.lineTo(x + w - dx, bar.y + bar.height)
    ctx.closePath()
    ctx.fill()
  } else if (barType === 'cylinder') {
    const bright = Math.max(0, num(mergedStyle.cylinderBrightness, 30))
    const light = chartColorWithBrightness(baseColor, bright, '#69c1f2')
    const dark = chartColorWithBrightness(baseColor, -bright * 0.65, '#355da8')
    const capRx = Math.min(w * 0.4, Math.max(1, bar.height * Math.max(0.05, num(mergedStyle.perspectiveRatio, 0.25)) * 0.5))
    const grad = ctx.createLinearGradient(0, bar.y, 0, bar.y + bar.height)
    grad.addColorStop(0, light)
    grad.addColorStop(0.5, typeof baseColor === 'string' ? baseColor : '#69c1f2')
    grad.addColorStop(1, dark)
    ctx.fillStyle = grad
    ctx.fillRect(x + capRx, bar.y, Math.max(1, w - capRx), bar.height)
    ctx.fillStyle = chartColorWithBrightness(baseColor, num(mergedStyle.cylinderTopBrightness, -15), '#4f82cf')
    ctx.beginPath()
    ctx.ellipse(x + w - capRx, bar.y + bar.height / 2, capRx, bar.height / 2, 0, 0, Math.PI * 2)
    ctx.fill()
  } else if (barType === 'dash-line') {
    ctx.save()
    ctx.globalAlpha = 0.22
    ctx.fillStyle = fill
    drawBarRoundedFill(ctx, x, bar.y, w, bar.height, radius)
    ctx.restore()
    const pattern = Array.isArray(mergedStyle.dashPattern) && mergedStyle.dashPattern.length > 0
      ? mergedStyle.dashPattern.map((v: unknown) => Math.max(0, num(v, 0))).filter((v: number) => v > 0)
      : [3, 2]
    ctx.strokeStyle = linePaint(ctx, baseColor, x, bar.y, w, bar.height, s.color)
    ctx.lineWidth = Math.max(1, borderWidth || 1.5)
    ctx.setLineDash(pattern)
    ctx.strokeRect(x, bar.y, w, bar.height)
    ctx.setLineDash([])
  } else {
    ctx.fillStyle = fill
    drawBarRoundedFill(ctx, x, bar.y, w, bar.height, radius)
  }
  if (barType === 'zebra-line') drawBarZebra(ctx, x, bar.y, w, bar.height, mergedStyle, baseColor)
  if (barType === 'tower') {
    const ratio = Math.max(0, Math.min(1, num(mergedStyle.towerRatio, 0.75)))
    ctx.save()
    ctx.fillStyle = chartColorWithBrightness(baseColor, 28, '#6ea2f0')
    const towerW = Math.max(1, w * ratio)
    ctx.fillRect(x, bar.y, towerW, bar.height)
    ctx.restore()
  }
  if (barType === 'top-line') {
    const lineW = Math.max(0, num(mergedStyle.topLineWidth, 2))
    if (lineW > 0) {
      ctx.save()
      const lineColor = mergedStyle.topLineColor
        ? linePaint(ctx, mergedStyle.topLineColor, x, bar.y, w, bar.height, s.color)
        : chartColorWithBrightness(baseColor, num(mergedStyle.topLineBrightness, 30), '#9bd0ff')
      ctx.fillStyle = lineColor
      ctx.fillRect(bar.side === 'left' ? x : x + w - lineW, bar.y, Math.min(lineW, w), bar.height)
      ctx.restore()
    }
  }
  if (borderWidth > 0 && border.color && barType !== 'dash-line') {
    ctx.strokeStyle = linePaint(ctx, border.color, x, bar.y, w, bar.height, s.color)
    ctx.lineWidth = borderWidth
    ctx.setLineDash(Array.isArray(border.pattern) ? border.pattern.map((v: unknown) => num(v, 0)) : [])
    ctx.lineDashOffset = num(border.dashOffset, 0)
    ctx.lineCap = ['butt', 'round', 'square'].includes(String(border.cap)) ? (String(border.cap) as CanvasLineCap) : 'butt'
    ctx.lineJoin = ['miter', 'round', 'bevel'].includes(String(border.join)) ? (String(border.join) as CanvasLineJoin) : 'round'
    ctx.strokeRect(x, bar.y, w, bar.height)
    ctx.setLineDash([])
  }
  if (String(mergedStyle.draw || '').trim()) {
    callListFunction(String(mergedStyle.draw), ['g', 'info', 'data', 'view'], [
      ctx,
      extra,
      s.raw,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
  }
  ctx.restore()
}

function drawSeriesLabels(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: ButterflyChartLayout,
  progress: number,
): void {
  const visibleBars = layout.bars
  for (const bar of visibleBars) {
    const s = bar.series
    const style = s.labelStyle
    if (!bool(style.visible, false)) continue
    const total = Math.max(1, layout.categories.length)
    if (bool(style.useInterval, false) && total > 12 && bar.pointIndex % Math.ceil(total / 12) !== 0) continue
    const precision = Math.max(0, Math.round(num(style.precision, 0)))
    const valueCode = String((s as unknown as Record<string, unknown>).getValue || '').trim()
    const customValue = valueCode
      ? callListFunction(valueCode, ['info', 'data', 'view'], [
          { name: bar.category, category: bar.category, value: bar.value, rawValue: s.data[bar.pointIndex], index: bar.pointIndex, data: s.raw, series: s.raw },
          s.raw,
          { width: node.width, height: node.height, id: node.id, name: node.name },
        ])
      : undefined
    const raw = customValue !== undefined && customValue !== null && String(customValue) !== ''
      ? String(customValue)
      : precision > 0 && Number.isFinite(bar.value)
        ? bar.value.toFixed(Math.min(12, precision))
        : formatLineTick(bar.value)
    const info = {
      data: s.raw,
      rawValue: s.data[bar.pointIndex],
      value: bar.value,
      index: bar.pointIndex,
      dataIndex: bar.pointIndex,
      seriesName: s.displayName,
      seriesIndex: s.index,
      name: bar.category,
      category: bar.category,
      side: bar.side,
    }
    const text = formatButterflyValue(raw, style, info, node)
    let colorStyle: LineRecord = bool(style.fitColors, false) && !style.color ? { ...style, color: s.color } : style
    if (String(style.getColor || '').trim()) {
      const customColor = callListFunction(String(style.getColor), ['info', 'data', 'view'], [
        info,
        s.raw,
        { width: node.width, height: node.height, id: node.id, name: node.name },
      ])
      if (customColor !== undefined && customColor !== null && String(customColor).trim()) colorStyle = { ...colorStyle, color: String(customColor) }
    }
    const w = Math.max(0, bar.width * progress)
    const x = bar.side === 'left' ? bar.x + bar.width - w : bar.x
    const pos = String(style.position || '')
    let lx = bar.side === 'left' ? bar.x - 4 : bar.x + w + 4
    let ly = bar.y + bar.height / 2
    let align: CanvasTextAlign = bar.side === 'left' ? 'right' : 'left'
    let baseline: CanvasTextBaseline = 'middle'
    if (pos === 'inside' || pos === 'center' || pos === 'insideCenter') {
      lx = bar.side === 'left' ? x : x + w
      align = bar.side === 'left' ? 'left' : 'right'
    } else if (pos === 'insideRight') {
      lx = bar.side === 'left' ? x : x + w
      align = bar.side === 'left' ? 'left' : 'right'
    } else if (pos === 'insideLeft') {
      lx = bar.side === 'left' ? x + w : x
      align = bar.side === 'left' ? 'right' : 'left'
    } else if (pos === 'top') {
      lx = x + w / 2
      ly = bar.y - 4
      align = 'center'
      baseline = 'bottom'
    } else if (pos === 'bottom') {
      lx = x + w / 2
      ly = bar.y + bar.height + 4
      align = 'center'
      baseline = 'top'
    }
    lx += num(style.offsetX, 0)
    ly += num(style.offsetY, 0)
    if (bool(style.clip, false)) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(layout.plot.x, layout.plot.y, layout.plot.width, layout.plot.height)
      ctx.clip()
    }
    drawTextBlock(ctx, text, lx, ly, colorStyle, align, baseline, node, info)
    if (bool(style.clip, false)) ctx.restore()
  }
}

export function drawButterflyChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: ButterflyChartLayout,
  config: ButterflyChartConfig,
  images: ButterflyImageMap,
  options: { progress?: number; pointerIndex?: number | null; hovered?: ButterflyBarInfo | null } = {},
): void {
  const progress = Math.max(0, Math.min(1, options.progress ?? 1))
  const hovered = options.hovered ?? null
  const { width, height, leftRect, rightRect, centerX, categories, yPositions, ticks, maxValue } = layout
  const xAxis = asRecord(config.xAxisList[0])
  const yAxis = asRecord(config.yAxisList[0])
  const plot = layout.plot
  const xLabel = asRecord(xAxis.axisLabel)
  const yLabel = asRecord(yAxis.axisLabel)
  const splitLine = asRecord(xAxis.splitLine)
  const isVisibleCode = String(config.isVisible || '').trim()
  if (isVisibleCode) {
    const visible = callListFunction(isVisibleCode, ['info', 'data', 'view'], [
      { data: node.chartData, categories, series: layout.series },
      node,
      { width, height, id: node.id, name: node.name },
    ])
    if (!visible) {
      ctx.clearRect(0, 0, width, height)
      return
    }
  }
  const backgroundImage = config.backgroundImage ? images[String(config.backgroundImage)] ?? null : null
  if (backgroundImage) ctx.drawImage(backgroundImage, 0, 0, width, height)
  if (config.bottomPainter) callListFunction(config.bottomPainter, ['g', 'info', 'data', 'view'], [ctx, { node, layout }, node, {}])
  if (config.loading) {
    const ls = asRecord(config.loadingStyle)
    const lw = Math.max(1, num(ls.width, 64))
    const lh = Math.max(1, num(ls.height, 64))
    const lx = width / 2 - lw / 2 + num(ls.offsetX, 0)
    const ly = height / 2 - lh / 2 + num(ls.offsetY, 0)
    ctx.save()
    ctx.fillStyle = linePaint(ctx, ls.background, 0, 0, width, height, 'rgba(28,37,48,0.8)')
    ctx.fillRect(0, 0, width, height)
    const img = ls.image ? images[String(ls.image)] ?? null : null
    if (img) ctx.drawImage(img, lx, ly, lw, lh)
    else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = Math.max(2, Math.min(lw, lh) * 0.08)
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, Math.max(6, Math.min(lw, lh) * 0.3), 0, Math.PI * 1.4)
      ctx.stroke()
    }
    ctx.restore()
    return
  }
  if (categories.length === 0 || layout.bars.length === 0) {
    const es = asRecord(config.emptyStyle)
    const ew = Math.max(0, num(es.width, 130))
    const eh = Math.max(0, num(es.height, 135))
    const ex = width / 2 - ew / 2 + num(es.offsetX, 0)
    const ey = height / 2 - eh / 2 + num(es.offsetY, 0)
    const emptyImg = es.image ? images[String(es.image)] ?? null : null
    if (emptyImg) ctx.drawImage(emptyImg, ex, ey, ew, eh)
    else {
      ctx.save()
      ctx.fillStyle = 'rgba(148,163,184,0.85)'
      ctx.font = '14px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('空', width / 2, height / 2)
      ctx.restore()
    }
    return
  }
  const pStyle = asRecord(config.pointerStyle)
  if (!bool(pStyle.onTop, false)) drawPointer(ctx, layout, config, images, options.pointerIndex ?? null)
  // Left/right background images
  const leftBg = config.leftBackgroundImage ? images[config.leftBackgroundImage] ?? null : null
  const rightBg = config.rightBackgroundImage ? images[config.rightBackgroundImage] ?? null : null
  if (leftBg) ctx.drawImage(leftBg, leftRect.x, leftRect.y, leftRect.width, leftRect.height)
  if (rightBg) ctx.drawImage(rightBg, rightRect.x, rightRect.y, rightRect.width, rightRect.height)
  // Grid lines
  if (bool(splitLine.visible, true)) {
    ctx.save()
    ctx.strokeStyle = linePaint(ctx, splitLine.color || 'rgba(145,175,255,0.30)', leftRect.x, leftRect.y, leftRect.width, leftRect.height, 'rgba(145,175,255,0.30)')
    ctx.lineWidth = Math.max(0.5, num(splitLine.width, 1))
    ctx.setLineDash(Array.isArray(splitLine.pattern) ? splitLine.pattern.map((v: unknown) => num(v, 0)) : [])
    ctx.lineDashOffset = num(splitLine.dashOffset, 0)
    for (let i = 1; i < ticks.length; i += 1) {
      const ratio = maxValue > 0 ? (ticks[i] ?? 0) / maxValue : 0
      const lx = leftRect.x + leftRect.width - ratio * leftRect.width
      const rx = rightRect.x + ratio * rightRect.width
      ctx.beginPath(); ctx.moveTo(lx, leftRect.y); ctx.lineTo(lx, leftRect.y + leftRect.height); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(rx, rightRect.y); ctx.lineTo(rx, rightRect.y + rightRect.height); ctx.stroke()
    }
    ctx.restore()
  }
  // Bars
  for (const bar of layout.bars) drawBar(ctx, node, bar, layout, config, images, progress, hovered)
  // Series value labels
  drawSeriesLabels(ctx, node, layout, progress)
  // Central category labels (y axis)
  if (bool(yLabel.visible, true)) {
    const rotate = (num(yLabel.angle, 0) * Math.PI) / 180
    categories.forEach((cat, i) => {
      const y = yPositions[i]
      if (y === undefined) return
      drawTextBlock(
        ctx,
        formatButterflyValue(cat, yLabel, { data: { name: cat, value: cat, index: i }, name: cat, value: cat, index: i }, node),
        centerX + num(yLabel.offsetX, 0),
        y + num(yLabel.offsetY, 0),
        yLabel,
        'center',
        'middle',
        node,
        { data: { name: cat, value: cat, index: i }, name: cat, value: cat, index: i },
        rotate,
      )
    })
  }
  // x axis (value) labels
  if (bool(xLabel.visible, true)) {
    const baseY = xAxis.position === 'top' ? 2 : height - 2
    const baseline: CanvasTextBaseline = xAxis.position === 'top' ? 'top' : 'bottom'
    ticks.forEach((tick, i) => {
      const raw = formatLineTick(tick)
      const info = { data: { value: tick, index: i }, value: tick, index: i }
      const text = formatButterflyValue(raw, xLabel, info, node)
      const ratio = maxValue > 0 ? tick / maxValue : 0
      const lx = leftRect.x + leftRect.width - ratio * leftRect.width
      const rx = rightRect.x + ratio * rightRect.width
      drawTextBlock(ctx, text, lx + num(xLabel.offsetX, 0), baseY + num(xLabel.offsetY, 0), xLabel, 'center', baseline, node, info)
      if (i > 0) drawTextBlock(ctx, text, rx + num(xLabel.offsetX, 0), baseY + num(xLabel.offsetY, 0), xLabel, 'center', baseline, node, info)
    })
  }
  if (bool(pStyle.onTop, false)) drawPointer(ctx, layout, config, images, options.pointerIndex ?? null)
  if (config.visualMap && asRecord(config.visualMap).mode) {
    drawVisualMapLegend(ctx, config.visualMap, node, { x: plot.x, y: plot.y, width: plot.width, height: plot.height })
  }
  if (bool(asRecord(config.legendStyle).visible, true)) {
    const lineLayout = resolveLineChartLayout(node, config)
    drawLegend(ctx, lineLayout, node, images as LineChartImageMap)
  }
  if (config.topPainter) callListFunction(config.topPainter, ['g', 'info', 'data', 'view'], [ctx, { node, layout }, node, {}])
}

export function findButterflyBarAt(layout: ButterflyChartLayout, x: number, y: number): ButterflyBarInfo | null {
  for (let i = layout.bars.length - 1; i >= 0; i -= 1) {
    const b = layout.bars[i]!
    if (x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) return b
  }
  return null
}
