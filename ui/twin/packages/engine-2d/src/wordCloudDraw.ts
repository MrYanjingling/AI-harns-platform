import type { Node2D } from '@twin-studio/schema'

import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  getWordCloudItems,
  isWordCloudItemVisible,
  resolveWordCloudItemColor,
  resolveWordCloudItemWeight,
  type WordCloudConfig,
  type WordCloudDataItem,
  type WordCloudRecord,
} from './wordCloudStyle'

export type WordCloudImageMap = Record<string, HTMLImageElement | null>

export interface WordCloudSprite {
  gw: number
  gh: number
  occupied: Array<{ x: number; y: number }>
}

export interface WordCloudLayoutItem {
  key: string
  data: WordCloudDataItem
  dataIndex: number
  text: string
  weight: number
  color: unknown
  rotate: number
  scale: number
  font: string
  spite?: WordCloudSprite
  centerPoint?: { x: number; y: number }
  out?: boolean
}

export interface WordCloudLayout {
  width: number
  height: number
  rect: { x: number; y: number; width: number; height: number }
  gridWidth: number
  gridCountX: number
  gridCountY: number
  gridSpite: Array<Array<string>>
  maxRadius: number
  radiusPointMap: Record<number, Array<[number, number]>>
  wordItemList: WordCloudLayoutItem[]
  wordMap: Map<string, WordCloudLayoutItem>
  weightExtent: [number, number]
  single: boolean
  singleRect?: { x: number; y: number; width: number; height: number }
  shapeType: string
}

export interface WordCloudDrawOptions {
  hoveredKey?: string | null
  progress?: number
  hoverProgress?: number
}

const GRID_WIDTH = 4

let measureCanvas: HTMLCanvasElement | null = null
let measureCtx: CanvasRenderingContext2D | null = null
const fontHeightCache = new Map<string, number>()

function asRecord(v: unknown): WordCloudRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as WordCloudRecord) : {}
}

function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null
  if (measureCtx) return measureCtx
  measureCanvas = document.createElement('canvas')
  measureCtx = measureCanvas.getContext('2d')
  return measureCtx
}

export function measureWordCloudText(font: string, text: string): { width: number; height: number } {
  const ctx = getMeasureContext()
  if (!ctx) {
    const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(font || '')
    const fontSize = sizeMatch ? Number(sizeMatch[1]) || 12 : 12
    return { width: Math.max(2, text.length * fontSize * 0.6 + 2), height: fontSize * 1.3 }
  }
  ctx.font = font || '12px sans-serif, Arial'
  const key = ctx.font || font
  let height = fontHeightCache.get(key)
  if (height === undefined) {
    height = 2 * ctx.measureText('e').width
    fontHeightCache.set(key, height)
  }
  return { width: ctx.measureText(text).width + 2, height }
}

function rotateRectSize(width: number, height: number, rad: number): { width: number; height: number } {
  if (!rad) return { width, height }
  const cx = width / 2
  const cy = height / 2
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const corners: Array<[number, number]> = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ]
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const [x, y] of corners) {
    const dx = x - cx
    const dy = y - cy
    const rx = cx + dx * cos - dy * sin
    const ry = cy + dx * sin + dy * cos
    if (rx < minX) minX = rx
    if (rx > maxX) maxX = rx
    if (ry < minY) minY = ry
    if (ry > maxY) maxY = ry
  }
  return { width: maxX - minX, height: maxY - minY }
}

