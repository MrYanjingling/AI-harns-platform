import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

import { callListFunction } from './listStyle'

export type PaginationRecord = Record<string, any>
function asRecord(v: unknown): PaginationRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as PaginationRecord) : {} }
function num(v: unknown, f: number): number { const n = Number(v); return Number.isFinite(n) ? n : f }
function bool(v: unknown, f: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return f
}
function str(v: unknown, f = ''): string { return typeof v === 'string' ? v : f }
function pad4(v: unknown, fallback: [number, number, number, number]): [number, number, number, number] {
  if (Array.isArray(v)) {
    const a = v.map((x) => num(x, 0))
    if (a.length === 1) return [a[0]!, a[0]!, a[0]!, a[0]!]
    if (a.length === 2) return [a[0]!, a[1]!, a[0]!, a[1]!]
    if (a.length === 3) return [a[0]!, a[1]!, a[2]!, a[1]!]
    return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, a[3] ?? 0]
  }
  if (typeof v === 'number' && Number.isFinite(v)) return [v, v, v, v]
  return [...fallback] as [number, number, number, number]
}
function merge(base: PaginationRecord, raw: unknown): PaginationRecord { return { ...base, ...asRecord(raw) } }

export type PaginationAlign = 'left' | 'center' | 'right'
export type PaginationVAlign = 'top' | 'middle' | 'bottom'

export interface PaginationConfig {
  [key: string]: unknown
  current: number
  pageSize: number
  itemCount: number
  pageCount: number | null
  labelColor: string
  font: string
  padding: [number, number, number, number]
  disabled: boolean
  autoSize: boolean
  itemPadding: [number, number, number, number]
  itemWidth: number
  itemHeight: number
  gap: number
  maxItemCount: number
  align: PaginationAlign
  vAlign: PaginationVAlign
  background: string
  vertical: boolean
  ellipsisMode: boolean
  hideOnSinglePage: boolean
  previousAndNextVisible: boolean
  firstAndLastVisible: boolean
  previousIcon: string
  nextIcon: string
  forwardIcon: string
  ellipsisIcon: string
  iconWidth: number
  iconHeight: number
  borderWidth: number
  borderColor: string
  cornerRadius: number
  hoverStyle: PaginationRecord
  selectStyle: PaginationRecord
  disabledStyle: PaginationRecord
  disabledSelectStyle: PaginationRecord
  transition: PaginationRecord
  getItemSizeCode: string
  drawItem: string
  handleEvent: string
}

export interface PaginationResolvedItem {
  key: string
  kind: 'page' | 'prev' | 'next' | 'first' | 'last' | 'ellipsis'
  value: number | string
  page?: number
  label: string
  icon: string
  selected: boolean
  disabled: boolean
  hovered: boolean
  width: number
  height: number
  x: number
  y: number
  labelColor: string
  borderColor: string
  background: string
  borderWidth: number
  cornerRadius: number
  font: string
  fontSize: number
  fontFamily: string
}

export interface PaginationResolvedLayout {
  config: PaginationConfig
  current: number
  pageSize: number
  itemCount: number
  pageCount: number
  items: PaginationResolvedItem[]
  contentWidth: number
  contentHeight: number
  offsetX: number
  offsetY: number
  width: number
  height: number
  disabled: boolean
  hidden: boolean
}

