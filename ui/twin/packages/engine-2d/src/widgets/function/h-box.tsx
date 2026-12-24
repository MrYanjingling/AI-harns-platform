import { useEffect, useRef, useState } from 'react'
import { Group, Rect } from 'react-konva'

import { runNodeComponentEvent } from '../../component-event'
import { isGradientPaint } from '../../GradientColorPicker'
import { normalizeHBoxScrollStateStyle } from '../../hBoxStyle'
import { normalizeVBoxAutoScrollStyle, normalizeVBoxSpacing } from '../../vBoxStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const HBOX_SLOTS = 2

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function HBoxCanvas(ctx: WidgetCanvasContext) {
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

  const auto = normalizeVBoxAutoScrollStyle(wc.autoScrollStyle)
  const [padTop, padRight, padBottom, padLeft] = normalizeVBoxSpacing(wc.padding ?? wc.gridPadding)
  const [mTop, mRight, mBottom, mLeft] = normalizeVBoxSpacing(wc.layoutMargin)
  const slots = Math.max(1, Math.min(12, Math.round(Number(wc.gridCols ?? HBOX_SLOTS))))
  const gap = Math.max(0, Number(wc.gap ?? 8))
  const contentW = Math.max(16, w - padLeft - padRight)
  const contentH = Math.max(16, h - padTop - padBottom)
  const horizontalMargins = mLeft + mRight
  const verticalMargins = mTop + mBottom
  const frameW = Math.max(24, contentW * 0.931)
  const frameH = Math.max(20, contentH * 0.356)
  const frameX = padLeft + (contentW - frameW) / 2
  const frameY = padTop + (contentH - frameH) / 2
  const framePadX = frameW * 0.083
  const framePadY = frameH * 0.27
  const innerX = frameX + framePadX
  const innerY = frameY + framePadY
  const innerW = Math.max(8, frameW - framePadX * 2)
  const innerH = Math.max(8, frameH - framePadY * 2)
  const widthFull = Boolean(wc.layoutWidthFull)
  const heightFull = Boolean(wc.layoutHeightFull)
  const availableSlotW = Math.max(8, innerW - horizontalMargins * slots - gap * Math.max(0, slots - 1))
  const slotW = widthFull
    ? Math.max(12, frameW - horizontalMargins)
    : Math.max(12, (availableSlotW / slots) * 0.96)
  const slotH = heightFull
    ? Math.max(12, frameH - verticalMargins)
    : Math.max(12, innerH * 0.9 - verticalMargins)
  const stepX = slotW + horizontalMargins + gap
  const totalContentW = slots * slotW + slots * horizontalMargins + gap * Math.max(0, slots - 1)
  const slotOuterH = verticalMargins + slotH
  const overflowX = Math.max(0, totalContentW - innerW)
  const overflowY = Math.max(0, slotOuterH - innerH)
  const pannable = Boolean(wc.pannable)
  const rangeX =
    overflowX > 0.5
      ? overflowX
      : auto.direction === 'h' || pannable
        ? Math.max(8, innerW * 0.18)
        : 0
  const rangeY =
    overflowY > 0.5
      ? overflowY
      : auto.direction === 'v' || pannable
        ? Math.max(8, innerH * 0.18)
        : 0
  const layoutAlign = wc.layoutAlign ?? 'left'
  const rowAlignX =
    totalContentW <= innerW + 0.01
      ? layoutAlign === 'right'
        ? innerW - totalContentW
        : layoutAlign === 'center'
          ? (innerW - totalContentW) / 2
          : 0
      : 0
  const rawVAlign = wc.layoutVAlign ?? 'top'
  const fixedVAlign = rawVAlign.endsWith('-fixed')
  const vAlign = fixedVAlign ? rawVAlign.slice(0, -6) : rawVAlign
  const alignY =
    slotOuterH <= innerH + 0.01
      ? vAlign === 'middle'
        ? (innerH - slotOuterH) / 2
        : vAlign === 'bottom'
          ? innerH - slotOuterH
          : 0
      : 0
  const scrollSpeed = Math.max(0, Number(wc.scrollSpeed ?? 1))

  useEffect(() => {
    setScrollX((prev) => clamp(prev, 0, rangeX))
    setScrollY((prev) => clamp(prev, 0, rangeY))
  }, [rangeX, rangeY])

  useEffect(() => {
    const direction = auto.direction
    const range = direction === 'h' ? rangeX : direction === 'v' ? rangeY : 0
    if (!direction || range <= 0 || auto.step <= 0 || (auto.pauseWhenHover && hovered)) return
    const setter = direction === 'h' ? setScrollX : setScrollY
    const state = { walkAccum: 0, pauseUntil: 0, back: false }
    const moveStep = auto.step * scrollSpeed
    const timer = window.setInterval(() => {
      const now = Date.now()
      if (now < state.pauseUntil) return
      setter((prev) => {
        if (auto.animationType === 'pingpong') {
          let next = prev + (state.back ? -moveStep : moveStep)
          if (next >= range) {
            next = range
            state.back = true
          } else if (next <= 0) {
            next = 0
            state.back = false
          }
          return clamp(next, 0, range)
        }
        if (auto.animationType === 'walk-stop') {
          state.walkAccum += moveStep
          const next = prev + moveStep
          if (next >= range) {
            state.walkAccum = 0
            return 0
          }
          if (state.walkAccum >= auto.walkDistance) {
            state.walkAccum = 0
            state.pauseUntil = Date.now() + auto.pauseDuration
          }
          return clamp(next, 0, range)
        }
        const next = prev + moveStep
        return next >= range ? 0 : clamp(next, 0, range)
      })
    }, 32)
    return () => window.clearInterval(timer)
  }, [
    auto.animationType,
    auto.direction,
    auto.pauseDuration,
    auto.pauseWhenHover,
    auto.step,
    auto.walkDistance,
    hovered,
    rangeX,
    rangeY,
    scrollSpeed,
  ])

  const callCommon = (key: string, event: unknown) => {
    const fn = commonProps[key]
    if (typeof fn === 'function') (fn as (arg: unknown) => void)(event)
  }
  const scale = Math.max(0.1, canvasScale || 1)
  const barWidthRaw = Math.max(1, Number(wc.scrollbarWidth ?? 5))
  const barWidth = wc.scrollbarWidthAbsolute ? barWidthRaw / scale : barWidthRaw
  const interactiveRaw = Math.max(0, Number(wc.scrollbarInteractiveSize ?? 6))
  const interactive = wc.scrollbarWidthAbsolute ? interactiveRaw / scale : interactiveRaw
  const trackWidth = Math.max(barWidth, interactive)
  const scrollbarGap = Math.max(0, Number(wc.scrollbarGap ?? 0))
  const scrollbarColor = String(wc.scrollbarColor || '#0097f7')
  const autoHideScrollbar = Boolean(wc.autoHideScrollbar)
  const showBars = !autoHideScrollbar || hovered || dragging || auto.direction !== ''
  const showVBar = rangeY > 0.5 && showBars
  const showHBar = rangeX > 0.5 && showBars
  const viewportTrackH = Math.max(0, h - padTop - padBottom)
  const thumbH =
    rangeY > 0
      ? Math.max(16, viewportTrackH * (contentH / (contentH + rangeY)))
      : viewportTrackH
  const thumbY =
    padTop + (rangeY > 0 ? (scrollY / rangeY) * Math.max(0, viewportTrackH - thumbH) : 0)
  const vTrackX = w - scrollbarGap - trackWidth
  const hTrackY = h - scrollbarGap - trackWidth
  const thumbW =
    rangeX > 0
      ? Math.max(16, contentW * (contentW / (contentW + rangeX)))
      : contentW
  const thumbX =
    padLeft + (rangeX > 0 ? (scrollX / rangeX) * Math.max(0, contentW - thumbW) : 0)
  const hoverStyle = normalizeHBoxScrollStateStyle(wc.hoverStyle)
  const activeStyle = normalizeHBoxScrollStateStyle(wc.activeStyle)
  const resolveAxisStyle = (axis: 'h' | 'v') =>
    activeAxis === axis ? activeStyle : hoverAxis === axis ? hoverStyle : {}
  const baseTrackColor = 'rgba(148,163,184,0.18)'
  const resolveBarMetrics = (axis: 'h' | 'v') => {
    const state = resolveAxisStyle(axis)
    const stateBarWidth = Math.max(1, state.width ?? barWidth)
    return {
      trackColor: baseTrackColor,
      barColor: state.color || scrollbarColor,
      barWidth: stateBarWidth,
      cornerRadius: stateBarWidth / 2,
      trackCornerRadius: trackWidth / 2,
    }
  }
  const vBar = resolveBarMetrics('v')
  const hBar = resolveBarMetrics('h')
  const cr = node.cornerRadius ?? 0
  const backgroundSource = isGradientPaint(node.fill)
    ? node.fill
    : effectiveFill || node.fill || 'rgba(181,208,255,0.15)'
  const backgroundProps = paintToKonvaProps(backgroundSource, 0, 0, w, h, '#ffffff')

  return (
    <Group
      {...commonProps}
      onMouseEnter={(e) => {
        setHovered(true)
        callCommon('onMouseEnter', e)
      }}
      onMouseLeave={(e) => {
        setHovered(false)
        dragRef.current = null
        setDragging(false)
        callCommon('onMouseLeave', e)
      }}
      onMouseDown={(e) => {
        callCommon('onMouseDown', e)
        if (mode === 'preview' && pannable && (rangeX > 0 || rangeY > 0)) {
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
        setScrollX(clamp(start.scrollX - dx, 0, rangeX))
        setScrollY(clamp(start.scrollY - dy, 0, rangeY))
      }}
      onMouseUp={(e) => {
        callCommon('onMouseUp', e)
        dragRef.current = null
        setDragging(false)
      }}
      onWheel={(e) => {
        if (mode !== 'preview' || !pannable) return
        const deltaX = e.evt.deltaX || 0
        const deltaY = e.evt.deltaY || 0
        if (rangeX > 0 && (deltaX || deltaY) && !e.evt.shiftKey) {
          setScrollX((prev) => clamp(prev + ((deltaX || deltaY) / scale) * scrollSpeed, 0, rangeX))
          e.evt.preventDefault()
          e.cancelBubble = true
        } else if (rangeY > 0 && deltaY) {
          setScrollY((prev) => clamp(prev + (deltaY / scale) * scrollSpeed, 0, rangeY))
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
        <Rect
          x={frameX}
          y={frameY}
          width={frameW}
          height={frameH}
          cornerRadius={2}
          fill="rgba(0,108,255,0.15)"
          stroke="rgba(0,106,255,0.48)"
          strokeWidth={1}
          listening={false}
        />
        {Array.from({ length: slots }).map((_, index) => (
          <Rect
            key={index}
            x={innerX + rowAlignX + mLeft + index * stepX - scrollX}
            y={innerY + alignY + mTop - (fixedVAlign ? 0 : scrollY)}
            width={slotW}
            height={slotH}
            cornerRadius={2}
            fill="rgba(0,108,255,0.2)"
            stroke="rgba(0,106,255,0.48)"
            strokeWidth={1}
            listening={mode === 'preview'}
            onClick={(e) => {
              if (mode !== 'preview') return
              callCommon('onClick', e)
              runNodeComponentEvent(
                node,
                { kind: 'clickData', type: 'clickData', index, data: { index } },
                { width: w, height: h, id: node.id, name: node.name, type: node.type },
              )
            }}
          />
        ))}
      </Group>
      {showVBar ? (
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
          <Rect
            x={vTrackX}
            y={padTop}
            width={trackWidth}
            height={viewportTrackH}
            cornerRadius={vBar.trackCornerRadius}
            fill={vBar.trackColor}
            listening
          />
          <Rect
            x={vTrackX + (trackWidth - vBar.barWidth) / 2}
            y={thumbY}
            width={vBar.barWidth}
            height={thumbH}
            cornerRadius={vBar.cornerRadius}
            fill={vBar.barColor}
            listening
          />
        </Group>
      ) : null}
      {showHBar ? (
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
          <Rect
            x={padLeft}
            y={hTrackY}
            width={contentW}
            height={trackWidth}
            cornerRadius={hBar.trackCornerRadius}
            fill={hBar.trackColor}
            listening
          />
          <Rect
            x={thumbX}
            y={hTrackY + (trackWidth - hBar.barWidth) / 2}
            width={thumbW}
            height={hBar.barWidth}
            cornerRadius={hBar.cornerRadius}
            fill={hBar.barColor}
            listening
          />
        </Group>
      ) : null}
    </Group>
  )
}

export const hBoxWidget: WidgetDefinition = {
  type: 'h-box',
  label: '横向布局',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 140 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="5" width="6" height="18" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /><rect x="11" y="5" width="6" height="18" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /><rect x="19" y="5" width="6" height="18" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <HBoxCanvas {...ctx} />,
}
