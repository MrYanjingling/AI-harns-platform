import { useEffect, useState } from 'react'
import { Circle, Group, Image as KonvaImage, Line, Path, Rect, Text } from 'react-konva'

import { DEFAULT_INPUT_CLEAR_ICON, DEFAULT_INPUT_STEPPER_ICON, DEFAULT_PASSWORD_INVISIBLE_ICON, DEFAULT_PASSWORD_VISIBLE_ICON, resolveInputVisual } from '../../inputStyle'
import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test(value.trim())
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(() => getCachedHtmlImage(src))
  useEffect(() => {
    const cached = getCachedHtmlImage(src)
    if (cached) {
      setImg(cached)
      return
    }
    if (!src || !isImageUrl(src)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img
}

function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}

function measureText(text: string, fontSize: number): number {
  if (!text) return 0
  let width = 0
  for (const ch of text) {
    width += ch.charCodeAt(0) > 255 ? fontSize * 0.95 : fontSize * 0.58
  }
  return Math.ceil(width)
}

export function InputCanvas({
  node,
  w,
  h,
  commonProps,
  shapeShadowProps,
}: WidgetCanvasContext) {
  const sv = resolveInputVisual(node)
  const isNumberInput = node.type === 'input-number'
  const isPasswordInput = node.type === 'input-password'
  const rawValue = node.text ?? ''
  const passwordPlain = isPasswordInput && sv.passwordToggleTogglable && sv.passwordVisible
  const passwordMasked = rawValue.replace(/./gs, '•')
  const hasValue = isNumberInput ? Number.isFinite(Number(node.value)) : rawValue.length > 0
  const displayValue = isNumberInput
    ? (hasValue ? sv.value : sv.placeholder)
    : isPasswordInput
      ? (hasValue ? (passwordPlain ? rawValue : passwordMasked) : sv.placeholder)
      : hasValue
        ? sv.value
        : sv.placeholder
  const textColor = solidColor(hasValue ? sv.textColor : sv.placeholderColor, '#ffffff')
  const borderColor = solidColor(sv.borderColor, 'rgba(91,181,249,0.2)')
  const prefixIconImg = useHtmlImage(sv.prefixIcon)
  const backgroundImg = useHtmlImage(sv.backgroundImage)
  const clearIconImg = useHtmlImage(sv.clearIcon)
  const popoverImg = useHtmlImage(sv.popoverImage)
  const stepperIconImg = useHtmlImage(sv.stepperIcon === DEFAULT_INPUT_STEPPER_ICON ? '' : sv.stepperIcon)
  const passwordActiveIcon = isPasswordInput ? (sv.passwordVisible ? sv.passwordVisibleIcon : sv.passwordInvisibleIcon) : ''
  const passwordActiveIconRaw = passwordActiveIcon.trim()
  const passwordIconDefault =
    passwordActiveIconRaw === DEFAULT_PASSWORD_VISIBLE_ICON ||
    passwordActiveIconRaw === DEFAULT_PASSWORD_INVISIBLE_ICON
  const passwordIconImg = useHtmlImage(isPasswordInput && !passwordIconDefault ? passwordActiveIconRaw : '')
  const backgroundProps = paintToKonvaProps(sv.background, 0, 0, w, h, 'transparent')
  const prefixIconRaw = sv.prefixIcon.trim()
  const prefixIconIsUrl = isImageUrl(prefixIconRaw)
  const prefixTextWidth = measureText(sv.prefixText, sv.prefixFontSize)
  const prefixTextBlockW = sv.prefixText
    ? sv.prefixTextLeftGap + prefixTextWidth + sv.prefixTextRightGap
    : 0
  const showPrefixIcon = Boolean(prefixIconRaw) && sv.prefixIconWidth > 0 && sv.prefixIconHeight > 0
  const prefixIconBlockW = showPrefixIcon
    ? (sv.prefixText ? 0 : sv.prefixIconLeftGap) + sv.prefixIconWidth + sv.prefixIconRightGap
    : 0
  const prefixW = prefixTextBlockW + prefixIconBlockW
  const clearVisible = sv.clearable && hasValue && !sv.disabled
  const showStepper = isNumberInput && sv.showStepper && Boolean(sv.stepperIcon)
  const showPasswordToggle = isPasswordInput && sv.passwordToggleTogglable && Boolean(passwordActiveIconRaw)
  const passwordToggleReserve = showPasswordToggle ? sv.passwordToggleWidth + sv.passwordToggleRightGap + 2 : 0
  const stepperRightReserve = showStepper ? sv.stepperWidth + sv.stepperRightGap + 2 : 0
  const clearBlockReserve = clearVisible ? sv.clearWidth + sv.clearRightGap : 0
  const rightReserve = sv.paddingRight + passwordToggleReserve + stepperRightReserve + clearBlockReserve
  const textX = sv.paddingLeft + prefixW
  const textW = Math.max(8, w - textX - rightReserve)
  const textH = Math.max(8, h - sv.paddingTop - sv.paddingBottom)
  const showShadow = Boolean(sv.textShadowColor)
  const clearX =
    w -
    passwordToggleReserve -
    (showStepper ? sv.stepperWidth + sv.stepperRightGap + 2 : 0) -
    sv.clearRightGap -
    sv.clearWidth
  const clearY = (h - sv.clearHeight) / 2
  const passwordToggleX = w - sv.passwordToggleRightGap - sv.passwordToggleWidth
  const passwordToggleY = (h - sv.passwordToggleHeight) / 2
  const stepperX = w - sv.stepperRightGap - sv.stepperWidth
  const stepperTotalH = sv.stepperHeight * 2 + sv.stepperGap
  const stepperTopY = (h - stepperTotalH) / 2
  const prefixTextX = sv.prefixText ? sv.paddingLeft + sv.prefixTextLeftGap : 0
  const prefixIconX = sv.prefixText
    ? sv.paddingLeft + prefixTextBlockW + sv.prefixIconLeftGap
    : sv.paddingLeft + sv.prefixIconLeftGap
  const borderW = sv.borderWidth
  const cornerRadius = Math.min(sv.cornerRadius, w / 2, h / 2)
  const hasPopoverContent = Boolean(sv.popoverText.trim() || sv.popoverImage.trim())
  const showPopover = hasPopoverContent && sv.popoverTrigger !== ''
  const popoverText = sv.popoverText.trim()
  const popoverTextW = measureText(popoverText, 10)
  const popoverBoxW = sv.popoverWidth > 0
    ? sv.popoverWidth
    : Math.max(64, Math.min(260, popoverTextW + 24 + (sv.popoverImage.trim() ? 22 : 0)))
  const popoverBoxH = sv.popoverHeight > 0
    ? sv.popoverHeight
    : sv.popoverImage.trim()
      ? 38
      : popoverText
        ? 24
        : 16
  const popoverGap = sv.popoverDistance
  let popoverX = (w - popoverBoxW) / 2
  let popoverY = -popoverBoxH - popoverGap
  const placement = sv.popoverPlacement
  if (placement === 'bottom') {
    popoverX = (w - popoverBoxW) / 2
    popoverY = h + popoverGap
  } else if (placement === 'left') {
    popoverX = -popoverBoxW - popoverGap
    popoverY = (h - popoverBoxH) / 2
  } else if (placement === 'right') {
    popoverX = w + popoverGap
    popoverY = (h - popoverBoxH) / 2
  } else if (placement === 'topLeft') {
    popoverX = 0
    popoverY = -popoverBoxH - popoverGap
  } else if (placement === 'topRight') {
    popoverX = w - popoverBoxW
    popoverY = -popoverBoxH - popoverGap
  } else if (placement === 'rightTop') {
    popoverX = w + popoverGap
    popoverY = 0
  } else if (placement === 'rightBottom') {
    popoverX = w + popoverGap
    popoverY = h - popoverBoxH
  } else if (placement === 'bottomRight') {
    popoverX = w - popoverBoxW
    popoverY = h + popoverGap
  } else if (placement === 'bottomLeft') {
    popoverX = 0
    popoverY = h + popoverGap
  } else if (placement === 'leftBottom') {
    popoverX = -popoverBoxW - popoverGap
    popoverY = h - popoverBoxH
  } else if (placement === 'leftTop') {
    popoverX = -popoverBoxW - popoverGap
    popoverY = 0
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        cornerRadius={cornerRadius}
        {...backgroundProps}
        {...shapeShadowProps}
      />
      {backgroundImg ? (
        <Group
          clipFunc={(ctx) => {
            ctx.beginPath()
            ctx.roundRect(0, 0, w, h, cornerRadius)
            ctx.closePath()
          }}
          listening={false}
        >
          <KonvaImage image={backgroundImg} x={0} y={0} width={w} height={h} />
        </Group>
      ) : null}
      {borderW > 0 ? (
        sv.borderSimpleMode ? (
          <Line
            points={[0, h - borderW / 2, w, h - borderW / 2]}
            stroke={borderColor}
            strokeWidth={borderW}
            dash={sv.borderDash}
            dashOffset={sv.borderDashOffset}
            lineCap={sv.borderCap}
            listening={false}
          />
        ) : (
          <Rect
            x={borderW / 2}
            y={borderW / 2}
            width={Math.max(0, w - borderW)}
            height={Math.max(0, h - borderW)}
            cornerRadius={Math.max(0, cornerRadius - borderW / 2)}
            stroke={borderColor}
            strokeWidth={borderW}
            dash={sv.borderDash}
            dashOffset={sv.borderDashOffset}
            lineCap={sv.borderCap}
            lineJoin={sv.borderJoin}
            fill="transparent"
            listening={false}
          />
        )
      ) : null}
      {sv.prefixText ? (
        <>
          {sv.prefixTextBackground && sv.prefixTextBackground !== 'transparent' ? (
            <Rect
              x={sv.paddingLeft}
              y={sv.paddingTop}
              width={Math.max(1, prefixTextBlockW)}
              height={Math.max(1, textH)}
              {...paintToKonvaProps(sv.prefixTextBackground, sv.paddingLeft, sv.paddingTop, Math.max(1, prefixTextBlockW), Math.max(1, textH), 'transparent')}
              listening={false}
            />
          ) : null}
          <Text
            x={prefixTextX}
            y={sv.paddingTop}
            width={Math.max(1, prefixTextWidth)}
            height={Math.max(1, textH)}
            align="left"
            verticalAlign="middle"
            text={sv.prefixText}
            fill={solidColor(sv.prefixColor, '#ffffff')}
            fontFamily={sv.prefixFontFamily}
            fontSize={sv.prefixFontSize}
            fontStyle={[sv.prefixFontStyle === 'italic' ? 'italic' : '', sv.prefixFontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
            wrap="none"
            listening={false}
          />
        </>
      ) : null}
      {showPrefixIcon ? (
        prefixIconIsUrl ? (
          prefixIconImg ? (
            <KonvaImage
              image={prefixIconImg}
              x={prefixIconX}
              y={(h - sv.prefixIconHeight) / 2}
              width={sv.prefixIconWidth}
              height={sv.prefixIconHeight}
              listening={false}
            />
          ) : null
        ) : (
          <Text
            x={prefixIconX}
            y={(h - sv.prefixIconHeight) / 2}
            width={sv.prefixIconWidth}
            height={sv.prefixIconHeight}
            align="center"
            verticalAlign="middle"
            text={prefixIconRaw}
            fill={solidColor(sv.prefixColor, '#ffffff')}
            fontSize={Math.max(8, Math.min(sv.prefixIconWidth, sv.prefixIconHeight) * 0.85)}
            listening={false}
          />
        )
      ) : null}
      <Text
        x={textX}
        y={sv.paddingTop}
        width={Math.max(1, textW)}
        height={Math.max(1, textH)}
        align={sv.textAlign}
        verticalAlign="middle"
        text={displayValue}
        fill={textColor}
        fontFamily={sv.fontFamily}
        fontSize={sv.fontSize}
        fontStyle={[sv.fontStyle === 'italic' ? 'italic' : '', sv.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
        ellipsis={sv.textOverflow === 'ellipsis'}
        wrap="none"
        shadowEnabled={showShadow}
        shadowColor={sv.textShadowColor || undefined}
        shadowBlur={sv.textShadowBlur}
        shadowOffsetX={sv.textShadowOffsetX}
        shadowOffsetY={sv.textShadowOffsetY}
        listening={false}
      />
      {clearVisible ? (
        sv.clearIcon === DEFAULT_INPUT_CLEAR_ICON ? (
          <Group listening={false}>
            <Line
              points={[
                clearX + sv.clearWidth * 0.26,
                clearY + sv.clearHeight * 0.26,
                clearX + sv.clearWidth * 0.74,
                clearY + sv.clearHeight * 0.74,
              ]}
              stroke={sv.clearColor}
              strokeWidth={Math.max(1.2, Math.min(sv.clearWidth, sv.clearHeight) * 0.12)}
              lineCap="round"
            />
            <Line
              points={[
                clearX + sv.clearWidth * 0.74,
                clearY + sv.clearHeight * 0.26,
                clearX + sv.clearWidth * 0.26,
                clearY + sv.clearHeight * 0.74,
              ]}
              stroke={sv.clearColor}
              strokeWidth={Math.max(1.2, Math.min(sv.clearWidth, sv.clearHeight) * 0.12)}
              lineCap="round"
            />
          </Group>
        ) : clearIconImg ? (
          <KonvaImage
            image={clearIconImg}
            x={clearX}
            y={clearY}
            width={sv.clearWidth}
            height={sv.clearHeight}
            listening={false}
          />
        ) : (
          <Text
            x={clearX}
            y={clearY}
            width={sv.clearWidth}
            height={sv.clearHeight}
            align="center"
            verticalAlign="middle"
            text={sv.clearIcon}
            fill={sv.clearColor}
            fontSize={Math.max(8, Math.min(sv.clearWidth, sv.clearHeight) * 0.88)}
            fontStyle="bold"
            listening={false}
          />
        )
      ) : null}
      {showPasswordToggle ? (
        <Group
          x={passwordToggleX + sv.passwordToggleWidth / 2}
          y={passwordToggleY + sv.passwordToggleHeight / 2}
          listening={false}
        >
          {passwordIconDefault ? (
            <Group
              x={-sv.passwordToggleWidth / 2}
              y={-sv.passwordToggleHeight / 2}
              scaleX={sv.passwordToggleWidth / 16}
              scaleY={sv.passwordToggleHeight / 16}
            >
              <Path
                data="M1.8 8c1.5-2.5 3.9-3.9 6.2-3.9s4.7 1.4 6.2 3.9c-1.5 2.5-3.9 3.9-6.2 3.9S3.3 10.5 1.8 8Z"
                stroke={solidColor(sv.textColor, '#ffffff')}
                strokeWidth={1.4}
                lineCap="round"
                lineJoin="round"
                fill="transparent"
              />
              <Circle
                x={8}
                y={8}
                radius={2.1}
                stroke={solidColor(sv.textColor, '#ffffff')}
                strokeWidth={1.4}
              />
              {!sv.passwordVisible ? (
                <Line
                  points={[2.5, 2.5, 13.5, 13.5]}
                  stroke={solidColor(sv.textColor, '#ffffff')}
                  strokeWidth={1.6}
                  lineCap="round"
                />
              ) : null}
            </Group>
          ) : passwordIconImg ? (
            <KonvaImage
              image={passwordIconImg}
              x={-sv.passwordToggleWidth / 2}
              y={-sv.passwordToggleHeight / 2}
              width={sv.passwordToggleWidth}
              height={sv.passwordToggleHeight}
            />
          ) : null}
        </Group>
      ) : null}
      {showStepper ? (
        <Group listening={false}>
          {(['up', 'down'] as const).map((direction, index) => {
            const x = stepperX + sv.stepperWidth / 2
            const y = stepperTopY + index * (sv.stepperHeight + sv.stepperGap) + sv.stepperHeight / 2
            const color = sv.disabled ? sv.stepperDisabledColor : sv.stepperColor
            const icon = sv.stepperIcon
            const showIcon = icon && icon !== DEFAULT_INPUT_STEPPER_ICON && stepperIconImg
            return (
              <Group key={direction} x={x} y={y}>
                {showIcon ? (
                  <KonvaImage
                    image={stepperIconImg}
                    x={0}
                    y={0}
                    width={sv.stepperWidth}
                    height={sv.stepperHeight}
                    offsetX={sv.stepperWidth / 2}
                    offsetY={sv.stepperHeight / 2}
                    rotation={direction === 'down' ? 180 : 0}
                  />
                ) : (
                  <Line
                    points={
                      direction === 'up'
                        ? [-sv.stepperWidth * 0.28, sv.stepperHeight * 0.16, 0, -sv.stepperHeight * 0.24, sv.stepperWidth * 0.28, sv.stepperHeight * 0.16]
                        : [-sv.stepperWidth * 0.28, -sv.stepperHeight * 0.16, 0, sv.stepperHeight * 0.24, sv.stepperWidth * 0.28, -sv.stepperHeight * 0.16]
                    }
                    stroke={solidColor(color, '#5bb5f9')}
                    strokeWidth={Math.max(1.4, Math.min(sv.stepperWidth, sv.stepperHeight) * 0.14)}
                    lineCap="round"
                    lineJoin="round"
                  />
                )}
              </Group>
            )
          })}
        </Group>
      ) : null}
      {showPopover ? (
        <Group x={popoverX} y={popoverY} listening={false}>
          <Rect
            width={popoverBoxW}
            height={popoverBoxH}
            cornerRadius={4}
            fill={sv.popoverBgColor}
            stroke={sv.popoverBorderColor}
            strokeWidth={1}
          />
          {popoverImg ? (
            <KonvaImage
              image={popoverImg}
              x={6}
              y={Math.max(2, (popoverBoxH - Math.min(20, popoverBoxH - 4)) / 2)}
              width={Math.min(20, popoverBoxH - 4)}
              height={Math.min(20, popoverBoxH - 4)}
            />
          ) : null}
          {popoverText ? (
            <Text
              x={popoverImg ? 30 : 8}
              y={0}
              width={Math.max(8, popoverBoxW - (popoverImg ? 36 : 16))}
              height={popoverBoxH}
              align="center"
              verticalAlign="middle"
              text={popoverText}
              fill={sv.popoverTextColor}
              fontSize={10}
              ellipsis
              wrap="none"
            />
          ) : null}
        </Group>
      ) : null}
    </Group>
  )
}

export const inputWidget: WidgetDefinition = {
  type: 'input',
  label: '文本输入',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="8" width="22" height="12" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><line x1="8" y1="11" x2="8" y2="17" stroke="currentColor" strokeWidth="1.6" /><line x1="11" y1="14" x2="19" y2="14" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.6" /></svg>
  ),
  renderCanvas: (ctx) => <InputCanvas {...ctx} />,
}