export const DEFAULT_PAGINATION_CONFIG: PaginationConfig = {
  current: 1,
  pageSize: 10,
  itemCount: 89,
  pageCount: null,
  labelColor: 'rgb(99,164,255)',
  font: '16px Arial',
  padding: [0, 0, 0, 0],
  disabled: false,
  autoSize: false,
  itemPadding: [0, 0, 0, 0],
  itemWidth: 36,
  itemHeight: 36,
  gap: 10,
  maxItemCount: 0,
  align: 'center',
  vAlign: 'middle',
  background: 'rgba(181,208,255,0.08)',
  vertical: false,
  ellipsisMode: true,
  hideOnSinglePage: false,
  previousAndNextVisible: true,
  firstAndLastVisible: false,
  previousIcon: 'drawing.singleArrow',
  nextIcon: 'drawing.singleArrow',
  forwardIcon: 'drawing.doubleArrow',
  ellipsisIcon: 'drawing.ellipsis',
  iconWidth: 12,
  iconHeight: 12,
  borderWidth: 1,
  borderColor: 'rgba(69,153,255,0.60)',
  cornerRadius: 2,
  hoverStyle: {
    labelColor: 'rgb(255,255,255)',
    background: 'linear-gradient(180deg, rgba(166,204,255,0.35) 0%, rgba(166,198,255,0.24) 91.7%)',
  },
  selectStyle: {
    labelColor: 'rgb(255,255,255)',
    borderColor: 'rgba(69,153,255,0.60)',
    background: 'linear-gradient(180deg, rgb(43,160,255) 0%, rgb(56,89,255) 100%)',
  },
  disabledStyle: {
    labelColor: 'rgba(145,175,255,0.30)',
    borderColor: 'rgba(179,215,255,0.20)',
    background: 'rgba(181,208,255,0.08)',
  },
  disabledSelectStyle: {
    labelColor: 'rgb(232,70,70)',
    borderColor: 'rgba(232,70,70,0.51)',
    background: 'rgba(196,216,255,0.13)',
  },
  transition: { enabled: false, duration: 500, frames: 0, easing: '' },
  getItemSizeCode: '',
  drawItem: '',
  handleEvent: '',
}

export function createDefaultPaginationConfig(): PaginationConfig {
  return {
    ...DEFAULT_PAGINATION_CONFIG,
    padding: [...DEFAULT_PAGINATION_CONFIG.padding] as [number, number, number, number],
    itemPadding: [...DEFAULT_PAGINATION_CONFIG.itemPadding] as [number, number, number, number],
    hoverStyle: { ...DEFAULT_PAGINATION_CONFIG.hoverStyle },
    selectStyle: { ...DEFAULT_PAGINATION_CONFIG.selectStyle },
    disabledStyle: { ...DEFAULT_PAGINATION_CONFIG.disabledStyle },
    disabledSelectStyle: { ...DEFAULT_PAGINATION_CONFIG.disabledSelectStyle },
    transition: { ...DEFAULT_PAGINATION_CONFIG.transition },
  }
}

const LEGACY_PAGINATION_DEFAULTS = {
  labelColor: 'rgb(255,255,255)',
  background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
  borderColor: 'rgba(255,255,255,0.20)',
  hoverStyle: {
    labelColor: 'rgb(255,255,255)',
    borderColor: 'rgba(255,255,255,0.60)',
    background: 'linear-gradient(180deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.10) 100%)',
  },
  selectStyle: {
    labelColor: 'rgb(255,255,255)',
    borderColor: 'rgba(91,181,249,0.20)',
    background: 'linear-gradient(180deg, rgba(91,181,249,0.80) 0%, rgba(56,120,232,0.60) 100%)',
  },
}

function matchesLegacyRecord(raw: unknown, legacy: Record<string, string>): boolean {
  const record = asRecord(raw)
  return Object.keys(legacy).every((key) => record[key] === legacy[key])
}

