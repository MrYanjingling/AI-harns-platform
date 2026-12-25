import { formatRgba, parseColorToRgba } from '@twin-studio/engine-2d'

export interface HslAdjustment {
  hue: number
  saturation: number
  lightness: number
}

const COLOR_TOKEN_RE = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi
const SIMPLE_COLOR_RE = /^(?:#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))$/i

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return [h / 6, s, l]
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t
  if (tt < 0) tt += 1
  if (tt > 1) tt -= 1
  if (tt < 1 / 6) return p + (q - p) * 6 * tt
  if (tt < 1 / 2) return q
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
  return p
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255)
    return [v, v, v]
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return [
    Math.round(hueToRgb(p, q, h + 1 / 3) * 255),
    Math.round(hueToRgb(p, q, h) * 255),
    Math.round(hueToRgb(p, q, h - 1 / 3) * 255),
  ]
}

function adjustToken(token: string, adj: HslAdjustment): string {
  const raw = token.trim()
  if (!SIMPLE_COLOR_RE.test(raw)) return token
  if (raw.startsWith('#')) {
    const hex = raw.slice(1)
    if (![3, 4, 6, 8].includes(hex.length)) return token
  }
  if (adj.hue === 0 && adj.saturation === 0 && adj.lightness === 0) return token
  const rgba = parseColorToRgba(raw, '#38bdf8')
  const [h, s, l] = rgbToHsl(rgba.r, rgba.g, rgba.b)
  const nextH = (((h + adj.hue / 360) % 1) + 1) % 1
  const nextS =
    adj.saturation >= 0
      ? s + (1 - s) * (adj.saturation / 100)
      : s * (1 + adj.saturation / 100)
  const nextL = clamp01(l + adj.lightness / 100)
  const [r, g, b] = hslToRgb(nextH, clamp01(nextS), nextL)
  return formatRgba({ r, g, b, a: rgba.a }, rgba.a < 0.999)
}

export function adjustColorString(value: string, adj: HslAdjustment): string {
  const trimmed = value.trim()
  if (!trimmed) return value
  const lower = trimmed.toLowerCase()
  if (lower === 'transparent' || lower === 'none' || lower === 'inherit' || lower === 'currentcolor') {
    return value
  }
  if (/^(?:linear-gradient|radial-gradient)\(/i.test(trimmed)) {
    return value.replace(COLOR_TOKEN_RE, (token) => adjustToken(token, adj))
  }
  if (SIMPLE_COLOR_RE.test(trimmed)) return adjustToken(trimmed, adj)
  return value
}

function isColorLikeKey(key: string): boolean {
  return /(?:color|fill|stroke|background|shadow|paint|gradient)/i.test(key)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function adjustValue(value: unknown, keyHint: string | undefined, adj: HslAdjustment): { value: unknown; changed: boolean } {
  if (typeof value === 'string') {
    if (!keyHint || !isColorLikeKey(keyHint)) return { value, changed: false }
    const next = adjustColorString(value, adj)
    return next === value ? { value, changed: false } : { value: next, changed: true }
  }
  if (Array.isArray(value)) {
    let changed = false
    const next = value.map((item) => {
      const result = adjustValue(item, keyHint, adj)
      if (result.changed) changed = true
      return result.value
    })
    return changed ? { value: next, changed: true } : { value, changed: false }
  }
  if (isPlainObject(value)) {
    let changed = false
    const next: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) {
      const result = adjustValue(item, key, adj)
      if (result.changed) changed = true
      next[key] = result.value
    }
    return changed ? { value: next, changed: true } : { value, changed: false }
  }
  return { value, changed: false }
}

export function adjustNodeColors<T extends Record<string, unknown>>(node: T, adj: HslAdjustment): T {
  if (adj.hue === 0 && adj.saturation === 0 && adj.lightness === 0) return node
  const result = adjustValue(node, undefined, adj)
  return result.changed ? (result.value as T) : node
}
