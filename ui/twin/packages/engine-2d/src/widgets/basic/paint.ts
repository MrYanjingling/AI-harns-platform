import { parsePaint } from '../../GradientColorPicker'

export function paintFallbackColor(value: unknown, fallback: string): string {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback
  if (!/^(linear-gradient|radial-gradient)\(/i.test(raw)) return raw
  const paint = parsePaint(raw, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}

export function paintToKonvaProps(
  value: unknown,
  fallback: string,
  width: number,
  height: number,
  mode: 'fill' | 'stroke',
): Record<string, unknown> {
  const raw = typeof value === 'string' && value.trim() ? value.trim() : fallback
  if (!/^(linear-gradient|radial-gradient)\(/i.test(raw)) {
    return mode === 'fill' ? { fill: raw } : { stroke: raw }
  }
  const paint = parsePaint(raw, fallback)
  if (paint.type === 'color') {
    const color = paint.color.trim() || fallback
    return mode === 'fill' ? { fill: color } : { stroke: color }
  }
  const stops = [...paint.stops]
    .sort((a, b) => a.position - b.position)
    .flatMap((stop) => [Math.max(0, Math.min(1, stop.position / 100)), stop.color.trim() || fallback])
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const cx = width / 2
    const cy = height / 2
    const half = Math.abs(dx) * (width / 2) + Math.abs(dy) * (height / 2)
    const prefix = mode === 'fill' ? 'fill' : 'stroke'
    return {
      [mode]: undefined,
      [`${prefix}LinearGradientStartPoint`]: { x: cx - dx * half, y: cy - dy * half },
      [`${prefix}LinearGradientEndPoint`]: { x: cx + dx * half, y: cy + dy * half },
      [`${prefix}LinearGradientColorStops`]: stops,
    }
  }
  if (mode === 'stroke') {
    return { stroke: paint.stops[0]?.color?.trim() || fallback }
  }
  const cx = (width * paint.cx) / 100
  const cy = (height * paint.cy) / 100
  const radius = Math.hypot(Math.max(cx - 0, width - cx), Math.max(cy - 0, height - cy))
  return {
    fill: undefined,
    fillRadialGradientStartPoint: { x: cx, y: cy },
    fillRadialGradientEndPoint: { x: cx, y: cy },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndRadius: Math.max(1, radius),
    fillRadialGradientColorStops: stops,
  }
}


/** 将 CDP shape.repeat.image 图案叠加配置转换为 Konva fillPattern 属性（与 fixed-area 保持一致） */
export function patternOverlayProps(
  image: HTMLImageElement | null | undefined,
  width: number,
  height: number,
  stretch = 'none',
  rotation = 0,
): Record<string, unknown> | null {
  if (!image) return null
  const iw = image.naturalWidth || image.width || 1
  const ih = image.naturalHeight || image.height || 1
  if (stretch === 'fill') {
    return {
      fillPatternImage: image,
      fillPatternRepeat: 'no-repeat',
      fillPatternScaleX: width / iw,
      fillPatternScaleY: height / ih,
      fillPatternRotation: rotation,
      fillPriority: 'pattern',
      listening: false,
    }
  }
  if (stretch === 'uniform') {
    const scale = Math.min(width / iw, height / ih)
    return {
      fillPatternImage: image,
      fillPatternRepeat: 'no-repeat',
      fillPatternScaleX: scale,
      fillPatternScaleY: scale,
      fillPatternX: (width - iw * scale) / 2,
      fillPatternY: (height - ih * scale) / 2,
      fillPatternRotation: rotation,
      fillPriority: 'pattern',
      listening: false,
    }
  }
  if (stretch === 'centerUniform') {
    return {
      fillPatternImage: image,
      fillPatternRepeat: 'no-repeat',
      fillPatternX: (width - iw) / 2,
      fillPatternY: (height - ih) / 2,
      fillPatternRotation: rotation,
      fillPriority: 'pattern',
      listening: false,
    }
  }
  return {
    fillPatternImage: image,
    fillPatternRepeat: 'repeat',
    fillPatternRotation: rotation,
    fillPriority: 'pattern',
    listening: false,
  }
}
