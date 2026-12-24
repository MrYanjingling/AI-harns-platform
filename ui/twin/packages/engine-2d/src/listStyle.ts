import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'
import { createLoadingStyle } from './loadingStyle'

export type ListRecord = Record<string, any>
function asRecord(v: unknown): ListRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as ListRecord) : {} }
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
    if (tree) {
      const lower = value.trim().toLowerCase()
      if (lower === 'defalut') return 'default'
      return lower === 'none' || lower === 'false' ? '' : lower
    }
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
    return [n[0] ?? f[0], n[1] ?? n[0] ?? f[1], n[2] ?? n[0] ?? f[2], n[3] ?? n[1] ?? n[0] ?? f[3]]
  }
  if (typeof v === 'number' && Number.isFinite(v)) return [v, v, v, v]
  return [...f] as [number, number, number, number]
}

export interface ListConfig {
  [key: string]: unknown
  rowHeight: number
  rowBackgroundImage: string
  rowBackgroundPattern: string[]
  rowBackgroundByLevel: boolean
  rowClipRadius: number
  rowPadding: [number, number, number, number]
  rowIcon: string
  loading: boolean
  loadingStyle: ListRecord
  transition: ListRecord
  focusStyle: ListRecord
  visualMap: ListRecord
  checkMode: boolean | string
  clearWhenHitBlank: boolean
  checkIconStyle: ListRecord
  labelStyle: ListRecord
  rowBackgroundStyle: ListRecord
  hoverStyle: ListRecord
  selectStyle: ListRecord
  disabledStyle: ListRecord
  iconStyle: ListRecord
  badgeStyle: ListRecord
  rowLineStyle: ListRecord
  rowDragStyle: ListRecord
  separatorStyle: ListRecord
  titleStyle: ListRecord
  borderStyle: ListRecord
  indent: number
  expandIconStyle: ListRecord
  linkLineStyle: ListRecord
  editorClass: string
  editorOption: string
  emptyStyle: ListRecord
  scrollbarStyle: ListRecord
  toolTipEnabled: boolean
  toolTip: string
  toolTipImage: string
  toolTipFormatterCode: string
  toolTipSizeCode: string
  toolTipAttrCode: string
  sortFunc: string
  isVisible: string
  isDisabled: string
  isSelectable: string
  isEditable: string
  getRowHeight: string
  drawRowBackground: string
  drawRow: string
  drawBottomPainter: string
  drawTopPainter: string
  handleEvent: string
  itemProps?: ListRecord[]
}

export interface ListItemBadge {
  icon?: string
  toolTip?: string
  bodyColor?: string
  rotation?: number
  [key: string]: unknown
}

export interface ListItemData {
  name: string
  displayName: string
  tag: string
  toolTip: string
  visible: boolean
  disabled: boolean
  icon: string
  iconBlend: string
  rowIcon: string
  rowBackgroundImage: string
  rowBackground: string
  renderType: '' | 'separator' | 'title'
  badges: ListItemBadge[]
  expand?: boolean
  [key: string]: unknown
}

export interface ListFontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export interface ListResolvedRow {
  item: ListItemData
  index: number
  sortIndex: number
  key: string
  y: number
  height: number
  width: number
  innerX: number
  innerY: number
  isTitle: boolean
  isSeparator: boolean
  disabled: boolean
  selectable: boolean
  selected: boolean
  hovered: boolean
  focused?: boolean
  text: string
  labelColor: string
  labelFont: ListFontParts
  labelAlign: 'left' | 'center' | 'right'
  labelOverflow: string
  labelLineHeight: number
  labelShadow: { color: string; blur: number; offsetX: number; offsetY: number }
  background: string
  backgroundImage: string
  rowClipRadius: number
  icon: string
  iconBlend: string
  iconRect: { x: number; y: number; width: number; height: number }
  iconGap: number
  checkRect: { x: number; y: number; width: number; height: number } | null
  labelRect: { x: number; y: number; width: number; height: number }
  badges: ListItemBadge[]
  badgeRects: Array<{ x: number; y: number; width: number; height: number; badge: ListItemBadge }>
  separatorLine: { x: number; y: number; width: number; color: string; strokeWidth: number; pattern: number[]; cap: string } | null
}

export interface ListResolvedLayout {
  config: ListConfig
  items: ListItemData[]
  rows: ListResolvedRow[]
  selectedKeys: string[]
  width: number
  height: number
  contentHeight: number
  contentWidth: number
  scrollbarWidth: number
  scrollbarGap: number
  scrollbarVisible: boolean
  rowLineWidth: number
}

export const LIST_DEFAULT_CHECK_ICON = 'drawing.check'
export const LIST_DEFAULT_UNCHECK_ICON = 'drawing.uncheck'
export const LIST_DEFAULT_ROW_BACKGROUND_PATTERN = [
  'rgba(212,225,255,0.04)',
  'linear-gradient(180deg, rgba(91,181,249,0.1) 0%, rgba(66,136,235,0.10) 100%)',
]
export const LIST_DEFAULT_ROW_HOVER_BACKGROUND =
  'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)'
export const LIST_DEFAULT_ROW_SELECT_BACKGROUND =
  'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)'
export const LIST_DEFAULT_TITLE_BACKGROUND =
  'linear-gradient(180deg, rgba(191,233,255,0.20) 0%, rgba(178,219,255,0.12) 8%, rgba(168,200,255,0.10) 90%, rgba(56,64,105,0.20) 100%)'

export function createDefaultListItems(locale: string = 'zh-CN', tree = false): string[] {
  if (tree) {
    return locale === 'en-US'
      ? ['Smart Park', 'Power Station 1', 'Chiller A', 'Pump B']
      : ['智慧园区', '1# 动力站', '制冷机组 A', '循环水泵 B']
  }
  return locale === 'en-US'
    ? ['1# Substation  Normal', '2# Storage Cabin  Charging', '3# Cooling Tower  Standby']
    : ['1# 变电柜  正常', '2# 储能舱  充电', '3# 冷却塔  待机']
}

