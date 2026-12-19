import type { Node2D } from '@twin-studio/schema'

import { paintToCss } from './GradientColorPicker'

export const DEFAULT_PASSWORD_VISIBLE_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1.8 8c1.5-2.5 3.9-3.9 6.2-3.9s4.7 1.4 6.2 3.9c-1.5 2.5-3.9 3.9-6.2 3.9S3.3 10.5 1.8 8Z' fill='none' stroke='%235bb5f9' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3Ccircle cx='8' cy='8' r='2.1' fill='none' stroke='%235bb5f9' stroke-width='1.4'/%3E%3C/svg%3E"

export const DEFAULT_PASSWORD_INVISIBLE_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1.8 8c1.5-2.5 3.9-3.9 6.2-3.9s4.7 1.4 6.2 3.9c-1.5 2.5-3.9 3.9-6.2 3.9S3.3 10.5 1.8 8Z' fill='none' stroke='%235bb5f9' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3Ccircle cx='8' cy='8' r='2.1' fill='none' stroke='%235bb5f9' stroke-width='1.4'/%3E%3Cpath d='M2.5 2.5l11 11' fill='none' stroke='%235bb5f9' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"

export const DEFAULT_INPUT_STEPPER_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 10l4-4 4 4' fill='none' stroke='%235bb5f9' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"

export const DEFAULT_INPUT_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%235bb5f9' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"

export const INPUT_EASING_OPTIONS = [
  { value: '', label: '无' },
  { value: 'easeIn', label: 'easeIn' },
  { value: 'easeOut', label: 'easeOut' },
  { value: 'easeBoth', label: 'easeBoth' },
  { value: 'easeInStrong', label: 'easeInStrong' },
  { value: 'easeOutStrong', label: 'easeOutStrong' },
  { value: 'easeBothStrong', label: 'easeBothStrong' },
  { value: 'elasticIn', label: 'elasticIn' },
  { value: 'elasticOut', label: 'elasticOut' },
  { value: 'elasticBoth', label: 'elasticBoth' },
  { value: 'backIn', label: 'backIn' },
  { value: 'backOut', label: 'backOut' },
  { value: 'backBoth', label: 'backBoth' },
  { value: 'bounceIn', label: 'bounceIn' },
  { value: 'bounceOut', label: 'bounceOut' },
  { value: 'bounceBoth', label: 'bounceBoth' },
] as const

