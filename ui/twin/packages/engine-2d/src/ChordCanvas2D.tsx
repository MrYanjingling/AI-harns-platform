import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Rect, Shape } from 'react-konva'

import { applyChartThemeClass } from './chartCommon'
import {
  drawChordChart,
  hitTestChord,
  resolveChordLayout,
  type ChordAnyHit,
  type ChordEdgeLayout,
} from './chordDraw'
import { resolveChordConfig } from './chordStyle'
import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { useChordImages } from './useChordImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function ChordCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps, mode } = ctx
  const hoveredRef = useRef<ChordAnyHit | null>(null)
  const config = useMemo(() => resolveChordConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(
    () => resolveChordLayout(node, config),
    [node.id, node.width, node.height, node.chartData?.chordNodes, config.links, node.chartData?.categories, config],
  )
  const images = useChordImages(node)
  const view = useMemo(
    () => ({ width: node.width, height: node.height, id: node.id, name: node.name }),
    [node.width, node.height, node.id, node.name],
  )
  const [hovered, setHovered] = useState<ChordAnyHit | null>(null)
  const [progress, setProgress] = useState(1)
  const latestRef = useRef({ node, layout, config, images, view })
  latestRef.current = { node, layout, config, images, view }

  useEffect(() => {
    hoveredRef.current = null
    setHovered(null)
  }, [node.id])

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
  }, [node.id, node.width, node.height, node.chartData?.chordNodes, config.links, node.chartData?.categories, config.linkMerge, config.colors, config.valueOption, config.itemStyle, config.labelStyle, config.lineStyle, config.hoverStyle, config.centerX, config.centerY, config.radius, config.dataWidth, config.startAngle, config.gapAngle, tr])

  const dispatch = (trigger: string, hit: ChordAnyHit, nativeEvent?: Event | null) => {
    const current = latestRef.current
    let body: Record<string, unknown>
    if (hit.type === 'data') {
      const item = hit.node
      body = {
        kind: trigger,
        type: 'data',
        trigger,
        data: item.data,
        raw: item.data,
        item: item.data,
        index: item.dataIndex,
        dataIndex: item.dataIndex,
        seriesIndex: 0,
        seriesName: '',
        name: item.label,
        label: item.label,
        displayName: item.label,
        text: item.label,
        value: item.layout.value,
        ...(nativeEvent ? { nativeEvent } : {}),
      }
    } else {
      const edge: ChordEdgeLayout = hit.edge
      const targetValue = edge.minValue !== undefined ? edge.minValue : edge.value
      body = {
        kind: trigger,
        type: 'edge',
        trigger,
        sourceData: edge.node1.data,
        sourceValue: edge.value,
        sourceName: edge.node1.label,
        targetData: edge.node2.data,
        targetValue,
        targetName: edge.node2.label,
        source: edge.source,
        target: edge.target,
        value: edge.value,
        isMergeEdge: edge.minValue !== undefined,
        index: edge.dataIndex,
        dataIndex: edge.dataIndex,
        seriesIndex: 0,
        ...(nativeEvent ? { nativeEvent } : {}),
      }
    }
    runNodeComponentEvent(current.node, body, current.view)
    ctx.onNodeEvent?.(current.node.id, trigger as any, body)
  }

  const pointFromEvent = (event: Konva.KonvaEventObject<MouseEvent>): { x: number; y: number } | null => {
    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()
    if (!pointer || !event.target) return null
    const transform = event.target.getAbsoluteTransform().copy()
    transform.invert()
    const local = transform.point(pointer)
    return { x: local.x, y: local.y }
  }

  const sameHit = (a: ChordAnyHit | null, b: ChordAnyHit | null) => {
    if (!a || !b) return a === b
    if (a.type !== b.type) return false
    if (a.type === 'data' && b.type === 'data') return a.node === b.node
    if (a.type === 'edge' && b.type === 'edge') return a.edge === b.edge
    return false
  }

  const handleMove = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const current = latestRef.current
    const point = pointFromEvent(event)
    if (!point) return
    const next = hitTestChord(current.layout, point.x, point.y, current.config)
    if (!sameHit(hoveredRef.current, next)) {
      if (hoveredRef.current) dispatch('leaveData', hoveredRef.current, event.evt)
      if (next) dispatch('enterData', next, event.evt)
      hoveredRef.current = next
      setHovered(next)
    }
    const container = event.target.getStage()?.container()
    if (container) container.style.cursor = next ? String(current.config.hoverStyle.cursor || 'pointer') : ''
  }

  const handleLeave = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    if (hoveredRef.current) dispatch('leaveData', hoveredRef.current, event.evt)
    hoveredRef.current = null
    setHovered(null)
    const container = event.target.getStage()?.container()
    if (container) container.style.cursor = ''
  }

  const handleClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const current = latestRef.current
    const point = pointFromEvent(event)
    if (!point) return
    const hit = hitTestChord(current.layout, point.x, point.y, current.config)
    if (!hit) return
    dispatch(hit.type === 'data' ? 'clickData' : 'clickEdge', hit, event.evt)
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="rgba(0,0,0,0.001)"
        listening
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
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
          applyChartThemeClass(g.canvas, config.themeClass)
          g.clearRect(0, 0, w, h)
          drawChordChart(g, node, layout, config, images, {
            progress: config.transition.enabled ? progress : 1,
            hovered,
          })
          g.restore()
        }}
      />
    </Group>
  )
}

export function ChordCanvas2D(ctx: WidgetCanvasContext) {
  return <ChordCanvas ctx={ctx} />
}
