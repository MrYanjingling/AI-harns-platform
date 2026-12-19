import { formatRgba, parseColorToRgba } from './GradientColorPicker'

export interface HeatmapGradientStop {
  position: number
  color: string
}

/** CDP heatMap2d / comp.feature.heatmap 默认 ColorGradient */
export const DEFAULT_HEATMAP_GRADIENT_STOPS: HeatmapGradientStop[] = [
  { position: 0, color: 'rgba(0, 162, 255, 0.14)' },
  { position: 0.2, color: 'rgba(48, 255, 183, 0.30)' },
  { position: 0.4, color: 'rgba(255, 245, 48, 0.50)' },
  { position: 0.6, color: 'rgba(255, 73, 18, 0.90)' },
  { position: 0.8, color: 'rgba(217, 22, 0, 0.95)' },
  { position: 1, color: 'rgb(179, 0, 0)' },
]

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))
}

export function normalizeHeatmapGradientStops(stops: HeatmapGradientStop[], sort = true): HeatmapGradientStop[] {
  const cleaned = stops
    .filter((stop) => stop && typeof stop.color === 'string')
    .map((stop) => ({ position: clamp01(Number(stop.position)), color: stop.color.trim() || '#38bdf8' }))
  if (cleaned.length === 0) return DEFAULT_HEATMAP_GRADIENT_STOPS.map((stop) => ({ ...stop }))
  return sort ? [...cleaned].sort((a, b) => a.position - b.position) : cleaned
}

function stopsFromObject(value: Record<string, unknown>): HeatmapGradientStop[] {
  return Object.entries(value)
    .map(([key, color]) => ({ position: clamp01(Number(key)), color: String(color ?? '') }))
    .filter((stop) => Number.isFinite(stop.position) && stop.color.trim().length > 0)
}

function stopsFromColorList(raw: string): HeatmapGradientStop[] {
  const colors = raw.match(/rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}|[a-zA-Z]+/g) ?? []
  if (colors.length < 2) return []
  return colors.map((color, index) => ({
    position: index / Math.max(1, colors.length - 1),
    color,
  }))
}

export function parseHeatmapGradientStops(raw: string | undefined, sort = true): HeatmapGradientStop[] {
  const text = (raw ?? '').trim()
  if (!text) return DEFAULT_HEATMAP_GRADIENT_STOPS.map((stop) => ({ ...stop }))
  try {
    const parsed: unknown = JSON.parse(text)
    if (Array.isArray(parsed)) {
      const list = parsed
        .map((item) => {
          if (!item || typeof item !== 'object') return null
          const record = item as Record<string, unknown>
          return {
            position: clamp01(Number(record.position)),
            color: String(record.color ?? ''),
          }
        })
        .filter((item): item is HeatmapGradientStop => Boolean(item && item.color.trim()))
      if (list.length >= 2) return normalizeHeatmapGradientStops(list, sort)
    } else if (parsed && typeof parsed === 'object') {
      const list = stopsFromObject(parsed as Record<string, unknown>)
      if (list.length >= 2) return normalizeHeatmapGradientStops(list, sort)
    }
  } catch {
    // fall through to legacy formats
  }
  const legacy = /\b(?:rgba?|hsla?)\(/i.test(text) || /#|,/.test(text)
  if (legacy) {
    const list = stopsFromColorList(text)
    if (list.length >= 2) return normalizeHeatmapGradientStops(list, sort)
  }
  return DEFAULT_HEATMAP_GRADIENT_STOPS.map((stop) => ({ ...stop }))
}

export function serializeHeatmapGradientStops(stops: HeatmapGradientStop[]): string {
  return JSON.stringify(
    normalizeHeatmapGradientStops(stops, false).map((stop) => ({
      position: Math.round(clamp01(stop.position) * 1000) / 1000,
      color: stop.color,
    })),
  )
}

export function heatmapGradientCss(stops: HeatmapGradientStop[]): string {
  const normalized = normalizeHeatmapGradientStops(stops)
  return `linear-gradient(90deg, ${normalized
    .map((stop) => `${stop.color} ${Math.round(clamp01(stop.position) * 1000) / 10}%`)
    .join(', ')})`
}

export function heatmapColorAt(stops: HeatmapGradientStop[], value: number): string {
  const normalized = normalizeHeatmapGradientStops(stops)
  const t = clamp01(value)
  if (t <= normalized[0]!.position) return normalized[0]!.color
  const last = normalized[normalized.length - 1]!
  if (t >= last.position) return last.color
  for (let i = 0; i < normalized.length - 1; i++) {
    const a = normalized[i]!
    const b = normalized[i + 1]!
    if (t >= a.position && t <= b.position) {
      const span = b.position - a.position
      const f = span <= 0 ? 0 : (t - a.position) / span
      const ca = parseColorToRgba(a.color, '#38bdf8')
      const cb = parseColorToRgba(b.color, '#38bdf8')
      return formatRgba(
        {
          r: ca.r + (cb.r - ca.r) * f,
          g: ca.g + (cb.g - ca.g) * f,
          b: ca.b + (cb.b - ca.b) * f,
          a: ca.a + (cb.a - ca.a) * f,
        },
        ca.a < 0.999 || cb.a < 0.999,
      )
    }
  }
  return last.color
}
