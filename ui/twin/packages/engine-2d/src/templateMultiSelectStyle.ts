import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

import { paintToCss } from './GradientColorPicker'
import { DEFAULT_MULTI_SELECT_CLOSE_ICON, DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES } from './multiSelectStyle'
import {
  resolveTemplateSelectVisual,
  normalizeTemplateSelectOptions,
  type TemplateSelectOption,
  type TemplateSelectVisual,
} from './templateSelectStyle'

export type TemplateMultiSelectOption = TemplateSelectOption

export const DEFAULT_TEMPLATE_MULTI_SELECT_OPTIONS: TemplateMultiSelectOption[] = [
  { label: '选项 A', value: 'a' },
  { label: '选项 B', value: 'b' },
  { label: '选项 C', value: 'c' },
  { label: '选项 D', value: 'd' },
]

export const DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE = {
  hGap: 6,
  vGap: 4,
  padding: 6,
  background: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
  backgroundImage: '',
  labelStyle: { color: 'rgb(255,255,255)', font: '14px arial, sans-serif', align: 'left' },
  borderStyle: {
    color: 'rgba(201,221,255,0.10)',
    width: 0,
    dashOffset: 0,
    cap: 'butt',
    join: 'round',
    cornerRadius: [2],
  },
  closeIconStyle: {
    icon: DEFAULT_MULTI_SELECT_CLOSE_ICON,
    width: 12,
    height: 12,
    iconLabelGap: 6,
    cursor: 'pointer',
  },
}

export const DEFAULT_TEMPLATE_MULTI_SELECT_OUTER_SCROLLBAR = {
  scrollbarColor: 'rgba(91,181,249,0.4)',
  scrollbarWidth: 5,
  scrollbarGap: 0,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 5,
  scrollSpeed: 1,
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
  scrollbarTrackColor: 'transparent',
  scrollbarTrackCornerRadius: 0,
  scrollbarTrackExtendSize: 0,
}

export const DEFAULT_TEMPLATE_MULTI_SELECT_DROPDOWN_PROPERTIES = JSON.parse(
  JSON.stringify(DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES),
) as Record<string, any>

export const DEFAULT_TEMPLATE_MULTI_SELECT_TRANSITION = {
  enabled: true,
  duration: 500,
  frames: 0,
  easing: 'easeOut',
}

export interface TemplateMultiSelectItemVisual {
  hGap: number
  vGap: number
  background: string
  backgroundImage: string
  padding: number
  labelColor: string
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  textAlign: 'left' | 'center' | 'right'
  borderColor: string
  borderWidth: number
  cornerRadius: number
  closeIcon: string
  closeWidth: number
  closeHeight: number
  closeIconLabelGap: number
  closeOnLeft: boolean
  closeCursor: string
  disabledBackground: string
  disabledLabelColor: string
}

export interface TemplateMultiSelectVisual extends TemplateSelectVisual {
  item: TemplateMultiSelectItemVisual
  outerScrollbar: {
    scrollable: boolean
    pannable: boolean
    scrollbarColor: string
    scrollbarWidth: number
    scrollbarGap: number
    scrollbarWidthAbsolute: boolean
    scrollbarInteractiveSize: number
    scrollSpeed: number
    autoHideScrollbar: boolean
    momentumScroll: boolean
    stopPropagation: boolean
    scrollbarTrackColor: string
    scrollbarTrackCornerRadius: number
    scrollbarTrackExtendSize: number
  }
}

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}
function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function listNum(value: unknown, fallback: number[]): number[] {
  if (Array.isArray(value)) {
    const nums = value.map(Number).filter(Number.isFinite)
    if (nums.length > 0) return nums
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value]
  if (typeof value === 'string') {
    const nums = value.split(/[,\s]+/).map(Number).filter(Number.isFinite)
    if (nums.length > 0) return nums
  }
  return fallback
}
function parseFont(font: unknown, fallbackSize = 14) {
  const raw = typeof font === 'string' ? font.trim() : ''
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return {
    fontSize: match ? Number(match[1]) || fallbackSize : fallbackSize,
    fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif',
    fontWeight: /bold/.test(raw) ? ('bold' as const) : ('normal' as const),
    fontStyle: /italic/.test(raw) ? ('italic' as const) : ('normal' as const),
  }
}
function paint(value: unknown, fallback: string): string {
  return paintToCss(typeof value === 'string' ? value : undefined, fallback)
}

export function normalizeTemplateMultiSelectOptions(raw: unknown): TemplateMultiSelectOption[] {
  return normalizeTemplateSelectOptions(raw)
}

export function getTemplateMultiSelectOptions(node: Node2D): TemplateMultiSelectOption[] {
  const fromDropdown = normalizeTemplateMultiSelectOptions(node.dropdownData)
  if (fromDropdown.length > 0) return fromDropdown
  const fromOptions = normalizeTemplateMultiSelectOptions(node.options)
  if (fromOptions.length > 0) return fromOptions
  return DEFAULT_TEMPLATE_MULTI_SELECT_OPTIONS.map((item) => ({ ...item }))
}

