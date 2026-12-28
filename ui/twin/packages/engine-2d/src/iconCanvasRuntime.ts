import type {
  CustomProperty,
  IconCanvasSpec,
  Node2D,
  ResourceAsset,
} from '@twin-studio/schema'

export type IconBlendMode = IconCanvasSpec['blendMode']
export type IconAttachStyle = IconCanvasSpec['attachStyle']

export interface RgbaColor {
  r: number
  g: number
  b: number
  a: number
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function parseChannel(raw: string): number | null {
  const value = raw.trim()
  if (!value) return null
  if (value.endsWith('%')) {
    const pct = Number(value.slice(0, -1))
    return Number.isFinite(pct) ? clamp01(pct / 100) : null
  }
  const num = Number(value)
  if (!Number.isFinite(num)) return null
  return clamp01(num / 255)
}

function parseAlpha(raw: string): number | null {
  const value = raw.trim()
  if (!value) return null
  if (value.endsWith('%')) {
    const pct = Number(value.slice(0, -1))
    return Number.isFinite(pct) ? clamp01(pct / 100) : null
  }
  const num = Number(value)
  return Number.isFinite(num) ? clamp01(num) : null
}

export function parseColorRgba(input?: string | null): RgbaColor | null {
  if (!input) return null
  const raw = input.trim()
  if (!raw || /^(transparent|none)$/i.test(raw)) return null

  if (raw.startsWith('#')) {
    const hex = raw.slice(1)
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0]! + hex[0]!, 16)
      const g = parseInt(hex[1]! + hex[1]!, 16)
      const b = parseInt(hex[2]! + hex[2]!, 16)
      const a = hex.length === 4 ? parseInt(hex[3]! + hex[3]!, 16) : 255
      if ([r, g, b, a].some((n) => Number.isNaN(n))) return null
      return { r: r / 255, g: g / 255, b: b / 255, a: a / 255 }
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) : 255
      if ([r, g, b, a].some((n) => Number.isNaN(n))) return null
      return { r: r / 255, g: g / 255, b: b / 255, a: a / 255 }
    }
    return null
  }

  const match = raw.match(/^rgba?\(\s*([^)]+)\s*\)$/i)
  if (!match) return null
  const body = match[1]!.trim()
  const parts = body.includes(',')
    ? body.split(',').map((part) => part.trim())
    : body
        .replace(/\s*\/\s*/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
  if (parts.length < 3 || parts.length > 4) return null
  const r = parseChannel(parts[0]!)
  const g = parseChannel(parts[1]!)
  const b = parseChannel(parts[2]!)
  const a = parts[3] !== undefined ? parseAlpha(parts[3]) : 1
  if (r === null || g === null || b === null || a === null) return null
  return { r, g, b, a }
}

function formatRgba(color: RgbaColor): string {
  const to255 = (n: number) => Math.round(clamp01(n) * 255)
  const alpha = Number(clamp01(color.a).toFixed(4))
  return `rgba(${to255(color.r)}, ${to255(color.g)}, ${to255(color.b)}, ${alpha})`
}

export function blendTintColor(
  color: string | undefined,
  tint: string | undefined,
  mode: IconBlendMode,
): string | undefined {
  if (!color || !tint) return color
  if (/^(transparent|none)$/i.test(color.trim())) return color
  const base = parseColorRgba(color)
  const tintColor = parseColorRgba(tint)
  if (!base || !tintColor) return color
  if (mode === 'override') return tint.trim()
  if (mode === 'override_rgb') {
    return formatRgba({ r: tintColor.r, g: tintColor.g, b: tintColor.b, a: base.a })
  }
  if (mode === 'override_a') {
    return formatRgba({ r: base.r, g: base.g, b: base.b, a: tintColor.a })
  }
  return formatRgba({
    r: base.r * tintColor.r,
    g: base.g * tintColor.g,
    b: base.b * tintColor.b,
    a: base.a * tintColor.a,
  })
}

const COLOR_KEY_PATTERN = /(color|colors|fill|stroke|background|gradient|shadow|border3d|paint)/i
const NON_COLOR_KEY_PATTERN =
  /(url|image|imagename|imageurl|name|text|code|func|script|path|src|href|icon|iconname|kind|type|id|label|desc|description)$/i

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function transformColorValue(
  value: unknown,
  key: string,
  tint: string,
  mode: IconBlendMode,
): unknown {
  if (typeof value === 'string') {
    if (!COLOR_KEY_PATTERN.test(key) || NON_COLOR_KEY_PATTERN.test(key)) return value
    return blendTintColor(value, tint, mode) ?? value
  }
  if (Array.isArray(value)) {
    let changed = false
    const next = value.map((item) => {
      const transformed = transformColorValue(item, key, tint, mode)
      if (transformed !== item) changed = true
      return transformed
    })
    return changed ? next : value
  }
  if (isPlainObject(value)) {
    let changed = false
    const next: Record<string, unknown> = {}
    for (const [entryKey, entryValue] of Object.entries(value)) {
      const transformed = transformColorValue(
        entryValue,
        `${key}.${entryKey}`,
        tint,
        mode,
      )
      if (transformed !== entryValue) changed = true
      next[entryKey] = transformed
    }
    return changed ? next : value
  }
  return value
}

