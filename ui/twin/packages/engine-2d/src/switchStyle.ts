import type { Node2D } from '@twin-studio/schema'

export interface SwitchVisual {
  labelText: string
  labelGap: number
  labelX: number
  labelY: number
  labelWidth: number
  labelHeight: number
  labelColor: string
  labelFontFamily: string
  labelFontSize: number
  labelFontWeight: 'normal' | 'bold'
  labelFontStyle: 'normal' | 'italic'
  labelDecoration: 'none' | 'underline' | 'overline' | 'line-through'
  labelStrokeWidth: number
  labelStrokeColor: string
  labelShadowColor: string
  labelShadowBlur: number
  labelShadowOffsetX: number
  labelShadowOffsetY: number
  backX: number
  backY: number
  backWidth: number
  backHeight: number
  backRadius: number
  backFill: string
  backBorderColor: string
  backBorderWidth: number
  backShadowColor: string
  backShadowBlur: number
  backShadowOffsetX: number
  backShadowOffsetY: number
  backIcon: string
  slideX: number
  slideY: number
  slideWidth: number
  slideHeight: number
  slideRadius: number
  slideFill: string
  slideBorderColor: string
  slideBorderWidth: number
  slideShadowColor: string
  slideShadowBlur: number
  slideShadowOffsetX: number
  slideShadowOffsetY: number
  slideIcon: string
  slideText: string
  slideTextColor: string
  slideTextFontFamily: string
  slideTextFontSize: number
  slideTextBold: boolean
  slideTextItalic: boolean
  cursor: string
  active: boolean
  disabled: boolean
}

function textWidth(text: string, fontSize: number, fontWeight: 'normal' | 'bold'): number {
  if (!text) return 0
  const factor = fontWeight === 'bold' ? 0.7 : 0.64
  let total = 0
  for (const ch of text) {
    total += ch.charCodeAt(0) > 255 ? fontSize * 1.02 : fontSize * factor
  }
  return Math.max(fontSize, Math.ceil(total + fontSize * 0.4))
}

