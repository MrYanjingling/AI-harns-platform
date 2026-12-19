import type { Node2D } from '@twin-studio/schema'

import { paintToCss } from './GradientColorPicker'

export const DEFAULT_MULTI_SELECT_OPTIONS: MultiSelectOption[] = [
  { label: '选项 A', value: 'a' },
  { label: '选项 B', value: 'b' },
  { label: '选项 C', value: 'c' },
  { label: '选项 D', value: 'd' },
]

export const DEFAULT_MULTI_SELECT_DROPDOWN_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 6l4 4 4-4' fill='none' stroke='%235bb5f9' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"
export const DEFAULT_MULTI_SELECT_CLOSE_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%23ffffff' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E"
export const DEFAULT_MULTI_SELECT_CHECK_ICON = 'drawing.check'
export const DEFAULT_MULTI_SELECT_UNCHECK_ICON = 'drawing.uncheck'

export const DEFAULT_MULTI_SELECT_TRANSITION = {
  enabled: true,
  duration: 500,
  frames: 0,
  easing: 'easeOut',
}

export function resolveMultiSelectTransition(widgetConfig: Record<string, unknown> | undefined): {
  enabled: boolean
  duration: number
  frames: number
  easing: string
} {
  const wc = widgetConfig ?? {}
  const raw = wc.transition && typeof wc.transition === 'object' && !Array.isArray(wc.transition) ? (wc.transition as Record<string, unknown>) : {}
  const enabled = raw.enabled === undefined ? DEFAULT_MULTI_SELECT_TRANSITION.enabled : raw.enabled !== false && raw.enabled !== 'false' && raw.enabled !== 0 && raw.enabled !== '0'
  const duration = Number(raw.duration)
  const frames = Number(raw.frames)
  return {
    enabled,
    duration: Number.isFinite(duration) ? Math.max(0, duration) : DEFAULT_MULTI_SELECT_TRANSITION.duration,
    frames: Number.isFinite(frames) ? Math.max(0, Math.round(frames)) : DEFAULT_MULTI_SELECT_TRANSITION.frames,
    easing: typeof raw.easing === 'string' ? raw.easing : DEFAULT_MULTI_SELECT_TRANSITION.easing,
  }
}

export const DEFAULT_MULTI_SELECT_ITEM_STYLE = {
  hGap: 6,
  vGap: 4,
  background: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
  backgroundImage: '',
  padding: 6,
  labelStyle: { color: 'rgb(255,255,255)', font: '14px arial, sans-serif', align: 'left' },
  borderStyle: {
    color: 'rgba(91,181,249,0.2)',
    width: 1,
    dashOffset: 0,
    cap: 'butt',
    join: 'round',
    cornerRadius: [3],
  },
  closeIconStyle: { icon: DEFAULT_MULTI_SELECT_CLOSE_ICON, width: 12, height: 12, iconLabelGap: 6, cursor: 'pointer' },
}

export const DEFAULT_MULTI_SELECT_DROPDOWN_ICON_STYLE = {
  icon: DEFAULT_MULTI_SELECT_DROPDOWN_ICON,
  color: '#5bb5f9',
  width: 12,
  height: 12,
  rightGap: 8,
  cursor: 'pointer',
}