export function applyBlendTintToNode2D(
  node: Node2D,
  tint: string | undefined,
  mode: IconBlendMode = 'multiply',
): Node2D {
  if (!tint || /^transparent$/i.test(tint.trim())) return node
  const transformed = transformColorValue(node, '', tint, mode)
  return transformed === node ? node : (transformed as Node2D)
}

function colorStringToGray(color: string): string {
  if (/^(transparent|none)$/i.test(color.trim())) return color
  const rgba = parseColorRgba(color)
  if (!rgba) return color
  const lum = 0.299 * rgba.r + 0.587 * rgba.g + 0.114 * rgba.b
  return formatRgba({ r: lum, g: lum, b: lum, a: rgba.a })
}

function transformPaintString(value: string, transform: (color: string) => string): string {
  const raw = value
  let changed = false
  const next = raw.replace(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g, (token) => {
    const transformed = transform(token)
    if (transformed !== token) changed = true
    return transformed
  })
  if (changed) return next
  if (/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/.test(raw)) return raw
  return transform(raw)
}

function transformGlobalColorTree(
  value: unknown,
  key: string,
  transform: (color: string) => string,
  skipRootBlendColor: boolean,
  atRoot = true,
  skipRootFillTint = false,
): unknown {
  if (typeof value === 'string') {
    if (!COLOR_KEY_PATTERN.test(key) || NON_COLOR_KEY_PATTERN.test(key)) return value
    return transformPaintString(value, transform)
  }
  if (Array.isArray(value)) {
    let changed = false
    const next = value.map((item) => {
      const transformed = transformGlobalColorTree(item, key, transform, skipRootBlendColor, false, false)
      if (transformed !== item) changed = true
      return transformed
    })
    return changed ? next : value
  }
  if (isPlainObject(value)) {
    let changed = false
    const next: Record<string, unknown> = {}
    for (const [entryKey, entryValue] of Object.entries(value)) {
      if (atRoot && skipRootBlendColor && entryKey === 'blendColor') {
        next[entryKey] = entryValue
        continue
      }
      if (atRoot && skipRootFillTint && entryKey === 'fill') {
        next[entryKey] = entryValue
        continue
      }
      const transformed = transformGlobalColorTree(
        entryValue,
        key ? `${key}.${entryKey}` : entryKey,
        transform,
        skipRootBlendColor,
        false,
        false,
      )
      if (transformed !== entryValue) changed = true
      next[entryKey] = transformed
    }
    return changed ? next : value
  }
  return value
}

export interface Node2DColorEffectOptions {
  gray?: boolean
  blendColor?: string
  blendMode?: IconBlendMode
}

/**
 * CDP 公共着色：
 * - body.color（blendColor）对所有颜色做 RGB/Alpha 相乘；
 * - 2d.gray（gray）对所有颜色做亮度去色。
 * CDP 优先级：gray 为 true 时只灰化、不叠加染色；顶层 blendColor 自身不参与相乘，避免自乘。
 */
export function applyNode2DColorEffects(
  node: Node2D,
  options: Node2DColorEffectOptions = {},
): Node2D {
  const tint = (options.blendColor ?? node.blendColor ?? '').trim()
  const gray = options.gray ?? Boolean(node.gray)
  let next: Node2D = node
  if (gray) {
    // CDP getColor：2d.gray 命中时先返回灰度，body.color 不再叠加
    const transformed = transformGlobalColorTree(next, '', colorStringToGray, false)
    if (transformed !== next) next = transformed as Node2D
    return next
  }
  if (tint && !/^(transparent|none)$/i.test(tint)) {
    const skipRootFillTint =
      typeof next.fill === 'string' && typeof next.blendColor === 'string' && next.fill === next.blendColor
    const transformed = transformGlobalColorTree(
      next,
      '',
      (color) => blendTintColor(color, tint, options.blendMode ?? 'multiply') ?? color,
      true,
      true,
      skipRootFillTint,
    )
    if (transformed !== next) next = transformed as Node2D
  }
  return next
}

export interface IconCanvasFitTransform {
  scaleX: number
  scaleY: number
  offsetX: number
  offsetY: number
}

export function resolveIconCanvasFit(
  asset: Pick<ResourceAsset, 'width' | 'height' | 'iconCanvas'>,
  width: number,
  height: number,
): IconCanvasFitTransform {
  const artboardW = Math.max(1, asset.width || 160)
  const artboardH = Math.max(1, asset.height || 120)
  const targetW = Math.max(1, width)
  const targetH = Math.max(1, height)
  if (asset.iconCanvas?.fitSize) {
    const scale = Math.min(targetW / artboardW, targetH / artboardH)
    return {
      scaleX: scale,
      scaleY: scale,
      offsetX: (targetW - artboardW * scale) / 2,
      offsetY: (targetH - artboardH * scale) / 2,
    }
  }
  return {
    scaleX: targetW / artboardW,
    scaleY: targetH / artboardH,
    offsetX: 0,
    offsetY: 0,
  }
}

