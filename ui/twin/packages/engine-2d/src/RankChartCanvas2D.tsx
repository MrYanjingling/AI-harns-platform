import { Group, Rect, Shape } from 'react-konva'
import type Konva from 'konva'
import { useMemo, useRef } from 'react'

import { applyChartThemeClass } from './chartCommon'
import { runNodeComponentEvent } from './component-event'
import { drawRankChart, findRankRowAt, resolveRankChartLayout, type RankRowLayout } from './rankChartDraw'
import { useRankChartAnimation } from './rankChartAnimation'
import { resolveRankChartConfig } from './rankChartStyle'
import { useRankChartImages } from './useRankChartImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function RankChartCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps, mode } = ctx
  const images = useRankChartImages(node)
  const config = useMemo(() => resolveRankChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    runNodeComponentEvent(node, body, view)
    ctx.onNodeEvent?.(node.id, trigger as any, body)
  }
  const { animatedRows, snapshotIndex } = useRankChartAnimation(node, config, dispatch)
  const layout = useMemo(() => resolveRankChartLayout(node, config, snapshotIndex, animatedRows ?? undefined), [node, config, snapshotIndex, animatedRows])
  const hoveredKeyRef = useRef<string | null>(null)
  const pointFromEvent = (event: Konva.KonvaEventObject<MouseEvent>): { x: number; y: number } | null => {
    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()
    if (!pointer || !event.target) return null
    const transform = event.target.getAbsoluteTransform().copy()
    transform.invert()
    const local = transform.point(pointer)
    return { x: local.x, y: local.y }
  }
  const rowPayload = (row: RankRowLayout) => ({
    data: row.item, raw: row.item, item: row.item, index: row.index, rank: layout.rows.indexOf(row),
    key: row.item.key, name: row.item.label, label: row.item.label, value: row.item.num, num: row.item.num,
    seriesName: row.item.seriesName, snapshot: layout.snapshot?.name ?? '', color: row.color,
  })
  const hoveredRow = () => layout.rows.find((row) => row.item.key === hoveredKeyRef.current) ?? null
  const handleMove = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const point = pointFromEvent(event)
    if (!point) return
    const row = findRankRowAt(layout, point.x, point.y)
    const nextKey = row?.item.key ?? null
    if (nextKey !== hoveredKeyRef.current) {
      const prev = hoveredRow()
      if (prev) dispatch('leaveItem', rowPayload(prev))
      if (row) dispatch('enterItem', rowPayload(row))
      hoveredKeyRef.current = nextKey
    }
  }
  const handleLeave = () => {
    const prev = hoveredRow()
    if (prev) dispatch('leaveItem', rowPayload(prev))
    hoveredKeyRef.current = null
  }
  const handleClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode === 'preview') {
      const point = pointFromEvent(event)
      if (point) {
        const row = findRankRowAt(layout, point.x, point.y)
        if (row) {
          const payload = rowPayload(row)
          dispatch('clickSeries', payload)
          dispatch('clickItem', payload)
          dispatch('clickData', payload)
        }
      }
    }
    const handler = commonProps.onClick as ((evt: unknown) => void) | undefined
    if (handler) handler(event)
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
        onClick={handleClick}
      />
      <Shape
        x={0} y={0} width={w} height={h} listening={false}
        sceneFunc={(shapeCtx) => {
          const g = rawCtx(shapeCtx)
          g.save(); applyChartThemeClass(g.canvas, config.themeClass); g.clearRect(0, 0, w, h)
          drawRankChart(g, node, layout, config, images)
          g.restore()
        }}
      />
    </Group>
  )
}
export function RankChartCanvas2D(ctx: WidgetCanvasContext) { return <RankChartCanvas ctx={ctx} /> }
