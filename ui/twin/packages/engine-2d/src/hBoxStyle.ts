export interface HBoxScrollStateStyle {
  color?: string
  width?: number
}

function toFiniteNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const num = Number(value)
  return Number.isFinite(num) ? num : undefined
}

function toStringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

export function normalizeHBoxScrollStateStyle(value: unknown): HBoxScrollStateStyle {
  const source =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  return {
    color: toStringValue(source.color),
    width: toFiniteNumber(source.width),
  }
}
