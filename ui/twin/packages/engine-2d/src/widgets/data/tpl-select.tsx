import { useEffect, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import {
  DEFAULT_TEMPLATE_SELECT_CLEAR_ICON,
  DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON,
  getTemplateSelectOptions,
  optionMatchesTemplateToken,
  resolveTemplateSelectVisual,
} from '../../templateSelectStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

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
    return () => { alive = false }
  }, [src])
  return img
}

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test(value.trim())
}
function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}
function measureText(text: string, fontSize: number): number {
  if (!text) return 0
  let width = 0
  for (const ch of text) width += ch.charCodeAt(0) > 255 ? fontSize * 0.95 : fontSize * 0.58
  return Math.ceil(width)
}
function popoverPosition(placement: string, w: number, h: number, bw: number, bh: number, gap: number) {
  let x = (w - bw) / 2
  let y = -bh - gap
  if (placement === 'bottom') { x = (w - bw) / 2; y = h + gap }
  else if (placement === 'left') { x = -bw - gap; y = (h - bh) / 2 }
  else if (placement === 'right') { x = w + gap; y = (h - bh) / 2 }
  else if (placement === 'topLeft') { x = 0; y = -bh - gap }
  else if (placement === 'topRight') { x = w - bw; y = -bh - gap }
  else if (placement === 'rightTop') { x = w + gap; y = 0 }
  else if (placement === 'rightBottom') { x = w + gap; y = h - bh }
  else if (placement === 'bottomRight') { x = w - bw; y = h + gap }
  else if (placement === 'bottomLeft') { x = 0; y = h + gap }
  else if (placement === 'leftBottom') { x = -bw - gap; y = h - bh }
  else if (placement === 'leftTop') { x = -bw - gap; y = 0 }
  return { x, y }
}

