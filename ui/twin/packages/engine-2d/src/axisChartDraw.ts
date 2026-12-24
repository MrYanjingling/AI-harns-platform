import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import {
  AXIS_DEFAULT_INNER_GAPS_FN,
  AXIS_DEFAULT_OUTER_GAP_FN,
  AXIS_DEFAULT_TICK_HEIGHT_FN,
  AXIS_DEFAULT_TICK_LABEL_FN,
  AXIS_DEFAULT_TICK_WIDTH_FN,
  type AxisChartConfig,
  type AxisKey,
  type AxisRecord,
  axisNum,
  resolveAxisChartConfig,
} from './axisChartStyle'
import { compileListFunction } from './listStyle'

export type AxisImageMap = Record<string, HTMLImageElement | null>

export interface AxisRect {
  x: number
  y: number
  width: number
  height: number
}

export interface AxisLayout {
  rect: AxisRect
  contentRect: AxisRect
  xAxisRect: AxisRect
  yAxisRect: AxisRect
  xInteractiveRect: AxisRect
  yInteractiveRect: AxisRect
}

export interface AxisInteractiveInfo {
  rect: AxisRect
  label?: string
  funInfo?: Record<string, unknown>
}

export interface AxisDrawState {
  activeAxis?: AxisKey | 'xy' | null
  dataZoomRect?: AxisRect | null
  isValidDataZoom?: boolean
  isResizeDataZoom?: boolean
}

export interface AxisUiState extends AxisLayout {
  interactiveInfos: AxisInteractiveInfo[]
  xAxis?: {
    axisRect: AxisRect
    interactiveRect: AxisRect
  }
  yAxis?: {
    axisRect: AxisRect
    interactiveRect: AxisRect
  }
}

export interface AxisDrawResult {
  config: AxisChartConfig
  layout: AxisLayout
  ui: AxisUiState
  interactiveInfos: AxisInteractiveInfo[]
}

const AXIS_ARG_NAMES = ['info', 'data', 'view']
const axisFunctionCache = new Map<string, Function | null>()

function compiledAxisFunction(code: string, argNames: string[]): Function | null {
  const key = `${argNames.join(',')}|${code}`
  if (axisFunctionCache.has(key)) return axisFunctionCache.get(key) ?? null
  const fn = compileListFunction(code, argNames)
  axisFunctionCache.set(key, fn)
  return fn
}

function callAxisFunction(code: string, argNames: string[], args: unknown[]): any {
  const fn = compiledAxisFunction(code, argNames)
  if (!fn) return undefined
  try {
    return fn(...args)
  } catch (error) {
    console.warn('[axis] function failed:', error)
    return undefined
  }
}

function defaultOuterGap(axis: AxisKey): number {
  return axis === 'x' || axis === 'y' ? 200 : 200
}

function defaultInnerGaps(axis: AxisKey, zoom: number, outerGap: number): number[] {
  let splitNum = 4
  if (axis === 'x') {
    if (zoom < 2) splitNum = 4
    else if (zoom < 3) splitNum = 6
    else if (zoom < 14) splitNum = 12
    else splitNum = 60
  } else if (zoom < 2) splitNum = 4
  else if (zoom < 3) splitNum = 8
  else if (zoom < 14) splitNum = 20
  else splitNum = 40
  return Array.from({ length: splitNum }, () => outerGap / splitNum)
}

function defaultTickWidth(axis: AxisKey, innerIndex: number): number {
  if (axis === 'x') return 1
  return innerIndex === 0 ? 8 : 4
}

function defaultTickHeight(axis: AxisKey, innerIndex: number): number {
  if (axis === 'x') return innerIndex === 0 ? 8 : 4
  return 1
}

function defaultTickLabel(info: AxisRecord): string | number | undefined {
  const axis = info.axis as AxisKey
  const zoom = axisNum(info.zoom, 1)
  const outerIndex = axisNum(info.outerIndex, 0)
  const innerIndex = axisNum(info.innerIndex, 0)
  const innerLength = Math.max(1, axisNum(info.innerLength, 1))
  if (axis === 'x') {
    let splitNum = 4
    if (zoom < 2) splitNum = 4
    else if (zoom < 3) splitNum = 6
    else if (zoom < 14) splitNum = 12
    else splitNum = 60
    const step = 60 / splitNum
    const minuteValue = Math.round(innerIndex * step)
    const minute = minuteValue < 10 ? `0${minuteValue}` : `${minuteValue}`
    let hourValue = ((outerIndex % 24) + 24) % 24
    hourValue = Math.trunc(hourValue)
    const hour = hourValue < 10 ? `0${hourValue}` : `${hourValue}`
    return `${hour}:${minute}`
  }
  return outerIndex * 200 + (innerIndex * 200) / innerLength
}

function parseFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '14px sans-serif, Arial').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return {
    fontSize: match ? Math.max(1, Number(match[1]) || 14) : 14,
    fontFamily: match ? match[2]!.trim() : raw || 'sans-serif, Arial',
  }
}

function normalizeFont(font: string): string {
  const { fontSize, fontFamily } = parseFont(font)
  return `${fontSize}px ${fontFamily}`
}

