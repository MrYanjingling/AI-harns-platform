import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Rect, Shape } from 'react-konva'

import { applyChartThemeClass } from './chartCommon'
import { runNodeComponentEvent } from './component-event'
import {
  clampFunnelLegendScroll,
  drawFunnelChart,
  hitTestFunnel,
  hitTestFunnelLegend,
  pointInFunnelLegendBox,
  resolveFunnelLayout,
  type FunnelLayoutItem,
} from './funnelDraw'
import { resolveFunnelConfig } from './funnelStyle'
import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { useFunnelImages } from './useFunnelImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function FunnelCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps, mode } = ctx
  const hoveredKeyRef = useRef<string | null>(null)
  const hoveredLegendRef = useRef<number | null>(null)
  const legendBoxHoverRef = useRef(false)
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  })
  const suppressClickRef = useRef(false)
  const config = useMemo(() => resolveFunnelConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const images = useFunnelImages(node)
  const layout = useMemo(
    () => resolveFunnelLayout(node, config, images),
    [node.id, node.width, node.height, node.chartData?.funnelItems, node.chartData?.pieItems, config, images],
  )
  const view = useMemo(
    () => ({ width: node.width, height: node.height, id: node.id, name: node.name }),
    [node.width, node.height, node.id, node.name],
  )
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [hoveredLegendIndex, setHoveredLegendIndex] = useState<number | null>(null)
  const [hiddenLegendIndices, setHiddenLegendIndices] = useState<number[]>([])
  const [legendScroll, setLegendScroll] = useState({ x: 0, y: 0 })
  const legendScrollRef = useRef(legendScroll)
  legendScrollRef.current = legendScroll
  const [legendBoxHover, setLegendBoxHover] = useState(false)
  const [scrollbarPressed, setScrollbarPressed] = useState(false)
  const [progress, setProgress] = useState(1)
  const latestRef = useRef({ node, layout, config, images, view })
  latestRef.current = { node, layout, config, images, view }

  useEffect(() => {
    hoveredKeyRef.current = null
    hoveredLegendRef.current = null
    legendBoxHoverRef.current = false
    dragRef.current.active = false
    suppressClickRef.current = false
    setHoveredKey(null)
    setHoveredLegendIndex(null)
    setHiddenLegendIndices([])
    setLegendScroll({ x: 0, y: 0 })
    setLegendBoxHover(false)
    setScrollbarPressed(false)
  }, [node.id])

  useEffect(() => {
    const next = clampFunnelLegendScroll(layout, legendScrollRef.current.x, legendScrollRef.current.y)
    if (next.x !== legendScrollRef.current.x || next.y !== legendScrollRef.current.y) {
      legendScrollRef.current = next
      setLegendScroll(next)
    }
  }, [layout])

  useEffect(() => {
    const legend = config.legendStyle
    const legendLayout = layout.legend
    const sb = (legend.scrollbarStyle ?? {}) as Record<string, any>
    const auto = (sb.autoScrollStyle ?? {}) as Record<string, any>
    const direction = String(auto.direction || '').trim()
    if (!legendLayout.visible || (direction !== 'h' && direction !== 'v')) return
    const maxScroll = direction === 'v' ? legendLayout.maxScrollY : legendLayout.maxScrollX
    if (maxScroll <= 0) return
    const step = Math.max(0.1, Number(auto.step) || 1) * Math.max(0.1, Number(sb.scrollSpeed) || 1)
    const pauseDuration = Math.max(0, Number(auto.pauseDuration) || 0)
    const animationType = String(auto.animationType || 'loop')
    const pauseWhenHover = auto.pauseWhenHover !== false
    let raf = 0
    let last = typeof performance !== 'undefined' ? performance.now() : Date.now()
    let position = direction === 'v' ? legendScrollRef.current.y : legendScrollRef.current.x
    let forward = true
    let pausedUntil = 0
    const apply = (nextValue: number) => {
      const current = legendScrollRef.current
      const raw = direction === 'v' ? { x: current.x, y: nextValue } : { x: nextValue, y: current.y }
      const clamped = clampFunnelLegendScroll(latestRef.current.layout, raw.x, raw.y)
      const value = direction === 'v' ? clamped.y : clamped.x
      if (value !== nextValue) position = value
      if (clamped.x !== current.x || clamped.y !== current.y) {
        legendScrollRef.current = clamped
        setLegendScroll(clamped)
      }
    }
    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last))
      last = now
      if (now >= pausedUntil) {
        const hoverPaused = pauseWhenHover && (legendBoxHoverRef.current || dragRef.current.active || hoveredLegendRef.current !== null)
        if (!hoverPaused) {
          const delta = (forward ? 1 : -1) * step * (dt / 16)
          let next = position + delta
          if (next >= maxScroll) {
            next = maxScroll
            if (animationType === 'pingpong') forward = false
            else if (animationType === 'walk-stop') {
              forward = false
              pausedUntil = now + pauseDuration
            } else next = 0
          } else if (next <= 0) {
            next = 0
            if (animationType === 'pingpong') forward = true
            else if (animationType === 'walk-stop') {
              forward = true
              pausedUntil = now + pauseDuration
            }
          }
          position = next
          apply(position)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [layout, config.legendStyle])

  const tr = config.transition
  useEffect(() => {
    const duration = Number(tr.duration) || 0
    if (!tr.enabled || duration <= 0) {
      setProgress(1)
      return
    }
    const frames = Number(tr.frames) || 0
    const easing = String(tr.easing || '')
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setProgress(0)
    const tick = (now: number) => {
      const raw = Math.min(1, Math.max(0, (now - start) / duration))
      const quantized = frames > 0 ? Math.min(1, Math.floor(raw * frames) / frames) : raw
      setProgress(Math.max(0, Math.min(1, applyLiquidEasing(easing, quantized))))
      if (raw < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [node.id, node.width, node.height, node.chartData?.funnelItems, node.chartData?.pieItems, config.colors, config.padding, config.min, config.max, config.gap, config.funnelAlign, config.labelStyle, config.labelLineStyle, config.funnelStyle, config.legendStyle, tr])

  const dispatch = (trigger: string, item: FunnelLayoutItem, nativeEvent?: Event | null) => {
    const current = latestRef.current
    const body: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      data: item.data,
      raw: item.data,
      item: item.data,
      index: item.dataIndex,
      dataIndex: item.dataIndex,
      rank: current.layout.items.indexOf(item),
      seriesIndex: 0,
      seriesName: '',
      name: item.name,
      displayName: item.name,
      text: item.name,
      value: item.value,
      percent: item.percent,
      color: item.color,
      tag: item.data.tag,
      ...(nativeEvent ? { nativeEvent } : {}),
    }
    runNodeComponentEvent(current.node, body, current.view)
    ctx.onNodeEvent?.(current.node.id, trigger as any, body)
  }

  const pointFromEvent = <T extends Event>(event: Konva.KonvaEventObject<T>): { x: number; y: number } | null => {
    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()
    if (!pointer || !event.target) return null
    const transform = event.target.getAbsoluteTransform().copy()
    transform.invert()
    const local = transform.point(pointer)
    return { x: local.x, y: local.y }
  }

  const applyLegendScroll = (x: number, y: number) => {
    const next = clampFunnelLegendScroll(latestRef.current.layout, x, y)
    const current = legendScrollRef.current
    if (next.x === current.x && next.y === current.y) return
    legendScrollRef.current = next
    setLegendScroll(next)
  }

  const handleMove = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const point = pointFromEvent(event)
    if (!point) return
    const current = latestRef.current
    const inLegendBox = pointInFunnelLegendBox(current.layout, point.x, point.y)
    if (legendBoxHoverRef.current !== inLegendBox) {
      legendBoxHoverRef.current = inLegendBox
      setLegendBoxHover(inLegendBox)
    }
    const drag = dragRef.current
    if (drag.active) {
      const dx = point.x - drag.startX
      const dy = point.y - drag.startY
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true
      applyLegendScroll(drag.originX - dx, drag.originY - dy)
      return
    }
    const scroll = legendScrollRef.current
    const legendItem = hitTestFunnelLegend(current.layout, point.x, point.y, scroll)
    const funnelItem = legendItem ? null : hitTestFunnel(current.layout, point.x, point.y, hiddenLegendIndices)
    const nextLegend = legendItem?.index ?? null
    if (nextLegend !== hoveredLegendRef.current) {
      hoveredLegendRef.current = nextLegend
      setHoveredLegendIndex(nextLegend)
    }
    const nextKey = funnelItem ? `${funnelItem.dataIndex}` : null
    if (nextKey !== hoveredKeyRef.current) {
      const prevKey = hoveredKeyRef.current
      if (prevKey) {
        const prev = current.layout.items.find((item) => `${item.dataIndex}` === prevKey)
        if (prev) dispatch('leaveData', prev, event.evt)
      }
      if (funnelItem) dispatch('enterData', funnelItem, event.evt)
      hoveredKeyRef.current = nextKey
      setHoveredKey(nextKey)
    }
  }

  const handleMouseDown = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const point = pointFromEvent(event)
    if (!point) return
    const current = latestRef.current
    if (!pointInFunnelLegendBox(current.layout, point.x, point.y)) return
    const sb = (current.config.legendStyle.scrollbarStyle ?? {}) as Record<string, any>
    if (sb.stopPropagation) event.cancelBubble = true
    if (sb.pannable === false) return
    const origin = legendScrollRef.current
    dragRef.current = {
      active: true,
      startX: point.x,
      startY: point.y,
      originX: origin.x,
      originY: origin.y,
      moved: false,
    }
    suppressClickRef.current = false
    setScrollbarPressed(true)
  }

  const handleMouseUp = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (!dragRef.current.active) return
    suppressClickRef.current = dragRef.current.moved
    dragRef.current.active = false
    setScrollbarPressed(false)
    if (dragRef.current.moved && mode !== 'preview') event.cancelBubble = true
  }

  const handleWheel = (event: Konva.KonvaEventObject<WheelEvent>) => {
    if (mode !== 'preview') return
    const point = pointFromEvent(event)
    if (!point) return
    const current = latestRef.current
    if (!pointInFunnelLegendBox(current.layout, point.x, point.y)) return
    const sb = (current.config.legendStyle.scrollbarStyle ?? {}) as Record<string, any>
    if (sb.scrollable === false) return
    const speed = Math.max(0.1, Number(sb.scrollSpeed) || 1)
    const native = event.evt
    const unit = native.deltaMode === 1 ? 16 : native.deltaMode === 2 ? current.node.height : 1
    const dx = native.deltaX * unit
    const dy = native.deltaY * unit
    const origin = legendScrollRef.current
    let nextX = origin.x
    let nextY = origin.y
    if (current.layout.legend.overflowY && (Math.abs(dy) >= Math.abs(dx) || !current.layout.legend.overflowX)) {
      nextY += dy * speed
    } else if (current.layout.legend.overflowX) {
      nextX += (native.shiftKey && Math.abs(dy) > 0 ? dy : dx) * speed
    }
    if (nextX !== origin.x || nextY !== origin.y) {
      native.preventDefault()
      applyLegendScroll(nextX, nextY)
    }
    if (sb.stopPropagation) event.cancelBubble = true
  }

  const handleLeave = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    if (dragRef.current.active) {
      suppressClickRef.current = dragRef.current.moved
      dragRef.current.active = false
      setScrollbarPressed(false)
    }
    legendBoxHoverRef.current = false
    setLegendBoxHover(false)
    const current = latestRef.current
    const prevKey = hoveredKeyRef.current
    if (prevKey) {
      const prev = current.layout.items.find((item) => `${item.dataIndex}` === prevKey)
      if (prev) dispatch('leaveData', prev, event.evt)
    }
    hoveredKeyRef.current = null
    hoveredLegendRef.current = null
    setHoveredKey(null)
    setHoveredLegendIndex(null)
  }

  const handleClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    const current = latestRef.current
    const point = pointFromEvent(event)
    if (!point) return
    const scroll = legendScrollRef.current
    const legendItem = hitTestFunnelLegend(current.layout, point.x, point.y, scroll)
    if (legendItem) {
      if (current.config.legendStyle.visibleToggleEnabled) {
        setHiddenLegendIndices((prev) => (
          prev.includes(legendItem.index) ? prev.filter((x) => x !== legendItem.index) : [...prev, legendItem.index]
        ))
      }
      const code = String(current.config.legendStyle.handleEvent || '').trim()
      if (code) {
        callListFunction(code, ['event', 'data', 'view'], [
          { kind: 'clickData', data: legendItem.data, name: legendItem.name, value: Number(legendItem.data.value ?? 0), percent: 0, nativeEvent: event.evt },
          legendItem.data,
          current.view,
        ])
      }
      return
    }
    const item = hitTestFunnel(current.layout, point.x, point.y, hiddenLegendIndices)
    if (item) dispatch('clickData', item, event.evt)
  }

  const themeClass = [config.themeClass, String(config.legendStyle.themeClass || '')].filter(Boolean).join(' ')
  void hoveredKey

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="rgba(0,0,0,0.001)"
        listening
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onClick={(e) => {
          handleClick(e)
          const handler = commonProps.onClick as ((evt: unknown) => void) | undefined
          if (handler) handler(e)
        }}
      />
      <Shape
        x={0}
        y={0}
        width={w}
        height={h}
        listening={false}
        sceneFunc={(shapeCtx) => {
          const g = rawCtx(shapeCtx)
          g.save()
          applyChartThemeClass(g.canvas, themeClass)
          g.clearRect(0, 0, w, h)
          drawFunnelChart(g, node, layout, config, images, {
            progress: config.transition.enabled ? progress : 1,
            hoveredLegendIndex,
            hiddenLegendIndices,
            legendScrollX: legendScroll.x,
            legendScrollY: legendScroll.y,
            scrollbarHover: legendBoxHover,
            scrollbarPressed,
          })
          g.restore()
        }}
      />
    </Group>
  )
}

export function FunnelCanvas2D(ctx: WidgetCanvasContext) {
  return <FunnelCanvas ctx={ctx} />
}
