import type { Node2D } from '@twin-studio/schema'

import { LIST_DEFAULT_ROW_BACKGROUND_PATTERN, LIST_DEFAULT_TITLE_BACKGROUND } from './listStyle'
import { createLoadingStyle } from './loadingStyle'

export type TableRecord = Record<string, any>
function asRecord(v: unknown): TableRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as TableRecord) : {} }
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
function parseCheckMode(value: unknown, tree: boolean): boolean | string {
  if (typeof value === 'string') {
    if (tree) return value
    const lower = value.trim().toLowerCase()
    return !['', 'false', '0', 'no', 'off'].includes(lower)
  }
  if (tree) return value ? 'default' : ''
  return Boolean(value)
}
function arr(v: unknown, f: any[]): any[] { return Array.isArray(v) ? v : f }
function spacing(v: unknown, f: [number, number, number, number]): [number, number, number, number] {
  if (Array.isArray(v)) {
    const n = v.map((x) => num(x, 0))
    if (n.length === 1) return [n[0]!, n[0]!, n[0]!, n[0]!]
    if (n.length === 2) return [n[0]!, n[1]!, n[0]!, n[1]!]
    if (n.length === 3) return [n[0]!, n[1]!, n[2]!, n[1]!]
    return [n[0] ?? f[0], n[1] ?? f[1], n[2] ?? f[2], n[3] ?? f[3]]
  }
  if (typeof v === 'number' && Number.isFinite(v)) return [v, v, v, v]
  return [...f] as [number, number, number, number]
}

export interface TableConfig {
  [key: string]: unknown
  indent: number
  headVisible: boolean
  headRowHeight: number
  headLineHeight: number
  headBackground: string
  headBackgroundImage: string
  headCellBackgroundImage: string
  sortUnique: boolean
  columnMovable: boolean
  headOrientation: 'top' | 'left'
  columnResizable: boolean
  columnResizeInteractiveSize: number
  columnResizeLineWidth: number
  columnResizeLineColor: string
  rowHeight: number
  rowTextLineHeight: number
  rowBackgroundByLevel: boolean
  bodyBackground: string
  rowBackgroundImage: string
  cellBackgroundImage: string
  fixedShadowColor: string
  fixedShadowBlur: number
  cellPadding: [number, number, number, number]
  rowBackgroundPattern: string[]
  rowClipRadius: number
  columnModelUseTheme: boolean
  loading: boolean
  loadingStyle: TableRecord
  transition: TableRecord
  scrollbarStyle: TableRecord
  emptyStyle: TableRecord
  checkMode: boolean | string
  columnHoverable: boolean
  clearWhenHitBlank: boolean
  checkIconStyle: TableRecord
  labelStyle: TableRecord
  rowBackgroundStyle: TableRecord
  headFilterRowStyle: TableRecord
  focusStyle: TableRecord
  visualMap: TableRecord
  hoverStyle: TableRecord
  selectStyle: TableRecord
  disabledStyle: TableRecord
  columnLineStyle: TableRecord
  rowLineStyle: TableRecord
  borderStyle: TableRecord
  columnIconStyle: TableRecord
  sortIconStyle: TableRecord
  filterIconStyle: TableRecord
  expandIconStyle: TableRecord
  rowDragStyle: TableRecord
  tagGroupStyle: TableRecord
  toolTipEnabled: boolean
  toolTip: string
  toolTipImage: string
  toolTipFormatterCode: string
  toolTipSizeCode: string
  toolTipAttrCode: string
  isVisible: string
  isDisabled: string
  isSelectable: string
  getRowHeight: string
  spanFunc: string
  drawRowBackground: string
  drawBottomPainter: string
  drawTopPainter: string
  handleEvent: string
  columns?: TableRecord[]
  rows?: TableRecord[]
}