export function createDefaultListConfig(tree = false): ListConfig {
  const labelFont = '14px arial, sans-serif'
  const base: ListConfig = {
    rowHeight: 36,
    rowBackgroundImage: '',
    rowBackgroundPattern: [...LIST_DEFAULT_ROW_BACKGROUND_PATTERN],
    rowBackgroundByLevel: false,
    rowClipRadius: tree ? 4 : 0,
    rowPadding: tree ? [0, 12, 0, 12] : [0, 20, 0, 20],
    rowIcon: '',
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: { enabled: false, duration: 500, frames: 0, easing: '' },
    focusStyle: {
      labelColor: '#ffffff',
      font: '',
      background: 'rgba(91,181,249,0.35)',
      rowBackgroundImage: '',
      labelShadowColor: '',
      cursor: 'pointer',
    },
    visualMap: {
      enabled: false,
      field: '',
      min: 0,
      max: 100,
      colorStops: ['rgba(91,181,249,0.08)', 'rgba(91,181,249,0.55)'],
      target: 'background',
    },
    checkMode: false,
    clearWhenHitBlank: true,
    checkIconStyle: {
      checkIcon: 'drawing.check',
      uncheckIcon: 'drawing.uncheck',
      ...(tree ? { halfCheckIcon: 'drawing.halfCheck' } : {}),
      width: 15,
      height: 15,
      rightGap: 6,
      offsetX: 0,
      offsetY: 0,
      hideWhenUnselectable: false,
      triggerByIcon: true,
    },
    labelStyle: {
      color: 'rgb(99,164,255)',
      font: labelFont,
      align: 'left',
      lineHeight: 0,
      overflow: 'clip',
      rich: [],
      formatter: '',
      getFormatter: '',
      getColor: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
    },
    rowBackgroundStyle: { alternateEnabled: false, alternateBackgroundImage: '' },
    hoverStyle: {
      labelColor: 'rgb(99,164,255)',
      font: '',
      background: LIST_DEFAULT_ROW_HOVER_BACKGROUND,
      rowBackgroundImage: '',
      labelShadowColor: '',
      cursor: 'pointer',
    },
    selectStyle: {
      labelColor: 'rgb(204,231,255)',
      font: '',
      background: LIST_DEFAULT_ROW_SELECT_BACKGROUND,
      rowBackgroundImage: '',
      labelShadowColor: '',
      cursor: 'pointer',
    },
    disabledStyle: {
      labelColor: tree ? 'rgba(130,138,161,0.38)' : 'rgba(181,204,255,0.40)',
      font: '',
      background: tree ? 'rgba(184,203,255,0.05)' : 'rgba(209,230,255,0.04)',
      rowBackgroundImage: '',
      labelShadowColor: '',
      triggerEvent: false,
      cursor: 'not-allowed',
    },
    iconStyle: { icon: '', iconBlend: '', width: tree ? 10 : 12, height: tree ? 10 : 12, rightGap: 6, offsetX: 0, offsetY: 0, mask: false, getIcon: '' },
    badgeStyle: { width: 16, height: 16, gap: 6, rightGap: 10, color: '', float: false, getBadges: '' },
    rowLineStyle: { color: 'rgba(145,175,255,0.30)', width: 0.8, pattern: [], dashOffset: 0, cap: 'butt' },
    rowDragStyle: {
      cursor: 'move',
      draggingRowOpacity: 0.5,
      dropLineColor: tree ? 'rgba(0,106,255,0.70)' : 'rgb(63,131,255)',
      rowDraggable: false,
      droppable: false,
      isDraggable: '',
      isDroppable: '',
    },
    separatorStyle: { width: tree ? 1 : 0.8, color: 'rgba(145,175,255,0.30)', pattern: [], cap: 'round', padding: [8, 20, 8, 20] },
    titleStyle: {
      color: 'rgb(164,190,222)',
      font: labelFont,
      indent: 0,
      rowHeight: 40,
      background: LIST_DEFAULT_TITLE_BACKGROUND,
    },
    borderStyle: { width: 0, color: '#ffffff', pattern: [], dashOffset: 0, cap: 'butt', join: 'round', cornerRadius: 0 },
    indent: tree ? 14 : 0,
    expandIconStyle: {
      expandIcon: 'drawing.triangle', loadingIcon: 'drawing.loading', width: tree ? 8 : 12, height: tree ? 8 : 12,
      rightGap: 6, offsetX: 0, offsetY: 0, expandRotation: 3.14159, collapseRotation: 1.5708, triggerByIcon: true,
    },
    linkLineStyle: { visible: true, width: 0.8, color: 'rgba(145,175,255,0.30)', cap: 'round', simpleMode: false },
    editorClass: '',
    editorOption: '',
    emptyStyle: { image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0, label: '' },
    scrollbarStyle: {
      scrollbarColor: 'rgba(91,181,249,0.2)',
      scrollbarGap: 0,
      scrollbarWidth: 4,
      scrollbarWidthAbsolute: false,
      scrollbarInteractiveSize: 6,
      scrollSpeed: 1,
      padding: [0, 0, 0, 0],
      scrollable: true,
      pannable: true,
      autoHideScrollbar: false,
      momentumScroll: true,
      stopPropagation: false,
      resetWhenClear: true,
    },
    toolTipEnabled: true,
    toolTip: '',
    toolTipImage: '',
    toolTipFormatterCode: '',
    toolTipSizeCode: '',
    toolTipAttrCode: '',
    sortFunc: '',
    isVisible: '',
    isDisabled: '',
    isSelectable: '',
    isEditable: '',
    getRowHeight: '',
    drawRowBackground: '',
    drawRow: '',
    drawBottomPainter: '',
    drawTopPainter: '',
    handleEvent: '',
    itemProps: [],
  }
  if (tree) return base
  return {
    ...base,
    rowBackgroundPattern: [...LIST_DEFAULT_ROW_BACKGROUND_PATTERN],
    rowClipRadius: 4,
    checkIconStyle: {
      ...base.checkIconStyle,
      checkIcon: LIST_DEFAULT_CHECK_ICON,
      uncheckIcon: LIST_DEFAULT_UNCHECK_ICON,
      width: 15,
      height: 15,
      rightGap: 6,
      offsetX: 0,
      offsetY: 0,
      hideWhenUnselectable: false,
      triggerByIcon: true,
    },
    labelStyle: {
      color: '#5bb5f9',
      font: labelFont,
      align: 'left',
      lineHeight: 0,
      overflow: 'clip',
      rich: [],
      formatter: '',
      getFormatter: '',
      getColor: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
    },
    rowBackgroundStyle: { alternateEnabled: false, alternateBackgroundImage: '' },
    hoverStyle: {
      labelColor: '#acd9fb',
      font: '',
      background: LIST_DEFAULT_ROW_HOVER_BACKGROUND,
      rowBackgroundImage: '',
      labelShadowColor: '',
      cursor: 'pointer',
    },
    selectStyle: {
      labelColor: 'rgb(255,255,255)',
      font: '',
      background: LIST_DEFAULT_ROW_SELECT_BACKGROUND,
      rowBackgroundImage: '',
      labelShadowColor: '',
      cursor: 'pointer',
    },
    disabledStyle: {
      labelColor: 'rgba(181,204,255,0.40)',
      font: '',
      background: 'rgba(209,230,255,0.04)',
      rowBackgroundImage: '',
      labelShadowColor: '',
      triggerEvent: false,
      cursor: 'not-allowed',
    },
    iconStyle: { icon: '', iconBlend: '', width: 12, height: 12, rightGap: 6, offsetX: 0, offsetY: 0, mask: false, getIcon: '' },
    badgeStyle: { width: 16, height: 16, gap: 6, rightGap: 10, color: '', float: false, getBadges: '' },
    rowLineStyle: { color: 'rgba(145,175,255,0.30)', width: 0.8, pattern: [], dashOffset: 0, cap: 'butt' },
    rowDragStyle: {
      cursor: 'move',
      draggingRowOpacity: 1,
      dropLineColor: 'rgb(63,131,255)',
      rowDraggable: false,
      droppable: false,
      isDraggable: '',
      isDroppable: '',
    },
    separatorStyle: { width: tree ? 1 : 0.8, color: 'rgba(145,175,255,0.30)', pattern: [], cap: 'round', padding: [8, 20, 8, 20] },
    titleStyle: {
      color: 'rgb(164,190,222)',
      font: labelFont,
      indent: 0,
      rowHeight: 40,
      background: LIST_DEFAULT_TITLE_BACKGROUND,
    },
    borderStyle: { width: 0, color: '#ffffff', pattern: [], dashOffset: 0, cap: 'butt', join: 'round', cornerRadius: 0 },
    emptyStyle: { image: 'drawing.emptyList', width: 130, height: 135, offsetX: 0, offsetY: 0, label: '' },
    scrollbarStyle: {
      scrollbarColor: 'rgba(91,181,249,0.2)',
      scrollbarGap: 0,
      scrollbarWidth: 4,
      scrollbarWidthAbsolute: false,
      scrollbarInteractiveSize: 6,
      scrollSpeed: 1,
      padding: [0, 0, 0, 0],
      scrollable: true,
      pannable: true,
      autoHideScrollbar: false,
      momentumScroll: true,
      stopPropagation: false,
      resetWhenClear: true,
    },
    clearWhenHitBlank: false,
  }
}

