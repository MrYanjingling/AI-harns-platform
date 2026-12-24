import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type WheelEvent as ReactWheelEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { callListFunction } from './listStyle'
import {
  clampFunnelLegendScroll,
  drawFunnelChart,
  formatFunnelTooltip,
  hitTestFunnel,
  hitTestFunnelLegend,
  pointInFunnelLegendBox,
  resolveFunnelLayout,
  type FunnelLayoutItem,
  type FunnelLegendItemLayout,
} from './funnelDraw'
import { resolveFunnelConfig } from './funnelStyle'
import { applyLiquidEasing } from './liquidStyle'
import { useFunnelImages } from './useFunnelImages'

interface FunnelTooltipState {
  x: number
  y: number
  text: string
  width?: number
  height?: number
  attrText?: string
  image?: string
}

function resolveSize(raw: unknown): { width?: number; height?: number } {
  if (Array.isArray(raw) && raw.length >= 2) {
    const width = Number(raw[0])
    const height = Number(raw[1])
    return {
      width: Number.isFinite(width) && width > 0 ? width : undefined,
      height: Number.isFinite(height) && height > 0 ? height : undefined,
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as { width?: unknown; height?: unknown }
    const width = Number(rec.width)
    const height = Number(rec.height)
    return {
      width: Number.isFinite(width) && width > 0 ? width : undefined,
      height: Number.isFinite(height) && height > 0 ? height : undefined,
    }
  }
  return {}
}

function formatAttrText(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (Array.isArray(item)) return item.length >= 2 ? `${String(item[0])}: ${String(item[1])}` : String(item[0] ?? '')
        if (item && typeof item === 'object') return JSON.stringify(item)
        return String(item ?? '')
      })
      .filter(Boolean)
      .join('\n')
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key}: ${typeof item === 'object' ? JSON.stringify(item) : String(item ?? '')}`)
      .join('\n')
  }
  return ''
}

export function Funnel2DPreview({
  node,
  scale = 1,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const hoveredKeyRef = useRef<string | null>(null)
  const hoveredLegendRef = useRef<number | null>(null)
  const legendBoxHoverRef = useRef(false)
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    velocityX: 0,
    velocityY: 0,
    moved: false,
  })
  const suppressClickRef = useRef(false)
  const momentumRafRef = useRef<number | null>(null)
  const initFiredRef = useRef<string | null>(null)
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
  const layoutRef = useRef(layout)
  layoutRef.current = layout
  const [legendBoxHover, setLegendBoxHover] = useState(false)
  const [scrollbarPressed, setScrollbarPressed] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [tooltip, setTooltip] = useState<FunnelTooltipState | null>(null)
  const [progress, setProgress] = useState(1)
  const dataKey = useMemo(
    () => JSON.stringify({
      w: node.width,
      h: node.height,
      items: node.chartData?.funnelItems ?? node.chartData?.pieItems ?? [],
      config: {
        colors: config.colors,
        padding: config.padding,
        min: config.min,
        max: config.max,
        gap: config.gap,
        funnelAlign: config.funnelAlign,
        labelStyle: config.labelStyle,
        labelLineStyle: config.labelLineStyle,
        funnelStyle: config.funnelStyle,
        legendStyle: config.legendStyle,
      },
    }),
    [node.width, node.height, node.chartData?.funnelItems, node.chartData?.pieItems, config],
  )

  useEffect(() => {
    hoveredKeyRef.current = null
    hoveredLegendRef.current = null
    legendBoxHoverRef.current = false
    dragRef.current.active = false
    suppressClickRef.current = false
    if (momentumRafRef.current !== null) {
      cancelAnimationFrame(momentumRafRef.current)
      momentumRafRef.current = null
    }
    setHoveredKey(null)
    setHoveredLegendIndex(null)
    setHiddenLegendIndices([])
    setLegendScroll({ x: 0, y: 0 })
    setLegendBoxHover(false)
    setScrollbarPressed(false)
    setDragging(false)
    setTooltip(null)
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
      const clamped = clampFunnelLegendScroll(layoutRef.current, raw.x, raw.y)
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

  useEffect(() => {
    const tr = config.transition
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
  }, [dataKey, config.transition])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      trigger: 'init',
      data: layout.items.map((item) => item.data),
    }
    runNodeComponentEvent(node, payload, view)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const cw = Math.max(1, Math.round(node.width * S))
    const ch = Math.max(1, Math.round(node.height * S))
    canvas.width = Math.round(cw * ratio)
    canvas.height = Math.round(ch * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.save()
    ctx.scale(S, S)
    ctx.clearRect(0, 0, node.width, node.height)
    drawFunnelChart(ctx, node, layout, config, images, {
      progress: config.transition.enabled ? progress : 1,
      hoveredLegendIndex,
      hiddenLegendIndices,
      legendScrollX: legendScroll.x,
      legendScrollY: legendScroll.y,
      scrollbarHover: legendBoxHover,
      scrollbarPressed,
    })
    ctx.restore()
  }, [node, layout, config, images, progress, hoveredLegendIndex, hiddenLegendIndices, legendScroll, legendBoxHover, scrollbarPressed, S])

  const dispatch = (trigger: string, item: FunnelLayoutItem, nativeEvent?: Event | null) => {
    const body: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      data: item.data,
      raw: item.data,
      item: item.data,
      index: item.dataIndex,
      dataIndex: item.dataIndex,
      rank: layout.items.indexOf(item),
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
    runNodeComponentEvent(node, body, view)
    onEvent?.(trigger, body)
  }

  const dispatchLegend = (legendItem: FunnelLegendItemLayout, nativeEvent?: Event | null) => {
    const legend = config.legendStyle
    const code = String(legend.handleEvent || '').trim()
    if (code) {
      callListFunction(code, ['event', 'data', 'view'], [
        {
          kind: 'clickData',
          data: legendItem.data,
          name: legendItem.name,
          value: Number(legendItem.data.value ?? 0),
          percent: 0,
          nativeEvent,
        },
        legendItem.data,
        view,
      ])
    }
    onEvent?.('clickLegend', {
      kind: 'clickLegend',
      data: legendItem.data,
      index: legendItem.index,
      name: legendItem.name,
      visible: legendItem.visible,
    })
  }

  const localPoint = (event: { currentTarget: HTMLCanvasElement; clientX: number; clientY: number }) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) / S,
      y: (event.clientY - rect.top) / S,
    }
  }

  const applyLegendScroll = (x: number, y: number) => {
    const next = clampFunnelLegendScroll(layoutRef.current, x, y)
    const current = legendScrollRef.current
    if (next.x === current.x && next.y === current.y) return
    legendScrollRef.current = next
    setLegendScroll(next)
  }

  const stopMomentum = () => {
    if (momentumRafRef.current !== null) {
      cancelAnimationFrame(momentumRafRef.current)
      momentumRafRef.current = null
    }
  }

  const finishDrag = (nativeEvent?: Event | null) => {
    const drag = dragRef.current
    if (!drag.active) return
    drag.active = false
    const sb = (config.legendStyle.scrollbarStyle ?? {}) as Record<string, any>
    setDragging(false)
    setScrollbarPressed(false)
    if (drag.moved && sb.momentumScroll !== false) {
      let vx = drag.velocityX
      let vy = drag.velocityY
      const decay = () => {
        const current = legendScrollRef.current
        applyLegendScroll(current.x - vx, current.y - vy)
        vx *= 0.9
        vy *= 0.9
        if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
          momentumRafRef.current = requestAnimationFrame(decay)
        } else {
          momentumRafRef.current = null
        }
      }
      if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
        stopMomentum()
        momentumRafRef.current = requestAnimationFrame(decay)
      }
    }
    if (nativeEvent) nativeEvent.stopPropagation?.()
  }

  const buildTooltip = (item: FunnelLayoutItem, x: number, y: number): FunnelTooltipState | null => {
    if (!config.toolTipEnabled) return null
    const text = formatFunnelTooltip(item, config, node, view)
    if (!text.trim()) return null
    const info = {
      name: item.name,
      text: item.name,
      value: item.value,
      data: item.data,
      percent: item.percent,
      toolTip: text,
      label: text,
    }
    let size: { width?: number; height?: number } = {}
    if (config.getToolTipSize.trim()) {
      const raw = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [info, item.data, view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (config.getToolTipAttr.trim()) {
      const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [{ ...info, value: item.value }, item.data, view])
      attrText = formatAttrText(attr)
    }
    return { x, y, text, ...size, attrText, image: config.toolTipImage.trim() || undefined }
  }

  const buildLegendTooltip = (item: FunnelLegendItemLayout, x: number, y: number): FunnelTooltipState | null => {
    const legend = config.legendStyle
    if (!legend.toolTipEnabled) return null
    const text = item.label || item.name
    if (!text.trim()) return null
    const info = {
      name: item.name,
      text,
      value: Number(item.data.value ?? 0),
      data: item.data,
      label: text,
      toolTip: text,
    }
    let size: { width?: number; height?: number } = {}
    if (String(legend.getToolTipSize || '').trim()) {
      const raw = callListFunction(String(legend.getToolTipSize), ['info', 'data', 'view'], [info, item.data, view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (String(legend.getToolTipAttr || '').trim()) {
      const attr = callListFunction(String(legend.getToolTipAttr), ['info', 'data', 'view'], [info, item.data, view])
      attrText = formatAttrText(attr)
    }
    return { x, y, text, ...size, attrText, image: String(legend.toolTipImage || '').trim() || undefined }
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = localPoint(event)
    const currentLayout = layoutRef.current
    const inLegendBox = pointInFunnelLegendBox(currentLayout, point.x, point.y)
    if (legendBoxHoverRef.current !== inLegendBox) {
      legendBoxHoverRef.current = inLegendBox
      setLegendBoxHover(inLegendBox)
    }
    const drag = dragRef.current
    if (drag.active) {
      const dx = point.x - drag.startX
      const dy = point.y - drag.startY
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const dt = Math.max(1, now - drag.lastTime)
      drag.velocityX = ((point.x - drag.lastX) / dt) * 16
      drag.velocityY = ((point.y - drag.lastY) / dt) * 16
      drag.lastX = point.x
      drag.lastY = point.y
      drag.lastTime = now
      applyLegendScroll(drag.originX - dx, drag.originY - dy)
      setTooltip(null)
      return
    }
    const scroll = legendScrollRef.current
    const legendItem = hitTestFunnelLegend(currentLayout, point.x, point.y, scroll)
    const funnelItem = legendItem ? null : hitTestFunnel(currentLayout, point.x, point.y, hiddenLegendIndices)
    const nextLegend = legendItem?.index ?? null
    if (nextLegend !== hoveredLegendRef.current) {
      hoveredLegendRef.current = nextLegend
      setHoveredLegendIndex(nextLegend)
    }
    const nextKey = funnelItem ? `${funnelItem.dataIndex}` : null
    if (nextKey !== hoveredKeyRef.current) {
      const prevKey = hoveredKeyRef.current
      if (prevKey) {
        const prev = currentLayout.items.find((item) => `${item.dataIndex}` === prevKey)
        if (prev) dispatch('leaveData', prev, event.nativeEvent)
      }
      if (funnelItem) dispatch('enterData', funnelItem, event.nativeEvent)
      hoveredKeyRef.current = nextKey
      setHoveredKey(nextKey)
    }
    if (legendItem) setTooltip(buildLegendTooltip(legendItem, point.x, point.y))
    else if (funnelItem) setTooltip(buildTooltip(funnelItem, point.x, point.y))
    else setTooltip(null)
  }

  const handleMouseDown = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = localPoint(event)
    const currentLayout = layoutRef.current
    if (!pointInFunnelLegendBox(currentLayout, point.x, point.y)) return
    const sb = (config.legendStyle.scrollbarStyle ?? {}) as Record<string, any>
    if (sb.stopPropagation) event.stopPropagation()
    if (sb.pannable === false) return
    stopMomentum()
    const current = legendScrollRef.current
    dragRef.current = {
      active: true,
      startX: point.x,
      startY: point.y,
      originX: current.x,
      originY: current.y,
      lastX: point.x,
      lastY: point.y,
      lastTime: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      velocityX: 0,
      velocityY: 0,
      moved: false,
    }
    suppressClickRef.current = false
    setDragging(true)
    setScrollbarPressed(true)
  }

  const handleMouseUp = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return
    suppressClickRef.current = dragRef.current.moved
    finishDrag(event.nativeEvent)
  }

  const handleWheel = (event: ReactWheelEvent<HTMLCanvasElement>) => {
    const point = localPoint(event)
    const currentLayout = layoutRef.current
    if (!pointInFunnelLegendBox(currentLayout, point.x, point.y)) return
    const sb = (config.legendStyle.scrollbarStyle ?? {}) as Record<string, any>
    if (sb.scrollable === false) return
    const speed = Math.max(0.1, Number(sb.scrollSpeed) || 1)
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? event.currentTarget.clientHeight : 1
    const dx = event.deltaX * unit
    const dy = event.deltaY * unit
    const current = legendScrollRef.current
    let nextX = current.x
    let nextY = current.y
    if (currentLayout.legend.overflowY && (Math.abs(dy) >= Math.abs(dx) || !currentLayout.legend.overflowX)) {
      nextY += dy * speed
    } else if (currentLayout.legend.overflowX) {
      nextX += (event.shiftKey && Math.abs(dy) > 0 ? dy : dx) * speed
    }
    if (nextX !== current.x || nextY !== current.y) {
      event.preventDefault()
      applyLegendScroll(nextX, nextY)
      setTooltip(null)
    }
    if (sb.stopPropagation) event.stopPropagation()
  }

  const handleLeave = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      suppressClickRef.current = dragRef.current.moved
      finishDrag(event.nativeEvent)
    }
    legendBoxHoverRef.current = false
    setLegendBoxHover(false)
    const prevKey = hoveredKeyRef.current
    if (prevKey) {
      const prev = layout.items.find((item) => `${item.dataIndex}` === prevKey)
      if (prev) dispatch('leaveData', prev, event.nativeEvent)
    }
    hoveredKeyRef.current = null
    hoveredLegendRef.current = null
    setHoveredKey(null)
    setHoveredLegendIndex(null)
    setTooltip(null)
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    const point = localPoint(event)
    const scroll = legendScrollRef.current
    const legendItem = hitTestFunnelLegend(layout, point.x, point.y, scroll)
    if (legendItem) {
      if (config.legendStyle.visibleToggleEnabled) {
        setHiddenLegendIndices((prev) => (
          prev.includes(legendItem.index) ? prev.filter((x) => x !== legendItem.index) : [...prev, legendItem.index]
        ))
      }
      dispatchLegend(legendItem, event.nativeEvent)
      return
    }
    const item = hitTestFunnel(layout, point.x, point.y, hiddenLegendIndices)
    if (!item) return
    dispatch('clickData', item, event.nativeEvent)
  }

  const tooltipImage = tooltip?.image
    ? images[tooltip.image]?.src ??
      (/^(https?:|data:|blob:|\/|\.\/)/i.test(tooltip.image) ? tooltip.image : undefined)
    : undefined
  const legendPannable = (config.legendStyle.scrollbarStyle as Record<string, any> | undefined)?.pannable !== false
  const cursor = dragging
    ? 'grabbing'
    : hoveredLegendIndex !== null || hoveredKey
      ? 'pointer'
      : legendBoxHover && legendPannable
        ? 'grab'
        : 'default'
  const themeClass = [config.themeClass, String(config.legendStyle.themeClass || '')].filter(Boolean).join(' ')

  return (
    <div
      className={themeClass || undefined}
      data-theme-class={themeClass || undefined}
      style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}
    >
      <canvas
        ref={canvasRef}
        className={themeClass || undefined}
        data-theme-class={themeClass || undefined}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor }}
      />
      {tooltip ? (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x * S + 10,
            top: tooltip.y * S + 10,
            zIndex: 20,
            maxWidth: 240,
            width: tooltip.width ? tooltip.width * S : undefined,
            height: tooltip.height ? tooltip.height * S : undefined,
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(0,7,38,0.9)',
            color: '#ffffff',
            fontSize: 12 * S,
            pointerEvents: 'none',
            whiteSpace: 'pre-wrap',
          }}
        >
          {tooltipImage ? (
            <img src={tooltipImage} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} />
          ) : null}
          {tooltip.text}
          {tooltip.attrText ? <div style={{ marginTop: 2, opacity: 0.85 }}>{tooltip.attrText}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
