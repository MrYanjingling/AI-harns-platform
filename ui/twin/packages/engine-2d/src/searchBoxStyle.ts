import type { Node2D } from '@twin-studio/schema'

export const DEFAULT_SEARCH_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%23606266' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"

const LEGACY_SEARCH_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='6.2' fill='none' stroke='%23a8abb2' stroke-width='1.3'/%3E%3Cpath d='M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2' stroke='%23a8abb2' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E"

export interface SearchBoxVisual {
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  background: string
  backgroundImage: string
  borderColor: string
  borderWidth: number
  cornerRadius: number
  borderDash: number[] | undefined
  borderDashOffset: number
  borderCap: 'butt' | 'round' | 'square'
  borderJoin: 'miter' | 'round' | 'bevel'
  borderSimpleMode: boolean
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
  prefixTextBgColor: string
  prefixIcon: string
  prefixIconWidth: number
  prefixIconHeight: number
  prefixIconLeftGap: number
  prefixIconRightGap: number
  prefixGap: number
  showBuiltinSearch: boolean
  builtinSearchColor: string
  clearable: boolean
  clearIcon: string
  clearColor: string
  clearWidth: number
  clearHeight: number
  clearRightGap: number
  clearCursor: string
  clearShowWhenHover: boolean
  transitionEnabled: boolean
  transitionDuration: number
  transitionFrames: number
  transitionEasing: string
  cursor: string
  disabled: boolean
  warning: boolean
  focused: boolean
  hovered: boolean
}

function parseDashPattern(raw: string | undefined): number[] | undefined {
  if (!raw) return undefined
  const nums = raw
    .split(/[,\s]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 0)
  return nums.length > 0 ? nums : undefined
}

export function formatSearchValue(node: Node2D, raw: string, editing = false): string {
  if (!raw) return raw
  const wc = node.widgetConfig ?? {}
  let out: unknown = raw
  const code = (wc.searchGetFormatterCode ?? '').trim()
  if (code) {
    try {
      const fn = /^function\b/.test(code) || /=>/.test(code)
        ? (new Function('value', 'info', `return (${code})(value, info)`) as (v: string, info: unknown) => unknown)
        : (new Function('value', 'info', code) as (v: string, info: unknown) => unknown)
      const next = fn(raw, { node, editing })
      if (next !== undefined && next !== null) out = next
    } catch {
      out = raw
    }
  }
  const formatter = wc.searchFormatter ?? ''
  if (formatter) {
    const text = String(out)
    out = formatter.replace(/\{a\}/g, text).replace(/\{value\}/g, text)
  }
  return out === undefined || out === null ? '' : String(out)
}

