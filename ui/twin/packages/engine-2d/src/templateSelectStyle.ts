import type { Node2D } from '@twin-studio/schema'

import { paintToCss } from './GradientColorPicker'

export const DEFAULT_TEMPLATE_SELECT_OPTIONS: TemplateSelectOption[] = [
  { label: '选项 A', value: 'a' },
  { label: '选项 B', value: 'b' },
  { label: '选项 C', value: 'c' },
  { label: '选项 D', value: 'd' },
]

export const DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 6l4 4 4-4' fill='none' stroke='%235bb5f9' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"
export const DEFAULT_TEMPLATE_SELECT_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%235bb5f9' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E"

export const TEMPLATE_SELECT_PALETTES = {
  darkBlue: {
    bg: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
    border: 'rgba(91,181,249,0.2)',
    text: 'rgb(255,255,255)',
    accent: '#5bb5f9',
    placeholder: 'rgba(255,255,255,0.5)',
  },
  darkGreen: {
    bg: '#0a221d',
    border: '#146c56',
    text: '#d1fae5',
    accent: '#34d399',
    placeholder: '#6ee7b7',
  },
  lightBlue: {
    bg: '#f0f7ff',
    border: '#60a5fa',
    text: '#1e3a8a',
    accent: '#2563eb',
    placeholder: '#64748b',
  },
  lightGreen: {
    bg: '#f0fdf4',
    border: '#4ade80',
    text: '#14532d',
    accent: '#16a34a',
    placeholder: '#64748b',
  },
} as const

export const DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON_STYLE = {
  icon: DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON,
  color: '#5bb5f9',
  width: 12,
  height: 12,
  rightGap: 8,
  cursor: 'pointer',
}

export const DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES = {
  'box.minHeight': 0,
  'box.maxHeight': 320,
  'box.align': 'left',
  'box.background': 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)',
  'box.borderWidth': 1,
  'box.cornerRadius': 0,
  'box.borderColor': 'rgba(91,181,249,0.2)',
  'box.shadow': true,
  'box.shadowColor': 'rgba(9,18,41,0.80)',
  'box.shadowBlur': 12,
  'box.shadowOffsetX': 0,
  'box.shadowOffsetY': 4,
  rowHeight: 36,
  rowBackgroundPattern: ['rgba(212,225,255,0.04)', 'rgba(176,209,255,0.10)'],
  rowPadding: [0, 20],
  transition: { enabled: false, duration: 500 },
  checkMode: false,
  labelStyle: { color: '#5bb5f9', font: '14px arial, sans-serif', align: 'left', overflow: 'clip' },
  hoverStyle: {
    labelColor: '#5bb5f9',
    background: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)',
  },
  selectStyle: {
    labelColor: 'rgb(255,255,255)',
    background: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)',
  },
  disabledStyle: { labelColor: 'rgba(120,128,136,0.6)', background: 'rgba(209,230,255,0.04)', cursor: 'not-allowed' },
  iconStyle: { width: 12, height: 12, rightGap: 6, offsetX: 0, offsetY: 0 },
  badgeStyle: { width: 16, height: 16, gap: 6, rightGap: 10 },
  separatorStyle: { width: 0, color: 'rgba(138,204,255,0.2)', cap: 'round', padding: [8, 20] },
  titleStyle: {
    color: '#5bb5f9',
    indent: 0,
    rowHeight: 40,
    background: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
  },
  emptyStyle: { image: 'drawing.emptyList', width: 130, height: 135 },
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

export interface TemplateSelectOption {
  label: string
  value: string
  icon?: string
  visible?: boolean
  disabled?: boolean
  background?: string
  labelColor?: string
  toolTip?: string
}

