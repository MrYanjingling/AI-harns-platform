import { useEffect, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import {
  DEFAULT_MULTI_SELECT_CLOSE_ICON,
  DEFAULT_MULTI_SELECT_DROPDOWN_ICON,
  getMultiSelectOptions,
  getSelectedMultiSelectValues,
  optionMatchesToken,
  resolveMultiSelectVisual,
  type MultiSelectOption,
} from '../../multiSelectStyle'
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

function popoverPosition(
  placement: string,
  w: number,
  h: number,
  bw: number,
  bh: number,
  gap: number,
): { x: number; y: number } {
  let x = (w - bw) / 2
  let y = -bh - gap
  if (placement === 'bottom') {
    x = (w - bw) / 2
    y = h + gap
  } else if (placement === 'left') {
    x = -bw - gap
    y = (h - bh) / 2
  } else if (placement === 'right') {
    x = w + gap
    y = (h - bh) / 2
  } else if (placement === 'topLeft') {
    x = 0
    y = -bh - gap
  } else if (placement === 'topRight') {
    x = w - bw
    y = -bh - gap
  } else if (placement === 'rightTop') {
    x = w + gap
    y = 0
  } else if (placement === 'rightBottom') {
    x = w + gap
    y = h - bh
  } else if (placement === 'bottomRight') {
    x = w - bw
    y = h + gap
  } else if (placement === 'bottomLeft') {
    x = 0
    y = h + gap
  } else if (placement === 'leftBottom') {
    x = -bw - gap
    y = h - bh
  } else if (placement === 'leftTop') {
    x = -bw - gap
    y = 0
  }
  return { x, y }
}

function CanvasImage({
  src,
  x,
  y,
  width,
  height,
}: {
  src: string
  x: number
  y: number
  width: number
  height: number
}) {
  const img = useHtmlImage(src)
  if (!img) return null
  return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} />
}

interface TagLayout {
  key: string
  option: MultiSelectOption
  x: number
  y: number
  width: number
  height: number
  textX: number
  textW: number
  closeX: number
  iconX: number
}

