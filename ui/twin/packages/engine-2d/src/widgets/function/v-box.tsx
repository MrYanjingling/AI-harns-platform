import { useEffect, useRef, useState } from 'react'
import { Group, Rect } from 'react-konva'

import { runNodeComponentEvent } from '../../component-event'
import { isGradientPaint } from '../../GradientColorPicker'
import { normalizeHBoxScrollStateStyle } from '../../hBoxStyle'
import { normalizeVBoxAutoScrollStyle, normalizeVBoxSpacing } from '../../vBoxStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const VBOX_SLOTS = 2

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function VBoxCanvas(ctx: WidgetCanvasContext) {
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
  const slots = Math.max(1, Math.min(12, Math.round(Number(wc.gridRows ?? VBOX_SLOTS))))
  const gap = Math.max(0, Number(wc.gap ?? 8))
  const contentW = Math.max(16, w - padLeft - padRight)
  const contentH = Math.max(16, h - padTop - padBottom)
  const horizontalMargins = mLeft + mRight
  const verticalMargins = mTop + mBottom
  const frameW = Math.max(24, contentW * 0.541)
  const frameH = Math.max(20, contentH * 0.561)
  const frameX = padLeft + (contentW - frameW) / 2
  const frameY = padTop + (contentH - frameH) / 2
  const framePadX = frameW * 0.168
  const framePadY = frameH * 0.151
  const innerX = frameX + framePadX
  const innerY = frameY + framePadY
  const innerW = Math.max(8, frameW - framePadX * 2)
  const innerH = Math.max(8, frameH - framePadY * 2)
  const widthFull = Boolean(wc.layoutWidthFull)
  const heightFull = Boolean(wc.layoutHeightFull)
  const rawSlotW = widthFull
    ? frameW - horizontalMargins
    : Math.max(12, innerW * 0.96 - horizontalMargins)
  const slotW = Math.max(12, rawSlotW)
  const slotH = heightFull
    ? Math.max(12, frameH - verticalMargins)
    : Math.max(12, ((innerH - gap * Math.max(0, slots - 1)) / slots) * 0.94 - verticalMargins)
  const stepH = slotH + verticalMargins + gap
  const totalStackH = slots * (slotH + verticalMargins) + gap * Math.max(0, slots - 1)
  const overflowY = Math.max(0, totalStackH - innerH)
  const overflowX = Math.max(0, slotW + horizontalMargins - innerW)
  const alignY =
    totalStackH <= innerH + 0.01
      ? (wc.layoutVAlign ?? 'top') === 'middle'
        ? (innerH - totalStackH) / 2
        : (wc.layoutVAlign ?? 'top') === 'bottom'
          ? innerH - totalStackH
          : 0
      : 0
  const layoutAlign = wc.layoutAlign ?? 'left'
  const fixedAlign = layoutAlign.endsWith('-fixed')
  const slotBaseX =
    layoutAlign === 'left'
      ? innerX + mLeft
      : layoutAlign === 'center'
        ? innerX + (innerW - slotW) / 2
        : layoutAlign === 'right'
          ? innerX + innerW - slotW - mRight
          : layoutAlign === 'left-fixed'
            ? mLeft
            : layoutAlign === 'center-fixed'
              ? (w - slotW) / 2
              : layoutAlign === 'right-fixed'
                ? w - slotW - mRight
                : innerX + mLeft

  useEffect(() => {
    setScrollX((prev) => clamp(prev, 0, overflowX))
    setScrollY((prev) => clamp(prev, 0, overflowY))
  }, [overflowX, overflowY])

  useEffect(() => {
    const direction = auto.direction
    const overflow = direction === 'v' ? overflowY : direction === 'h' ? overflowX : 0
    if (!direction || overflow <= 0 || (auto.pauseWhenHover && hovered)) return
    const setter = direction === 'h' ? setScrollX : setScrollY
    const state = { walkAccum: 0, pauseUntil: 0, back: false }
    const speed = Math.max(0, Number(wc.scrollSpeed ?? 1))
    const timer = window.setInterval(() => {
      const now = Date.now()
      if (now < state.pauseUntil) return
      setter((prev) => {
        const step = auto.step * speed
        if (step <= 0) return prev
        if (auto.animationType === 'pingpong') {
          let next = prev + (state.back ? -step : step)
          if (next >= overflow) {
            next = overflow
            state.back = true
          } else if (next <= 0) {
            next = 0
            state.back = false
          }
          return clamp(next, 0, overflow)
        }
        if (auto.animationType === 'walk-stop') {
          state.walkAccum += step
          const next = prev + step
          if (next >= overflow) {
            state.walkAccum = 0
            return 0
          }
          if (state.walkAccum >= auto.walkDistance) {
            state.walkAccum = 0
            state.pauseUntil = Date.now() + auto.pauseDuration
          }
          return clamp(next, 0, overflow)
        }
        const next = prev + step
        return next >= overflow ? 0 : clamp(next, 0, overflow)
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
    wc.scrollSpeed,
    overflowX,
    overflowY,
  ])

  const callCommon = (key: string, event: unknown) => {
    const fn = commonProps[key]
    if (typeof fn === 'function') (fn as (arg: unknown) => void)(event)
  }
  const pannable = Boolean(wc.pannable)
  const scrollSpeed = Math.max(0, Number(wc.scrollSpeed ?? 1))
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
  const showVBar = overflowY > 0.5 && showBars
  const showHBar = overflowX > 0.5 && showBars
  const viewportTrackH = Math.max(0, h - padTop - padBottom)
  const thumbH =
    overflowY > 0
      ? Math.max(16, viewportTrackH * (contentH / (contentH + overflowY)))
      : viewportTrackH
  const thumbY =
    padTop + (overflowY > 0 ? (scrollY / overflowY) * Math.max(0, viewportTrackH - thumbH) : 0)
  const vTrackX = w - scrollbarGap - trackWidth
  const hTrackY = h - scrollbarGap - trackWidth
  const thumbW =
    overflowX > 0
      ? Math.max(16, contentW * (contentW / (contentW + overflowX)))
      : contentW
  const thumbX =
    padLeft + (overflowX > 0 ? (scrollX / overflowX) * Math.max(0, contentW - thumbW) : 0)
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
    : effectiveFill || node.fill || '#ffffff'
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
        dragRef.current = null
        setDragging(false)
      }}
      onWheel={(e) => {
        if (mode !== 'preview' || !pannable) return
        const deltaX = e.evt.deltaX || 0
        const deltaY = e.evt.deltaY || 0
        const horizontal = e.evt.shiftKey ? deltaY || deltaX : deltaX
        if (overflowX > 0 && horizontal) {
          setScrollX((prev) => clamp(prev + (horizontal / scale) * scrollSpeed, 0, overflowX))
          e.evt.preventDefault()
          e.cancelBubble = true
        }
        if (overflowY > 0 && deltaY && !e.evt.shiftKey) {
          setScrollY((prev) => clamp(prev + (deltaY / scale) * scrollSpeed, 0, overflowY))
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
            x={slotBaseX + (fixedAlign ? 0 : -scrollX)}
            y={innerY + alignY + mTop + index * stepH - scrollY}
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

export const vBoxWidget: WidgetDefinition = {
  type: 'v-box',
  label: '纵向布局',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 180, height: 280 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="5" y="3" width="18" height="6" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /><rect x="5" y="11" width="18" height="6" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /><rect x="5" y="19" width="18" height="6" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <VBoxCanvas {...ctx} />,
}