export function resolvePaginationConfig(widgetConfig: Record<string, any> | undefined): PaginationConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.paginationConfig && typeof wc.paginationConfig === 'object' ? asRecord(wc.paginationConfig) : wc
  const base = DEFAULT_PAGINATION_CONFIG
  const legacyBaseStyle =
    raw.labelColor === LEGACY_PAGINATION_DEFAULTS.labelColor &&
    raw.background === LEGACY_PAGINATION_DEFAULTS.background &&
    raw.borderColor === LEGACY_PAGINATION_DEFAULTS.borderColor
  const legacyHoverStyle = legacyBaseStyle && matchesLegacyRecord(raw.hoverStyle, LEGACY_PAGINATION_DEFAULTS.hoverStyle)
  const legacySelectStyle = legacyBaseStyle && matchesLegacyRecord(raw.selectStyle, LEGACY_PAGINATION_DEFAULTS.selectStyle)
  const alignRaw = str(raw.align, base.align)
  const vAlignRaw = str(raw.vAlign, base.vAlign)
  const rawPageCount = raw.pageCount
  const parsedPageCount = rawPageCount === undefined || rawPageCount === null || rawPageCount === '' ? null : Number(rawPageCount)
  return {
    ...base,
    current: Math.max(1, num(raw.current ?? wc.currentPage ?? raw.value, base.current)),
    pageSize: Math.max(1, num(raw.pageSize ?? wc.pageSize, base.pageSize)),
    itemCount: Math.max(0, num(raw.itemCount ?? wc.total, base.itemCount)),
    pageCount: parsedPageCount !== null && Number.isFinite(parsedPageCount) && parsedPageCount > 0 ? Math.max(1, Math.round(parsedPageCount)) : null,
    labelColor: legacyBaseStyle ? base.labelColor : str(raw.labelColor ?? wc.textColor, base.labelColor),
    font: str(raw.font, base.font),
    padding: pad4(raw.padding ?? wc.paginationPadding, base.padding),
    disabled: bool(raw.disabled ?? wc.disabled, base.disabled),
    autoSize: bool(raw.autoSize ?? wc.autoSize, base.autoSize),
    itemPadding: pad4(raw.itemPadding ?? wc.itemPadding, base.itemPadding),
    itemWidth: Math.max(4, num(raw.itemWidth ?? wc.itemWidth, base.itemWidth)),
    itemHeight: Math.max(4, num(raw.itemHeight ?? wc.itemHeight, base.itemHeight)),
    gap: Math.max(0, num(raw.gap ?? wc.gap, base.gap)),
    maxItemCount: Math.max(0, Math.round(num(raw.maxItemCount, base.maxItemCount))),
    align: alignRaw === 'left' || alignRaw === 'right' ? alignRaw : 'center',
    vAlign: vAlignRaw === 'top' || vAlignRaw === 'bottom' ? vAlignRaw : 'middle',
    background: legacyBaseStyle ? base.background : str(raw.background ?? wc.fill, base.background),
    vertical: bool(raw.vertical ?? wc.vertical, base.vertical),
    ellipsisMode: bool(raw.ellipsisMode ?? wc.ellipsisMode, base.ellipsisMode),
    hideOnSinglePage: bool(raw.hideOnSinglePage ?? wc.hideOnSinglePage, base.hideOnSinglePage),
    previousAndNextVisible: bool(raw.previousAndNextVisible, base.previousAndNextVisible),
    firstAndLastVisible: bool(raw.firstAndLastVisible, base.firstAndLastVisible),
    previousIcon: str(raw.previousIcon, base.previousIcon),
    nextIcon: str(raw.nextIcon, base.nextIcon),
    forwardIcon: str(raw.forwardIcon, base.forwardIcon),
    ellipsisIcon: str(raw.ellipsisIcon, base.ellipsisIcon),
    iconWidth: Math.max(1, num(raw.iconWidth, base.iconWidth)),
    iconHeight: Math.max(1, num(raw.iconHeight, base.iconHeight)),
    borderWidth: Math.max(0, num(raw.borderWidth ?? wc.paginationBorderWidth, base.borderWidth)),
    borderColor: legacyBaseStyle ? base.borderColor : str(raw.borderColor ?? wc.paginationBorderColor, base.borderColor),
    cornerRadius: Math.max(0, num(Array.isArray(raw.cornerRadius) ? raw.cornerRadius[0] : raw.cornerRadius ?? wc.cornerRadius, base.cornerRadius)),
    hoverStyle: legacyHoverStyle ? { ...base.hoverStyle } : merge(base.hoverStyle, raw.hoverStyle),
    selectStyle: legacySelectStyle ? { ...base.selectStyle } : merge(base.selectStyle, raw.selectStyle),
    disabledStyle: merge(base.disabledStyle, raw.disabledStyle),
    disabledSelectStyle: merge(base.disabledSelectStyle, raw.disabledSelectStyle),
    transition: merge(base.transition, raw.transition),
    getItemSizeCode: str(raw.getItemSizeCode, base.getItemSizeCode),
    drawItem: str(raw.drawItem, base.drawItem),
    handleEvent: str(raw.handleEvent ?? wc.handleEvent, base.handleEvent),
  }
}