function axisPaint(
  ctx: CanvasRenderingContext2D,
  value: unknown,
  rect: AxisRect,
  fallback: string,
): string | CanvasGradient {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback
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

function roundedRectPath(ctx: CanvasRenderingContext2D, rect: AxisRect, radius: number) {
  const r = Math.max(0, Math.min(Math.abs(radius), Math.abs(rect.width) / 2, Math.abs(rect.height) / 2))
  ctx.beginPath()
  if (r <= 0) {
    ctx.rect(rect.x, rect.y, rect.width, rect.height)
    return
  }
  ctx.moveTo(rect.x + r, rect.y)
  ctx.lineTo(rect.x + rect.width - r, rect.y)
  ctx.quadraticCurveTo(rect.x + rect.width, rect.y, rect.x + rect.width, rect.y + r)
  ctx.lineTo(rect.x + rect.width, rect.y + rect.height - r)
  ctx.quadraticCurveTo(rect.x + rect.width, rect.y + rect.height, rect.x + rect.width - r, rect.y + rect.height)
  ctx.lineTo(rect.x + r, rect.y + rect.height)
  ctx.quadraticCurveTo(rect.x, rect.y + rect.height, rect.x, rect.y + rect.height - r)
  ctx.lineTo(rect.x, rect.y + r)
  ctx.quadraticCurveTo(rect.x, rect.y, rect.x + r, rect.y)
  ctx.closePath()
}

function containsPoint(rect: AxisRect | undefined | null, x: number, y: number): boolean {
  if (!rect) return false
  const rx = Math.min(rect.x, rect.x + rect.width)
  const ry = Math.min(rect.y, rect.y + rect.height)
  const rw = Math.abs(rect.width)
  const rh = Math.abs(rect.height)
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh
}

function normalizeRect(rect: AxisRect): AxisRect {
  return {
    x: rect.x,
    y: rect.y,
    width: Math.max(0, rect.width),
    height: Math.max(0, rect.height),
  }
}

export function resolveAxisLayout(config: AxisChartConfig, width: number, height: number): AxisLayout {
  const [padTop, padRight, padBottom, padLeft] = config.padding
  const xLine = config.xAxisStyle.axisLine as AxisRecord
  const yLine = config.yAxisStyle.axisLine as AxisRecord
  const xLineWidth = Math.max(0, axisNum(xLine.width, 1))
  const yLineWidth = Math.max(0, axisNum(yLine.width, 1))
  const xLineVAlign = String(xLine.vAlign || 'top')
  const yLineAlign = String(yLine.align || 'left')

  const contentRect: AxisRect = {
    x: padLeft,
    y: padTop,
    width: Math.max(0, width - padLeft - padRight),
    height: Math.max(0, height - padTop - padBottom),
  }
  if (xLineVAlign === 'top') {
    contentRect.y += xLineWidth / 2
    contentRect.height = Math.max(0, contentRect.height - xLineWidth / 2)
  } else if (xLineVAlign === 'bottom') {
    contentRect.height = Math.max(0, contentRect.height - xLineWidth / 2)
  }
  if (yLineAlign === 'left') {
    contentRect.x += yLineWidth / 2
    contentRect.width = Math.max(0, contentRect.width - yLineWidth / 2)
  } else if (yLineAlign === 'right') {
    contentRect.width = Math.max(0, contentRect.width - yLineWidth / 2)
  }

  const xAxisRect: AxisRect = {
    x: padLeft,
    y: xLineVAlign === 'top' ? padTop : xLineVAlign === 'middle' ? height / 2 : height - padBottom,
    width: Math.max(0, width - padLeft - padRight),
    height: xLineWidth,
  }
  const yAxisRect: AxisRect = {
    x: yLineAlign === 'left' ? padLeft : yLineAlign === 'center' ? width / 2 : width - padRight,
    y: padTop,
    width: yLineWidth,
    height: Math.max(0, height - padTop - padBottom),
  }

  const xArea = config.xAxisStyle.interactiveArea as AxisRecord
  const xAreaHeight = Math.max(0, axisNum(xArea.height, 30))
  const xAreaVAlign = String(xArea.vAlign || 'top')
  const xInteractiveRect: AxisRect = {
    x: xAxisRect.x,
    y:
      xAreaVAlign === 'top'
        ? xAxisRect.y - xAreaHeight
        : xAreaVAlign === 'middle'
          ? xAxisRect.y + (xAxisRect.height - xAreaHeight) / 2
          : xAxisRect.y + xAxisRect.height,
    width: xAxisRect.width,
    height: xAreaHeight,
  }

  const yArea = config.yAxisStyle.interactiveArea as AxisRecord
  const yAreaWidth = Math.max(0, axisNum(yArea.width, 50))
  const yAreaAlign = String(yArea.align || 'left')
  const yInteractiveRect: AxisRect = {
    x:
      yAreaAlign === 'left'
        ? yAxisRect.x - yAreaWidth
        : yAreaAlign === 'center'
          ? yAxisRect.x + (yAxisRect.width - yAreaWidth) / 2
          : yAxisRect.x + yAxisRect.width,
    y: yAxisRect.y,
    width: yAreaWidth,
    height: yAxisRect.height,
  }

  return {
    rect: { x: 0, y: 0, width, height },
    contentRect: normalizeRect(contentRect),
    xAxisRect: normalizeRect(xAxisRect),
    yAxisRect: normalizeRect(yAxisRect),
    xInteractiveRect: normalizeRect(xInteractiveRect),
    yInteractiveRect: normalizeRect(yInteractiveRect),
  }
}

export function resolveAxisHit(layout: AxisLayout, config: AxisChartConfig, x: number, y: number): AxisKey | 'xy' | null {
  if (config.xVisible && containsPoint(layout.xInteractiveRect, x, y)) return 'x'
  if (config.yVisible && containsPoint(layout.yInteractiveRect, x, y)) return 'y'
  if (containsPoint(layout.contentRect, x, y)) return 'xy'
  return null
}

export interface AxisRuntime {
  getOuterGap: (axis: AxisKey, outerIndex: number) => number
  getInnerGaps: (axis: AxisKey, outerIndex: number, outerGap: number, zoom: number) => number[]
  getTickWidth: (info: AxisRecord) => number
  getTickHeight: (info: AxisRecord) => number
  getTickLabel: (info: AxisRecord) => unknown
  clampOffset: (axis: AxisKey, zoom: number, offset: number, axisRect: AxisRect) => number
}

export function createAxisRuntime(
  node: Node2D,
  config: AxisChartConfig,
  view: Record<string, unknown>,
  layout: AxisLayout,
): AxisRuntime {
  const outerGapCache = new Map<string, number>()
  const axisRectFor = (axis: AxisKey) => (axis === 'x' ? layout.xAxisRect : layout.yAxisRect)

  const getOuterGap = (axis: AxisKey, outerIndex: number): number => {
    const key = `${axis}:${outerIndex}`
    if (outerGapCache.has(key)) return outerGapCache.get(key)!
    const rect = axisRectFor(axis)
    const code = (axis === 'x' ? config.getOuterGap : config.getOuterGap)?.trim()
    const info = {
      axis,
      outerIndex,
      width: rect.width,
      height: rect.height,
    }
    let result: unknown
    if (code) {
      result = callAxisFunction(code, AXIS_ARG_NAMES, [info, node, view])
    }
    if (result === undefined || result === null || !Number.isFinite(Number(result))) {
      result = callAxisFunction(AXIS_DEFAULT_OUTER_GAP_FN, AXIS_ARG_NAMES, [info, node, view])
    }
    let gap = Number(result)
    if (!Number.isFinite(gap) || gap <= 0) gap = defaultOuterGap(axis)
    outerGapCache.set(key, gap)
    return gap
  }

  const getInnerGaps = (axis: AxisKey, outerIndex: number, outerGap: number, zoom: number): number[] => {
    const info = { axis, zoom, outerIndex, outerGap }
    let result = callAxisFunction(config.getInnerGaps?.trim() || AXIS_DEFAULT_INNER_GAPS_FN, AXIS_ARG_NAMES, [info, node, view])
    if (!Array.isArray(result) || result.length === 0) {
      result = callAxisFunction(AXIS_DEFAULT_INNER_GAPS_FN, AXIS_ARG_NAMES, [info, node, view])
    }
    if (!Array.isArray(result) || result.length === 0) result = defaultInnerGaps(axis, zoom, outerGap)
    const gaps = result.map((v: unknown) => Number(v)).filter((v: number) => Number.isFinite(v) && v > 0)
    return gaps.length > 0 ? gaps : defaultInnerGaps(axis, zoom, outerGap)
  }

  const getTickWidth = (info: AxisRecord): number => {
    let result = callAxisFunction(config.getTickWidth?.trim() || AXIS_DEFAULT_TICK_WIDTH_FN, AXIS_ARG_NAMES, [info, node, view])
    if (result === undefined || result === null || !Number.isFinite(Number(result))) {
      result = callAxisFunction(AXIS_DEFAULT_TICK_WIDTH_FN, AXIS_ARG_NAMES, [info, node, view])
    }
    const width = Number(result)
    if (Number.isFinite(width)) return Math.max(0, width)
    return defaultTickWidth(String(info.axis) as AxisKey, axisNum(info.innerIndex, 0))
  }

  const getTickHeight = (info: AxisRecord): number => {
    let result = callAxisFunction(config.getTickHeight?.trim() || AXIS_DEFAULT_TICK_HEIGHT_FN, AXIS_ARG_NAMES, [info, node, view])
    if (result === undefined || result === null || !Number.isFinite(Number(result))) {
      result = callAxisFunction(AXIS_DEFAULT_TICK_HEIGHT_FN, AXIS_ARG_NAMES, [info, node, view])
    }
    const height = Number(result)
    if (Number.isFinite(height)) return Math.max(0, height)
    return defaultTickHeight(String(info.axis) as AxisKey, axisNum(info.innerIndex, 0))
  }

  const getTickLabel = (info: AxisRecord): unknown => {
    let result = callAxisFunction(config.getTickLabel?.trim() || AXIS_DEFAULT_TICK_LABEL_FN, AXIS_ARG_NAMES, [info, node, view])
    if (result === undefined || result === null) {
      result = callAxisFunction(AXIS_DEFAULT_TICK_LABEL_FN, AXIS_ARG_NAMES, [info, node, view])
    }
    if (result === undefined || result === null) result = defaultTickLabel(info)
    return result
  }

  const clampOffset = (axis: AxisKey, zoom: number, offset: number, axisRect: AxisRect): number => {
    const minOuter = axis === 'x' ? config.xMinOuterIndex : config.yMinOuterIndex
    const maxOuter = axis === 'x' ? config.xMaxOuterIndex : config.yMaxOuterIndex
    let lower = -Infinity
    let upper = Infinity
    if (minOuter !== undefined || maxOuter !== undefined) {
      if (minOuter !== undefined) {
        upper = 0
        if (minOuter < 0) {
          for (let i = -1; minOuter <= i; i -= 1) upper += getOuterGap(axis, i) * zoom
        } else {
          for (let i = 0; i < minOuter; i += 1) upper -= getOuterGap(axis, i) * zoom
        }
      }
      if (maxOuter !== undefined) {
        lower = 0
        if (maxOuter >= 0) {
          for (let i = 0; i <= maxOuter; i += 1) lower -= getOuterGap(axis, i) * zoom
        } else {
          for (let i = -1; maxOuter <= i; i -= 1) lower += getOuterGap(axis, i) * zoom
        }
        lower += axis === 'x' ? axisRect.width : axisRect.height
      }
    }
    return Math.min(Math.max(offset, lower), upper)
  }

  return { getOuterGap, getInnerGaps, getTickWidth, getTickHeight, getTickLabel, clampOffset }
}

interface RichSegment {
  text: string
  style: AxisRecord
  width: number
  tokenType: 'text' | 'image'
  imageUrl: string
}

function parseRichContent(ctx: CanvasRenderingContext2D, text: string, labelStyle: AxisRecord, images: AxisImageMap) {
  const richList = Array.isArray(labelStyle.rich) ? labelStyle.rich : []
  const richMap = new Map<string, AxisRecord>()
  for (const raw of richList) {
    const item = raw && typeof raw === 'object' ? (raw as AxisRecord) : null
    const name = item ? String(item.styleName ?? '') : ''
    if (name) richMap.set(name, item!)
  }
  const baseFont = normalizeFont(String(labelStyle.font || '14px sans-serif, Arial'))
  const baseColor = String(labelStyle.color || 'rgb(255,255,255)')
  const lines: RichSegment[][] = [[]]
  const pushText = (rawText: string, style: AxisRecord | null, tokenType: 'text' | 'image' = 'text', imageUrl = '') => {
    const parts = rawText.split('\n')
    parts.forEach((part, idx) => {
      if (idx > 0) lines.push([])
      if (!part) return
      const font = normalizeFont(String(style?.font || baseFont))
      ctx.font = font
      let width = ctx.measureText(part).width
      const letterGap = axisNum(style?.letterGap, 0)
      if (letterGap) width = Math.max(0, width + letterGap * Math.max(0, part.length - 1))
      const imageWidth = Math.max(0, axisNum(style?.imageWidth, 0))
      const finalWidth = tokenType === 'image' ? imageWidth || 12 : width
      lines[lines.length - 1]!.push({
        text: part,
        style: style ?? {},
        width: finalWidth,
        tokenType,
        imageUrl,
      })
    })
  }

  const pattern = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  let last = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text))) {
    if (match.index > last) pushText(text.slice(last, match.index), null)
    const name = match[1]!
    const value = match[2]!
    const rich = richMap.get(name)
    if (!rich) {
      pushText(match[0], null)
    } else if (String(rich.type || 'text') === 'image') {
      const url = String(rich.image || '')
      const loaded = images[url]
      const w = Math.max(1, axisNum(rich.imageWidth, 12))
      const h = Math.max(1, axisNum(rich.imageHeight, 12))
      const imageWidth = loaded && loaded.naturalWidth > 0 ? (w || h) : w
      const segment: RichSegment = {
        text: value || '',
        style: rich,
        width: imageWidth,
        tokenType: 'image',
        imageUrl: url,
      }
      lines[lines.length - 1]!.push(segment)
    } else {
      pushText(value, rich)
    }
    last = pattern.lastIndex
  }
  if (last < text.length) pushText(text.slice(last), null)
  if (lines.length === 0) lines.push([])
  if (lines.length === 1 && lines[0]!.length === 0) {
    pushText('', null)
  }
  const lineHeights = lines.map((line) => {
    let lh = Math.max(1, axisNum(labelStyle.lineHeight, 0) || parseFont(String(labelStyle.font || '')).fontSize)
    for (const seg of line) {
      const segLh = axisNum(seg.style.lineHeight, 0)
      if (segLh > 0) lh = Math.max(lh, segLh)
    }
    return lh
  })
  return { lines, lineHeights, baseFont, baseColor, richMap }
}

