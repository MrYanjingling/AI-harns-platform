import { useEffect, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import {
  DEFAULT_TEXTAREA_CLEAR_ICON,
  resolveTextareaVisual,
  type TextareaVisual,
} from '../../textareaStyle'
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

function wrapTextLines(text: string, fontSize: number, maxWidth: number): string[] {
  const normalized = text.replace(/\r\n?/g, '\n')
  if (!normalized) return ['']
  const result: string[] = []
  for (const paragraph of normalized.split('\n')) {
    if (paragraph === '') {
      result.push('')
      continue
    }
    let current = ''
    for (const ch of paragraph) {
      const next = current + ch
      if (current && measureText(next, fontSize) > maxWidth) {
        result.push(current)
        current = ch
      } else {
        current = next
      }
    }
    result.push(current)
  }
  return result.length > 0 ? result : ['']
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

function resolveTextLayout(
  sv: TextareaVisual,
  w: number,
  h: number,
  clearReserve: number,
): {
  textW: number
  textH: number
  lines: string[]
  contentHeight: number
  overflow: boolean
  visibleText: string
  showScrollbar: boolean
} {
  const padTop = sv.paddingTop
  const padBottom = sv.paddingBottom
  const padLeft = sv.paddingLeft
  const padRight = sv.paddingRight
  const textH = Math.max(8, h - padTop - padBottom)
  const baseScrollW = sv.scrollbarWidth > 0 ? Math.max(1, sv.scrollbarWidthAbsolute ? sv.scrollbarWidth : Math.round(sv.scrollbarWidth * Math.min(w, h) / 300)) : 0
  const scrollbarThickness = Math.max(baseScrollW, sv.scrollbarInteractiveSize)
  const baseW = Math.max(8, w - padLeft - padRight - clearReserve)
  const source = sv.value.length > 0 ? sv.value : sv.placeholder
  let lines = wrapTextLines(source, sv.fontSize, baseW)
  let contentHeight = lines.length * sv.lineHeight
  let textW = baseW
  let overflow = contentHeight > textH + 0.5
  if (overflow && sv.scrollable && sv.scrollbarWidth > 0) {
    const scrollReserve = scrollbarThickness + sv.scrollbarGap
    textW = Math.max(8, baseW - scrollReserve)
    lines = wrapTextLines(source, sv.fontSize, textW)
    contentHeight = lines.length * sv.lineHeight
    overflow = contentHeight > textH + 0.5
  }
  const showScrollbar = overflow && sv.scrollable && sv.scrollbarWidth > 0
  const maxLines = Math.max(1, Math.floor(textH / Math.max(1, sv.lineHeight)))
  let visibleLines = lines
  if (overflow && maxLines < lines.length) {
    visibleLines = lines.slice(0, maxLines)
    if (sv.lastLine && visibleLines.length > 0) {
      const last = visibleLines[visibleLines.length - 1] ?? ''
      visibleLines = [
        ...visibleLines.slice(0, -1),
        last.length > 0 ? `${last.slice(0, Math.max(0, last.length - 1))}…` : '…',
      ]
    }
  }
  return {
    textW,
    textH,
    lines,
    contentHeight,
    overflow,
    visibleText: visibleLines.join('\n'),
    showScrollbar,
  }
}

function TextareaCanvas({
  node,
  w,
  h,
  commonProps,
  shapeShadowProps,
}: WidgetCanvasContext) {
  const sv = resolveTextareaVisual(node)
  const backgroundImg = useHtmlImage(sv.backgroundImage)
  const clearIconImg = useHtmlImage(sv.clearIcon === DEFAULT_TEXTAREA_CLEAR_ICON ? '' : sv.clearIcon)
  const popoverImg = useHtmlImage(sv.popoverImage)
  const backgroundProps = paintToKonvaProps(sv.background, 0, 0, w, h, 'transparent')
  const borderColor = solidColor(sv.borderColor, 'rgba(91,181,249,0.2)')
  const borderW = sv.borderWidth
  const cornerRadius = Math.min(sv.cornerRadius, w / 2, h / 2)
  const readonly = Boolean(node.widgetConfig?.readonly)
  const hasValue = sv.value.length > 0
  const clearVisible = sv.clearable && hasValue && !sv.disabled && !readonly
  const clearReserve = clearVisible ? sv.clearWidth + sv.clearRightGap + 2 : 0
  const layout = resolveTextLayout(sv, w, h, clearReserve)
  const barThickness = Math.max(
    1,
    sv.scrollbarWidth > 0 ? (sv.scrollbarWidthAbsolute ? sv.scrollbarWidth : Math.max(1, Math.round(sv.scrollbarWidth * Math.min(w, h) / 300))) : 1,
  )
  const trackThickness = Math.max(barThickness, sv.scrollbarInteractiveSize)
  const textColor = solidColor(hasValue ? sv.textColor : sv.placeholderColor, '#ffffff')
  const clearX = w - (layout.showScrollbar ? trackThickness + sv.scrollbarGap : 0) - sv.clearRightGap - sv.clearWidth
  const clearY = (h - sv.clearHeight) / 2
  const scrollbarX = w - sv.scrollbarGap - trackThickness
  const trackY = sv.paddingTop - sv.scrollbarTrackExtendSize
  const trackH = Math.max(4, layout.textH + sv.scrollbarTrackExtendSize * 2)
  const thumbH = Math.max(
    Math.min(18, trackH),
    layout.contentHeight > 0 ? (layout.textH * layout.textH) / Math.max(1, layout.contentHeight) : trackH,
  )
  const popoverText = sv.popoverText.trim()
  const popoverImageRaw = sv.popoverImage.trim()
  const hasPopoverContent = Boolean(popoverText || popoverImageRaw)
  const showPopover = hasPopoverContent && sv.popoverTrigger !== ''
  const popoverTextW = measureText(popoverText, 10)
  const popoverBoxW =
    sv.popoverWidth > 0
      ? sv.popoverWidth
      : Math.max(64, Math.min(260, popoverTextW + 24 + (popoverImageRaw ? 22 : 0)))
  const popoverBoxH =
    sv.popoverHeight > 0 ? sv.popoverHeight : popoverImageRaw ? 38 : popoverText ? 24 : 16
  const popoverPos = popoverPosition(
    sv.popoverPlacement,
    w,
    h,
    popoverBoxW,
    popoverBoxH,
    sv.popoverDistance,
  )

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
      <Text
        x={sv.paddingLeft}
        y={sv.paddingTop}
        width={Math.max(1, layout.textW)}
        height={Math.max(1, layout.textH)}
        align={sv.textAlign}
        verticalAlign="top"
        text={layout.visibleText}
        fill={textColor}
        fontFamily={sv.fontFamily}
        fontSize={sv.fontSize}
        fontStyle={
          [sv.fontStyle === 'italic' ? 'italic' : '', sv.fontWeight === 'bold' ? 'bold' : '']
            .filter(Boolean)
            .join(' ') || 'normal'
        }
        lineHeight={sv.lineHeight / Math.max(1, sv.fontSize)}
        wrap="none"
        ellipsis={false}
        listening={false}
      />
      {clearVisible ? (
        sv.clearIcon === DEFAULT_TEXTAREA_CLEAR_ICON ? (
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
      {layout.showScrollbar ? (
        <Group listening={false}>
          {sv.scrollbarTrackColor !== 'transparent' ? (
            <Rect
              x={scrollbarX}
              y={trackY}
              width={trackThickness}
              height={trackH}
              cornerRadius={sv.scrollbarTrackCornerRadius}
              fill={sv.scrollbarTrackColor}
            />
          ) : null}
          <Rect
            x={scrollbarX + (trackThickness - barThickness) / 2}
            y={trackY}
            width={barThickness}
            height={thumbH}
            cornerRadius={sv.scrollbarTrackCornerRadius || barThickness / 2}
            fill={sv.scrollbarColor}
          />
        </Group>
      ) : null}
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

export const textareaWidget: WidgetDefinition = {
  type: 'textarea',
  label: '多行文本域',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 130 },
  dataEditorKind: 'generic',
  renderCanvas: (ctx) => <TextareaCanvas {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="8" width="22" height="12" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><line x1="8" y1="11" x2="8" y2="17" stroke="currentColor" strokeWidth="1.6" /><line x1="11" y1="14" x2="19" y2="14" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.6" /></svg>
  ),
}