function mergeStyle(base: ListRecord, raw: unknown): ListRecord {
  return { ...base, ...asRecord(raw) }
}

export function resolveListConfig(widgetConfig: Record<string, any> | undefined, tree = false): ListConfig {
  const wc = asRecord(widgetConfig)
  const nestedKey = tree ? 'treeConfig' : 'listConfig'
  const raw = wc[nestedKey] && typeof wc[nestedKey] === 'object' ? asRecord(wc[nestedKey]) : wc
  const base = createDefaultListConfig(tree)
  const out: ListConfig = {
    ...base,
    rowHeight: Math.max(8, num(raw.rowHeight ?? wc.rowHeight, base.rowHeight)),
    rowBackgroundImage: str(raw.rowBackgroundImage, base.rowBackgroundImage),
    rowBackgroundPattern: arr(raw.rowBackgroundPattern, base.rowBackgroundPattern).map((c) => String(c ?? '')),
    rowBackgroundByLevel: bool(raw.rowBackgroundByLevel, base.rowBackgroundByLevel),
    rowClipRadius: Math.max(0, num(raw.rowClipRadius ?? wc.rowClipRadius, base.rowClipRadius)),
    rowPadding: spacing(raw.rowPadding ?? wc.rowPadding, base.rowPadding),
    rowIcon: str(raw.rowIcon, base.rowIcon),
    loading: bool(raw.loading ?? raw.l, base.loading),
    loadingStyle: createLoadingStyle(raw.loadingStyle, base.loadingStyle),
    transition: mergeStyle(base.transition, raw.transition),
    focusStyle: mergeStyle(base.focusStyle, raw.focusStyle ?? wc.focusStyle),
    visualMap: (() => {
      const vm = asRecord(raw.visualMap ?? wc.visualMap)
      return {
        ...base.visualMap,
        ...vm,
        colorStops: Array.isArray(vm.colorStops) ? vm.colorStops.map((v: unknown) => String(v ?? '')) : [...(base.visualMap.colorStops as string[])],
      }
    })(),
    checkMode: parseCheckMode(raw.checkMode ?? wc.showCheckbox, tree),
    clearWhenHitBlank: bool(raw.clearWhenHitBlank, base.clearWhenHitBlank),
    checkIconStyle: mergeStyle(base.checkIconStyle, raw.checkIconStyle),
    labelStyle: mergeStyle(base.labelStyle, raw.labelStyle),
    rowBackgroundStyle: mergeStyle(base.rowBackgroundStyle, raw.rowBackgroundStyle),
    hoverStyle: mergeStyle(base.hoverStyle, raw.hoverStyle),
    selectStyle: mergeStyle(base.selectStyle, raw.selectStyle),
    disabledStyle: mergeStyle(base.disabledStyle, raw.disabledStyle),
    iconStyle: mergeStyle(base.iconStyle, raw.iconStyle),
    badgeStyle: mergeStyle(base.badgeStyle, raw.badgeStyle),
    rowLineStyle: mergeStyle(base.rowLineStyle, raw.rowLineStyle),
    rowDragStyle: mergeStyle(base.rowDragStyle, raw.rowDragStyle),
    separatorStyle: mergeStyle(base.separatorStyle, raw.separatorStyle),
    titleStyle: mergeStyle(base.titleStyle, raw.titleStyle),
    borderStyle: mergeStyle(base.borderStyle, raw.borderStyle),
    indent: Math.max(0, num(raw.indent ?? wc.treeIndent, base.indent)),
    expandIconStyle: mergeStyle(base.expandIconStyle, raw.expandIconStyle),
    linkLineStyle: mergeStyle(base.linkLineStyle, raw.linkLineStyle),
    editorClass: str(raw.editorClass, base.editorClass),
    editorOption: str(raw.editorOption, base.editorOption),
    emptyStyle: mergeStyle(base.emptyStyle, raw.emptyStyle),
    scrollbarStyle: mergeStyle(base.scrollbarStyle, raw.scrollbarStyle),
    toolTipEnabled: bool(raw.toolTipEnabled ?? raw.te, base.toolTipEnabled),
    toolTip: str(raw.toolTip ?? raw.toolTipFormatter, base.toolTip),
    toolTipImage: str(raw.toolTipImage, base.toolTipImage),
    toolTipFormatterCode: str(raw.toolTipFormatterCode ?? raw.getToolTipFormatter, base.toolTipFormatterCode),
    toolTipSizeCode: str(raw.toolTipSizeCode ?? raw.getToolTipSize, base.toolTipSizeCode),
    toolTipAttrCode: str(raw.toolTipAttrCode ?? raw.getToolTipAttr, base.toolTipAttrCode),
    sortFunc: str(raw.sortFunc, base.sortFunc),
    isVisible: str(raw.isVisible, base.isVisible),
    isDisabled: str(raw.isDisabled, base.isDisabled),
    isSelectable: str(raw.isSelectable, base.isSelectable),
    isEditable: str(raw.isEditable, base.isEditable),
    getRowHeight: str(raw.getRowHeight, base.getRowHeight),
    drawRowBackground: str(raw.drawRowBackground, base.drawRowBackground),
    drawRow: str(raw.drawRow, base.drawRow),
    drawBottomPainter: str(raw.drawBottomPainter, base.drawBottomPainter),
    drawTopPainter: str(raw.drawTopPainter, base.drawTopPainter),
    handleEvent: str(raw.handleEvent ?? (raw.he as any)?.func, base.handleEvent),
  }
  if (Array.isArray(raw.itemProps)) (out as any).itemProps = raw.itemProps
  if (tree) {
    const expand = asRecord(wc.expandIconStyle)
    if (Object.keys(expand).length) out.expandIconStyle = { ...out.expandIconStyle, ...expand }
  }
  return out
}

