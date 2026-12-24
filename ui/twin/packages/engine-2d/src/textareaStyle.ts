import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

import { paintToCss } from './GradientColorPicker'
import { DEFAULT_INPUT_CLEAR_ICON } from './inputStyle'

export const DEFAULT_TEXTAREA_CLEAR_ICON = DEFAULT_INPUT_CLEAR_ICON

export interface TextareaVisual {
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
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  textAlign: 'left' | 'center' | 'right'
  lineHeight: number
  lastLine: boolean
  value: string
  placeholder: string
  clearable: boolean
  clearIcon: string
  clearWidth: number
  clearHeight: number
  clearRightGap: number
  clearCursor: string
  clearColor: string
  clearShowWhenHover: boolean
  hoverCursor: string
  disabledCursor: string
  cursor: string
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
  disabled: boolean
  warning: boolean
  focused: boolean
  hovered: boolean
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

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function parseDashPattern(value: unknown): number[] | undefined {
  if (Array.isArray(value)) {
    const nums = value.map((item) => Number(item)).filter((item) => Number.isFinite(item) && item >= 0)
    return nums.length > 0 ? nums : undefined
  }
  if (typeof value === 'string') {
    const nums = value
      .split(/[,\s]+/)
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isFinite(item) && item >= 0)
    return nums.length > 0 ? nums : undefined
  }
  return undefined
}

export function resolveTextareaBorderDash(node: Node2D): number[] | undefined {
  const wc = node.widgetConfig ?? {}
  const explicit = parseDashPattern(node.borderDashPattern)
  if (explicit) return explicit
  const borderType = wc.borderType ?? 'solid'
  if (borderType === 'dashed') return [6, 4]
  if (borderType === 'dotted') return [2, 3]
  return undefined
}

