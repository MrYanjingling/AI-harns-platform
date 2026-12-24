import type { Node2D } from '@twin-studio/schema'

import type { AxisChartConfig, AxisKey, AxisRecord } from './axisChartStyle'
import { axisNum, asAxisRecord } from './axisChartStyle'
import {
  callAxisToolTipFunction,
  createAxisRuntime,
  resolveAxisLayout,
  type AxisLayout,
  type AxisRect,
  type AxisRuntime,
} from './axisChartDraw'

export interface AxisDragSession {
  mode: 'pan' | 'box'
  axis: AxisKey | 'xy'
  button: number
  start: { x: number; y: number }
  startTx: number
  startTy: number
  startZx: number
  startZy: number
  curTx: number
  curTy: number
  dataZoomRect: AxisRect | null
  isValidDataZoom: boolean
  isResizeDataZoom: boolean
}

export const AXIS_SCROLL_ZOOM_INCREMENT = 1.05

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function pointInRect(x: number, y: number, rect: AxisRect): boolean {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height
}

function axisIncludes(axis: AxisKey | 'xy', wanted: AxisKey): boolean {
  return axis === wanted || axis === 'xy'
}

function boxRectFor(config: AxisChartConfig, layout: AxisLayout, axis: AxisKey | 'xy', start: { x: number; y: number }, current: { x: number; y: number }): AxisRect {
  const width = layout.rect.width
  const height = layout.rect.height
  const [padTop, padRight, padBottom, padLeft] = config.padding
  if (axis === 'xy') {
    const x1 = clamp(Math.min(start.x, current.x), 0, width)
    const x2 = clamp(Math.max(start.x, current.x), 0, width)
    const y1 = clamp(Math.min(start.y, current.y), 0, height)
    const y2 = clamp(Math.max(start.y, current.y), 0, height)
    return { x: x1, y: y1, width: Math.max(0, x2 - x1), height: Math.max(0, y2 - y1) }
  }
  if (axis === 'x') {
    const ar = layout.xAxisRect
    const x1 = clamp(Math.min(start.x, current.x), ar.x, ar.x + ar.width)
    const x2 = clamp(Math.max(start.x, current.x), ar.x, ar.x + ar.width)
    const vAlign = String((config.xAxisStyle.axisLine as AxisRecord).vAlign || 'top')
    if (vAlign === 'top') {
      return { x: x1, y: 0, width: Math.max(0, x2 - x1), height: Math.max(0, height - padBottom) }
    }
    if (vAlign === 'middle') {
      return { x: x1, y: padTop, width: Math.max(0, x2 - x1), height: Math.max(0, height - padTop - padBottom) }
    }
    return { x: x1, y: padTop, width: Math.max(0, x2 - x1), height: Math.max(0, height - padTop) }
  }
  const ar = layout.yAxisRect
  const y1 = clamp(Math.min(start.y, current.y), ar.y, ar.y + ar.height)
  const y2 = clamp(Math.max(start.y, current.y), ar.y, ar.y + ar.height)
  const align = String((config.yAxisStyle.axisLine as AxisRecord).align || 'left')
  if (align === 'left') {
    return { x: 0, y: y1, width: Math.max(0, width - padRight), height: Math.max(0, y2 - y1) }
  }
  if (align === 'center') {
    return { x: padLeft, y: y1, width: Math.max(0, width - padLeft - padRight), height: Math.max(0, y2 - y1) }
  }
  return { x: padLeft, y: y1, width: Math.max(0, width - padLeft), height: Math.max(0, y2 - y1) }
}

function isValidBoxRect(
  layout: AxisLayout,
  axis: AxisKey | 'xy',
  rect: AxisRect,
  current: { x: number; y: number },
): boolean {
  if (rect.width < 10 && axis !== 'y') return false
  if (rect.height < 10 && axis !== 'x') return false
  if (axis === 'xy') {
    return rect.width >= 10 && rect.height >= 10 && pointInRect(current.x, current.y, layout.contentRect)
  }
  return true
}

export function startAxisDrag(
  config: AxisChartConfig,
  layout: AxisLayout,
  hitAxis: AxisKey | 'xy' | null,
  point: { x: number; y: number },
  button: number,
): AxisDragSession | null {
  if (!hitAxis) return null
  if (!config.xVisible && hitAxis === 'x') return null
  if (!config.yVisible && hitAxis === 'y') return null
  const isSecondary = button === 1 || button === 2
  let mode: 'pan' | 'box' | null = null
  if (isSecondary) {
    if (config.draggable) mode = 'pan'
  } else if (button === 0) {
    if (config.boxSelectable) mode = 'box'
    else if (config.draggable) mode = 'pan'
  }
  if (!mode) return null
  const session: AxisDragSession = {
    mode,
    axis: hitAxis,
    button,
    start: { x: point.x, y: point.y },
    startTx: config.tx,
    startTy: config.ty,
    startZx: config.zx,
    startZy: config.zy,
    curTx: config.tx,
    curTy: config.ty,
    dataZoomRect: null,
    isValidDataZoom: false,
    isResizeDataZoom: false,
  }
  if (mode === 'box') {
    const rect = boxRectFor(config, layout, hitAxis, session.start, session.start)
    session.dataZoomRect = rect
    session.isValidDataZoom = false
  }
  return session
}