function normalizeRenderType(value: unknown): '' | 'separator' | 'title' {
  return value === 'separator' || value === 'title' ? value : ''
}

function parseBadges(value: unknown): ListItemBadge[] {
  if (Array.isArray(value)) {
    return value.map((entry) => {
      if (typeof entry === 'string') return { icon: entry }
      return asRecord(entry) as ListItemBadge
    })
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parseBadges(parsed) : []
    } catch {
      return []
    }
  }
  return []
}

export function normalizeListItem(
  entry: unknown,
  fallbackName: string,
  props?: ListRecord,
): ListItemData {
  const fromEntry = typeof entry === 'string' || typeof entry === 'number'
    ? { displayName: String(entry) }
    : asRecord(entry)
  const merged = { ...fromEntry }
  for (const [key, value] of Object.entries(asRecord(props))) {
    if (value !== undefined) merged[key] = value
  }
  const displayName = str(merged.displayName ?? merged.label ?? merged.name ?? merged.value, fallbackName)
  const name = str(merged.name ?? merged.value ?? merged.tag ?? displayName, displayName)
  return {
    ...merged,
    name,
    displayName,
    tag: str(merged.tag ?? merged.name ?? merged.value ?? displayName, displayName),
    toolTip: str(merged.toolTip ?? merged.tooltip, ''),
    visible: merged.visible === undefined ? true : bool(merged.visible, true),
    disabled: bool(merged.disabled, false),
    icon: str(merged.icon, ''),
    iconBlend: str(merged.iconBlend, ''),
    rowIcon: str(merged.rowIcon, ''),
    rowBackgroundImage: str(merged.rowBackgroundImage, ''),
    rowBackground: str(merged.rowBackground, ''),
    renderType: normalizeRenderType(merged.renderType),
    badges: parseBadges(merged.badges),
    ...(merged.expand !== undefined ? { expand: bool(merged.expand, false) } : {}),
  }
}

export function normalizeListItems(rawItems: unknown, itemProps?: unknown, locale = 'zh-CN', tree = false): ListItemData[] {
  const propsList = Array.isArray(itemProps) ? itemProps : []
  if (!Array.isArray(rawItems)) {
    return createDefaultListItems(locale, tree).map((label, idx) => normalizeListItem(label, label, asRecord(propsList[idx])))
  }
  const entries = rawItems
  return entries.map((entry, idx) => {
    const fallback = locale === 'en-US' ? `Item ${idx + 1}` : `条目${idx + 1}`
    const fromEntry = typeof entry === 'string' || typeof entry === 'number'
      ? String(entry)
      : str(asRecord(entry).displayName ?? asRecord(entry).label ?? asRecord(entry).name, fallback)
    return normalizeListItem(entry, fromEntry, asRecord(propsList[idx]))
  })
}

export function parseListBindingPayload(raw: unknown): {
  items?: unknown
  selectedOption?: string
} | null {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    }
  }
  if (Array.isArray(value)) return { items: value }
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>
  const itemsRaw = obj.items ?? obj.dataModel ?? obj.data ?? obj.datas
  const selectedRaw = obj.selectedOption ?? obj.selected ?? obj.value
  let selectedOption: string | undefined
  if (typeof selectedRaw === 'string') selectedOption = selectedRaw
  else if (Array.isArray(selectedRaw)) selectedOption = selectedRaw.map((v) => String(v ?? '')).filter(Boolean).join(',')
  if (itemsRaw === undefined && selectedOption === undefined) return null
  return {
    ...(itemsRaw !== undefined ? { items: itemsRaw } : {}),
    ...(selectedOption !== undefined ? { selectedOption } : {}),
  }
}