function formatAxisTickLabel(
  rawLabel: unknown,
  labelStyle: AxisRecord,
  formatterInfo: Record<string, unknown>,
  node: Node2D,
  view: Record<string, unknown>,
): string {
  let text = rawLabel === undefined || rawLabel === null ? '' : String(rawLabel)
  const getFormatter = String(labelStyle.getFormatter || '').trim()
  if (getFormatter) {
    const custom = callAxisFunction(getFormatter, AXIS_ARG_NAMES, [{ ...formatterInfo, text, content: text }, node, view])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  const formatter = String(labelStyle.formatter || '')
  if (formatter) {
    text = formatter
      .replace(/\{a\}/g, text)
      .replace(/\{b\}/g, text)
      .replace(/\{text\}/g, text)
      .replace(/\{content\}/g, text)
      .replace(/\{value\}/g, text)
  }
  return text
}

function drawRichLine(
  ctx: CanvasRenderingContext2D,
  segments: RichSegment[],
  x: number,
  baselineY: number,
  labelStyle: AxisRecord,
  images: AxisImageMap,
) {
  const baseFont = normalizeFont(String(labelStyle.font || '14px sans-serif, Arial'))
  const baseColor = String(labelStyle.color || 'rgb(255,255,255)')
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  let cursor = x
  for (const seg of segments) {
    const offsetX = axisNum(seg.style.offsetX, 0)
    const offsetY = axisNum(seg.style.offsetY, 0)
    const drawX = cursor + offsetX
    const baseLine = baselineY + offsetY
    const segFont = normalizeFont(String(seg.style.font || baseFont))
    const segFontSize = parseFont(segFont).fontSize
    const segLineHeight = Math.max(1, axisNum(seg.style.lineHeight, 0) || axisNum(labelStyle.lineHeight, 0) || segFontSize)
    ctx.save()
    const shadowColor = String(seg.style.shadowColor || '').trim()
    if (shadowColor) {
      ctx.shadowColor = axisPaint(ctx, shadowColor, { x: drawX, y: baseLine - segFontSize, width: seg.width, height: segLineHeight }, shadowColor) as string
      ctx.shadowBlur = Math.max(0, axisNum(seg.style.shadowBlur, 6))
      ctx.shadowOffsetX = axisNum(seg.style.shadowOffsetX, 3)
      ctx.shadowOffsetY = axisNum(seg.style.shadowOffsetY, 3)
    }
    if (seg.tokenType === 'image') {
      const img = seg.imageUrl ? images[seg.imageUrl] : null
      const ih = Math.max(1, axisNum(seg.style.imageHeight, 12))
      if (img && img.naturalWidth > 0) {
        ctx.drawImage(img, drawX, baseLine - ih, seg.width, ih)
      } else if (seg.imageUrl) {
        const fill = seg.style.imageColor || seg.style.strokeColor || seg.style.color || baseColor
        ctx.fillStyle = axisPaint(ctx, fill, { x: drawX, y: baseLine - ih, width: seg.width, height: ih }, baseColor)
        ctx.fillRect(drawX, baseLine - ih, seg.width, ih)
      }
      ctx.restore()
      cursor += seg.width
      continue
    }
    const background = String(seg.style.background || '').trim()
    if (background) {
      ctx.fillStyle = axisPaint(ctx, background, { x: drawX, y: baseLine - segLineHeight, width: seg.width, height: segLineHeight }, background)
      ctx.fillRect(drawX, baseLine - segLineHeight, seg.width, segLineHeight)
    }
    const font = segFont
    const color = axisPaint(ctx, seg.style.color || baseColor, { x: drawX, y: baseLine - segFontSize, width: seg.width, height: segFontSize }, baseColor)
    ctx.font = font
    ctx.fillStyle = color
    const text = seg.text
    const letterGap = axisNum(seg.style.letterGap, axisNum(labelStyle.letterGap, 0))
    const drawTextWithStyle = () => {
      const strokeWidth = Math.max(0, axisNum(seg.style.strokeWidth, 0))
      const strokeColor = String(seg.style.strokeColor || '').trim()
      if (letterGap) {
        let px = drawX
        for (const ch of text) {
          ctx.fillText(ch, px, baseLine)
          if (strokeWidth > 0 && strokeColor) {
            ctx.save()
            ctx.lineWidth = strokeWidth
            ctx.strokeStyle = axisPaint(ctx, strokeColor, { x: px, y: baseLine - segFontSize, width: ctx.measureText(ch).width, height: segFontSize }, strokeColor)
            ctx.strokeText(ch, px, baseLine)
            ctx.restore()
          }
          px += ctx.measureText(ch).width + letterGap
        }
      } else {
        ctx.fillText(text, drawX, baseLine)
        if (strokeWidth > 0 && strokeColor) {
          ctx.save()
          ctx.lineWidth = strokeWidth
          ctx.strokeStyle = axisPaint(ctx, strokeColor, { x: drawX, y: baseLine - segFontSize, width: seg.width, height: segFontSize }, strokeColor)
          ctx.strokeText(text, drawX, baseLine)
          ctx.restore()
        }
      }
    }
    drawTextWithStyle()
    const decoration = String(seg.style.decoration || '').trim()
    if (decoration) {
      const decoWidth = Math.max(1, axisNum(seg.style.strokeWidth, 1))
      const decoColor = axisPaint(ctx, seg.style.strokeColor || seg.style.color || baseColor, { x: drawX, y: baseLine - segFontSize, width: seg.width, height: segFontSize }, baseColor)
      const lineY =
        decoration === 'overline'
          ? baseLine - segFontSize * 0.85
          : decoration === 'strikethrough'
            ? baseLine - segFontSize * 0.35
            : baseLine + 2
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(drawX, lineY)
      ctx.lineTo(drawX + seg.width, lineY)
      ctx.lineWidth = decoWidth
      ctx.strokeStyle = decoColor
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
    cursor += seg.width
  }
}

function wrapPlainText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, overflow: string): string[] {
  const rawLines = text.split('\n')
  if (!Number.isFinite(maxWidth) || maxWidth <= 0 || (overflow !== 'break' && overflow !== 'breakWord')) return rawLines
  const lines: string[] = []
  for (const rawLine of rawLines) {
    if (!rawLine) {
      lines.push('')
      continue
    }
    if (ctx.measureText(rawLine).width <= maxWidth) {
      lines.push(rawLine)
      continue
    }
    if (overflow === 'breakWord' && rawLine.includes(' ')) {
      let current = ''
      for (const word of rawLine.split(' ')) {
        const test = current ? `${current} ${word}` : word
        if (current && ctx.measureText(test).width > maxWidth) {
          lines.push(current)
          current = word
        } else {
          current = test
        }
      }
      if (current) lines.push(current)
      continue
    }
    let current = ''
    for (const ch of Array.from(rawLine)) {
      const test = current + ch
      if (current && ctx.measureText(test).width > maxWidth) {
        lines.push(current)
        current = ch
      } else {
        current = test
      }
    }
    if (current) lines.push(current)
  }
  return lines
}

function truncateLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, ellipsis: string): string {
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) return text
  if (ctx.measureText(text).width <= maxWidth) return text
  if (ctx.measureText(ellipsis).width > maxWidth) return ''
  let result = text
  while (result.length > 0 && ctx.measureText(result + ellipsis).width > maxWidth) {
    result = result.slice(0, -1)
  }
  return result + ellipsis
}