export function updateAxisDrag(
  session: AxisDragSession,
  config: AxisChartConfig,
  layout: AxisLayout,
  runtime: AxisRuntime,
  point: { x: number; y: number },
): { state: { dataZoomRect: AxisRect | null; isValidDataZoom: boolean; isResizeDataZoom: boolean }; patch: Partial<AxisChartConfig> | null } {
  if (session.mode === 'box') {
    const rect = boxRectFor(config, layout, session.axis, session.start, point)
    session.dataZoomRect = rect
    session.isResizeDataZoom =
      session.axis === 'xy' && Boolean(config.getResizeRect.trim()) && point.y < session.start.y
    session.isValidDataZoom = isValidBoxRect(layout, session.axis, rect, point)
    return {
      state: {
        dataZoomRect: rect,
        isValidDataZoom: session.isValidDataZoom,
        isResizeDataZoom: session.isResizeDataZoom,
      },
      patch: null,
    }
  }
  const dx = point.x - session.start.x
  const dy = point.y - session.start.y
  const patch: Partial<AxisChartConfig> = {}
  if (config.xVisible && axisIncludes(session.axis, 'x')) {
    const nextTx = runtime.clampOffset('x', session.startZx, session.startTx + dx, layout.xAxisRect)
    session.curTx = nextTx
    patch.tx = nextTx
  }
  if (config.yVisible && axisIncludes(session.axis, 'y')) {
    const nextTy = runtime.clampOffset('y', session.startZy, session.startTy + dy, layout.yAxisRect)
    session.curTy = nextTy
    patch.ty = nextTy
  }
  return {
    state: { dataZoomRect: null, isValidDataZoom: false, isResizeDataZoom: false },
    patch: Object.keys(patch).length > 0 ? patch : null,
  }
}

function callGetResizeRect(
  node: Node2D,
  config: AxisChartConfig,
  layout: AxisLayout,
  runtime: AxisRuntime,
  view: Record<string, unknown>,
): AxisRect | null {
  const code = config.getResizeRect.trim()
  if (!code) return null
  const xAxisRect = layout.xAxisRect
  const yAxisRect = layout.yAxisRect
  const info = {
    xAxis: {
      getXByOuterIndex: (outerIndex: number) => {
        let x = xAxisRect.x + config.tx
        if (outerIndex >= 0) {
          for (let i = 0; i < outerIndex; i += 1) x += runtime.getOuterGap('x', i) * config.zx
        } else {
          for (let i = -1; outerIndex <= i; i -= 1) x -= runtime.getOuterGap('x', i) * config.zx
        }
        return x
      },
      getGapByOuterIndex: (outerIndex: number) => runtime.getOuterGap('x', outerIndex) * config.zx,
    },
    yAxis: {
      getXByOuterIndex: (outerIndex: number) => {
        let y = yAxisRect.y + config.ty
        if (outerIndex >= 0) {
          for (let i = 0; i < outerIndex; i += 1) y += runtime.getOuterGap('y', i) * config.zy
        } else {
          for (let i = -1; outerIndex <= i; i -= 1) y -= runtime.getOuterGap('y', i) * config.zy
        }
        return y
      },
      getGapByOuterIndex: (outerIndex: number) => runtime.getOuterGap('y', outerIndex) * config.zy,
    },
    rect: layout.rect,
    data: node,
    view,
  }
  const result = callAxisToolTipFunction(code, node, view, info)
  if (!result || typeof result !== 'object' || Array.isArray(result)) return null
  const raw = result as { x?: unknown; y?: unknown; width?: unknown; height?: unknown }
  const rect: AxisRect = {
    x: axisNum(raw.x, NaN),
    y: axisNum(raw.y, NaN),
    width: axisNum(raw.width, NaN),
    height: axisNum(raw.height, NaN),
  }
  if (![rect.x, rect.y, rect.width, rect.height].every((v) => Number.isFinite(v))) return null
  if (rect.width <= 0 || rect.height <= 0) return null
  return rect
}

