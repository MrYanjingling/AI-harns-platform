import type { Node2D } from '@twin-studio/schema'
import { drawLineChart, type LineChartImageMap } from './lineChartDraw'
import {
  normalizeBubbleChartNode,
  resolveBubbleChartConfig,
  resolveBubbleChartLayout,
  type BubbleChartConfig,
  type BubbleChartLayout,
} from './bubbleChartStyle'

export type BubbleChartImageMap = LineChartImageMap

function applyCanvasThemeClass(canvas: HTMLCanvasElement | null | undefined, themeClass: string): void {
  if (!canvas || !canvas.classList) return
  const prev = (canvas.dataset?.themeClass || '').split(/\s+/).filter(Boolean)
  const next = String(themeClass || '').split(/\s+/).filter(Boolean)
  for (const cls of prev) {
    if (!next.includes(cls)) canvas.classList.remove(cls)
  }
  for (const cls of next) canvas.classList.add(cls)
  if (canvas.dataset) {
    if (next.length > 0) canvas.dataset.themeClass = next.join(' ')
    else delete canvas.dataset.themeClass
  }
}

export function drawBubbleChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: BubbleChartImageMap = {},
  options: { layout?: BubbleChartLayout; pointerIndex?: number | null; progress?: number; pointerX?: number | null; hoveredSeries?: number | null; config?: BubbleChartConfig } = {},
): BubbleChartLayout {
  const config = options.config ?? resolveBubbleChartConfig(node.widgetConfig ?? {}, node)
  const normalized = normalizeBubbleChartNode(node)
  const layout = options.layout ?? resolveBubbleChartLayout(normalized, config)
  applyCanvasThemeClass(ctx.canvas, config.themeClass)
  drawLineChart(ctx, normalized, images, {
    layout,
    pointerIndex: options.pointerIndex,
    progress: options.progress,
    pointerX: options.pointerX,
    hoveredSeries: options.hoveredSeries,
    dotMode: true,
    bubbleMode: true,
  })
  return layout
}