function drawTickLabel(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  view: Record<string, unknown>,
  images: AxisImageMap,
  axis: AxisKey,
  labelStyle: AxisRecord,
  content: string,
  anchor: { x: number; y: number },
  tickInfo: AxisRecord,
  innerGaps: number[],
  innerIndex: number,
  outerIndex: number,
  interactiveInfos: AxisInteractiveInfo[],
): AxisRect | null {
  if (!labelStyle.visible) return null
  const padding: [number, number, number, number] = Array.isArray(labelStyle.padding)
    ? [
        axisNum(labelStyle.padding[0], 0),
        axisNum(labelStyle.padding[1], 0),
        axisNum(labelStyle.padding[2], 0),
        axisNum(labelStyle.padding[3], 0),
      ]
    : [0, 0, 0, 0]
  const font = normalizeFont(String(labelStyle.font || '14px sans-serif, Arial'))
  const fontSize = parseFont(font).fontSize
  const lineHeight = Math.max(1, axisNum(labelStyle.lineHeight, 0) || fontSize)
  const letterGap = axisNum(labelStyle.letterGap, 0)
  const parsed = parseRichContent(ctx, content, labelStyle, images)
  const isRich = Array.isArray(labelStyle.rich) && labelStyle.rich.length > 0 && /\{[A-Za-z0-9_-]+\|[^}]*\}/.test(content)
  let lines: RichSegment[][] = parsed.lines
  let lineHeights = parsed.lineHeights
  const maxContentWidth = Math.max(0, axisNum(labelStyle.width, 0) - padding[1] - padding[3])
  const overflow = String(labelStyle.overflow || 'clip')
  const ellipsis = String(labelStyle.ellipsis ?? '...')
  if (!isRich) {
    ctx.font = font
    const text = content
    const plainLines = wrapPlainText(ctx, text, maxContentWidth, overflow)
    const finalLines = overflow === 'ellipsis'
      ? plainLines.map((line) => (maxContentWidth > 0 ? truncateLine(ctx, line, maxContentWidth, ellipsis) : line))
      : plainLines
    lines = finalLines.map((line) => [{
      text: line,
      style: {},
      width: (() => {
        ctx.font = font
        const w = ctx.measureText(line).width
        return letterGap ? Math.max(0, w + letterGap * Math.max(0, line.length - 1)) : w
      })(),
      tokenType: 'text' as const,
      imageUrl: '',
    }])
    lineHeights = lines.map(() => lineHeight)
  } else if (maxContentWidth > 0) {
    let maxLineWidth = 0
    for (const line of lines) {
      const lw = line.reduce((sum, seg) => sum + seg.width, 0)
      if (lw > maxLineWidth) maxLineWidth = lw
    }
    if ((overflow === 'break' || overflow === 'breakWord') && maxLineWidth > maxContentWidth) {
      const flattened = content.replace(/\{[A-Za-z0-9_-]+\|([^}]*)\}/g, '$1')
      ctx.font = font
      const wrapped = wrapPlainText(ctx, flattened, maxContentWidth, overflow)
      lines = wrapped.map((line) => [{
        text: line,
        style: {},
        width: (() => {
          ctx.font = font
          const w = ctx.measureText(line).width
          return letterGap ? Math.max(0, w + letterGap * Math.max(0, line.length - 1)) : w
        })(),
        tokenType: 'text' as const,
        imageUrl: '',
      }])
      lineHeights = lines.map(() => lineHeight)
    }
  }
  if ((labelStyle.overflow === 'clip' || overflow === 'ellipsis') && maxContentWidth > 0 && isRich) {
    lines = lines.map((line) => {
      const pieces: RichSegment[] = []
      let remaining = maxContentWidth
      for (const seg of line) {
        if (remaining <= 0) break
        if (seg.width <= remaining) {
          pieces.push(seg)
          remaining -= seg.width
        } else if (overflow === 'ellipsis' && seg.tokenType === 'text') {
          ctx.font = normalizeFont(String(seg.style.font || font))
          const truncated = truncateLine(ctx, seg.text, remaining, ellipsis)
          if (truncated) {
            ctx.font = normalizeFont(String(seg.style.font || font))
            pieces.push({ ...seg, text: truncated, width: ctx.measureText(truncated).width })
          }
          remaining = 0
          break
        } else {
          break
        }
      }
      return pieces
    })
  }
  const contentWidth = Math.max(0, ...lines.map((line) => line.reduce((sum, seg) => sum + seg.width, 0)))
  const totalContentHeight = lineHeights.reduce((sum, lh) => sum + lh, 0) + Math.max(0, lines.length - 1) * axisNum(labelStyle.vGap, 0)
  const implicitWidth = Math.max(0, contentWidth + padding[1] + padding[3])
  const implicitHeight = Math.max(0, totalContentHeight + padding[0] + padding[2])
  const boxWidth = Math.max(0, axisNum(labelStyle.width, 0)) || implicitWidth
  const boxHeight = Math.max(0, axisNum(labelStyle.height, 0)) || implicitHeight
  const position = String(labelStyle.position || 'top')
  let align = String(labelStyle.align ?? '')
  let vAlign = String(labelStyle.vAlign ?? '')
  if (!align) {
    if (position === 'left') align = 'right'
    else if (position === 'right') align = 'left'
    else align = 'center'
  }
  if (!vAlign) {
    if (position === 'top') vAlign = 'bottom'
    else if (position === 'bottom') vAlign = 'top'
    else vAlign = 'middle'
  }
  const distance = axisNum(labelStyle.distance, 5)
  let x = anchor.x
  let y = anchor.y
  if (align === 'left') x = anchor.x
  else if (align === 'right') x = anchor.x - boxWidth
  else x = anchor.x - boxWidth / 2
  if (vAlign === 'top') y = anchor.y
  else if (vAlign === 'bottom') y = anchor.y - boxHeight
  else y = anchor.y - boxHeight / 2
  if (position === 'top') y -= distance
  else if (position === 'bottom') y += distance
  else if (position === 'left') x -= distance
  else if (position === 'right') x += distance
  x += axisNum(labelStyle.offsetX, 0)
  y += axisNum(labelStyle.offsetY, 0)
  const rect: AxisRect = { x, y, width: boxWidth, height: boxHeight }
  const rotate = (axisNum(labelStyle.rotate, 0) * Math.PI) / 180

  const paintLabel = () => {
    ctx.save()
    if (rotate) {
      const cx = rect.x + rect.width / 2
      const cy = rect.y + rect.height / 2
      ctx.translate(cx, cy)
      ctx.rotate(rotate)
      ctx.translate(-cx, -cy)
    }
    const shadowColor = String(labelStyle.shadowColor || '').trim()
    if (shadowColor) {
      ctx.shadowColor = axisPaint(ctx, shadowColor, rect, shadowColor) as string
      ctx.shadowBlur = Math.max(0, axisNum(labelStyle.shadowBlur, 6))
      ctx.shadowOffsetX = axisNum(labelStyle.shadowOffsetX, 3)
      ctx.shadowOffsetY = axisNum(labelStyle.shadowOffsetY, 3)
    }
    const background = String(labelStyle.background || '').trim()
    if (background) {
      ctx.save()
      roundedRectPath(ctx, rect, axisNum(labelStyle.cornerRadius, 0))
      ctx.fillStyle = axisPaint(ctx, background, rect, background)
      ctx.fill()
      ctx.restore()
    }
    const borderColor = String(labelStyle.borderColor || '').trim()
    const borderWidth = Math.max(0, axisNum(labelStyle.borderWidth, 0))
    if (borderColor && borderWidth > 0) {
      ctx.save()
      roundedRectPath(ctx, rect, axisNum(labelStyle.cornerRadius, 0))
      ctx.lineWidth = borderWidth
      ctx.strokeStyle = axisPaint(ctx, borderColor, rect, borderColor)
      const pattern = Array.isArray(labelStyle.borderPattern)
        ? labelStyle.borderPattern.map((v: unknown) => axisNum(v, 0)).filter((v: number) => v > 0)
        : []
      if (pattern.length > 0) {
        const max = Math.max(...pattern)
        ctx.setLineDash(pattern.length === 1 ? [pattern[0]!, pattern[0]!] : pattern)
        ctx.lineDashOffset = axisNum(labelStyle.borderDashOffset, 0)
        if (max <= 0) ctx.setLineDash([])
      }
      ctx.stroke()
      ctx.restore()
    }
    const clipText = axisNum(labelStyle.width, 0) > 0 || axisNum(labelStyle.height, 0) > 0
    if (clipText) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(
        rect.x + padding[3],
        rect.y + padding[0],
        Math.max(0, rect.width - padding[1] - padding[3]),
        Math.max(0, rect.height - padding[0] - padding[2]),
      )
      ctx.clip()
    }
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    let baseline = rect.y + padding[0]
    lines.forEach((line, idx) => {
      const lh = lineHeights[idx] ?? lineHeight
      const lineWidth = line.reduce((sum, seg) => sum + seg.width, 0)
      let lineX = rect.x + padding[3]
      if (align === 'center') lineX = rect.x + (rect.width - lineWidth) / 2
      else if (align === 'right') lineX = rect.x + rect.width - padding[1] - lineWidth
      const baselineY = baseline + lh / 2 + fontSize * 0.35
      if (isRich) {
        drawRichLine(ctx, line, lineX, baselineY, labelStyle, images)
      } else {
        const color = axisPaint(ctx, labelStyle.color || 'rgb(255,255,255)', rect, 'rgb(255,255,255)')
        ctx.font = font
        ctx.fillStyle = color
        ctx.textBaseline = 'alphabetic'
        ctx.textAlign = 'left'
        const seg = line[0]
        const text = seg?.text ?? ''
        if (letterGap) {
          let px = lineX
          for (const ch of Array.from(text)) {
            ctx.fillText(ch, px, baselineY)
            px += ctx.measureText(ch).width + letterGap
          }
        } else {
          ctx.fillText(text, lineX, baselineY)
        }
      }
      baseline += lh + axisNum(labelStyle.vGap, 0)
    })
    if (clipText) ctx.restore()
    ctx.restore()
  }

  const labelInfo = {
    ...tickInfo,
    axis,
    outerIndex,
    innerIndex,
    innerLength: innerGaps.length,
    content,
    text: content,
    value: content,
    anchor,
    rect,
    style: labelStyle,
    data: node,
    view,
    defaultDraw: paintLabel,
  }
  const drawFn = String(labelStyle.draw || '').trim()
  if (drawFn) {
    const result = callAxisFunction(drawFn, ['g', 'info', 'data', 'view'], [ctx, labelInfo, node, view])
    if (result && typeof (result as { rect?: AxisRect }).rect === 'object') {
      const customRect = normalizeRect((result as { rect: AxisRect }).rect)
      interactiveInfos.push({ rect: customRect, label: content, funInfo: labelInfo })
      return customRect
    }
  } else {
    paintLabel()
  }
  interactiveInfos.push({ rect, label: content, funInfo: labelInfo })
  return rect
}

