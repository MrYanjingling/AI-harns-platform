import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { buildLineChartTooltipModel, LineChartTooltip, type LineTooltipImageMap } from './lineChartTooltip'
import { applyLiquidEasing } from './liquidStyle'
import { drawLineChart, type LineChartImageMap } from './lineChartDraw'
import { getLineCategories, getLineSeries, resolveLineChartConfig, resolveLineChartLayout, type LineSeriesData } from './lineChartStyle'
import { useLineChartImages } from './useLineChartImages'

function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function asRecord(v: unknown): Record<string, any> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {}
}

export function LineChart2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
  dotMode = false,
  bubbleMode = false,
  themeClass = '',
  allowedComponentEvents,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void
  dotMode?: boolean
  bubbleMode?: boolean
  themeClass?: string
  allowedComponentEvents?: readonly string[]
}) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = useLineChartImages(node)
  const config = useMemo(() => resolveLineChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const activeThemeClass = themeClass || config.themeClass || ''
  const [viewX, setViewX] = useState<[number, number] | null>(null)
  const [rectSelect, setRectSelect] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)
  const dragRef = useRef<{ type: 'pan' | 'rect' | 'slider'; startX: number; startY: number; range: [number, number]; handle?: 'left' | 'right' | 'move'; moved: boolean } | null>(null)
  const baseCategories = useMemo(() => getLineCategories(node), [node.chartData?.categories])
  const baseSeriesRaw = useMemo<Array<Record<string, any>>>(() => {
    if (Array.isArray(node.chartData?.series) && node.chartData!.series!.length > 0) return node.chartData!.series! as Array<Record<string, any>>
    return getLineSeries(node, config).map((s) => ({ ...s.raw, name: s.name, displayName: s.displayName, type: s.type, seriesType: s.type, data: s.data }))
  }, [node.chartData?.series, node, config])
  const totalCats = baseCategories.length
  const currentRange: [number, number] = viewX
    ? [Math.max(0, Math.min(totalCats - 1, viewX[0])), Math.max(0, Math.min(totalCats - 1, viewX[1]))]
    : [0, Math.max(0, totalCats - 1)]
  const renderNode = useMemo(() => {
    if (!viewX || totalCats <= 0) return node
    const [start, end] = [Math.max(0, Math.min(totalCats - 1, viewX[0])), Math.max(0, Math.min(totalCats - 1, viewX[1]))]
    if (start === 0 && end === totalCats - 1) return node
    const cats = baseCategories.slice(start, end + 1)
    const series = baseSeriesRaw.map((ser) => ({ ...ser, data: Array.isArray(ser.data) ? ser.data.slice(start, end + 1) : ser.data }))
    return { ...node, chartData: { ...(node.chartData ?? { sourceMode: 'static' as const }), categories: cats, series: series as NonNullable<Node2D['chartData']>['series'] } }
  }, [node, viewX, baseCategories, baseSeriesRaw, totalCats])
  const layout = useMemo(() => resolveLineChartLayout(renderNode, config), [renderNode, config])
  const [pointerIndex, setPointerIndex] = useState<number | null>(null)
  const [hovered, setHovered] = useState<{ series: LineSeriesData; pointIndex: number } | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; model: ReturnType<typeof buildLineChartTooltipModel> } | null>(null)
  const [animProgress, setAnimProgress] = useState(1)
  const initFiredRef = useRef<string | null>(null)
  const lastHoverKeyRef = useRef<string>('')

  const dataAnimKey = useMemo(() => JSON.stringify({ c: node.chartData?.categories ?? [], s: node.chartData?.series ?? [] }), [node.chartData])
  useEffect(() => {
    const tr = config.transition ?? {}
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    if (!enabled || duration <= 0) { setAnimProgress(1); return }
    let raf = 0
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const frames = Math.max(0, Number(tr.frames) || 0)
    const easing = String(tr.easing || '')
    setAnimProgress(0)
    const tick = (now: number) => {
      let ratio = Math.min(1, Math.max(0, (now - started) / duration))
      if (frames > 0) ratio = Math.min(1, Math.round(ratio * frames) / frames)
      setAnimProgress(applyLiquidEasing(easing, ratio))
      if (ratio < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dataAnimKey, config.transition])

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
    drawLineChart(ctx, renderNode, images as LineChartImageMap, {
      layout,
      progress: animProgress,
      pointerIndex,
      pointerX: pointerIndex !== null ? layout.xPositions[pointerIndex] ?? null : null,
      hoveredSeries: hovered?.series.index ?? null,
      dotMode,
      bubbleMode,
    })
    const xAxis = layout.xAxes[0]
    if (xAxis?.zoomable && xAxis.sliderVisible !== false && totalCats > 1) {
      const sx = layout.plot.x
      const sw = layout.plot.width
      const sy = Math.min(layout.h - 10, layout.plot.y + layout.plot.height + 14)
      const leftRatio = currentRange[0] / Math.max(1, totalCats - 1)
      const rightRatio = currentRange[1] / Math.max(1, totalCats - 1)
      const lx = sx + leftRatio * sw
      const rx = sx + rightRatio * sw
      ctx.save()
      ctx.fillStyle = 'rgba(99,164,255,0.22)'
      ctx.fillRect(sx, sy, sw, 6)
      const grad = ctx.createLinearGradient(lx, sy, rx, sy)
      grad.addColorStop(0, 'rgb(51,201,255)')
      grad.addColorStop(1, 'rgb(61,94,255)')
      ctx.fillStyle = grad
      ctx.fillRect(lx, sy, Math.max(2, rx - lx), 6)
      ctx.fillStyle = 'rgb(194,221,255)'
      ctx.fillRect(lx - 2, sy - 3, 4, 12)
      ctx.fillRect(rx - 2, sy - 3, 4, 12)
      ctx.restore()
    }
    if (rectSelect) {
      const rs = config.rectSelectStyle
      const bs = asRecord(rs.borderStyle)
      const rx = Math.min(rectSelect.x1, rectSelect.x2)
      const ry = Math.min(rectSelect.y1, rectSelect.y2)
      const rw = Math.abs(rectSelect.x2 - rectSelect.x1)
      const rh = Math.abs(rectSelect.y2 - rectSelect.y1)
      ctx.save()
      ctx.fillStyle = String(rs.background || 'rgba(138,165,212,0.14)')
      ctx.fillRect(rx, ry, rw, rh)
      ctx.strokeStyle = String(bs.color || 'rgb(0,225,255)')
      ctx.lineWidth = Math.max(0.5, num(bs.width, 0.8))
      ctx.setLineDash(Array.isArray(bs.pattern) ? bs.pattern.map((v: unknown) => num(v, 0)) : [])
      ctx.lineDashOffset = num(bs.dashOffset, 0)
      ctx.strokeRect(rx, ry, rw, rh)
      ctx.restore()
    }
    ctx.restore()
  }, [renderNode, config, images, layout, pointerIndex, hovered, animProgress, S, totalCats, currentRange, rectSelect, dotMode, bubbleMode])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', trigger: 'init', categories: [...layout.categories], series: layout.series.map((s) => ({ name: s.name, displayName: s.displayName, data: [...s.data] })) }
    if (!allowedComponentEvents || allowedComponentEvents.includes('init')) {
      runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    }
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const findPoint = (x: number, y: number) => {
    if (!layout.xPositions.length) return null
    let nearestIndex = 0
    let nearestDist = Number.POSITIVE_INFINITY
    layout.xPositions.forEach((px, i) => {
      const d = Math.abs(x - px)
      if (d < nearestDist) { nearestDist = d; nearestIndex = i }
    })
    let best: { series: LineSeriesData; pointIndex: number; py: number; distance: number; value: number } | null = null
    for (const entry of layout.seriesLayout) {
      const point = entry.points[nearestIndex]
      if (!point || !point.defined) continue
      const dist = Math.abs(y - point.y)
      if (!best || dist < best.distance) best = { series: entry.series, pointIndex: nearestIndex, py: point.y, distance: dist, value: point.value }
    }
    if (!best) return null
    return best
  }

  const seriesValue = (series: LineSeriesData, pointIndex: number): number => {
    const entry = layout.seriesLayout.find((e) => e.series.index === series.index)
    return entry?.points[pointIndex]?.value ?? series.data[pointIndex] ?? Number.NaN
  }
  const pointEventPayload = (series: LineSeriesData, pointIndex: number) => {
    const value = seriesValue(series, pointIndex)
    const category = layout.categories[pointIndex] ?? ''
    const rawValue = series.data[pointIndex]
    const dataItem = {
      name: category,
      category,
      value,
      rawValue,
      index: pointIndex,
      dataIndex: pointIndex,
      seriesName: series.displayName,
      seriesIndex: series.index,
    }
    return {
      series: series.raw,
      seriesData: series.raw,
      data: series.raw,
      dataItem,
      item: dataItem,
      seriesName: series.displayName,
      seriesIndex: series.index,
      dataIndex: pointIndex,
      index: pointIndex,
      name: category,
      category,
      value,
      rawValue,
    }
  }
  const buildTooltip = (series: LineSeriesData, pointIndex: number, seriesList: LineSeriesData[]) =>
    buildLineChartTooltipModel({
      config,
      node,
      categories: layout.categories,
      series,
      pointIndex,
      seriesList,
      images: images as LineTooltipImageMap,
    })

  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    if (!allowedComponentEvents || allowedComponentEvents.includes(trigger)) {
      runNodeComponentEvent(node, body, { width: node.width, height: node.height, id: node.id, name: node.name })
    }
    onEvent?.(trigger, body)
  }

  const hitLegend = (x: number, y: number) => layout.legendItems.find((item) => x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height) ?? null

  const canvasPoint = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - rect.left) / S, y: (event.clientY - rect.top) / S }
  }
  const sliderHit = (x: number, y: number) => {
    const xAxis = layout.xAxes[0]
    if (!xAxis?.zoomable || xAxis.sliderVisible === false || totalCats <= 1) return null
    const sx = layout.plot.x
    const sw = layout.plot.width
    const sy = Math.min(layout.h - 10, layout.plot.y + layout.plot.height + 14)
    if (y < sy - 6 || y > sy + 12 || x < sx - 6 || x > sx + sw + 6) return null
    const lx = sx + (currentRange[0] / Math.max(1, totalCats - 1)) * sw
    const rx = sx + (currentRange[1] / Math.max(1, totalCats - 1)) * sw
    const handle: 'left' | 'right' | 'move' = Math.abs(x - lx) <= 6 ? 'left' : Math.abs(x - rx) <= 6 ? 'right' : x > lx && x < rx ? 'move' : x < lx ? 'left' : 'right'
    return { handle, x: sx, w: sw }
  }
  const applyRange = (start: number, end: number) => {
    const maxIdx = Math.max(0, totalCats - 1)
    let s = Math.max(0, Math.min(maxIdx, Math.round(start)))
    let e = Math.max(0, Math.min(maxIdx, Math.round(end)))
    if (e < s) [s, e] = [e, s]
    if (e === s && maxIdx > 0) e = Math.min(maxIdx, s + 1)
    if (s === 0 && e === maxIdx) setViewX(null)
    else setViewX([s, e])
  }
  const handleMouseDown = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return
    const { x, y } = canvasPoint(event)
    const xAxis = layout.xAxes[0]
    const slider = sliderHit(x, y)
    if (slider) {
      dragRef.current = { type: 'slider', startX: x, startY: y, range: [currentRange[0], currentRange[1]], handle: slider.handle, moved: false }
      return
    }
    if (!xAxis?.zoomable) return
    if (xAxis.pannable) {
      dragRef.current = { type: 'pan', startX: x, startY: y, range: [currentRange[0], currentRange[1]], moved: false }
    } else if (xAxis.rectSelectable !== false) {
      dragRef.current = { type: 'rect', startX: x, startY: y, range: [currentRange[0], currentRange[1]], moved: false }
      setRectSelect({ x1: x, y1: y, x2: x, y2: y })
    }
  }
  const handleMouseUp = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag) return
    const { x, y } = canvasPoint(event)
    if (drag.type === 'rect' && rectSelect) {
      const xAxis = layout.xAxes[0]
      if (xAxis?.zoomable) {
        const sx = layout.plot.x
        const sw = layout.plot.width
        const x1 = Math.max(sx, Math.min(sx + sw, Math.min(drag.startX, x)))
        const x2 = Math.max(sx, Math.min(sx + sw, Math.max(drag.startX, x)))
        if (x2 - x1 > 4) {
          const start = currentRange[0] + ((x1 - sx) / sw) * (currentRange[1] - currentRange[0] + 1)
          const end = currentRange[0] + ((x2 - sx) / sw) * (currentRange[1] - currentRange[0] + 1) - 1
          applyRange(start, end)
        }
      }
      setRectSelect(null)
      return
    }
    if (drag.type === 'slider') {
      const xAxis = layout.xAxes[0]
      if (xAxis?.zoomable) {
        const sx = layout.plot.x
        const sw = layout.plot.width
        const idx = Math.round(((x - sx) / Math.max(1, sw)) * Math.max(0, totalCats - 1))
        if (drag.handle === 'left') applyRange(idx, currentRange[1])
        else if (drag.handle === 'right') applyRange(currentRange[0], idx)
        else {
          const len = currentRange[1] - currentRange[0]
          const center = Math.round(((x - sx) / Math.max(1, sw)) * Math.max(0, totalCats - 1))
          applyRange(center - len / 2, center + len / 2)
        }
      }
      return
    }
    if (drag.type === 'pan' && drag.moved) {
      const xAxis = layout.xAxes[0]
      if (xAxis?.zoomable) {
        const sw = Math.max(1, layout.plot.width)
        const dx = ((x - drag.startX) / sw) * (drag.range[1] - drag.range[0] + 1)
        applyRange(drag.range[0] - dx, drag.range[1] - dx)
      }
    }
    void y
  }
  const handleWheel = (event: React.WheelEvent<HTMLCanvasElement>) => {
    const xAxis = layout.xAxes[0]
    if (!xAxis?.zoomable) return
    event.preventDefault()
    const { x } = { x: (event.clientX - event.currentTarget.getBoundingClientRect().left) / S }
    const sw = Math.max(1, layout.plot.width)
    const ratio = Math.max(0, Math.min(1, (x - layout.plot.x) / sw))
    const range = currentRange
    const span = Math.max(1, range[1] - range[0])
    const mode = String(xAxis.scrollMode || 'zoom')
    if (mode === 'translate') {
      const shift = (event.deltaY > 0 ? 1 : -1) * Math.max(1, Math.round(span * 0.1))
      applyRange(range[0] + shift, range[1] + shift)
      return
    }
    const factor = event.deltaY > 0 ? 1.15 : 0.87
    const nextSpan = Math.max(1, Math.min(Math.max(1, totalCats - 1), Math.round(span * factor)))
    const anchor = range[0] + ratio * span
    applyRange(anchor - ratio * nextSpan, anchor + (1 - ratio) * nextSpan)
  }
  const handleDoubleClick = () => {
    const xAxis = layout.xAxes[0]
    if (xAxis?.zoomable && xAxis.zoomDoubleClickResetable !== false) {
      setViewX(null)
      setRectSelect(null)
    }
  }
  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    const drag = dragRef.current
    if (drag) {
      drag.moved = true
      if (drag.type === 'rect') {
        setRectSelect({ x1: drag.startX, y1: drag.startY, x2: x, y2: y })
        return
      }
      if (drag.type === 'slider') {
        const xAxis = layout.xAxes[0]
        if (xAxis?.zoomable) {
          const sx = layout.plot.x
          const sw = Math.max(1, layout.plot.width)
          const idx = Math.round(((x - sx) / sw) * Math.max(0, totalCats - 1))
          if (drag.handle === 'left') applyRange(idx, currentRange[1])
          else if (drag.handle === 'right') applyRange(currentRange[0], idx)
          else {
            const len = currentRange[1] - currentRange[0]
            const center = Math.round(((x - sx) / sw) * Math.max(0, totalCats - 1))
            applyRange(center - len / 2, center + len / 2)
          }
        }
        return
      }
      if (drag.type === 'pan') {
        const xAxis = layout.xAxes[0]
        if (xAxis?.zoomable) {
          const sw = Math.max(1, layout.plot.width)
          const dx = ((x - drag.startX) / sw) * (drag.range[1] - drag.range[0] + 1)
          applyRange(drag.range[0] - dx, drag.range[1] - dx)
        }
        return
      }
    }
    const hit = findPoint(x, y)
    const pIndex = hit ? hit.pointIndex : (() => {
      let idx: number | null = null
      let dist = Number.POSITIVE_INFINITY
      layout.xPositions.forEach((px, i) => { const d = Math.abs(x - px); if (d < dist) { dist = d; idx = i } })
      return dist <= 30 ? idx : null
    })()
    setPointerIndex(pIndex)
    const nextHover = hit ? { series: hit.series, pointIndex: hit.pointIndex } : null
    setHovered(nextHover)
    const key = nextHover ? `${nextHover.series.index}:${nextHover.pointIndex}` : ''
    if (key !== lastHoverKeyRef.current) {
      if (lastHoverKeyRef.current) {
        const [oldS, oldI] = lastHoverKeyRef.current.split(':').map(Number)
        const oldSeries = layout.series.find((s) => s.index === oldS)
        if (oldSeries) dispatch('leaveData', bubbleMode
          ? pointEventPayload(oldSeries, oldI ?? 0)
          : { series: oldSeries.raw, seriesName: oldSeries.displayName, seriesIndex: oldS, dataIndex: oldI, index: oldI, value: seriesValue(oldSeries, oldI ?? 0) })
      }
      if (nextHover) {
        dispatch('enterData', bubbleMode
          ? pointEventPayload(hit!.series, hit!.pointIndex)
          : {
              series: hit!.series.raw,
              data: hit!.series.raw,
              seriesName: hit!.series.displayName,
              seriesIndex: hit!.series.index,
              dataIndex: hit!.pointIndex,
              index: hit!.pointIndex,
              category: layout.categories[hit!.pointIndex],
              value: hit!.value,
              rawValue: hit!.series.data[hit!.pointIndex],
            })
      }
      lastHoverKeyRef.current = key
    }
    if (config.toolTipEnabled && config.toolTipTrigger !== '' && pIndex !== null) {
      const targetSeries = hit ? hit.series : layout.series[0]
      if (targetSeries) setTooltip({ x, y, model: buildTooltip(targetSeries, hit ? hit.pointIndex : pIndex, layout.series) })
    } else setTooltip(null)
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    const legend = hitLegend(x, y)
    if (legend) {
      const series = layout.series.find((s) => s.index === legend.seriesIndex)
      const rawList = Array.isArray(node.chartData?.series) ? node.chartData!.series!.map((s) => ({ ...asRecord(s) })) : layout.series.map((s) => ({ ...s.raw }))
      const idx = series ? rawList.findIndex((s, i) => i === series.index || String(s.name ?? '') === series.name) : legend.seriesIndex
      const raw = series?.raw ?? rawList[idx]
      if (idx >= 0 && rawList[idx] && config.legendStyle.visibleToggleEnabled !== false) {
        const nextVisible = rawList[idx]!.visible === false
        rawList[idx] = { ...rawList[idx], visible: nextVisible }
        onUpdateNode?.(node.id, { chartData: { ...(node.chartData ?? { sourceMode: 'static' }), series: rawList as NonNullable<Node2D['chartData']>['series'] } })
      }
      dispatch('clickSeries', { series: raw ?? {}, ...(bubbleMode ? { seriesData: raw ?? {}, value: series ? seriesValue(series, 0) : undefined } : {}), data: raw ?? {}, seriesName: series?.displayName ?? legend.name, seriesIndex: legend.seriesIndex, legend: true })
      return
    }
    const hit = findPoint(x, y)
    if (!hit) return
    const { series, pointIndex } = hit
    const value = hit.value
    const pointPayload = bubbleMode
      ? pointEventPayload(series, pointIndex)
      : {
          series: series.raw,
          data: series.raw,
          seriesName: series.displayName,
          seriesIndex: series.index,
          dataIndex: pointIndex,
          index: pointIndex,
          name: layout.categories[pointIndex],
          category: layout.categories[pointIndex],
          value,
          rawValue: value,
        }
    dispatch('clickData', pointPayload)
    dispatch('clickItem', pointPayload)
  }

  return (
    <div className={activeThemeClass || undefined} data-theme-class={activeThemeClass || undefined} style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        className={activeThemeClass || undefined}
        data-theme-class={activeThemeClass || undefined}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        onMouseLeave={() => {
          if (lastHoverKeyRef.current) {
            const [oldS, oldI] = lastHoverKeyRef.current.split(':').map(Number)
            const oldSeries = layout.series.find((s) => s.index === oldS)
            if (oldSeries) dispatch('leaveData', bubbleMode
              ? pointEventPayload(oldSeries, oldI ?? 0)
              : { series: oldSeries.raw, seriesName: oldSeries.displayName, seriesIndex: oldS, dataIndex: oldI, index: oldI, value: seriesValue(oldSeries, oldI ?? 0) })
            lastHoverKeyRef.current = ''
          }
          setPointerIndex(null); setHovered(null); setTooltip(null)
        }}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor: hovered || pointerIndex !== null ? 'pointer' : 'default' }}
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
