import type { Node2D } from '@twin-studio/schema'
import { drawLineChart, type LineChartImageMap } from './lineChartDraw'
import { applyChartThemeClass } from './chartCommon'
import {
  normalizeDotChartNode,
  resolveDotChartConfig,
  resolveDotChartLayout,
  type DotChartConfig,
  type DotChartLayout,
} from './dotChartStyle'

export type DotChartImageMap = LineChartImageMap

export function drawDotChart(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  images: DotChartImageMap = {},
  options: { layout?: DotChartLayout; pointerIndex?: number | null; progress?: number; pointerX?: number | null; hoveredSeries?: number | null; config?: DotChartConfig } = {},
): DotChartLayout {
  const config = options.config ?? resolveDotChartConfig(node.widgetConfig ?? {}, node)
  const normalized = normalizeDotChartNode(node)
  const layout = options.layout ?? resolveDotChartLayout(normalized, config)
  applyChartThemeClass(ctx.canvas, config.themeClass)
  drawLineChart(ctx, normalized, images, {
    layout,
    pointerIndex: options.pointerIndex,
    progress: options.progress,
    pointerX: options.pointerX,
    hoveredSeries: options.hoveredSeries,
    dotMode: true,
  })
  return layout
}