function buildSprite(text: string, font: string, rotate: number, scale: number): WordCloudSprite | null {
  const measured = measureWordCloudText(font, text)
  const rawWidth = measured.width * scale
  const rawHeight = measured.height * scale
  const rotated = rotate ? rotateRectSize(rawWidth, rawHeight, rotate) : { width: rawWidth, height: rawHeight }
  const gw = Math.ceil(rotated.width / GRID_WIDTH)
  const gh = Math.ceil(rotated.height / GRID_WIDTH)
  if (gw <= 0 || gh <= 0) return null
  const occupied: Array<{ x: number; y: number }> = []

  if (typeof document === 'undefined') {
    for (let y = 0; y < gh; y += 1) {
      for (let x = 0; x < gw; x += 1) occupied.push({ x, y })
    }
    return { gw, gh, occupied }
  }

  const cw = gw * GRID_WIDTH
  const ch = gh * GRID_WIDTH
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return { gw, gh, occupied: [] }
  ctx.save()
  ctx.translate(cw / 2, ch / 2)
  ctx.scale(scale, scale)
  ctx.rotate(rotate)
  ctx.font = font
  ctx.fillStyle = '#000'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillText(text, 0, 0)
  ctx.restore()
  let imageData: ImageData
  try {
    imageData = ctx.getImageData(0, 0, cw, ch)
  } catch {
    return { gw, gh, occupied }
  }
  const pixels = imageData.data
  for (let y = 0; y < gh; y += 1) {
    for (let x = 0; x < gw; x += 1) {
      let hasPixel = false
      for (let by = 0; by < GRID_WIDTH && !hasPixel; by += 1) {
        for (let bx = 0; bx < GRID_WIDTH; bx += 1) {
          const px = x * GRID_WIDTH + bx
          const py = y * GRID_WIDTH + by
          if (pixels[(py * cw + px) * 4 + 3]) {
            hasPixel = true
            break
          }
        }
      }
      if (hasPixel) occupied.push({ x, y })
    }
  }
  return { gw, gh, occupied }
}

function toShapeRadius(shapeType: string, angle: number): number {
  const PI = Math.PI
  switch (shapeType) {
    case 'cardioid':
      return 1 - Math.sin(angle)
    case 'diamond': {
      const t = angle % ((2 * PI) / 4)
      return 1 / (Math.cos(t) + Math.sin(t))
    }
    case 'square':
      return Math.min(1 / Math.abs(Math.cos(angle)), 1 / Math.abs(Math.sin(angle)))
    case 'triangle-right': {
      const t = angle % ((2 * PI) / 3)
      return 1 / (Math.cos(t) + Math.sqrt(3) * Math.sin(t))
    }
    case 'triangle-up': {
      const t = (angle + (3 * PI) / 2) % ((2 * PI) / 3)
      return 1 / (Math.cos(t) + Math.sqrt(3) * Math.sin(t))
    }
    case 'pentagon': {
      const t = (angle + 0.955) % ((2 * PI) / 5)
      return 1 / (Math.cos(t) + 0.726543 * Math.sin(t))
    }
    case 'star': {
      const t = (angle + 0.955) % ((2 * PI) / 10)
      if ((angle + 0.955) % ((2 * PI) / 5) - (2 * PI) / 10 >= 0) {
        const a = (2 * PI) / 10 - t
        return 1 / (Math.cos(a) + 3.07768 * Math.sin(a))
      }
      return 1 / (Math.cos(t) + 3.07768 * Math.sin(t))
    }
    default:
      return 1
  }
}

function getPointsAtRadius(layout: WordCloudLayout, radius: number): Array<[number, number]> {
  const cached = layout.radiusPointMap[radius]
  if (cached) return cached
  const count = 8 * radius
  const points: Array<[number, number]> = []
  const cx = layout.gridCountX / 2
  const cy = layout.gridCountY / 2
  if (radius === 0) points.push([cx, cy])
  for (let l = count; l-- > 0; ) {
    const angle = (l / count) * 2 * Math.PI
    const shapeR = toShapeRadius(layout.shapeType, angle)
    const x = cx + radius * shapeR * Math.cos(-angle)
    let y = cy + radius * shapeR * Math.sin(-angle) * 0.65
    if (layout.shapeType === 'cardioid') y -= 0.5 * cy
    points.push([x, y])
  }
  layout.radiusPointMap[radius] = points
  return points
}