export function mergeListBindingItems(
  rawItems: unknown,
  staticItems: ListItemData[] = [],
  locale = 'zh-CN',
): ListItemData[] {
  let value = rawItems
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return []
      }
    } else {
      return []
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    value = obj.items ?? obj.dataModel ?? obj.data ?? obj.datas
  }
  if (!Array.isArray(value)) return []
  const existing = staticItems.length > 0 ? staticItems : []
  const template = existing[0]
  const used = new Set<number>()
  const identityKeys = ['id', 'tag', 'name', 'displayName', 'label', 'title'] as const
  const styleCopyKeys = ['icon', 'iconBlend', 'rowIcon', 'rowBackgroundImage', 'rowBackground', 'badges'] as const
  const result: ListItemData[] = []
  value.forEach((entry, index) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? (entry as Record<string, unknown>)
      : null
    const text = typeof entry === 'string' || typeof entry === 'number' ? String(entry) : ''
    let matchIndex = -1
    if (rec) {
      for (const key of identityKeys) {
        const rawValue = rec[key]
        if (rawValue === undefined || rawValue === null || rawValue === '') continue
        const found = existing.findIndex((item, i) => {
          if (used.has(i)) return false
          const recordItem = item as unknown as Record<string, unknown>
          return String(recordItem[key] ?? '') === String(rawValue)
        })
        if (found >= 0) {
          matchIndex = found
          break
        }
      }
    } else if (text) {
      matchIndex = existing.findIndex((item, i) => !used.has(i) && (item.displayName === text || item.name === text || item.tag === text))
    }
    if (matchIndex < 0 && index < existing.length && !used.has(index)) matchIndex = index
    const staticItem = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    if (staticItem) {
      const out: Record<string, unknown> = { ...staticItem }
      if (rec) {
        if (Object.prototype.hasOwnProperty.call(rec, 'id')) out.id = rec.id === null || rec.id === undefined ? '' : String(rec.id)
        const hasDisplay = ['displayName', 'label', 'title'].some((key) => rec[key] !== undefined)
        const displayRaw = rec.displayName ?? rec.label ?? rec.title
        if (hasDisplay) {
          const nextLabel = displayRaw === null || displayRaw === undefined ? '' : String(displayRaw)
          out.displayName = nextLabel
          if (out.name === staticItem.displayName || !out.name) out.name = nextLabel
        }
        if (rec.name !== undefined) {
          const nextName = rec.name === null || rec.name === undefined ? '' : String(rec.name)
          out.name = nextName
          if (!out.tag || out.tag === staticItem.name) out.tag = nextName
        }
        if (rec.tag !== undefined) out.tag = rec.tag === null ? '' : String(rec.tag)
        if (rec.toolTip !== undefined) out.toolTip = rec.toolTip === null ? '' : String(rec.toolTip)
        if (rec.value !== undefined) out.value = rec.value
      } else if (text) {
        out.displayName = text
        if (out.name === staticItem.displayName || !out.name) out.name = text
        if (out.tag === staticItem.name || !out.tag) out.tag = text
      }
      result.push(normalizeListItem(out, String(out.displayName ?? out.name ?? text)))
      return
    }
    const out: Record<string, unknown> = {}
    if (rec) {
      if (rec.id !== undefined) out.id = rec.id === null ? '' : String(rec.id)
      const displayRaw = rec.displayName ?? rec.label ?? rec.title ?? rec.name ?? rec.value
      if (displayRaw !== undefined) out.displayName = displayRaw === null ? '' : String(displayRaw)
      if (rec.name !== undefined) out.name = rec.name === null ? '' : String(rec.name)
      if (rec.tag !== undefined) out.tag = rec.tag === null ? '' : String(rec.tag)
      if (rec.toolTip !== undefined) out.toolTip = rec.toolTip === null ? '' : String(rec.toolTip)
      if (rec.value !== undefined) out.value = rec.value
    } else if (text) {
      out.displayName = text
      out.name = text
      out.tag = text
    }
    if (template) {
      for (const key of styleCopyKeys) {
        const templateValue = (template as unknown as Record<string, unknown>)[key]
        if (templateValue === undefined) continue
        out[key] = key === 'badges' && Array.isArray(templateValue)
          ? templateValue.map((badge) => (badge && typeof badge === 'object' ? { ...(badge as Record<string, unknown>) } : badge))
          : templateValue
      }
    }
    const fallback = String(out.displayName ?? out.name ?? (locale === 'en-US' ? `Item ${index + 1}` : `条目${index + 1}`))
    result.push(normalizeListItem(out, fallback))
  })
  return result
}

export function getListItems(node: Node2D, tree = false, locale = 'zh-CN'): ListItemData[] {
  const wc = asRecord(node.widgetConfig)
  const config = resolveListConfig(wc, tree)
  const rawItems = wc.items
  return normalizeListItems(rawItems, config.itemProps, locale, tree)
}

function parseSelectedTokens(node: Node2D): string[] {
  const raw = node.selectedOption
  if (typeof raw === 'string') return raw.split(',').map((v) => v.trim()).filter(Boolean)
  return []
}

export function listItemMatchesToken(item: ListItemData, token: string): boolean {
  const value = token.trim()
  if (!value) return false
  return [item.name, item.tag, item.displayName].some((v) => v === value)
}

export function getSelectedListKeys(node: Node2D, items: ListItemData[]): string[] {
  const tokens = parseSelectedTokens(node)
  if (tokens.length > 0) {
    return tokens.map((token) => {
      const matched = items.find((item) => listItemMatchesToken(item, token))
      return matched ? listItemKey(matched) : token
    })
  }
  return items.filter((item) => Boolean(item.selected) || Boolean(item.checked)).map((item) => listItemKey(item))
}

export function listItemKey(item: ListItemData): string {
  return item.tag || item.name || item.displayName
}

export function parseListFont(raw: unknown, fallback = '14px arial, sans-serif'): ListFontParts {
  const value = (str(raw, fallback) || fallback).trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(value)
  return {
    fontSize: match ? Number(match[1]) || 14 : 14,
    fontFamily: match ? match[2]!.trim() : value.replace(/^\d+(?:\.\d+)?(?:px)?\s*/, '') || 'arial, sans-serif',
    fontWeight: /bold/i.test(value) ? 'bold' : 'normal',
    fontStyle: /italic|oblique/i.test(value) ? 'italic' : 'normal',
  }
}

export function compileListFunction(code: string | undefined, argNames: string[] = []): Function | null {
  const trimmed = (code ?? '').trim()
  if (!trimmed) return null
  try {
    const expr = new Function(`return (${trimmed})`)()
    if (typeof expr === 'function') return expr as Function
  } catch {
    // expression cannot be parsed as a function expression; try raw body fallback when args are known
  }
  if (argNames.length > 0) {
    try {
      return new Function(...argNames, trimmed)
    } catch {
      return null
    }
  }
  return null
}

export function callListFunction(code: string | undefined, argNames: string[], args: unknown[]): any {
  const fn = compileListFunction(code, argNames)
  if (!fn) return undefined
  try {
    return fn(...args)
  } catch (error) {
    console.warn('[data-list] function failed:', error)
    return undefined
  }
}

function formatListText(
  raw: string,
  item: ListItemData,
  config: ListConfig,
  node: Node2D,
  info: Record<string, unknown>,
): string {
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  if (config.labelStyle.getFormatter) {
    const custom = callListFunction(config.labelStyle.getFormatter, ['info', 'data', 'view'], [info, node, view])
    if (custom !== undefined && custom !== null) return String(custom)
  }
  const template = str(config.labelStyle.formatter, '').trim()
  if (!template) return raw
  return template.replace(/\{([a-zA-Z0-9_]+)(?:\|([^}]*))?\}/g, (_m, key: string, fallback?: string) => {
    if (key === 'a' || key === 'text' || key === 'label') return raw
    if (key === 'value' || key === 'name') return item.name
    if (key === 'tag') return item.tag
    const v = (item as Record<string, unknown>)[key]
    return v === undefined || v === null ? fallback ?? '' : String(v)
  })
}