export function resolveSearchBoxVisual(
  node: Node2D,
  state: { hovered?: boolean; focused?: boolean; editing?: boolean } = {},
): SearchBoxVisual {
  const wc = node.widgetConfig ?? {}
  const disabled = Boolean(node.disabled)
  const warning = Boolean(wc.warning) && !disabled
  const hovered = Boolean(state.hovered) && !disabled
  const focused = Boolean(state.focused) && !disabled
  const editing = Boolean(state.editing)

  const baseBg = node.fill || '#ffffff'
  const baseBgImage = wc.searchBgImage ?? node.imageUrl ?? ''
  let background = baseBg
  let backgroundImage = baseBgImage
  if (disabled) {
    background = wc.disabledBgColor ?? '#ffffff'
    backgroundImage = wc.disabledBgImage ?? baseBgImage
  } else if (warning) {
    background = wc.warnBgColor ?? '#fef2f2'
    backgroundImage = wc.warnBgImage ?? baseBgImage
  } else if (focused) {
    background = wc.focusBgColor ?? baseBg
    backgroundImage = wc.focusBgImage ?? baseBgImage
  } else if (hovered) {
    background = wc.hoverBgColor ?? baseBg
    backgroundImage = wc.hoverBgImage ?? baseBgImage
  }

  const baseBorderColor = node.stroke || '#ffffff'
  let borderColor = baseBorderColor
  if (disabled) borderColor = wc.disabledBorderColor ?? '#ffffff'
  else if (warning) borderColor = wc.warnBorderColor ?? '#ffffff'
  else if (focused) borderColor = wc.focusBorderColor ?? baseBorderColor
  else if (hovered) borderColor = wc.hoverBorderColor ?? baseBorderColor

  const baseTextColor = node.textColor || '#606266'
  let textColor = baseTextColor
  if (disabled) textColor = wc.disabledTextColor ?? '#94a3b8'
  else if (warning) textColor = wc.warnTextColor ?? '#b91c1c'
  else if (focused) textColor = wc.focusTextColor ?? baseTextColor
  const placeholderColor = disabled ? (wc.disabledTextColor ?? '#94a3b8') : (wc.placeholderColor ?? '#a8abb2')

  const paddingTop = Math.max(0, wc.searchPaddingTop ?? wc.inputPadding ?? 0)
  const paddingRight = Math.max(0, wc.searchPaddingRight ?? wc.inputPadding ?? 0)
  const paddingBottom = Math.max(0, wc.searchPaddingBottom ?? wc.inputPadding ?? 0)
  const paddingLeft = Math.max(0, wc.searchPaddingLeft ?? wc.inputPadding ?? 8)

  const borderType = wc.borderType ?? 'solid'
  const borderDash =
    parseDashPattern(wc.searchBorderPattern) ??
    (borderType === 'dashed' ? [6, 4] : borderType === 'dotted' ? [2, 3] : undefined)
  const prefixText = wc.prefixText ?? ''
  const prefixIcon = wc.icon ?? ''
  const clearable = wc.clearable !== false
  const clearIcon =
    wc.clearBtnIcon === undefined || wc.clearBtnIcon === LEGACY_SEARCH_CLEAR_ICON
      ? DEFAULT_SEARCH_CLEAR_ICON
      : wc.clearBtnIcon
  const shellCursor = disabled ? (wc.disabledCursor ?? 'not-allowed') : hovered ? (wc.hoverCursor ?? 'text') : 'text'
  const prefixFontFamily = wc.prefixFontFamily || node.fontFamily || 'Arial'
  const prefixFontSize = wc.prefixFontSize ?? 12
  const prefixFontWeight: 'normal' | 'bold' = wc.prefixFontWeight === 'bold' ? 'bold' : 'normal'
  const prefixFontStyle: 'normal' | 'italic' = wc.prefixFontStyle === 'italic' ? 'italic' : 'normal'
  const prefixColor = wc.prefixColor ?? '#606266'
  const builtinSearchColor = wc.activeColor ?? '#63a4ff'
  const prefixTextLeftGap = Math.max(0, wc.prefixTextLeftGap ?? 0)
  const prefixTextRightGap = Math.max(0, wc.prefixTextRightGap ?? 0)
  const prefixIconLeftGap = Math.max(0, wc.prefixIconLeftGap ?? 0)
  const prefixGap = Math.max(0, wc.prefixGap ?? 6)
  const prefixIconRightGap = Math.max(0, wc.prefixIconRightGap ?? prefixGap)

  return {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    background,
    backgroundImage,
    borderColor,
    borderWidth: Math.max(0, node.strokeWidth ?? 0),
    cornerRadius: Math.max(0, node.cornerRadius ?? 0),
    borderDash,
    borderDashOffset: wc.borderDashOffset ?? 0,
    borderCap: (wc.borderCapStyle ?? 'butt') as 'butt' | 'round' | 'square',
    borderJoin: (wc.borderJoinStyle ?? 'miter') as 'miter' | 'round' | 'bevel',
    borderSimpleMode: wc.searchBorderSimpleMode === true,
    textColor,
    placeholderColor,
    fontFamily: node.fontFamily || 'Arial',
    fontSize: node.fontSize ?? 14,
    fontWeight: node.fontWeight === 'bold' ? 'bold' : 'normal',
    fontStyle: node.fontStyle === 'italic' ? 'italic' : 'normal',
    textAlign: node.textAlign === 'center' ? 'center' : node.textAlign === 'right' ? 'right' : 'left',
    textOverflow: wc.searchTextOverflow === 'clip' ? 'clip' : 'ellipsis',
    textShadowColor: wc.textShadowColor ?? '#000000',
    textShadowBlur: Math.max(0, wc.textShadowBlur ?? 0),
    textShadowOffsetX: wc.textShadowOffsetX ?? 0,
    textShadowOffsetY: wc.textShadowOffsetY ?? 0,
    value: formatSearchValue(node, node.text ?? '', editing),
    placeholder: node.placeholder || '请输入关键字',
    prefixText,
    prefixFontFamily,
    prefixFontSize,
    prefixFontWeight,
    prefixFontStyle,
    prefixColor,
    prefixTextLeftGap,
    prefixTextRightGap,
    prefixTextBgColor: wc.prefixTextBgColor ?? '',
    prefixIcon,
    prefixIconWidth: Math.max(0, wc.prefixIconWidth ?? 16),
    prefixIconHeight: Math.max(0, wc.prefixIconHeight ?? 16),
    prefixIconLeftGap,
    prefixIconRightGap,
    prefixGap,
    showBuiltinSearch: wc.showControls !== false && !prefixIcon.trim() && !prefixText.trim(),
    builtinSearchColor,
    clearable,
    clearIcon,
    clearColor: wc.clearBtnColor ?? builtinSearchColor,
    clearWidth: Math.max(4, wc.clearBtnWidth ?? wc.clearBtnSize ?? 16),
    clearHeight: Math.max(4, wc.clearBtnHeight ?? wc.clearBtnSize ?? 16),
    clearRightGap: Math.max(0, wc.clearBtnRightGap ?? wc.clearBtnGap ?? 6),
    clearCursor: wc.clearBtnCursor ?? 'pointer',
    clearShowWhenHover: wc.clearBtnShowWhenHover ?? false,
    transitionEnabled: wc.searchTransitionEnabled === true,
    transitionDuration: Math.max(0, wc.searchTransitionDuration ?? 0),
    transitionFrames: Math.max(0, wc.searchTransitionFrames ?? 0),
    transitionEasing: wc.searchTransitionEasing ?? 'linear',
    cursor: shellCursor,
    disabled,
    warning,
    focused,
    hovered,
  }
}

