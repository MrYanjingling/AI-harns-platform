import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'
import { callListFunction } from './listStyle'
import { createLoadingStyle } from './loadingStyle'

export type IconGroupRecord = Record<string, any>
function asRecord(v: unknown): IconGroupRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as IconGroupRecord) : {} }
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
function merge(base: IconGroupRecord, raw: unknown): IconGroupRecord { return { ...base, ...asRecord(raw) } }

export const DEFAULT_ICON_GROUP_ITEMS = ['icon1', 'icon2', 'icon3', 'icon4', 'icon5', 'icon6']

export function createDefaultIconGroupItems(): string[] {
  return [...DEFAULT_ICON_GROUP_ITEMS]
}

export interface IconGroupConfig {
  [key: string]: unknown
  padding: [number, number, number, number]
  background: string
  backgroundImage: string
  hGap: number
  vGap: number
  align: 'left' | 'center' | 'right'
  vAlign: 'top' | 'middle' | 'bottom'
  nowrap: boolean
  vertical: boolean
  multiple: boolean
  cancelableWhenSingle: boolean
  draggable: boolean
  droppable: boolean
  loading: boolean
  loadingStyle: IconGroupRecord
  transition: IconGroupRecord
  iconStyle: IconGroupRecord
  labelStyle: IconGroupRecord
  borderStyle: IconGroupRecord
  hoverStyle: IconGroupRecord
  selectStyle: IconGroupRecord
  disabledStyle: IconGroupRecord
  emptyStyle: IconGroupRecord
  scrollbarStyle: IconGroupRecord
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  isVisible: string
  isDisabled: string
  isSelectable: string
  draw: string
  isDraggable: string
  isDroppable: string
  handleEvent: string
  itemProps?: IconGroupRecord[]
}

const DEFAULT_ICON_STYLE: IconGroupRecord = {
  icon: 'drawing.star',
  background: '',
  blendColor: '',
  blendMode: 'multiply',
  width: 50,
  height: 50,
  margin: [0, 0, 0, 0],
  backgroundCornerRadius: 0,
}

const DEFAULT_LABEL_STYLE: IconGroupRecord = {
  visible: false,
  font: '12px arial, sans-serif',
  color: 'rgb(0,0,0)',
  align: 'left',
  iconLabelGap: 6,
}

const DEFAULT_BORDER_STYLE: IconGroupRecord = {
  width: 0,
  color: '#ffffff',
  pattern: [],
  cornerRadius: 0,
}

const DEFAULT_HOVER_STYLE: IconGroupRecord = {
  cursor: 'pointer',
  icon: '',
  iconBlendColor: '',
  iconBackground: '',
}

const DEFAULT_SELECT_STYLE: IconGroupRecord = {
  cursor: 'pointer',
  icon: '',
  iconBlendColor: '',
  iconBackground: '',
}

const DEFAULT_DISABLED_STYLE: IconGroupRecord = {
  triggerEvent: false,
  cursor: 'not-allowed',
  icon: '',
  iconBlendColor: '',
  iconBackground: '',
}

const DEFAULT_TRANSITION: IconGroupRecord = {
  enabled: true,
  duration: 500,
  frames: 0,
  easing: '',
}

const DEFAULT_EMPTY_STYLE: IconGroupRecord = {
  label: '',
  image: 'drawing.emptyList',
  width: 32.5,
  height: 33.75,
  offsetX: 0,
  offsetY: 0,
}

const DEFAULT_SCROLLBAR_STYLE: IconGroupRecord = {
  scrollable: true,
  pannable: true,
  scrollbarColor: 'rgba(23,139,255,0.60)',
  scrollbarGap: 0,
  scrollbarWidth: 4,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  autoHideScrollbar: false,
  scrollSpeed: 1,
  momentumScroll: true,
  stopPropagation: false,
  padding: [0, 0, 0, 0],
  trackStyle: { color: '', cornerRadius: 0, extendSize: 0 },
  autoScrollStyle: {
    direction: '',
    step: 1,
    pauseWhenHover: true,
    animationType: 'loop',
    walkDistance: 20,
    pauseDuration: 1000,
  },
}

