import type { WidgetDefinition } from '../types'

import { progressWidget } from './progress'
import { liquidWidget } from './liquid'
import { gaugeWidget } from './gauge'
import { chartPieWidget } from './chart-pie'
import { chartRingWidget } from './chart-ring'
import { chartPie3dWidget } from './chart-pie3d'
import { chartRoseWidget } from './chart-rose'
import { chartRadarWidget } from './chart-radar'
import { chartTreemapWidget } from './chart-treemap'
import { chartTreeWidget } from './chart-tree'
import { chartLineWidget } from './chart-line'
import { chartAreaWidget } from './chart-area'
import { chartStackedAreaWidget } from './chart-stacked-area'
import { chartDotWidget } from './chart-dot'
import { chartBubbleWidget } from './chart-bubble'
import { chartBarWidget } from './chart-bar'
import { chartStackedColumnWidget } from './chart-stacked-column'
import { chartHbarWidget } from './chart-hbar'
import { chartStackedHbarWidget } from './chart-stacked-hbar'
import { chartPercentHbarWidget } from './chart-percent-hbar'
import { chartCirclePackWidget } from './chart-circle-pack'
import { chartButterflyWidget } from './chart-butterfly'
import { chartHistogramWidget } from './chart-histogram'
import { chartCandlestickWidget } from './chart-candlestick'
import { chartBoxplotWidget } from './chart-boxplot'
import { chartHeatmapWidget } from './chart-heatmap'
import { chartMapWidget } from './chart-map'
import { chartRankWidget } from './chart-rank'
import { chartAxisWidget } from './chart-axis'
import { chartWordcloudWidget } from './chart-wordcloud'
import { chartFunnelWidget } from './chart-funnel'
import { chartChordWidget } from './chart-chord'
import { chartSankeyWidget } from './chart-sankey'
import { chartSunburstWidget } from './chart-sunburst'

export const CHART_WIDGETS: WidgetDefinition[] = [
  progressWidget,
  liquidWidget,
  gaugeWidget,
  chartPieWidget,
  chartRingWidget,
  chartPie3dWidget,
  chartRoseWidget,
  chartRadarWidget,
  chartTreemapWidget,
  chartTreeWidget,
  chartLineWidget,
  chartAreaWidget,
  chartStackedAreaWidget,
  chartDotWidget,
  chartBubbleWidget,
  chartBarWidget,
  chartStackedColumnWidget,
  chartHbarWidget,
  chartStackedHbarWidget,
  chartPercentHbarWidget,
  chartCirclePackWidget,
  chartButterflyWidget,
  chartHistogramWidget,
  chartCandlestickWidget,
  chartBoxplotWidget,
  chartHeatmapWidget,
  chartMapWidget,
  chartRankWidget,
  chartAxisWidget,
  chartWordcloudWidget,
  chartFunnelWidget,
  chartChordWidget,
  chartSankeyWidget,
  chartSunburstWidget,
]