function parseColorTuple(raw: unknown): [number, number, number, number] | null {
  const text = String(raw ?? '').trim().toLowerCase()
  if (!text) return null
  if (text.startsWith('#')) {
    const hex = text.slice(1)
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0]! + hex[0]!, 16)
      const g = parseInt(hex[1]! + hex[1]!, 16)
      const b = parseInt(hex[2]! + hex[2]!, 16)
      const a = hex.length === 4 ? parseInt(hex[3]! + hex[3]!, 16) / 255 : 1
      return Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) ? [r, g, b, a] : null
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
      return Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) ? [r, g, b, a] : null
    }
    return null
  }
  const m = /^rgba?\(([^)]+)\)$/.exec(text)
  if (!m) return null
  const parts = m[1]!.split(',').map((v) => Number(v.trim()))
  if (parts.length < 3 || parts.slice(0, 3).some((v) => !Number.isFinite(v))) return null
  const a = parts.length >= 4 && Number.isFinite(parts[3]) ? Math.max(0, Math.min(1, parts[3]!)) : 1
  return [parts[0]!, parts[1]!, parts[2]!, a]
}

function interpolateColor(from: unknown, to: unknown, t: number): string {
  const a = parseColorTuple(from)
  const b = parseColorTuple(to)
  if (!a) return String(to ?? from ?? '')
  if (!b) return String(from ?? '')
  const mix = (x: number, y: number) => Math.round(x + (y - x) * t)
  return `rgba(${mix(a[0], b[0])}, ${mix(a[1], b[1])}, ${mix(a[2], b[2])}, ${(a[3] + (b[3] - a[3]) * t).toFixed(3)})`
}

export function resolveVisualMapColor(visualMap: ListRecord, item: ListItemData): { color: string; target: string } | null {
  if (!bool(visualMap.enabled, false)) return null
  const field = str(visualMap.field, '').trim()
  const dataRec = asRecord((item as ListRecord).data)
  const rawValue = field
    ? ((item as ListRecord)[field] ?? dataRec[field])
    : ((item as ListRecord).value ?? dataRec.value)
  const value = Number(rawValue)
  if (!Number.isFinite(value)) return null
  const min = num(visualMap.min, 0)
  const max = num(visualMap.max, 100)
  const t = max === min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)))
  const rawStops = Array.isArray(visualMap.colorStops) ? visualMap.colorStops.filter((c: unknown) => String(c ?? '').trim()) : []
  if (rawStops.length === 0) return null
  if (rawStops.length === 1) return { color: String(rawStops[0]), target: str(visualMap.target, 'background') === 'labelColor' ? 'labelColor' : 'background' }
  const scaled = t * (rawStops.length - 1)
  const idx = Math.min(rawStops.length - 2, Math.floor(scaled))
  const local = scaled - idx
  const color = interpolateColor(rawStops[idx], rawStops[idx + 1], local)
  return { color, target: str(visualMap.target, 'background') === 'labelColor' ? 'labelColor' : 'background' }
}