function MultiSelectCanvas({
  node,
  w,
  h,
  commonProps,
  shapeShadowProps,
}: WidgetCanvasContext) {
  const sv = resolveMultiSelectVisual(node)
  const wc = node.widgetConfig ?? {}
  const options = getMultiSelectOptions(node)
  const selectedTokens = getSelectedMultiSelectValues(node)
  const selectedOptions: Array<{ option: MultiSelectOption; token: string }> = []
  const matchedTokens = new Set<string>()
  for (const token of selectedTokens) {
    const option = options.find((item) => optionMatchesToken(item, token))
    if (option) {
      if (option.visible === false) continue
      selectedOptions.push({ option, token: option.value || option.label })
      matchedTokens.add(token)
    } else if (wc.invalidValueVisible && token) {
      selectedOptions.push({ option: { label: token, value: token }, token })
    }
  }
  const backgroundImg = useHtmlImage(sv.backgroundImage)
  const backgroundProps = paintToKonvaProps(sv.background, 0, 0, w, h, 'transparent')
  const borderColor = solidColor(sv.borderColor, 'rgba(91,181,249,0.2)')
  const borderW = sv.borderWidth
  const cornerRadius = Math.min(sv.cornerRadius, w / 2, h / 2)
  const prefixTextWidth = measureText(sv.prefixText, sv.prefixFontSize)
  const prefixTextBlockW = sv.prefixText ? sv.prefixTextLeftGap + prefixTextWidth + sv.prefixTextRightGap : 0
  const showPrefixIcon = Boolean(sv.prefixIcon.trim()) && sv.prefixIconWidth > 0 && sv.prefixIconHeight > 0
  const prefixIconBlockW = showPrefixIcon
    ? (sv.prefixText ? 0 : sv.prefixIconLeftGap) + sv.prefixIconWidth + sv.prefixIconRightGap
    : 0
  const prefixW = prefixTextBlockW + prefixIconBlockW
  const dropdownReserve = sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4
  const contentLeft = sv.paddingLeft + prefixW
  const contentRight = Math.max(contentLeft + 8, w - sv.paddingRight - dropdownReserve)
  const contentTop = sv.paddingTop
  const contentBottom = Math.max(contentTop + 8, h - sv.paddingBottom)
  const item = sv.item
  const tagHeight = Math.max(item.fontSize + 4, item.fontSize + item.padding * 2)
  const tags: TagLayout[] = []
  let cursorX = contentLeft
  let cursorY = contentTop
  for (const { option, token } of selectedOptions) {
    const label = option.label || option.value
    const labelW = measureText(label, item.fontSize)
    const iconW = option.icon ? item.fontSize + 4 : 0
    const closeBlockW = item.closeIconLabelGap + item.closeWidth
    const tagW = item.padding * 2 + iconW + labelW + closeBlockW
    if (cursorX > contentLeft && cursorX + tagW > contentRight) {
      cursorX = contentLeft
      cursorY += tagHeight + item.vGap
    }
    if (cursorY + tagHeight > contentBottom) break
    const iconX = cursorX + item.padding
    const textX = iconX + iconW
    tags.push({
      key: `${token}-${tags.length}`,
      option,
      x: cursorX,
      y: cursorY,
      width: tagW,
      height: tagHeight,
      textX,
      textW: Math.max(0, labelW),
      closeX: textX + labelW + item.closeIconLabelGap,
      iconX,
    })
    cursorX += tagW + item.hGap
  }
  const showPlaceholder = selectedOptions.length === 0
  const dropdownX = w - sv.dropdownIcon.rightGap - sv.dropdownIcon.width
  const dropdownY = (h - sv.dropdownIcon.height) / 2
  const dropdownIsDefault = sv.dropdownIcon.icon === DEFAULT_MULTI_SELECT_DROPDOWN_ICON
  const popoverText = sv.popoverText.trim()
  const popoverImageRaw = sv.popoverImage.trim()
  const showPopover = Boolean(popoverText || popoverImageRaw) && sv.popoverTrigger !== ''
  const popoverBoxW =
    sv.popoverWidth > 0
      ? sv.popoverWidth
      : Math.max(64, Math.min(260, measureText(popoverText, 10) + 24 + (popoverImageRaw ? 22 : 0)))
  const popoverBoxH =
    sv.popoverHeight > 0 ? sv.popoverHeight : popoverImageRaw ? 38 : popoverText ? 24 : 16
  const popoverPos = popoverPosition(sv.popoverPlacement, w, h, popoverBoxW, popoverBoxH, sv.popoverDistance)
  const dropdownFill = solidColor(sv.dropdownIcon.color, '#5bb5f9')

  const renderCloseIcon = (tag: TagLayout) => {
    const closeX = tag.closeX
    const closeY = tag.y + (tag.height - item.closeHeight) / 2
    const color = sv.disabled || tag.option.disabled ? item.disabledLabelColor : item.labelColor
    if (item.closeIcon === DEFAULT_MULTI_SELECT_CLOSE_ICON) {
      const pad = Math.min(item.closeWidth, item.closeHeight) * 0.26
      const cx = closeX + item.closeWidth / 2
      const cy = closeY + item.closeHeight / 2
      return (
        <Group listening={false}>
          <Line
            points={[cx - item.closeWidth / 2 + pad, cy - item.closeHeight / 2 + pad, cx + item.closeWidth / 2 - pad, cy + item.closeHeight / 2 - pad]}
            stroke={color}
            strokeWidth={Math.max(1.2, Math.min(item.closeWidth, item.closeHeight) * 0.12)}
            lineCap="round"
          />
          <Line
            points={[cx + item.closeWidth / 2 - pad, cy - item.closeHeight / 2 + pad, cx - item.closeWidth / 2 + pad, cy + item.closeHeight / 2 - pad]}
            stroke={color}
            strokeWidth={Math.max(1.2, Math.min(item.closeWidth, item.closeHeight) * 0.12)}
            lineCap="round"
          />
        </Group>
      )
    }
    if (isImageUrl(item.closeIcon)) {
      return <CanvasImage src={item.closeIcon} x={closeX} y={closeY} width={item.closeWidth} height={item.closeHeight} />
    }
    return (
      <Text
        x={closeX}
        y={closeY}
        width={item.closeWidth}
        height={item.closeHeight}
        align="center"
        verticalAlign="middle"
        text={item.closeIcon}
        fill={color}
        fontSize={Math.max(8, item.closeHeight * 0.8)}
        listening={false}
      />
    )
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
          {sv.prefixTextBackground !== 'transparent' ? (
            <Rect
              x={sv.paddingLeft}
              y={sv.paddingTop}
              width={Math.max(1, prefixTextBlockW)}
              height={Math.max(1, contentBottom - contentTop)}
              {...paintToKonvaProps(sv.prefixTextBackground, sv.paddingLeft, sv.paddingTop, Math.max(1, prefixTextBlockW), Math.max(1, contentBottom - contentTop), 'transparent')}
              listening={false}
            />
          ) : null}
          <Text
            x={sv.paddingLeft + sv.prefixTextLeftGap}
            y={sv.paddingTop}
            width={Math.max(1, prefixTextWidth)}
            height={Math.max(1, contentBottom - contentTop)}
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
        isImageUrl(sv.prefixIcon) ? (
          <CanvasImage
            src={sv.prefixIcon}
            x={sv.prefixText ? sv.paddingLeft + prefixTextBlockW + sv.prefixIconLeftGap : sv.paddingLeft + sv.prefixIconLeftGap}
            y={(h - sv.prefixIconHeight) / 2}
            width={sv.prefixIconWidth}
            height={sv.prefixIconHeight}
          />
        ) : (
          <Group listening={false}>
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
            />
          </Group>
        )
      ) : null}
      {showPlaceholder ? (
        <Text
          x={contentLeft}
          y={contentTop}
          width={Math.max(8, contentRight - contentLeft)}
          height={Math.max(8, contentBottom - contentTop)}
          align={sv.textAlign}
          verticalAlign="middle"
          text={sv.placeholder}
          fill={solidColor(sv.placeholderColor, 'rgba(255,255,255,0.5)')}
          fontFamily={sv.fontFamily}
          fontSize={sv.fontSize}
          fontStyle={[sv.fontStyle === 'italic' ? 'italic' : '', sv.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
      ) : null}
      {tags.map((tag) => {
        const tagDisabled = sv.disabled || Boolean(tag.option.disabled)
        const tagBg = tagDisabled
          ? item.disabledBackground
          : tag.option.background || item.background
        const tagLabelColor = tagDisabled
          ? item.disabledLabelColor
          : tag.option.labelColor || item.labelColor
        return (
          <Group key={tag.key} listening={false}>
            <Rect
              x={tag.x}
              y={tag.y}
              width={tag.width}
              height={tag.height}
              cornerRadius={item.cornerRadius}
              {...paintToKonvaProps(tagBg, tag.x, tag.y, tag.width, tag.height, item.background)}
            />
            {item.borderWidth > 0 ? (
              <Rect
                x={tag.x + item.borderWidth / 2}
                y={tag.y + item.borderWidth / 2}
                width={Math.max(0, tag.width - item.borderWidth)}
                height={Math.max(0, tag.height - item.borderWidth)}
                cornerRadius={Math.max(0, item.cornerRadius - item.borderWidth / 2)}
                stroke={solidColor(item.borderColor, 'rgba(91,181,249,0.2)')}
                strokeWidth={item.borderWidth}
                fill="transparent"
              />
            ) : null}
            {tag.option.icon ? (
              isImageUrl(tag.option.icon) ? (
                <CanvasImage
                  src={tag.option.icon}
                  x={tag.iconX}
                  y={tag.y + (tag.height - item.fontSize) / 2}
                  width={item.fontSize}
                  height={item.fontSize}
                />
              ) : (
                <Text
                  x={tag.iconX}
                  y={tag.y}
                  width={item.fontSize}
                  height={tag.height}
                  align="center"
                  verticalAlign="middle"
                  text={tag.option.icon}
                  fill={tagLabelColor}
                  fontSize={Math.max(8, item.fontSize * 0.85)}
                />
              )
            ) : null}
            <Text
              x={tag.textX}
              y={tag.y}
              width={Math.max(1, tag.textW)}
              height={tag.height}
              align={item.textAlign}
              verticalAlign="middle"
              text={tag.option.label || tag.option.value}
              fill={tagLabelColor}
              fontFamily={item.fontFamily}
              fontSize={item.fontSize}
              fontStyle={[item.fontStyle === 'italic' ? 'italic' : '', item.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
              wrap="none"
              ellipsis
            />
            {renderCloseIcon(tag)}
          </Group>
        )
      })}
      {dropdownIsDefault ? (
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
          stroke={dropdownFill}
          strokeWidth={Math.max(1.4, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.15)}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      ) : isImageUrl(sv.dropdownIcon.icon) ? (
        <CanvasImage
          src={sv.dropdownIcon.icon}
          x={dropdownX}
          y={dropdownY}
          width={sv.dropdownIcon.width}
          height={sv.dropdownIcon.height}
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
          fill={dropdownFill}
          fontSize={Math.max(8, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.85)}
          listening={false}
        />
      )}
      {showPopover ? (
        <Group x={popoverPos.x} y={popoverPos.y} listening={false}>
          <Rect
            width={popoverBoxW}
            height={popoverBoxH}
            cornerRadius={4}
            fill={sv.popoverBgColor}
            stroke={sv.popoverBorderColor}
            strokeWidth={1}
          />
          {popoverImageRaw ? (
            <CanvasImage
              src={popoverImageRaw}
              x={6}
              y={Math.max(2, (popoverBoxH - Math.min(20, popoverBoxH - 4)) / 2)}
              width={Math.min(20, popoverBoxH - 4)}
              height={Math.min(20, popoverBoxH - 4)}
            />
          ) : null}
          {popoverText ? (
            <Text
              x={popoverImageRaw ? 30 : 8}
              y={0}
              width={Math.max(8, popoverBoxW - (popoverImageRaw ? 36 : 16))}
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

export const multiSelectWidget: WidgetDefinition = {
  type: 'multi-select',
  label: '多项选择',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 84 },
  dataEditorKind: 'options-list',
  renderCanvas: (ctx) => <MultiSelectCanvas {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="8" width="22" height="12" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><path d="M18 12.5l2.5 3 2.5-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
}
