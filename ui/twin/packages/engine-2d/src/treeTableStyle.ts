import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

import { callListFunction, LIST_DEFAULT_CHECK_ICON, LIST_DEFAULT_UNCHECK_ICON, resolveVisualMapColor } from './listStyle'
import { resolveTableConfig, type TableConfig, type TableRecord } from './tableStyle'
import { buildNestedTableColumns, flattenTableColumns } from './tableCompat'

export const TREE_TABLE_DEFAULT_CHECK_ICON = LIST_DEFAULT_CHECK_ICON
export const TREE_TABLE_DEFAULT_UNCHECK_ICON = LIST_DEFAULT_UNCHECK_ICON
export const TREE_TABLE_DEFAULT_HALF_ICON = 'drawing.halfCheck'

export const DEFAULT_TREE_TABLE_COLUMNS: Array<Partial<TreeTableColumn>> = [
  { key: 'name', name: 'name', displayName: '名称', group: '', width: 0.34, align: 'left', headAlign: 'left', visible: true, isTreeColumn: true },
  { key: 'status', name: 'status', displayName: '状态', group: '运行指标', width: 0.33, align: 'left', headAlign: 'left', visible: true },
  { key: 'power', name: 'power', displayName: '功耗', group: '运行指标', width: 0.33, align: 'right', headAlign: 'center', visible: true },
]

export const DEFAULT_TREE_TABLE_ROWS: Array<Record<string, any>> = [
  {
    displayName: 'A栋机电系统',
    cells: ['A栋机电系统', '正常', '420 kW'],
    values: { name: 'A栋机电系统', status: '正常', power: '420 kW' },
    expand: true,
    children: [
      { displayName: '1# 离心冷机', cells: ['1# 离心冷机', '运行', '185 kW'], values: { name: '1# 离心冷机', status: '运行', power: '185 kW' } },
      { displayName: '2# 循环水泵', cells: ['2# 循环水泵', '待机', '24 kW'], values: { name: '2# 循环水泵', status: '待机', power: '24 kW' } },
    ],
  },
]

export type TreeTableRenderType = '' | 'index' | 'check' | 'image' | 'dragger' | 'tag' | 'button'
export type TreeTableAlign = 'left' | 'center' | 'right'

export interface TreeTableColumn {
  key: string
  name: string
  displayName: string
  group: string
  width?: number | string
  visible: boolean
  align: TreeTableAlign
  headAlign: TreeTableAlign
  renderType: TreeTableRenderType
  renderImage: string
  imageStretch: string
  canSelectAll: boolean
  indexNumDigits?: number
  sortable: boolean
  sortByRawValue: boolean
  sortOrder: '' | 'asc' | 'desc'
  sortOrders: Array<'' | 'asc' | 'desc'>
  sortFunc: string
  filter: '' | 'category' | 'custom'
  filterFunc: string
  headFilterRowEnabled: boolean
  headFilterRowIcon: string
  editable: boolean
  editorClass: string
  editorOption: unknown
  editorTrigger: 'doubleClick' | 'click' | 'none'
  formatter: string
  getFormatter: string
  getLabelColor: string
  getLabelFont: string
  isEditable: string
  drawCell: string
  drawHeadCell: string
  labelColor: string
  labelFont: string
  lineHeight: number
  alignMode: TreeTableAlign
  textOverflow: string
  textDecoration: string
  labelShadowColor: string
  labelShadowBlur: number
  labelShadowOffsetX: number
  labelShadowOffsetY: number
  headLabelColor: string
  headLabelFont: string
  headLineHeight: number
  headTextOverflow: string
  headLabelShadowColor: string
  headCellBackgroundImage: string
  cellBackgroundImage: string
  backgroundImage: string
  padding: [number, number, number, number]
  fixed: '' | 'left' | 'right'
  iconBlend: string
  colSpan: number
  minWidth?: number
  maxWidth?: number
  ignoreColumnLine: boolean
  ignoreRowLine: boolean
  canSelectAllHeader: boolean
  isTreeColumn: boolean
  valueType: string
  buttonStyle: TableRecord
  [key: string]: unknown
}

export interface TreeTableRowData {
  key: string
  id: string
  tag: string
  name: string
  displayName: string
  cells: unknown[]
  rawCells?: unknown[]
  values: Record<string, unknown>
  children: TreeTableRowData[]
  parentKey: string
  level: number
  expand: boolean
  lazy: boolean
  loading: boolean
  visible: boolean
  disabled: boolean
  selected?: boolean
  checked?: boolean
  checkState?: '' | 'checked' | 'unchecked' | 'indeterminate'
  span?: [number, number]
  toolTip: string
  icon: string
  iconBlend: string
  rowIcon: string
  rowBackgroundImage: string
  rowBackground: string
  badges: any[]
  [key: string]: unknown
}

export interface TreeTableFlatRow {
  row: TreeTableRowData
  key: string
  depth: number
  index: number
  parentKey: string
  hasChildren: boolean
  expanded: boolean
  visible: boolean
  disabled: boolean
  selected: boolean
  selectable: boolean
  checkState: 'checked' | 'unchecked' | 'indeterminate'
  cells: unknown[]
}

export interface TreeTableResolvedCell {
  column: TreeTableColumn
  columnIndex: number
  x: number
  y: number
  width: number
  height: number
  rawValue: unknown
  text: string
  align: TreeTableAlign
  labelColor: string
  labelFont: TreeTableFont
  lineHeight: number
  textOverflow: string
  textDecoration: string
  shadowColor: string
  shadowBlur: number
  shadowOffsetX: number
  shadowOffsetY: number
  background: string
  backgroundImage: string
  renderType: TreeTableRenderType
  renderImage: string
  tags: string[]
  buttons: TreeTableCellButton[]
  checkState: 'checked' | 'unchecked' | 'indeterminate'
  checkVisible: boolean
}

export interface TreeTableCellButton {
  label: string
  icon?: string
  background?: string
  labelColor?: string
  width?: number
  height?: number
  disabled?: boolean
  [key: string]: unknown
}

export interface TreeTableResolvedHeadCell {
  column?: TreeTableColumn
  columns: TreeTableColumn[]
  group: string
  x: number
  y: number
  width: number
  height: number
  text: string
  align: TreeTableAlign
  labelColor: string
  labelFont: TreeTableFont
  lineHeight: number
  textOverflow: string
  shadowColor: string
  background: string
  backgroundImage: string
  sortable: boolean
  sortRect: { x: number; y: number; width: number; height: number } | null
  filterRect: { x: number; y: number; width: number; height: number } | null
  checkRect: { x: number; y: number; width: number; height: number } | null
  checkState: 'checked' | 'unchecked' | 'indeterminate'
}

export interface TreeTableResolvedRow {
  flat: TreeTableFlatRow
  row: TreeTableRowData
  key: string
  index: number
  depth: number
  level: number
  rect: { x: number; y: number; width: number; height: number }
  height: number
  background: string
  backgroundImage: string
  rowClipRadius: number
  labelColor: string
  hovered: boolean
  selected: boolean
  disabled: boolean
  checkState: 'checked' | 'unchecked' | 'indeterminate'
  cells: TreeTableResolvedCell[]
  expandRect: { x: number; y: number; width: number; height: number } | null
  checkRect: { x: number; y: number; width: number; height: number } | null
  iconRect: { x: number; y: number; width: number; height: number } | null
  linkLines: Array<{ points: number[]; stroke: string; strokeWidth: number; cap: string; dash?: number[] }>
  hasChildren: boolean
  expanded: boolean
  loading: boolean
}

export interface TreeTableFont extends Record<string, unknown> {
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold' | '400' | '700'
  fontStyle: 'normal' | 'italic'
}

export interface TreeTableResolvedLayout {
  config: TableConfig
  columns: TreeTableColumn[]
  rows: TreeTableRowData[]
  flatRows: TreeTableFlatRow[]
  visibleRows: TreeTableResolvedRow[]
  headCells: TreeTableResolvedHeadCell[]
  headHeight: number
  filterHeight: number
  bodyTop: number
  bodyLeft: number
  contentWidth: number
  contentHeight: number
  viewportWidth: number
  viewportHeight: number
  scrollbarWidth: number
  scrollbarVisible: boolean
  scrollbarVertical: boolean
  scrollbarHorizontal: boolean
  scrollLeft: number
  scrollTop: number
  headOrientation: 'top' | 'left'
  headOnLeft: boolean
  columnWidths: number[]
  view: { width: number; height: number; id: string; name: string }
}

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

export function parseTreeTableFont(raw: unknown, fallback = '14px arial, sans-serif'): TreeTableFont {
  const value = (str(raw, fallback) || fallback).trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(value)
  return {
    fontFamily: match ? match[2]!.trim() : value.replace(/^\d+(?:\.\d+)?(?:px)?\s*/, '') || 'arial, sans-serif',
    fontSize: match ? Number(match[1]) || 14 : 14,
    fontWeight: /\bbold\b|\b700\b/i.test(value) ? 'bold' : 'normal',
    fontStyle: /\bitalic\b|\boblique\b/i.test(value) ? 'italic' : 'normal',
  }
}

function normalizeAlign(value: unknown, fallback: TreeTableAlign = 'left'): TreeTableAlign {
  return value === 'center' || value === 'right' ? value : value === 'left' ? 'left' : fallback
}

function normalizeRenderType(value: unknown): TreeTableRenderType {
  return ['index', 'check', 'image', 'dragger', 'tag', 'button'].includes(String(value ?? '')) ? (String(value) as TreeTableRenderType) : ''
}