export function getSelectedTemplateMultiSelectValues(node: Node2D): string[] {
  const raw = (node.selectedOption ?? '').trim()
  if (!raw) return []
  return raw.split(',').map((item) => item.trim()).filter(Boolean)
}

export function optionMatchesTemplateMultiToken(option: TemplateMultiSelectOption, token: string): boolean {
  const value = option.value || option.label
  return token === value || token === option.label
}

export function resolveTemplateMultiSelectVisual(
  node: Node2D,
  state: { hovered?: boolean; focused?: boolean; editing?: boolean } = {},
): TemplateMultiSelectVisual {
  const wc = node.widgetConfig ?? {}
  const base = resolveTemplateSelectVisual(node, state)
  const itemRaw = record(wc.itemStyle)
  const itemLabel = record(itemRaw.labelStyle)
  const itemBorder = record(itemRaw.borderStyle)
  const closeRaw = record(itemRaw.closeIconStyle)
  const itemFont = parseFont(itemLabel.font, 14)
  const itemBg = itemRaw.background ?? wc.tagBgColor
  const itemLabelColor = itemLabel.color ?? wc.tagTextColor
  const borderWidth = Math.max(0, num(itemBorder.width, 0))
  const paddingRaw = listNum(itemRaw.padding, [6])

  return {
    ...base,
    item: {
      hGap: Math.max(0, num(itemRaw.hGap, 6)),
      vGap: Math.max(0, num(itemRaw.vGap, 4)),
      padding: Math.max(0, num(paddingRaw[0], 6)),
      background: paint(itemBg, DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE.background),
      backgroundImage: str(itemRaw.backgroundImage, ''),
      labelColor: paint(itemLabelColor, DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE.labelStyle.color),
      fontFamily: itemFont.fontFamily,
      fontSize: itemFont.fontSize,
      fontWeight: itemFont.fontWeight,
      fontStyle: itemFont.fontStyle,
      textAlign: itemLabel.align === 'center' || itemLabel.align === 'right' ? itemLabel.align : 'left',
      borderColor: paint(itemBorder.color, DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE.borderStyle.color),
      borderWidth,
      cornerRadius: Math.max(0, num(listNum(itemBorder.cornerRadius, [2])[0], 2)),
      closeIcon: str(closeRaw.icon, DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE.closeIconStyle.icon),
      closeWidth: Math.max(4, num(closeRaw.width, 12)),
      closeHeight: Math.max(4, num(closeRaw.height, 12)),
      closeIconLabelGap: Math.max(0, num(closeRaw.iconLabelGap, 6)),
      closeOnLeft: Boolean(closeRaw.onLeft),
      closeCursor: str(closeRaw.cursor, 'pointer'),
      disabledBackground: paint(wc.disabledItemBackground, 'rgba(120,128,136,0.2)'),
      disabledLabelColor: paint(wc.disabledTextColor, 'rgba(120,128,136,0.6)'),
    },
    outerScrollbar: {
      scrollable: wc.scrollable !== false,
      pannable: wc.pannable !== false,
      scrollbarColor: paint(wc.scrollbarColor, DEFAULT_TEMPLATE_MULTI_SELECT_OUTER_SCROLLBAR.scrollbarColor),
      scrollbarWidth: Math.max(0, num(wc.scrollbarWidth, 5)),
      scrollbarGap: Math.max(0, num(wc.scrollbarGap, 0)),
      scrollbarWidthAbsolute: Boolean(wc.scrollbarWidthAbsolute),
      scrollbarInteractiveSize: Math.max(0, num(wc.scrollbarInteractiveSize, 5)),
      scrollSpeed: Math.max(0, num(wc.scrollSpeed, 1)),
      autoHideScrollbar: Boolean(wc.autoHideScrollbar),
      momentumScroll: wc.momentumScroll !== false,
      stopPropagation: Boolean(wc.stopPropagation),
      scrollbarTrackColor: paint(wc.scrollbarTrackColor, 'transparent'),
      scrollbarTrackCornerRadius: Math.max(0, num(wc.scrollbarTrackCornerRadius, 0)),
      scrollbarTrackExtendSize: Math.max(0, num(wc.scrollbarTrackExtendSize, 0)),
    },
  }
}

export function runTemplateMultiSelectHandleEvent(
  node: Node2D,
  event: { type: string; nativeEvent?: unknown; value?: string; oldValue?: string; option?: TemplateMultiSelectOption },
) {
  const selectedValues =
    event.value !== undefined
      ? event.value.split(',').map((item) => item.trim()).filter(Boolean)
      : getSelectedTemplateMultiSelectValues(node)
  runNodeComponentEvent(
    node,
    { kind: event.type, ...event, selectedValues },
    { width: node.width, height: node.height, id: node.id, name: node.name },
  )
}