export function resolveCanvasNodeInteractive(
  node: Node2D,
  iconCanvas: IconCanvasSpec | undefined,
  resourceAssets: ResourceAsset[],
  mode: 'edit' | 'preview',
): boolean | undefined {
  if (mode !== 'preview') return node.interactive

  let canvas = iconCanvas
  if (node.type === 'resource-instance' && node.resourceAssetId) {
    const asset = resourceAssets.find((item) => item.id === node.resourceAssetId)
    if (asset) canvas = asset.iconCanvas
  }
  if (!canvas) return node.interactive
  if (canvas.interactive !== true) return node.interactive === true
  return node.interactive !== false
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value)
  } catch {
    return ''
  }
}

function createIconDataProxy(
  node: Pick<Node2D, 'id' | 'name'>,
  properties: CustomProperty[],
  overrides?: Record<string, unknown>,
): Record<string, unknown> {
  const attrMap: Record<string, unknown> = {}
  for (const prop of properties) attrMap[prop.key] = prop.value
  if (overrides) Object.assign(attrMap, overrides)
  const read = (key: string) => attrMap[key]
  return {
    id: node.id,
    name: node.name,
    a: read,
    getAttr: read,
    ca: read,
    getValue: read,
  }
}

export function evaluateIconCacheRule(
  iconCanvas: IconCanvasSpec | undefined,
  node: Pick<Node2D, 'id' | 'name'>,
  properties: CustomProperty[],
  overrides?: Record<string, unknown>,
): string | undefined {
  const code = iconCanvas?.cacheRuleFunc?.trim()
  if (!code) return undefined
  try {
    const data = createIconDataProxy(node, properties, overrides)
    const fn =
      /^(function\b|async\s+function\b|\()/.test(code) || code.includes('=>')
        ? (new Function(`return (${code})`) as () => unknown)()
        : new Function('data', 'view', code)
    if (typeof fn !== 'function') return undefined
    const result = fn(data, {})
    if (result === undefined || result === null) return undefined
    return String(result)
  } catch {
    return undefined
  }
}

export interface ResourceCacheKeyParams {
  asset: ResourceAsset
  node: Pick<Node2D, 'id' | 'name' | 'state' | 'width' | 'height' | 'blendColor'>
  effectiveProps: CustomProperty[]
  boundChildren: Node2D[]
  canvasScale: number
  mode: 'edit' | 'preview'
  tintColor?: string
}

export function buildResourceCacheKey(params: ResourceCacheKeyParams): string {
  const { asset, node, effectiveProps, boundChildren, canvasScale, mode, tintColor } = params
  const canvas = asset.iconCanvas
  if (!canvas || (!canvas.cacheRule && !canvas.textureCache)) return ''
  const width = Math.max(1, node.width)
  const height = Math.max(1, node.height)
  const parts: string[] = [
    asset.id,
    node.id,
    String(width),
    String(height),
    String(node.state ?? ''),
    mode,
    String(canvas.fitSize === true),
    String(canvas.blendMode ?? 'multiply'),
    tintColor ?? '',
    String(canvasScale),
  ]
  if (canvas.cacheRule) {
    const rule = evaluateIconCacheRule(canvas, node, effectiveProps)
    if (rule !== undefined) {
      parts.push(`rule:${rule}`)
    } else {
      const values = effectiveProps
        .map((prop) => `${prop.key}=${safeStringify(prop.value)}`)
        .join(',')
      parts.push(`attrs:${values}`)
    }
  }
  if (canvas.textureCache) parts.push('texture')
  const fingerprint = safeStringify(boundChildren)
  parts.push(fingerprint)
  return parts.join('|')
}

export interface AttachPointCandidate {
  nodeId: string
  side: string
  anchorX: number
  anchorY: number
  x: number
  y: number
  attachStyle: IconAttachStyle
  bounds?: { left: number; top: number; right: number; bottom: number }
}

export function pickEdgeAttachPoint(
  points: AttachPointCandidate[],
  wx: number,
  wy: number,
  scale: number,
  exclude?: { nodeId: string; side: string } | null,
): AttachPointCandidate | null {
  const threshold = 16 / Math.max(0.25, scale)
  let best: AttachPointCandidate | null = null
  let bestDistSq = Infinity
  for (const point of points) {
    if (exclude && point.nodeId === exclude.nodeId && point.side === exclude.side) continue
    const distSq = (point.x - wx) ** 2 + (point.y - wy) ** 2
    if (point.attachStyle === 'strict') {
      if (point.bounds && (wx < point.bounds.left || wx > point.bounds.right || wy < point.bounds.top || wy > point.bounds.bottom)) {
        continue
      }
    } else if (distSq > threshold * threshold) {
      continue
    }
    if (distSq < bestDistSq) {
      bestDistSq = distSq
      best = point
    }
  }
  return best
}