export function createDefaultIconGroupConfig(): IconGroupConfig {
  return {
    padding: [0, 0, 0, 0],
    background: '',
    backgroundImage: '',
    hGap: 10,
    vGap: 10,
    align: 'left',
    vAlign: 'top',
    nowrap: false,
    vertical: false,
    multiple: false,
    cancelableWhenSingle: true,
    draggable: false,
    droppable: false,
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: { ...DEFAULT_TRANSITION },
    iconStyle: { ...DEFAULT_ICON_STYLE, margin: [...DEFAULT_ICON_STYLE.margin] },
    labelStyle: { ...DEFAULT_LABEL_STYLE },
    borderStyle: { ...DEFAULT_BORDER_STYLE, pattern: [] },
    hoverStyle: { ...DEFAULT_HOVER_STYLE },
    selectStyle: { ...DEFAULT_SELECT_STYLE },
    disabledStyle: { ...DEFAULT_DISABLED_STYLE },
    emptyStyle: { ...DEFAULT_EMPTY_STYLE },
    scrollbarStyle: {
      ...DEFAULT_SCROLLBAR_STYLE,
      padding: [...DEFAULT_SCROLLBAR_STYLE.padding],
      trackStyle: { ...DEFAULT_SCROLLBAR_STYLE.trackStyle },
      autoScrollStyle: { ...DEFAULT_SCROLLBAR_STYLE.autoScrollStyle },
    },
    toolTipEnabled: true,
    toolTipFormatter: '',
    getToolTipFormatter: '',
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    isVisible: '',
    isDisabled: '',
    isSelectable: '',
    draw: '',
    isDraggable: '',
    isDroppable: '',
    handleEvent: '',
    itemProps: [],
  }
}

function normalizeIconStyle(raw: unknown, base: IconGroupRecord): IconGroupRecord {
  const r = merge(base, raw)
  return {
    ...r,
    icon: str(r.icon, str(base.icon, 'drawing.star')),
    background: str(r.background, str(base.background, '')),
    blendColor: str(r.blendColor, str(base.blendColor, '')),
    blendMode: str(r.blendMode, str(base.blendMode, 'multiply')),
    width: Math.max(1, num(r.width, num(base.width, 50))),
    height: Math.max(1, num(r.height, num(base.height, 50))),
    margin: pad4(r.margin, pad4(base.margin, [0, 0, 0, 0])),
    backgroundCornerRadius: Math.max(0, num(r.backgroundCornerRadius, num(base.backgroundCornerRadius, 0))),
  }
}

function normalizeLabelStyle(raw: unknown, base: IconGroupRecord): IconGroupRecord {
  const r = merge(base, raw)
  const alignRaw = str(r.align, str(base.align, 'left'))
  return {
    ...r,
    visible: bool(r.visible, bool(base.visible, false)),
    font: str(r.font, str(base.font, '12px arial, sans-serif')),
    color: str(r.color, str(base.color, 'rgb(0,0,0)')),
    align: alignRaw === 'center' || alignRaw === 'right' ? alignRaw : 'left',
    iconLabelGap: num(r.iconLabelGap, num(base.iconLabelGap, 6)),
  }
}

function normalizeBorderStyle(raw: unknown, base: IconGroupRecord): IconGroupRecord {
  const r = merge(base, raw)
  let pattern = r.pattern
  if (typeof pattern === 'string') {
    pattern = pattern.split(',').map((v) => Number(v.trim())).filter((v) => Number.isFinite(v) && v > 0)
  } else if (!Array.isArray(pattern)) {
    pattern = []
  }
  return {
    ...r,
    width: Math.max(0, num(r.width, num(base.width, 0))),
    color: str(r.color, str(base.color, '#ffffff')),
    pattern,
    cornerRadius: Math.max(0, num(r.cornerRadius, num(base.cornerRadius, 0))),
  }
}

function normalizeStateStyle(raw: unknown, base: IconGroupRecord, disabled = false): IconGroupRecord {
  const r = merge(base, raw)
  return {
    ...r,
    ...(disabled ? { triggerEvent: bool(r.triggerEvent, bool(base.triggerEvent, false)) } : {}),
    cursor: str(r.cursor, str(base.cursor, disabled ? 'not-allowed' : 'pointer')),
    icon: str(r.icon, str(base.icon, '')),
    iconBlendColor: str(r.iconBlendColor, str(base.iconBlendColor, '')),
    iconBackground: str(r.iconBackground, str(base.iconBackground, '')),
  }
}