export function createDefaultTableConfig(tree = false): TableConfig {
  const font = '14px arial, sans-serif'
  const base: TableConfig = {
    indent: 16,
    headVisible: true,
    headRowHeight: tree ? 36 : 49,
    headLineHeight: 20,
    headBackground: LIST_DEFAULT_TITLE_BACKGROUND,
    headBackgroundImage: '',
    headCellBackgroundImage: '',
    sortUnique: true,
    columnMovable: true,
    headOrientation: 'top',
    columnResizable: true,
    columnResizeInteractiveSize: 6,
    columnResizeLineWidth: tree ? 2 : 1.4,
    columnResizeLineColor: 'rgba(0,106,255,0.70)',
    rowHeight: 36,
    rowTextLineHeight: 20,
    rowBackgroundByLevel: false,
    bodyBackground: 'rgba(204,221,255,0.04)',
    rowBackgroundImage: '',
    cellBackgroundImage: '',
    fixedShadowColor: 'rgba(18,96,199,0.34)',
    fixedShadowBlur: 5,
    cellPadding: tree ? [0, 2, 0, 2] : [8, 8, 8, 8],
    rowBackgroundPattern: tree ? [] : [...LIST_DEFAULT_ROW_BACKGROUND_PATTERN],
    rowClipRadius: tree ? 0 : 4,
    columnModelUseTheme: false,
    loading: false,
    checkMode: false,
    columnHoverable: false,
    clearWhenHitBlank: true,
    checkIconStyle: { checkIcon: 'drawing.check', uncheckIcon: 'drawing.uncheck', width: 15, height: 15, rightGap: 6, offsetX: 0, offsetY: 0 },
    labelStyle: {
      color: 'rgb(99,164,255)',
      headLabelColor: 'rgb(164,190,222)',
      font,
      headLabelFont: font,
      align: 'left',
      headAlign: 'left',
      lineHeight: 20,
      headLineHeight: 20,
      textOverflow: 'clip',
      headTextOverflow: 'clip',
      textDecoration: '',
      labelShadowColor: 'rgba(0,0,0,0)',
      labelShadowBlur: 0,
      labelShadowOffsetX: 0,
      labelShadowOffsetY: 0,
      headLabelShadowColor: 'rgba(0,0,0,0)',
      headLabelShadowBlur: 0,
      headLabelShadowOffsetX: 0,
      headLabelShadowOffsetY: 0,
    },
    rowBackgroundStyle: { alternateEnabled: false, alternateBackgroundImage: '' },
    headFilterRowStyle: { visible: false, background: 'rgba(0,0,0,0)', color: 'rgb(99,164,255)', width: 0.8 },
    focusStyle: tree ? {} : { labelColor: '#ffffff', font: '', background: 'rgba(91,181,249,0.35)', rowBackgroundImage: '', labelShadowColor: '', cursor: 'pointer' },
    visualMap: tree ? { enabled: false } : { enabled: false, field: '', min: 0, max: 100, colorStops: ['rgba(91,181,249,0.08)', 'rgba(91,181,249,0.55)'], target: 'background' },
    hoverStyle: { labelColor: 'rgb(99,164,255)', font: '', background: 'rgba(99,164,255,0.30)', rowBackgroundImage: '', labelShadowColor: '', cursor: 'pointer' },
    selectStyle: { labelColor: 'rgb(204,231,255)', font: '', background: 'rgba(0,106,255,0.70)', rowBackgroundImage: '', labelShadowColor: '', cursor: 'pointer' },
    disabledStyle: { labelColor: 'rgba(130,138,161,0.38)', font: '', background: 'rgba(184,203,255,0.05)', rowBackgroundImage: '', labelShadowColor: '', cursor: 'not-allowed', triggerEvent: false },
    columnLineStyle: { width: tree ? 0.8 : 0, color: 'rgba(145,175,255,0.30)', cap: 'butt', pattern: [] },
    rowLineStyle: { width: tree ? 0.8 : 0, color: 'rgba(145,175,255,0.30)', cap: 'butt', pattern: [], headBottomLineWidth: 0, headBottomLineColor: 'rgba(255,240,240,0.00)' },
    borderStyle: { width: 0, color: '#ffffff', pattern: [], dashOffset: 0, cap: 'butt', join: 'round', cornerRadius: 0 },
    columnIconStyle: { icon: '', iconBlend: '', width: 12, height: 12, rightGap: 6, offsetX: 0, offsetY: 0 },
    sortIconStyle: { icon: 'drawing.sort', ascIcon: 'drawing.sortAsc', descIcon: 'drawing.sortDesc', width: 16, height: 16, offsetX: 0, offsetY: 0, triggerByIcon: true, color: 'rgba(255,255,255,0.65)', activeColor: '#5bb5f9' },
    filterIconStyle: { icon: 'drawing.filter', activeIcon: 'drawing.filterActive', width: 16, height: 16, offsetX: 0, offsetY: 0, triggerByIcon: true, color: 'rgba(255,255,255,0.6)', activeColor: '#5bb5f9' },
    expandIconStyle: { expandIcon: 'drawing.triangle', loadingIcon: 'drawing.loading', width: 8, height: 8, rightGap: 6, offsetX: 0, offsetY: 0, expandRotation: 3.14159, collapseRotation: 1.5708, triggerByIcon: true },
    rowDragStyle: { cursor: 'move', draggingRowOpacity: 0.5, dropLineColor: 'rgba(0,106,255,0.70)', rowDraggable: false, droppable: false, isDraggable: '', isDroppable: '', cellIconStyle: { icon: 'drawing.rowDragger', width: 16, height: 16 } },
    tagGroupStyle: { colors: ['rgb(105,193,242)', 'rgb(66,117,255)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(104,212,143)', 'rgb(166,150,255)'], padding: [2, 4, 2, 4], hGap: 4, vGap: 4, cornerRadius: [3] },
    emptyStyle: { image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0, label: '' },
    scrollbarStyle: { scrollbarColor: 'rgba(91,181,249,0.2)', scrollbarGap: 0, scrollbarWidth: 4, scrollbarWidthAbsolute: false, scrollbarInteractiveSize: 6, scrollSpeed: 1, padding: [0, 0, 0, 0], scrollable: true, pannable: true, autoHideScrollbar: false, momentumScroll: true, stopPropagation: false, resetWhenClear: false },
    loadingStyle: createLoadingStyle(),
    transition: { enabled: false, duration: 500, frames: 0, easing: '' },
    toolTipEnabled: true,
    toolTip: '',
    toolTipImage: '',
    toolTipFormatterCode: '',
    toolTipSizeCode: '',
    toolTipAttrCode: '',
    isVisible: '',
    isDisabled: '',
    isSelectable: '',
    getRowHeight: '',
    spanFunc: '',
    drawRowBackground: '',
    drawBottomPainter: '',
    drawTopPainter: '',
    handleEvent: '',
  }
  return base
}

