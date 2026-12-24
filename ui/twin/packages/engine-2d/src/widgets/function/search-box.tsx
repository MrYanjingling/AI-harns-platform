import { Circle, Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import { DEFAULT_SEARCH_CLEAR_ICON, resolveSearchBoxVisual } from '../../searchBoxStyle'
import type { WidgetDefinition } from '../types'

function measureText(text: string, fontSize: number, bold: boolean): number {
  if (!text) return 0
  let width = 0
  const factor = bold ? 0.64 : 0.58
  for (const ch of text) width += ch.charCodeAt(0) > 255 ? fontSize * 0.95 : fontSize * factor
  return Math.max(fontSize, Math.ceil(width))
}

function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:)/i.test(raw.trim())
}

function backgroundFillProps(raw: string, width: number, height: number): Record<string, unknown> {
  const paint = parsePaint(raw || '#ffffff', '#ffffff')
  if (paint.type === 'color') return { fill: paint.color }
  const stops: Array<number | string> = []
  for (const stop of paint.stops) stops.push(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * width + Math.abs(dy) * height) / 2
    return {
      fillLinearGradientStartPoint: { x: width / 2 - dx * len, y: height / 2 - dy * len },
      fillLinearGradientEndPoint: { x: width / 2 + dx * len, y: height / 2 + dy * len },
      fillLinearGradientColorStops: stops,
    }
  }
  if (paint.type === 'radial') {
    return {
      fillRadialGradientStartPoint: { x: (width * paint.cx) / 100, y: (height * paint.cy) / 100 },
      fillRadialGradientEndPoint: { x: width / 2, y: height / 2 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: Math.max(width, height) * 0.75,
      fillRadialGradientColorStops: stops,
    }
  }
  return { fill: raw || '#ffffff' }
}

