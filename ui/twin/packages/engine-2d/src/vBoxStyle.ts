export type VBoxSpacing = [number, number, number, number]
export type VBoxAutoScrollDirection = '' | 'h' | 'v'
export type VBoxAutoScrollAnimationType = 'loop' | 'pingpong' | 'walk-stop'

export interface VBoxAutoScrollStyle {
  direction?: VBoxAutoScrollDirection
  step?: number
  pauseWhenHover?: boolean
  animationType?: VBoxAutoScrollAnimationType
  walkDistance?: number
  pauseDuration?: number
}

export const VBOX_DEFAULT_AUTO_SCROLL_STYLE: Required<VBoxAutoScrollStyle> = {
  direction: '',
  step: 1,
  pauseWhenHover: true,
  animationType: 'loop',
  walkDistance: 20,
  pauseDuration: 1000,
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

export function normalizeVBoxSpacing(value: unknown): VBoxSpacing {
  if (typeof value === 'number') {
    const n = toFiniteNumber(value)
    return [n, n, n, n]
  }
  if (Array.isArray(value) && value.length > 0) {
    const nums = value.map((item) => toFiniteNumber(item))
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 0]
  }
  return [0, 0, 0, 0]
}

function normalizeDirection(value: unknown): VBoxAutoScrollDirection {
  if (value === 'h' || value === 'horizontal') return 'h'
  if (value === 'v' || value === 'vertical') return 'v'
  return ''
}

function normalizeAnimationType(value: unknown): VBoxAutoScrollAnimationType {
  if (value === 'pingpong') return 'pingpong'
  if (value === 'walk-stop' || value === 'stepwise') return 'walk-stop'
  return 'loop'
}

export function normalizeVBoxAutoScrollStyle(value: unknown): Required<VBoxAutoScrollStyle> {
  const source =
    value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    direction: normalizeDirection(source.direction),
    step: Math.max(0, toFiniteNumber(source.step, VBOX_DEFAULT_AUTO_SCROLL_STYLE.step)),
    pauseWhenHover:
      source.pauseWhenHover === undefined
        ? VBOX_DEFAULT_AUTO_SCROLL_STYLE.pauseWhenHover
        : Boolean(source.pauseWhenHover),
    animationType: normalizeAnimationType(source.animationType),
    walkDistance: Math.max(
      1,
      toFiniteNumber(source.walkDistance, VBOX_DEFAULT_AUTO_SCROLL_STYLE.walkDistance),
    ),
    pauseDuration: Math.max(
      0,
      toFiniteNumber(source.pauseDuration, VBOX_DEFAULT_AUTO_SCROLL_STYLE.pauseDuration),
    ),
  }
}