function mergeStyle(base: TableRecord, raw: unknown): TableRecord { return { ...base, ...asRecord(raw) } }

export function resolveTableConfig(widgetConfig: Record<string, any> | undefined, treeTable = false): TableConfig {
  const wc = asRecord(widgetConfig)
  const key = treeTable ? 'treeTableConfig' : 'tableConfig'
  const raw = wc[key] && typeof wc[key] === 'object' ? asRecord(wc[key]) : wc
  const base = createDefaultTableConfig(treeTable)
  const out: TableConfig = {
    ...base,
    indent: Math.max(0, num(raw.indent ?? wc.treeIndent, base.indent)),
    headVisible: bool(raw.headVisible ?? wc.showHeader, base.headVisible),
    headRowHeight: Math.max(12, num(raw.headRowHeight ?? wc.headRowHeight, base.headRowHeight)),
    headLineHeight: Math.max(8, num(raw.headLineHeight, base.headLineHeight)),
    headBackground: str(raw.headBackground ?? wc.tableHeaderColor, base.headBackground),
    headBackgroundImage: str(raw.headBackgroundImage, base.headBackgroundImage),
    headCellBackgroundImage: str(raw.headCellBackgroundImage, base.headCellBackgroundImage),
    sortUnique: bool(raw.sortUnique, base.sortUnique),
    columnMovable: bool(raw.columnMovable, base.columnMovable),
    headOrientation: str(raw.headOrientation ?? wc.headOrientation, base.headOrientation) === 'left' ? 'left' : 'top',
    columnResizable: bool(raw.columnResizable ?? wc.columnResizable, base.columnResizable),
    columnResizeInteractiveSize: num(raw.columnResizeInteractiveSize, base.columnResizeInteractiveSize),
    columnResizeLineWidth: num(raw.columnResizeLineWidth, base.columnResizeLineWidth),
    columnResizeLineColor: str(raw.columnResizeLineColor, base.columnResizeLineColor),
    rowHeight: Math.max(8, num(raw.rowHeight ?? wc.rowHeight, base.rowHeight)),
    rowTextLineHeight: num(raw.rowTextLineHeight, base.rowTextLineHeight),
    rowBackgroundByLevel: bool(raw.rowBackgroundByLevel, base.rowBackgroundByLevel),
    bodyBackground: str(raw.bodyBackground ?? wc.bodyBgColor, base.bodyBackground),
    rowBackgroundImage: str(raw.rowBackgroundImage, base.rowBackgroundImage),
    cellBackgroundImage: str(raw.cellBackgroundImage, base.cellBackgroundImage),
    fixedShadowColor: str(raw.fixedShadowColor, base.fixedShadowColor),
    fixedShadowBlur: num(raw.fixedShadowBlur, base.fixedShadowBlur),
    cellPadding: spacing(raw.cellPadding ?? wc.cellPadding, base.cellPadding),
    rowBackgroundPattern: arr(raw.rowBackgroundPattern, base.rowBackgroundPattern).map((v) => (v === null || v === undefined ? '' : String(v))),
    rowClipRadius: Math.max(0, num(raw.rowClipRadius, base.rowClipRadius)),
    columnModelUseTheme: bool(raw.columnModelUseTheme, base.columnModelUseTheme),
    loading: bool(raw.loading ?? raw.l, base.loading),
    loadingStyle: createLoadingStyle(raw.loadingStyle, base.loadingStyle),
    transition: mergeStyle(base.transition, raw.transition),
    scrollbarStyle: mergeStyle(base.scrollbarStyle, raw.scrollbarStyle),
    emptyStyle: mergeStyle(base.emptyStyle, raw.emptyStyle),
    checkMode: parseCheckMode(raw.checkMode ?? wc.showCheckbox, treeTable),
    columnHoverable: bool(raw.columnHoverable, base.columnHoverable),
    clearWhenHitBlank: bool(raw.clearWhenHitBlank, base.clearWhenHitBlank),
    checkIconStyle: mergeStyle(base.checkIconStyle, raw.checkIconStyle),
    labelStyle: mergeStyle(base.labelStyle, raw.labelStyle),
    rowBackgroundStyle: mergeStyle(base.rowBackgroundStyle, raw.rowBackgroundStyle),
    headFilterRowStyle: mergeStyle(base.headFilterRowStyle, raw.headFilterRowStyle),
    focusStyle: mergeStyle(base.focusStyle, raw.focusStyle ?? wc.focusStyle),
    visualMap: (() => {
      const vm = asRecord(raw.visualMap ?? wc.visualMap)
      return {
        ...base.visualMap,
        ...vm,
        colorStops: Array.isArray(vm.colorStops) ? vm.colorStops.map((v: unknown) => String(v ?? '')) : [...(base.visualMap.colorStops as string[] ?? [])],
      }
    })(),
    hoverStyle: mergeStyle(base.hoverStyle, raw.hoverStyle),
    selectStyle: mergeStyle(base.selectStyle, raw.selectStyle),
    disabledStyle: mergeStyle(base.disabledStyle, raw.disabledStyle),
    columnLineStyle: mergeStyle(base.columnLineStyle, raw.columnLineStyle),
    rowLineStyle: mergeStyle(base.rowLineStyle, raw.rowLineStyle),
    borderStyle: mergeStyle(base.borderStyle, raw.borderStyle),
    columnIconStyle: mergeStyle(base.columnIconStyle, raw.columnIconStyle),
    sortIconStyle: mergeStyle(base.sortIconStyle, raw.sortIconStyle),
    filterIconStyle: mergeStyle(base.filterIconStyle, raw.filterIconStyle),
    expandIconStyle: mergeStyle(base.expandIconStyle, raw.expandIconStyle),
    rowDragStyle: (() => {
      const merged = mergeStyle(base.rowDragStyle, raw.rowDragStyle)
      merged.cellIconStyle = mergeStyle(asRecord(base.rowDragStyle.cellIconStyle), asRecord(raw.rowDragStyle).cellIconStyle)
      return merged
    })(),
    tagGroupStyle: mergeStyle(base.tagGroupStyle, raw.tagGroupStyle),
    toolTipEnabled: bool(raw.toolTipEnabled ?? raw.te, base.toolTipEnabled),
    toolTip: str(raw.toolTip ?? raw.toolTipFormatter, base.toolTip),
    toolTipImage: str(raw.toolTipImage, base.toolTipImage),
    toolTipFormatterCode: str(raw.toolTipFormatterCode ?? raw.getToolTipFormatter, base.toolTipFormatterCode),
    toolTipSizeCode: str(raw.toolTipSizeCode ?? raw.getToolTipSize, base.toolTipSizeCode),
    toolTipAttrCode: str(raw.toolTipAttrCode ?? raw.getToolTipAttr, base.toolTipAttrCode),
    isVisible: str(raw.isVisible, base.isVisible),
    isDisabled: str(raw.isDisabled, base.isDisabled),
    isSelectable: str(raw.isSelectable, base.isSelectable),
    getRowHeight: str(raw.getRowHeight, base.getRowHeight),
    spanFunc: str(raw.spanFunc, base.spanFunc),
    drawRowBackground: str(raw.drawRowBackground, base.drawRowBackground),
    drawBottomPainter: str(raw.drawBottomPainter, base.drawBottomPainter),
    drawTopPainter: str(raw.drawTopPainter, base.drawTopPainter),
    handleEvent: str(raw.handleEvent, base.handleEvent),
  }
  if (Array.isArray(raw.columns)) (out as any).columns = raw.columns
  if (Array.isArray(raw.rows)) (out as any).rows = raw.rows
  const rawLabel = asRecord(raw.labelStyle)
  if (rawLabel.lineHeight === undefined) out.labelStyle = { ...out.labelStyle, lineHeight: out.rowTextLineHeight }
  if (rawLabel.headLineHeight === undefined) out.labelStyle = { ...out.labelStyle, headLineHeight: out.headLineHeight }
  return out
}