function drawAxisLine(
  ctx: CanvasRenderingContext2D,
  axis: AxisKey,
  axisRect: AxisRect,
  style: AxisRecord,
) {
  if (axis === 'x' && axisRect.height <= 0) return
  if (axis === 'y' && axisRect.width <= 0) return
  const lineStyle = style.axisLine as AxisRecord
  const color = String(lineStyle.color || 'rgb(51,153,255)')
  ctx.save()
  ctx.beginPath()
  if (axis === 'x') {
    const thickness = axisRect.height
    const paintRect: AxisRect = { x: axisRect.x, y: axisRect.y - thickness / 2, width: axisRect.width, height: thickness }
    ctx.moveTo(axisRect.x, axisRect.y)
    ctx.lineTo(axisRect.x + axisRect.width, axisRect.y)
    ctx.lineWidth = thickness
    ctx.strokeStyle = axisPaint(ctx, color, paintRect, color)
  } else {
    const thickness = axisRect.width
    const paintRect: AxisRect = { x: axisRect.x - thickness / 2, y: axisRect.y, width: thickness, height: axisRect.height }
    ctx.moveTo(axisRect.x, axisRect.y)
    ctx.lineTo(axisRect.x, axisRect.y + axisRect.height)
    ctx.lineWidth = thickness
    ctx.strokeStyle = axisPaint(ctx, color, paintRect, color)
  }
  ctx.stroke()
  ctx.restore()
}

