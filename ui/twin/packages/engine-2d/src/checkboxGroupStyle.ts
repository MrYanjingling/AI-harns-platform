import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

export type CheckboxGroupFontParts = {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export interface CheckboxGroupOption {
  name: string
  displayName: string
  tag?: string
  toolTip?: string
  checked?: boolean
  disabled?: boolean
  visible?: boolean
  icon?: string
  [key: string]: unknown
}

export interface CheckboxGroupIconStyle {
  orientation: 'left' | 'right' | 'top' | 'bottom'
  gap: number
  checkIcon: string
  uncheckIcon: string
  width: number
  height: number
  draw: string
}

export interface CheckboxGroupLabelStyle {
  color: string
  font: string
  formatter: string
  getFormatter: string
  getColor: string
  draw: string
  rich: unknown
}

export interface CheckboxGroupItemStyle {
  padding: [number, number, number, number]
  backgroundImage: string
  width: number
  height: number
}

export interface CheckboxGroupStateStyle {
  labelColor: string
  cursor: string
}

export interface CheckboxGroupScrollbarStyle {
  scrollbarColor: string
  scrollbarGap: number
  scrollbarWidth: number
  scrollbarWidthAbsolute: boolean
  scrollbarInteractiveSize: number
  scrollSpeed: number
  padding: [number, number, number, number]
  scrollable: boolean
  pannable: boolean
  autoHideScrollbar: boolean
  momentumScroll: boolean
  stopPropagation: boolean
}

export interface CheckboxGroupConfig {
  valueMode: boolean
  value: string[]
  datas: CheckboxGroupOption[]
  fixedHeight: number
  cancelableWhenSingle: boolean
  multiple: boolean
  disabled: boolean
  triggerByIcon: boolean
  hGap: number
  vGap: number
  align: 'left' | 'center' | 'right'
  vAlign: 'top' | 'middle' | 'bottom'
  padding: [number, number, number, number]
  boxDirection: string
  gridAlign: boolean
  getItemSize: string
  isDisabled: string
  isVisible: string
  toolTipEnabled: boolean
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  handleEvent: string
  iconStyle: CheckboxGroupIconStyle
  labelStyle: CheckboxGroupLabelStyle
  itemStyle: CheckboxGroupItemStyle
  hoverStyle: CheckboxGroupStateStyle
  selectStyle: CheckboxGroupStateStyle
  disabledStyle: CheckboxGroupStateStyle
  scrollbarStyle: CheckboxGroupScrollbarStyle
  emptyStyle: { image: string; text: string }
}

export const DEFAULT_CHECKBOX_GROUP_CHECK_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'%3E%3Cdefs%3E%3ClinearGradient id='b' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23D9EEFF'/%3E%3Cstop offset='1' stop-color='%23D9EEFF' stop-opacity='0'/%3E%3C/linearGradient%3E%3Cfilter id='s' x='-30%25' y='-30%25' width='160%25' height='170%25'%3E%3CfeDropShadow dx='0' dy='1.4' stdDeviation='0.7' flood-color='%233087C9'/%3E%3C/filter%3E%3C/defs%3E%3Crect x='0.5' y='0.5' width='13' height='13' rx='1.5' fill='%235BB5F9' stroke='%23589EF8' stroke-width='0.8' filter='url(%23s)'/%3E%3Cpath d='M11.31 4.12L5.56 9.88 4.12 8.44 2.69 7' fill='none' stroke='%23ffffff' stroke-width='1.2' stroke-miterlimit='4'/%3E%3C/svg%3E"
export const DEFAULT_CHECKBOX_GROUP_UNCHECK_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'%3E%3Crect x='0.5' y='0.5' width='13' height='13' rx='1.5' fill='%23ffffff' stroke='%23e4e7ed' stroke-width='1'/%3E%3C/svg%3E"

export const DEFAULT_CHECKBOX_GROUP_ICON_STYLE: CheckboxGroupIconStyle = {
  orientation: 'left',
  gap: 10,
  checkIcon: DEFAULT_CHECKBOX_GROUP_CHECK_ICON,
  uncheckIcon: DEFAULT_CHECKBOX_GROUP_UNCHECK_ICON,
  width: 14,
  height: 14,
  draw: '',
}

export const DEFAULT_CHECKBOX_GROUP_LABEL_STYLE: CheckboxGroupLabelStyle = {
  color: 'rgba(163,215,255,0.6)',
  font: '14px arial, sans-serif',
  formatter: '',
  getFormatter: '',
  getColor: '',
  draw: '',
  rich: [],
}

export const DEFAULT_CHECKBOX_GROUP_ITEM_STYLE: CheckboxGroupItemStyle = {
  padding: [0, 0, 0, 0],
  backgroundImage: '',
  width: 0,
  height: 0,
}

export const DEFAULT_CHECKBOX_GROUP_HOVER_STYLE: CheckboxGroupStateStyle = {
  labelColor: '#5bb5f9',
  cursor: 'pointer',
}

export const DEFAULT_CHECKBOX_GROUP_SELECT_STYLE: CheckboxGroupStateStyle = {
  labelColor: 'rgb(255,255,255)',
  cursor: 'pointer',
}

export const DEFAULT_CHECKBOX_GROUP_DISABLED_STYLE: CheckboxGroupStateStyle = {
  labelColor: 'rgba(120,128,136,0.6)',
  cursor: 'not-allowed',
}

export const DEFAULT_CHECKBOX_GROUP_SCROLLBAR_STYLE: CheckboxGroupScrollbarStyle = {
  scrollbarColor: 'rgba(91,181,249,0.28)',
  scrollbarGap: 0,
  scrollbarWidth: 5,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0],
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
}