export function resolveSwitchVisual(node: Node2D, width: number, height: number): SwitchVisual {
  const wc = node.widgetConfig ?? {}
  const active = Boolean(node.checked)
  const disabled = Boolean(node.disabled)
  const labelText = (node.text ?? '').trim()
  const labelGap = wc.labelButtonGap ?? wc.iconLabelGap ?? 8
  const labelOnLeft = wc.switchLabelOnButtonLeft === true
  const labelFontFamily = node.fontFamily || 'Arial'
  const labelFontSize = node.fontSize ?? 12
  const labelFontWeight: 'normal' | 'bold' = node.fontWeight === 'bold' ? 'bold' : 'normal'
  const labelFontStyle: 'normal' | 'italic' = node.fontStyle === 'italic' ? 'italic' : 'normal'
  const labelWidth = textWidth(labelText, labelFontSize, labelFontWeight)
  const labelHeight = labelText ? Math.min(height, Math.max(labelFontSize * 1.3, height)) : 0

  const backWidth = Math.max(1, wc.switchBackWidth ?? 65)
  const backHeight = Math.max(1, wc.switchBackHeight ?? 30)
  const slideWidth = Math.max(1, wc.switchSlideWidth ?? 28)
  const slideHeight = Math.max(1, wc.switchSlideHeight ?? 28)
  const slidePadding = Math.max(0, wc.switchSlidePadding ?? 3)

  const contentWidth = backWidth + (labelText ? labelGap + labelWidth : 0)
  const align = node.textAlign ?? 'left'
  let backX = align === 'right' ? width - contentWidth : align === 'center' ? (width - contentWidth) / 2 : 0
  if (labelText && labelOnLeft) backX += labelWidth + labelGap
  const backY = (height - backHeight) / 2
  const labelX = labelText ? (labelOnLeft ? backX - labelGap - labelWidth : backX + backWidth + labelGap) : 0
  const labelY = (height - labelHeight) / 2

  const slideX = active ? backX + backWidth - slidePadding - slideWidth : backX + slidePadding
  const slideY = backY + (backHeight - slideHeight) / 2

  const backFill = disabled
    ? (wc.switchDisabledBackColor ?? wc.disabledBgColor ?? '#1e293b')
    : active
      ? (wc.switchBackActiveColor ?? wc.activeColor ?? '#10b981')
      : (wc.switchBackInactiveColor ?? wc.inactiveColor ?? '#475569')
  const backBorderColor = disabled
    ? (wc.switchDisabledBackBorderColor ?? wc.disabledBorderColor ?? '#ffffff')
    : active
      ? (wc.switchBackActiveBorderColor ?? node.stroke ?? '#ffffff')
      : (wc.switchBackInactiveBorderColor ?? node.stroke ?? '#ffffff')
  const backBorderWidth = wc.switchBackBorderWidth ?? 0
  const backShadowColor = disabled
    ? (wc.switchDisabledBackShadowColor ?? 'rgba(2,6,23,0.25)')
    : active
      ? (wc.switchBackActiveShadowColor ?? 'rgba(2,6,23,0.35)')
      : (wc.switchBackInactiveShadowColor ?? 'rgba(2,6,23,0.35)')
  const backShadowBlur = wc.switchBackShadowBlur ?? 6
  const backShadowOffsetX = wc.switchBackShadowOffsetX ?? 3
  const backShadowOffsetY = wc.switchBackShadowOffsetY ?? 3
  const backIconRaw = disabled
    ? (wc.switchDisabledBackIcon ?? '')
    : active
      ? (wc.switchBackActiveIcon ?? '')
      : (wc.switchBackInactiveIcon ?? '')

  const slideFill = disabled
    ? (wc.switchDisabledSlideColor ?? wc.disabledThumbColor ?? '#94a3b8')
    : active
      ? (wc.switchSlideActiveColor ?? wc.thumbColor ?? '#ffffff')
      : (wc.switchSlideInactiveColor ?? wc.thumbInactiveColor ?? '#e2e8f0')
  const slideBorderColor = disabled
    ? (wc.switchDisabledSlideBorderColor ?? wc.disabledBorderColor ?? '#ffffff')
    : active
      ? (wc.switchSlideActiveBorderColor ?? wc.thumbBorderColor ?? '#ffffff')
      : (wc.switchSlideInactiveBorderColor ?? wc.thumbBorderColor ?? '#ffffff')
  const slideBorderWidth = wc.switchSlideBorderWidth ?? 0
  const slideShadowColor = disabled
    ? (wc.switchDisabledSlideShadowColor ?? 'rgba(2,6,23,0.25)')
    : active
      ? (wc.switchSlideActiveShadowColor ?? 'rgba(2,6,23,0.4)')
      : (wc.switchSlideInactiveShadowColor ?? 'rgba(2,6,23,0.4)')
  const slideShadowBlur = wc.switchSlideShadowBlur ?? 4
  const slideShadowOffsetX = wc.switchSlideShadowOffsetX ?? 0
  const slideShadowOffsetY = wc.switchSlideShadowOffsetY ?? 2
  const slideIconRaw = disabled
    ? (wc.switchDisabledSlideIcon ?? wc.icon ?? '')
    : active
      ? (wc.switchSlideActiveIcon ?? wc.icon ?? '')
      : (wc.switchSlideInactiveIcon ?? wc.icon ?? '')

  const slideOnText = wc.switchSlideOnText === undefined ? '启动' : wc.switchSlideOnText
  const slideOffText = wc.switchSlideOffText === undefined ? '关闭' : wc.switchSlideOffText
  const slideText = active ? slideOnText : slideOffText
  const slideTextColor = disabled
    ? (wc.switchDisabledLabelColor ?? wc.switchSlideTextColor ?? '#334155')
    : (wc.switchSlideTextColor ?? '#334155')

  return {
    labelText,
    labelGap,
    labelX,
    labelY,
    labelWidth,
    labelHeight,
    labelColor: disabled ? (wc.switchDisabledLabelColor ?? wc.disabledTextColor ?? '#64748b') : (node.textColor || '#e2e8f0'),
    labelFontFamily,
    labelFontSize,
    labelFontWeight,
    labelFontStyle,
    labelDecoration: wc.switchLabelDecoration ?? 'none',
    labelStrokeWidth: Math.max(0, wc.switchLabelStrokeWidth ?? 0),
    labelStrokeColor: wc.switchLabelStrokeColor ?? '#000000',
    labelShadowColor: wc.switchLabelShadowColor ?? '#000000',
    labelShadowBlur: Math.max(0, wc.switchLabelShadowBlur ?? 0),
    labelShadowOffsetX: wc.switchLabelShadowOffsetX ?? 0,
    labelShadowOffsetY: wc.switchLabelShadowOffsetY ?? 0,
    backX,
    backY,
    backWidth,
    backHeight,
    backRadius: Math.min(Math.max(0, wc.switchBackCornerRadius ?? backHeight / 2), backWidth / 2, backHeight / 2),
    backFill,
    backBorderColor,
    backBorderWidth,
    backShadowColor,
    backShadowBlur,
    backShadowOffsetX,
    backShadowOffsetY,
    backIcon: String(backIconRaw).trim(),
    slideX,
    slideY,
    slideWidth,
    slideHeight,
    slideRadius: Math.min(Math.max(0, wc.switchSlideCornerRadius ?? slideHeight / 2), slideWidth / 2, slideHeight / 2),
    slideFill,
    slideBorderColor,
    slideBorderWidth,
    slideShadowColor,
    slideShadowBlur,
    slideShadowOffsetX,
    slideShadowOffsetY,
    slideIcon: String(slideIconRaw).trim(),
    slideText,
    slideTextColor,
    slideTextFontFamily: wc.switchSlideTextFontFamily || node.fontFamily || 'Arial',
    slideTextFontSize: wc.switchSlideTextFontSize ?? 11,
    slideTextBold: wc.switchSlideTextBold === true,
    slideTextItalic: wc.switchSlideTextItalic === true,
    cursor: disabled ? (wc.switchDisabledCursor ?? 'not-allowed') : (node.cursor ?? 'pointer'),
    active,
    disabled,
  }
}

export function isSwitchTriggerable(node: Node2D): boolean {
  if (!node.disabled) return true
  return Boolean(node.widgetConfig?.switchDisabledTriggerEvent)
}