export function resolveListLayout(
  node: Node2D,
  options: { locale?: string; hoveredKey?: string | null; focusedKey?: string | null } = {},
): ListResolvedLayout {
  const wc = asRecord(node.widgetConfig)
  const config = resolveListConfig(wc, false)
  const items = getListItems(node, false, options.locale || 'zh-CN')
  const selectedKeys = getSelectedListKeys(node, items)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const sortable = [...items].map((item, index) => ({ item, index }))
  if (config.sortFunc.trim()) {
    const comparator = compileListFunction(config.sortFunc, ['data1', 'data2'])
    if (comparator) {
      sortable.sort((a, b) => {
        try {
          const res = comparator(a.item, b.item)
          return Number.isFinite(Number(res)) ? Number(res) : 0
        } catch {
          return 0
        }
      })
    }
  }
  const scroll = config.scrollbarStyle
  const scrollbarWidth = Math.max(0, num(scroll.scrollbarWidth, 4))
  const scrollbarGap = Math.max(0, num(scroll.scrollbarGap, 0))
  const borderWidth = Math.max(0, num(config.borderStyle.width, 0))
  const rowLineWidth = Math.max(0, num(config.rowLineStyle.width, 0))
  const rowLineColor = str(config.rowLineStyle.color, '')
  const checkStyle = config.checkIconStyle
  const iconStyle = config.iconStyle
  const badgeStyle = config.badgeStyle
  const padding = config.rowPadding
  const [padTop, padRight, padBottom, padLeft] = padding
  const selected = new Set(selectedKeys)
  const rows: ListResolvedRow[] = []
  let y = 0
  let sortIndex = 0
  for (const entry of sortable) {
    const item = entry.item
    const index = entry.index
    const key = listItemKey(item) || `${item.displayName}-${index}`
    const isTitle = item.renderType === 'title'
    const isSeparator = item.renderType === 'separator'
    const selectedRow = selected.has(key) || selectedKeys.some((token) => listItemMatchesToken(item, token))
    const hovered = options.hoveredKey === key
    const focused = options.focusedKey === key || Boolean((item as ListRecord).focused)
    const info: Record<string, unknown> = {
      rowData: item,
      data: item,
      index,
      isHovering: hovered,
      isSelected: selectedRow,
      isFocused: focused,
      isDisabled: Boolean(node.disabled || item.disabled),
      isSeparator,
      isTitle,
    }
    if (item.visible === false) {
      sortIndex += 1
      continue
    }
    if (config.isVisible.trim()) {
      const customVisible = callListFunction(config.isVisible, ['info', 'data', 'view'], [info, node, view])
      if (customVisible !== undefined && !customVisible) {
        sortIndex += 1
        continue
      }
    }
    let disabled = Boolean(node.disabled || item.disabled)
    if (!disabled && config.isDisabled.trim()) {
      const customDisabled = callListFunction(config.isDisabled, ['info', 'data', 'view'], [info, node, view])
      if (customDisabled !== undefined) disabled = Boolean(customDisabled)
    }
    let selectable = !isSeparator && !disabled
    if (config.isSelectable.trim()) {
      const customSelectable = callListFunction(config.isSelectable, ['info', 'data', 'view'], [info, node, view])
      if (customSelectable !== undefined) selectable = Boolean(customSelectable) && !isSeparator
    }
    let height = isTitle ? Math.max(8, num(config.titleStyle.rowHeight, 40)) : Math.max(8, config.rowHeight)
    if (!isTitle && !isSeparator && config.getRowHeight.trim()) {
      const customHeight = callListFunction(config.getRowHeight, ['info', 'data', 'view'], [info, node, view])
      const n = Number(customHeight)
      if (Number.isFinite(n) && n > 0) height = n
    }
    const rawText = item.displayName || item.name
    const text = isSeparator ? '' : formatListText(rawText, item, config, node, info)
    const focusActive = focused && (Boolean(config.checkMode) || !selectedRow)
    const stateStyle = disabled ? config.disabledStyle : focusActive ? config.focusStyle : selectedRow ? config.selectStyle : hovered ? config.hoverStyle : {}
    const labelStyle = isTitle ? mergeStyle(config.labelStyle, config.titleStyle) : config.labelStyle
    let labelColor = str(stateStyle.labelColor, '') || str(labelStyle.color, 'rgb(255,255,255)')
    if (config.labelStyle.getColor.trim()) {
      const customColor = callListFunction(config.labelStyle.getColor, ['info', 'data', 'view'], [info, node, view])
      if (customColor !== undefined && customColor !== null && String(customColor).trim()) labelColor = String(customColor)
    }
    const labelFont = parseListFont(str(stateStyle.font, '') || str(labelStyle.font, '14px arial, sans-serif'))
    const labelAlign = (() => {
      const v = str(labelStyle.align, 'left')
      return v === 'center' || v === 'right' ? v : 'left'
    })()
    const labelOverflow = str(labelStyle.overflow, 'clip')
    const lineHeightRaw = num(labelStyle.lineHeight, 0)
    const labelLineHeight = lineHeightRaw > 0 ? lineHeightRaw : Math.max(labelFont.fontSize, Math.round(labelFont.fontSize * 1.2))
    const labelShadow = {
      color: str(stateStyle.labelShadowColor, str(labelStyle.shadowColor, '')),
      blur: num(labelStyle.shadowBlur, 0),
      offsetX: num(labelStyle.shadowOffsetX, 0),
      offsetY: num(labelStyle.shadowOffsetY, 0),
    }
    let background = ''
    if (isTitle) background = str(config.titleStyle.background, '')
    else if (disabled) background = str(config.disabledStyle.background, '')
    else if (focusActive) background = str(config.focusStyle.background, '')
    else if (selectedRow) background = str(config.selectStyle.background, '')
    else if (hovered) background = str(config.hoverStyle.background, '')
    else background = item.rowBackground || (config.rowBackgroundPattern[(sortIndex % 2)] ?? '')
    if (!background && config.rowBackgroundPattern.length > 0) background = config.rowBackgroundPattern[sortIndex % config.rowBackgroundPattern.length] ?? ''
    const visualMapped = !isTitle && !isSeparator && !disabled ? resolveVisualMapColor(config.visualMap, item) : null
    if (visualMapped) {
      if (visualMapped.target === 'labelColor') labelColor = visualMapped.color
      else if (!selectedRow && !focused && !hovered) background = visualMapped.color
    }
    const stateBackgroundImage = str(stateStyle.rowBackgroundImage, '')
    const alternateImage = bool(config.rowBackgroundStyle?.alternateEnabled, false) && sortIndex % 2 === 1
      ? str(config.rowBackgroundStyle?.alternateBackgroundImage, '')
      : ''
    const backgroundImage = stateBackgroundImage || item.rowBackgroundImage || str(config.rowBackgroundImage, '') || alternateImage || (rowBackgroundByLevelImage(config, item) || '')
    let icon = item.icon || item.rowIcon || str(config.rowIcon, '') || str(iconStyle.icon, '')
    if (iconStyle.getIcon.trim()) {
      const customIcon = callListFunction(iconStyle.getIcon, ['info', 'data', 'view'], [info, node, view])
      if (customIcon !== undefined && customIcon !== null && String(customIcon).trim()) icon = String(customIcon)
    }
    let badges = item.badges.length > 0 ? item.badges : []
    if (badgeStyle.getBadges.trim()) {
      const customBadges = callListFunction(badgeStyle.getBadges, ['info', 'data', 'view'], [info, node, view])
      if (Array.isArray(customBadges)) badges = parseBadges(customBadges)
    }
    const width = node.width - borderWidth * 2
    const innerX = padLeft
    const innerY = padTop
    const checkVisible = Boolean(config.checkMode) && !isTitle && !isSeparator && !(bool(checkStyle.hideWhenUnselectable, false) && !selectable)
    const checkW = checkVisible ? num(checkStyle.width, 15) : 0
    const checkH = checkVisible ? num(checkStyle.height, 15) : 0
    const checkGap = checkVisible ? num(checkStyle.rightGap, 6) : 0
    const checkOffsetX = checkVisible ? num(checkStyle.offsetX, 0) : 0
    const checkOffsetY = checkVisible ? num(checkStyle.offsetY, 0) : 0
    const rowIcon = isTitle ? '' : icon
    const iconW = rowIcon ? Math.max(1, num(iconStyle.width, 12)) : 0
    const iconH = rowIcon ? Math.max(1, num(iconStyle.height, 12)) : 0
    const iconGap = rowIcon ? num(iconStyle.rightGap, 6) : 0
    const iconOffsetX = num(iconStyle.offsetX, 0)
    const iconOffsetY = num(iconStyle.offsetY, 0)
    const indent = isTitle ? num(config.titleStyle.indent, 0) : 0
    const checkRect = checkVisible
      ? {
          x: innerX + checkOffsetX,
          y: (height - checkH) / 2 + checkOffsetY,
          width: checkW,
          height: checkH,
        }
      : null
    const iconX = innerX + (checkVisible ? checkW + checkGap : 0) + indent + iconOffsetX
    const iconRect = {
      x: iconX,
      y: (height - iconH) / 2 + iconOffsetY,
      width: iconW,
      height: iconH,
    }
    const labelX = iconX + (rowIcon ? iconW + iconGap : 0)
    const labelRect = {
      x: labelX,
      y: innerY,
      width: Math.max(1, width - labelX - padRight),
      height: Math.max(1, height - padTop - padBottom),
    }
    const badgeW = num(badgeStyle.width, 16)
    const badgeH = num(badgeStyle.height, 16)
    const badgeGap = num(badgeStyle.gap, 6)
    const badgeRightGap = num(badgeStyle.rightGap, 10)
    const badgeRects: ListResolvedRow['badgeRects'] = []
    const totalBadges = badges.length
    if (totalBadges > 0 && !isSeparator) {
      let bx = width - padRight - badgeRightGap - badgeW
      for (let bi = totalBadges - 1; bi >= 0; bi -= 1) {
        badgeRects.unshift({
          x: bx,
          y: (height - badgeH) / 2,
          width: badgeW,
          height: badgeH,
          badge: badges[bi]!,
        })
        bx -= badgeW + badgeGap
      }
      labelRect.width = Math.max(1, labelRect.width - (totalBadges * (badgeW + badgeGap)))
    }
    let separatorLine: ListResolvedRow['separatorLine'] = null
    if (isSeparator) {
      const [, spRight, , spLeft] = spacing(config.separatorStyle.padding, [8, 20, 8, 20])
      const lineY = height / 2
      separatorLine = {
        x: spLeft,
        y: lineY,
        width: Math.max(1, width - spLeft - spRight),
        color: str(config.separatorStyle.color, 'rgba(138,204,255,0.2)'),
        strokeWidth: Math.max(0, num(config.separatorStyle.width, 1)),
        pattern: Array.isArray(config.separatorStyle.pattern) ? config.separatorStyle.pattern.map((v) => Number(v) || 0) : [],
        cap: str(config.separatorStyle.cap, 'round'),
      }
    }
    rows.push({
      item,
      index,
      sortIndex,
      key,
      y,
      height,
      width: Math.max(1, width),
      innerX,
      innerY,
      isTitle,
      isSeparator,
      disabled,
      selectable,
      selected: selectedRow,
      hovered,
      focused,
      text,
      labelColor,
      labelFont,
      labelAlign,
      labelOverflow,
      labelLineHeight,
      labelShadow,
      background,
      backgroundImage,
      rowClipRadius: Math.max(0, num(config.rowClipRadius, 0)),
      icon: rowIcon,
      iconBlend: item.iconBlend || str(iconStyle.iconBlend, ''),
      iconRect,
      iconGap,
      checkRect,
      labelRect,
      badges,
      badgeRects,
      separatorLine,
    })
    y += height + (rowLineColor && rowLineWidth > 0 ? rowLineWidth : 0)
    sortIndex += 1
  }
  const contentHeight = rows.length > 0 ? y - (rowLineColor && rowLineWidth > 0 ? rowLineWidth : 0) : 0
  const viewportHeight = Math.max(1, node.height - borderWidth * 2)
  const scrollable = bool(scroll.scrollable, true)
  const scrollbarVisible = scrollable && contentHeight > viewportHeight + 0.5
  return {
    config,
    items,
    rows,
    selectedKeys,
    width: node.width,
    height: node.height,
    contentHeight,
    contentWidth: Math.max(1, node.width - borderWidth * 2),
    scrollbarWidth: scrollbarVisible ? scrollbarWidth : 0,
    scrollbarGap,
    scrollbarVisible,
    rowLineWidth: rowLineColor ? rowLineWidth : 0,
  }
}

