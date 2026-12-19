import type { Node2D } from '@twin-studio/schema'

export type ButtonVisualState = 'normal' | 'hover' | 'active' | 'disabled'

export interface ButtonVisual {
  state: ButtonVisualState
  disabled: boolean
  triggerEventWhenDisabled: boolean
  labelText: string
  labelVisible: boolean
  labelColor: string
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  align: 'left' | 'center' | 'right'
  labelOffsetX: number
  labelOffsetY: number
  labelLineHeight: number
  labelVGap: number
  labelDecoration: 'none' | 'underline' | 'overline' | 'line-through'
  labelLetterSpacing: number
  labelStrokeWidth: number
  labelStrokeColor: string
  labelShadowColor: string
  labelShadowBlur: number
  labelShadowOffsetX: number
  labelShadowOffsetY: number
  background: string
  backgroundImage: string
  borderColor: string
  borderWidth: number
  borderType: 'solid' | 'dashed' | 'dotted'
  dashPattern: number[] | undefined
  borderDashOffset: number
  borderCap: 'butt' | 'round' | 'square'
  borderJoin: 'miter' | 'round' | 'bevel'
  borderRadius: number
  circleShape: boolean
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  iconRaw: string
  iconUrl: string
  iconPosition: 'left' | 'right' | 'top' | 'bottom'
  iconGap: number
  iconWidth: number
  iconHeight: number
  iconOffsetX: number
  iconOffsetY: number
  iconColor: string
  scale: number
  cursor: string
  transitionEnabled: boolean
  transitionDuration: number
  transitionEasing: string
  themeClass: string
}

const BUTTON_THEMES: Record<string, { background: string; border: string; color: string }> = {
  darkBlue: { background: '#2a5c9a', border: '#5bb5f9', color: '#ffffff' },
  darkGreen: { background: '#1f7a70', border: '#42baab', color: '#ffffff' },
  lightBlue: { background: '#5bb5f9', border: '#4c94cb', color: '#ffffff' },
  lightGreen: { background: '#3dcec4', border: '#34a8a0', color: '#ffffff' },
}

export const BUTTON_EASING_MAP: Record<string, string> = {
  '': 'linear',
  easeIn: 'cubic-bezier(0.42, 0, 1, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.58, 1)',
  easeBoth: 'cubic-bezier(0.42, 0, 0.58, 1)',
  easeInStrong: 'cubic-bezier(0.8, 0, 1, 1)',
  easeOutStrong: 'cubic-bezier(0, 0, 0.2, 1)',
  easeBothStrong: 'cubic-bezier(0.8, 0, 0.2, 1)',
  elasticIn: 'cubic-bezier(0.5, 0.05, 0.7, 0.7)',
  elasticOut: 'cubic-bezier(0.3, 0.3, 0.5, 0.95)',
  elasticBoth: 'ease-in-out',
  backIn: 'cubic-bezier(0.6, -0.28, 0.735, 0.045)',
  backOut: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  backBoth: 'ease-in-out',
  bounceIn: 'cubic-bezier(0.6, -0.28, 0.735, 0.045)',
  bounceOut: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  bounceBoth: 'ease-in-out',
}

function numberOr(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (Array.isArray(value)) {
    const first = value.find((v) => typeof v === 'number' && Number.isFinite(v))
    if (typeof first === 'number') return first
  }
  return fallback
}

function textOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