export function tableLabelStyle(config: TableConfig, node: Node2D, state: 'head' | 'normal' | 'hover' | 'select' | 'disabled') {
  const label = config.labelStyle
  const style = state === 'hover' ? config.hoverStyle : state === 'select' ? config.selectStyle : state === 'disabled' ? config.disabledStyle : {}
  const fallbackColor = state === 'head'
    ? str(label.headLabelColor, 'rgb(164,190,222)')
    : state === 'normal'
      ? str(label.color, str(node.textColor, 'rgb(99,164,255)'))
      : str(style.labelColor, str(label.color, str(node.textColor, 'rgb(99,164,255)')))
  const font = state === 'head' ? str(label.headLabelFont, str(label.font, '14px arial, sans-serif')) : str(label.font, '14px arial, sans-serif')
  const m = /(\d+(?:\.\d+)?)px/.exec(font)
  return {
    color: state === 'head' || state === 'normal' ? fallbackColor : str(style.labelColor, fallbackColor),
    fontSize: m ? Number(m[1]) : Math.max(10, Number(node.fontSize) || 14),
    font,
    align: state === 'head' ? str(label.headAlign, str(label.align, node.textAlign ?? 'left')) : str(label.align, node.textAlign ?? 'left'),
    background: state === 'head' ? config.headBackground : str(style.background, ''),
  }
}
