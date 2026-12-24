import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { applyLiquidEasing } from './liquidStyle'
import { buildLineChartTooltipModel, LineChartTooltip, type LineTooltipImageMap } from './lineChartTooltip'

import { applyChartThemeClass } from './chartCommon'
import { runNodeComponentEvent } from './component-event'
import { drawButterflyChart, findButterflyBarAt, resolveButterflyChartLayout, type ButterflyBarInfo } from './butterflyChartDraw'
import { resolveButterflyChartConfig } from './butterflyChartStyle'
import { useButterflyChartImages } from './useButterflyChartImages'

export function ButterflyChart2DPreview({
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
  const images = useButterflyChartImages(node)
  const config = useMemo(() => resolveButterflyChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveButterflyChartLayout(node, config), [node, config])
  const [pointerIndex, setPointerIndex] = useState<number | null>(null)
  const [hovered, setHovered] = useState<ButterflyBarInfo | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; model: ReturnType<typeof buildLineChartTooltipModel> } | null>(null)
  const [progress, setProgress] = useState(1)
  const initFiredRef = useRef<string | null>(null)
  const lastHoverKeyRef = useRef('')
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const dataKey = useMemo(() => JSON.stringify({ c: node.chartData?.categories ?? [], s: node.chartData?.series ?? [] }), [node.chartData])
  useEffect(() => {
    const tr = config.transition ?? {}
    if (tr.enabled === false || !(Number(tr.duration) > 0)) { setProgress(1); return }
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const frames = Math.max(0, Number(tr.frames) || 0)
    const easing = String(tr.easing || '')
    setProgress(0)
    const tick = (now: number) => {
      let p = Math.min(1, Math.max(0, (now - start) / Number(tr.duration)))
      if (frames > 0) p = Math.min(1, Math.round(p * frames) / frames)
      setProgress(applyLiquidEasing(easing, p))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [dataKey, config.transition])
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const cw = Math.max(1, Math.round(node.width * S)), ch = Math.max(1, Math.round(node.height * S))
    canvas.width = Math.round(cw * ratio); canvas.height = Math.round(ch * ratio)
    const ctx = canvas.getContext('2d'); if (!ctx) return
    applyChartThemeClass(canvas, config.themeClass)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.save(); ctx.scale(S, S); ctx.clearRect(0, 0, node.width, node.height)
    drawButterflyChart(ctx, node, layout, config, images, { progress, pointerIndex, hovered })
    ctx.restore()
  }, [node, layout, config, images, progress, pointerIndex, hovered, S])
  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', trigger: 'init', categories: layout.categories, series: layout.series.map((s) => ({ name: s.name, displayName: s.displayName, data: [...s.data] })) }
    runNodeComponentEvent(node, payload, view); onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])
  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    runNodeComponentEvent(node, body, view); onEvent?.(trigger, body)
  }
  const barPayload = (bar: ButterflyBarInfo) => ({
    data: bar.series.raw, raw: bar.series.raw, series: bar.series.raw, seriesName: bar.series.displayName,
    seriesIndex: bar.series.index, dataIndex: bar.pointIndex, index: bar.pointIndex, category: bar.category,
    name: bar.category, value: bar.value, rawValue: bar.series.data[bar.pointIndex], side: bar.side,
  })
  const axisHit = (x: number, y: number): string | null => {
    if (Math.abs(x - layout.centerX) > layout.centerGap / 2) return null
    for (let i = 0; i < layout.categories.length; i += 1) {
      const py = layout.yPositions[i] ?? 0
      if (Math.abs(y - py) <= Math.max(12, layout.plot.height / Math.max(1, layout.categories.length) / 2)) return layout.categories[i]!
    }
    return null
  }
  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S, y = (event.clientY - rect.top) / S
    const bar = findButterflyBarAt(layout, x, y)
    setHovered(bar)
    const cat = !bar ? axisHit(x, y) : null
    let pIndex: number | null = null
    if (bar) pIndex = bar.pointIndex
    else if (cat) pIndex = layout.categories.indexOf(cat)
    setPointerIndex(pIndex)
    const key = bar ? `${bar.series.index}:${bar.pointIndex}` : ''
    if (key !== lastHoverKeyRef.current) {
      if (lastHoverKeyRef.current) {
        const [oldS, oldI] = lastHoverKeyRef.current.split(':').map(Number)
        const oldSeries = layout.series.find((s) => s.index === oldS)
        if (oldSeries) dispatch('leaveItem', { series: oldSeries.raw, seriesName: oldSeries.displayName, seriesIndex: oldS, dataIndex: oldI, index: oldI, value: oldSeries.data[oldI ?? 0] })
      }
      if (bar) dispatch('enterItem', barPayload(bar))
      lastHoverKeyRef.current = key
    }
    if (!config.toolTipEnabled || config.toolTipTrigger === '' || pIndex === null) { setTooltip(null); return }
    const trigger = config.toolTipTrigger
    if ((trigger === 'item' || trigger === 'series') && !bar) { setTooltip(null); return }
    const activeSeries = bar?.series ?? layout.series[0]
    if (!activeSeries) { setTooltip(null); return }
    const model = buildLineChartTooltipModel({
      config,
      node,
      categories: layout.categories,
      series: activeSeries,
      pointIndex: bar?.pointIndex ?? pIndex,
      seriesList: layout.series,
      images: images as LineTooltipImageMap,
    })
    setTooltip({ x, y, model })
  }
  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S, y = (event.clientY - rect.top) / S
    const bar = findButterflyBarAt(layout, x, y)
    if (bar) {
      const payload = barPayload(bar)
      dispatch('clickSeries', payload)
      dispatch('clickItem', payload)
      return
    }
    const cat = axisHit(x, y)
    if (cat) {
      const idx = layout.categories.indexOf(cat)
      dispatch('clickAxisLabel', { category: cat, name: cat, dataIndex: idx, index: idx })
      dispatch('clickData', { category: cat, name: cat, dataIndex: idx, index: idx, value: layout.series[0]?.data[idx] })
    }
  }
  return (
    <div className={config.themeClass || undefined} style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={() => { setHovered(null); setPointerIndex(null); setTooltip(null) }}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor: hovered ? 'pointer' : 'default' }}
      />
      {tooltip ? (
        <LineChartTooltip
          model={tooltip.model}
          config={config}
          images={images as LineTooltipImageMap}
          node={node}
          scale={S}
          x={tooltip.x}
          y={tooltip.y}
        />
      ) : null}
    </div>
  )
}