export function paginationPageCount(config: PaginationConfig): number {
  if (config.pageCount && Number.isFinite(config.pageCount) && config.pageCount > 0) return Math.max(1, Math.round(config.pageCount))
  return Math.max(1, Math.ceil(Math.max(0, config.itemCount) / Math.max(1, config.pageSize)))
}

export function parsePaginationFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '16px Arial').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return {
    fontSize: match ? Math.max(8, Number(match[1]) || 14) : 14,
    fontFamily: match ? match[2]!.trim() : raw.replace(/^\d+(?:\.\d+)?px\s*/, '') || 'Arial',
  }
}

type PaginationPageToken = number | 'ellipsis-left' | 'ellipsis-right'

function pageWindow(pageCount: number, current: number, config: PaginationConfig): PaginationPageToken[] {
  const useEllipsis = config.ellipsisMode
  const maxCount = config.maxItemCount
  if (maxCount > 1 && !useEllipsis && maxCount < pageCount) {
    const leftSlots = Math.floor((maxCount - 1) / 2)
    const rightSlots = Math.ceil((maxCount - 1) / 2)
    let start = current - leftSlots
    let end = current + rightSlots
    if (start < 1) {
      end += 1 - start
      start = 1
    }
    if (end > pageCount) {
      start -= end - pageCount
      end = pageCount
    }
    start = Math.max(1, start)
    return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index)
  }
  if (!(useEllipsis && (maxCount || 7) < pageCount)) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }
  const limit = Math.max(4, maxCount || 7)
  const half = limit / 2
  const hasLeftEllipsis = 1 <= current - half
  const hasRightEllipsis = current + half <= pageCount
  const showCurrent = current !== 1 && current !== pageCount
  const remaining = limit - 2 - (hasLeftEllipsis ? 1 : 0) - (hasRightEllipsis ? 1 : 0) - (showCurrent ? 1 : 0)
  const halfRemaining = Math.max(0, remaining) / 2
  let leftBudget: number
  let rightBudget: number
  if (pageCount / 2 < current) {
    leftBudget = Math.floor(halfRemaining)
    rightBudget = Math.ceil(halfRemaining)
  } else {
    leftBudget = Math.ceil(halfRemaining)
    rightBudget = Math.floor(halfRemaining)
  }
  const pages: PaginationPageToken[] = [1]
  if (limit > 4) {
    if (hasLeftEllipsis) pages.push('ellipsis-left')
    if (showCurrent) {
      const center: number[] = [current]
      let leftRemaining = leftBudget
      let rightRemaining = rightBudget
      let budget = remaining
      const fillLeft = () => {
        for (let offset = 1; leftRemaining; offset += 1) {
          const page = current - offset
          if (!(page > 1)) break
          center.unshift(page)
          leftRemaining -= 1
          budget -= 1
          if (!budget) break
        }
      }
      const fillRight = () => {
        for (let offset = 1; rightRemaining; offset += 1) {
          const page = current + offset
          if (!(page < pageCount)) break
          center.push(page)
          rightRemaining -= 1
          budget -= 1
          if (!budget) break
        }
      }
      if (budget) {
        if (pageCount / 2 < current) {
          fillRight()
          leftRemaining = budget
          fillLeft()
        } else {
          fillLeft()
          rightRemaining = budget
          fillRight()
        }
      }
      pages.push(...center)
    } else {
      let page = current === 1 ? 2 : pageCount - remaining
      for (let count = remaining; count > 0; count -= 1, page += 1) pages.push(page)
    }
    if (hasRightEllipsis) pages.push('ellipsis-right')
  } else if (current === 1) {
    pages.push(2, 'ellipsis-right')
  } else if (current === pageCount) {
    pages.push('ellipsis-left', pageCount - 1)
  } else if (current < pageCount / 2) {
    pages.push(current, 'ellipsis-right')
  } else {
    pages.push('ellipsis-left', current)
  }
  pages.push(pageCount)
  return pages
}