export const searchBoxWidget: WidgetDefinition = {
  type: 'search-box',
  label: '搜索框',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 240, height: 38 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="8" width="22" height="12" rx="6" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><circle cx="10" cy="14" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><line x1="12" y1="16" x2="14" y2="18" stroke="currentColor" strokeWidth="1.5" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, shapeShadowProps }) => {
    const sv = resolveSearchBoxVisual(node)
    const rawValue = node.text ?? ''
    const hasText = rawValue.length > 0
    const fontStyle = [sv.fontWeight === 'bold' ? 'bold' : '', sv.fontStyle === 'italic' ? 'italic' : '']
      .filter(Boolean)
      .join(' ') || 'normal'
    const prefixFontStyle = [sv.prefixFontWeight === 'bold' ? 'bold' : '', sv.prefixFontStyle === 'italic' ? 'italic' : '']
      .filter(Boolean)
      .join(' ') || 'normal'
    const prefixIconRaw = sv.prefixIcon.trim()
    const prefixIconIsUrl = isUrl(prefixIconRaw)
    const prefixIconImg = prefixIconIsUrl ? getCachedHtmlImage(prefixIconRaw) : null
    const hasPrefixIcon = Boolean(prefixIconRaw) && sv.prefixIconWidth > 0 && sv.prefixIconHeight > 0
    const prefixText = sv.prefixText
    const prefixTextWidth = measureText(prefixText, sv.prefixFontSize, sv.prefixFontWeight === 'bold')
    const prefixTextBlockWidth = prefixText ? sv.prefixTextLeftGap + prefixTextWidth + sv.prefixTextRightGap : 0
    const prefixIconBlockWidth = hasPrefixIcon ? sv.prefixIconLeftGap + sv.prefixIconWidth + sv.prefixIconRightGap : 0
    const prefixTotalWidth = prefixTextBlockWidth + prefixIconBlockWidth
    const prefixTextX = sv.paddingLeft + sv.prefixTextLeftGap
    const prefixIconX = prefixText
      ? sv.paddingLeft + prefixTextBlockWidth + sv.prefixIconLeftGap
      : sv.paddingLeft + sv.prefixIconLeftGap
    const clearIconRaw = sv.clearIcon.trim()
    const showClear = sv.clearable && Boolean(clearIconRaw) && !sv.disabled && !Boolean(node.widgetConfig?.readonly)
    const clearIconIsBuiltin = clearIconRaw === DEFAULT_SEARCH_CLEAR_ICON
    const clearIconIsUrl = !clearIconIsBuiltin && isUrl(clearIconRaw)
    const clearIconImg = clearIconIsUrl ? getCachedHtmlImage(clearIconRaw) : null
    const showBuiltinSearch = sv.showBuiltinSearch && !sv.disabled

    let rightEdge = w - sv.paddingRight
    const builtinSize = 16
    let builtinX = 0
    if (showBuiltinSearch) {
      builtinX = rightEdge - builtinSize
      rightEdge -= builtinSize + 4
    }
    let clearX = 0
    if (showClear) {
      clearX = rightEdge - sv.clearRightGap - sv.clearWidth
      rightEdge = clearX - 2
    }
    const textX = sv.paddingLeft + prefixTotalWidth
    const textW = Math.max(8, rightEdge - textX)

    const bgImageRaw = sv.backgroundImage.trim()
    const bgImg = isUrl(bgImageRaw) ? getCachedHtmlImage(bgImageRaw) : null
    const showShadowProps = shapeShadowProps ?? {}

    return (
      <Group {...commonProps}>
        <Rect x={0} y={0} width={w} height={h} fill="rgba(0,0,0,0)" />
        <Group
          clipFunc={(ctx) => {
            const r = Math.min(sv.cornerRadius, w / 2, h / 2)
            ctx.beginPath()
            if (ctx.roundRect) {
              ctx.roundRect(0, 0, w, h, r)
            } else {
              ctx.rect(0, 0, w, h)
            }
          }}
          listening={false}
        >
          <Rect
            width={w}
            height={h}
            {...backgroundFillProps(sv.background, w, h)}
            cornerRadius={sv.cornerRadius}
            {...showShadowProps}
          />
          {bgImg ? <KonvaImage image={bgImg} x={0} y={0} width={w} height={h} /> : null}
        </Group>
        {sv.borderWidth > 0 ? (
          sv.borderSimpleMode ? (
            <Line
              points={[0, h, w, h]}
              stroke={sv.borderColor}
              strokeWidth={sv.borderWidth}
              dash={sv.borderDash}
              dashOffset={sv.borderDashOffset}
              lineCap={sv.borderCap}
              listening={false}
            />
          ) : (
            <Rect
              width={w}
              height={h}
              cornerRadius={sv.cornerRadius}
              stroke={sv.borderColor}
              strokeWidth={sv.borderWidth}
              dash={sv.borderDash}
              dashOffset={sv.borderDashOffset}
              lineCap={sv.borderCap}
              lineJoin={sv.borderJoin}
              listening={false}
            />
          )
        ) : null}
        {prefixText ? (
          <>
            {sv.prefixTextBgColor && sv.prefixTextBgColor !== 'transparent' ? (
              <Rect
                x={sv.paddingLeft}
                y={Math.max(0, sv.paddingTop)}
                width={prefixTextBlockWidth}
                height={Math.max(1, h - sv.paddingTop - sv.paddingBottom)}
                fill={sv.prefixTextBgColor}
                listening={false}
              />
            ) : null}
            <Text
              x={prefixTextX}
              y={sv.paddingTop}
              width={Math.max(4, prefixTextWidth)}
              height={Math.max(1, h - sv.paddingTop - sv.paddingBottom)}
              verticalAlign="middle"
              align="left"
              text={prefixText}
              fill={sv.prefixColor}
              fontFamily={sv.prefixFontFamily}
              fontSize={sv.prefixFontSize}
              fontStyle={prefixFontStyle}
              ellipsis
              wrap="none"
              listening={false}
            />
          </>
        ) : null}
        {hasPrefixIcon ? (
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
              fill={sv.prefixColor}
              fontSize={Math.max(8, Math.min(sv.prefixIconWidth, sv.prefixIconHeight) * 0.82)}
              listening={false}
            />
          )
        ) : null}
        <Text
          x={textX}
          y={sv.paddingTop}
          width={textW}
          height={Math.max(1, h - sv.paddingTop - sv.paddingBottom)}
          verticalAlign="middle"
          align={sv.textAlign}
          text={hasText ? sv.value : sv.placeholder}
          fill={hasText ? sv.textColor : sv.placeholderColor}
          fontFamily={sv.fontFamily}
          fontSize={sv.fontSize}
          fontStyle={fontStyle}
          ellipsis={sv.textOverflow === 'ellipsis'}
          wrap="none"
          shadowEnabled={sv.textShadowBlur > 0}
          shadowColor={sv.textShadowColor}
          shadowBlur={sv.textShadowBlur}
          shadowOffsetX={sv.textShadowOffsetX}
          shadowOffsetY={sv.textShadowOffsetY}
          listening={false}
        />
        {showClear ? (
          clearIconIsBuiltin ? (
            (() => {
              const clearY = (h - sv.clearHeight) / 2
              const strokeW = Math.max(1, Math.min(sv.clearWidth, sv.clearHeight) * 0.1)
              return (
                <Group listening={false}>
                  <Line
                    points={[
                      clearX + sv.clearWidth * 0.28,
                      clearY + sv.clearHeight * 0.28,
                      clearX + sv.clearWidth * 0.72,
                      clearY + sv.clearHeight * 0.72,
                    ]}
                    stroke={sv.clearColor}
                    strokeWidth={strokeW}
                    lineCap="round"
                  />
                  <Line
                    points={[
                      clearX + sv.clearWidth * 0.72,
                      clearY + sv.clearHeight * 0.28,
                      clearX + sv.clearWidth * 0.28,
                      clearY + sv.clearHeight * 0.72,
                    ]}
                    stroke={sv.clearColor}
                    strokeWidth={strokeW}
                    lineCap="round"
                  />
                </Group>
              )
            })()
          ) : clearIconIsUrl ? (
            clearIconImg ? (
              <KonvaImage
                image={clearIconImg}
                x={clearX}
                y={(h - sv.clearHeight) / 2}
                width={sv.clearWidth}
                height={sv.clearHeight}
                listening={false}
              />
            ) : null
          ) : (
            <Text
              x={clearX}
              y={(h - sv.clearHeight) / 2}
              width={sv.clearWidth}
              height={sv.clearHeight}
              align="center"
              verticalAlign="middle"
              text={clearIconRaw}
              fill={sv.clearColor}
              fontSize={Math.max(8, Math.min(sv.clearWidth, sv.clearHeight) * 0.88)}
              fontStyle="bold"
              listening={false}
            />
          )
        ) : null}
        {showBuiltinSearch ? (
          <Group listening={false}>
            <Circle
              x={builtinX + 6}
              y={h / 2 - 2}
              radius={4.5}
              stroke={sv.builtinSearchColor}
              strokeWidth={1.6}
            />
            <Line
              points={[builtinX + 9.5, h / 2 + 1.5, builtinX + 14, h / 2 + 6]}
              stroke={sv.builtinSearchColor}
              strokeWidth={1.8}
              lineCap="round"
            />
          </Group>
        ) : null}
      </Group>
    )
  },
}