export interface InputVisual {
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
  textOverflow: 'clip' | 'ellipsis'
  textShadowColor: string
  textShadowBlur: number
  textShadowOffsetX: number
  textShadowOffsetY: number
  value: string
  placeholder: string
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
  clearable: boolean
  clearIcon: string
  clearWidth: number
  clearHeight: number
  clearRightGap: number
  clearCursor: string
  clearColor: string
  clearShowWhenHover: boolean
  transitionEnabled: boolean
  transitionDuration: number
  transitionFrames: number
  transitionEasing: string
  cursor: string
  min: number | undefined
  max: number | undefined
  precision: number
  step: number
  showStepper: boolean
  stepperIcon: string
  stepperWidth: number
  stepperHeight: number
  stepperGap: number
  stepperRightGap: number
  stepperColor: string
  stepperActiveColor: string
  stepperDisabledColor: string
  stepperCursor: string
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
  passwordVisible: boolean
  passwordToggleTogglable: boolean
  passwordVisibleIcon: string
  passwordInvisibleIcon: string
  passwordToggleWidth: number
  passwordToggleHeight: number
  passwordToggleRightGap: number
  passwordToggleCursor: string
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

function borderFallbackDash(borderType: string | undefined): number[] | undefined {
  if (borderType === 'dashed') return [6, 4]
  if (borderType === 'dotted') return [2, 3]
  return undefined
}

export function resolveInputBorderDash(node: Node2D): number[] | undefined {
  const wc = node.widgetConfig ?? {}
  return parseDashPattern(node.borderDashPattern) ?? borderFallbackDash(wc.borderType)
}

export function formatInputValue(
  node: Node2D,
  raw: string,
  editing = false,
): string {
  const wc = node.widgetConfig ?? {}
  let out: unknown = raw
  const code = (wc.inputGetFormatterCode ?? '').trim()
  if (code) {
    try {
      const info = { value: raw, node, editing }
      const fn = /^function\b/.test(code) || /=>/.test(code)
        ? (new Function('info', `return (${code})(info)`) as (info: unknown) => unknown)
        : (new Function('info', code) as (info: unknown) => unknown)
      const next = fn(info)
      if (next !== undefined && next !== null) out = next
    } catch {
      out = raw
    }
  }
  const formatter = wc.inputFormatter ?? ''
  if (formatter) {
    const text = String(out)
    out = formatter.replace(/\{a\}/g, text).replace(/\{value\}/g, text).replace(/\{0\}/g, text)
  }
  return out === undefined || out === null ? '' : String(out)
}

export function runInputHandleEvent(
  node: Node2D,
  event: { type: string; nativeEvent?: unknown; value?: string; oldValue?: string },
) {
  const code = (node.widgetConfig?.inputHandleEventCode ?? '').trim()
  if (!code) return
  try {
    const data = {
      id: node.id,
      name: node.name,
      value: node.type === 'input-number' ? String(node.value ?? '') : node.text ?? '',
      placeholder: node.placeholder ?? (node.type === 'input-password' ? '请输入密码…' : ''),
      min: node.type === 'input-number' ? node.minValue : undefined,
      max: node.type === 'input-number' ? node.maxValue : undefined,
      disabled: Boolean(node.disabled),
    }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    const fn = new Function('event', 'data', 'view', code)
    fn(event, data, view)
  } catch (error) {
    console.warn('[input] handleEvent failed:', error)
  }
}

export function resolveInputVisual(
  node: Node2D,
  state: { hovered?: boolean; focused?: boolean; editing?: boolean } = {},
): InputVisual {
  const wc = node.widgetConfig ?? {}
  const disabled = Boolean(node.disabled)
  const isNumberInput = node.type === 'input-number'
  const isPasswordInput = node.type === 'input-password'
  const warning = Boolean(wc.warning) && !disabled
  const hovered = Boolean(state.hovered) && !disabled
  const focused = Boolean(state.focused) && !disabled
  const editing = Boolean(state.editing)

  const baseBackground = paintToCss(node.fill, isPasswordInput ? 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)' : 'transparent')
  const baseBgImage = node.imageUrl ?? ''
  const baseBorderColor = paintToCss(node.stroke, 'rgba(91,181,249,0.2)')
  const baseTextColor = paintToCss(node.textColor, 'rgb(255,255,255)')

  const disabledBg = wc.disabledBgColor ?? 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)'
  const numberHoverBorder = 'rgba(91,181,249,0.6)'
  const warnBg = wc.warnBgColor ?? (isPasswordInput ? 'rgba(255,190,184,0.08)' : baseBackground)
  const focusBg = wc.focusBgColor ?? (isPasswordInput ? 'rgba(99,164,255,0.20)' : baseBackground)
  const hoverBg = wc.hoverBgColor ?? baseBackground
  const disabledBorder = wc.disabledBorderColor ?? 'rgba(120,128,136,0.2)'
  const warnBorder = wc.warnBorderColor ?? (isPasswordInput ? 'rgb(255,120,80)' : baseBorderColor)
  const focusBorder = wc.focusBorderColor ?? (isNumberInput || isPasswordInput ? numberHoverBorder : baseBorderColor)
  const hoverBorder = wc.hoverBorderColor ?? (isNumberInput || isPasswordInput ? numberHoverBorder : baseBorderColor)
  const disabledText = wc.disabledTextColor ?? 'rgba(120,128,136,0.6)'
  const focusText = wc.focusTextColor ?? baseTextColor
  const warnText = paintToCss(wc.warnTextColor, baseTextColor)
  const hoverText = paintToCss(wc.hoverTextColor, baseTextColor)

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
  const borderDash = resolveInputBorderDash(node)
  const precision = Math.max(0, Math.min(6, Math.round(num(wc.decimals, 0))))
  const numericValue = isNumberInput && Number.isFinite(Number(node.value)) ? Number(node.value).toFixed(precision) : ''
  const paddingTop = Math.max(0, wc.inputPaddingTop ?? num(wc.inputPadding, 0))
  const paddingRight = Math.max(0, wc.inputPaddingRight ?? num(wc.inputPadding, 0))
  const paddingBottom = Math.max(0, wc.inputPaddingBottom ?? num(wc.inputPadding, 0))
  const paddingLeft = Math.max(0, wc.inputPaddingLeft ?? num(wc.inputPadding, 8))

