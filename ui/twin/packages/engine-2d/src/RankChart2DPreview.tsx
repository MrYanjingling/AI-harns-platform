import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { drawRankChart, findRankRowAt, resolveRankChartLayout, type RankRowLayout } from './rankChartDraw'
import { useRankChartAnimation } from './rankChartAnimation'
import { resolveRankChartConfig } from './rankChartStyle'
import { useRankChartImages } from './useRankChartImages'

export function RankChart2DPreview({ node, scale = 1, onEvent }: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = useRankChartImages(node)
  const config = useMemo(() => resolveRankChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const initFiredRef = useRef<string | null>(null)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    runNodeComponentEvent(node, body, view); onEvent?.(trigger, body)
  }
  const { animatedRows, snapshotIndex } = useRankChartAnimation(node, config, dispatch)
  const layout = useMemo(() => resolveRankChartLayout(node, config, snapshotIndex, animatedRows ?? undefined), [node, config, snapshotIndex, animatedRows])
  const [hovered, setHovered] = useState<RankRowLayout | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null)
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const cw = Math.max(1, Math.round(node.width * S)), ch = Math.max(1, Math.round(node.height * S))
    canvas.width = Math.round(cw * ratio); canvas.height = Math.round(ch * ratio)
    const ctx = canvas.getContext('2d'); if (!ctx) return
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.save(); ctx.scale(S, S); ctx.clearRect(0, 0, node.width, node.height)
    drawRankChart(ctx, node, layout, config, images); ctx.restore()
  }, [node, layout, config, images, S])
  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', trigger: 'init', snapshot: layout.snapshot?.name ?? '', data: layout.rows.map((r) => ({ ...r.item })) }
    runNodeComponentEvent(node, payload, view); onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])
  const rowPayload = (row: RankRowLayout) => ({
    data: row.item, raw: row.item, item: row.item, index: row.index, rank: layout.rows.indexOf(row),
    key: row.item.key, name: row.item.label, label: row.item.label, value: row.item.num, num: row.item.num,
    seriesName: row.item.seriesName, snapshot: layout.snapshot?.name ?? '', color: row.color,
  })
  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S, y = (event.clientY - rect.top) / S
    const row = findRankRowAt(layout, x, y)
    if (row?.item.key !== hovered?.item.key) {
      if (hovered) dispatch('leaveItem', rowPayload(hovered))
      if (row) dispatch('enterItem', rowPayload(row))
    }
    setHovered(row)
    if (row) setTooltip({ x, y, text: `${row.item.label}: ${row.item.num}` })
    else setTooltip(null)
  }
  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S, y = (event.clientY - rect.top) / S
    const row = findRankRowAt(layout, x, y)
    if (!row) return
    const payload = rowPayload(row)
    dispatch('clickSeries', payload)
    dispatch('clickItem', payload)
    dispatch('clickData', payload)
  }
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={() => { if (hovered) dispatch('leaveItem', rowPayload(hovered)); setHovered(null); setTooltip(null) }}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor: hovered ? 'pointer' : 'default' }}
      />
      {tooltip ? <div style={{ position: 'absolute', left: tooltip.x * S + 10, top: tooltip.y * S + 10, zIndex: 20, pointerEvents: 'none', padding: '4px 8px', borderRadius: 4, background: 'rgba(0,85,204,0.7)', color: 'rgb(232,242,255)', fontSize: 12 * S, whiteSpace: 'pre-wrap' }}>{tooltip.text}</div> : null}
    </div>
  )
}
