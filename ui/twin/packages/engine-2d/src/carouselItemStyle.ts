export interface CarouselItemStyle {
  width?: number
  height?: number
  backImage?: string
  background?: string
  opacity?: number
  draw?: string
}

export interface CarouselLabelStyle {
  visible?: boolean
  color?: string
  font?: string
  offsetX?: number
  offsetY?: number
}

export interface CarouselFontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export const DEFAULT_CAROUSEL_ITEM_STYLE: Required<CarouselItemStyle> = {
  width: 400,
  height: 300,
  backImage: '',
  background: 'rgba(201,219,255,0.05)',
  opacity: 1,
  draw: '',
}

export const DEFAULT_CAROUSEL_LABEL_STYLE: Required<CarouselLabelStyle> = {
  visible: true,
  color: 'rgb(115,255,253)',
  font: '30px sans-serif, Arial',
  offsetX: 0,
  offsetY: 0,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeCarouselItemStyle(value: unknown): CarouselItemStyle {
  if (!isRecord(value)) return {}
  const next: CarouselItemStyle = {}
  if (value.width !== undefined) {
    const width = Number(value.width)
    if (Number.isFinite(width)) next.width = Math.max(20, Math.min(4000, width))
  }
  if (value.height !== undefined) {
    const height = Number(value.height)
    if (Number.isFinite(height)) next.height = Math.max(20, Math.min(4000, height))
  }
  if (typeof value.backImage === 'string') next.backImage = value.backImage
  if (typeof value.background === 'string') next.background = value.background
  if (value.opacity !== undefined) {
    const opacity = Number(value.opacity)
    if (Number.isFinite(opacity)) next.opacity = Math.max(0, Math.min(1, opacity))
  }
  if (typeof value.draw === 'string') next.draw = value.draw
  return next
}

export function normalizeCarouselLabelStyle(value: unknown): CarouselLabelStyle {
  if (!isRecord(value)) return {}
  const next: CarouselLabelStyle = {}
  if (typeof value.visible === 'boolean') next.visible = value.visible
  if (typeof value.color === 'string') next.color = value.color
  if (typeof value.font === 'string') next.font = value.font
  if (value.offsetX !== undefined) {
    const offsetX = Number(value.offsetX)
    if (Number.isFinite(offsetX)) next.offsetX = offsetX
  }
  if (value.offsetY !== undefined) {
    const offsetY = Number(value.offsetY)
    if (Number.isFinite(offsetY)) next.offsetY = offsetY
  }
  return next
}

export function parseCarouselFont(raw: string | undefined, fallbackSize = 30): CarouselFontParts {
  const value = (raw ?? '').trim() || `${fallbackSize}px sans-serif, Arial`
  const tokens = value.split(/\s+/)
  let fontSize = fallbackSize
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  let familyStart = -1
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? ''
    const sizeMatch = /^(\d+(?:\.\d+)?)px(?:\/.*)?$/i.exec(token)
    if (sizeMatch) {
      fontSize = Number(sizeMatch[1]) || fallbackSize
      familyStart = i + 1
      break
    }
    const lower = token.toLowerCase()
    if (lower === 'italic' || lower === 'oblique') fontStyle = 'italic'
    else if (/^(bold|normal|[1-9]00)$/i.test(token)) {
      if (lower === 'bold' || Number(lower) >= 600) fontWeight = 'bold'
    }
  }
  const fontFamily =
    familyStart >= 0 && familyStart < tokens.length ? tokens.slice(familyStart).join(' ') : 'sans-serif, Arial'
  return { fontSize: Math.max(6, fontSize), fontFamily, fontWeight, fontStyle }
}

export function buildCarouselFont(font: Partial<CarouselFontParts>): string {
  const parts: string[] = []
  if (font.fontStyle === 'italic') parts.push('italic')
  if (font.fontWeight === 'bold') parts.push('bold')
  const size = Math.max(6, Math.min(400, Number(font.fontSize ?? 30) || 30))
  parts.push(`${size}px`)
  parts.push((font.fontFamily ?? 'sans-serif, Arial').trim() || 'sans-serif, Arial')
  return parts.join(' ')
}