function tryToPutWordAtPoint(layout: WordCloudLayout, word: WordCloudLayoutItem, point: [number, number]): boolean {
  if (!word.spite) return false
  const grid = layout.gridSpite
  const gxCount = layout.gridCountX
  const gyCount = layout.gridCountY
  const startX = Math.floor(point[0] - word.spite.gw / 2)
  const startY = Math.floor(point[1] - word.spite.gh / 2)
  const occupied = word.spite.occupied
  for (let i = occupied.length - 1; i >= 0; i -= 1) {
    const cell = occupied[i]!
    const u = startX + cell.x
    const g = startY + cell.y
    if (u >= gxCount || g >= gyCount || u < 0 || g < 0) return false
    if (grid[u]![g]) return false
  }
  for (let i = occupied.length - 1; i >= 0; i -= 1) {
    const cell = occupied[i]!
    const u = startX + cell.x
    const g = startY + cell.y
    if (u >= gxCount || g >= gyCount || u < 0 || g < 0) continue
    grid[u]![g] = word.key
  }
  word.centerPoint = {
    x: point[0] * layout.gridWidth,
    y: point[1] * layout.gridWidth - layout.gridWidth / 2,
  }
  return true
}

function buildTextInfo(layout: WordCloudLayout, word: WordCloudLayoutItem, config: WordCloudConfig, weightOverride?: number): boolean {
  const weight = weightOverride === undefined ? word.weight : weightOverride
  const minWeight = layout.weightExtent[0]
  const maxWeight = layout.weightExtent[1]
  const span = maxWeight - minWeight || 1
  const fontSize = Math.floor(((weight - minWeight) / span) * (config.maxFontSize - config.minFontSize) + config.minFontSize)
  if (fontSize <= 2) return false
  const scale = fontSize / 12
  const baseFont = String(word.data.font || config.font || '12px sans-serif, Arial').replace(/\d+px/, '12px')
  const sprite = buildSprite(word.text, baseFont, word.rotate, scale)
  if (!sprite) return false
  word.scale = scale
  word.font = baseFont
  word.spite = sprite
  return true
}

function placeWord(layout: WordCloudLayout, word: WordCloudLayoutItem, config: WordCloudConfig): void {
  if (word.out) return
  const search = () => {
    for (let e = layout.maxRadius + 1; e-- > 0; ) {
      const points = getPointsAtRadius(layout, layout.maxRadius - e)
      const found = points.some((point) => tryToPutWordAtPoint(layout, word, point))
      if (found) break
    }
  }
  if (!word.centerPoint) search()
  if (!word.centerPoint && config.zoomToFit) {
    let attempts = 3
    let weight = word.weight
    while (attempts-- > 0 && !word.centerPoint) {
      weight = (3 * weight) / 4
      if (!buildTextInfo(layout, word, config, weight)) break
      search()
    }
  }
  if (!word.centerPoint) word.out = true
}