export function resolvePaginationLayout(
  node: Node2D,
  options: { hoveredKey?: string | null } = {},
): PaginationResolvedLayout {
  const wc = (node.widgetConfig ?? {}) as PaginationRecord
  const config = resolvePaginationConfig(wc)
  const pageCount = paginationPageCount(config)
  const current = Math.max(1, Math.min(pageCount, Math.round(config.current || 1)))
  const disabled = Boolean(node.disabled || config.disabled)
  const hidden = config.hideOnSinglePage && pageCount <= 1
  const font = parsePaginationFont(config.font)
  type TempItem = Omit<PaginationResolvedItem, 'x' | 'y'>
  const items: TempItem[] = []
  const addItem = (kind: PaginationResolvedItem['kind'], value: number | string, label: string, icon: string, selected: boolean, itemDisabled: boolean) => {
    const key = `${kind}:${value}`
    const hovered = options.hoveredKey === key && !itemDisabled
    const stateStyle = itemDisabled
      ? selected ? config.disabledSelectStyle : config.disabledStyle
      : selected
        ? config.selectStyle
        : hovered
          ? config.hoverStyle
          : null
    let width = config.itemWidth
    let height = config.itemHeight
    const size = (() => {
      const info = { value, kind, label, icon, selected, disabled: itemDisabled }
      return config.getItemSizeCode.trim() ? callListFunction(config.getItemSizeCode, ['info', 'data', 'view'], [info, node, { width: node.width, height: node.height, id: node.id, name: node.name }]) : undefined
    })()
    if (size && typeof size === 'object') {
      const rec = size as PaginationRecord
      if (Number.isFinite(Number(rec.width))) width = Math.max(4, Number(rec.width))
      if (Number.isFinite(Number(rec.height))) height = Math.max(4, Number(rec.height))
    } else if (config.autoSize && kind === 'page') {
      width = Math.max(config.itemHeight, Math.max(24, label.length * font.fontSize * 0.62 + config.itemPadding[1] + config.itemPadding[3] + 12))
    }
    if (kind !== 'page') {
      width = Math.max(config.iconWidth + config.itemPadding[1] + config.itemPadding[3] + 10, Math.min(width, Math.max(24, width)))
      height = Math.max(config.iconHeight + config.itemPadding[0] + config.itemPadding[2] + 8, Math.min(height, config.itemHeight))
    }
    items.push({
      key,
      kind,
      value,
      page: typeof value === 'number' ? value : undefined,
      label,
      icon,
      selected,
      disabled: itemDisabled,
      hovered,
      width,
      height,
      labelColor: str(stateStyle?.labelColor, config.labelColor),
      borderColor: str(stateStyle?.borderColor, config.borderColor),
      background: str(stateStyle?.background, config.background),
      borderWidth: config.borderWidth,
      cornerRadius: config.cornerRadius,
      font: config.font,
      fontSize: font.fontSize,
      fontFamily: font.fontFamily,
    })
  }
  if (!hidden) {
    const canPrev = current > 1 && !disabled
    const canNext = current < pageCount && !disabled
    if (config.firstAndLastVisible) addItem('first', 'first', '«', config.previousIcon, false, !canPrev)
    if (config.previousAndNextVisible) addItem('prev', 'prev', '‹', config.previousIcon, false, !canPrev)
    for (const page of pageWindow(pageCount, current, config)) {
      if (page === 'ellipsis-left' || page === 'ellipsis-right') {
        const side = page === 'ellipsis-left' ? 'left' : 'right'
        addItem('ellipsis', side, '…', config.ellipsisIcon, false, disabled)
      } else {
        addItem('page', page, String(page), '', page === current, disabled)
      }
    }
    if (config.previousAndNextVisible) addItem('next', 'next', '›', config.nextIcon || config.forwardIcon, false, !canNext)
    if (config.firstAndLastVisible) addItem('last', 'last', '»', config.forwardIcon, false, !canNext)
  }
  const pad = config.padding
  const innerW = Math.max(1, node.width - pad[1] - pad[3])
  const innerH = Math.max(1, node.height - pad[0] - pad[2])
  const contentWidth = config.vertical
    ? Math.max(0, ...items.map((i) => i.width))
    : items.reduce((sum, item, idx) => sum + item.width + (idx > 0 ? config.gap : 0), 0)
  const contentHeight = config.vertical
    ? items.reduce((sum, item, idx) => sum + item.height + (idx > 0 ? config.gap : 0), 0)
    : Math.max(0, ...items.map((i) => i.height))
  const alignOffset = config.align === 'left' ? 0 : config.align === 'right' ? Math.max(0, innerW - contentWidth) : Math.max(0, (innerW - contentWidth) / 2)
  const valignOffset = config.vAlign === 'top' ? 0 : config.vAlign === 'bottom' ? Math.max(0, innerH - contentHeight) : Math.max(0, (innerH - contentHeight) / 2)
  const offsetX = pad[3] + alignOffset
  const offsetY = pad[0] + valignOffset
  let cursor = 0
  const positioned: PaginationResolvedItem[] = items.map((item) => {
    const positionedItem: PaginationResolvedItem = {
      ...item,
      x: cursor,
      y: 0,
    }
    cursor += (config.vertical ? item.height : item.width) + config.gap
    return positionedItem
  })
  if (config.vertical) {
    let y = 0
    for (const item of positioned) {
      item.x = 0
      item.y = y
      y += item.height + config.gap
    }
  } else {
    let x = 0
    for (const item of positioned) {
      item.x = x
      item.y = config.vAlign === 'top' ? 0 : config.vAlign === 'bottom' ? innerH - item.height : (innerH - item.height) / 2
      x += item.width + config.gap
    }
  }
  return {
    config,
    current,
    pageSize: config.pageSize,
    itemCount: config.itemCount,
    pageCount,
    items: positioned,
    contentWidth,
    contentHeight,
    offsetX,
    offsetY,
    width: node.width,
    height: node.height,
    disabled,
    hidden,
  }
}