function rowBackgroundByLevelImage(config: ListConfig, item: ListItemData): string {
  if (!config.rowBackgroundByLevel) return ''
  const level = typeof item.level === 'number' ? item.level : 0
  if (level === 0) return ''
  return config.rowBackgroundStyle?.alternateBackgroundImage ? str(config.rowBackgroundStyle.alternateBackgroundImage, '') : ''
}

export function runListHandleEvent(
  node: Node2D,
  event: { type: string; kind?: string; nativeEvent?: unknown; value?: string; item?: ListItemData; index?: number },
): void {
  const items = getListItems(node)
  runNodeComponentEvent(
    node,
    {
      kind: event.kind ?? event.type,
      ...event,
      data: event.item,
      rowData: event.item,
      selectedValues: getSelectedListKeys(node, items),
    },
    { width: node.width, height: node.height, id: node.id, name: node.name },
  )
}

export function listPaddingX(config: ListConfig, fallback = 10): number {
  const p = config.rowPadding
  if (Array.isArray(p)) {
    const right = num(p[1], fallback)
    const left = num(p[3], fallback)
    return Math.max(left, right)
  }
  return fallback
}

export function listLabelVisual(config: ListConfig, node: Node2D, state: 'normal' | 'hover' | 'select' | 'disabled') {
  const label = config.labelStyle
  const styleMap = state === 'disabled' ? config.disabledStyle : state === 'hover' ? config.hoverStyle : state === 'select' ? config.selectStyle : {}
  const color = state === 'normal'
    ? str(label.color, str(node.textColor, 'rgb(255,255,255)'))
    : str(styleMap.labelColor, str(label.color, str(node.textColor, 'rgb(255,255,255)')))
  const font = str(label.font, '14px arial, sans-serif')
  const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(font)
  const fontSize = sizeMatch ? Number(sizeMatch[1]) : Math.max(10, Number(node.fontSize) || 14)
  return { color, font, fontSize, align: str(label.align, node.textAlign ?? 'left') }
}

export function serializeListItemsForBinding(items: ListItemData[]): Array<Record<string, unknown>> {
  return items.map((item) => {
    const out: Record<string, unknown> = { displayName: item.displayName }
    if (item.icon) out.icon = item.icon
    if (item.rowIcon) out.rowIcon = item.rowIcon
    if (item.rowBackgroundImage) out.rowBackgroundImage = item.rowBackgroundImage
    if (item.renderType) out.renderType = item.renderType
    if (item.badges.length > 0) out.badges = item.badges
    return out
  })
}

export function listItemsToStorage(items: ListItemData[]): { items: string[]; itemProps: ListRecord[] } {
  return {
    items: items.map((item) => item.displayName || item.name),
    itemProps: items.map((item) => {
      const props: ListRecord = {}
      for (const [key, value] of Object.entries(item)) {
        if (key === 'displayName') continue
        if (key === 'checked' || key === 'selected') continue
        if (value === '' || value === undefined || value === null) continue
        if (key === 'name' && value === item.displayName) continue
        if (key === 'tag' && value === item.name) continue
        if (key === 'visible' && value === true) continue
        if (key === 'disabled' && value === false) continue
        if (key === 'renderType' && value === '') continue
        if (key === 'badges' && Array.isArray(value) && value.length === 0) continue
        if (key === 'expand' && value === false) continue
        if (key === 'toolTip' && value === '') continue
        props[key] = value
      }
      return props
    }),
  }
}