export function resolveIconGroupConfig(widgetConfig: Record<string, any> | undefined): IconGroupConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.iconGroupConfig && typeof wc.iconGroupConfig === 'object' ? asRecord(wc.iconGroupConfig) : wc
  const base = createDefaultIconGroupConfig()
  const alignRaw = str(raw.align, base.align)
  const vAlignRaw = str(raw.vAlign, base.vAlign)
  const loadingRaw = asRecord(raw.loadingStyle)
  const transitionRaw = asRecord(raw.transition)
  const emptyRaw = asRecord(raw.emptyStyle)
  const scrollbarRaw = asRecord(raw.scrollbarStyle)
  const trackRaw = asRecord(scrollbarRaw.trackStyle)
  const autoScrollRaw = asRecord(scrollbarRaw.autoScrollStyle)
  const autoDirectionRaw = str(autoScrollRaw.direction, str((base.scrollbarStyle.autoScrollStyle as IconGroupRecord).direction, ''))
  const animationTypeRaw = str(autoScrollRaw.animationType, str((base.scrollbarStyle.autoScrollStyle as IconGroupRecord).animationType, 'loop'))
  const out: IconGroupConfig = {
    padding: pad4(raw.padding ?? wc.iconPadding, base.padding),
    background: str(raw.background, base.background),
    backgroundImage: str(raw.backgroundImage, base.backgroundImage),
    hGap: Math.max(0, num(raw.hGap ?? wc.iconGap, base.hGap)),
    vGap: Math.max(0, num(raw.vGap, base.vGap)),
    align: alignRaw === 'center' || alignRaw === 'right' ? alignRaw : 'left',
    vAlign: vAlignRaw === 'middle' || vAlignRaw === 'bottom' ? vAlignRaw : 'top',
    nowrap: bool(raw.nowrap, base.nowrap),
    vertical: bool(raw.vertical ?? wc.vertical, base.vertical),
    multiple: bool(raw.multiple ?? wc.multiple, base.multiple),
    cancelableWhenSingle: bool(raw.cancelableWhenSingle ?? wc.cancelableWhenSingle, base.cancelableWhenSingle),
    draggable: bool(raw.draggable, base.draggable),
    droppable: bool(raw.droppable, base.droppable),
    loading: bool(raw.loading ?? raw.l, base.loading),
    loadingStyle: createLoadingStyle(loadingRaw, base.loadingStyle),
    transition: {
      ...merge(base.transition, transitionRaw),
      enabled: bool(transitionRaw.enabled, bool(base.transition.enabled, true)),
      duration: Math.max(0, num(transitionRaw.duration, num(base.transition.duration, 500))),
      frames: Math.max(0, num(transitionRaw.frames, num(base.transition.frames, 0))),
      easing: str(transitionRaw.easing, str(base.transition.easing, '')),
    },
    iconStyle: normalizeIconStyle(raw.iconStyle, base.iconStyle),
    labelStyle: normalizeLabelStyle(raw.labelStyle, base.labelStyle),
    borderStyle: normalizeBorderStyle(raw.borderStyle, base.borderStyle),
    hoverStyle: normalizeStateStyle(raw.hoverStyle, base.hoverStyle, false),
    selectStyle: normalizeStateStyle(raw.selectStyle, base.selectStyle, false),
    disabledStyle: normalizeStateStyle(raw.disabledStyle, base.disabledStyle, true),
    emptyStyle: {
      ...merge(base.emptyStyle, emptyRaw),
      label: str(emptyRaw.label, str(base.emptyStyle.label, '')),
      image: str(emptyRaw.image, str(base.emptyStyle.image, 'drawing.emptyList')),
      width: Math.max(0, num(emptyRaw.width, num(base.emptyStyle.width, 32.5))),
      height: Math.max(0, num(emptyRaw.height, num(base.emptyStyle.height, 33.75))),
      offsetX: num(emptyRaw.offsetX, num(base.emptyStyle.offsetX, 0)),
      offsetY: num(emptyRaw.offsetY, num(base.emptyStyle.offsetY, 0)),
    },
    scrollbarStyle: {
      ...merge(base.scrollbarStyle, scrollbarRaw),
      scrollbarColor: str(scrollbarRaw.scrollbarColor, str(base.scrollbarStyle.scrollbarColor, 'rgba(23,139,255,0.60)')),
      scrollbarGap: Math.max(0, num(scrollbarRaw.scrollbarGap, num(base.scrollbarStyle.scrollbarGap, 0))),
      scrollbarWidth: Math.max(1, num(scrollbarRaw.scrollbarWidth, num(base.scrollbarStyle.scrollbarWidth, 4))),
      scrollbarWidthAbsolute: bool(scrollbarRaw.scrollbarWidthAbsolute, bool(base.scrollbarStyle.scrollbarWidthAbsolute, false)),
      scrollbarInteractiveSize: Math.max(1, num(scrollbarRaw.scrollbarInteractiveSize, num(base.scrollbarStyle.scrollbarInteractiveSize, 6))),
      scrollSpeed: Math.max(0, num(scrollbarRaw.scrollSpeed, num(base.scrollbarStyle.scrollSpeed, 1))),
      scrollable: bool(scrollbarRaw.scrollable, bool(base.scrollbarStyle.scrollable, true)),
      pannable: bool(scrollbarRaw.pannable, bool(base.scrollbarStyle.pannable, true)),
      autoHideScrollbar: bool(scrollbarRaw.autoHideScrollbar, bool(base.scrollbarStyle.autoHideScrollbar, false)),
      momentumScroll: bool(scrollbarRaw.momentumScroll, bool(base.scrollbarStyle.momentumScroll, true)),
      stopPropagation: bool(scrollbarRaw.stopPropagation, bool(base.scrollbarStyle.stopPropagation, false)),
      padding: pad4(scrollbarRaw.padding, pad4(base.scrollbarStyle.padding, [0, 0, 0, 0])),
      trackStyle: {
        ...merge(base.scrollbarStyle.trackStyle, trackRaw),
        color: str(trackRaw.color, str((base.scrollbarStyle.trackStyle as IconGroupRecord).color, '')),
        cornerRadius: Math.max(0, num(trackRaw.cornerRadius, num((base.scrollbarStyle.trackStyle as IconGroupRecord).cornerRadius, 0))),
        extendSize: Math.max(0, num(trackRaw.extendSize, num((base.scrollbarStyle.trackStyle as IconGroupRecord).extendSize, 0))),
      },
      autoScrollStyle: {
        ...merge(base.scrollbarStyle.autoScrollStyle, autoScrollRaw),
        direction: autoDirectionRaw === 'h' || autoDirectionRaw === 'v' ? autoDirectionRaw : '',
        step: Math.max(0, num(autoScrollRaw.step, num((base.scrollbarStyle.autoScrollStyle as IconGroupRecord).step, 1))),
        pauseWhenHover: bool(autoScrollRaw.pauseWhenHover, bool((base.scrollbarStyle.autoScrollStyle as IconGroupRecord).pauseWhenHover, true)),
        animationType: animationTypeRaw === 'pingpong' || animationTypeRaw === 'walk-stop' ? animationTypeRaw : 'loop',
        walkDistance: Math.max(0, num(autoScrollRaw.walkDistance, num((base.scrollbarStyle.autoScrollStyle as IconGroupRecord).walkDistance, 20))),
        pauseDuration: Math.max(0, num(autoScrollRaw.pauseDuration, num((base.scrollbarStyle.autoScrollStyle as IconGroupRecord).pauseDuration, 1000))),
      },
    },
    toolTipEnabled: bool(raw.toolTipEnabled ?? wc.toolTipEnabled, base.toolTipEnabled),
    toolTipFormatter: str(raw.toolTipFormatter ?? raw.toolTip ?? wc.toolTipFormatter ?? wc.toolTip, base.toolTipFormatter),
    getToolTipFormatter: str(raw.getToolTipFormatter ?? raw.toolTipFormatterCode ?? wc.getToolTipFormatter, base.getToolTipFormatter),
    toolTipImage: str(raw.toolTipImage ?? wc.toolTipImage, base.toolTipImage),
    getToolTipSize: str(raw.getToolTipSize ?? raw.toolTipSizeCode, base.getToolTipSize),
    getToolTipAttr: str(raw.getToolTipAttr ?? raw.toolTipAttrCode, base.getToolTipAttr),
    isVisible: str(raw.isVisible, base.isVisible),
    isDisabled: str(raw.isDisabled, base.isDisabled),
    isSelectable: str(raw.isSelectable, base.isSelectable),
    draw: str(raw.draw, base.draw),
    isDraggable: str(raw.isDraggable, base.isDraggable),
    isDroppable: str(raw.isDroppable, base.isDroppable),
    handleEvent: str(raw.handleEvent, base.handleEvent),
  }
  if (Array.isArray(raw.itemProps)) out.itemProps = raw.itemProps as IconGroupRecord[]
  return out
}