export function resolveWordCloudLayout(node: Node2D, config: WordCloudConfig): WordCloudLayout {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const view = { width, height, id: node.id, name: node.name }
  const rect = { x: 0, y: 0, width, height }
  const layout: WordCloudLayout = {
    width,
    height,
    rect,
    gridWidth: GRID_WIDTH,
    gridCountX: 0,
    gridCountY: 0,
    gridSpite: [],
    maxRadius: 0,
    radiusPointMap: {},
    wordItemList: [],
    wordMap: new Map(),
    weightExtent: [0, 0],
    single: false,
    shapeType: config.shapeType,
  }

  const items = getWordCloudItems(node)
  let seed = config.randomSeedEnabled ? Math.max(0, Math.trunc(config.randomSeed || 0)) : 0
  const random = () => {
    if (config.randomSeedEnabled) {
      const value = ((9301 * seed + 49297) % 233280) / 233280
      seed += 1
      return value
    }
    return Math.random()
  }
  const getRotate = () => {
    if (!config.rotateRatio || random() > config.rotateRatio) return 0
    return config.minRotation + random() * (config.maxRotation - config.minRotation)
  }

  items.forEach((item, index) => {
    if (!isWordCloudItemVisible(item, config, node, view)) return
    const text = String(item.displayName ?? item.name ?? item.label ?? item.title ?? '')
    const weight = resolveWordCloudItemWeight(item, config.valueOption, node, view)
    const rotate = getRotate()
    let baseColor: string | unknown[] = item.color && String(item.color).trim() ? String(item.color) : '#fff'
    if (config.colors.length > 0) {
      const idx = Math.floor(random() * config.colors.length)
      if (idx >= 0 && idx < config.colors.length) {
        const picked = config.colors[idx]
        if (picked !== undefined && picked !== null) baseColor = picked as string | unknown[]
      }
    }
    const color = resolveWordCloudItemColor(item, baseColor, config, node, view, { text, weight })
    const key = `${index}:${String(item.id ?? '')}`
    const word: WordCloudLayoutItem = {
      key,
      data: item,
      dataIndex: index,
      text,
      weight,
      color: color ?? '#fff',
      rotate,
      scale: 1,
      font: config.font,
    }
    layout.wordItemList.push(word)
    layout.wordMap.set(key, word)
  })

  if (layout.wordItemList.length < 2) {
    layout.single = layout.wordItemList.length === 1
    if (layout.single) {
      const word = layout.wordItemList[0]!
      const font = String(word.data.font || config.font).replace(/\d+px/, `${config.maxFontSize}px`)
      word.font = font
      word.centerPoint = { x: width / 2, y: height / 2 }
      const size = measureWordCloudText(font, word.text)
      layout.singleRect = {
        x: width / 2 - size.width / 2,
        y: height / 2 - size.height / 2,
        width: size.width,
        height: size.height,
      }
    }
    return layout
  }

  layout.wordItemList.sort((a, b) => (a.weight > b.weight ? -1 : 1))
  const last = layout.wordItemList[layout.wordItemList.length - 1]!
  const first = layout.wordItemList[0]!
  layout.weightExtent = [last.weight, first.weight]
  layout.wordItemList.forEach((word) => {
    buildTextInfo(layout, word, config)
  })

  const gridCountX = Math.ceil(width / GRID_WIDTH)
  const gridCountY = Math.ceil(height / GRID_WIDTH)
  layout.gridCountX = gridCountX
  layout.gridCountY = gridCountY
  layout.gridSpite = Array.from({ length: gridCountX }, () => Array.from({ length: gridCountY }, () => ''))
  layout.maxRadius = Math.floor(Math.sqrt(gridCountX * gridCountX + gridCountY + gridCountY))
  layout.radiusPointMap = {}
  layout.wordItemList.forEach((word) => placeWord(layout, word, config))
  return layout
}

export function hitTestWordCloud(layout: WordCloudLayout, x: number, y: number): WordCloudLayoutItem | null {
  if (layout.single) {
    const rect = layout.singleRect
    if (!rect) return layout.wordItemList[0] ?? null
    return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height
      ? layout.wordItemList[0] ?? null
      : null
  }
  if (!layout.gridCountX || !layout.gridCountY) return null
  const gx = Math.floor((x - layout.rect.x) / layout.gridWidth)
  const gy = Math.floor((y - layout.rect.y) / layout.gridWidth)
  if (gx < 0 || gy < 0 || gx >= layout.gridCountX || gy >= layout.gridCountY) return null
  const key = layout.gridSpite[gx]?.[gy]
  if (!key) return null
  return layout.wordMap.get(key) ?? null
}

export function wordCloudColorToCss(value: unknown, fallback = '#69c1f2'): string {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (Array.isArray(value)) {
    const css = gradientPackToCss(value)
    if (css) return css
  }
  return fallback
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
      const position = Math.round(num(pack[i], 0) * 1000) / 10
      stops.push(`${String(pack[i + 1] ?? '#69c1f2')} ${position}%`)
    }
    return stops.length > 0 ? `linear-gradient(${Math.round(deg)}deg, ${stops.join(', ')})` : null
  }
  if (kind === 'radial') {
    const cx = Math.round(num(pack[1], 0.5) * 10000) / 100
    const cy = Math.round(num(pack[2], 0.5) * 10000) / 100
    const stops: string[] = []
    for (let i = 4; i + 1 < pack.length; i += 2) {
      const position = Math.round(num(pack[i], 0) * 1000) / 10
      stops.push(`${String(pack[i + 1] ?? '#69c1f2')} ${position}%`)
    }
    return stops.length > 0 ? `radial-gradient(circle at ${cx}% ${cy}%, ${stops.join(', ')})` : null
  }
  return null
}

