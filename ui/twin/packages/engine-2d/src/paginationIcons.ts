import type { PaginationResolvedItem } from './paginationStyle'

export type PaginationGlyph = 'single-arrow' | 'double-arrow' | 'ellipsis'

export const PAGINATION_ICON_VIEWBOX = 16

export const PAGINATION_SINGLE_ARROW_PATH =
  'M0.7833 11.58945 L7.93502 4.41055 L15.2167 11.58945'

export const PAGINATION_DOUBLE_ARROW_PATH =
  'M0.7833 14.39348 L7.93502 7.21458 L15.2167 14.39348 M0.7833 8.78542 L7.93502 1.60652 L15.2167 8.78542'

export const PAGINATION_ELLIPSIS_DOTS = [
  { cx: 2.5, cy: 8, r: 1.5 },
  { cx: 8, cy: 8, r: 1.5 },
  { cx: 13.5, cy: 8, r: 1.5 },
]

export function paginationIconGlyph(icon: string | undefined): PaginationGlyph | null {
  const value = (icon ?? '').trim()
  if (value === 'drawing.singleArrow' || value === 'singleArrow') return 'single-arrow'
  if (value === 'drawing.doubleArrow' || value === 'doubleArrow') return 'double-arrow'
  if (value === 'drawing.ellipsis' || value === 'ellipsis') return 'ellipsis'
  return null
}

export function paginationIconRotation(
  kind: PaginationResolvedItem['kind'],
  value: PaginationResolvedItem['value'],
  vertical: boolean,
): number {
  if (kind === 'prev' || kind === 'first') return vertical ? 0 : -90
  if (kind === 'next' || kind === 'last') return vertical ? 180 : 90
  if (kind === 'ellipsis') {
    if (value === 'left') return vertical ? 0 : -90
    if (value === 'right') return vertical ? 180 : 90
  }
  return 0
}

export function paginationEffectiveIcon(item: PaginationResolvedItem, forwardIcon: string): string {
  if (item.kind === 'ellipsis' && item.hovered) return forwardIcon
  return item.icon
}
