import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'
import { createLoadingStyle } from './loadingStyle'

export type FormBoxRecord = Record<string, any>
function asRecord(v: unknown): FormBoxRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as FormBoxRecord) : {} }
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
function merge(base: FormBoxRecord, raw: unknown): FormBoxRecord { return { ...base, ...asRecord(raw) } }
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
function cornerRadius(v: unknown, fallback: number): number {
  if (Array.isArray(v)) return Math.max(0, num(v[0], fallback))
  return Math.max(0, num(v, fallback))
}

export interface FormBoxConfig {
  [key: string]: unknown
  value: string
  layoutRowHeight: number
  layoutColumnNum: number
  layoutHGap: number
  layoutVGap: number
  loadingStyle: FormBoxRecord
  loading: boolean
  layoutAuto: boolean
  gridVisible: boolean
  gridBackground: string
  matchBackground: string
  gridCornerRadius: number
  pannable: boolean
  scrollbarWidthAbsolute: boolean
  autoHideScrollbar: boolean
  scrollbarColor: string
  scrollbarWidth: number
  scrollbarGap: number
  scrollSpeed: number
  scrollbarInteractiveSize: number
  trackStyle: FormBoxRecord
  hoverStyle: FormBoxRecord
  pressedStyle: FormBoxRecord
  padding: [number, number, number, number]
  layoutPadding: [number, number, number, number]
  handleEvent: string
}

const DEFAULT_TRACK_STYLE: FormBoxRecord = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

const DEFAULT_HOVER_STYLE: FormBoxRecord = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

const DEFAULT_PRESSED_STYLE: FormBoxRecord = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

export function createDefaultFormBoxConfig(): FormBoxConfig {
  return {
    value: '',
    layoutRowHeight: 20,
    layoutColumnNum: 5,
    layoutHGap: 2,
    layoutVGap: 2,
    loadingStyle: createLoadingStyle(),
    loading: false,
    layoutAuto: true,
    gridVisible: true,
    gridBackground: 'rgba(181,208,255,0.15)',
    matchBackground: 'rgba(157,178,207,0.15)',
    gridCornerRadius: 3,
    pannable: false,
    scrollbarWidthAbsolute: false,
    autoHideScrollbar: false,
    scrollbarColor: '#0097f7',
    scrollbarWidth: 5,
    scrollbarGap: 0,
    scrollSpeed: 1,
    scrollbarInteractiveSize: 6,
    trackStyle: { ...DEFAULT_TRACK_STYLE },
    hoverStyle: { ...DEFAULT_HOVER_STYLE },
    pressedStyle: { ...DEFAULT_PRESSED_STYLE },
    padding: [0, 0, 0, 0],
    layoutPadding: [0, 0, 0, 0],
    handleEvent: '',
  }
}

export function resolveFormBoxConfig(widgetConfig: Record<string, any> | undefined): FormBoxConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.formBoxConfig && typeof wc.formBoxConfig === 'object' ? asRecord(wc.formBoxConfig) : wc
  const base = createDefaultFormBoxConfig()
  const loadingRaw = asRecord(raw.loadingStyle)
  const trackRaw = asRecord(raw.trackStyle)
  const hoverRaw = asRecord(raw.hoverStyle)
  const pressedRaw = asRecord(raw.pressedStyle)
  const rawValue = raw.value ?? wc.value
  return {
    value: typeof rawValue === 'string' ? rawValue : rawValue === undefined || rawValue === null ? '' : JSON.stringify(rawValue),
    layoutRowHeight: Math.max(1, num(raw.layoutRowHeight ?? raw.rowHeight, base.layoutRowHeight)),
    layoutColumnNum: Math.max(1, Math.round(num(raw.layoutColumnNum ?? raw.columnNum ?? raw.gridCols, base.layoutColumnNum))),
    layoutHGap: Math.max(0, num(raw.layoutHGap ?? raw.hGap ?? raw.gap, base.layoutHGap)),
    layoutVGap: Math.max(0, num(raw.layoutVGap ?? raw.vGap, base.layoutVGap)),
    loadingStyle: createLoadingStyle(loadingRaw, base.loadingStyle),
    loading: bool(raw.loading, base.loading),
    layoutAuto: bool(raw.layoutAuto, base.layoutAuto),
    gridVisible: bool(raw.gridVisible, base.gridVisible),
    gridBackground: str(raw.gridBackground, base.gridBackground),
    matchBackground: str(raw.matchBackground, base.matchBackground),
    gridCornerRadius: cornerRadius(raw.gridCornerRadius, base.gridCornerRadius),
    pannable: bool(raw.pannable, base.pannable),
    scrollbarWidthAbsolute: bool(raw.scrollbarWidthAbsolute, base.scrollbarWidthAbsolute),
    autoHideScrollbar: bool(raw.autoHideScrollbar, base.autoHideScrollbar),
    scrollbarColor: str(raw.scrollbarColor, base.scrollbarColor),
    scrollbarWidth: Math.max(1, num(raw.scrollbarWidth, base.scrollbarWidth)),
    scrollbarGap: Math.max(0, num(raw.scrollbarGap, base.scrollbarGap)),
    scrollSpeed: Math.max(0, num(raw.scrollSpeed, base.scrollSpeed)),
    scrollbarInteractiveSize: Math.max(1, num(raw.scrollbarInteractiveSize, base.scrollbarInteractiveSize)),
    trackStyle: {
      ...merge(base.trackStyle, trackRaw),
      color: str(trackRaw.color, str(base.trackStyle.color, '')),
      cornerRadius: Math.max(0, num(trackRaw.cornerRadius, num(base.trackStyle.cornerRadius, 0))),
      extendSize: Math.max(0, num(trackRaw.extendSize, num(base.trackStyle.extendSize, 0))),
    },
    hoverStyle: {
      ...merge(base.hoverStyle, hoverRaw),
      color: str(hoverRaw.color, str(base.hoverStyle.color, '')),
      cornerRadius: Math.max(0, num(hoverRaw.cornerRadius, num(base.hoverStyle.cornerRadius, 0))),
      extendSize: Math.max(0, num(hoverRaw.extendSize, num(base.hoverStyle.extendSize, 0))),
    },
    pressedStyle: {
      ...merge(base.pressedStyle, pressedRaw),
      color: str(pressedRaw.color, str(base.pressedStyle.color, '')),
      cornerRadius: Math.max(0, num(pressedRaw.cornerRadius, num(base.pressedStyle.cornerRadius, 0))),
      extendSize: Math.max(0, num(pressedRaw.extendSize, num(base.pressedStyle.extendSize, 0))),
    },
    padding: pad4(raw.padding, base.padding),
    layoutPadding: pad4(raw.layoutPadding, base.layoutPadding),
    handleEvent: str(wc.handleEvent, '') || str(raw.handleEvent, base.handleEvent),
  }
}