export function paintWordCloudValue(
  ctx: CanvasRenderingContext2D,
  value: unknown,
  rect: { x: number; y: number; width: number; height: number },
  fallback: string,
): string | CanvasGradient {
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
    const gradient = ctx.createLinearGradient(cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len)
    for (const stop of paint.stops) gradient.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
    return gradient
  }
  const gradient = ctx.createRadialGradient(
    rect.x + (rect.width * paint.cx) / 100,
    rect.y + (rect.height * paint.cy) / 100,
    0,
    rect.x + rect.width / 2,
    rect.y + rect.height / 2,
    Math.max(rect.width, rect.height) * 0.75,
  )
  for (const stop of paint.stops) gradient.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return gradient
}

function drawWordCloudLoading(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  config: WordCloudConfig,
  images: WordCloudImageMap,
): void {
  const style = config.loadingStyle
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const background = String(style.background || '')
  if (background) {
    ctx.save()
    ctx.fillStyle = paintWordCloudValue(ctx, background, { x: 0, y: 0, width, height }, 'rgba(28,37,48,0.80)')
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
    ctx.globalAlpha = 0.6
    ctx.beginPath()
    ctx.arc(cx, cy, radius, Math.PI / 6, (Math.PI * 5) / 6)
    ctx.stroke()
    ctx.globalAlpha = 0.35
    ctx.beginPath()
    ctx.arc(cx, cy, radius, (Math.PI * 5) / 6, (Math.PI * 3) / 2)
    ctx.stroke()
    ctx.restore()
  }
}