function parseColumnSource(node: Node2D, config: TableConfig): Array<{ raw: unknown; index: number }> {
  const fromConfig = Array.isArray(config.columns) ? flattenTableColumns(config.columns) : []
  const legacy = Array.isArray(node.tableColumns) ? node.tableColumns : []
  if (fromConfig.length > 0) return fromConfig.map((raw, index) => ({ raw, index }))
  if (legacy.length > 0) return legacy.map((raw, index) => ({ raw, index }))
  return DEFAULT_TREE_TABLE_COLUMNS.map((col, index) => ({ raw: { ...col, displayName: col.displayName }, index }))
}

export function normalizeTreeTableColumns(node: Node2D, config: TableConfig, locale = 'zh-CN'): TreeTableColumn[] {
  const en = locale === 'en-US'
  const sources = parseColumnSource(node, config)
  const legacy = Array.isArray(node.tableColumns) ? node.tableColumns : []
  const columns = sources.map(({ raw, index }) => {
    const rec = asRecord(raw)
    const rawLegacy = typeof legacy[index] === 'string' ? legacy[index] as string : ''
    const slash = rawLegacy.indexOf('/')
    const legacyGroup = slash > 0 ? rawLegacy.slice(0, slash) : ''
    const legacyLabel = slash > 0 ? rawLegacy.slice(slash + 1) : rawLegacy
    const defaultCol = DEFAULT_TREE_TABLE_COLUMNS[index]
    const fallbackName = defaultCol?.name ?? `col_${index + 1}`
    const fallbackLabel = defaultCol ? (en && defaultCol.displayName === '名称' ? 'Name' : en && defaultCol.displayName === '状态' ? 'Status' : en && defaultCol.displayName === '功耗' ? 'Power' : defaultCol.displayName) : `${en ? 'Column' : '列'} ${index + 1}`
    const name = str(rec.name ?? rec.key ?? rec.property ?? rec.dataField, fallbackName)
    const displayName = str(rec.displayName ?? rec.label ?? rec.title, rawLegacy ? legacyLabel : fallbackLabel)
    const group = str(rec.group ?? rec.parentLabel, legacyGroup)
    const labelStyle = { ...asRecord(config.labelStyle), ...asRecord(rec.labelStyle) }
    const buttonStyle = asRecord(rec.buttonStyle)
    const width = rec.width !== undefined ? (rec.width as number | string) : undefined
    const renderType = normalizeRenderType(rec.renderType)
    const column: TreeTableColumn = {
      ...rec,
      key: `${name || displayName || 'col'}-${index}`,
      name,
      displayName,
      group,
      width,
      visible: rec.visible === undefined ? true : bool(rec.visible, true),
      align: normalizeAlign(rec.align ?? rec.alignMode, defaultCol?.align ?? 'left'),
      headAlign: normalizeAlign(rec.headAlign ?? rec.align, defaultCol?.headAlign ?? 'left'),
      renderType,
      renderImage: str(rec.renderImage ?? rec.image, ''),
      imageStretch: str(rec.imageStretch, 'fill'),
      canSelectAll: rec.canSelectAll === undefined ? true : bool(rec.canSelectAll, true),
      indexNumDigits: rec.indexNumDigits === undefined ? undefined : num(rec.indexNumDigits, 0),
      sortable: bool(rec.sortable, false),
      sortByRawValue: bool(rec.sortByRawValue, false),
      sortOrder: ['asc', 'desc'].includes(String(rec.sortOrder ?? '')) ? (rec.sortOrder as 'asc' | 'desc') : '',
      sortOrders: Array.isArray(rec.sortOrders) ? rec.sortOrders as Array<'' | 'asc' | 'desc'> : ['', 'asc', 'desc'],
      sortFunc: str(rec.sortFunc, ''),
      filter: ['category', 'custom'].includes(String(rec.filter ?? '')) ? rec.filter as 'category' | 'custom' : '',
      filterFunc: str(rec.filterFunc, ''),
      headFilterRowEnabled: rec.headFilterRowEnabled === undefined ? true : bool(rec.headFilterRowEnabled, true),
      headFilterRowIcon: str(rec.headFilterRowIcon, ''),
      editable: bool(rec.editable, false),
      editorClass: str(rec.editorClass, ''),
      editorOption: rec.editorOption ?? '',
      editorTrigger: ['doubleClick', 'click', 'none'].includes(String(rec.editorTrigger ?? '')) ? rec.editorTrigger as 'doubleClick' | 'click' | 'none' : 'doubleClick',
      formatter: str(rec.formatter, ''),
      getFormatter: str(rec.getFormatter, ''),
      getLabelColor: str(rec.getLabelColor, ''),
      getLabelFont: str(rec.getLabelFont, ''),
      isEditable: str(rec.isEditable, ''),
      drawCell: str(rec.drawCell, ''),
      drawHeadCell: str(rec.drawHeadCell, ''),
      labelColor: str(rec.labelColor ?? labelStyle.color, ''),
      labelFont: str(rec.labelFont ?? labelStyle.font, ''),
      lineHeight: num(rec.lineHeight ?? labelStyle.lineHeight, 20),
      alignMode: normalizeAlign(rec.align ?? rec.alignMode, defaultCol?.align ?? 'left'),
      textOverflow: str(rec.textOverflow ?? labelStyle.textOverflow, 'clip'),
      textDecoration: str(rec.textDecoration ?? labelStyle.textDecoration, ''),
      labelShadowColor: str(rec.labelShadowColor ?? labelStyle.shadowColor, ''),
      labelShadowBlur: num(rec.labelShadowBlur ?? labelStyle.shadowBlur, 0),
      labelShadowOffsetX: num(rec.labelShadowOffsetX ?? labelStyle.shadowOffsetX, 0),
      labelShadowOffsetY: num(rec.labelShadowOffsetY ?? labelStyle.shadowOffsetY, 0),
      headLabelColor: str(rec.headLabelColor ?? labelStyle.headLabelColor, ''),
      headLabelFont: str(rec.headLabelFont ?? labelStyle.headLabelFont, ''),
      headLineHeight: num(rec.headLineHeight ?? labelStyle.headLineHeight, 20),
      headTextOverflow: str(rec.headTextOverflow ?? labelStyle.headTextOverflow, 'clip'),
      headLabelShadowColor: str(rec.headLabelShadowColor ?? labelStyle.headLabelShadowColor, ''),
      headCellBackgroundImage: str(rec.headCellBackgroundImage, ''),
      cellBackgroundImage: str(rec.cellBackgroundImage ?? rec.backgroundImage, ''),
      backgroundImage: str(rec.backgroundImage, ''),
      padding: (() => {
        const p = rec.padding
        if (Array.isArray(p)) {
          const n = p.map((v) => num(v, 0))
          if (n.length === 1) return [n[0]!, n[0]!, n[0]!, n[0]!] as [number, number, number, number]
          if (n.length === 2) return [n[0]!, n[1]!, n[0]!, n[1]!] as [number, number, number, number]
          return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0] as [number, number, number, number]
        }
        if (typeof p === 'number') return [p, p, p, p] as [number, number, number, number]
        return config.cellPadding
      })(),
      fixed: rec.fixed === 'left' || rec.fixed === 'right' ? rec.fixed : '',
      iconBlend: str(rec.iconBlend, ''),
      colSpan: Math.max(1, Math.round(num(rec.colSpan, 1))),
      minWidth: rec.minWidth === undefined ? undefined : num(rec.minWidth, 0),
      maxWidth: rec.maxWidth === undefined ? undefined : num(rec.maxWidth, 0),
      ignoreColumnLine: bool(rec.ignoreColumnLine, false),
      ignoreRowLine: bool(rec.ignoreRowLine, false),
      canSelectAllHeader: rec.canSelectAll === undefined ? true : bool(rec.canSelectAll, true),
      isTreeColumn: bool(rec.isTreeColumn ?? rec.treeColumn, index === 0),
      valueType: str(rec.valueType, 'string'),
      buttonStyle,
    }
    return column
  })
  const hasTreeColumn = columns.some((c) => c.isTreeColumn)
  if (!hasTreeColumn && columns[0]) columns[0]!.isTreeColumn = true
  return columns.map((c, idx) => ({ ...c, isTreeColumn: hasTreeColumn ? c.isTreeColumn : idx === 0 }))
}

function defaultColumns(locale = 'zh-CN'): TreeTableColumn[] {
  const en = locale === 'en-US'
  return DEFAULT_TREE_TABLE_COLUMNS.map((col, idx) => ({
    ...col,
    key: `${col.name ?? `col_${idx}`}-${idx}`,
    name: col.name ?? `col_${idx}`,
    displayName: en ? (idx === 0 ? 'Name' : idx === 1 ? 'Status' : 'Power') : (col.displayName ?? `Column ${idx + 1}`),
    group: en && col.group ? 'Metrics' : (col.group ?? ''),
    visible: true,
    align: col.align ?? 'left',
    headAlign: col.headAlign ?? 'left',
    renderType: '' as TreeTableRenderType,
    renderImage: '',
    imageStretch: 'fill',
    canSelectAll: true,
    sortable: false,
    sortByRawValue: false,
    sortOrder: '' as const,
    sortOrders: ['', 'asc', 'desc'] as const,
    sortFunc: '',
    filter: '' as const,
    filterFunc: '',
    headFilterRowEnabled: true,
    headFilterRowIcon: '',
    editable: false,
    editorClass: '',
    editorOption: '',
    editorTrigger: 'doubleClick' as const,
    formatter: '',
    getFormatter: '',
    getLabelColor: '',
    getLabelFont: '',
    isEditable: '',
    drawCell: '',
    drawHeadCell: '',
    labelColor: '',
    labelFont: '',
    lineHeight: 20,
    alignMode: col.align ?? 'left',
    textOverflow: 'clip',
    textDecoration: '',
    labelShadowColor: '',
    labelShadowBlur: 0,
    labelShadowOffsetX: 0,
    labelShadowOffsetY: 0,
    headLabelColor: '',
    headLabelFont: '',
    headLineHeight: 20,
    headTextOverflow: 'clip',
    headLabelShadowColor: '',
    headCellBackgroundImage: '',
    cellBackgroundImage: '',
    backgroundImage: '',
    padding: [0, 2, 0, 2] as [number, number, number, number],
    fixed: '' as const,
    iconBlend: '',
    colSpan: 1,
    ignoreColumnLine: false,
    ignoreRowLine: false,
    canSelectAllHeader: true,
    isTreeColumn: idx === 0,
    valueType: 'string',
    buttonStyle: {},
  })) as TreeTableColumn[]
}