function safeGapLoop(
  start: number,
  end: number,
  stepSign: 1 | -1,
  gapAt: (index: number) => number,
  onOuter: (outerIndex: number, position: number) => void,
) {
  if (stepSign > 0) {
    let outerIndex = 0
    let position = start
    let guard = 0
    while (position <= end && guard < 5000) {
      onOuter(outerIndex, position)
      const gap = gapAt(outerIndex) || 200
      position += gap
      outerIndex += 1
      guard += 1
    }
  } else {
    let outerIndex = -1
    let gap = gapAt(-1) || 200
    let position = start - gap
    let guard = 0
    while (position + gap >= end && guard < 5000) {
      onOuter(outerIndex, position)
      outerIndex -= 1
      gap = gapAt(outerIndex) || 200
      position -= gap
      guard += 1
    }
  }
}

function drawXAxis(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  view: Record<string, unknown>,
  images: AxisImageMap,
  config: AxisChartConfig,
  layout: AxisLayout,
  runtime: AxisRuntime,
  interactiveInfos: AxisInteractiveInfo[],
  visibleOuterIndexes: number[],
) {
  const style = config.xAxisStyle
  const axisRect = layout.xAxisRect
  drawAxisLine(ctx, 'x', axisRect, style)
  const tickStyle = style.tickLine as AxisRecord
  const labelStyle = style.tickLabel as AxisRecord
  const zoom = config.zx
  const tx = config.tx
  const origin = axisRect.x + tx

  const drawOuter = (outerIndex: number, outerX: number) => {
    if (config.xMinOuterIndex !== undefined && outerIndex < config.xMinOuterIndex) return
    if (config.xMaxOuterIndex !== undefined && outerIndex > config.xMaxOuterIndex) return
    const outerGap = runtime.getOuterGap('x', outerIndex) * zoom
    const innerGaps = runtime.getInnerGaps('x', outerIndex, outerGap, zoom)
    const positions: Array<{ x: number; y: number; gap: number }> = []
    let offset = 0
    for (const gap of innerGaps) {
      positions.push({ x: outerX + offset, y: axisRect.y, gap })
      offset += gap
    }
    positions.forEach((point, innerIndex) => {
      if (point.x < axisRect.x || point.x > axisRect.x + axisRect.width) return
      const tickInfo = {
        axis: 'x',
        zoom,
        outerIndex,
        innerIndex,
        innerLength: innerGaps.length,
      }
      const tickWidth = runtime.getTickWidth(tickInfo)
      const tickHeight = runtime.getTickHeight(tickInfo)
      const tickVAlign = String(tickStyle.vAlign || 'top')
      let lineStart = 0
      let lineEnd = 0
      if (tickVAlign === 'top') {
        lineStart = point.y
        lineEnd = point.y - tickHeight
      } else if (tickVAlign === 'middle') {
        lineStart = point.y - tickHeight / 2
        lineEnd = point.y + tickHeight / 2
      } else {
        lineStart = point.y
        lineEnd = point.y + tickHeight
      }
      const tickRect: AxisRect = { x: point.x - tickWidth / 2, y: 0, width: tickWidth, height: tickHeight }
      if (tickVAlign === 'top') tickRect.y = lineEnd
      else if (tickVAlign === 'middle') tickRect.y = lineStart
      else tickRect.y = lineStart
      if (tickWidth > 0) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(point.x, lineStart)
        ctx.lineTo(point.x, lineEnd)
        ctx.lineWidth = tickWidth
        ctx.strokeStyle = axisPaint(
          ctx,
          tickStyle.color || 'rgb(51,153,255)',
          tickRect,
          'rgb(51,153,255)',
        )
        ctx.stroke()
        ctx.restore()
      }
      const rawLabel = runtime.getTickLabel(tickInfo)
      if (rawLabel === undefined || rawLabel === null) return
      const anchor = { x: point.x, y: lineEnd }
      const alignReferPoint = String(labelStyle.alignReferPoint || '')
      if (alignReferPoint === 'nextPoint') {
        anchor.x += point.gap / 2
      } else if (alignReferPoint === 'prevPoint') {
        if (innerIndex === 0) {
          const prevGaps = runtime.getInnerGaps('x', outerIndex - 1, runtime.getOuterGap('x', outerIndex - 1) * zoom, zoom)
          anchor.x -= (prevGaps[prevGaps.length - 1] ?? 0) / 2
        } else {
          anchor.x -= (innerGaps[innerIndex - 1] ?? 0) / 2
        }
      }
      const formatInfo = {
        axis: 'x',
        outerIndex,
        innerIndex,
        innerLength: innerGaps.length,
        value: rawLabel,
        label: rawLabel,
        info: tickInfo,
        x: anchor.x,
        y: anchor.y,
        style: labelStyle,
      }
      const text = formatAxisTickLabel(rawLabel, labelStyle, formatInfo, node, view)
      if (!text) return
      drawTickLabel(
        ctx,
        node,
        view,
        images,
        'x',
        labelStyle,
        text,
        anchor,
        tickInfo,
        innerGaps,
        innerIndex,
        outerIndex,
        interactiveInfos,
      )
    })
  }

  safeGapLoop(origin, axisRect.x + axisRect.width, 1, (outerIndex) => runtime.getOuterGap('x', outerIndex) * zoom, (outerIndex, position) => {
    visibleOuterIndexes.push(outerIndex)
    drawOuter(outerIndex, position)
  })
  const negativeIndexes: number[] = []
  const negativePositions: number[] = []
  safeGapLoop(origin, axisRect.x, -1, (outerIndex) => runtime.getOuterGap('x', outerIndex) * zoom, (outerIndex, position) => {
    negativeIndexes.push(outerIndex)
    negativePositions.push(position)
  })
  for (let i = negativeIndexes.length - 1; i >= 0; i -= 1) {
    visibleOuterIndexes.unshift(negativeIndexes[i]!)
  }
  for (let i = 0; i < negativeIndexes.length; i += 1) {
    drawOuter(negativeIndexes[i]!, negativePositions[i]!)
  }
}