export function paginationTargetPage(
  item: PaginationResolvedItem,
  current: number,
  pageCount: number,
): number {
  if (typeof item.page === 'number') return item.page
  if (item.kind === 'prev') return Math.max(1, current - 1)
  if (item.kind === 'next') return Math.min(pageCount, current + 1)
  if (item.kind === 'first') return 1
  if (item.kind === 'last') return pageCount
  if (item.kind === 'ellipsis') {
    if (item.value === 'left') return Math.max(1, current - 5)
    if (item.value === 'right') return Math.min(pageCount, current + 5)
  }
  return current
}

export function runPaginationHandleEvent(
  node: Node2D,
  event: {
    type?: string
    kind?: string
    nativeEvent?: unknown
    value?: number
    oldValue?: number
    newValue?: number
    item?: PaginationResolvedItem
    [key: string]: unknown
  },
): void {
  const wc = (node.widgetConfig ?? {}) as PaginationRecord
  const config = resolvePaginationConfig(wc)
  const current = Math.max(1, Math.min(paginationPageCount(config), Math.round(config.current || 1)))
  const view = {
    width: node.width,
    height: node.height,
    id: node.id,
    name: node.name,
    current,
    pageSize: config.pageSize,
    itemCount: config.itemCount,
    pageCount: paginationPageCount(config),
  }
  runNodeComponentEvent(
    node,
    {
      kind: event.kind ?? event.type ?? 'change',
      type: event.type ?? event.kind ?? 'change',
      current,
      pageSize: config.pageSize,
      itemCount: config.itemCount,
      pageCount: paginationPageCount(config),
      value: event.value ?? current,
      ...event,
    },
    view,
  )
}