export function createDefaultTreeTableColumns(locale = 'zh-CN'): TreeTableColumn[] {
  return defaultColumns(locale)
}

export function createDefaultTreeTableRows(locale = 'zh-CN'): TreeTableRowData[] {
  const en = locale === 'en-US'
  const raw = en
    ? [
        {
          displayName: 'Building A MEP',
          cells: ['Building A MEP', 'Normal', '420 kW'],
          values: { name: 'Building A MEP', status: 'Normal', power: '420 kW' },
          expand: true,
          children: [
            { displayName: 'Chiller 1#', cells: ['Chiller 1#', 'Running', '185 kW'], values: { name: 'Chiller 1#', status: 'Running', power: '185 kW' } },
            { displayName: 'Pump 2#', cells: ['Pump 2#', 'Standby', '24 kW'], values: { name: 'Pump 2#', status: 'Standby', power: '24 kW' } },
          ],
        },
      ]
    : DEFAULT_TREE_TABLE_ROWS
  return normalizeTreeTableRows(raw, defaultColumns(locale), locale)
}

function deriveCellValue(rawRow: TableRecord, col: TreeTableColumn, index: number): unknown {
  const rawCells = Array.isArray(rawRow.cells) ? rawRow.cells : Array.isArray(rawRow) ? rawRow : null
  const values = asRecord(rawRow.values)
  const data = asRecord(rawRow.data)
  const attrs = asRecord(rawRow.attributes ?? rawRow.attrs)
  const candidates = [col.name, col.key, col.displayName]
  for (const k of candidates) {
    if (k && values[k] !== undefined) return values[k]
    if (k && data[k] !== undefined) return data[k]
    if (k && attrs[k] !== undefined) return attrs[k]
    if (k && rawRow[k] !== undefined && !Array.isArray(rawRow[k])) return rawRow[k]
  }
  if (rawCells && rawCells[index] !== undefined) return rawCells[index]
  if (index === 0) return rawRow.displayName ?? rawRow.label ?? rawRow.name ?? rawRow.title ?? ''
  return rawRow[`col_${index}`] ?? ''
}

export function normalizeTreeTableRows(
  rawRows: unknown,
  columns: TreeTableColumn[],
  locale = 'zh-CN',
): TreeTableRowData[] {
  if (!Array.isArray(rawRows)) return createDefaultTreeTableRows(locale)
  const result: TreeTableRowData[] = []
  rawRows.forEach((entry, index) => {
    const rec: TableRecord = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? (entry as TableRecord)
      : Array.isArray(entry)
        ? { cells: entry }
        : { cells: [entry], displayName: entry === undefined || entry === null ? '' : String(entry) }
    const rawChildren = Array.isArray(rec.children) ? rec.children : Array.isArray(rec.nodes) ? rec.nodes : []
    const name = str(rec.name ?? rec.displayName ?? rec.label ?? rec.title, '')
    const displayName = str(rec.displayName ?? rec.label ?? rec.title ?? rec.name, Array.isArray(rec.cells) ? String(rec.cells[0] ?? '') : `Row ${index + 1}`)
    const key = str(rec.tag ?? rec.id ?? rec.key ?? rec.name, displayName || name || `row_${index}`)
    const cells = columns.map((col, ci) => deriveCellValue(rec, col, ci))
    const values: Record<string, unknown> = { ...(asRecord(rec.values)), ...(asRecord(rec.data)), ...(asRecord(rec.attributes)), ...rec }
    columns.forEach((col, ci) => { if (values[col.name] === undefined) values[col.name] = cells[ci] })
    const checkStateRaw = rec.checkState
    const checkState = checkStateRaw === 'checked' || checkStateRaw === 'unchecked' || checkStateRaw === 'indeterminate'
      ? checkStateRaw
      : rec.checked === true
        ? 'checked'
        : rec.checked === false
          ? 'unchecked'
          : ''
    const levelRaw = rec.level
    const level = levelRaw === undefined || levelRaw === null || levelRaw === ''
      ? 0
      : Math.max(0, Math.floor(num(levelRaw, 0)))
    const row: TreeTableRowData = {
      ...rec,
      key,
      id: str(rec.id, key),
      tag: str(rec.tag, key),
      name: name || displayName,
      displayName,
      rawCells: Array.isArray(rec.cells) ? [...rec.cells] : undefined,
      cells,
      values,
      children: [],
      parentKey: str(rec.parentKey ?? rec.parent, ''),
      level,
      expand: bool(rec.expand, false),
      lazy: bool(rec.lazy, false),
      loading: bool(rec.loading, false),
      visible: rec.visible === undefined ? true : bool(rec.visible, true),
      disabled: bool(rec.disabled, false),
      selected: rec.selected === undefined ? undefined : bool(rec.selected, false),
      checked: rec.checked === undefined ? undefined : bool(rec.checked, false),
      checkState,
      span: Array.isArray(rec.span) ? [Math.max(1, num(rec.span[0], 1)), Math.max(1, num(rec.span[1], 1))] : undefined,
      toolTip: str(rec.toolTip ?? rec.tooltip, ''),
      icon: str(rec.icon, ''),
      iconBlend: str(rec.iconBlend, ''),
      rowIcon: str(rec.rowIcon, ''),
      rowBackgroundImage: str(rec.rowBackgroundImage, ''),
      rowBackground: str(rec.rowBackground, ''),
      badges: Array.isArray(rec.badges) ? rec.badges : [],
    }
    if (rawChildren.length > 0) {
      row.children = normalizeTreeTableRows(rawChildren, columns, locale)
      row.children.forEach((child) => {
        child.parentKey = row.key
        child.level = row.level + 1
      })
    }
    result.push(row)
  })
  // Support legacy flat level/parent models by attaching flat children to synthetic parents is intentionally avoided;
  // resolveTreeTableLayout handles level/parent flattening directly.
  return result
}

export function parseTableBindingPayload(raw: unknown): {
  columns?: unknown
  rows?: unknown
  selectedOption?: string
} | null {
  const parseValue = (input: unknown): unknown => {
    if (typeof input !== 'string') return input
    const trimmed = input.trim()
    if (!trimmed || (trimmed[0] !== '[' && trimmed[0] !== '{')) return input
    try {
      return JSON.parse(trimmed) as unknown
    } catch {
      return input
    }
  }
  const value = parseValue(raw)
  if (Array.isArray(value)) return { rows: value }
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>
  const columnsRaw = obj.columnModel ?? obj.columns ?? (Array.isArray(obj.data) ? undefined : undefined)
  const rowsRaw = obj.dataModel ?? obj.rows ?? obj.data ?? obj.datas
  const selectedRaw = obj.selectedOption ?? obj.selected ?? obj.value
  let selectedOption: string | undefined
  if (typeof selectedRaw === 'string') selectedOption = selectedRaw
  else if (Array.isArray(selectedRaw)) selectedOption = selectedRaw.map((v) => String(v ?? '')).filter(Boolean).join(',')
  if (columnsRaw === undefined && rowsRaw === undefined && selectedOption === undefined) return null
  return {
    ...(columnsRaw !== undefined ? { columns: columnsRaw } : {}),
    ...(rowsRaw !== undefined ? { rows: rowsRaw } : {}),
    ...(selectedOption !== undefined ? { selectedOption } : {}),
  }
}

const TABLE_BINDING_COLUMN_DATA_KEYS = new Set(['name', 'displayName', 'label', 'title', 'key', 'field', 'group'])
const TABLE_BINDING_ROW_STYLE_KEYS = new Set([
  'visible', 'disabled', 'selected', 'checked', 'checkState', 'span', 'badges',
  'icon', 'iconBlend', 'rowIcon', 'rowBackgroundImage', 'rowBackground',
  'expand', 'lazy', 'loading',
])

function cloneBindingRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (Array.isArray(item)) out[key] = item.map((entry) => (entry && typeof entry === 'object' ? cloneBindingRecord(entry) : entry))
    else if (item && typeof item === 'object') out[key] = cloneBindingRecord(item)
    else out[key] = item
  }
  return out
}