export const DEFAULT_CHECKBOX_GROUP_CONFIG: CheckboxGroupConfig = {
  valueMode: false,
  value: [],
  datas: [],
  fixedHeight: 0,
  cancelableWhenSingle: false,
  multiple: true,
  disabled: false,
  triggerByIcon: false,
  hGap: 12,
  vGap: 8,
  align: 'left',
  vAlign: 'middle',
  padding: [10, 10, 10, 10],
  boxDirection: 'left-top',
  gridAlign: false,
  getItemSize: '',
  isDisabled: '',
  isVisible: '',
  toolTipEnabled: true,
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  handleEvent: '',
  iconStyle: { ...DEFAULT_CHECKBOX_GROUP_ICON_STYLE },
  labelStyle: { ...DEFAULT_CHECKBOX_GROUP_LABEL_STYLE },
  itemStyle: { ...DEFAULT_CHECKBOX_GROUP_ITEM_STYLE, padding: [0, 0, 0, 0] },
  hoverStyle: { ...DEFAULT_CHECKBOX_GROUP_HOVER_STYLE },
  selectStyle: { ...DEFAULT_CHECKBOX_GROUP_SELECT_STYLE },
  disabledStyle: { ...DEFAULT_CHECKBOX_GROUP_DISABLED_STYLE },
  scrollbarStyle: { ...DEFAULT_CHECKBOX_GROUP_SCROLLBAR_STYLE, padding: [0, 0, 0, 0] },
  emptyStyle: { image: '', text: '' },
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : value === null || value === undefined ? fallback : String(value)
}
export function normalizeCheckboxGroupSpacing(value: unknown, fallback: [number, number, number, number] = [0, 0, 0, 0]): [number, number, number, number] {
  if (Array.isArray(value)) {
    const n = value.map((v) => num(v, 0))
    return [n[0] ?? fallback[0], n[1] ?? n[0] ?? fallback[1], n[2] ?? n[0] ?? fallback[2], n[3] ?? n[1] ?? n[0] ?? fallback[3]]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  if (typeof value === 'string' && value.trim()) {
    const list = value.split(/[,\s]+/).map((v) => Number(v)).filter((v) => Number.isFinite(v))
    if (list.length) return normalizeCheckboxGroupSpacing(list, fallback)
  }
  return [...fallback] as [number, number, number, number]
}

export function parseCheckboxGroupFont(raw: unknown, fallback = '14px arial, sans-serif'): CheckboxGroupFontParts {
  const value = (str(raw, fallback) || fallback).trim()
  const sizeMatch = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(value)
  const fontSize = sizeMatch ? Number(sizeMatch[1]) || 14 : 14
  const fontFamily = sizeMatch ? sizeMatch[2]!.trim() : value.replace(/^\d+(?:\.\d+)?(?:px)?\s*/, '') || 'arial, sans-serif'
  const lower = value.toLowerCase()
  return {
    fontSize,
    fontFamily,
    fontWeight: /bold/.test(lower) ? 'bold' : 'normal',
    fontStyle: /italic|oblique/.test(lower) ? 'italic' : 'normal',
  }
}

export function createDefaultCheckboxGroupData(locale: string = 'zh-CN'): CheckboxGroupOption[] {
  const en = locale === 'en-US'
  return [1, 2, 3].map((n) => ({
    name: `option_${n}`,
    displayName: en ? `Option ${n}` : `选项${n}`,
    tag: `option_${n}`,
    toolTip: '',
    checked: false,
    disabled: false,
    visible: true,
  }))
}

export function normalizeCheckboxGroupData(value: unknown, fallback: CheckboxGroupOption[] = []): CheckboxGroupOption[] {
  if (!Array.isArray(value)) return fallback.map((item) => ({ ...item }))
  const result: CheckboxGroupOption[] = []
  value.forEach((entry, idx) => {
    if (typeof entry === 'string' || typeof entry === 'number') {
      const text = String(entry).trim()
      if (!text) return
      result.push({
        name: text,
        displayName: text,
        tag: text,
        toolTip: '',
        checked: false,
        disabled: false,
        visible: true,
      })
      return
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return
    const rec = entry as Record<string, unknown>
    const label = str(rec.displayName ?? rec.label ?? rec.name ?? rec.value ?? rec.title, '').trim() || `选项${idx + 1}`
    const name = str(rec.name ?? rec.value ?? rec.tag ?? label, label).trim() || label
    result.push({
      ...rec,
      name,
      displayName: label,
      tag: str(rec.tag ?? name, name),
      toolTip: str(rec.toolTip ?? rec.tooltip, ''),
      checked: bool(rec.checked, false),
      disabled: bool(rec.disabled, false),
      visible: rec.visible === undefined ? true : bool(rec.visible, true),
      ...(typeof rec.icon === 'string' ? { icon: rec.icon } : {}),
    })
  })
  return result.length > 0 ? result : fallback.map((item) => ({ ...item }))
}

export function checkboxGroupDataToOptions(data: CheckboxGroupOption[]): string[] {
  return data.map((item) => item.displayName || item.name)
}

export function mergeCheckboxGroupBindingData(
  raw: unknown,
  staticData: CheckboxGroupOption[],
): CheckboxGroupOption[] {
  if (!Array.isArray(raw)) return []
  const used = new Set<number>()
  const template = staticData[0]
  const result: CheckboxGroupOption[] = []
  raw.forEach((entry, index) => {
    const normalized = normalizeCheckboxGroupData([entry], [])[0]
    if (!normalized) return
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? (entry as Record<string, unknown>)
      : null
    const incomingName = rec ? String(rec.name ?? rec.value ?? '').trim() : normalized.name
    const incomingTag = rec ? String(rec.tag ?? '').trim() : (normalized.tag ?? '')
    const incomingDisplayName = rec
      ? String(rec.displayName ?? rec.label ?? rec.title ?? '').trim()
      : normalized.displayName
    let matchIndex = -1
    if (incomingName) matchIndex = staticData.findIndex((item, i) => !used.has(i) && item.name === incomingName)
    if (matchIndex < 0 && incomingTag) matchIndex = staticData.findIndex((item, i) => !used.has(i) && (item.tag ?? '') === incomingTag)
    if (matchIndex < 0 && incomingDisplayName) matchIndex = staticData.findIndex((item, i) => !used.has(i) && item.displayName === incomingDisplayName)
    if (matchIndex < 0 && index < staticData.length && !used.has(index)) matchIndex = index
    const staticItem = matchIndex >= 0 ? staticData[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    if (staticItem) {
      const out: CheckboxGroupOption = { ...staticItem }
      const hasName = !rec || rec.name !== undefined || rec.value !== undefined
      const hasTag = !rec || rec.tag !== undefined
      const hasDisplayName = !rec || rec.displayName !== undefined || rec.label !== undefined || rec.title !== undefined
      if (hasName) out.name = normalized.name
      if (hasDisplayName) out.displayName = normalized.displayName
      if (hasTag) out.tag = normalized.tag ?? normalized.name
      if (rec && (rec.checked !== undefined || rec.selected !== undefined)) out.checked = normalized.checked
      result.push(out)
      return
    }
    const next: CheckboxGroupOption = {
      name: normalized.name,
      displayName: normalized.displayName,
      tag: normalized.tag ?? normalized.name,
      toolTip: '',
      checked: rec && (rec.checked !== undefined || rec.selected !== undefined) ? normalized.checked : false,
      disabled: false,
      visible: true,
    }
    if (template) {
      if (template.labelStyle !== undefined) next.labelStyle = template.labelStyle
      if (template.iconStyle !== undefined) next.iconStyle = template.iconStyle
    }
    result.push(next)
  })
  return result
}

export function getCheckboxGroupData(node: Node2D): CheckboxGroupOption[] {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const cfg = resolveCheckboxGroupConfig(wc)
  if (cfg.valueMode && cfg.datas.length > 0) return normalizeCheckboxGroupData(cfg.datas, [])
  const raw = wc.checkboxGroupData ?? node.dropdownData ?? node.options
  if (Array.isArray(raw) && raw.length > 0) return normalizeCheckboxGroupData(raw, [])
  return normalizeCheckboxGroupData(raw, createDefaultCheckboxGroupData())
}

export function optionMatchesCheckboxToken(option: CheckboxGroupOption, token: string): boolean {
  const value = token.trim()
  if (!value) return false
  return [option.name, option.displayName, option.tag, option.label, option.value]
    .filter((v): v is string => typeof v === 'string')
    .some((v) => v === value)
}

export function getSelectedCheckboxValues(node: Node2D, data?: CheckboxGroupOption[], config?: CheckboxGroupConfig): string[] {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const cfg = config ?? resolveCheckboxGroupConfig(wc)
  const items = data ?? getCheckboxGroupData(node)
  let raw = ''
  if (typeof node.selectedOption === 'string') raw = node.selectedOption
  else if (Array.isArray(cfg.value)) raw = cfg.value.map((v) => String(v)).join(',')
  else if (typeof cfg.value === 'string') raw = cfg.value
  else {
    const checked = items.filter((item) => item.checked).map((item) => item.name)
    if (checked.length > 0) return checked
  }
  const tokens = raw.split(',').map((v) => v.trim()).filter(Boolean)
  return tokens
}

export function syncCheckboxGroupSelection(
  data: CheckboxGroupOption[],
  selectedValues: string[],
): CheckboxGroupOption[] {
  return data.map((item) => ({
    ...item,
    checked: selectedValues.some((token) => optionMatchesCheckboxToken(item, token)),
  }))
}

export function resolveCheckboxGroupConfig(widgetConfig: Record<string, unknown> | undefined): CheckboxGroupConfig {
  const wc = widgetConfig ?? {}
  const nested = asRecord(wc.checkboxGroupConfig)
  const icon = asRecord(nested.iconStyle)
  const label = asRecord(nested.labelStyle)
  const item = asRecord(nested.itemStyle)
  const hover = asRecord(nested.hoverStyle)
  const select = asRecord(nested.selectStyle)
  const disabled = asRecord(nested.disabledStyle)
  const scrollbar = asRecord(nested.scrollbarStyle)
  const empty = asRecord(nested.emptyStyle)
  const legacyVertical = bool(wc.vertical, false)
  const boxDirection = str(nested.boxDirection, legacyVertical ? 'top-left' : DEFAULT_CHECKBOX_GROUP_CONFIG.boxDirection)
  const valueRaw = nested.value ?? wc.value ?? nodeValueFromLegacy(wc)
  const value = Array.isArray(valueRaw)
    ? valueRaw.map((v) => String(v))
    : typeof valueRaw === 'string'
      ? valueRaw.split(',').map((v) => v.trim()).filter(Boolean)
      : []
  const hGap = num(nested.hGap, num(wc.gap, DEFAULT_CHECKBOX_GROUP_CONFIG.hGap))
  const paddingRaw = nested.padding ?? (wc.inputPadding !== undefined ? [num(wc.inputPadding, 10)] : undefined)
  return {
    ...DEFAULT_CHECKBOX_GROUP_CONFIG,
    valueMode: bool(nested.valueMode, false),
    value,
    datas: normalizeCheckboxGroupData(nested.datas, []),
    fixedHeight: num(nested.fixedHeight, num(wc.rowHeight, DEFAULT_CHECKBOX_GROUP_CONFIG.fixedHeight)),
    cancelableWhenSingle: bool(nested.cancelableWhenSingle, bool(wc.cancelableWhenSingle, false)),
    multiple: bool(nested.multiple, bool(wc.multiple, true)),
    disabled: bool(nested.disabled, false),
    triggerByIcon: bool(nested.triggerByIcon, bool(wc.triggerByIcon, false)),
    hGap,
    vGap: num(nested.vGap, DEFAULT_CHECKBOX_GROUP_CONFIG.vGap),
    align: nested.align === 'center' || nested.align === 'right' ? nested.align : 'left',
    vAlign: nested.vAlign === 'top' || nested.vAlign === 'bottom' ? nested.vAlign : 'middle',
    padding: normalizeCheckboxGroupSpacing(paddingRaw, DEFAULT_CHECKBOX_GROUP_CONFIG.padding),
    boxDirection,
    gridAlign: bool(nested.gridAlign, false),
    getItemSize: str(nested.getItemSize, ''),
    isDisabled: str(nested.isDisabled, ''),
    isVisible: str(nested.isVisible, ''),
    toolTipEnabled: bool(nested.toolTipEnabled, true),
    toolTipImage: str(nested.toolTipImage, ''),
    getToolTipSize: str(nested.getToolTipSize, ''),
    getToolTipAttr: str(nested.getToolTipAttr, ''),
    handleEvent: str(nested.handleEvent ?? wc.handleEvent ?? wc.inputHandleEventCode, ''),
    iconStyle: {
      ...DEFAULT_CHECKBOX_GROUP_ICON_STYLE,
      orientation:
        icon.orientation === 'right' || icon.orientation === 'top' || icon.orientation === 'bottom'
          ? icon.orientation
          : 'left',
      gap: num(icon.gap, DEFAULT_CHECKBOX_GROUP_ICON_STYLE.gap),
      checkIcon: str(icon.checkIcon, DEFAULT_CHECKBOX_GROUP_ICON_STYLE.checkIcon),
      uncheckIcon: str(icon.uncheckIcon, DEFAULT_CHECKBOX_GROUP_ICON_STYLE.uncheckIcon),
      width: Math.max(1, num(icon.width, DEFAULT_CHECKBOX_GROUP_ICON_STYLE.width)),
      height: Math.max(1, num(icon.height, DEFAULT_CHECKBOX_GROUP_ICON_STYLE.height)),
      draw: str(icon.draw, ''),
    },
    labelStyle: {
      ...DEFAULT_CHECKBOX_GROUP_LABEL_STYLE,
      color: str(label.color, DEFAULT_CHECKBOX_GROUP_LABEL_STYLE.color),
      font: str(label.font, DEFAULT_CHECKBOX_GROUP_LABEL_STYLE.font),
      formatter: str(label.formatter, ''),
      getFormatter: str(label.getFormatter, ''),
      getColor: str(label.getColor, ''),
      draw: str(label.draw, ''),
      rich: label.rich ?? [],
    },
    itemStyle: {
      ...DEFAULT_CHECKBOX_GROUP_ITEM_STYLE,
      padding: normalizeCheckboxGroupSpacing(item.padding, [0, 0, 0, 0]),
      backgroundImage: str(item.backgroundImage, ''),
      width: Math.max(0, num(item.width, 0)),
      height: Math.max(0, num(item.height, 0)),
    },
    hoverStyle: {
      ...DEFAULT_CHECKBOX_GROUP_HOVER_STYLE,
      labelColor: str(hover.labelColor, DEFAULT_CHECKBOX_GROUP_HOVER_STYLE.labelColor),
      cursor: str(hover.cursor, 'pointer'),
    },
    selectStyle: {
      ...DEFAULT_CHECKBOX_GROUP_SELECT_STYLE,
      labelColor: str(select.labelColor, DEFAULT_CHECKBOX_GROUP_SELECT_STYLE.labelColor),
      cursor: str(select.cursor, 'pointer'),
    },
    disabledStyle: {
      ...DEFAULT_CHECKBOX_GROUP_DISABLED_STYLE,
      labelColor: str(disabled.labelColor, DEFAULT_CHECKBOX_GROUP_DISABLED_STYLE.labelColor),
      cursor: str(disabled.cursor, DEFAULT_CHECKBOX_GROUP_DISABLED_STYLE.cursor),
    },
    scrollbarStyle: {
      ...DEFAULT_CHECKBOX_GROUP_SCROLLBAR_STYLE,
      scrollbarColor: str(scrollbar.scrollbarColor, DEFAULT_CHECKBOX_GROUP_SCROLLBAR_STYLE.scrollbarColor),
      scrollbarGap: Math.max(0, num(scrollbar.scrollbarGap, 0)),
      scrollbarWidth: Math.max(0, num(scrollbar.scrollbarWidth, 5)),
      scrollbarWidthAbsolute: bool(scrollbar.scrollbarWidthAbsolute, false),
      scrollbarInteractiveSize: Math.max(0, num(scrollbar.scrollbarInteractiveSize, 6)),
      scrollSpeed: Math.max(0, num(scrollbar.scrollSpeed, 1)),
      padding: normalizeCheckboxGroupSpacing(scrollbar.padding, [0, 0, 0, 0]),
      scrollable: bool(scrollbar.scrollable, true),
      pannable: bool(scrollbar.pannable, true),
      autoHideScrollbar: bool(scrollbar.autoHideScrollbar, false),
      momentumScroll: bool(scrollbar.momentumScroll, true),
      stopPropagation: bool(scrollbar.stopPropagation, false),
    },
    emptyStyle: {
      image: str(empty.image, ''),
      text: str(empty.text, ''),
    },
  }
}

function nodeValueFromLegacy(wc: Record<string, unknown>): unknown {
  return wc.checkboxValue ?? wc.selectedOption
}

export function callCheckboxGroupFunction(code: string | undefined, argNames: string[], args: unknown[]): any {
  const trimmed = (code ?? '').trim()
  if (!trimmed) return undefined
  try {
    let fn: Function | null = null
    try {
      const expr = new Function(`return (${trimmed})`)()
      if (typeof expr === 'function') fn = expr
    } catch {
      // fallback to function body
    }
    if (!fn) fn = new Function(...argNames, trimmed)
    return fn(...args)
  } catch (error) {
    console.warn('[checkbox-button] function failed:', error)
    return undefined
  }
}

export type CheckboxGroupViewContext = { width: number; height: number; id?: string; name?: string }

export function makeCheckboxGroupView(node: Node2D): CheckboxGroupViewContext {
  return { width: node.width, height: node.height, id: node.id, name: node.name }
}

export interface CheckboxGroupResolvedItem {
  option: CheckboxGroupOption
  index: number
  label: string
  rawLabel: string
  checked: boolean
  disabled: boolean
  visible: boolean
  labelColor: string
  labelFont: CheckboxGroupFontParts
  itemBackgroundImage: string
  padding: [number, number, number, number]
  iconWidth: number
  iconHeight: number
  iconGap: number
  orientation: CheckboxGroupIconStyle['orientation']
  checkIcon: string
  uncheckIcon: string
  optionIcon: string
  optionIconGap: number
  optionIconWidth: number
  optionIconHeight: number
  width: number
  height: number
  x: number
  y: number
  rect: { x: number; y: number; width: number; height: number }
  iconRect: { x: number; y: number; width: number; height: number }
  optionIconRect: { x: number; y: number; width: number; height: number }
  labelRect: { x: number; y: number; width: number; height: number }
  iconDraw: string
  labelDraw: string
}

let measureCanvas: HTMLCanvasElement | null = null
export function measureCheckboxGroupText(text: string, font: CheckboxGroupFontParts): number {
  const line = text.split('\n')[0] ?? ''
  if (!line) return 0
  if (typeof document === 'undefined') return line.length * font.fontSize * 0.58
  try {
    measureCanvas ??= document.createElement('canvas')
    const ctx = measureCanvas.getContext('2d')
    if (!ctx) return line.length * font.fontSize * 0.58
    ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
    return ctx.measureText(line).width
  } catch {
    return line.length * font.fontSize * 0.58
  }
}

function formatCheckboxLabel(raw: string, option: CheckboxGroupOption, config: CheckboxGroupConfig, node: Node2D): string {
  const view = makeCheckboxGroupView(node)
  const info = {
    data: option,
    option,
    node,
    value: option.name,
    rawText: raw,
  }
  const labelStyle = config.labelStyle
  if (labelStyle.getFormatter?.trim()) {
    const formatted = callCheckboxGroupFunction(labelStyle.getFormatter, ['info', 'data', 'view'], [info, node, view])
    if (formatted !== undefined && formatted !== null) return String(formatted)
  }
  const template = labelStyle.formatter?.trim()
  if (!template) return raw
  return template.replace(/\{([a-zA-Z0-9_]+)(?:\|([^}]*))?\}/g, (_m, key: string, fallback?: string) => {
    if (key === 'a' || key === 'raw' || key === 'text' || key === 'label') return raw
    if (key === 'value' || key === 'name') return option.name
    if (key === 'tag') return option.tag ?? ''
    if (key === 'toolTip') return option.toolTip ?? ''
    const v = (option as Record<string, unknown>)[key]
    return v === undefined || v === null ? fallback ?? '' : String(v)
  })
}

export function resolveCheckboxGroupItem(node: Node2D, config: CheckboxGroupConfig, data: CheckboxGroupOption[], options?: { hoveredIndex?: number; forceVisible?: boolean }): CheckboxGroupResolvedItem[] {
  const view = makeCheckboxGroupView(node)
  const tokens = getSelectedCheckboxValues(node, data, config)
  const globalDisabled = Boolean(node.disabled || config.disabled)
  const font = parseCheckboxGroupFont(config.labelStyle.font)
  const icon = config.iconStyle
  const result: CheckboxGroupResolvedItem[] = []
  data.forEach((option, index) => {
    const info = { data: option, option, node, index, checked: tokens.some((token) => optionMatchesCheckboxToken(option, token)) }
    let visible = option.visible !== false
    if (config.isVisible.trim()) {
      const customVisible = callCheckboxGroupFunction(config.isVisible, ['info', 'data', 'view'], [info, node, view])
      if (customVisible !== undefined) visible = Boolean(customVisible)
    }
    if (!options?.forceVisible && !visible) return
    let disabled = globalDisabled || Boolean(option.disabled)
    if (!disabled && config.isDisabled.trim()) {
      const customDisabled = callCheckboxGroupFunction(config.isDisabled, ['info', 'data', 'view'], [info, node, view])
      if (customDisabled !== undefined) disabled = Boolean(customDisabled)
    }
    const rawLabel = option.displayName || option.name
    const label = formatCheckboxLabel(rawLabel, option, config, node)
    const checked = tokens.some((token) => optionMatchesCheckboxToken(option, token))
    const hovered = options?.hoveredIndex === index
    let labelColor = disabled
      ? config.disabledStyle.labelColor
      : checked
        ? config.selectStyle.labelColor
        : hovered
          ? config.hoverStyle.labelColor
          : config.labelStyle.color
    if (config.labelStyle.getColor?.trim()) {
      const customColor = callCheckboxGroupFunction(config.labelStyle.getColor, ['info', 'data', 'view'], [info, node, view])
      if (customColor !== undefined && customColor !== null && String(customColor).trim()) labelColor = String(customColor)
    }
    const labelFont = font
    const labelWidth = Math.max(0, measureCheckboxGroupText(label, labelFont))
    const lineHeight = Math.max(labelFont.fontSize, Math.round(labelFont.fontSize * 1.25))
    const labelHeight = label.split('\n').length * lineHeight
    const itemStyle = config.itemStyle
    const pad = itemStyle.padding
    const iconW = Math.max(1, icon.width)
    const iconH = Math.max(1, icon.height)
    const orientation = icon.orientation
    const optionIcon = typeof option.icon === 'string' ? option.icon.trim() : ''
    const optionIconGap = optionIcon ? Math.min(6, Math.max(2, icon.gap / 2)) : 0
    const optionIconWidth = optionIcon ? iconW : 0
    const optionIconHeight = optionIcon ? iconH : 0
    let width =
      orientation === 'top' || orientation === 'bottom'
        ? Math.max(iconW, optionIconWidth + optionIconGap + labelWidth) + pad[1] + pad[3]
        : iconW + icon.gap + optionIconWidth + optionIconGap + labelWidth + pad[1] + pad[3]
    let height =
      orientation === 'top' || orientation === 'bottom'
        ? iconH + icon.gap + Math.max(optionIconHeight, labelHeight) + pad[0] + pad[2]
        : Math.max(iconH, optionIconHeight, labelHeight) + pad[0] + pad[2]
    if (config.fixedHeight > 0) height = config.fixedHeight
    if (itemStyle.width > 0) width = itemStyle.width
    if (itemStyle.height > 0) height = itemStyle.height
    if (config.getItemSize.trim()) {
      const size = callCheckboxGroupFunction(
        config.getItemSize,
        ['info', 'data', 'view'],
        [{ size: { width, height }, data: option, params: config }, node, view],
      )
      if (size && typeof size === 'object') {
        const rec = size as { width?: unknown; height?: unknown }
        if (Number.isFinite(Number(rec.width)) && Number(rec.width) > 0) width = Number(rec.width)
        if (Number.isFinite(Number(rec.height)) && Number(rec.height) > 0) height = Number(rec.height)
      }
    }
    width = Math.max(1, width)
    height = Math.max(1, height)
    result.push({
      option,
      index,
      label,
      rawLabel,
      checked,
      disabled,
      visible,
      labelColor,
      labelFont,
      itemBackgroundImage: itemStyle.backgroundImage,
      padding: pad,
      iconWidth: iconW,
      iconHeight: iconH,
      iconGap: icon.gap,
      orientation,
      checkIcon: icon.checkIcon,
      uncheckIcon: icon.uncheckIcon,
      optionIcon,
      optionIconGap,
      optionIconWidth,
      optionIconHeight,
      width,
      height,
      x: 0,
      y: 0,
      rect: { x: 0, y: 0, width, height },
      iconRect: { x: 0, y: 0, width: iconW, height: iconH },
      optionIconRect: { x: 0, y: 0, width: optionIconWidth, height: optionIconHeight },
      labelRect: { x: 0, y: 0, width: labelWidth, height: labelHeight },
      iconDraw: icon.draw,
      labelDraw: config.labelStyle.draw,
    })
  })
  return result
}

export interface CheckboxGroupLayoutResult {
  items: CheckboxGroupResolvedItem[]
  contentWidth: number
  contentHeight: number
  innerWidth: number
  innerHeight: number
  horizontal: boolean
  overflowX: boolean
  overflowY: boolean
}

export function layoutCheckboxGroupItems(
  items: CheckboxGroupResolvedItem[],
  width: number,
  height: number,
  config: CheckboxGroupConfig,
): CheckboxGroupLayoutResult {
  const [padTop, padRight, padBottom, padLeft] = config.padding
  const innerWidth = Math.max(0, width - padLeft - padRight)
  const innerHeight = Math.max(0, height - padTop - padBottom)
  const horizontal = !config.boxDirection.startsWith('top') && !config.boxDirection.startsWith('bottom')
  const reverseMain = config.boxDirection.startsWith('right') || config.boxDirection.startsWith('bottom')
  const reverseCross = config.boxDirection.endsWith('bottom') || config.boxDirection.endsWith('right')
  const hGap = Math.max(0, config.hGap)
  const vGap = Math.max(0, config.vGap)
  const list = items.map((item) => ({ ...item }))
  const rows: CheckboxGroupResolvedItem[][] = []
  if (horizontal) {
    let row: CheckboxGroupResolvedItem[] = []
    let rowWidth = 0
    for (const item of list) {
      const nextWidth = row.length === 0 ? item.width : rowWidth + hGap + item.width
      if (row.length > 0 && nextWidth > innerWidth + 0.5) {
        rows.push(row)
        row = [item]
        rowWidth = item.width
      } else {
        row.push(item)
        rowWidth = nextWidth
      }
    }
    if (row.length > 0) rows.push(row)
  } else {
    let column: CheckboxGroupResolvedItem[] = []
    let columnHeight = 0
    for (const item of list) {
      const nextHeight = column.length === 0 ? item.height : columnHeight + vGap + item.height
      if (column.length > 0 && nextHeight > innerHeight + 0.5) {
        rows.push(column)
        column = [item]
        columnHeight = item.height
      } else {
        column.push(item)
        columnHeight = nextHeight
      }
    }
    if (column.length > 0) rows.push(column)
  }
  const cellWidth = config.gridAlign ? Math.max(0, ...list.map((item) => item.width)) : 0
  const cellHeight = config.gridAlign ? Math.max(0, ...list.map((item) => item.height)) : 0
  let cursorMain = 0
  let contentWidth = 0
  let contentHeight = 0
  if (horizontal) {
    rows.forEach((row, rowIndex) => {
      const ordered = reverseMain ? [...row].reverse() : row
      const rowW = config.gridAlign
        ? ordered.length * cellWidth + Math.max(0, ordered.length - 1) * hGap
        : ordered.reduce((sum, item, idx) => sum + item.width + (idx > 0 ? hGap : 0), 0)
      let x =
        config.align === 'center'
          ? (innerWidth - rowW) / 2
          : config.align === 'right'
            ? innerWidth - rowW
            : 0
      const rowH = config.gridAlign ? cellHeight : Math.max(0, ...ordered.map((item) => item.height))
      const y = cursorMain
      ordered.forEach((item, idx) => {
        const itemCellW = config.gridAlign ? cellWidth : item.width
        const itemX = x + (config.gridAlign ? Math.max(0, (cellWidth - item.width) / 2) : 0)
        const itemY = y + (config.gridAlign ? Math.max(0, (cellHeight - item.height) / 2) : Math.max(0, (rowH - item.height) / 2))
        item.x = padLeft + itemX
        item.y = padTop + itemY
        item.rect = { x: item.x, y: item.y, width: item.width, height: item.height }
        x += itemCellW + (idx < ordered.length - 1 ? hGap : 0)
      })
      contentWidth = Math.max(contentWidth, rowW)
      contentHeight += rowH + (rowIndex > 0 ? vGap : 0)
      cursorMain += rowH + vGap
    })
  } else {
    rows.forEach((col, colIndex) => {
      const ordered = reverseMain ? [...col].reverse() : col
      const colH = config.gridAlign
        ? ordered.length * cellHeight + Math.max(0, ordered.length - 1) * vGap
        : ordered.reduce((sum, item, idx) => sum + item.height + (idx > 0 ? vGap : 0), 0)
      const colW = config.gridAlign ? cellWidth : Math.max(0, ...ordered.map((item) => item.width))
      const x = cursorMain
      const startY = config.vAlign === 'middle' ? (innerHeight - colH) / 2 : config.vAlign === 'bottom' ? innerHeight - colH : 0
      let y = Math.max(0, startY)
      ordered.forEach((item, idx) => {
        const itemCellH = config.gridAlign ? cellHeight : item.height
        const itemX = x + Math.max(0, (colW - item.width) / 2)
        const itemY = y + (config.gridAlign ? Math.max(0, (cellHeight - item.height) / 2) : 0)
        item.x = padLeft + itemX
        item.y = padTop + itemY
        item.rect = { x: item.x, y: item.y, width: item.width, height: item.height }
        y += itemCellH + (idx < ordered.length - 1 ? vGap : 0)
      })
      contentWidth += colW + (colIndex > 0 ? hGap : 0)
      contentHeight = Math.max(contentHeight, colH)
      cursorMain += colW + hGap
    })
  }
  if (horizontal) {
    const totalH = rows.length > 0 ? contentHeight : 0
    const offsetY = config.vAlign === 'middle' ? (innerHeight - totalH) / 2 : config.vAlign === 'bottom' ? innerHeight - totalH : 0
    if (offsetY !== 0) {
      list.forEach((item) => {
        item.y += offsetY
        item.rect = { ...item.rect, y: item.y }
      })
    }
    if (reverseCross) {
      list.forEach((item) => {
        item.x = width - item.x - item.width
        item.rect = { ...item.rect, x: item.x }
      })
    }
  } else {
    const offsetX =
      config.align === 'center'
        ? (innerWidth - contentWidth) / 2
        : config.align === 'right'
          ? innerWidth - contentWidth
          : 0
    if (offsetX !== 0) {
      list.forEach((item) => {
        item.x += offsetX
        item.rect = { ...item.rect, x: item.x }
      })
    }
    if (reverseCross) {
      list.forEach((item) => {
        item.x = width - item.x - item.width
        item.rect = { ...item.rect, x: item.x }
      })
    }
  }
  for (const item of list) {
    const {
      x,
      y,
      width: itemW,
      height: itemH,
      iconWidth,
      iconHeight,
      iconGap,
      optionIcon,
      optionIconGap,
      optionIconWidth,
      optionIconHeight,
      orientation,
      padding,
    } = item
    const innerX = x + padding[3]
    const innerY = y + padding[0]
    const contentW = itemW - padding[1] - padding[3]
    const contentH = itemH - padding[0] - padding[2]
    const labelBox = item.labelRect
    if (orientation === 'top' || orientation === 'bottom') {
      const rowW = optionIconWidth + (optionIcon ? optionIconGap : 0) + labelBox.width
      const rowX = innerX + Math.max(0, (contentW - rowW) / 2)
      const rowY =
        orientation === 'top'
          ? innerY + iconHeight + iconGap + Math.max(0, (Math.max(optionIconHeight, labelBox.height) - labelBox.height) / 2)
          : innerY + contentH - iconHeight - iconGap - Math.max(optionIconHeight, labelBox.height) + Math.max(0, (Math.max(optionIconHeight, labelBox.height) - labelBox.height) / 2)
      item.iconRect = {
        x: innerX + Math.max(0, (contentW - iconWidth) / 2),
        y: orientation === 'top' ? innerY : innerY + contentH - iconHeight,
        width: iconWidth,
        height: iconHeight,
      }
      item.optionIconRect = {
        x: rowX,
        y: rowY - (optionIconHeight - labelBox.height) / 2,
        width: optionIconWidth,
        height: optionIconHeight,
      }
      item.labelRect = {
        x: rowX + optionIconWidth + (optionIcon ? optionIconGap : 0),
        y: rowY,
        width: labelBox.width,
        height: labelBox.height,
      }
    } else {
      const yIcon = innerY + Math.max(0, (contentH - iconHeight) / 2)
      const yOptionIcon = innerY + Math.max(0, (contentH - optionIconHeight) / 2)
      const yLabel = innerY + Math.max(0, (contentH - labelBox.height) / 2)
      if (orientation === 'right') {
        const xIcon = innerX + contentW - iconWidth
        const xOptionIcon = xIcon - (optionIcon ? optionIconGap + optionIconWidth : 0)
        const labelW = Math.max(0, contentW - iconWidth - iconGap - optionIconWidth - (optionIcon ? optionIconGap : 0))
        item.iconRect = { x: xIcon, y: yIcon, width: iconWidth, height: iconHeight }
        item.optionIconRect = { x: xOptionIcon, y: yOptionIcon, width: optionIconWidth, height: optionIconHeight }
        item.labelRect = {
          x: innerX,
          y: yLabel,
          width: labelW,
          height: labelBox.height,
        }
      } else {
        const xIcon = innerX
        const wrapperX = xIcon + iconWidth + iconGap
        const xOptionIcon = wrapperX
        const xLabel = xOptionIcon + optionIconWidth + (optionIcon ? optionIconGap : 0)
        const usedBeforeLabel = iconWidth + iconGap + optionIconWidth + (optionIcon ? optionIconGap : 0)
        item.iconRect = { x: xIcon, y: yIcon, width: iconWidth, height: iconHeight }
        item.optionIconRect = { x: xOptionIcon, y: yOptionIcon, width: optionIconWidth, height: optionIconHeight }
        item.labelRect = {
          x: xLabel,
          y: yLabel,
          width: Math.max(0, contentW - usedBeforeLabel),
          height: labelBox.height,
        }
      }
    }
  }
  return {
    items: list,
    contentWidth,
    contentHeight,
    innerWidth,
    innerHeight,
    horizontal,
    overflowX: contentWidth > innerWidth + 0.5,
    overflowY: contentHeight > innerHeight + 0.5,
  }
}

export function resolveCheckboxGroupLayout(node: Node2D, hoveredIndex?: number): {
  config: CheckboxGroupConfig
  data: CheckboxGroupOption[]
  selectedValues: string[]
  items: CheckboxGroupResolvedItem[]
  layout: CheckboxGroupLayoutResult
} {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const config = resolveCheckboxGroupConfig(wc)
  const data = getCheckboxGroupData(node)
  const selectedValues = getSelectedCheckboxValues(node, data, config)
  const items = resolveCheckboxGroupItem(node, config, data, { hoveredIndex })
  const layout = layoutCheckboxGroupItems(items, node.width, node.height, config)
  return { config, data, selectedValues, items: layout.items, layout }
}

export function runCheckboxGroupHandleEvent(
  node: Node2D,
  event: { type: string; nativeEvent?: unknown; value?: string; oldValue?: string; option?: CheckboxGroupOption; index?: number },
): void {
  runNodeComponentEvent(
    node,
    { kind: event.type, ...event, selectedValues: getSelectedCheckboxValues(node) },
    makeCheckboxGroupView(node) as unknown as Record<string, unknown>,
  )
}