export function resolveTextareaVisual(
  node: Node2D,
  state: { hovered?: boolean; focused?: boolean; editing?: boolean } = {},
): TextareaVisual {
  const wc = node.widgetConfig ?? {}
  const disabled = Boolean(node.disabled)
  const warning = Boolean(wc.warning) && !disabled
  const hovered = Boolean(state.hovered) && !disabled
  const focused = Boolean(state.focused) && !disabled

  const baseBackground = paintToCss(
    node.fill,
    'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
  )
  const baseBgImage = node.imageUrl ?? ''
  const baseBorderColor = paintToCss(node.stroke, 'rgba(91,181,249,0.2)')
  const baseTextColor = paintToCss(node.textColor, 'rgb(255,255,255)')

  const wcRecord = wc as unknown as Record<string, unknown>
  const legacyNode = node as unknown as Record<string, unknown>
  const stateRaw = (key: string): string | undefined => {
    const value = wcRecord[key] !== undefined ? wcRecord[key] : legacyNode[key]
    return typeof value === 'string' ? value : undefined
  }
  const disabledBg =
    stateRaw('disabledBgColor') ??
    'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)'
  const warnBg = stateRaw('warnBgColor') ?? 'rgba(255,190,184,0.08)'
  const focusBg = stateRaw('focusBgColor') ?? 'rgba(99,164,255,0.20)'
  const hoverBg = stateRaw('hoverBgColor') ?? baseBackground
  const disabledBorder = stateRaw('disabledBorderColor') ?? 'rgba(120,128,136,0.2)'
  const warnBorder = stateRaw('warnBorderColor') ?? 'rgb(255,120,80)'
  const focusBorder = stateRaw('focusBorderColor') ?? 'rgba(91,181,249,0.6)'
  const hoverBorder = stateRaw('hoverBorderColor') ?? 'rgba(91,181,249,0.6)'
  const disabledText = stateRaw('disabledTextColor') ?? 'rgba(120,128,136,0.6)'
  const focusText = stateRaw('focusTextColor') ?? baseTextColor
  const warnText = stateRaw('warnTextColor') ?? baseTextColor
  const hoverText = stateRaw('hoverTextColor') ?? baseTextColor

  let background = baseBackground
  let backgroundImage = baseBgImage
  let borderColor = baseBorderColor
  let textColor = baseTextColor
  if (disabled) {
    background = paintToCss(disabledBg, 'rgba(120,128,136,0.15)')
    backgroundImage = wc.disabledBgImage ?? baseBgImage
    borderColor = paintToCss(disabledBorder, 'rgba(120,128,136,0.2)')
    textColor = disabledText
  } else if (warning) {
    background = paintToCss(warnBg, baseBackground)
    backgroundImage = wc.warnBgImage ?? baseBgImage
    borderColor = paintToCss(warnBorder, baseBorderColor)
    textColor = warnText
  } else if (focused) {
    background = paintToCss(focusBg, baseBackground)
    backgroundImage = wc.focusBgImage ?? baseBgImage
    borderColor = paintToCss(focusBorder, baseBorderColor)
    textColor = focusText
  } else if (hovered) {
    background = paintToCss(hoverBg, baseBackground)
    backgroundImage = wc.hoverBgImage ?? baseBgImage
    borderColor = paintToCss(hoverBorder, baseBorderColor)
    textColor = hoverText
  }

  const borderType = wc.borderType ?? 'solid'
  const borderDash = resolveTextareaBorderDash(node)
  const fontSize = num(node.fontSize, 14)
  const lineHeightRaw = num(wc.lineHeight, 24)
  const lineHeight = lineHeightRaw < 4 ? Math.max(8, lineHeightRaw * fontSize) : Math.max(8, lineHeightRaw)
  const paddingTop = Math.max(0, num(wc.inputPaddingTop ?? wc.inputPadding, 8))
  const paddingRight = Math.max(0, num(wc.inputPaddingRight ?? wc.inputPadding, 8))
  const paddingBottom = Math.max(0, num(wc.inputPaddingBottom ?? wc.inputPadding, 8))
  const paddingLeft = Math.max(0, num(wc.inputPaddingLeft ?? wc.inputPadding, 8))

  const clearIcon = wc.clearBtnIcon === undefined ? DEFAULT_TEXTAREA_CLEAR_ICON : wc.clearBtnIcon
  const clearable = wc.clearable !== false && Boolean(clearIcon)
  const clearWidth = Math.max(4, num(wc.clearBtnWidth ?? wc.clearBtnSize, 16))
  const clearHeight = Math.max(4, num(wc.clearBtnHeight ?? wc.clearBtnSize, 16))
  const clearRightGap = Math.max(0, num(wc.clearBtnRightGap ?? wc.clearBtnGap, 6))
  const clearCursor = wc.clearBtnCursor ?? 'pointer'
  const clearShowWhenHover = wc.clearBtnShowWhenHover ?? true
  const clearColor = paintToCss(wc.clearBtnColor, '#5bb5f9')

  const hoverCursor = wc.hoverCursor ?? 'text'
  const disabledCursor = wc.disabledCursor ?? 'not-allowed'
  const cursor = disabled ? disabledCursor : hovered ? hoverCursor : 'text'
  const baseFontFamily = node.fontFamily || 'arial, sans-serif'
  const baseFontWeight: 'normal' | 'bold' = node.fontWeight === 'bold' ? 'bold' : 'normal'
  const baseFontStyle: 'normal' | 'italic' = node.fontStyle === 'italic' ? 'italic' : 'normal'
  const baseTextAlign: 'left' | 'center' | 'right' =
    node.textAlign === 'center' ? 'center' : node.textAlign === 'right' ? 'right' : 'left'
  const baseBorderWidth = Math.max(0, num(node.strokeWidth, 1))
  const cornerRadius = Math.max(0, num(node.cornerRadius, 3))

  return {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    background,
    backgroundImage,
    borderColor,
    borderWidth: baseBorderWidth,
    borderDash: borderType === 'solid' && !parseDashPattern(node.borderDashPattern) ? undefined : borderDash,
    borderDashOffset: num(wc.borderDashOffset, 0),
    borderCap: (wc.borderCapStyle ?? 'butt') as 'butt' | 'round' | 'square',
    borderJoin: (wc.borderJoinStyle ?? 'round') as 'miter' | 'round' | 'bevel',
    borderSimpleMode: Boolean(wc.inputBorderSimpleMode),
    cornerRadius,
    textColor,
    placeholderColor: disabled ? disabledText : paintToCss(wc.placeholderColor, 'rgba(255,255,255,0.5)'),
    fontFamily: baseFontFamily,
    fontSize,
    fontWeight: baseFontWeight,
    fontStyle: baseFontStyle,
    textAlign: baseTextAlign,
    lineHeight,
    lastLine: wc.lastLine !== false,
    value: node.text ?? '',
    placeholder: node.placeholder ?? '请输入内容…',
    clearable,
    clearIcon,
    clearWidth,
    clearHeight,
    clearRightGap,
    clearCursor,
    clearColor,
    clearShowWhenHover,
    hoverCursor,
    disabledCursor,
    cursor,
    popoverTrigger: wc.inputPopoverTrigger !== undefined ? wc.inputPopoverTrigger : wc.popoverEnabled === false ? '' : 'hover',
    popoverImage: wc.inputPopoverImage ?? '',
    popoverPlacement: wc.inputPopoverPlacement ?? wc.popoverPosition ?? 'top',
    popoverDistance: Math.max(0, num(wc.inputPopoverDistance, 6)),
    popoverWidth: Math.max(0, num(wc.inputPopoverWidth, 0)),
    popoverHeight: Math.max(0, num(wc.inputPopoverHeight, 0)),
    popoverHideLater: wc.inputPopoverHideLater ?? true,
    popoverText: wc.popoverText ?? '',
    popoverBgColor: paintToCss(wc.popoverBgColor, '#1e293b'),
    popoverTextColor: paintToCss(wc.popoverTextColor, '#e2e8f0'),
    popoverBorderColor: paintToCss(wc.popoverBorderColor, '#38bdf8'),
    disabled,
    warning,
    focused,
    hovered,
    scrollable: wc.scrollable !== false,
    pannable: wc.pannable !== false,
    scrollbarColor: paintToCss(wc.scrollbarColor, 'rgba(23,139,255,0.60)'),
    scrollbarWidth: Math.max(0, num(wc.scrollbarWidth, 4)),
    scrollbarGap: Math.max(0, num(wc.scrollbarGap, 0)),
    scrollbarWidthAbsolute: Boolean(wc.scrollbarWidthAbsolute),
    scrollbarInteractiveSize: Math.max(0, num(wc.scrollbarInteractiveSize, 6)),
    scrollSpeed: Math.max(0, num(wc.scrollSpeed, 1)),
    autoHideScrollbar: Boolean(wc.autoHideScrollbar),
    momentumScroll: wc.momentumScroll !== false,
    stopPropagation: Boolean(wc.stopPropagation),
    scrollbarTrackColor: paintToCss(wc.scrollbarTrackColor, 'transparent'),
    scrollbarTrackCornerRadius: Math.max(0, num(wc.scrollbarTrackCornerRadius, 0)),
    scrollbarTrackExtendSize: Math.max(0, num(wc.scrollbarTrackExtendSize, 0)),
  }
}

export function runTextareaHandleEvent(
  node: Node2D,
  event: { type: string; nativeEvent?: unknown; value?: string; oldValue?: string },
) {
  runNodeComponentEvent(
    node,
    { kind: event.type, ...event },
    { width: node.width, height: node.height, id: node.id, name: node.name },
  )
}