export interface IconGroupItemData {
  index: number
  key: string
  name: string
  displayName: string
  tag: string
  icon: string
  visible: boolean
  disabled: boolean
  selected: boolean
  selectable: boolean
  draggable: boolean
  droppable: boolean
  prop: IconGroupRecord
  iconStyle: IconGroupRecord
  hoverStyle: IconGroupRecord
  selectStyle: IconGroupRecord
  disabledStyle: IconGroupRecord
}

export interface IconGroupResolvedItem extends IconGroupItemData {
  outerX: number
  outerY: number
  outerWidth: number
  outerHeight: number
  x: number
  y: number
  width: number
  height: number
  hovered: boolean
  state: 'normal' | 'hover' | 'select' | 'disabled'
  stateStyle: IconGroupRecord
  effectiveIcon: string
  effectiveBlendColor: string
  effectiveIconBackground: string
  blendMode: string
}

export interface IconGroupLayout {
  config: IconGroupConfig
  items: IconGroupResolvedItem[]
  allItems: IconGroupItemData[]
  contentWidth: number
  contentHeight: number
  offsetX: number
  offsetY: number
  width: number
  height: number
  overflowX: boolean
  overflowY: boolean
  scrollMaxX: number
  scrollMaxY: number
}

function itemName(raw: unknown, index: number): string {
  if (typeof raw === 'string') return raw
  const r = asRecord(raw)
  return str(r.name ?? r.displayName ?? r.label, `icon${index + 1}`)
}