export interface FormBoxGridCell {
  row: number
  col: number
  x: number
  y: number
  width: number
  height: number
}

export interface FormBoxLayout {
  config: FormBoxConfig
  cells: FormBoxGridCell[]
  cellWidth: number
  cellHeight: number
  rows: number
  columns: number
  width: number
  height: number
  innerX: number
  innerY: number
  innerWidth: number
  innerHeight: number
  contentHeight: number
  scrollMaxY: number
}

export function resolveFormBoxLayout(node: Node2D): FormBoxLayout {
  const config = resolveFormBoxConfig(node.widgetConfig ?? {})
  const width = Math.max(0, node.width)
  const height = Math.max(0, node.height)
  const [padTop, padRight, padBottom, padLeft] = config.layoutPadding
  const innerX = padLeft
  const innerY = padTop
  const innerWidth = Math.max(0, width - padLeft - padRight)
  const innerHeight = Math.max(0, height - padTop - padBottom)
  const columns = Math.max(1, config.layoutColumnNum)
  const cellHeight = config.layoutRowHeight
  const cellWidth = (innerWidth - config.layoutHGap * (columns - 1)) / columns
  const cells: FormBoxGridCell[] = []
  let rowCount = 0
  let contentHeight = 0
  if (config.gridVisible && cellWidth > 0 && cellHeight > 0) {
    for (let y = 0; y < innerHeight; y += cellHeight + config.layoutVGap) {
      for (let col = 0; col < columns; col += 1) {
        cells.push({
          row: rowCount,
          col,
          x: innerX + col * (cellWidth + config.layoutHGap),
          y: innerY + y,
          width: cellWidth,
          height: cellHeight,
        })
      }
      rowCount += 1
      contentHeight = y + cellHeight
    }
  }
  return {
    config,
    cells,
    cellWidth,
    cellHeight,
    rows: rowCount,
    columns,
    width,
    height,
    innerX,
    innerY,
    innerWidth,
    innerHeight,
    contentHeight,
    scrollMaxY: Math.max(0, contentHeight - innerHeight),
  }
}

export function runFormBoxHandleEvent(node: Node2D, event: Record<string, unknown>): void {
  const config = resolveFormBoxConfig(node.widgetConfig ?? {})
  runNodeComponentEvent(
    node,
    { kind: 'click', type: 'click', value: config.value, ...event },
    { width: node.width, height: node.height, id: node.id, name: node.name, columns: config.layoutColumnNum, value: config.value },
  )
}

const FORM_BOX_LOADING_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="22" stroke="rgba(91,181,249,0.18)" stroke-width="5"/><path d="M32 10 A22 22 0 0 1 51.05 21" stroke="#5bb5f9" stroke-width="5" stroke-linecap="round"/><path d="M54 32 A22 22 0 0 1 43 51.05" stroke="#5bb5f9" stroke-width="5" stroke-linecap="round" opacity="0.65"/><path d="M32 54 A22 22 0 0 1 12.95 43" stroke="#5bb5f9" stroke-width="5" stroke-linecap="round" opacity="0.35"/></svg>'
const FORM_BOX_LOADING_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(FORM_BOX_LOADING_SVG)}`

export function formBoxLoadingDataUri(): string {
  return FORM_BOX_LOADING_URI
}

export function isFormBoxImageUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}