export const DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES = {
  'box.minHeight': 101,
  'box.maxHeight': 360,
  'box.align': 'left',
  'box.background': 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)',
  'box.borderWidth': 1,
  'box.cornerRadius': 4,
  'box.borderColor': 'rgba(91,181,249,0.2)',
  'box.shadow': true,
  'box.shadowColor': 'rgba(9,18,41,0.80)',
  'box.shadowBlur': 12,
  'box.shadowOffsetX': 0,
  'box.shadowOffsetY': 4,
  image: 'ht.drawing.list',
  rowHeight: 36,
  rowBackgroundPattern: ['rgba(212,225,255,0.04)', 'rgba(176,209,255,0.10)'],
  rowPadding: [0, 20],
  transition: { enabled: false, duration: 500 },
  checkMode: true,
  checkIconStyle: {
    checkIcon: DEFAULT_MULTI_SELECT_CHECK_ICON,
    uncheckIcon: DEFAULT_MULTI_SELECT_UNCHECK_ICON,
    width: 15,
    height: 15,
    rightGap: 6,
    offsetX: 0,
    offsetY: 0,
  },
  labelStyle: { color: '#5bb5f9', font: '14px arial, sans-serif', align: 'left', overflow: 'clip' },
  hoverStyle: {
    labelColor: '#5bb5f9',
    background: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)',
  },
  selectStyle: {
    labelColor: 'rgb(255,255,255)',
    background: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)',
  },
  disabledStyle: {
    labelColor: 'rgba(120,128,136,0.6)',
    background: 'rgba(209,230,255,0.04)',
    cursor: 'not-allowed',
  },
  iconStyle: { width: 12, height: 12, rightGap: 6, offsetX: 0, offsetY: 0 },
  badgeStyle: { width: 16, height: 16, gap: 6, rightGap: 10 },
  separatorStyle: { width: 1, color: 'rgba(138,204,255,0.2)', cap: 'round', padding: [8, 20] },
  titleStyle: {
    color: '#5bb5f9',
    indent: 0,
    rowHeight: 40,
    background: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
  },
  emptyStyle: { image: 'drawing.emptyList', width: 130, height: 135 },
  rowDragStyle: { cursor: 'move', draggingRowOpacity: 0.5, dropLineColor: '#5bb5f9' },
  scrollbarStyle: {
    scrollbarColor: 'rgba(255,255,255,0.1)',
    scrollbarGap: 0,
    scrollbarWidth: 4,
    scrollbarWidthAbsolute: false,
    scrollbarInteractiveSize: 6,
    scrollSpeed: 1,
    scrollable: true,
    pannable: true,
    autoHideScrollbar: false,
    momentumScroll: true,
    stopPropagation: false,
    resetWhenClear: true,
  },
}

export interface MultiSelectOption {
  label: string
  value: string
  icon?: string
  visible?: boolean
  disabled?: boolean
  background?: string
  labelColor?: string
  toolTip?: string
}

export interface MultiSelectItemVisual {
  hGap: number
  vGap: number
  background: string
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
  closeCursor: string
  disabledBackground: string
  disabledLabelColor: string
}

export interface MultiSelectDropdownIconVisual {
  icon: string
  color: string
  width: number
  height: number
  rightGap: number
  cursor: string
}

export interface MultiSelectCheckStyle {
  checkIcon: string
  uncheckIcon: string
  width: number
  height: number
  rightGap: number
  offsetX: number
  offsetY: number
}

export interface MultiSelectDropdownVisual {
  boxMinHeight: number
  boxMaxHeight: number
  boxAlign: 'left' | 'center' | 'right'
  boxBackground: string
  boxBorderWidth: number
  boxBorderColor: string
  boxCornerRadius: number
  boxShadow: boolean
  boxShadowColor: string
  boxShadowBlur: number
  boxShadowOffsetX: number
  boxShadowOffsetY: number
  rowHeight: number
  rowBackgroundPattern: string[]
  rowPaddingLeft: number
  rowPaddingRight: number
  transitionEnabled: boolean
  transitionDuration: number
  checkMode: boolean
  checkIconStyle: MultiSelectCheckStyle
  labelColor: string
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  labelAlign: 'left' | 'center' | 'right'
  labelOverflow: 'clip' | 'ellipsis' | 'break'
  hoverLabelColor: string
  hoverBackground: string
  selectLabelColor: string
  selectBackground: string
  disabledLabelColor: string
  disabledBackground: string
  disabledCursor: string
  iconWidth: number
  iconHeight: number
  iconRightGap: number
  iconOffsetX: number
  iconOffsetY: number
  badgeWidth: number
  badgeHeight: number
  badgeGap: number
  badgeRightGap: number
  separatorWidth: number
  separatorColor: string
  separatorPaddingTop: number
  separatorPaddingBottom: number
  titleColor: string
  titleIndent: number
  titleRowHeight: number
  titleBackground: string
  emptyImage: string
  emptyWidth: number
  emptyHeight: number
  scrollbarColor: string
  scrollbarWidth: number
  scrollbarGap: number
  scrollbarWidthAbsolute: boolean
  scrollbarInteractiveSize: number
  autoHideScrollbar: boolean
  momentumScroll: boolean
  stopPropagation: boolean
  scrollable: boolean
  pannable: boolean
  scrollSpeed: number
  resetWhenClear: boolean
}