export function mergeTableBindingColumns(
  rawColumns: unknown,
  staticColumns: unknown[] = [],
): unknown[] {
  let value = rawColumns
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed || (trimmed[0] !== '[' && trimmed[0] !== '{')) return []
    try {
      value = JSON.parse(trimmed) as unknown
    } catch {
      return []
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    value = obj.columnModel ?? obj.columns ?? obj.data
  }
  if (!Array.isArray(value)) return []
  const staticRaw = Array.isArray(staticColumns) ? staticColumns : []
  const hasNested = staticRaw.some((entry) => entry && typeof entry === 'object' && Array.isArray((entry as Record<string, unknown>).children) && ((entry as Record<string, unknown>).children as unknown[]).length > 0)
  const hasGroup = !hasNested && staticRaw.some((entry) => entry && typeof entry === 'object' && String((entry as Record<string, unknown>).group ?? '').trim())
  const staticTree = hasNested ? staticRaw.map((entry) => cloneBindingRecord(entry)) : hasGroup ? buildNestedTableColumns(staticRaw) : staticRaw.map((entry) => cloneBindingRecord(entry))
  const staticPool: Record<string, unknown>[] = []
  const collect = (nodes: unknown[]) => {
    for (const node of nodes) {
      if (!node || typeof node !== 'object' || Array.isArray(node)) continue
      const rec = node as Record<string, unknown>
      staticPool.push(rec)
      if (Array.isArray(rec.children)) collect(rec.children as unknown[])
    }
  }
  collect(staticTree)
  const template = staticPool[0]
  const used = new Set<Record<string, unknown>>()
  const identityKeys = ['name', 'key', 'field', 'displayName', 'label', 'title'] as const
  const matchStatic = (rec: Record<string, unknown> | null, text: string, siblings: unknown[]): Record<string, unknown> | undefined => {
    if (rec) {
      for (const key of identityKeys) {
        const candidate = rec[key]
        if (candidate === undefined || candidate === null || candidate === '') continue
        const found = staticPool.find((item) => !used.has(item) && String(item[key] ?? '') === String(candidate))
        if (found) return found
      }
    } else if (text) {
      const found = staticPool.find((item) => !used.has(item) && (String(item.displayName ?? '') === text || String(item.name ?? '') === text || String(item.key ?? '') === text))
      if (found) return found
    }
    for (let idx = 0; idx < siblings.length; idx += 1) {
      const sibling = siblings[idx]
      if (!sibling || typeof sibling !== 'object' || Array.isArray(sibling)) continue
      const recSibling = sibling as Record<string, unknown>
      if (!used.has(recSibling)) return recSibling
    }
    return undefined
  }
  const buildNodes = (entries: unknown[], siblings: unknown[]): Record<string, unknown>[] => {
    return entries.map((entry) => {
      const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : null
      const text = typeof entry === 'string' || typeof entry === 'number' ? String(entry) : ''
      const matched = matchStatic(rec, text, siblings)
      if (matched) used.add(matched)
      const templateBase: Record<string, unknown> = {}
      if (template && !matched) {
        for (const [key, item] of Object.entries(cloneBindingRecord(template))) {
          if (key === 'children' || TABLE_BINDING_COLUMN_DATA_KEYS.has(key)) continue
          templateBase[key] = item
        }
      }
      const out: Record<string, unknown> = matched ? cloneBindingRecord(matched) : templateBase
      if (rec) {
        for (const [key, item] of Object.entries(rec)) {
          if (!TABLE_BINDING_COLUMN_DATA_KEYS.has(key)) continue
          if (item === undefined) continue
          out[key] = item === null ? '' : key === 'children' ? item : item
        }
      } else if (text) {
        out.displayName = text
        if (!matched || !out.name) out.name = text
      }
      if (rec && Array.isArray(rec.children)) {
        const matchedChildren = matched && Array.isArray(matched.children) ? matched.children as unknown[] : []
        out.children = buildNodes(rec.children, matchedChildren.length ? matchedChildren : staticTree)
      } else if (matched && Array.isArray(matched.children)) {
        out.children = (matched.children as unknown[]).map((child) => cloneBindingRecord(child))
      } else {
        delete out.children
      }
      return out
    })
  }
  return buildNodes(value, staticTree)
}

export function mergeTableBindingRows(
  rawRows: unknown,
  columns: TreeTableColumn[],
  staticRows: unknown[] = [],
  locale = 'zh-CN',
  tree = false,
): TreeTableRowData[] {
  void tree
  let value = rawRows
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed || (trimmed[0] !== '[' && trimmed[0] !== '{')) return []
    try {
      value = JSON.parse(trimmed) as unknown
    } catch {
      return []
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    value = obj.dataModel ?? obj.rows ?? obj.data ?? obj.datas
  }
  if (!Array.isArray(value)) return []
  const staticRaw = Array.isArray(staticRows) ? staticRows : []
  const staticPool: Record<string, unknown>[] = []
  const collect = (nodes: unknown[]) => {
    for (const node of nodes) {
      if (!node || typeof node !== 'object' || Array.isArray(node)) continue
      const rec = node as Record<string, unknown>
      staticPool.push(rec)
      if (Array.isArray(rec.children)) collect(rec.children as unknown[])
    }
  }
  collect(staticRaw)
  const template = staticPool[0]
  const used = new Set<Record<string, unknown>>()
  const identityKeys = ['id', 'tag', 'key', 'name', 'displayName', 'label', 'title'] as const
  const matchStatic = (rec: Record<string, unknown> | null, text: string, siblings: unknown[]): Record<string, unknown> | undefined => {
    if (rec) {
      for (const key of identityKeys) {
        const candidate = rec[key]
        if (candidate === undefined || candidate === null || candidate === '') continue
        const found = staticPool.find((item) => !used.has(item) && String(item[key] ?? '') === String(candidate))
        if (found) return found
      }
    } else if (text) {
      const found = staticPool.find((item) => !used.has(item) && (String(item.displayName ?? '') === text || String(item.name ?? '') === text || String(item.tag ?? '') === text))
      if (found) return found
    }
    for (let idx = 0; idx < siblings.length; idx += 1) {
      const sibling = siblings[idx]
      if (!sibling || typeof sibling !== 'object' || Array.isArray(sibling)) continue
      const recSibling = sibling as Record<string, unknown>
      if (!used.has(recSibling)) return recSibling
    }
    return undefined
  }
  const copyStaticBase = (staticRow: Record<string, unknown> | undefined): Record<string, unknown> => {
    if (!staticRow) {
      const out: Record<string, unknown> = {}
      if (template) {
        for (const key of ['icon', 'iconBlend', 'rowIcon', 'rowBackgroundImage', 'rowBackground']) {
          if (template[key] !== undefined) out[key] = template[key]
        }
        if (Array.isArray(template.badges)) out.badges = template.badges.map((b) => (b && typeof b === 'object' ? cloneBindingRecord(b) : b))
      }
      return out
    }
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(staticRow)) {
      if (key === 'children' || TABLE_BINDING_ROW_STYLE_KEYS.has(key)) continue
      if (Array.isArray(item)) out[key] = item.map((v) => (v && typeof v === 'object' ? cloneBindingRecord(v) : v))
      else if (item && typeof item === 'object') out[key] = cloneBindingRecord(item)
      else out[key] = item
    }
    out._staticStyle = { ...staticRow }
    return out
  }
  const buildNodes = (entries: unknown[], siblings: unknown[]): Record<string, unknown>[] => {
    return entries.map((entry, entryIndex) => {
      const rawRec = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : null
      const text = typeof entry === 'string' || typeof entry === 'number' ? String(entry) : ''
      const rawCells = Array.isArray(entry) ? entry : null
      const rec = rawRec ?? (rawCells ? { cells: rawCells } : text ? { displayName: text } : null)
      const matched = matchStatic(rec ? (rawRec ?? null) : null, text, siblings)
      if (matched) used.add(matched)
      const out = copyStaticBase(matched)
      const staticStyle = out._staticStyle as Record<string, unknown> | undefined
      delete out._staticStyle
      if (staticStyle) {
        for (const key of ['visible', 'disabled', 'selected', 'checked', 'checkState', 'span', 'badges', 'icon', 'iconBlend', 'rowIcon', 'rowBackgroundImage', 'rowBackground', 'expand', 'lazy', 'loading']) {
          if (staticStyle[key] !== undefined) out[key] = key === 'badges' && Array.isArray(staticStyle[key])
            ? (staticStyle[key] as unknown[]).map((b) => (b && typeof b === 'object' ? cloneBindingRecord(b) : b))
            : staticStyle[key]
        }
      }
      if (rec) {
        const hasCells = Object.prototype.hasOwnProperty.call(rec, 'cells') || Array.isArray(rec)
        const hasValues = Object.prototype.hasOwnProperty.call(rec, 'values')
        const hasData = Object.prototype.hasOwnProperty.call(rec, 'data')
        const hasAttributes = Object.prototype.hasOwnProperty.call(rec, 'attributes')
        if (hasCells && !hasValues && !hasData && !hasAttributes) {
          delete out.values
          delete out.data
          delete out.attributes
        }
        for (const [key, item] of Object.entries(rec)) {
          if (TABLE_BINDING_ROW_STYLE_KEYS.has(key) || key === 'children') continue
          if (item === undefined) continue
          if (Array.isArray(item)) out[key] = item.map((v) => (v && typeof v === 'object' ? cloneBindingRecord(v) : v))
          else if (item && typeof item === 'object') out[key] = cloneBindingRecord(item)
          else out[key] = item
        }
        if (Array.isArray(rec.children)) {
          const matchedChildren = matched && Array.isArray(matched.children) ? matched.children as unknown[] : []
          out.children = buildNodes(rec.children, matchedChildren.length ? matchedChildren : staticRaw)
        } else if (matched && Array.isArray(matched.children) && matched.children.length > 0) {
          out.children = (matched.children as unknown[]).map((child) => {
            if (!child || typeof child !== 'object' || Array.isArray(child)) return child
            return cloneBindingRecord(child)
          })
        } else {
          delete out.children
        }
      } else {
        delete out.children
      }
      void entryIndex
      return out
    })
  }
  const merged = buildNodes(value, staticRaw)
  return normalizeTreeTableRows(merged, columns, locale)
}