export function endAxisDrag(
  node: Node2D,
  session: AxisDragSession,
  config: AxisChartConfig,
  layout: AxisLayout,
  point: { x: number; y: number },
  view: Record<string, unknown>,
): Partial<AxisChartConfig> | null {
  if (session.mode === 'pan') {
    const patch: Partial<AxisChartConfig> = {}
    if (session.curTx !== session.startTx) patch.tx = session.curTx
    if (session.curTy !== session.startTy) patch.ty = session.curTy
    return Object.keys(patch).length > 0 ? patch : null
  }
  const rect = session.dataZoomRect
  if (!rect || !session.isValidDataZoom) return null
  const runtime = createAxisRuntime(node, config, view, layout)
  const patch: Partial<AxisChartConfig> = {}

  if (session.axis === 'xy' && session.isResizeDataZoom && config.getResizeRect.trim() && point.y < session.start.y) {
    const resizeRect = callGetResizeRect(node, config, layout, runtime, view)
    if (resizeRect) {
      if (config.xVisible && resizeRect.width > 0) {
        const factor = layout.xAxisRect.width / resizeRect.width
        const nextZx = Math.max(config.minZx, config.zx * factor)
        const nextTx = runtime.clampOffset('x', nextZx, (config.tx + layout.xAxisRect.x - resizeRect.x) * factor, layout.xAxisRect)
        patch.zx = nextZx
        patch.tx = nextTx
      }
      if (config.yVisible && resizeRect.height > 0) {
        const factor = layout.yAxisRect.height / resizeRect.height
        const nextZy = Math.max(config.minZy, config.zy * factor)
        const nextTy = runtime.clampOffset('y', nextZy, (config.ty + layout.yAxisRect.y - resizeRect.y) * factor, layout.yAxisRect)
        patch.zy = nextZy
        patch.ty = nextTy
      }
      if (Object.keys(patch).length > 0) return patch
    }
  }

  if (config.xVisible && axisIncludes(session.axis, 'x') && rect.width >= 10) {
    const factor = layout.xAxisRect.width / rect.width
    const nextZx = Math.max(config.minZx, config.zx * factor)
    patch.zx = nextZx
    patch.tx = runtime.clampOffset('x', nextZx, (config.tx + layout.xAxisRect.x - rect.x) * factor, layout.xAxisRect)
  }
  if (config.yVisible && axisIncludes(session.axis, 'y') && rect.height >= 10) {
    const factor = layout.yAxisRect.height / rect.height
    const nextZy = Math.max(config.minZy, config.zy * factor)
    patch.zy = nextZy
    patch.ty = runtime.clampOffset('y', nextZy, (config.ty + layout.yAxisRect.y - rect.y) * factor, layout.yAxisRect)
  }
  return Object.keys(patch).length > 0 ? patch : null
}

export function axisWheelPatch(
  node: Node2D,
  config: AxisChartConfig,
  layout: AxisLayout,
  hitAxis: AxisKey | 'xy' | null,
  point: { x: number; y: number },
  deltaY: number,
): Partial<AxisChartConfig> | null {
  if (!config.zoomable || !hitAxis) return null
  const view = { width: layout.rect.width, height: layout.rect.height, id: node.id, name: node.name }
  const runtime = createAxisRuntime(node, config, view, layout)
  const factor = deltaY < 0 ? AXIS_SCROLL_ZOOM_INCREMENT : 1 / AXIS_SCROLL_ZOOM_INCREMENT
  const patch: Partial<AxisChartConfig> = {}

  if (config.xVisible && axisIncludes(hitAxis, 'x')) {
    const nextZx = Math.max(config.minZx, config.zx * factor)
    if (nextZx !== config.zx) {
      const ar = layout.xAxisRect
      const q = (point.x - (ar.x + config.tx)) / config.zx
      const nextTx = runtime.clampOffset('x', nextZx, point.x - ar.x - q * nextZx, ar)
      patch.zx = nextZx
      patch.tx = nextTx
    }
  }
  if (config.yVisible && axisIncludes(hitAxis, 'y')) {
    const nextZy = Math.max(config.minZy, config.zy * factor)
    if (nextZy !== config.zy) {
      const ar = layout.yAxisRect
      const q = (point.y - (ar.y + config.ty)) / config.zy
      const nextTy = runtime.clampOffset('y', nextZy, point.y - ar.y - q * nextZy, ar)
      patch.zy = nextZy
      patch.ty = nextTy
    }
  }
  return Object.keys(patch).length > 0 ? patch : null
}

export function axisWidgetConfigPatch(node: Node2D, patch: Partial<AxisChartConfig>): Partial<Node2D> {
  const wc = asAxisRecord(node.widgetConfig)
  const current = asAxisRecord(wc.chartAxisConfig)
  return {
    widgetConfig: {
      ...wc,
      chartAxisConfig: { ...current, ...patch } as unknown as Record<string, unknown>,
    } as Node2D['widgetConfig'],
  }
}

export function resolveAxisInteractionLayout(node: Node2D, config: AxisChartConfig): AxisLayout {
  return resolveAxisLayout(config, Math.max(1, node.width), Math.max(1, node.height))
}