  const clearIcon = wc.clearBtnIcon === undefined ? DEFAULT_INPUT_CLEAR_ICON : wc.clearBtnIcon
  const clearable = wc.clearable !== false && Boolean(clearIcon)
  const clearWidth = Math.max(4, num(wc.clearBtnWidth ?? wc.clearBtnSize, 16))
  const clearHeight = Math.max(4, num(wc.clearBtnHeight ?? wc.clearBtnSize, 16))
  const clearRightGap = Math.max(0, num(wc.clearBtnRightGap ?? wc.clearBtnGap, isNumberInput || isPasswordInput ? 6 : 12))
  const clearCursor = wc.clearBtnCursor ?? 'pointer'
  const clearShowWhenHover = wc.clearBtnShowWhenHover ?? true
  const clearColor = paintToCss(wc.clearBtnColor, '#5bb5f9')

  const prefixFamily = wc.prefixFontFamily || (isPasswordInput ? 'sans-serif, Arial' : node.fontFamily || 'arial, sans-serif')
  const prefixSize = num(wc.prefixFontSize, 12)
  const prefixWeight: 'normal' | 'bold' = wc.prefixFontWeight === 'bold' ? 'bold' : 'normal'
  const prefixStyle: 'normal' | 'italic' = wc.prefixFontStyle === 'italic' ? 'italic' : 'normal'
  const prefixText = wc.prefixText ?? ''
  const prefixColor = paintToCss(wc.prefixColor, isPasswordInput ? 'rgb(0,0,0)' : '#ffffff')
  const prefixTextLeftGap = Math.max(0, num(wc.prefixTextLeftGap, isPasswordInput ? 6 : 0))
  const prefixTextRightGap = Math.max(0, num(wc.prefixTextRightGap, isPasswordInput ? 6 : 0))
  const prefixTextBackground = paintToCss(wc.prefixTextBgColor, isPasswordInput ? 'rgb(247,247,247)' : 'transparent')
  const prefixIcon = wc.inputPrefixIcon ?? ''
  const prefixIconWidth = Math.max(0, num(wc.prefixIconWidth, isPasswordInput ? 12 : 16))
  const prefixIconHeight = Math.max(0, num(wc.prefixIconHeight, isPasswordInput ? 12 : 16))
  const prefixIconLeftGap = Math.max(0, num(wc.prefixIconLeftGap, isPasswordInput ? 6 : 0))
  const prefixIconRightGap = Math.max(0, num(wc.prefixIconRightGap ?? wc.prefixGap, isPasswordInput ? 6 : 0))

  const textOverflow = wc.inputTextOverflow === 'clip' ? 'clip' : 'ellipsis'
  const textShadowBlur = Math.max(0, num(wc.textShadowBlur, 6))
  const textShadowOffsetX = num(wc.textShadowOffsetX, 3)
  const textShadowOffsetY = num(wc.textShadowOffsetY, 3)
  const textShadowColor = wc.textShadowColor ? paintToCss(wc.textShadowColor, '#000000') : ''