export function getIconGroupItemData(node: Node2D): IconGroupItemData[] {
  const wc = (node.widgetConfig ?? {}) as IconGroupRecord
  const config = resolveIconGroupConfig(wc)
  const rawItems = Array.isArray(wc.items) && wc.items.length > 0 ? wc.items : DEFAULT_ICON_GROUP_ITEMS
  const rawProps = Array.isArray(config.itemProps) ? config.itemProps : []
  const selectedTokens = String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const result: IconGroupItemData[] = []
  rawItems.forEach((raw, index) => {
    const rawRec = asRecord(raw)
    const prop = asRecord(rawProps[index])
    const name = itemName(raw, index)
    const displayName = str(prop.displayName ?? rawRec.displayName ?? name, name)
    const tag = str(prop.tag ?? rawRec.tag, '')
    const icon = str(prop.icon ?? rawRec.icon, '')
    const iconStyle = normalizeIconStyle(prop.iconStyle ?? rawRec.iconStyle, config.iconStyle)
    const hoverStyle = normalizeStateStyle(prop.hoverStyle ?? rawRec.hoverStyle, config.hoverStyle, false)
    const selectStyle = normalizeStateStyle(prop.selectStyle ?? rawRec.selectStyle, config.selectStyle, false)
    const disabledStyle = normalizeStateStyle(prop.disabledStyle ?? rawRec.disabledStyle, config.disabledStyle, true)
    const key = `${name}:${index}`
    const baseSelected = selectedTokens.includes(name) || selectedTokens.includes(displayName) || bool(prop.selected ?? rawRec.selected, false)
    const baseVisible = prop.visible !== false && rawRec.visible !== false
    const baseDisabled = bool(prop.disabled ?? rawRec.disabled, false)
    const info: Record<string, unknown> = {
      index,
      data: { name, displayName, tag, icon, ...prop },
      isHovering: false,
      isSelected: baseSelected,
      isDisabled: baseDisabled,
    }
    let visible = baseVisible
    if (visible && config.isVisible.trim()) {
      const custom = callListFunction(config.isVisible, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined) visible = Boolean(custom)
    }
    let disabled = baseDisabled
    if (!disabled && config.isDisabled.trim()) {
      const custom = callListFunction(config.isDisabled, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined) disabled = Boolean(custom)
    }
    let selectable = !disabled
    if (config.isSelectable.trim()) {
      const custom = callListFunction(config.isSelectable, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined) selectable = Boolean(custom) && !disabled
    }
    let draggable = config.draggable
    if (config.isDraggable.trim()) {
      const custom = callListFunction(config.isDraggable, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined) draggable = Boolean(custom)
    }
    let droppable = config.droppable
    if (config.isDroppable.trim()) {
      const custom = callListFunction(config.isDroppable, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined) droppable = Boolean(custom)
    }
    result.push({
      index,
      key,
      name,
      displayName,
      tag,
      icon,
      visible,
      disabled,
      selected: baseSelected,
      selectable,
      draggable,
      droppable,
      prop,
      iconStyle,
      hoverStyle,
      selectStyle,
      disabledStyle,
    })
  })
  return result
}