export interface MultiSelectVisual {
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  background: string
  backgroundImage: string
  borderColor: string
  borderWidth: number
  borderDash: number[] | undefined
  borderDashOffset: number
  borderCap: 'butt' | 'round' | 'square'
  borderJoin: 'miter' | 'round' | 'bevel'
  borderSimpleMode: boolean
  cornerRadius: number
  textColor: string
  placeholderColor: string
  placeholder: string
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  textAlign: 'left' | 'center' | 'right'
  cursor: string
  disabled: boolean
  warning: boolean
  focused: boolean
  hovered: boolean
  item: MultiSelectItemVisual
  dropdownIcon: MultiSelectDropdownIconVisual
  dropdown: MultiSelectDropdownVisual
  prefixText: string
  prefixFontFamily: string
  prefixFontSize: number
  prefixFontWeight: 'normal' | 'bold'
  prefixFontStyle: 'normal' | 'italic'
  prefixColor: string
  prefixTextLeftGap: number
  prefixTextRightGap: number
  prefixTextBackground: string
  prefixIcon: string
  prefixIconWidth: number
  prefixIconHeight: number
  prefixIconLeftGap: number
  prefixIconRightGap: number
  popoverTrigger: string
  popoverImage: string
  popoverPlacement: string
  popoverDistance: number
  popoverWidth: number
  popoverHeight: number
  popoverHideLater: boolean
  popoverText: string
  popoverBgColor: string
  popoverTextColor: string
  popoverBorderColor: string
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

function paint(value: unknown, fallback: string): string {
  return paintToCss(typeof value === 'string' ? value : undefined, fallback)
}

function str(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function listNum(value: unknown, fallback: number[]): number[] {
  if (Array.isArray(value)) {
    const nums = value.map((v) => Number(v)).filter((v) => Number.isFinite(v))
    if (nums.length > 0) return nums
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value]
  if (typeof value === 'string') {
    const nums = value
      .split(/[,\s]+/)
      .map((v) => Number(v.trim()))
      .filter((v) => Number.isFinite(v))
    if (nums.length > 0) return nums
  }
  return fallback
}

function parseFont(
  font: unknown,
  fallbackSize = 14,
  fallbackFamily = 'arial, sans-serif',
): { fontFamily: string; fontSize: number; fontWeight: 'normal' | 'bold'; fontStyle: 'normal' | 'italic' } {
  const raw = typeof font === 'string' ? font.trim() : ''
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  const style = /italic/.test(raw) ? 'italic' : 'normal'
  const weight = /bold/.test(raw) ? 'bold' : 'normal'
  if (match) {
    return {
      fontSize: Math.max(4, Number(match[1]) || fallbackSize),
      fontFamily: match[2]?.trim() || fallbackFamily,
      fontWeight: weight,
      fontStyle: style,
    }
  }
  return { fontSize: fallbackSize, fontFamily: raw || fallbackFamily, fontWeight: weight, fontStyle: style }
}

function parseDashPattern(value: unknown): number[] | undefined {
  if (Array.isArray(value)) {
    const nums = value.map((v) => Number(v)).filter((v) => Number.isFinite(v) && v >= 0)
    return nums.length > 0 ? nums : undefined
  }
  if (typeof value === 'string') {
    const nums = value
      .split(/[,\s]+/)
      .map((v) => Number(v.trim()))
      .filter((v) => Number.isFinite(v) && v >= 0)
    return nums.length > 0 ? nums : undefined
  }
  return undefined
}

export function normalizeMultiSelectOptions(raw: unknown): MultiSelectOption[] {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return []
      }
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as { options?: unknown; dropdownData?: unknown }
    value = obj.options ?? obj.dropdownData
  }
  if (!Array.isArray(value)) return []
  const result: MultiSelectOption[] = []
  for (const item of value) {
    if (typeof item === 'string') {
      const text = item.trim()
      if (!text) continue
      result.push({ label: text, value: text })
      continue
    }
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const labelRaw = obj.label ?? obj.name ?? obj.title
    const valueRaw = obj.value ?? obj.id ?? labelRaw
    const label = labelRaw === undefined || labelRaw === null ? '' : String(labelRaw).trim()
    const optionValue = valueRaw === undefined || valueRaw === null ? '' : String(valueRaw).trim()
    if (!label && !optionValue) continue
    const opt: MultiSelectOption = {
      label: label || optionValue,
      value: optionValue || label,
    }
    if (typeof obj.icon === 'string' && obj.icon.trim()) opt.icon = obj.icon.trim()
    if (typeof obj.visible === 'boolean') opt.visible = obj.visible
    if (typeof obj.disabled === 'boolean') opt.disabled = obj.disabled
    if (typeof obj.background === 'string' && obj.background.trim()) opt.background = obj.background
    const labelColor = obj.labelColor ?? obj.color ?? obj.textColor
    if (typeof labelColor === 'string' && labelColor.trim()) opt.labelColor = labelColor
    if (typeof obj.toolTip === 'string' && obj.toolTip.trim()) opt.toolTip = obj.toolTip
    result.push(opt)
  }
  return result
}

