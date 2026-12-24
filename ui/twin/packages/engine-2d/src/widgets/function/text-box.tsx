import type Konva from 'konva'
import { useEffect, useRef, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const DEFAULT_TEXT = '多行文本盒：支持标题、正文与设备状态说明文字排版展示。'

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback
}
function bool(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}
function normalizePadding(value: unknown, fallback: number): [number, number, number, number] {
  if (Array.isArray(value) && value.length > 0) {
    const nums = value.map((v) => num(v, fallback))
    const first = nums[0] ?? fallback
    const second = nums[1] ?? fallback
    const third = nums[2] ?? fallback
    const fourth = nums[3] ?? fallback
    if (nums.length === 1) return [first, first, first, first]
    if (nums.length === 2) return [first, second, first, second]
    if (nums.length === 3) return [first, second, third, second]
    return [first, second, third, fourth]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  return [fallback, fallback, fallback, fallback]
}

function renderStrokePattern(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined
  const arr = value.map((v) => num(v, 0)).filter((v) => v > 0)
  return arr.length > 0 ? arr : undefined
}

function TextBoxCanvas(ctx: WidgetCanvasContext) {
  const {
    node,
    w,
    h,
    commonProps,
    effectiveFill,
    shapeShadowProps,
  } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null)
  const [hovered, setHovered] = useState(false)
  const textRef = useRef<Konva.Text | null>(null)
  const [overlineLines, setOverlineLines] = useState<Array<{ x: number; y: number; width: number }>>([])

  useEffect(() => {
    const src = node.imageUrl
    if (!src) {
      setBgImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setBgImg(el)
    el.onerror = () => alive && setBgImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [node.imageUrl])

  const fillContent = bool(wc.fillContent, false)
  const rawPadding = normalizePadding(wc.padding, num(wc.inputPadding, 0))
  const pad: [number, number, number, number] = fillContent ? [0, 0, 0, 0] : rawPadding
  const overflow = str(wc.textOverflow, 'ellipsis')
  const wordBreak = bool(wc.wordBreak, false)
  const breakWord = wordBreak || overflow === 'breakWord'
  const konvaWrap: 'word' | 'char' | 'none' =
    overflow === 'hidden' || overflow === 'clip' || overflow === 'ellipsis' ? 'none' : breakWord ? 'word' : 'char'
  const useEllipsis = overflow === 'ellipsis'
  const isScroll = overflow === 'scroll'
  const isFit = overflow === 'scale' || overflow === 'fitSize'
  const fontSize = Math.max(6, num(node.fontSize, 14)) * (isFit ? 0.82 : 1)
  const lineHeightRaw = num(wc.lineHeight, num(node.lineHeight, 20))
  const extraVGap = Math.max(-100, num(wc.textVGap, 0))
  const lineHeightRatio =
    lineHeightRaw > 5
      ? Math.max(0.5, (lineHeightRaw + extraVGap) / Math.max(1, fontSize))
      : Math.max(0.5, lineHeightRaw + extraVGap / Math.max(1, fontSize))
  const letterGap = num(wc.letterGap, 0)
  const vAlignRaw = str(wc.verticalAlign ?? node.verticalAlign, 'top')
  const vAlign: 'top' | 'middle' | 'bottom' = vAlignRaw === 'middle' ? 'middle' : vAlignRaw === 'bottom' ? 'bottom' : 'top'
  const inlineVAlignRaw = str(wc.inlineVAlign, 'middle')
  const inlineExtra = Math.max(0, (lineHeightRatio * fontSize - fontSize) / 2)
  const inlineOffset = inlineVAlignRaw === 'bottom' ? inlineExtra * 2 : inlineVAlignRaw === 'middle' ? inlineExtra : 0
  const textAlignRaw = str(wc.textAlign ?? node.textAlign, 'left')
  const textAlign: 'left' | 'center' | 'right' =
    textAlignRaw === 'center' ? 'center' : textAlignRaw === 'right' ? 'right' : 'left'
  const justify = bool(wc.justify, false)
  const decorationRaw = str(wc.textDecoration ?? node.textDecoration, 'none')
  const isOverline = decorationRaw === 'overline'
  const konvaDecoration =
    decorationRaw === 'strikethrough'
      ? 'line-through'
      : decorationRaw === 'underline' || decorationRaw === 'line-through'
        ? decorationRaw
        : ''
  const strokeW = Math.max(0, num(wc.textStrokeWidth, 0))
  const strokeColor = str(wc.textStrokeColor, '#000000')
  const textValue = node.text === undefined || node.text === null ? DEFAULT_TEXT : String(node.text)
  const showTooltip = hovered && useEllipsis && wc.showToolTipWhenEllipsis !== false && Boolean(textValue)
  const textColor = str(node.textColor, str(wc.textColor, '#303133'))

  const borderRaw = asRecord(wc.textBoxBorderStyle)
  const borderColor = str(borderRaw.color, '#ffffff')
  const borderWidth = Math.max(0, num(borderRaw.width, 0))
  const borderPattern = renderStrokePattern(borderRaw.pattern)
  const borderDashOffset = num(borderRaw.dashOffset, 0)
  const borderCap = str(borderRaw.cap, 'butt') as CanvasLineCap
  const borderJoin = str(borderRaw.join, 'round') as CanvasLineJoin
  const borderCornerRadiusRaw = borderRaw.cornerRadius
  const borderCornerRadius = Array.isArray(borderCornerRadiusRaw)
    ? num(borderCornerRadiusRaw[0], 0)
    : num(borderCornerRadiusRaw, 0)

  const scrollRaw = asRecord(wc.textBoxScrollbarStyle)
  const scrollColor = str(scrollRaw.scrollbarColor, '#0097f7')
  const scrollWidth = Math.max(1, num(scrollRaw.scrollbarWidth, 4))
  const scrollGap = Math.max(0, num(scrollRaw.scrollbarGap, 0))
  const scrollAutoHide = bool(scrollRaw.autoHideScrollbar, false)
  const scrollable = bool(scrollRaw.scrollable, true)
  const scrollHoverColor = str(asRecord(scrollRaw.hoverStyle).color, '')
  const scrollThumbColor = hovered && scrollHoverColor ? scrollHoverColor : scrollColor
  const trackRaw = asRecord(scrollRaw.trackStyle)
  const trackColor = str(trackRaw.color, 'rgba(30,41,59,0.35)')
  const trackRadius = num(trackRaw.cornerRadius, 2)
  const trackExtendSize = Math.max(0, num(trackRaw.extendSize, 0))

  const bgScale =
    bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0
      ? { x: 0, y: 0, width: w, height: h }
      : null

  const showScrollbar = isScroll && scrollable && (!scrollAutoHide || hovered)

  useEffect(() => {
    if (!isOverline) {
      setOverlineLines([])
      return
    }
    const textNode = textRef.current
    const lines = textNode?.textArr ?? []
    if (!textNode || lines.length === 0) {
      setOverlineLines([])
      return
    }
    const lineHeightPx = Math.max(1, textNode.lineHeight() * fontSize)
    const boxWidth = textNode.width()
    const baseX = textNode.x()
    const baseY = textNode.y() + textNode._getTextTop()
    const align = textNode.align()
    setOverlineLines(
      lines.map((line, index) => {
        const lastLine = index === lines.length - 1 || line.lastInParagraph
        const width = justify && !lastLine ? boxWidth : Math.max(1, line.width)
        let x = baseX
        if (!justify) {
          if (align === 'center') x += (boxWidth - line.width) / 2
          else if (align === 'right') x += boxWidth - line.width
        }
        const y = baseY + index * lineHeightPx + Math.max(0, (lineHeightPx - fontSize) / 2) + Math.max(1, fontSize * 0.08)
        return { x, y, width }
      }),
    )
  }, [isOverline, justify, textValue, fontSize, lineHeightRatio, textAlign, vAlign, w, h, pad[0], pad[1], pad[2], pad[3], inlineOffset, showScrollbar, scrollWidth, scrollGap])

  return (
    <Group
      {...commonProps}
      clipX={0}
      clipY={0}
      clipWidth={w}
      clipHeight={h}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Rect
        width={w}
        height={h}
        cornerRadius={borderCornerRadius}
        fill={effectiveFill || 'transparent'}
        stroke={borderWidth > 0 ? borderColor : undefined}
        strokeWidth={borderWidth}
        dash={borderPattern}
        dashOffset={borderDashOffset}
        lineCap={borderCap}
        lineJoin={borderJoin}
        {...shapeShadowProps}
      />
      {bgImg && bgScale ? (
        <Group clipX={0} clipY={0} clipWidth={w} clipHeight={h} listening={false}>
          <KonvaImage image={bgImg} x={bgScale.x} y={bgScale.y} width={bgScale.width} height={bgScale.height} listening={false} />
        </Group>
      ) : null}
      <Text
        ref={textRef}
        x={pad[3]}
        y={pad[0] + inlineOffset}
        width={Math.max(12, w - pad[1] - pad[3] - (showScrollbar ? scrollWidth + scrollGap : 0))}
        height={Math.max(12, h - pad[0] - pad[2])}
        align={justify ? 'justify' : textAlign}
        verticalAlign={vAlign}
        text={textValue}
        fill={textColor}
        fontFamily={node.fontFamily}
        fontSize={fontSize}
        fontStyle={[node.fontStyle === 'italic' ? 'italic' : '', node.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'}
        lineHeight={lineHeightRatio}
        letterSpacing={letterGap}
        wrap={konvaWrap}
        ellipsis={useEllipsis}
        textDecoration={konvaDecoration}
        stroke={strokeW > 0 ? strokeColor : undefined}
        strokeWidth={strokeW}
        fillAfterStrokeEnabled={strokeW > 0}
      />
      {isOverline
        ? overlineLines.map((line, index) => (
            <Line
              key={`overline-${index}`}
              points={[line.x, line.y, line.x + line.width, line.y]}
              stroke={textColor}
              strokeWidth={Math.max(1, fontSize / 14)}
              lineCap="round"
              listening={false}
            />
          ))
        : null}
      {showScrollbar ? (
        <Group x={w - pad[1] - scrollWidth} y={pad[0] - trackExtendSize / 2}>
          <Rect
            width={scrollWidth}
            height={Math.max(12, h - pad[0] - pad[2] + trackExtendSize)}
            cornerRadius={trackRadius}
            fill={trackColor}
          />
          <Rect
            width={scrollWidth}
            height={Math.max(16, (h - pad[0] - pad[2]) * 0.45)}
            cornerRadius={trackRadius}
            fill={scrollThumbColor}
          />
        </Group>
      ) : null}
      {showTooltip ? (
        <Group x={4} y={Math.max(4, h - 24)} listening={false}>
          <Rect width={Math.max(60, Math.min(w - 8, textValue.length * 7 + 16))} height={20} cornerRadius={4} fill="rgba(15,23,42,0.92)" stroke="#475569" strokeWidth={1} />
          <Text
            x={6}
            y={0}
            width={Math.max(48, Math.min(w - 20, textValue.length * 7 + 4))}
            height={20}
            verticalAlign="middle"
            text={textValue}
            fill="#e2e8f0"
            fontSize={10}
            ellipsis
            wrap="none"
          />
        </Group>
      ) : null}
    </Group>
  )
}

export const textBoxWidget: WidgetDefinition = {
  type: 'text-box',
  label: '文本盒',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.5" /><path d="M8 10h12M14 10v8M11 18h6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <TextBoxCanvas {...ctx} />,
}