  const cursor = disabled
    ? (wc.disabledCursor ?? 'not-allowed')
    : hovered
      ? (wc.hoverCursor ?? 'text')
      : 'text'

  const baseFontSize = num(node.fontSize, 14)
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
    fontSize: baseFontSize,
    fontWeight: baseFontWeight,
    fontStyle: baseFontStyle,
    textAlign: baseTextAlign,
    textOverflow,
    textShadowColor,
    textShadowBlur,
    textShadowOffsetX,
    textShadowOffsetY,
    value: isNumberInput ? numericValue : formatInputValue(node, node.text ?? '', editing),
    placeholder: node.placeholder ?? (isPasswordInput ? '请输入密码…' : ''),
    prefixText,
    prefixFontFamily: prefixFamily,
    prefixFontSize: prefixSize,
    prefixFontWeight: prefixWeight,
    prefixFontStyle: prefixStyle,
    prefixColor,
    prefixTextLeftGap,
    prefixTextRightGap,
    prefixTextBackground,
    prefixIcon,
    prefixIconWidth,
    prefixIconHeight,
    prefixIconLeftGap,
    prefixIconRightGap,
    clearable,
    clearIcon,
    clearWidth,
    clearHeight,
    clearRightGap,
    clearCursor,
    clearColor,
    clearShowWhenHover,
    transitionEnabled: Boolean(wc.inputTransitionEnabled),
    transitionDuration: Math.max(0, num(wc.inputTransitionDuration, 0)),
    transitionFrames: Math.max(0, num(wc.inputTransitionFrames, 0)),
    transitionEasing: wc.inputTransitionEasing ?? 'linear',
    cursor,
    min: isNumberInput && node.minValue !== undefined ? num(node.minValue, 0) : undefined,
    max: isNumberInput && node.maxValue !== undefined ? num(node.maxValue, 0) : undefined,
    precision,
    step: Math.max(0.01, num(wc.step, 1)),
    showStepper: isNumberInput && Boolean(wc.stepperIcon !== undefined ? wc.stepperIcon : wc.showStepper !== false),
    stepperIcon: wc.stepperIcon !== undefined ? wc.stepperIcon : DEFAULT_INPUT_STEPPER_ICON,
    stepperWidth: Math.max(8, num(wc.stepperWidth, 12)),
    stepperHeight: Math.max(8, num(wc.stepperHeight, 12)),
    stepperGap: Math.max(0, num(wc.stepperGap, 0)),
    stepperRightGap: Math.max(0, num(wc.stepperRightGap, 10)),
    stepperColor: paintToCss(wc.stepperColor, '#5bb5f9'),
    stepperActiveColor: paintToCss(wc.stepperActiveColor, '#4C94CB'),
    stepperDisabledColor: paintToCss(wc.stepperDisabledColor, 'rgba(120,128,136,0.6)'),
    stepperCursor: wc.stepperCursor ?? 'pointer',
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
    passwordVisible: isPasswordInput && Boolean(wc.passwordVisible),
    passwordToggleTogglable: isPasswordInput && (wc.passwordToggleTogglable ?? wc.showPasswordToggle ?? true) !== false,
    passwordVisibleIcon: wc.passwordVisibleIcon ?? DEFAULT_PASSWORD_VISIBLE_ICON,
    passwordInvisibleIcon: wc.passwordInvisibleIcon ?? DEFAULT_PASSWORD_INVISIBLE_ICON,
    passwordToggleWidth: Math.max(4, num(wc.passwordToggleWidth ?? wc.passwordToggleSize, 12)),
    passwordToggleHeight: Math.max(4, num(wc.passwordToggleHeight ?? wc.passwordToggleSize, 12)),
    passwordToggleRightGap: Math.max(0, num(wc.passwordToggleRightGap, 12)),
    passwordToggleCursor: wc.passwordToggleCursor ?? 'pointer',
  }
}