export function cssTransitionEasing(raw: string): string {
  const map: Record<string, string> = {
    linear: 'linear',
    ease: 'ease',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
    easeInStrong: 'cubic-bezier(0.6, 0, 1, 1)',
    easeOutStrong: 'cubic-bezier(0, 0, 0.4, 1)',
    easeBothStrong: 'cubic-bezier(0.6, 0, 0.4, 1)',
    elasticIn: 'ease-in',
    elasticOut: 'ease-out',
    elasticBoth: 'ease-in-out',
    backIn: 'ease-in',
    backOut: 'ease-out',
    backBoth: 'ease-in-out',
    bounceIn: 'ease-out',
    bounceOut: 'ease-in',
    bounceBoth: 'ease-in-out',
  }
  return map[raw] ?? raw ?? 'linear'
}

export function runSearchHandleEvent(node: Node2D, event: { type: string; nativeEvent?: unknown; value?: string }) {
  const code = (node.widgetConfig?.searchHandleEventCode ?? '').trim()
  if (!code) return
  try {
    const data = { id: node.id, name: node.name, value: node.text ?? '', placeholder: node.placeholder ?? '' }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    const fn = new Function('event', 'data', 'view', code)
    fn(event, data, view)
  } catch (error) {
    console.warn('[search-box] handleEvent failed:', error)
  }
}