export function resolveButtonVisual(node: Node2D, state: ButtonVisualState): ButtonVisual {
  const wc = node.widgetConfig ?? {}
  const disabled = state === 'disabled' || Boolean(node.disabled)
  const activeState: ButtonVisualState = disabled ? 'disabled' : state
  const themeClass = wc.buttonThemeClass ?? 'use_self'
  const theme = BUTTON_THEMES[themeClass]

  const baseBackground =
    node.fill === undefined || node.fill === '' || node.fill === '#0284c7'
      ? (theme?.background ?? '#0284c7')
      : node.fill
  const baseBorderColor =
    node.stroke === undefined || node.stroke === '' || node.stroke === '#ffffff'
      ? (theme?.border ?? '#ffffff')
      : node.stroke
  const baseLabelColor =
    node.textColor === undefined || node.textColor === '' || node.textColor === '#ffffff'
      ? (theme?.color ?? '#ffffff')
      : node.textColor

  const isHover = activeState === 'hover'
  const isActive = activeState === 'active'
  const isDisabled = activeState === 'disabled'

  const stateBackground = isDisabled
    ? textOr(wc.disabledBgColor, '#1e293b')
    : isActive
      ? textOr(wc.focusBgColor, baseBackground)
      : isHover
        ? textOr(wc.hoverBgColor, baseBackground)
        : baseBackground
  const stateBackgroundImage = isDisabled
    ? textOr(wc.disabledBgImage, wc.backgroundImage ?? node.imageUrl ?? '')
    : isActive
      ? textOr(wc.activeBgImage, wc.backgroundImage ?? node.imageUrl ?? '')
      : isHover
        ? textOr(wc.hoverBgImage, wc.backgroundImage ?? node.imageUrl ?? '')
        : textOr(wc.backgroundImage, node.imageUrl ?? '')
  const stateBorderColor = isDisabled
    ? textOr(wc.disabledBorderColor, baseBorderColor)
    : isActive
      ? textOr(wc.focusBorderColor, baseBorderColor)
      : isHover
        ? textOr(wc.hoverBorderColor, baseBorderColor)
        : baseBorderColor
  const stateLabelColor = isDisabled
    ? textOr(wc.disabledTextColor, '#64748b')
    : isActive
      ? textOr(wc.focusTextColor, baseLabelColor)
      : isHover
        ? textOr(wc.hoverTextColor, baseLabelColor)
        : baseLabelColor

  const stateFontFamily = isDisabled
    ? textOr(wc.disabledFontFamily, node.fontFamily || 'Arial')
    : isActive
      ? textOr(wc.activeFontFamily, node.fontFamily || 'Arial')
      : isHover
        ? textOr(wc.hoverFontFamily, node.fontFamily || 'Arial')
        : node.fontFamily || 'Arial'
  const stateFontSize = numberOr(
    isDisabled
      ? wc.disabledFontSize
      : isActive
        ? wc.activeFontSize
        : isHover
          ? wc.hoverFontSize
          : undefined,
    node.fontSize ?? 14,
  )
  const stateFontWeight = (isDisabled
    ? wc.disabledFontWeight
    : isActive
      ? wc.activeFontWeight
      : isHover
        ? wc.hoverFontWeight
        : undefined) ?? node.fontWeight ?? 'normal'
  const stateFontStyle = (isDisabled
    ? wc.disabledFontStyle
    : isActive
      ? wc.activeFontStyle
      : isHover
        ? wc.hoverFontStyle
        : undefined) ?? node.fontStyle ?? 'normal'
  const stateDecoration = (isDisabled
    ? wc.disabledLabelDecoration
    : isActive
      ? wc.activeLabelDecoration
      : isHover
        ? wc.hoverLabelDecoration
        : undefined) ?? wc.buttonLabelDecoration ?? 'none'
  const stateLabelShadowColor = isDisabled
    ? textOr(wc.disabledLabelShadowColor, '#000000')
    : isActive
      ? textOr(wc.activeLabelShadowColor, '#000000')
      : isHover
        ? textOr(wc.hoverLabelShadowColor, wc.buttonLabelShadowColor ?? '#000000')
        : wc.buttonLabelShadowColor ?? '#000000'
  const stateScale = numberOr(
    isDisabled ? wc.disabledScale : isActive ? wc.activeScale : isHover ? wc.hoverScale : undefined,
    1,
  )

  const stateIconImage = isDisabled
    ? textOr(wc.disabledIconImage, wc.icon ?? '')
    : isActive
      ? textOr(wc.activeIconImage, wc.icon ?? '')
      : isHover
        ? textOr(wc.hoverIconImage, wc.icon ?? '')
        : wc.icon ?? ''
  const stateIconColor = isDisabled
    ? textOr(wc.disabledIconColor, stateLabelColor)
    : isActive
      ? textOr(wc.focusIconColor, stateLabelColor)
      : isHover
        ? textOr(wc.hoverIconColor, wc.iconColor ?? stateLabelColor)
        : wc.iconColor ?? stateLabelColor

  const rawIcon = stateIconImage.trim()
  const iconUrl = /^(https?:|data:|blob:)/i.test(rawIcon) ? rawIcon : ''
  const borderType = (wc.borderType ?? 'solid') as ButtonVisual['borderType']
  const parsedDash = Array.isArray(node.borderDashPattern) && node.borderDashPattern.length > 0
    ? node.borderDashPattern
    : undefined
  const dashPattern =
    borderType === 'dashed'
      ? parsedDash ?? [6, 4]
      : borderType === 'dotted'
        ? [2, 3]
        : undefined
  const transitionEnabled = Boolean(wc.buttonTransitionEnabled)
  const transitionDuration = numberOr(
    wc.buttonTransitionDuration,
    numberOr(wc.buttonTransitionFrames, 0) > 0 ? numberOr(wc.buttonTransitionFrames, 0) * 16 : 300,
  )
  const easingKey = wc.buttonTransitionEasing ?? ''
  const circleShape = wc.buttonShape === 'circle'
  const defaultPadding = numberOr(wc.inputPadding, 10)

  return {
    state: activeState,
    disabled,
    triggerEventWhenDisabled: Boolean(wc.buttonDisabledTriggerEvent),
    labelText: node.text ?? '',
    labelVisible: wc.buttonLabelVisible !== false && wc.labelVisible !== false,
    labelColor: stateLabelColor,
    fontFamily: stateFontFamily,
    fontSize: stateFontSize,
    fontWeight: stateFontWeight === 'bold' ? 'bold' : 'normal',
    fontStyle: stateFontStyle === 'italic' ? 'italic' : 'normal',
    align: node.textAlign ?? 'center',
    labelOffsetX: numberOr(wc.buttonLabelOffsetX, 0),
    labelOffsetY: numberOr(wc.buttonLabelOffsetY, 0),
    labelLineHeight: numberOr(wc.buttonLabelLineHeight, 0),
    labelVGap: numberOr(wc.buttonLabelVGap, 0),
    labelDecoration: stateDecoration,
    labelLetterSpacing: numberOr(wc.buttonLabelLetterSpacing, 0),
    labelStrokeWidth: numberOr(wc.buttonLabelStrokeWidth, 0),
    labelStrokeColor: textOr(wc.buttonLabelStrokeColor, '#000000'),
    labelShadowColor: stateLabelShadowColor,
    labelShadowBlur: numberOr(wc.buttonLabelShadowBlur, 0),
    labelShadowOffsetX: numberOr(wc.buttonLabelShadowOffsetX, 0),
    labelShadowOffsetY: numberOr(wc.buttonLabelShadowOffsetY, 0),
    background: stateBackground,
    backgroundImage: stateBackgroundImage,
    borderColor: stateBorderColor,
    borderWidth: numberOr(node.strokeWidth, 0),
    borderType,
    dashPattern,
    borderDashOffset: numberOr(wc.borderDashOffset, 0),
    borderCap: wc.borderCapStyle ?? 'butt',
    borderJoin: wc.borderJoinStyle ?? 'miter',
    borderRadius: circleShape ? 0 : numberOr(node.cornerRadius, 0),
    circleShape,
    paddingTop: numberOr(wc.buttonPaddingTop, 0),
    paddingRight: numberOr(wc.buttonPaddingRight, defaultPadding),
    paddingBottom: numberOr(wc.buttonPaddingBottom, 0),
    paddingLeft: numberOr(wc.buttonPaddingLeft, defaultPadding),
    iconRaw: rawIcon,
    iconUrl,
    iconPosition: wc.iconPosition ?? 'left',
    iconGap: numberOr(wc.iconLabelGap, numberOr(wc.iconGap, 6)),
    iconWidth: numberOr(wc.iconWidth, numberOr(wc.iconSize, 14)),
    iconHeight: numberOr(wc.iconHeight, numberOr(wc.iconSize, 14)),
    iconOffsetX: numberOr(wc.iconOffsetX, 0),
    iconOffsetY: numberOr(wc.iconOffsetY, 0),
    iconColor: stateIconColor,
    scale: stateScale,
    cursor: isDisabled
      ? (wc.disabledCursor ?? 'not-allowed')
      : isHover
        ? (wc.hoverCursor ?? 'pointer')
        : 'pointer',
    transitionEnabled,
    transitionDuration,
    transitionEasing: BUTTON_EASING_MAP[easingKey] ?? 'linear',
    themeClass,
  }
}