function drawYAxis(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  view: Record<string, unknown>,
  images: AxisImageMap,
  config: AxisChartConfig,
  layout: AxisLayout,
  runtime: AxisRuntime,
  interactiveInfos: AxisInteractiveInfo[],
  visibleOuterIndexes: number[],
) {
  const style = config.yAxisStyle
  const axisRect = layout.yAxisRect
  drawAxisLine(ctx, 'y', axisRect, style)
  const tickStyle = style.tickLine as AxisRecord
  const labelStyle = style.tickLabel as AxisRecord
  const zoom = config.zy
  const ty = config.ty
  const origin = axisRect.y + ty

  const drawOuter = (outerIndex: number, outerY: number) => {
    if (config.yMinOuterIndex !== undefined && outerIndex < config.yMinOuterIndex) return
    if (config.yMaxOuterIndex !== undefined && outerIndex > config.yMaxOuterIndex) return
    const outerGap = runtime.getOuterGap('y', outerIndex) * zoom
    const innerGaps = runtime.getInnerGaps('y', outerIndex, outerGap, zoom)
    const positions: Array<{ x: number; y: number; gap: number }> = []
    let offset = 0
    for (const gap of innerGaps) {
      positions.push({ x: axisRect.x, y: outerY + offset, gap })
      offset += gap
    }
    positions.forEach((point, innerIndex) => {
      if (point.y < axisRect.y || point.y > axisRect.y + axisRect.height) return
      const tickInfo = {
        axis: 'y',
        zoom,
        outerIndex,
        innerIndex,
        innerLength: innerGaps.length,
      }
      const tickWidth = runtime.getTickWidth(tickInfo)
      const tickHeight = runtime.getTickHeight(tickInfo)
      const tickAlign = String(tickStyle.align || 'left')
      let lineStart = 0
      let lineEnd = 0
      if (tickAlign === 'left') {
        lineStart = point.x
        lineEnd = point.x - tickWidth
      } else if (tickAlign === 'center') {
        lineStart = point.x - tickWidth / 2
        lineEnd = point.x + tickWidth / 2
      } else {
        lineStart = point.x
        lineEnd = point.x + tickWidth
      }
      const tickRect: AxisRect = {
        x: tickAlign === 'left' ? lineEnd : tickAlign === 'center' ? lineStart : lineStart,
        y: point.y - tickHeight / 2,
        width: tickWidth,
        height: tickHeight,
      }
      if (tickHeight > 0) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(lineStart, point.y)
        ctx.lineTo(lineEnd, point.y)
        ctx.lineWidth = tickHeight
        ctx.strokeStyle = axisPaint(ctx, tickStyle.color || 'rgb(51,153,255)', tickRect, 'rgb(51,153,255)')
        ctx.stroke()
        ctx.restore()
      }
      const rawLabel = runtime.getTickLabel(tickInfo)
      if (rawLabel === undefined || rawLabel === null) return
      const anchor = { x: lineEnd, y: point.y }
      const alignReferPoint = String(labelStyle.alignReferPoint || '')
      if (alignReferPoint === 'nextPoint') {
        anchor.y += point.gap / 2
      } else if (alignReferPoint === 'prevPoint') {
        if (innerIndex === 0) {
          const prevGaps = runtime.getInnerGaps('y', outerIndex - 1, runtime.getOuterGap('y', outerIndex - 1) * zoom, zoom)
          anchor.y -= (prevGaps[prevGaps.length - 1] ?? 0) / 2
        } else {
          anchor.y -= (innerGaps[innerIndex - 1] ?? 0) / 2
        }
      }
      const formatInfo = {
        axis: 'y',
        outerIndex,
        innerIndex,
        innerLength: innerGaps.length,
        value: rawLabel,
        label: rawLabel,
        info: tickInfo,
        x: anchor.x,
        y: anchor.y,
        style: labelStyle,
      }
      const text = formatAxisTickLabel(rawLabel, labelStyle, formatInfo, node, view)
      if (!text) return
      drawTickLabel(
        ctx,
        node,
        view,
        images,
        'y',
        labelStyle,
        text,
        anchor,
        tickInfo,
        innerGaps,
        innerIndex,
        outerIndex,
        interactiveInfos,
      )
    })
  }

  safeGapLoop(origin, axisRect.y + axisRect.height, 1, (outerIndex) => runtime.getOuterGap('y', outerIndex) * zoom, (outerIndex, position) => {
    visibleOuterIndexes.push(outerIndex)
    drawOuter(outerIndex, position)
  })
  const negativeIndexes: number[] = []
  const negativePositions: number[] = []
  safeGapLoop(origin, axisRect.y, -1, (outerIndex) => runtime.getOuterGap('y', outerIndex) * zoom, (outerIndex, position) => {
    negativeIndexes.push(outerIndex)
    negativePositions.push(position)
  })
  for (let i = negativeIndexes.length - 1; i >= 0; i -= 1) {
    visibleOuterIndexes.unshift(negativeIndexes[i]!)
  }
  for (let i = 0; i < negativeIndexes.length; i += 1) {
    drawOuter(negativeIndexes[i]!, negativePositions[i]!)
  }
}

