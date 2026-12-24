import type { LoadingStyleConfig } from '@twin-studio/schema'

type LoadingStyleRecord = Partial<LoadingStyleConfig> & Record<string, unknown>

export const DEFAULT_LOADING_STYLE: Readonly<LoadingStyleConfig> = Object.freeze({
  image: 'drawing.loading',
  background: 'rgba(28,37,48,0.80)',
  width: 64,
  height: 64,
  offsetX: 0,
  offsetY: 0,
})

function asRecord(value: unknown): LoadingStyleRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as LoadingStyleRecord) : {}
}

function num(value: unknown, fallback: number): number {
  const result = Number(value)
  return Number.isFinite(result) ? result : fallback
}

function text(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

export function createLoadingStyle(value?: unknown, base: unknown = DEFAULT_LOADING_STYLE): LoadingStyleConfig {
  const raw = asRecord(value)
  const fallback = asRecord(base)
  const defaultImage = text(fallback.image, DEFAULT_LOADING_STYLE.image)
  const defaultBackground = text(fallback.background, DEFAULT_LOADING_STYLE.background)
  const defaultWidth = Math.max(1, num(fallback.width, DEFAULT_LOADING_STYLE.width))
  const defaultHeight = Math.max(1, num(fallback.height, DEFAULT_LOADING_STYLE.height))
  return {
    ...fallback,
    ...raw,
    image: text(raw.image, defaultImage),
    background: text(raw.background, defaultBackground),
    width: Math.max(1, num(raw.width, defaultWidth)),
    height: Math.max(1, num(raw.height, defaultHeight)),
    offsetX: num(raw.offsetX, num(fallback.offsetX, DEFAULT_LOADING_STYLE.offsetX)),
    offsetY: num(raw.offsetY, num(fallback.offsetY, DEFAULT_LOADING_STYLE.offsetY)),
  }
}