export interface TemplateSelectVisual {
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
  hoverCursor: string
  disabledCursor: string
  disabled: boolean
  warning: boolean
  focused: boolean
  hovered: boolean
  dropdownIcon: { icon: string; color: string; width: number; height: number; rightGap: number; cursor: string }
  clearable: boolean
  clearIcon: string
  clearWidth: number
  clearHeight: number
  clearRightGap: number
  clearCursor: string
  clearColor: string
  clearShowWhenHover: boolean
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
  dropdown: {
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
    separatorWidth: number
    separatorColor: string
    separatorPaddingTop: number
    separatorPaddingBottom: number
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
}

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}
function paint(value: unknown, fallback: string): string {
  return paintToCss(typeof value === 'string' ? value : undefined, fallback)
}
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function listNum(value: unknown, fallback: number[]): number[] {
  if (Array.isArray(value)) {
    const nums = value.map(Number).filter(Number.isFinite)
    if (nums.length) return nums
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value]
  if (typeof value === 'string') {
    const nums = value.split(/[,\s]+/).map(Number).filter(Number.isFinite)
    if (nums.length) return nums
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
function parseDashPattern(value: unknown): number[] | undefined {
  if (Array.isArray(value)) {
    const nums = value.map(Number).filter((v) => Number.isFinite(v) && v >= 0)
    return nums.length ? nums : undefined
  }
  if (typeof value === 'string') {
    const nums = value.split(/[,\s]+/).map(Number).filter((v) => Number.isFinite(v) && v >= 0)
    return nums.length ? nums : undefined
  }
  return undefined
}

export function normalizeTemplateSelectOptions(raw: unknown): TemplateSelectOption[] {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try { value = JSON.parse(trimmed) as unknown } catch { return [] }
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as { options?: unknown; dropdownData?: unknown }
    value = obj.options ?? obj.dropdownData
  }
  if (!Array.isArray(value)) return []
  const result: TemplateSelectOption[] = []
  for (const item of value) {
    if (typeof item === 'string') {
      const text = item.trim()
      if (text) result.push({ label: text, value: text })
      continue
    }
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    const labelRaw = obj.label ?? obj.name ?? obj.title
    const valueRaw = obj.value ?? obj.id ?? labelRaw
    const label = labelRaw === undefined || labelRaw === null ? '' : String(labelRaw).trim()
    const val = valueRaw === undefined || valueRaw === null ? '' : String(valueRaw).trim()
    if (!label && !val) continue
    const opt: TemplateSelectOption = { label: label || val, value: val || label }
    if (typeof obj.icon === 'string' && obj.icon.trim()) opt.icon = obj.icon.trim()
    if (typeof obj.visible === 'boolean') opt.visible = obj.visible
    if (typeof obj.disabled === 'boolean') opt.disabled = obj.disabled
    if (typeof obj.background === 'string' && obj.background.trim()) opt.background = obj.background
    const color = obj.labelColor ?? obj.color ?? obj.textColor
    if (typeof color === 'string' && color.trim()) opt.labelColor = color
    if (typeof obj.toolTip === 'string' && obj.toolTip.trim()) opt.toolTip = obj.toolTip
    result.push(opt)
  }
  return result
}

export function getTemplateSelectOptions(node: Node2D): TemplateSelectOption[] {
  const fromDropdown = normalizeTemplateSelectOptions(node.dropdownData)
  if (fromDropdown.length > 0) return fromDropdown
  const fromOptions = normalizeTemplateSelectOptions(node.options)
  if (fromOptions.length > 0) return fromOptions
  return DEFAULT_TEMPLATE_SELECT_OPTIONS.map((o) => ({ ...o }))
}

export function optionMatchesTemplateToken(option: TemplateSelectOption, token: string): boolean {
  return token === (option.value || option.label) || token === option.label
}

export function resolveTemplateSelectVisual(
  node: Node2D,
  state: { hovered?: boolean; focused?: boolean; editing?: boolean } = {},
): TemplateSelectVisual {
  const wc = node.widgetConfig ?? {}
  const templateKey = (wc.dropdownTemplate ?? 'darkBlue') as keyof typeof TEMPLATE_SELECT_PALETTES
  const palette = TEMPLATE_SELECT_PALETTES[templateKey] ?? TEMPLATE_SELECT_PALETTES.darkBlue
  const disabled = Boolean(node.disabled)
  const warning = Boolean(wc.warning) && !disabled
  const hovered = Boolean(state.hovered) && !disabled
  const focused = Boolean(state.focused) && !disabled

  const isCustomTemplate = templateKey !== 'darkBlue'
  const isDefaultFill =
    !node.fill ||
    node.fill === TEMPLATE_SELECT_PALETTES.darkBlue.bg ||
    node.fill === '#0c1b33'
  const isDefaultStroke = !node.stroke || node.stroke === 'rgba(91,181,249,0.2)' || node.stroke === '#1e4b85'
  const isDefaultText = !node.textColor || node.textColor === 'rgb(255,255,255)' || node.textColor === '#e0f2fe'
  const baseBackground = isCustomTemplate && isDefaultFill ? palette.bg : paint(node.fill, palette.bg)
  const baseBgImage = node.imageUrl ?? ''
  const baseBorderColor = isCustomTemplate && isDefaultStroke ? palette.border : paint(node.stroke, palette.border)
  const baseTextColor = isCustomTemplate && isDefaultText ? palette.text : paint(node.textColor, palette.text)
  const disabledBg = wc.disabledBgColor ?? 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)'
  const warnBg = wc.warnBgColor ?? 'rgba(255,190,184,0.08)'
  const focusBg = wc.focusBgColor ?? 'rgba(99,164,255,0.20)'
  const hoverBg = wc.hoverBgColor ?? baseBackground
  const disabledBorder = wc.disabledBorderColor ?? 'rgba(120,128,136,0.2)'
  const warnBorder = wc.warnBorderColor ?? 'rgb(255,120,80)'
  const focusBorder = wc.focusBorderColor ?? 'rgba(91,181,249,0.6)'
  const hoverBorder = wc.hoverBorderColor ?? 'rgba(91,181,249,0.6)'
  const disabledText = wc.disabledTextColor ?? 'rgba(120,128,136,0.6)'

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
  } else if (focused) {
    background = paint(focusBg, baseBackground)
    backgroundImage = wc.focusBgImage ?? baseBgImage
    borderColor = paint(focusBorder, baseBorderColor)
  } else if (hovered) {
    background = paint(hoverBg, baseBackground)
    backgroundImage = wc.hoverBgImage ?? baseBgImage
    borderColor = paint(hoverBorder, baseBorderColor)
  }

  const borderType = str(wc.borderType, 'solid')
  const explicitDash = parseDashPattern(node.borderDashPattern)
  const borderDash = explicitDash ?? (borderType === 'dashed' ? [6, 4] : borderType === 'dotted' ? [2, 3] : undefined)
  const dropdownRaw = record(wc.dropdownIconStyle)
  const dropdownDefaultColor = disabled ? 'rgba(145,175,255,0.30)' : palette.accent
  const labelRaw = record(wc.labelStyle)
  const baseFont = parseFont(labelRaw.font, 14)
  const dd = record(wc.dropdownProperties)
  const ddLabel = record(dd.labelStyle)
  const ddFont = parseFont(ddLabel.font, 14)
  const ddHover = record(dd.hoverStyle)
  const ddSelect = record(dd.selectStyle)
  const ddDisabled = record(dd.disabledStyle)
  const ddIcon = record(dd.iconStyle)
  const ddSeparator = record(dd.separatorStyle)
  const ddScroll = record(dd.scrollbarStyle)
  const ddRowPadding = listNum(dd.rowPadding, [0, 20])
  const ddSepPadding = listNum(ddSeparator.padding, [8, 20])
  const ddAlignRaw = str(dd['box.align'], 'left')
  const ddLabelAlign = str(ddLabel.align, 'left')
  const ddOverflow = str(ddLabel.overflow, 'clip')
  const alignRaw = str(node.textAlign ?? labelRaw.align, 'left')
  const prefixSize = num(wc.prefixFontSize, 12)

  return {
    paddingTop: Math.max(0, num(wc.inputPaddingTop ?? wc.inputPadding, 0)),
    paddingRight: Math.max(0, num(wc.inputPaddingRight ?? wc.inputPadding, 0)),
    paddingBottom: Math.max(0, num(wc.inputPaddingBottom ?? wc.inputPadding, 0)),
    paddingLeft: Math.max(0, num(wc.inputPaddingLeft ?? wc.inputPadding, 8)),
    background,
    backgroundImage,
    borderColor,
    borderWidth: Math.max(0, num(node.strokeWidth, 1)),
    borderDash,
    borderDashOffset: num(wc.borderDashOffset, 0),
    borderCap: str(wc.borderCapStyle, 'butt') as 'butt' | 'round' | 'square',
    borderJoin: str(wc.borderJoinStyle, 'round') as 'miter' | 'round' | 'bevel',
    borderSimpleMode: Boolean(wc.inputBorderSimpleMode),
    cornerRadius: Math.max(0, num(node.cornerRadius, 3)),
    textColor,
    placeholderColor: disabled ? disabledText : paint(wc.placeholderColor, palette.placeholder),
    placeholder: node.placeholder ?? '请选择…',
    fontFamily: baseFont.fontFamily,
    fontSize: num(node.fontSize, baseFont.fontSize),
    fontWeight: node.fontWeight === 'bold' ? 'bold' : baseFont.fontWeight,
    fontStyle: node.fontStyle === 'italic' ? 'italic' : baseFont.fontStyle,
    textAlign: alignRaw === 'center' ? 'center' : alignRaw === 'right' ? 'right' : 'left',
    cursor: disabled ? str(wc.disabledCursor, 'not-allowed') : hovered || focused ? str(wc.hoverCursor, 'text') : 'text',
    hoverCursor: str(wc.hoverCursor, 'text'),
    disabledCursor: str(wc.disabledCursor, 'not-allowed'),
    disabled,
    warning,
    focused,
    hovered,
    dropdownIcon: {
      icon: str(dropdownRaw.icon, DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON),
      color: paint(dropdownRaw.color, dropdownDefaultColor),
      width: Math.max(4, num(dropdownRaw.width, 12)),
      height: Math.max(4, num(dropdownRaw.height, 12)),
      rightGap: Math.max(0, num(dropdownRaw.rightGap, 8)),
      cursor: str(dropdownRaw.cursor, 'pointer'),
    },
    clearable: wc.clearable !== false,
    clearIcon: str(wc.clearBtnIcon, DEFAULT_TEMPLATE_SELECT_CLEAR_ICON),
    clearWidth: Math.max(4, num(wc.clearBtnWidth, 16)),
    clearHeight: Math.max(4, num(wc.clearBtnHeight, 16)),
    clearRightGap: Math.max(0, num(wc.clearBtnRightGap, 12)),
    clearCursor: str(wc.clearBtnCursor, 'pointer'),
    clearColor: paint(wc.clearBtnColor, palette.accent),
    clearShowWhenHover: wc.clearBtnShowWhenHover !== false,
    prefixText: str(wc.prefixText, ''),
    prefixFontFamily: str(wc.prefixFontFamily, 'sans-serif, Arial'),
    prefixFontSize: prefixSize,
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
    dropdown: {
      boxMinHeight: Math.max(0, num(dd['box.minHeight'], 0)),
      boxMaxHeight: Math.max(1, num(dd['box.maxHeight'], 320)),
      boxAlign: ddAlignRaw === 'center' || ddAlignRaw === 'right' ? ddAlignRaw : 'left',
      boxBackground: paint(dd['box.background'], 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)'),
      boxBorderWidth: Math.max(0, num(dd['box.borderWidth'], 1)),
      boxBorderColor: paint(dd['box.borderColor'], 'rgba(91,181,249,0.2)'),
      boxCornerRadius: Math.max(0, num(dd['box.cornerRadius'], 0)),
      boxShadow: dd['box.shadow'] !== false,
      boxShadowColor: paint(dd['box.shadowColor'], 'rgba(9,18,41,0.80)'),
      boxShadowBlur: Math.max(0, num(dd['box.shadowBlur'], 12)),
      boxShadowOffsetX: num(dd['box.shadowOffsetX'], 0),
      boxShadowOffsetY: num(dd['box.shadowOffsetY'], 4),
      rowHeight: Math.max(12, num(dd.rowHeight, 36)),
      rowBackgroundPattern: Array.isArray(dd.rowBackgroundPattern)
        ? dd.rowBackgroundPattern.map((v) => String(v ?? '')).filter(Boolean)
        : [],
      rowPaddingLeft: Math.max(0, ddRowPadding[0] ?? 0),
      rowPaddingRight: Math.max(0, ddRowPadding[1] ?? 20),
      labelColor: paint(ddLabel.color, '#5bb5f9'),
      fontFamily: ddFont.fontFamily,
      fontSize: ddFont.fontSize,
      fontWeight: ddFont.fontWeight,
      fontStyle: ddFont.fontStyle,
      labelAlign: ddLabelAlign === 'center' || ddLabelAlign === 'right' ? ddLabelAlign : 'left',
      labelOverflow: ddOverflow === 'ellipsis' || ddOverflow === 'break' ? ddOverflow : 'clip',
      hoverLabelColor: paint(ddHover.labelColor, '#5bb5f9'),
      hoverBackground: paint(ddHover.background, 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)'),
      selectLabelColor: paint(ddSelect.labelColor, 'rgb(255,255,255)'),
      selectBackground: paint(ddSelect.background, 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)'),
      disabledLabelColor: paint(ddDisabled.labelColor, 'rgba(120,128,136,0.6)'),
      disabledBackground: paint(ddDisabled.background, 'rgba(209,230,255,0.04)'),
      disabledCursor: str(ddDisabled.cursor, 'not-allowed'),
      iconWidth: Math.max(0, num(ddIcon.width, 12)),
      iconHeight: Math.max(0, num(ddIcon.height, 12)),
      iconRightGap: Math.max(0, num(ddIcon.rightGap, 6)),
      iconOffsetX: num(ddIcon.offsetX, 0),
      iconOffsetY: num(ddIcon.offsetY, 0),
      separatorWidth: Math.max(0, num(ddSeparator.width, 0)),
      separatorColor: paint(ddSeparator.color, 'rgba(138,204,255,0.2)'),
      separatorPaddingTop: Math.max(0, ddSepPadding[0] ?? 8),
      separatorPaddingBottom: Math.max(0, ddSepPadding[1] ?? 20),
      scrollbarColor: paint(ddScroll.scrollbarColor, 'rgba(255,255,255,0.1)'),
      scrollbarWidth: Math.max(0, num(ddScroll.scrollbarWidth, 4)),
      scrollbarGap: Math.max(0, num(ddScroll.scrollbarGap, 0)),
      scrollbarWidthAbsolute: Boolean(ddScroll.scrollbarWidthAbsolute),
      scrollbarInteractiveSize: Math.max(0, num(ddScroll.scrollbarInteractiveSize, 6)),
      autoHideScrollbar: Boolean(ddScroll.autoHideScrollbar),
      momentumScroll: ddScroll.momentumScroll !== false,
      stopPropagation: Boolean(ddScroll.stopPropagation),
      scrollable: ddScroll.scrollable !== false,
      pannable: ddScroll.pannable !== false,
      scrollSpeed: Math.max(0, num(ddScroll.scrollSpeed, 1)),
      resetWhenClear: ddScroll.resetWhenClear !== false,
    },
  }
}

export function runTemplateSelectHandleEvent(
  node: Node2D,
  event: { type: string; nativeEvent?: unknown; value?: string; oldValue?: string; option?: TemplateSelectOption },
) {
  const code = (node.widgetConfig?.inputHandleEventCode ?? '').trim()
  if (!code) return
  try {
    const data = {
      id: node.id,
      name: node.name,
      value: event.value ?? node.selectedOption ?? '',
      options: getTemplateSelectOptions(node),
      disabled: Boolean(node.disabled),
    }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    const fn = new Function('event', 'data', 'view', code)
    fn(event, data, view)
  } catch (error) {
    console.warn('[tpl-select] handleEvent failed:', error)
  }
}
