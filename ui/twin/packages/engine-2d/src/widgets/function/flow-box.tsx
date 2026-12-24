import { useEffect, useRef, useState } from 'react'
import { Group, Rect } from 'react-konva'

import { runNodeComponentEvent } from '../../component-event'
import { isGradientPaint } from '../../GradientColorPicker'
import { normalizeHBoxScrollStateStyle } from '../../hBoxStyle'
import { normalizeVBoxSpacing } from '../../vBoxStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const SAMPLE_ITEMS = [
  { w: 120, h: 50 },
  { w: 140, h: 60 },
  { w: 100, h: 45 },
  { w: 150, h: 55 },
  { w: 110, h: 40 },
]

type FlowAlign = 'left' | 'center' | 'right'
type FlowVAlign = 'top' | 'middle' | 'bottom'
interface FlowItem {
  w: number
  h: number
}
interface FlowRect {
  x: number
  y: number
  width: number
  height: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function toSpacingArray(value: unknown): [number, number, number, number] {
  return normalizeVBoxSpacing(value ?? 0)
}

function normalizeTrackStyle(value: unknown): {
  color: string
  cornerRadius: [number, number, number, number]
  extendSize: number
} {
  const rec = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
  return {
    color: typeof rec.color === 'string' ? rec.color : '',
    cornerRadius: toSpacingArray(rec.cornerRadius ?? 0),
    extendSize: Math.max(0, Number.isFinite(Number(rec.extendSize)) ? Number(rec.extendSize) : 0),
  }
}

function layoutFlow(
  width: number,
  height: number,
  items: FlowItem[],
  opts: {
    direction: string
    hGap: number
    vGap: number
    pack: boolean
    align: FlowAlign
    vAlign: FlowVAlign
    inlineAlign: FlowAlign
    inlineVAlign: FlowVAlign
  },
): { rects: FlowRect[]; maxRight: number; maxBottom: number } {
  const { direction, hGap, vGap, pack, align, vAlign, inlineAlign, inlineVAlign } = opts
  const [mainSide, crossSide] = direction.split('-')
  const horizontal = mainSide === 'left' || mainSide === 'right'
  const mainReverse = mainSide === 'right' || mainSide === 'bottom'
  const crossReverse = horizontal ? crossSide === 'bottom' : crossSide === 'right'

  type Line = { items: FlowItem[]; main: number; cross: number }
  const lines: Line[] = []
  if (horizontal) {
    let cur: Line = { items: [], main: 0, cross: 0 }
    for (const item of items) {
      const nextMain = cur.items.length > 0 ? cur.main + hGap + item.w : item.w
      if (cur.items.length > 0 && nextMain > width) {
        lines.push(cur)
        cur = { items: [item], main: item.w, cross: item.h }
      } else {
        cur.items.push(item)
        cur.main = nextMain
        cur.cross = Math.max(cur.cross, item.h)
      }
    }
    if (cur.items.length > 0) lines.push(cur)
  } else {
    let cur: Line = { items: [], main: 0, cross: 0 }
    for (const item of items) {
      const nextMain = cur.items.length > 0 ? cur.main + vGap + item.h : item.h
      if (cur.items.length > 0 && nextMain > height) {
        lines.push(cur)
        cur = { items: [item], main: item.h, cross: item.w }
      } else {
        cur.items.push(item)
        cur.main = nextMain
        cur.cross = Math.max(cur.cross, item.w)
      }
    }
    if (cur.items.length > 0) lines.push(cur)
  }

  const orderedLines = crossReverse ? [...lines].reverse() : lines
  if (mainReverse) {
    for (const line of orderedLines) line.items.reverse()
  }

  const gapsMain = Math.max(0, orderedLines.length - 1)
  const maxLineMain = orderedLines.reduce((max, line) => Math.max(max, line.main), 0)
  const totalCross = orderedLines.reduce((sum, line) => sum + line.cross, 0) + gapsMain * (horizontal ? vGap : hGap)

  const outerBaseX =
    align === 'center' ? Math.max(0, (width - (horizontal ? maxLineMain : totalCross)) / 2) : align === 'right' ? Math.max(0, width - (horizontal ? maxLineMain : totalCross)) : 0
  const outerBaseY =
    vAlign === 'middle' ? Math.max(0, (height - (horizontal ? totalCross : maxLineMain)) / 2) : vAlign === 'bottom' ? Math.max(0, height - (horizontal ? totalCross : maxLineMain)) : 0

  const rects: FlowRect[] = []
  let maxRight = 0
  let maxBottom = 0

  if (!pack) {
    if (horizontal) {
      let cursorY = outerBaseY
      for (const line of orderedLines) {
        const lineX =
          outerBaseX +
          (inlineAlign === 'center' ? (maxLineMain - line.main) / 2 : inlineAlign === 'right' ? maxLineMain - line.main : 0)
        let cursorX = lineX
        for (const item of line.items) {
          const y =
            cursorY +
            (inlineVAlign === 'middle'
              ? (line.cross - item.h) / 2
              : inlineVAlign === 'bottom'
                ? line.cross - item.h
                : 0)
          const rect = { x: cursorX, y, width: item.w, height: item.h }
          rects.push(rect)
          maxRight = Math.max(maxRight, rect.x + rect.width)
          maxBottom = Math.max(maxBottom, rect.y + rect.height)
          cursorX += item.w + hGap
        }
        cursorY += line.cross + vGap
      }
    } else {
      let cursorX = outerBaseX
      for (const line of orderedLines) {
        const lineY =
          outerBaseY +
          (inlineVAlign === 'middle'
            ? (maxLineMain - line.main) / 2
            : inlineVAlign === 'bottom'
              ? maxLineMain - line.main
              : 0)
        let cursorY = lineY
        for (const item of line.items) {
          const x =
            cursorX +
            (inlineAlign === 'center'
              ? (line.cross - item.w) / 2
              : inlineAlign === 'right'
                ? line.cross - item.w
                : 0)
          const rect = { x, y: cursorY, width: item.w, height: item.h }
          rects.push(rect)
          maxRight = Math.max(maxRight, rect.x + rect.width)
          maxBottom = Math.max(maxBottom, rect.y + rect.height)
          cursorY += item.h + vGap
        }
        cursorX += line.cross + hGap
      }
    }
    return { rects, maxRight, maxBottom }
  }

  if (horizontal) {
    const placed: FlowRect[] = []
    let cursorY = 0
    for (const line of orderedLines) {
      const lineX =
        inlineAlign === 'center' ? (maxLineMain - line.main) / 2 : inlineAlign === 'right' ? maxLineMain - line.main : 0
      let cursorX = lineX
      for (const item of line.items) {
        let y = 0
        for (const other of placed) {
          if (cursorX < other.x + other.width && other.x < cursorX + item.w) {
            y = Math.max(y, other.y + other.height + vGap)
          }
        }
        const rect = { x: cursorX, y, width: item.w, height: item.h }
        placed.push(rect)
        cursorY = Math.max(cursorY, y + item.h)
        cursorX += item.w + hGap
      }
    }
    const baseX = align === 'center' ? Math.max(0, (width - maxLineMain) / 2) : align === 'right' ? Math.max(0, width - maxLineMain) : 0
    const baseY = vAlign === 'middle' ? Math.max(0, (height - cursorY) / 2) : vAlign === 'bottom' ? Math.max(0, height - cursorY) : 0
    for (const rect of placed) {
      const finalRect = { x: baseX + rect.x, y: baseY + rect.y, width: rect.width, height: rect.height }
      rects.push(finalRect)
      maxRight = Math.max(maxRight, finalRect.x + finalRect.width)
      maxBottom = Math.max(maxBottom, finalRect.y + finalRect.height)
    }
  } else {
    const placed: FlowRect[] = []
    let maxRightPack = 0
    for (const line of orderedLines) {
      const lineY =
        inlineVAlign === 'middle' ? (maxLineMain - line.main) / 2 : inlineVAlign === 'bottom' ? maxLineMain - line.main : 0
      let cursorY = lineY
      for (const item of line.items) {
        let x = 0
        for (const other of placed) {
          if (cursorY < other.y + other.height && other.y < cursorY + item.h) {
            x = Math.max(x, other.x + other.width + hGap)
          }
        }
        const rect = { x, y: cursorY, width: item.w, height: item.h }
        placed.push(rect)
        maxRightPack = Math.max(maxRightPack, x + item.w)
        cursorY += item.h + vGap
      }
    }
    const baseX = align === 'center' ? Math.max(0, (width - maxRightPack) / 2) : align === 'right' ? Math.max(0, width - maxRightPack) : 0
    const baseY = vAlign === 'middle' ? Math.max(0, (height - maxLineMain) / 2) : vAlign === 'bottom' ? Math.max(0, height - maxLineMain) : 0
    for (const rect of placed) {
      const finalRect = { x: baseX + rect.x, y: baseY + rect.y, width: rect.width, height: rect.height }
      rects.push(finalRect)
      maxRight = Math.max(maxRight, finalRect.x + finalRect.width)
      maxBottom = Math.max(maxBottom, finalRect.y + finalRect.height)
    }
  }
  return { rects, maxRight, maxBottom }
}

function FlowCanvas(ctx: WidgetCanvasContext) {
  const {
    node,
    w,
    h,
    mode,
    commonProps,
    shapeShadowProps,
    effectiveFill,
    effectiveStroke,
    effectiveStrokeWidth,
    canvasScale,
  } = ctx
  const wc = node.widgetConfig ?? {}
  const [scrollX, setScrollX] = useState(0)
  const [scrollY, setScrollY] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [hoverAxis, setHoverAxis] = useState<'h' | 'v' | null>(null)
  const [activeAxis, setActiveAxis] = useState<'h' | 'v' | null>(null)
  const [dragging, setDragging] = useState(false)
  const dragRef = useRef<{
    clientX: number
    clientY: number
    scrollX: number
    scrollY: number
  } | null>(null)

  const direction = String(wc.layoutFlowDirection ?? 'left-top')
  const [padTop, padRight, padBottom, padLeft] = toSpacingArray(wc.layoutPadding ?? 0)
  const pad = { top: padTop, right: padRight, bottom: padBottom, left: padLeft }
  const hGap = Math.max(0, Number(wc.layoutFlowHGap ?? 5))
  const vGap = Math.max(0, Number(wc.layoutFlowVGap ?? 5))
  const pack = Boolean(wc.layoutFlowPack)
  const align: FlowAlign =
    wc.layoutFlowAlign === 'center' ? 'center' : wc.layoutFlowAlign === 'right' ? 'right' : 'left'
  const vAlign: FlowVAlign =
    wc.layoutFlowVAlign === 'middle' ? 'middle' : wc.layoutFlowVAlign === 'bottom' ? 'bottom' : 'top'
  const inlineAlign: FlowAlign =
    wc.layoutFlowInlineAlign === 'center' ? 'center' : wc.layoutFlowInlineAlign === 'right' ? 'right' : 'left'
  const inlineVAlign: FlowVAlign =
    wc.layoutFlowInlineVAlign === 'middle'
      ? 'middle'
      : wc.layoutFlowInlineVAlign === 'bottom'
        ? 'bottom'
        : 'top'
  const contentW = Math.max(1, w - pad.left - pad.right)
  const contentH = Math.max(1, h - pad.top - pad.bottom)
  const layout = layoutFlow(contentW, contentH, SAMPLE_ITEMS, {
    direction,
    hGap,
    vGap,
    pack,
    align,
    vAlign,
    inlineAlign,
    inlineVAlign,
  })
  const contentTotalW = Math.max(w, pad.left + layout.maxRight + pad.right)
  const contentTotalH = Math.max(h, pad.top + layout.maxBottom + pad.bottom)
  const overflowX = Math.max(0, contentTotalW - w)
  const overflowY = Math.max(0, contentTotalH - h)
  const pannable = Boolean(wc.pannable)
  const scrollSpeed = Math.max(0, Number(wc.scrollSpeed ?? 1))
  const scale = Math.max(0.1, canvasScale || 1)
  const autoHideScrollbar = Boolean(wc.autoHideScrollbar)
  const showBars = (overflowX > 0.5 || overflowY > 0.5) && (!autoHideScrollbar || hovered || dragging)

  useEffect(() => {
    setScrollX((prev) => clamp(prev, 0, overflowX))
    setScrollY((prev) => clamp(prev, 0, overflowY))
  }, [overflowX, overflowY])

  const callCommon = (key: string, event: unknown) => {
    const fn = commonProps[key]
    if (typeof fn === 'function') (fn as (arg: unknown) => void)(event)
  }

  const rawBarWidth = Math.max(1, Number(wc.scrollbarWidth ?? 5))
  const barWidth = wc.scrollbarWidthAbsolute ? rawBarWidth / scale : rawBarWidth
  const rawInteractive = Math.max(0, Number(wc.scrollbarInteractiveSize ?? 6))
  const interactive = wc.scrollbarWidthAbsolute ? rawInteractive / scale : rawInteractive
  const scrollbarGap = Math.max(0, Number(wc.scrollbarGap ?? 0))
  const scrollbarPad = toSpacingArray(wc.padding ?? 0)
  const trackStyle = normalizeTrackStyle(wc.trackStyle)
  const trackBaseThickness = Math.max(barWidth, interactive)
  const trackThickness = trackBaseThickness + trackStyle.extendSize * 2
  const showH = overflowX > 0.5 && showBars
  const showV = overflowY > 0.5 && showBars
  const hoverStyle = normalizeHBoxScrollStateStyle(wc.hoverStyle)
  const activeStyle = normalizeHBoxScrollStateStyle(wc.activeStyle)
  const scrollbarColor = String(wc.scrollbarColor || '#0097f7')
  const resolveAxisStyle = (axis: 'h' | 'v') =>
    activeAxis === axis ? activeStyle : hoverAxis === axis ? hoverStyle : {}
  const resolveBarMetrics = (axis: 'h' | 'v') => {
    const state = resolveAxisStyle(axis)
    const stateBarWidth = Math.max(1, state.width ?? barWidth)
    return {
      barWidth: stateBarWidth,
      barColor: state.color || scrollbarColor,
      cornerRadius: stateBarWidth / 2,
    }
  }
  const hBarMetrics = resolveBarMetrics('h')
  const vBarMetrics = resolveBarMetrics('v')
  const viewportTrackW = Math.max(1, w - scrollbarPad[3] - scrollbarPad[1])
  const viewportTrackH = Math.max(1, h - scrollbarPad[0] - scrollbarPad[2])
  const thumbW = overflowX > 0 ? Math.max(16, viewportTrackW * (w / (w + overflowX))) : viewportTrackW
  const thumbH = overflowY > 0 ? Math.max(16, viewportTrackH * (h / (h + overflowY))) : viewportTrackH
  const hTrackY = h - scrollbarPad[2] - scrollbarGap - trackThickness
  const hTrackX = scrollbarPad[3]
  const hThumbX = hTrackX + (overflowX > 0 ? (scrollX / overflowX) * Math.max(0, viewportTrackW - thumbW) : 0)
  const vTrackX = w - scrollbarPad[1] - scrollbarGap - trackThickness
  const vTrackY = scrollbarPad[0]
  const vThumbY = vTrackY + (overflowY > 0 ? (scrollY / overflowY) * Math.max(0, viewportTrackH - thumbH) : 0)
  const cr = node.cornerRadius ?? 0
  const backgroundSource = isGradientPaint(node.fill)
    ? node.fill
    : effectiveFill || node.fill || 'rgba(181,208,255,0.15)'
  const backgroundProps = paintToKonvaProps(backgroundSource, 0, 0, w, h, 'rgba(181,208,255,0.15)')
  const trackRadius = trackStyle.cornerRadius

  return (
    <Group
      {...commonProps}
      onMouseEnter={(e) => {
        setHovered(true)
        callCommon('onMouseEnter', e)
      }}
      onMouseLeave={(e) => {
        setHovered(false)
        setHoverAxis(null)
        setActiveAxis(null)
        dragRef.current = null
        setDragging(false)
        callCommon('onMouseLeave', e)
      }}
      onMouseDown={(e) => {
        callCommon('onMouseDown', e)
        if (mode === 'preview' && pannable && (overflowX > 0 || overflowY > 0)) {
          dragRef.current = {
            clientX: e.evt.clientX,
            clientY: e.evt.clientY,
            scrollX,
            scrollY,
          }
          setDragging(true)
        }
      }}
      onMouseMove={(e) => {
        callCommon('onMouseMove', e)
        const start = dragRef.current
        if (!start) return
        const dx = (e.evt.clientX - start.clientX) / scale
        const dy = (e.evt.clientY - start.clientY) / scale
        setScrollX(clamp(start.scrollX - dx, 0, overflowX))
        setScrollY(clamp(start.scrollY - dy, 0, overflowY))
      }}
      onMouseUp={(e) => {
        callCommon('onMouseUp', e)
        setActiveAxis(null)
        dragRef.current = null
        setDragging(false)
      }}
      onWheel={(e) => {
        if (mode !== 'preview' || !pannable) return
        const deltaX = e.evt.deltaX || 0
        const deltaY = e.evt.deltaY || 0
        if (overflowY > 0 && deltaY && !e.evt.shiftKey) {
          setScrollY((prev) => clamp(prev + (deltaY / scale) * scrollSpeed, 0, overflowY))
          e.evt.preventDefault()
          e.cancelBubble = true
        } else if (overflowX > 0 && (deltaX || deltaY)) {
          setScrollX((prev) => clamp(prev + ((deltaX || deltaY) / scale) * scrollSpeed, 0, overflowX))
          e.evt.preventDefault()
          e.cancelBubble = true
        }
      }}
    >
      <Rect
        width={w}
        height={h}
        cornerRadius={cr}
        {...backgroundProps}
        stroke={effectiveStroke}
        strokeWidth={Math.max(0, effectiveStrokeWidth)}
        dash={ctx.dashArray}
        dashOffset={ctx.dashOffset}
        {...shapeShadowProps}
      />
      <Group
        clipFunc={(context) => {
          const radius = Math.max(0, Math.min(cr, w / 2, h / 2))
          context.beginPath()
          if (context.roundRect) {
            context.roundRect(0, 0, w, h, radius)
          } else {
            context.rect(0, 0, w, h)
          }
        }}
        listening={mode === 'preview'}
      >
        {layout.rects.map((rect, index) => (
          <Rect
            key={index}
            x={pad.left + rect.x - scrollX}
            y={pad.top + rect.y - scrollY}
            width={rect.width}
            height={rect.height}
            cornerRadius={4}
            fill="rgba(56,189,248,0.10)"
            stroke="rgba(56,189,248,0.38)"
            strokeWidth={1}
            listening={mode === 'preview'}
            onClick={(e) => {
              if (mode !== 'preview') return
              callCommon('onClick', e)
              runNodeComponentEvent(
                node,
                { kind: 'clickData', type: 'clickData', index, data: { index, ...rect } },
                { width: w, height: h, id: node.id, name: node.name, type: node.type },
              )
            }}
          />
        ))}
      </Group>
      {showV ? (
        <Group
          onMouseEnter={() => setHoverAxis('v')}
          onMouseLeave={() => {
            setHoverAxis((prev) => (prev === 'v' ? null : prev))
            setActiveAxis((prev) => (prev === 'v' ? null : prev))
          }}
          onMouseDown={(e) => {
            setActiveAxis('v')
            e.cancelBubble = true
          }}
          onMouseUp={() => setActiveAxis((prev) => (prev === 'v' ? null : prev))}
        >
          {trackStyle.color ? (
            <Rect
              x={vTrackX}
              y={vTrackY}
              width={trackThickness}
              height={viewportTrackH}
              cornerRadius={trackRadius}
              fill={trackStyle.color}
              listening
            />
          ) : null}
          <Rect
            x={vTrackX + (trackThickness - vBarMetrics.barWidth) / 2}
            y={vThumbY}
            width={vBarMetrics.barWidth}
            height={thumbH}
            cornerRadius={vBarMetrics.cornerRadius}
            fill={vBarMetrics.barColor}
            listening
          />
        </Group>
      ) : null}
      {showH ? (
        <Group
          onMouseEnter={() => setHoverAxis('h')}
          onMouseLeave={() => {
            setHoverAxis((prev) => (prev === 'h' ? null : prev))
            setActiveAxis((prev) => (prev === 'h' ? null : prev))
          }}
          onMouseDown={(e) => {
            setActiveAxis('h')
            e.cancelBubble = true
          }}
          onMouseUp={() => setActiveAxis((prev) => (prev === 'h' ? null : prev))}
        >
          {trackStyle.color ? (
            <Rect
              x={hTrackX}
              y={hTrackY}
              width={viewportTrackW}
              height={trackThickness}
              cornerRadius={trackRadius}
              fill={trackStyle.color}
              listening
            />
          ) : null}
          <Rect
            x={hThumbX}
            y={hTrackY + (trackThickness - hBarMetrics.barWidth) / 2}
            width={thumbW}
            height={hBarMetrics.barWidth}
            cornerRadius={hBarMetrics.cornerRadius}
            fill={hBarMetrics.barColor}
            listening
          />
        </Group>
      ) : null}
    </Group>
  )
}

export const flowBoxWidget: WidgetDefinition = {
  type: 'flow-box',
  label: 'Flow 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 180 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="3" y="4.5" width="22" height="19" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
      <rect x="6" y="7.5" width="7" height="5" rx="1" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.1" />
      <rect x="15" y="7.5" width="7" height="5" rx="1" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.1" />
      <rect x="6" y="15" width="4.5" height="5" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.1" />
      <rect x="12.5" y="15" width="9.5" height="5" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <FlowCanvas {...ctx} />,
}