export function resolveTreeTableColumns(node: Node2D, locale = 'zh-CN'): { config: TableConfig; columns: TreeTableColumn[] } {
  const wc = (node.widgetConfig ?? {}) as TableRecord
  const config = resolveTableConfig(wc, true)
  const rawColumns = parseColumnSource(node, config)
  if (rawColumns.length === 0) return { config, columns: defaultColumns(locale) }
  return { config, columns: normalizeTreeTableColumns(node, config, locale) }
}

export function resolveTreeTableRows(node: Node2D, columns: TreeTableColumn[], locale = 'zh-CN'): { config: TableConfig; rows: TreeTableRowData[] } {
  const wc = (node.widgetConfig ?? {}) as TableRecord
  const config = resolveTableConfig(wc, true)
  const rawRows = Array.isArray(config.rows) ? config.rows : Array.isArray((wc.treeTableConfig as TableRecord | undefined)?.rows) ? ((wc.treeTableConfig as TableRecord).rows as unknown[]) : undefined
  if (rawRows === undefined) return { config, rows: createDefaultTreeTableRows(locale) }
  if (rawRows.length === 0) return { config, rows: [] }
  return { config, rows: normalizeTreeTableRows(rawRows, columns, locale) }
}

function parseSelectedTokens(node: Node2D): string[] {
  return String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean)
}

function rowMatchesToken(row: TreeTableRowData, token: string): boolean {
  return row.key === token || row.id === token || row.tag === token || row.name === token || row.displayName === token
}

export function getTreeTableSelectedKeys(node: Node2D, rows: TreeTableRowData[]): string[] {
  const tokens = parseSelectedTokens(node)
  if (tokens.length === 0) return rows.filter((r) => r.selected).map((r) => r.key)
  const keys: string[] = []
  const visit = (list: TreeTableRowData[]) => {
    for (const row of list) {
      if (tokens.some((t) => rowMatchesToken(row, t))) keys.push(row.key)
      if (row.children.length > 0) visit(row.children)
    }
  }
  visit(rows)
  return keys
}

function rowExpandedKey(row: TreeTableRowData): string {
  return row.key || row.id || row.tag || row.name || row.displayName
}

function collectFlatRows(
  rows: TreeTableRowData[],
  expandedOverride: Record<string, boolean> | undefined,
  config: TableConfig,
  node: Node2D,
  view: TreeTableResolvedLayout['view'],
  depth: number,
  parentKey: string,
  prefix: string,
  output: TreeTableFlatRow[],
  selectedKeys: Set<string>,
): void {
  rows.forEach((row, idx) => {
    const rowPath = `${prefix}${idx}`
    const key = rowExpandedKey(row)
    const hasChildren = row.children.length > 0
    const expanded = expandedOverride && key in expandedOverride ? expandedOverride[key]! : row.expand
    const info = {
      rowData: row,
      data: row,
      index: output.length,
      depth,
      level: depth,
      isHovering: false,
      isSelected: selectedKeys.has(key),
      isDisabled: row.disabled,
      row,
    }
    if (config.isVisible.trim()) {
      const custom = callListFunction(config.isVisible, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined && !custom) return
    }
    if (!row.visible) return
    let disabled = row.disabled || Boolean(node.disabled)
    if (!disabled && config.isDisabled.trim()) {
      const custom = callListFunction(config.isDisabled, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined) disabled = Boolean(custom)
    }
    let selectable = !disabled
    if (config.isSelectable.trim()) {
      const custom = callListFunction(config.isSelectable, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined) selectable = Boolean(custom)
    }
    let checkState: 'checked' | 'unchecked' | 'indeterminate' = row.checkState === 'checked' || selectedKeys.has(key) || row.checked || row.selected ? 'checked' : 'unchecked'
    if (row.checkState === 'indeterminate') checkState = 'indeterminate'
    const flat: TreeTableFlatRow = {
      row,
      key,
      depth,
      index: output.length,
      parentKey,
      hasChildren,
      expanded,
      visible: true,
      disabled,
      selected: checkState === 'checked',
      selectable,
      checkState,
      cells: row.cells,
    }
    output.push(flat)
    if (hasChildren && expanded) {
      collectFlatRows(row.children, expandedOverride, config, node, view, depth + 1, key, `${rowPath}.`, output, selectedKeys)
    } else if (row.children.length > 0) {
      // still collect descendants into allRows for token resolution / select-all
      const collectAll = (list: TreeTableRowData[]) => {
        for (const child of list) {
          if (child.children.length) collectAll(child.children)
        }
      }
      collectAll(row.children)
    }
  })
}

function buildFlatLevelSelection(
  rows: TreeTableRowData[],
  selectedKeys: Set<string>,
): TreeTableRowData[] {
  // Normalize selected descendant state for parents when all descendants are selected.
  const visit = (row: TreeTableRowData): number[] => {
    const states: number[] = []
    if (row.children.length > 0) {
      for (const child of row.children) states.push(...visit(child))
      const childSelected = row.children.map((c) => selectedKeys.has(rowExpandedKey(c)) || c.checkState === 'checked' || c.checked === true)
      if (childSelected.length > 0 && childSelected.every(Boolean) && !selectedKeys.has(rowExpandedKey(row))) selectedKeys.add(rowExpandedKey(row))
      const derived = childSelected.every(Boolean) ? 1 : childSelected.some(Boolean) ? 2 : 0
      states.push(derived)
    } else {
      states.push(selectedKeys.has(rowExpandedKey(row)) ? 1 : 0)
    }
    return states
  }
  rows.forEach((row) => visit(row))
  return rows
}

function resolveWidth(raw: number | string | undefined, available: number): number | null {
  if (raw === undefined || raw === null || raw === '') return null
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null
    return raw <= 2 ? raw * available : raw
  }
  const trimmed = String(raw).trim()
  if (!trimmed) return null
  if (trimmed.endsWith('%')) {
    const n = Number(trimmed.slice(0, -1))
    return Number.isFinite(n) ? (Math.max(0, n) / 100) * available : null
  }
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n <= 0) return null
  if (n <= 2) return n * available
  return n
}

function computeColumnWidths(columns: TreeTableColumn[], available: number): number[] {
  const fixedWidths = columns.map((col) => resolveWidth(col.width, available))
  const missing = fixedWidths.reduce<number>((sum, v) => sum + (v === null ? 1 : 0), 0)
  const used = fixedWidths.reduce<number>((sum, v) => sum + (v ?? 0), 0)
  const fallback = missing > 0 ? Math.max(24, (available - used) / missing) : 0
  const widths = fixedWidths.map((w, idx) => {
    const col = columns[idx]!
    let width = Math.max(12, w ?? fallback)
    if (col.minWidth !== undefined) width = Math.max(width, col.minWidth)
    if (col.maxWidth !== undefined && col.maxWidth > 0) width = Math.min(width, col.maxWidth)
    return width
  })
  if (used === 0 && missing === 0 && widths.length > 0) {
    return widths.map(() => available / widths.length)
  }
  return widths
}

function paintColor(value: unknown, fallback: string): string {
  const raw = String(value ?? '').trim()
  return raw || fallback
}

function formatCellText(
  raw: unknown,
  column: TreeTableColumn,
  row: TreeTableRowData,
  config: TableConfig,
  node: Node2D,
  view: TreeTableResolvedLayout['view'],
  rowIndex: number,
  colIndex: number,
): string {
  void config
  const info = {
    value: raw,
    rowData: row,
    data: row,
    columnData: column,
    column,
    row,
    rowIndex,
    columnIndex: colIndex,
    index: rowIndex,
    isHovering: false,
    isSelected: false,
    isDisabled: row.disabled,
  }
  if (column.getFormatter.trim()) {
    const custom = callListFunction(column.getFormatter, ['info', 'data', 'view'], [info, node, view])
    if (custom !== undefined && custom !== null) return String(custom)
  }
  if (column.formatter.trim()) {
    return column.formatter.replace(/\{([a-zA-Z0-9_]+)(?:\|([^}]*))?\}/g, (_m, key: string, fallback?: string) => {
      if (key === 'value' || key === 'a') return raw === undefined || raw === null ? fallback ?? '' : String(raw)
      if (key === 'rowIndex' || key === 'index') return String(rowIndex + 1)
      if (key === 'columnIndex') return String(colIndex)
      const v = (row.values ?? {})[key] ?? (row as Record<string, unknown>)[key]
      return v === undefined || v === null ? fallback ?? '' : String(v)
    })
  }
  if (column.renderType === 'index') {
    const value = Math.max(1, num(column.indexNumDigits, 0) > 0 ? rowIndex + 1 : rowIndex + 1)
    const digits = Math.max(0, Math.floor(num(column.indexNumDigits, 0)))
    return digits > 0 ? String(value).padStart(digits, '0') : String(value)
  }
  if (raw === undefined || raw === null) return ''
  return Array.isArray(raw) ? raw.join(',') : typeof raw === 'object' ? JSON.stringify(raw) : String(raw)
}