export function resolveIconGroupLayout(
  node: Node2D,
  options: { hoveredKey?: string | null; scrollX?: number; scrollY?: number } = {},
): IconGroupLayout {
  const wc = (node.widgetConfig ?? {}) as IconGroupRecord
  const config = resolveIconGroupConfig(wc)
  const allItems = getIconGroupItemData(node)
  const visibleItems = allItems.filter((item) => item.visible)
  const pad = config.padding
  const innerX = pad[3]
  const innerY = pad[0]
  const innerW = Math.max(1, node.width - pad[1] - pad[3])
  const innerH = Math.max(1, node.height - pad[0] - pad[2])
  type FlowEntry = { item: IconGroupItemData; outerW: number; outerH: number; margin: [number, number, number, number] }
  const entries: FlowEntry[] = visibleItems.map((item) => {
    const iconW = Math.max(1, num(item.iconStyle.width, 50))
    const iconH = Math.max(1, num(item.iconStyle.height, 50))
    const margin = pad4(item.iconStyle.margin, [0, 0, 0, 0])
    return { item, outerW: iconW + margin[1] + margin[3], outerH: iconH + margin[0] + margin[2], margin }
  })
  const columns: FlowEntry[][] = []
  const rows: FlowEntry[][] = []
  if (config.vertical) {
    let current: FlowEntry[] = []
    let currentHeight = 0
    for (const entry of entries) {
      const nextHeight = currentHeight === 0 ? entry.outerH : currentHeight + config.vGap + entry.outerH
      if (!config.nowrap && current.length > 0 && nextHeight > innerH) {
        columns.push(current)
        current = []
        currentHeight = 0
      }
      current.push(entry)
      currentHeight = currentHeight === 0 ? entry.outerH : currentHeight + config.vGap + entry.outerH
    }
    if (current.length > 0) columns.push(current)
  } else {
    let current: FlowEntry[] = []
    let currentWidth = 0
    for (const entry of entries) {
      const nextWidth = currentWidth === 0 ? entry.outerW : currentWidth + config.hGap + entry.outerW
      if (!config.nowrap && current.length > 0 && nextWidth > innerW) {
        rows.push(current)
        current = []
        currentWidth = 0
      }
      current.push(entry)
      currentWidth = currentWidth === 0 ? entry.outerW : currentWidth + config.hGap + entry.outerW
    }
    if (current.length > 0) rows.push(current)
  }
  let contentWidth = 0
  let contentHeight = 0
  if (config.vertical) {
    contentWidth = columns.reduce((sum, col, idx) => sum + Math.max(0, ...col.map((e) => e.outerW)) + (idx > 0 ? config.hGap : 0), 0)
    contentHeight = columns.reduce((m, col) => Math.max(m, col.reduce((sum, e, idx) => sum + e.outerH + (idx > 0 ? config.vGap : 0), 0)), 0)
    const offsetX = innerX + (config.align === 'left' ? 0 : config.align === 'right' ? Math.max(0, innerW - contentWidth) : Math.max(0, (innerW - contentWidth) / 2))
    const offsetY = innerY + (config.vAlign === 'top' ? 0 : config.vAlign === 'bottom' ? Math.max(0, innerH - contentHeight) : Math.max(0, (innerH - contentHeight) / 2))
    const resolved: IconGroupResolvedItem[] = []
    let x = offsetX
    for (const col of columns) {
      const colWidth = Math.max(0, ...col.map((e) => e.outerW))
      let y = offsetY
      for (const entry of col) {
        resolved.push(makeResolvedItem(entry, x, y, options.hoveredKey ?? null))
        y += entry.outerH + config.vGap
      }
      x += colWidth + config.hGap
    }
    const overflowX = contentWidth > innerW + 0.5
    const overflowY = contentHeight > innerH + 0.5
    return {
      config,
      items: resolved,
      allItems,
      contentWidth,
      contentHeight,
      offsetX,
      offsetY,
      width: node.width,
      height: node.height,
      overflowX,
      overflowY,
      scrollMaxX: Math.max(0, contentWidth - innerW),
      scrollMaxY: Math.max(0, contentHeight - innerH),
    }
  }
  contentWidth = rows.reduce((m, row) => Math.max(m, row.reduce((sum, e, idx) => sum + e.outerW + (idx > 0 ? config.hGap : 0), 0)), 0)
  contentHeight = rows.reduce((sum, row, idx) => sum + Math.max(0, ...row.map((e) => e.outerH)) + (idx > 0 ? config.vGap : 0), 0)
  const offsetX = innerX + (config.align === 'left' ? 0 : config.align === 'right' ? Math.max(0, innerW - contentWidth) : Math.max(0, (innerW - contentWidth) / 2))
  const offsetY = innerY + (config.vAlign === 'top' ? 0 : config.vAlign === 'bottom' ? Math.max(0, innerH - contentHeight) : Math.max(0, (innerH - contentHeight) / 2))
  const resolved: IconGroupResolvedItem[] = []
  let y = offsetY
  for (const row of rows) {
    const rowHeight = Math.max(0, ...row.map((e) => e.outerH))
    let x = offsetX
    for (const entry of row) {
      resolved.push(makeResolvedItem(entry, x, y, options.hoveredKey ?? null))
      x += entry.outerW + config.hGap
    }
    y += rowHeight + config.vGap
  }
  const overflowX = contentWidth > innerW + 0.5
  const overflowY = contentHeight > innerH + 0.5
  return {
    config,
    items: resolved,
    allItems,
    contentWidth,
    contentHeight,
    offsetX,
    offsetY,
    width: node.width,
    height: node.height,
    overflowX,
    overflowY,
    scrollMaxX: Math.max(0, contentWidth - innerW),
    scrollMaxY: Math.max(0, contentHeight - innerH),
  }
}