function drawSingleWord(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  word: WordCloudLayoutItem,
  config: WordCloudConfig,
  options: WordCloudDrawOptions,
): void {
  const text = word.text
  if (!text) return
  const hoverStyle = config.hoverStyle
  const isHover = Boolean(hoverStyle.enabled && options.hoveredKey === word.key)
  const hoverProgress = Math.max(0, Math.min(1, options.hoverProgress ?? 1))
  const hoverScale = Math.max(0.01, num(hoverStyle.scale, 1) || 1)
  const scale = 1 + (hoverScale - 1) * (isHover ? hoverProgress : 0)
  const font = word.font || String(word.data.font || config.font).replace(/\d+px/, `${config.maxFontSize}px`)
  const measured = measureWordCloudText(font, text)
  ctx.save()
  ctx.translate(node.width / 2, node.height / 2)
  ctx.scale(scale, scale)
  if (isHover && hoverStyle.enabled) {
    const customShadow = String(hoverStyle.getShadowColor || '').trim()
    if (customShadow) {
      const shadow = callListFunction(
        customShadow,
        ['info', 'data', 'view'],
        [{ data: word.data, color: word.color, font, scale }, node, { width: node.width, height: node.height, id: node.id, name: node.name }],
      )
      if (typeof shadow === 'string' && shadow.trim()) {
        ctx.shadowColor = shadow.trim()
        ctx.shadowBlur = Math.max(0, num(hoverStyle.shadowBlur, 6))
        ctx.shadowOffsetX = num(hoverStyle.shadowOffsetX, 3)
        ctx.shadowOffsetY = num(hoverStyle.shadowOffsetY, 3)
      }
    } else if (String(hoverStyle.shadowColor || '').trim()) {
      ctx.shadowColor = String(hoverStyle.shadowColor).trim()
      ctx.shadowBlur = Math.max(0, num(hoverStyle.shadowBlur, 6))
      ctx.shadowOffsetX = num(hoverStyle.shadowOffsetX, 3)
      ctx.shadowOffsetY = num(hoverStyle.shadowOffsetY, 3)
    }
  }
  ctx.font = font
  ctx.fillStyle = paintWordCloudValue(
    ctx,
    word.color,
    { x: -measured.width / 2, y: -measured.height / 2, width: measured.width, height: measured.height },
    '#fff',
  )
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

export function drawWordCloud(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  layout: WordCloudLayout,
  config: WordCloudConfig,
  images: WordCloudImageMap = {},
  options: WordCloudDrawOptions = {},
): void {
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const view = { width, height, id: node.id, name: node.name }
  const progressRaw = options.progress === undefined ? 1 : options.progress
  const progress = Math.max(0, Math.min(1, progressRaw))
  const hoverProgress = Math.max(0, Math.min(1, options.hoverProgress ?? 1))
  const hoverStyle = config.hoverStyle

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()

  if (layout.single) {
    const word = layout.wordItemList[0]
    if (word) drawSingleWord(ctx, node, word, config, options)
  } else {
    for (const word of layout.wordItemList) {
      if (!word.centerPoint || !word.text) continue
      const finalX = word.centerPoint.x
      const finalY = word.centerPoint.y
      const defaultX = width / 2
      const defaultY = height / 2
      const x = defaultX + (finalX - defaultX) * progress
      const y = defaultY + (finalY - defaultY) * progress
      const rotate = word.rotate * progress
      const isHover = Boolean(hoverStyle.enabled && options.hoveredKey === word.key)
      const hoverScale = Math.max(0.01, num(hoverStyle.scale, 1) || 1)
      const hoverFactor = isHover ? 1 + (hoverScale - 1) * hoverProgress : 1
      const scale = word.scale * hoverFactor
      const baseMeasured = measureWordCloudText(word.font, word.text)
      ctx.save()
      ctx.font = word.font
      ctx.translate(x, y)
      ctx.scale(scale, scale)
      ctx.rotate(rotate)
      if (isHover && hoverStyle.enabled) {
        const customShadow = String(hoverStyle.getShadowColor || '').trim()
        if (customShadow) {
          const shadow = callListFunction(
            customShadow,
            ['info', 'data', 'view'],
            [{ data: word.data, color: word.color, font: word.font, scale: word.scale }, node, view],
          )
          if (typeof shadow === 'string' && shadow.trim()) {
            ctx.shadowColor = shadow.trim()
            ctx.shadowBlur = Math.max(0, num(hoverStyle.shadowBlur, 6))
            ctx.shadowOffsetX = num(hoverStyle.shadowOffsetX, 3)
            ctx.shadowOffsetY = num(hoverStyle.shadowOffsetY, 3)
          }
        } else if (String(hoverStyle.shadowColor || '').trim()) {
          ctx.shadowColor = String(hoverStyle.shadowColor).trim()
          ctx.shadowBlur = Math.max(0, num(hoverStyle.shadowBlur, 6))
          ctx.shadowOffsetX = num(hoverStyle.shadowOffsetX, 3)
          ctx.shadowOffsetY = num(hoverStyle.shadowOffsetY, 3)
        }
      }
      ctx.fillStyle = paintWordCloudValue(
        ctx,
        word.color,
        {
          x: -baseMeasured.width / 2,
          y: -baseMeasured.height / 2,
          width: baseMeasured.width,
          height: baseMeasured.height,
        },
        '#fff',
      )
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(word.text, 0, 0)
      ctx.restore()
    }
  }

  if (config.loading) drawWordCloudLoading(ctx, node, config, images)
  ctx.restore()
}

export function collectWordCloudImageKeys(config: WordCloudConfig): string[] {
  const keys = new Set<string>()
  const add = (value: unknown) => {
    const raw = typeof value === 'string' ? value.trim() : ''
    if (!raw) return
    if (/^(https?:|data:|blob:|\/|\.\/)/i.test(raw) || /^(drawing\.|emptyList$|loading$)/i.test(raw)) keys.add(raw)
  }
  add(config.loadingStyle?.image)
  add(config.toolTipImage)
  return Array.from(keys)
}

export function resolveWordCloudEntryEasing(config: WordCloudConfig, t: number): number {
  // Mirrors CDP transition frame quantization plus easing; kept here for canvas/preview parity.
  const transition = asRecord(config.transition)
  const frames = Number(transition.frames)
  let progress = Math.max(0, Math.min(1, t))
  if (Number.isFinite(frames) && frames > 0) progress = Math.min(1, Math.floor(progress * frames) / frames)
  return progress
}