function computeRowCheckState(
  flat: TreeTableFlatRow,
  selectedKeys: Set<string>,
): 'checked' | 'unchecked' | 'indeterminate' {
  if (flat.checkState === 'indeterminate') return 'indeterminate'
  if (flat.row.children.length > 0) {
    const descendants: TreeTableRowData[] = []
    const collect = (list: TreeTableRowData[]) => list.forEach((r) => { descendants.push(r); if (r.children.length) collect(r.children) })
    collect(flat.row.children)
    const selectedCount = descendants.filter((r) => selectedKeys.has(rowExpandedKey(r)) || r.checkState === 'checked').length
    if (selectedCount === 0) return 'unchecked'
    if (selectedCount === descendants.length) return 'checked'
    return 'indeterminate'
  }
  return selectedKeys.has(flat.key) || flat.row.checked || flat.row.selected ? 'checked' : 'unchecked'
}

export function resolveTreeTableLayout(
  node: Node2D,
  options: {
    locale?: string
    hoveredKey?: string | null
    expandedOverride?: Record<string, boolean>
    focusedKey?: string | null
    scrollLeft?: number
    scrollTop?: number
    sortState?: { columnKey: string; order: 'asc' | 'desc' } | null
  } = {},
): TreeTableResolvedLayout {
  const locale = options.locale || 'zh-CN'
  const wc = (node.widgetConfig ?? {}) as TableRecord
  const config = resolveTableConfig(wc, true)
  const columns = normalizeTreeTableColumns(node, config, locale)
  const { rows } = resolveTreeTableRows(node, columns, locale)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const selectedKeys = new Set(getTreeTableSelectedKeys(node, rows))
  buildFlatLevelSelection(rows, selectedKeys)

  const visibleColumns = columns.filter((col) => col.visible !== false)
  const borderW = Math.max(0, num(config.borderStyle.width, 0))
  const scroll = config.scrollbarStyle
  const scrollW = Math.max(0, num(scroll.scrollbarWidth, 4))
  const scrollGap = Math.max(0, num(scroll.scrollbarGap, 0))
  const viewportW = Math.max(1, node.width - borderW * 2)
  const viewportH = Math.max(1, node.height - borderW * 2)
  const headH = config.headVisible ? Math.max(12, config.headRowHeight) : 0
  const filterH = config.headVisible && config.headFilterRowStyle.visible ? Math.max(12, num(config.headFilterRowStyle.height, 26)) : 0
  const headHeight = config.headVisible ? headH + filterH : 0
  const rowLineW = Math.max(0, num(config.rowLineStyle.width, 0))
  const totalCols = Math.max(1, visibleColumns.reduce((sum, c) => sum + Math.max(1, c.colSpan), 0))
  const baseAvailable = Math.max(80, viewportW - (scroll.scrollable !== false && config.scrollbarStyle ? 0 : 0))
  const widths = computeColumnWidths(visibleColumns, baseAvailable)
  const contentWidth = widths.reduce((sum, w) => sum + w, 0)
  const horizontalOverflow = contentWidth > viewportW + 0.5
  const scrollbarW = horizontalOverflow ? scrollW + scrollGap : 0
  const bodyLeft = borderW
  const bodyTop = borderW + headHeight

  const flatRows: TreeTableFlatRow[] = []
  collectFlatRows(rows, options.expandedOverride, config, node, view, 0, '', '', flatRows, selectedKeys)

  // Sort rows when requested (also apply column sortFunc / sortByRawValue).
  if (options.sortState) {
    const { columnKey, order } = options.sortState
    const colIndex = visibleColumns.findIndex((c) => c.key === columnKey || c.name === columnKey)
    const col = colIndex >= 0 ? visibleColumns[colIndex]! : undefined
    if (col) {
      const compareRows = (a: TreeTableRowData, b: TreeTableRowData): number => {
        if (col.sortFunc.trim()) {
          const res = callListFunction(col.sortFunc, ['data1', 'data2', 'order'], [a, b, order])
          const n = Number(res)
          if (Number.isFinite(n)) return n
        }
        const av = col.sortByRawValue ? a.cells[colIndex] : a.cells[colIndex] ?? a.values[col.name]
        const bv = col.sortByRawValue ? b.cells[colIndex] : b.cells[colIndex] ?? b.values[col.name]
        if (typeof av === 'number' && typeof bv === 'number') return order === 'asc' ? av - bv : bv - av
        const as = String(av ?? '')
        const bs = String(bv ?? '')
        return order === 'asc' ? as.localeCompare(bs, locale === 'en-US' ? 'en' : 'zh-CN') : bs.localeCompare(as, locale === 'en-US' ? 'en' : 'zh-CN')
      }
      const sortTree = (list: TreeTableRowData[]) => {
        list.sort(compareRows)
        list.forEach((r) => { if (r.children.length > 0) sortTree(r.children) })
      }
      sortTree(rows)
      flatRows.length = 0
      collectFlatRows(rows, options.expandedOverride, config, node, view, 0, '', '', flatRows, selectedKeys)
    }
  }

  const tcfg = config
  const baseRowH = Math.max(12, tcfg.rowHeight)
  const rowTops: number[] = []
  const rowHeights: number[] = []
  let cursorY = 0
  for (const flat of flatRows) {
    const info = { rowData: flat.row, data: flat.row, index: flat.index, depth: flat.depth, isHovering: options.hoveredKey === flat.key, isSelected: flat.selected, isDisabled: flat.disabled }
    let height = baseRowH
    if (tcfg.getRowHeight.trim()) {
      const custom = callListFunction(tcfg.getRowHeight, ['info', 'data', 'view'], [info, node, view])
      const n = Number(custom)
      if (Number.isFinite(n) && n > 0) height = n
    }
    rowTops.push(cursorY)
    rowHeights.push(height)
    cursorY += height + (rowLineW > 0 ? rowLineW : 0)
  }
  const contentHeight = flatRows.length > 0 ? cursorY - (rowLineW > 0 ? rowLineW : 0) : 0
  const viewportHeight = Math.max(1, viewportH - headHeight)
  const verticalOverflow = contentHeight > viewportHeight + 0.5
  const finalScrollbarW = verticalOverflow && scroll.scrollable !== false ? scrollW + scrollGap : scrollbarW
  const finalAvailable = Math.max(80, viewportW - finalScrollbarW)
  const finalWidths = computeColumnWidths(visibleColumns, finalAvailable)
  const finalContentW = finalWidths.reduce((sum, w) => sum + w, 0)
  const scrollLeft = Math.max(0, options.scrollLeft ?? 0)
  const scrollTop = Math.max(0, options.scrollTop ?? 0)

  const headCells: TreeTableResolvedHeadCell[] = []
  const groupPaths = visibleColumns.map((col) => String(col.group ?? '').split('/').map((v) => v.trim()).filter(Boolean))
  const maxGroupDepth = groupPaths.reduce((max, path) => Math.max(max, path.length), 0)
  const headLabelColor = paintColor(tcfg.labelStyle.headLabelColor, 'rgba(163,215,255,0.6)')
  const headFont = parseTreeTableFont(tcfg.labelStyle.headLabelFont || tcfg.labelStyle.font)
  const headLineHeight = num(tcfg.labelStyle.headLineHeight, num(tcfg.labelStyle.lineHeight, 20))
  const headLevels = config.headVisible ? Math.max(1, maxGroupDepth + 1) : 1
  const singleHeadH = config.headVisible ? headH / headLevels : 0
  let headX = 0
  const columnStartX: number[] = []
  const leafHeadCells: TreeTableResolvedHeadCell[] = []
  visibleColumns.forEach((col, idx) => {
    columnStartX[idx] = headX
    const colW = finalWidths[idx] ?? 0
    const span = Math.max(1, col.colSpan)
    const baseX = headX
    const segments = groupPaths[idx] ?? []
    const leafY = segments.length > 0 && config.headVisible ? segments.length * singleHeadH : 0
    const leafH = config.headVisible ? Math.max(0, headH - leafY) : 0
    const colRect = { x: baseX, y: leafY, width: colW * span, height: leafH }
    const sortBtnW = tcfg.sortIconStyle.visible !== false && col.sortable ? num(tcfg.sortIconStyle.width, 16) + 4 : 0
    const filterBtnW = tcfg.filterIconStyle.visible !== false && (col.filter || col.headFilterRowEnabled) ? num(tcfg.filterIconStyle.width, 16) + 4 : 0
    const rightSlotW = sortBtnW + filterBtnW
    const sortRect = sortBtnW > 0 ? { x: colRect.x + colRect.width - rightSlotW, y: colRect.y + (leafH - num(tcfg.sortIconStyle.height, 16)) / 2, width: num(tcfg.sortIconStyle.width, 16), height: num(tcfg.sortIconStyle.height, 16) } : null
    const filterRect = filterBtnW > 0 ? { x: colRect.x + colRect.width - filterBtnW, y: colRect.y + (leafH - num(tcfg.filterIconStyle.height, 16)) / 2, width: num(tcfg.filterIconStyle.width, 16), height: num(tcfg.filterIconStyle.height, 16) } : null
    const checkVisible = Boolean(config.checkMode) && col.renderType === 'check' && col.canSelectAll !== false
    const checkStyle = asRecord(tcfg.checkIconStyle)
    const checkSize = num(checkStyle.width, 15)
    const checkRect = checkVisible ? { x: colRect.x + (colRect.width - checkSize) / 2, y: colRect.y + (leafH - checkSize) / 2, width: checkSize, height: checkSize } : null
    leafHeadCells.push({
      column: col,
      columns: [col],
      group: col.group,
      x: colRect.x,
      y: colRect.y,
      width: colRect.width,
      height: colRect.height,
      text: col.displayName || col.name,
      align: col.headAlign,
      labelColor: paintColor(col.headLabelColor, headLabelColor),
      labelFont: parseTreeTableFont(col.headLabelFont || tcfg.labelStyle.headLabelFont || tcfg.labelStyle.font),
      lineHeight: num(col.headLineHeight, headLineHeight),
      textOverflow: col.headTextOverflow || str(tcfg.labelStyle.headTextOverflow, 'clip'),
      shadowColor: col.headLabelShadowColor || str(tcfg.labelStyle.headLabelShadowColor, ''),
      background: str(tcfg.headBackground, ''),
      backgroundImage: col.headCellBackgroundImage || str(tcfg.headCellBackgroundImage, ''),
      sortable: col.sortable,
      sortRect,
      filterRect,
      checkRect,
      checkState: 'unchecked',
    })
    headX += colW * span
  })
  const groupCells: TreeTableResolvedHeadCell[] = []
  if (config.headVisible) {
    for (let level = 0; level < maxGroupDepth; level += 1) {
      let i = 0
      while (i < visibleColumns.length) {
        const segments = groupPaths[i] ?? []
        if (segments.length <= level) {
          i += 1
          continue
        }
        const prefix = segments.slice(0, level + 1).join('/')
        const startX = columnStartX[i] ?? 0
        let totalW = 0
        const cols: typeof visibleColumns = []
        let j = i
        while (j < visibleColumns.length) {
          const nextSegments = groupPaths[j] ?? []
          if (nextSegments.length <= level || nextSegments.slice(0, level + 1).join('/') !== prefix) break
          totalW += (finalWidths[j] ?? 0) * Math.max(1, visibleColumns[j]!.colSpan)
          cols.push(visibleColumns[j]!)
          j += 1
        }
        groupCells.push({
          columns: cols,
          group: prefix,
          x: startX,
          y: level * singleHeadH,
          width: totalW,
          height: singleHeadH,
          text: segments[level] ?? prefix,
          align: visibleColumns[i]!.headAlign,
          labelColor: headLabelColor,
          labelFont: headFont,
          lineHeight: headLineHeight,
          textOverflow: str(tcfg.labelStyle.headTextOverflow, 'clip'),
          shadowColor: str(tcfg.labelStyle.headLabelShadowColor, ''),
          background: str(tcfg.headBackground, ''),
          backgroundImage: str(tcfg.headCellBackgroundImage, ''),
          sortable: false,
          sortRect: null,
          filterRect: null,
          checkRect: null,
          checkState: 'unchecked',
        })
        i = j
      }
    }
  }
  headCells.push(...groupCells, ...leafHeadCells)

  const baseLabelColor = paintColor(tcfg.labelStyle.color, '#ffffff')
  const rowLineColor = paintColor(tcfg.rowLineStyle.color, '')
  const headBottomLineW = num(tcfg.rowLineStyle.headBottomLineWidth, 0)
  const headBottomLineColor = paintColor(tcfg.rowLineStyle.headBottomLineColor, '')
  const rowPattern = Array.isArray(tcfg.rowBackgroundPattern) ? tcfg.rowBackgroundPattern : []
  const alternateBg = tcfg.rowBackgroundStyle.background
  const visibleRows: TreeTableResolvedRow[] = []
  const rowClipRadius = Math.max(0, num(tcfg.rowClipRadius, 0))
  flatRows.forEach((flat, rIdx) => {
    const row = flat.row
    const rowY = rowTops[rIdx] ?? 0
    const rowH = rowHeights[rIdx] ?? baseRowH
    const hovered = options.hoveredKey === flat.key
    const selected = selectedKeys.has(flat.key) || row.selected === true || row.checked === true
    const disabled = flat.disabled
    const focusCfg = asRecord(tcfg.focusStyle)
    const focused = options.focusedKey === flat.key || row.focused === true
    const focusActive = focused && !selected && !disabled && Object.keys(focusCfg).length > 0
    const stateStyle = disabled ? tcfg.disabledStyle : selected ? tcfg.selectStyle : focusActive ? focusCfg : hovered ? tcfg.hoverStyle : null
    let bg = ''
    if (stateStyle) bg = paintColor(stateStyle.background, '')
    if (!bg && row.rowBackground) bg = row.rowBackground
    if (!bg) {
      if (tcfg.rowBackgroundByLevel) {
        const patternIdx = flat.depth % Math.max(1, rowPattern.length)
        bg = rowPattern[patternIdx] ?? ''
      } else {
        bg = rowPattern[rIdx % Math.max(1, rowPattern.length)] ?? ''
      }
    }
    if (!bg && alternateBg && bool(tcfg.rowBackgroundStyle.alternateEnabled, false) && rIdx % 2 === 1) bg = str(alternateBg, '')
    let bgImage = row.rowBackgroundImage
    if (!bgImage && stateStyle && stateStyle.rowBackgroundImage) bgImage = str(stateStyle.rowBackgroundImage, '')
    if (!bgImage && tcfg.rowBackgroundImage) bgImage = str(tcfg.rowBackgroundImage, '')
    if (!bgImage && rIdx % 2 === 1 && tcfg.rowBackgroundStyle.alternateBackgroundImage) bgImage = str(tcfg.rowBackgroundStyle.alternateBackgroundImage, '')
    let rowLabelColor = paintColor(stateStyle?.labelColor, baseLabelColor)
    const vmCfg = asRecord(tcfg.visualMap)
    if (bool(vmCfg.enabled, false)) {
      const vmField = str(vmCfg.field, '').trim()
      const ci = vmField ? visibleColumns.findIndex((c) => c.name === vmField || c.displayName === vmField || c.key === vmField) : -1
      const vmValue = ci >= 0 ? flat.cells[ci] : (row.values?.[vmField] ?? (row as any)[vmField])
      const mapped = resolveVisualMapColor(
        { ...vmCfg, enabled: true },
        { ...(row as any), ...(row.values ?? {}), value: vmValue, ...(vmField ? { [vmField]: vmValue } : {}) } as any,
      )
      if (mapped) {
        if (mapped.target === 'labelColor') rowLabelColor = mapped.color
        else if (!stateStyle && !row.rowBackground) bg = mapped.color
      }
    }
    const rowFont = parseTreeTableFont(tcfg.labelStyle.font)
    const rowTextOverflow = str(tcfg.labelStyle.textOverflow, 'clip')
    const rowTextDecoration = str(tcfg.labelStyle.textDecoration, '')
    const rowShadowColor = str(tcfg.labelStyle.labelShadowColor, '')
    const rowShadowBlur = num(tcfg.labelStyle.labelShadowBlur, 0)
    const rowShadowX = num(tcfg.labelStyle.labelShadowOffsetX, 0)
    const rowShadowY = num(tcfg.labelStyle.labelShadowOffsetY, 0)
    const checkState = computeRowCheckState(flat, selectedKeys)
    const rowLabelInfo = { rowData: row, data: row, index: flat.index, isHovering: hovered, isSelected: selected, isDisabled: disabled }
    const rowFontForCell = (col: TreeTableColumn) => {
      if (col.getLabelFont.trim()) {
        const custom = callListFunction(col.getLabelFont, ['info', 'data', 'view'], [rowLabelInfo, node, view])
        if (typeof custom === 'string' && custom.trim()) return parseTreeTableFont(custom)
      }
      if (col.labelFont) return parseTreeTableFont(col.labelFont)
      return rowFont
    }
    const rowColorForCell = (col: TreeTableColumn): string => {
      if (col.getLabelColor.trim()) {
        const custom = callListFunction(col.getLabelColor, ['info', 'data', 'view'], [rowLabelInfo, node, view])
        if (typeof custom === 'string' && custom.trim()) return custom
      }
      return col.labelColor || rowLabelColor
    }
    const cells: TreeTableResolvedCell[] = []
    const treeColIndex = visibleColumns.findIndex((c) => c.isTreeColumn)
    let cellX = 0
    visibleColumns.forEach((col, ci) => {
      const colW = finalWidths[ci] ?? 0
      const span = Math.max(1, col.colSpan)
      const width = colW * span
      const rawValue = flat.cells[ci] ?? row.values[col.name]
      let text = col.renderType === 'image' || col.renderType === 'button' || col.renderType === 'tag' || col.renderType === 'check' ? '' : formatCellText(rawValue, col, row, tcfg, node, view, flat.index, ci)
      if (col.renderType === 'check') text = ''
      if (col.renderType === 'image') text = ''
      if (col.renderType === 'tag') text = Array.isArray(rawValue) ? rawValue.map(String).join(',') : String(rawValue ?? '')
      if (col.renderType === 'button') text = ''
      const checkStyle = asRecord(tcfg.checkIconStyle)
      const checkVisible = Boolean(tcfg.checkMode) && (col.renderType === 'check' || col.name === '__check__') && !(bool(checkStyle.hideWhenUnselectable, false) && !flat.selectable)
      const tags = col.renderType === 'tag'
        ? (Array.isArray(rawValue) ? rawValue.map(String) : String(rawValue ?? '').split(',').map((v) => v.trim()).filter(Boolean))
        : []
      let buttons: TreeTableCellButton[] = []
      if (col.renderType === 'button') {
        const buttonStyle = asRecord(col.buttonStyle)
        if (buttonStyle.getButtons && typeof buttonStyle.getButtons === 'string' && buttonStyle.getButtons.trim()) {
          const info = {
            rowData: row,
            data: row,
            columnData: col,
            column: col,
            rowIndex: flat.index,
            columnIndex: ci,
            cellUI: { rect: { x: cellX, y: rowY, width, height: rowH } },
          }
          const custom = callListFunction(buttonStyle.getButtons, ['info', 'data', 'view'], [info, node, view])
          if (Array.isArray(custom)) buttons = custom.map((b) => {
            const rec = asRecord(b)
            return { ...rec, label: str(rec.label ?? rec.text ?? rec.name, '') } as TreeTableCellButton
          })
        } else if (Array.isArray(buttonStyle.buttons)) {
          buttons = buttonStyle.buttons.map((b: unknown) => {
            if (typeof b === 'string') return { label: b }
            const rec = asRecord(b)
            return { ...rec, label: str(rec.label ?? rec.text ?? rec.name, '') } as TreeTableCellButton
          })
        }
      }
      const cell: TreeTableResolvedCell = {
        column: col,
        columnIndex: ci,
        x: cellX,
        y: rowY,
        width,
        height: rowH,
        rawValue,
        text,
        align: col.align,
        labelColor: rowColorForCell(col),
        labelFont: rowFontForCell(col),
        lineHeight: col.lineHeight,
        textOverflow: col.textOverflow || rowTextOverflow,
        textDecoration: col.textDecoration || rowTextDecoration,
        shadowColor: col.labelShadowColor || rowShadowColor,
        shadowBlur: col.labelShadowBlur || rowShadowBlur,
        shadowOffsetX: col.labelShadowOffsetX || rowShadowX,
        shadowOffsetY: col.labelShadowOffsetY || rowShadowY,
        background: col.cellBackgroundImage ? '' : '',
        backgroundImage: col.cellBackgroundImage || col.backgroundImage || (tcfg.cellBackgroundImage || ''),
        renderType: col.renderType,
        renderImage: col.renderImage,
        tags,
        buttons,
        checkState,
        checkVisible,
      }
      cells.push(cell)
      cellX += width
    })
    const expandStyle = asRecord(tcfg.expandIconStyle)
    const expandW = Math.max(4, num(expandStyle.width, 8))
    const expandGap = Math.max(0, num(expandStyle.rightGap, 6))
    const checkStyle = asRecord(tcfg.checkIconStyle)
    const checkW = Boolean(tcfg.checkMode) ? Math.max(4, num(checkStyle.width, 15)) : 0
    const checkGap = Boolean(tcfg.checkMode) ? Math.max(0, num(checkStyle.rightGap, 6)) : 0
    const treeCol = treeColIndex >= 0 ? visibleColumns[treeColIndex] : null
    const treeColPadLeft = treeCol ? treeCol.padding[3] : 0
    const treeCellX = treeColIndex >= 0 ? cells[treeColIndex]?.x ?? 0 : 0
    let cursorX = treeCellX + treeColPadLeft + flat.depth * Math.max(0, num(tcfg.indent, 16))
    const checkRect = checkW > 0 && treeColIndex >= 0
      ? { x: cursorX + num(checkStyle.offsetX, 0), y: rowY + (rowH - num(checkStyle.height, 15)) / 2 + num(checkStyle.offsetY, 0), width: checkW, height: Math.max(4, num(checkStyle.height, 15)) }
      : null
    if (checkRect) cursorX += checkW + checkGap
    const expandRect = treeColIndex >= 0 && flat.hasChildren
      ? { x: cursorX + num(expandStyle.offsetX, 0), y: rowY + (rowH - Math.max(4, num(expandStyle.height, 8))) / 2 + num(expandStyle.offsetY, 0), width: expandW, height: Math.max(4, num(expandStyle.height, 8)) }
      : null
    const rowIconSize = Math.max(4, num(tcfg.columnIconStyle.height, 12))
    const rowIconRect = treeColIndex >= 0 && (row.rowIcon || row.icon)
      ? { x: cursorX + (expandRect ? expandW + expandGap : 0), y: rowY + (rowH - rowIconSize) / 2, width: Math.max(4, num(tcfg.columnIconStyle.width, 12)), height: rowIconSize }
      : null
    const linkLines: TreeTableResolvedRow['linkLines'] = []
    if (treeColIndex >= 0 && flat.depth > 0) {
      const linkColor = paintColor((tcfg.columnLineStyle as TableRecord).color, 'rgba(138,204,255,0.2)')
      const indentStep = Math.max(0, num(tcfg.indent, 16))
      const x = treeCellX + treeColPadLeft + (flat.depth - 1) * indentStep + Math.max(4, num(expandStyle.width, 8)) / 2
      linkLines.push(
        { points: [x, rowY, x, rowY + rowH], stroke: linkColor, strokeWidth: 1, cap: 'round', dash: [3, 3] },
        { points: [x, rowY + rowH / 2, cursorX, rowY + rowH / 2], stroke: linkColor, strokeWidth: 1, cap: 'round', dash: [3, 3] },
      )
    }
    visibleRows.push({
      flat,
      row,
      key: flat.key,
      index: flat.index,
      depth: flat.depth,
      level: flat.depth,
      rect: { x: 0, y: rowY, width: finalContentW, height: rowH },
      height: rowH,
      background: bg,
      backgroundImage: bgImage,
      rowClipRadius,
      labelColor: rowLabelColor,
      hovered,
      selected,
      disabled,
      checkState,
      cells,
      expandRect,
      checkRect,
      iconRect: rowIconRect,
      linkLines,
      hasChildren: flat.hasChildren,
      expanded: flat.expanded,
      loading: row.loading,
    })
  })

  // Force line variable usage so TS/ESLint does not drop important configured style values.
  void rowLineColor
  void headBottomLineW
  void headBottomLineColor
  void tcfg
  void totalCols

  const scrollable = tcfg.scrollbarStyle.scrollable !== false
  const scrollbarVertical = scrollable && visibleRows.length > 0 && contentHeight > viewportHeight + 0.5
  const scrollbarHorizontal = scrollable && finalContentW > Math.max(1, viewportW - (scrollbarVertical ? scrollW + scrollGap : 0)) + 0.5
  const scrollbarVisible = scrollbarVertical || scrollbarHorizontal
  return {
    config: tcfg,
    columns,
    rows,
    flatRows,
    visibleRows,
    headCells,
    headHeight,
    filterHeight: filterH,
    bodyTop,
    bodyLeft,
    contentWidth: finalContentW,
    contentHeight: contentHeight + headHeight,
    viewportWidth: viewportW,
    viewportHeight: viewportH,
    scrollbarWidth: finalScrollbarW || (scrollbarVisible ? scrollW : 0),
    scrollbarVisible,
    scrollbarVertical,
    scrollbarHorizontal,
    scrollLeft,
    scrollTop,
    headOrientation: tcfg.headOrientation,
    headOnLeft: tcfg.headOrientation === 'left',
    columnWidths: finalWidths,
    view,
  }
}