function makeResolvedItem(entry: { item: IconGroupItemData; outerW: number; outerH: number; margin: [number, number, number, number] }, outerX: number, outerY: number, hoveredKey: string | null): IconGroupResolvedItem {
  const { item, margin } = entry
  const iconW = Math.max(1, num(item.iconStyle.width, 50))
  const iconH = Math.max(1, num(item.iconStyle.height, 50))
  const hovered = hoveredKey === item.key && !item.disabled
  const state: IconGroupResolvedItem['state'] = item.disabled ? 'disabled' : item.selected ? 'select' : hovered ? 'hover' : 'normal'
  const stateStyle = state === 'disabled' ? item.disabledStyle : state === 'select' ? item.selectStyle : state === 'hover' ? item.hoverStyle : {}
  const effectiveIcon = str(stateStyle.icon, '') || item.icon || str(item.iconStyle.icon, 'drawing.star')
  const effectiveBlendColor = str(stateStyle.iconBlendColor, '') || str(item.iconStyle.blendColor, '')
  const effectiveIconBackground = str(stateStyle.iconBackground, '') || str(item.iconStyle.background, '')
  return {
    ...item,
    outerX,
    outerY,
    outerWidth: entry.outerW,
    outerHeight: entry.outerH,
    x: outerX + margin[3],
    y: outerY + margin[0],
    width: iconW,
    height: iconH,
    hovered,
    state,
    stateStyle,
    effectiveIcon,
    effectiveBlendColor,
    effectiveIconBackground,
    blendMode: str(item.iconStyle.blendMode, 'multiply'),
  }
}

export function parseIconGroupBindingPayload(raw: unknown): {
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

const ICON_GROUP_BINDING_STYLE_KEYS = ['iconStyle', 'hoverStyle', 'selectStyle', 'disabledStyle'] as const

function cloneIconGroupRecord(value: unknown): IconGroupRecord | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const out: IconGroupRecord = {}
  for (const [key, item] of Object.entries(value as IconGroupRecord)) {
    if (Array.isArray(item)) out[key] = item.map((v) => (v && typeof v === 'object' ? cloneIconGroupRecord(v) : v))
    else if (item && typeof item === 'object') out[key] = cloneIconGroupRecord(item)
    else out[key] = item
  }
  return out
}