export function resolveButtonTooltip(node: Node2D, view?: unknown): {
  text: string
  image: string
  style: Record<string, string | number | undefined>
  width?: number
  height?: number
} | null {
  const wc = node.widgetConfig ?? {}
  if (wc.toolTipEnabled === false) return null
  const rawText = wc.toolTip ?? ''
  const image = (wc.toolTipImage ?? '').trim()
  if (!rawText && !image && !wc.toolTipFormatter && !wc.toolTipFormatterCode) return null
  let text = rawText
  const info = {
    label: node.text ?? '',
    text: rawText,
    value: node.value,
    name: node.name,
    data: node,
  }
  if (wc.toolTipFormatter) {
    text = wc.toolTipFormatter
      .replace(/\{a\}/g, node.text ?? '')
      .replace(/\{b\}/g, String(node.value ?? ''))
      .replace(/\{name\}/g, node.name ?? '')
      .replace(/\{value\}/g, String(node.value ?? ''))
  }
  const formatterCode = wc.toolTipFormatterCode?.trim()
  if (formatterCode) {
    try {
      const res = new Function('info', 'data', 'view', formatterCode)(info, node, view)
      if (typeof res === 'string') text = res
    } catch {
      // ignore user code error
    }
  }
  const style: Record<string, string | number | undefined> = {
    background: '#0f172a',
    color: '#e2e8f0',
    borderColor: '#334155',
  }
  const attrCode = wc.toolTipAttrCode?.trim()
  if (attrCode) {
    try {
      const res = new Function('info', 'data', 'view', attrCode)(info, node, view)
      if (res && typeof res === 'object') Object.assign(style, res as Record<string, string | number | undefined>)
    } catch {
      // ignore user code error
    }
  }
  let width: number | undefined
  let height: number | undefined
  const sizeCode = wc.toolTipSizeCode?.trim()
  if (sizeCode) {
    try {
      const res = new Function('info', 'data', 'view', sizeCode)(info, node, view)
      if (res && typeof res === 'object') {
        const rawW = (res as { width?: unknown; height?: unknown }).width
        const rawH = (res as { width?: unknown; height?: unknown }).height
        if (typeof rawW === 'number') width = rawW
        if (typeof rawH === 'number') height = rawH
      }
    } catch {
      // ignore user code error
    }
  }
  if (!text && !image) return null
  return { text, image, style, width, height }
}