export function getMultiSelectOptions(node: Node2D): MultiSelectOption[] {
  const fromDropdown = normalizeMultiSelectOptions(node.dropdownData)
  if (fromDropdown.length > 0) return fromDropdown
  const fromOptions = normalizeMultiSelectOptions(node.options)
  if (fromOptions.length > 0) return fromOptions
  return DEFAULT_MULTI_SELECT_OPTIONS.map((item) => ({ ...item }))
}

export function getSelectedMultiSelectValues(node: Node2D): string[] {
  const raw = (node.selectedOption ?? '').trim()
  if (!raw) return []
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function optionMatchesToken(option: MultiSelectOption, token: string): boolean {
  const value = option.value || option.label
  return token === value || token === option.label
}

export function resolveMultiSelectVisual(
  node: Node2D,
  state: { hovered?: boolean; focused?: boolean; editing?: boolean } = {},
): MultiSelectVisual {
  const wc = node.widgetConfig ?? {}
  const disabled = Boolean(node.disabled)
  const warning = Boolean(wc.warning) && !disabled
  const hovered = Boolean(state.hovered) && !disabled
  const focused = Boolean(state.focused) && !disabled

  const baseBackground = paint(
    node.fill,
    'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
  )
  const baseBgImage = node.imageUrl ?? ''
  const baseBorderColor = paint(node.stroke, 'rgba(91,181,249,0.2)')
  const baseTextColor = paint(node.textColor, 'rgb(255,255,255)')

  const disabledBg =
    wc.disabledBgColor ??
    'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)'
  const warnBg = wc.warnBgColor ?? 'rgba(255,190,184,0.08)'
  const focusBg = wc.focusBgColor ?? 'rgba(99,164,255,0.20)'
  const hoverBg = wc.hoverBgColor ?? baseBackground
  const disabledBorder = wc.disabledBorderColor ?? 'rgba(120,128,136,0.2)'
  const warnBorder = wc.warnBorderColor ?? 'rgb(255,120,80)'
  const focusBorder = wc.focusBorderColor ?? 'rgba(91,181,249,0.6)'
  const hoverBorder = wc.hoverBorderColor ?? 'rgba(91,181,249,0.6)'
  const disabledText = wc.disabledTextColor ?? 'rgba(120,128,136,0.6)'
  const focusText = wc.focusTextColor ?? baseTextColor
  const warnText = wc.warnTextColor ?? baseTextColor
  const hoverText = wc.hoverTextColor ?? baseTextColor

  let background = baseBackground
  let backgroundImage = baseBgImage
  let borderColor = baseBorderColor
  let textColor = baseTextColor
  if (disabled) {
    background = paint(disabledBg, 'rgba(120,128,136,0.15)')
    backgroundImage = wc.disabledBgImage ?? baseBgImage
    borderColor = paint(disabledBorder, 'rgba(120,128,136,0.2)')
    textColor = disabledText
  } else if (warning) {
    background = paint(warnBg, baseBackground)
    backgroundImage = wc.warnBgImage ?? baseBgImage
    borderColor = paint(warnBorder, baseBorderColor)
    textColor = warnText
  } else if (focused) {
    background = paint(focusBg, baseBackground)
    backgroundImage = wc.focusBgImage ?? baseBgImage
    borderColor = paint(focusBorder, baseBorderColor)
    textColor = focusText
  } else if (hovered) {
    background = paint(hoverBg, baseBackground)
    backgroundImage = wc.hoverBgImage ?? baseBgImage
    borderColor = paint(hoverBorder, baseBorderColor)
    textColor = hoverText
  }

  const borderType = str(wc.borderType, 'solid')
  const explicitDash = parseDashPattern(node.borderDashPattern)
  const borderDash =
    explicitDash ??
    (borderType === 'dashed' ? [6, 4] : borderType === 'dotted' ? [2, 3] : undefined)

  const itemRaw = record(wc.itemStyle)
  const itemLabelRaw = record(itemRaw.labelStyle)
  const itemBorderRaw = record(itemRaw.borderStyle)
  const closeRaw = record(itemRaw.closeIconStyle)
  const itemFont = parseFont(itemLabelRaw.font, 14, 'arial, sans-serif')
  const itemBg = paint(
    itemRaw.background,
    'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
  )
  const itemPaddingRaw = listNum(itemRaw.padding, [6])
  const itemPadding = Math.max(0, itemPaddingRaw[0] ?? 6)
  const itemBorderColor = paint(itemBorderRaw.color, 'rgba(91,181,249,0.2)')
  const itemBorderWidth = Math.max(0, num(itemBorderRaw.width, 1))
  const itemCornerRaw = listNum(itemBorderRaw.cornerRadius, [3])
  const itemCorner = Math.max(0, itemCornerRaw[0] ?? 3)

  const dropdownRaw = record(wc.dropdownIconStyle)
  const dropdownIconColorDefault = disabled
    ? paint(wc.disabledDropdownIconColor, 'rgba(145,175,255,0.30)')
    : '#5bb5f9'
  const dropdownVisual: MultiSelectDropdownIconVisual = {
    icon: str(dropdownRaw.icon, DEFAULT_MULTI_SELECT_DROPDOWN_ICON),
    color: paint(dropdownRaw.color, dropdownIconColorDefault),
    width: Math.max(4, num(dropdownRaw.width, 12)),
    height: Math.max(4, num(dropdownRaw.height, 12)),
    rightGap: Math.max(0, num(dropdownRaw.rightGap, 8)),
    cursor: str(dropdownRaw.cursor, 'pointer'),
  }

  const prefixFont = parseFont(wc.prefixFontFamily, 12, 'sans-serif, Arial')
  const dropdownProps = record(wc.dropdownProperties)
  const checkRaw = record(dropdownProps.checkIconStyle)
  const ddLabelRaw = record(dropdownProps.labelStyle)
  const ddHoverRaw = record(dropdownProps.hoverStyle)
  const ddSelectRaw = record(dropdownProps.selectStyle)
  const ddDisabledRaw = record(dropdownProps.disabledStyle)
  const ddIconRaw = record(dropdownProps.iconStyle)
  const ddBadgeRaw = record(dropdownProps.badgeStyle)
  const ddSeparatorRaw = record(dropdownProps.separatorStyle)
  const ddTitleRaw = record(dropdownProps.titleStyle)
  const ddEmptyRaw = record(dropdownProps.emptyStyle)
  const ddScrollRaw = record(dropdownProps.scrollbarStyle)
  const ddTransitionRaw = record(dropdownProps.transition)
  const ddFont = parseFont(ddLabelRaw.font, 14, 'arial, sans-serif')
  const ddRowPadding = listNum(dropdownProps.rowPadding, [0, 20])
  const ddSepPadding = listNum(ddSeparatorRaw.padding, [8, 20])
  const rowPatternRaw = Array.isArray(dropdownProps.rowBackgroundPattern)
    ? dropdownProps.rowBackgroundPattern.map((v) => String(v ?? '')).filter(Boolean)
    : []
  const ddAlignRaw = str(dropdownProps['box.align'], 'left')
  const ddLabelAlignRaw = str(ddLabelRaw.align, 'left')
  const ddOverflowRaw = str(ddLabelRaw.overflow, 'clip')

  const dropdown: MultiSelectDropdownVisual = {
    boxMinHeight: Math.max(0, num(dropdownProps['box.minHeight'], 101)),
    boxMaxHeight: Math.max(1, num(dropdownProps['box.maxHeight'], 360)),
    boxAlign: ddAlignRaw === 'center' || ddAlignRaw === 'right' ? ddAlignRaw : 'left',
    boxBackground: paint(
      dropdownProps['box.background'],
      'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)',
    ),
    boxBorderWidth: Math.max(0, num(dropdownProps['box.borderWidth'], 1)),
    boxBorderColor: paint(dropdownProps['box.borderColor'], 'rgba(91,181,249,0.2)'),
    boxCornerRadius: Math.max(0, num(dropdownProps['box.cornerRadius'], 4)),
    boxShadow: dropdownProps['box.shadow'] !== false,
    boxShadowColor: paint(dropdownProps['box.shadowColor'], 'rgba(9,18,41,0.80)'),
    boxShadowBlur: Math.max(0, num(dropdownProps['box.shadowBlur'], 12)),
    boxShadowOffsetX: num(dropdownProps['box.shadowOffsetX'], 0),
    boxShadowOffsetY: num(dropdownProps['box.shadowOffsetY'], 4),
    rowHeight: Math.max(12, num(dropdownProps.rowHeight, 36)),
    rowBackgroundPattern: rowPatternRaw,
    rowPaddingLeft: Math.max(0, ddRowPadding[0] ?? 0),
    rowPaddingRight: Math.max(0, ddRowPadding[1] ?? 20),
    transitionEnabled: Boolean(ddTransitionRaw.enabled),
    transitionDuration: Math.max(0, num(ddTransitionRaw.duration, 500)),
    checkMode: dropdownProps.checkMode !== false,
    checkIconStyle: {
      checkIcon: str(checkRaw.checkIcon, DEFAULT_MULTI_SELECT_CHECK_ICON),
      uncheckIcon: str(checkRaw.uncheckIcon, DEFAULT_MULTI_SELECT_UNCHECK_ICON),
      width: Math.max(4, num(checkRaw.width, 15)),
      height: Math.max(4, num(checkRaw.height, 15)),
      rightGap: Math.max(0, num(checkRaw.rightGap, 6)),
      offsetX: num(checkRaw.offsetX, 0),
      offsetY: num(checkRaw.offsetY, 0),
    },
    labelColor: paint(ddLabelRaw.color, '#5bb5f9'),
    fontFamily: ddFont.fontFamily,
    fontSize: ddFont.fontSize,
    fontWeight: ddFont.fontWeight,
    fontStyle: ddFont.fontStyle,
    labelAlign: ddLabelAlignRaw === 'center' || ddLabelAlignRaw === 'right' ? ddLabelAlignRaw : 'left',
    labelOverflow: ddOverflowRaw === 'ellipsis' || ddOverflowRaw === 'break' ? ddOverflowRaw : 'clip',
    hoverLabelColor: paint(ddHoverRaw.labelColor, '#5bb5f9'),
    hoverBackground: paint(
      ddHoverRaw.background,
      'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)',
    ),
    selectLabelColor: paint(ddSelectRaw.labelColor, 'rgb(255,255,255)'),
    selectBackground: paint(
      ddSelectRaw.background,
      'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)',
    ),
    disabledLabelColor: paint(ddDisabledRaw.labelColor, 'rgba(120,128,136,0.6)'),
    disabledBackground: paint(ddDisabledRaw.background, 'rgba(209,230,255,0.04)'),
    disabledCursor: str(ddDisabledRaw.cursor, 'not-allowed'),
    iconWidth: Math.max(0, num(ddIconRaw.width, 12)),
    iconHeight: Math.max(0, num(ddIconRaw.height, 12)),
    iconRightGap: Math.max(0, num(ddIconRaw.rightGap, 6)),
    iconOffsetX: num(ddIconRaw.offsetX, 0),
    iconOffsetY: num(ddIconRaw.offsetY, 0),
    badgeWidth: Math.max(0, num(ddBadgeRaw.width, 16)),
    badgeHeight: Math.max(0, num(ddBadgeRaw.height, 16)),
    badgeGap: Math.max(0, num(ddBadgeRaw.gap, 6)),
    badgeRightGap: Math.max(0, num(ddBadgeRaw.rightGap, 10)),
    separatorWidth: Math.max(0, num(ddSeparatorRaw.width, 1)),
    separatorColor: paint(ddSeparatorRaw.color, 'rgba(138,204,255,0.2)'),
    separatorPaddingTop: Math.max(0, ddSepPadding[0] ?? 8),
    separatorPaddingBottom: Math.max(0, ddSepPadding[1] ?? 20),
    titleColor: paint(ddTitleRaw.color, '#5bb5f9'),
    titleIndent: Math.max(0, num(ddTitleRaw.indent, 0)),
    titleRowHeight: Math.max(12, num(ddTitleRaw.rowHeight, 40)),
    titleBackground: paint(
      ddTitleRaw.background,
      'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
    ),
    emptyImage: str(ddEmptyRaw.image, 'drawing.emptyList'),
    emptyWidth: Math.max(0, num(ddEmptyRaw.width, 130)),
    emptyHeight: Math.max(0, num(ddEmptyRaw.height, 135)),
    scrollbarColor: paint(ddScrollRaw.scrollbarColor, 'rgba(255,255,255,0.1)'),
    scrollbarWidth: Math.max(0, num(ddScrollRaw.scrollbarWidth, 4)),
    scrollbarGap: Math.max(0, num(ddScrollRaw.scrollbarGap, 0)),
    scrollbarWidthAbsolute: Boolean(ddScrollRaw.scrollbarWidthAbsolute),
    scrollbarInteractiveSize: Math.max(0, num(ddScrollRaw.scrollbarInteractiveSize, 6)),
    autoHideScrollbar: Boolean(ddScrollRaw.autoHideScrollbar),
    momentumScroll: ddScrollRaw.momentumScroll !== false,
    stopPropagation: Boolean(ddScrollRaw.stopPropagation),
    scrollable: ddScrollRaw.scrollable !== false,
    pannable: ddScrollRaw.pannable !== false,
    scrollSpeed: Math.max(0, num(ddScrollRaw.scrollSpeed, 1)),
    resetWhenClear: ddScrollRaw.resetWhenClear !== false,
  }

  const font = parseFont(
    `${node.fontStyle === 'italic' ? 'italic ' : ''}${node.fontWeight === 'bold' ? 'bold ' : ''}${node.fontSize ?? 14}px ${node.fontFamily || 'arial, sans-serif'}`,
    14,
    'arial, sans-serif',
  )
  const baseTextAlign: 'left' | 'center' | 'right' =
    node.textAlign === 'center' ? 'center' : node.textAlign === 'right' ? 'right' : 'left'
  const paddingTop = Math.max(0, num(wc.inputPaddingTop ?? wc.inputPadding, 5))
  const paddingRight = Math.max(0, num(wc.inputPaddingRight ?? 0, 0))
  const paddingBottom = Math.max(0, num(wc.inputPaddingBottom ?? wc.inputPadding, 5))
  const paddingLeft = Math.max(0, num(wc.inputPaddingLeft ?? wc.inputPadding, 8))

  return {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    background,
    backgroundImage,
    borderColor,
    borderWidth: Math.max(0, num(node.strokeWidth, 1)),
    borderDash,
    borderDashOffset: num(wc.borderDashOffset, 0),
    borderCap: (str(wc.borderCapStyle, 'butt') as 'butt' | 'round' | 'square'),
    borderJoin: (str(wc.borderJoinStyle, 'round') as 'miter' | 'round' | 'bevel'),
    borderSimpleMode: Boolean(wc.inputBorderSimpleMode),
    cornerRadius: Math.max(0, num(node.cornerRadius, 3)),
    textColor,
    placeholderColor: disabled ? disabledText : paint(wc.placeholderColor, 'rgba(255,255,255,0.5)'),
    placeholder: node.placeholder ?? '请选择…',
    fontFamily: font.fontFamily,
    fontSize: font.fontSize,
    fontWeight: font.fontWeight,
    fontStyle: font.fontStyle,
    textAlign: baseTextAlign,
    cursor: disabled ? str(wc.disabledCursor, 'not-allowed') : hovered || focused ? str(wc.hoverCursor, 'pointer') : 'pointer',
    disabled,
    warning,
    focused,
    hovered,
    item: {
      hGap: Math.max(0, num(itemRaw.hGap, 6)),
      vGap: Math.max(0, num(itemRaw.vGap, 4)),
      background: itemBg,
      padding: itemPadding,
      labelColor: paint(itemLabelRaw.color, 'rgb(255,255,255)'),
      fontFamily: itemFont.fontFamily,
      fontSize: itemFont.fontSize,
      fontWeight: itemFont.fontWeight,
      fontStyle: itemFont.fontStyle,
      textAlign: str(itemLabelRaw.align, 'left') === 'center' ? 'center' : str(itemLabelRaw.align, 'left') === 'right' ? 'right' : 'left',
      borderColor: itemBorderColor,
      borderWidth: itemBorderWidth,
      cornerRadius: itemCorner,
      closeIcon: str(closeRaw.icon, DEFAULT_MULTI_SELECT_CLOSE_ICON),
      closeWidth: Math.max(4, num(closeRaw.width, 12)),
      closeHeight: Math.max(4, num(closeRaw.height, 12)),
      closeIconLabelGap: Math.max(0, num(closeRaw.iconLabelGap, 6)),
      closeCursor: str(closeRaw.cursor, 'pointer'),
      disabledBackground: paint(wc.disabledItemBackground, 'linear-gradient(180deg, rgb(184,79,79) 0%, rgb(140,36,36) 100%)'),
      disabledLabelColor: disabledText,
    },
    dropdownIcon: dropdownVisual,
    dropdown,
    prefixText: str(wc.prefixText, ''),
    prefixFontFamily: str(wc.prefixFontFamily, prefixFont.fontFamily),
    prefixFontSize: Math.max(4, num(wc.prefixFontSize, 12)),
    prefixFontWeight: wc.prefixFontWeight === 'bold' ? 'bold' : 'normal',
    prefixFontStyle: wc.prefixFontStyle === 'italic' ? 'italic' : 'normal',
    prefixColor: paint(wc.prefixColor, 'rgb(0,0,0)'),
    prefixTextLeftGap: Math.max(0, num(wc.prefixTextLeftGap, 6)),
    prefixTextRightGap: Math.max(0, num(wc.prefixTextRightGap, 6)),
    prefixTextBackground: paint(wc.prefixTextBgColor, 'rgb(247,247,247)'),
    prefixIcon: str(wc.inputPrefixIcon, ''),
    prefixIconWidth: Math.max(0, num(wc.prefixIconWidth, 12)),
    prefixIconHeight: Math.max(0, num(wc.prefixIconHeight, 12)),
    prefixIconLeftGap: Math.max(0, num(wc.prefixIconLeftGap, 6)),
    prefixIconRightGap: Math.max(0, num(wc.prefixIconRightGap, 6)),
    popoverTrigger: wc.inputPopoverTrigger !== undefined ? String(wc.inputPopoverTrigger) : wc.popoverEnabled === false ? '' : 'hover',
    popoverImage: str(wc.inputPopoverImage, ''),
    popoverPlacement: str(wc.inputPopoverPlacement ?? wc.popoverPosition, 'top'),
    popoverDistance: Math.max(0, num(wc.inputPopoverDistance, 6)),
    popoverWidth: Math.max(0, num(wc.inputPopoverWidth, 0)),
    popoverHeight: Math.max(0, num(wc.inputPopoverHeight, 0)),
    popoverHideLater: wc.inputPopoverHideLater !== false,
    popoverText: str(wc.popoverText, ''),
    popoverBgColor: paint(wc.popoverBgColor, '#1e293b'),
    popoverTextColor: paint(wc.popoverTextColor, '#e2e8f0'),
    popoverBorderColor: paint(wc.popoverBorderColor, '#38bdf8'),
    outerScrollbar: {
      scrollable: wc.scrollable !== false,
      pannable: wc.pannable !== false,
      scrollbarColor: paint(wc.scrollbarColor, 'rgba(255,255,255,0.1)'),
      scrollbarWidth: Math.max(0, num(wc.scrollbarWidth, 4)),
      scrollbarGap: Math.max(0, num(wc.scrollbarGap, 0)),
      scrollbarWidthAbsolute: Boolean(wc.scrollbarWidthAbsolute),
      scrollbarInteractiveSize: Math.max(0, num(wc.scrollbarInteractiveSize, 6)),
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

export function runMultiSelectHandleEvent(
  node: Node2D,
  event: { type: string; nativeEvent?: unknown; value?: string; oldValue?: string; option?: MultiSelectOption },
) {
  const code = (node.widgetConfig?.inputHandleEventCode ?? '').trim()
  if (!code) return
  try {
    const data = {
      id: node.id,
      name: node.name,
      value: event.value ?? node.selectedOption ?? '',
      selectedValues: getSelectedMultiSelectValues(node),
      options: getMultiSelectOptions(node),
      disabled: Boolean(node.disabled),
    }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    const fn = new Function('event', 'data', 'view', code)
    fn(event, data, view)
  } catch (error) {
    console.warn('[multi-select] handleEvent failed:', error)
  }
}