export function treeTableCellTextRect(
  row: TreeTableResolvedRow,
  cell: TreeTableResolvedCell,
  config: TableConfig,
): { x: number; y: number; width: number; height: number } {
  const padding = cell.column.padding
  const isTreeCol = cell.column.isTreeColumn
  let extra = 0
  if (isTreeCol) {
    extra += row.depth * Math.max(0, num(config.indent, 16))
    if (row.checkRect) extra += row.checkRect.width + Math.max(0, num(config.checkIconStyle.rightGap, 6))
    if (row.expandRect) extra += row.expandRect.width + Math.max(0, num(config.expandIconStyle.rightGap, 6))
    if (row.iconRect) extra += row.iconRect.width + Math.max(0, num(config.columnIconStyle.rightGap, 6))
  }
  const x = cell.x + padding[3] + extra
  const width = Math.max(1, cell.width - padding[1] - padding[3] - extra)
  const y = row.rect.y + padding[0]
  const height = Math.max(1, row.height - padding[0] - padding[2])
  return { x, y, width, height }
}

export function treeTableCellAt(
  layout: TreeTableResolvedLayout,
  x: number,
  y: number,
): { row: TreeTableResolvedRow; cell: TreeTableResolvedCell } | null {
  const localY = y - layout.bodyTop + layout.scrollTop
  const localX = x - layout.bodyLeft + layout.scrollLeft
  for (const row of layout.visibleRows) {
    if (localY >= row.rect.y && localY <= row.rect.y + row.height) {
      for (const cell of row.cells) {
        if (localX >= cell.x && localX <= cell.x + cell.width) return { row, cell }
      }
    }
  }
  return null
}

export function runTreeTableHandleEvent(
  node: Node2D,
  event: {
    type: string
    kind?: string
    nativeEvent?: unknown
    value?: string
    row?: TreeTableRowData
    rowData?: TreeTableRowData
    column?: TreeTableColumn
    columnData?: TreeTableColumn
    rowIndex?: number
    columnIndex?: number
    button?: TreeTableCellButton
    cell?: TreeTableResolvedCell
    [key: string]: unknown
  },
): void {
  const locale = 'zh-CN'
  const { columns } = resolveTreeTableColumns(node, locale)
  const { rows } = resolveTreeTableRows(node, columns, locale)
  const selectedKeys = getTreeTableSelectedKeys(node, rows)
  const view = {
    width: node.width,
    height: node.height,
    id: node.id,
    name: node.name,
    selectedValues: selectedKeys,
    rows,
    columns,
  }
  runNodeComponentEvent(
    node,
    {
      kind: event.kind ?? event.type,
      selectedValues: selectedKeys,
      value: event.value ?? node.selectedOption ?? '',
      data: event.rowData ?? event.row,
      ...event,
    },
    view,
  )
}

export function treeTableColumnButtonStyle(column: TreeTableColumn): TableRecord {
  return asRecord(column.buttonStyle)
}