function buildAxisPointGetter(
  axis: AxisKey,
  runtime: AxisRuntime,
  axisRect: AxisRect,
  offset: number,
  zoom: number,
) {
  return (outerIndex: number): number => {
    const base = axis === 'x' ? axisRect.x + offset : axisRect.y + offset
    if (outerIndex === 0) return base
    let distance = 0
    if (outerIndex > 0) {
      for (let i = 0; i < outerIndex; i += 1) distance += runtime.getOuterGap(axis, i) * zoom
      return base + distance
    }
    for (let i = -1; outerIndex <= i; i -= 1) distance -= runtime.getOuterGap(axis, i) * zoom
    return base + distance
  }
}

export function collectAxisImageUrls(config: AxisChartConfig): string[] {
  const urls = new Set<string>()
  const add = (value: unknown) => {
    if (typeof value === 'string' && /^(https?:|data:|blob:|\/|\.\/)/i.test(value.trim())) urls.add(value.trim())
  }
  add(config.toolTipImage)
  for (const style of [config.xAxisStyle, config.yAxisStyle]) {
    const labelStyle = style.tickLabel as AxisRecord
    const richList = Array.isArray(labelStyle.rich) ? labelStyle.rich : []
    for (const raw of richList) {
      const item = raw && typeof raw === 'object' ? (raw as AxisRecord) : {}
      add(item.image)
    }
  }
  return Array.from(urls)
}

export function drawAxisChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: AxisImageMap = {},
  state: AxisDrawState = {},
  initialConfig?: AxisChartConfig,
): AxisDrawResult {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const config = initialConfig ?? resolveAxisChartConfig(node.widgetConfig)
  const layout = resolveAxisLayout(config, width, height)
  const view = { width, height, id: node.id, name: node.name }
  const runtime = createAxisRuntime(node, config, view, layout)
  const interactiveInfos: AxisInteractiveInfo[] = []
  const visibleX: number[] = []
  const visibleY: number[] = []

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()
  if (config.xVisible) {
    drawXAxis(ctx, node, view, images, config, layout, runtime, interactiveInfos, visibleX)
  }
  if (config.yVisible) {
    drawYAxis(ctx, node, view, images, config, layout, runtime, interactiveInfos, visibleY)
  }

  const xPoint = buildAxisPointGetter('x', runtime, layout.xAxisRect, config.tx, config.zx)
  const yPoint = buildAxisPointGetter('y', runtime, layout.yAxisRect, config.ty, config.zy)
  const ui: AxisUiState = {
    ...layout,
    interactiveInfos,
    xAxis: config.xVisible
      ? { axisRect: layout.xAxisRect, interactiveRect: layout.xInteractiveRect }
      : undefined,
    yAxis: config.yVisible
      ? { axisRect: layout.yAxisRect, interactiveRect: layout.yInteractiveRect }
      : undefined,
  }
  const drawInfo = {
    rect: layout.rect,
    contentRect: layout.contentRect,
    xAxis: {
      zoom: config.zx,
      visibleOuterIndexs: visibleX,
      getXByOuterIndex: xPoint,
      getGapByOuterIndex: (outerIndex: number) => runtime.getOuterGap('x', outerIndex) * config.zx,
    },
    yAxis: {
      zoom: config.zy,
      visibleOuterIndexs: visibleY,
      getYByOuterIndex: yPoint,
      getGapByOuterIndex: (outerIndex: number) => runtime.getOuterGap('y', outerIndex) * config.zy,
    },
    ui,
    interactiveInfos,
    params: config,
    data: node,
    view,
  }
  const drawFn = config.draw.trim()
  if (drawFn) {
    callAxisFunction(drawFn, ['g', 'info', 'data', 'view'], [ctx, drawInfo, node, view])
  }
  const finalInfos = Array.isArray(ui.interactiveInfos) ? ui.interactiveInfos : interactiveInfos
  ui.interactiveInfos = finalInfos

  const dataZoomRect = state.dataZoomRect
  if (dataZoomRect) {
    if (state.isValidDataZoom) {
      ctx.save()
      ctx.beginPath()
      ctx.fillStyle = axisPaint(ctx, config.dataZoomBackground, dataZoomRect, 'rgba(216,216,216,0.1)')
      ctx.fillRect(dataZoomRect.x, dataZoomRect.y, dataZoomRect.width, dataZoomRect.height)
      ctx.strokeStyle = axisPaint(ctx, config.dataZoomBorderColor, dataZoomRect, 'rgb(216,216,216)')
      ctx.strokeRect(dataZoomRect.x, dataZoomRect.y, dataZoomRect.width, dataZoomRect.height)
      if (state.isResizeDataZoom) {
        ctx.beginPath()
        ctx.moveTo(dataZoomRect.x, dataZoomRect.y)
        ctx.lineTo(dataZoomRect.x + dataZoomRect.width, dataZoomRect.y + dataZoomRect.height)
        ctx.moveTo(dataZoomRect.x + dataZoomRect.width, dataZoomRect.y)
        ctx.lineTo(dataZoomRect.x, dataZoomRect.y + dataZoomRect.height)
        ctx.stroke()
      }
      ctx.restore()
    }
  } else if (state.activeAxis === 'x' || state.activeAxis === 'y') {
    const areaStyle = state.activeAxis === 'x'
      ? (config.xAxisStyle.interactiveArea as AxisRecord)
      : (config.yAxisStyle.interactiveArea as AxisRecord)
    const areaRect = state.activeAxis === 'x' ? layout.xInteractiveRect : layout.yInteractiveRect
    const background = String(areaStyle.background || '')
    if (background && areaRect.width > 0 && areaRect.height > 0) {
      ctx.save()
      ctx.beginPath()
      ctx.fillStyle = axisPaint(ctx, background, areaRect, background)
      ctx.fillRect(areaRect.x, areaRect.y, areaRect.width, areaRect.height)
      ctx.restore()
    }
  }
  ctx.restore()

  return { config, layout, ui, interactiveInfos: finalInfos }
}

export function resolveAxisRectForHitTest(result: AxisDrawResult, x: number, y: number): AxisInteractiveInfo | null {
  const infos = result.interactiveInfos
  for (let i = infos.length - 1; i >= 0; i -= 1) {
    const info = infos[i]!
    if (containsPoint(info.rect, x, y)) return info
  }
  return null
}

export function resolveToolTipSize(
  value: unknown,
  fallback = { width: 0, height: 0 },
): { width?: number; height?: number } {
  if (Array.isArray(value) && value.length >= 2) {
    const width = Number(value[0])
    const height = Number(value[1])
    return {
      width: Number.isFinite(width) && width > 0 ? width : undefined,
      height: Number.isFinite(height) && height > 0 ? height : undefined,
    }
  }
  if (value && typeof value === 'object') {
    const rec = value as { width?: unknown; height?: unknown }
    const width = Number(rec.width)
    const height = Number(rec.height)
    return {
      width: Number.isFinite(width) && width > 0 ? width : undefined,
      height: Number.isFinite(height) && height > 0 ? height : undefined,
    }
  }
  return fallback
}

export function callAxisToolTipFunction(
  code: string,
  node: Node2D,
  view: Record<string, unknown>,
  info: Record<string, unknown>,
): unknown {
  if (!code.trim()) return undefined
  return callAxisFunction(code, AXIS_ARG_NAMES, [info, node, view])
}