export function mergeIconGroupBindingItems(
  rawItems: unknown,
  staticItems: IconGroupItemData[] = [],
): { items: string[]; itemProps: IconGroupRecord[] } {
  let value = rawItems
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return { items: [], itemProps: [] }
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return { items: [], itemProps: [] }
      }
    } else {
      return { items: [], itemProps: [] }
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    value = obj.items ?? obj.dataModel ?? obj.data ?? obj.datas
  }
  if (!Array.isArray(value)) return { items: [], itemProps: [] }
  const existing = Array.isArray(staticItems) ? staticItems : []
  const template = existing[0]
  const used = new Set<number>()
  let fallbackCursor = 0
  const identityKeys = ['id', 'name', 'displayName', 'tag'] as const
  const findStatic = (rec: Record<string, unknown> | null, text: string): number => {
    if (rec) {
      for (const key of identityKeys) {
        const candidate = rec[key]
        if (candidate === undefined || candidate === null || candidate === '') continue
        const found = existing.findIndex((item, idx) => {
          if (used.has(idx)) return false
          const raw = item as unknown as Record<string, unknown>
          const prop = item.prop ?? {}
          return String(raw[key] ?? prop[key] ?? '') === String(candidate)
        })
        if (found >= 0) return found
      }
    } else if (text) {
      const found = existing.findIndex((item, idx) => !used.has(idx) && (item.name === text || item.displayName === text || item.tag === text))
      if (found >= 0) return found
    }
    for (let idx = fallbackCursor; idx < existing.length; idx += 1) {
      if (!used.has(idx)) {
        fallbackCursor = idx + 1
        return idx
      }
    }
    return -1
  }
  const items: string[] = []
  const itemProps: IconGroupRecord[] = []
  value.forEach((entry, index) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : null
    const text = typeof entry === 'string' || typeof entry === 'number' ? String(entry) : ''
    const matchIndex = findStatic(rec, text)
    const matched = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    const prop: IconGroupRecord = matched
      ? { ...(cloneIconGroupRecord(matched.prop) ?? {}) }
      : {}
    if (matched) {
      if (prop.displayName === undefined && matched.displayName && matched.displayName !== matched.name) prop.displayName = matched.displayName
      if (prop.tag === undefined && matched.tag) prop.tag = matched.tag
      if (prop.icon === undefined && matched.icon) prop.icon = matched.icon
    } else if (template) {
      const templateProp = template.prop ?? {}
      for (const key of ICON_GROUP_BINDING_STYLE_KEYS) {
        const styleValue = templateProp[key]
        if (styleValue === undefined) continue
        const cloned = cloneIconGroupRecord(styleValue)
        if (cloned) prop[key] = cloned
      }
    }
    let itemName = matched ? matched.name : ''
    if (rec) {
      if (rec.id !== undefined) prop.id = rec.id === null ? '' : String(rec.id)
      if (rec.name !== undefined) itemName = rec.name === null ? '' : String(rec.name)
      const displayRaw = rec.displayName ?? rec.label ?? rec.title
      if (displayRaw !== undefined) prop.displayName = displayRaw === null ? '' : String(displayRaw)
      if (rec.tag !== undefined) prop.tag = rec.tag === null ? '' : String(rec.tag)
      if (rec.icon !== undefined) prop.icon = rec.icon === null ? '' : String(rec.icon)
      if (rec.toolTip !== undefined) prop.toolTip = rec.toolTip === null ? '' : String(rec.toolTip)
      if (rec.value !== undefined) prop.value = rec.value
    } else if (text) {
      if (!itemName) itemName = text
      if (matched && matched.displayName !== matched.name && prop.displayName === undefined) prop.displayName = matched.displayName
    }
    if (!itemName) {
      const displayFallback = prop.displayName !== undefined ? String(prop.displayName) : ''
      itemName = displayFallback || `icon${index + 1}`
    }
    items.push(itemName)
    itemProps.push(prop)
  })
  return { items, itemProps }
}

export function getSelectedIconGroupValues(node: Node2D): string[] {
  return String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean)
}

export function runIconGroupHandleEvent(
  node: Node2D,
  event: {
    type?: string
    kind?: string
    nativeEvent?: unknown
    item?: IconGroupItemData | null
    index?: number
    oldValue?: string
    newValue?: string
    [key: string]: unknown
  },
): void {
  const selectedValues = getSelectedIconGroupValues(node)
  const view = {
    width: node.width,
    height: node.height,
    id: node.id,
    name: node.name,
    selectedValues,
    value: node.selectedOption ?? '',
  }
  runNodeComponentEvent(
    node,
    {
      kind: event.kind ?? event.type ?? 'change',
      type: event.type ?? event.kind ?? 'change',
      selectedValues,
      value: node.selectedOption ?? '',
      ...event,
    },
    view,
  )
}

export function iconGroupTooltipText(node: Node2D, item: IconGroupItemData): string {
  const config = resolveIconGroupConfig(node.widgetConfig ?? {})
  if (!config.toolTipEnabled) return ''
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const info = {
    data: item,
    item,
    index: item.index,
    label: item.displayName,
    tag: item.tag,
    isSelected: item.selected,
    isDisabled: item.disabled,
    isHovering: true,
  }
  let text = str(item.prop.toolTip, '')
  if (config.toolTipFormatter.trim()) {
    text = config.toolTipFormatter.replace(/\{a\}/g, item.displayName).replace(/\{value\}/g, item.displayName).replace(/\{tag\}/g, item.tag)
  }
  if (config.getToolTipFormatter.trim()) {
    const custom = callListFunction(config.getToolTipFormatter, ['info', 'data', 'view'], [info, item, view])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}