function TemplateSelectCanvas({ node, w, h, commonProps, shapeShadowProps }: WidgetCanvasContext) {
  const sv = resolveTemplateSelectVisual(node)
  const wc = node.widgetConfig ?? {}
  const options = getTemplateSelectOptions(node)
  const initialToken =
    node.selectedOption === undefined ? (options[0]?.value ?? '') : node.selectedOption
  const token = initialToken.trim()
  const matched = token ? options.find((opt) => optionMatchesTemplateToken(opt, token)) : undefined
  const selectedOption = matched && matched.visible !== false ? matched : undefined
  const invalidVisible = Boolean(token) && !matched && Boolean(wc.invalidValueVisible)
  const selectedLabel = selectedOption
    ? selectedOption.label || selectedOption.value
    : invalidVisible
      ? token
      : ''
  const hasValue = Boolean(selectedLabel)
  const backgroundImg = useHtmlImage(sv.backgroundImage)
  const prefixIconImg = useHtmlImage(isImageUrl(sv.prefixIcon) ? sv.prefixIcon : '')
  const clearIconImg = useHtmlImage(sv.clearIcon === DEFAULT_TEMPLATE_SELECT_CLEAR_ICON ? '' : sv.clearIcon)
  const dropdownIconImg = useHtmlImage(
    sv.dropdownIcon.icon === DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON ? '' : sv.dropdownIcon.icon,
  )
  const optionIconImg = useHtmlImage(
    selectedOption?.icon && isImageUrl(selectedOption.icon) ? selectedOption.icon : '',
  )
  const popoverImg = useHtmlImage(sv.popoverImage)
  const backgroundProps = paintToKonvaProps(sv.background, 0, 0, w, h, 'transparent')
  const borderColor = solidColor(sv.borderColor, 'rgba(91,181,249,0.2)')
  const borderW = sv.borderWidth
  const cornerRadius = Math.min(sv.cornerRadius, w / 2, h / 2)
  const showClear = sv.clearable && hasValue && !sv.disabled
  const clearBlockW = showClear ? sv.clearWidth + sv.clearRightGap + 2 : 0
  const prefixTextW = measureText(sv.prefixText, sv.prefixFontSize)
  const prefixTextBlockW = sv.prefixText ? sv.prefixTextLeftGap + prefixTextW + sv.prefixTextRightGap : 0
  const showPrefixIcon = Boolean(sv.prefixIcon.trim()) && sv.prefixIconWidth > 0 && sv.prefixIconHeight > 0
  const prefixIconBlockW = showPrefixIcon
    ? (sv.prefixText ? 0 : sv.prefixIconLeftGap) + sv.prefixIconWidth + sv.prefixIconRightGap
    : 0
  const prefixW = prefixTextBlockW + prefixIconBlockW
  const iconReserve = sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4
  const contentLeft = sv.paddingLeft + prefixW
  const contentRight = Math.max(contentLeft + 8, w - sv.paddingRight - iconReserve - clearBlockW)
  const optionIconW = selectedOption?.icon ? sv.fontSize + 4 : 0
  const textX = contentLeft + optionIconW
  const textW = Math.max(8, contentRight - textX)
  const textH = Math.max(8, h - sv.paddingTop - sv.paddingBottom)
  const textFill = hasValue
    ? solidColor(selectedOption?.labelColor || sv.textColor, '#ffffff')
    : solidColor(sv.placeholderColor, 'rgba(255,255,255,0.5)')
  const clearX = w - iconReserve - sv.clearRightGap - sv.clearWidth
  const clearY = (h - sv.clearHeight) / 2
  const dropdownX = w - sv.dropdownIcon.rightGap - sv.dropdownIcon.width
  const dropdownY = (h - sv.dropdownIcon.height) / 2
  const popoverText = sv.popoverText.trim()
  const popoverImageRaw = sv.popoverImage.trim()
  const showPopover = Boolean(popoverText || popoverImageRaw) && sv.popoverTrigger !== ''
  const popoverBoxW =
    sv.popoverWidth > 0
      ? sv.popoverWidth
      : Math.max(64, Math.min(260, measureText(popoverText, 10) + 24 + (popoverImageRaw ? 22 : 0)))
  const popoverBoxH = sv.popoverHeight > 0 ? sv.popoverHeight : popoverImageRaw ? 38 : popoverText ? 24 : 16
  const popoverPos = popoverPosition(sv.popoverPlacement, w, h, popoverBoxW, popoverBoxH, sv.popoverDistance)

  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} cornerRadius={cornerRadius} {...backgroundProps} {...shapeShadowProps} />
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
          {sv.prefixTextBackground !== 'transparent' ? (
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
            x={sv.paddingLeft + sv.prefixTextLeftGap}
            y={sv.paddingTop}
            width={Math.max(1, prefixTextW)}
            height={Math.max(1, textH)}
            align="left"
            verticalAlign="middle"
            text={sv.prefixText}
            fill={solidColor(sv.prefixColor, '#000000')}
            fontFamily={sv.prefixFontFamily}
            fontSize={sv.prefixFontSize}
            fontStyle={[sv.prefixFontStyle === 'italic' ? 'italic' : '', sv.prefixFontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
            wrap="none"
            listening={false}
          />
        </>
      ) : null}
      {showPrefixIcon ? (
        prefixIconImg ? (
          <KonvaImage
            image={prefixIconImg}
            x={sv.prefixText ? sv.paddingLeft + prefixTextBlockW + sv.prefixIconLeftGap : sv.paddingLeft + sv.prefixIconLeftGap}
            y={(h - sv.prefixIconHeight) / 2}
            width={sv.prefixIconWidth}
            height={sv.prefixIconHeight}
            listening={false}
          />
        ) : (
          <Text
            x={sv.prefixText ? sv.paddingLeft + prefixTextBlockW + sv.prefixIconLeftGap : sv.paddingLeft + sv.prefixIconLeftGap}
            y={(h - sv.prefixIconHeight) / 2}
            width={sv.prefixIconWidth}
            height={sv.prefixIconHeight}
            align="center"
            verticalAlign="middle"
            text={sv.prefixIcon.trim()}
            fill={solidColor(sv.prefixColor, '#000000')}
            fontSize={Math.max(8, Math.min(sv.prefixIconWidth, sv.prefixIconHeight) * 0.85)}
            listening={false}
          />
        )
      ) : null}
      {selectedOption?.icon ? (
        selectedOption.icon && isImageUrl(selectedOption.icon) ? (
          optionIconImg ? (
            <KonvaImage
              image={optionIconImg}
              x={contentLeft}
              y={(h - sv.fontSize) / 2}
              width={sv.fontSize}
              height={sv.fontSize}
              listening={false}
            />
          ) : null
        ) : (
          <Text
            x={contentLeft}
            y={sv.paddingTop}
            width={sv.fontSize}
            height={textH}
            align="center"
            verticalAlign="middle"
            text={selectedOption.icon}
            fill={textFill}
            fontSize={Math.max(8, sv.fontSize * 0.85)}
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
        text={hasValue ? selectedLabel : sv.placeholder}
        fill={textFill}
        fontFamily={sv.fontFamily}
        fontSize={sv.fontSize}
        fontStyle={[sv.fontStyle === 'italic' ? 'italic' : '', sv.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
        ellipsis
        wrap="none"
        listening={false}
      />
      {showClear ? (
        sv.clearIcon === DEFAULT_TEMPLATE_SELECT_CLEAR_ICON ? (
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
          <KonvaImage image={clearIconImg} x={clearX} y={clearY} width={sv.clearWidth} height={sv.clearHeight} listening={false} />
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
      {sv.dropdownIcon.icon === DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON ? (
        <Line
          x={dropdownX + sv.dropdownIcon.width / 2}
          y={h / 2}
          points={[
            -sv.dropdownIcon.width * 0.28,
            -sv.dropdownIcon.height * 0.14,
            0,
            sv.dropdownIcon.height * 0.22,
            sv.dropdownIcon.width * 0.28,
            -sv.dropdownIcon.height * 0.14,
          ]}
          stroke={solidColor(sv.dropdownIcon.color, '#5bb5f9')}
          strokeWidth={Math.max(1.4, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.15)}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      ) : isImageUrl(sv.dropdownIcon.icon) && dropdownIconImg ? (
        <KonvaImage
          image={dropdownIconImg}
          x={dropdownX}
          y={dropdownY}
          width={sv.dropdownIcon.width}
          height={sv.dropdownIcon.height}
          listening={false}
        />
      ) : (
        <Text
          x={dropdownX}
          y={dropdownY}
          width={sv.dropdownIcon.width}
          height={sv.dropdownIcon.height}
          align="center"
          verticalAlign="middle"
          text={sv.dropdownIcon.icon}
          fill={solidColor(sv.dropdownIcon.color, '#5bb5f9')}
          fontSize={Math.max(8, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.85)}
          listening={false}
        />
      )}
      {showPopover ? (
        <Group x={popoverPos.x} y={popoverPos.y} listening={false}>
          <Rect width={popoverBoxW} height={popoverBoxH} cornerRadius={4} fill={sv.popoverBgColor} stroke={sv.popoverBorderColor} strokeWidth={1} />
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

export const tplSelectWidget: WidgetDefinition = {
  type: 'tpl-select',
  label: '模板单选',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'options-list',
  renderCanvas: (ctx) => <TemplateSelectCanvas {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="2.5" y="7.5" width="23" height="13" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.45" />
      <rect x="5" y="11" width="4.5" height="6" rx="1.2" fill="currentColor" fillOpacity="0.45" />
      <line x1="11.5" y1="14" x2="16.5" y2="14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M19 12.5l2.2 2.8 2.2-2.8" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}
