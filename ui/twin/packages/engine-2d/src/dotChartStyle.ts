import type { Node2D } from '@twin-studio/schema'
import {
  DEFAULT_LINE_AXIS_LABEL,
  DEFAULT_LINE_AXIS_LINE,
  DEFAULT_LINE_AXIS_TICK,
  DEFAULT_LINE_BAR_STYLE,
  DEFAULT_LINE_DATA_FILTERING_STYLE,
  DEFAULT_LINE_EMPTY_STYLE,
  DEFAULT_LINE_HOVER_STYLE,
  DEFAULT_LINE_ITEM_STYLE,
  DEFAULT_LINE_LABEL_STYLE,
  DEFAULT_LINE_LEGEND_STYLE,
  DEFAULT_LINE_LOADING_STYLE,
  DEFAULT_LINE_POINTER_STYLE,
  DEFAULT_LINE_RECT_SELECT_STYLE,
  DEFAULT_LINE_SCATTER_STYLE,
  DEFAULT_LINE_SPLIT_LINE,
  DEFAULT_LINE_STYLE,
  DEFAULT_LINE_TOOLTIP_OPTION,
  DEFAULT_LINE_TRANSITION,
  DEFAULT_LINE_X_AXIS,
  DEFAULT_LINE_Y_AXIS,
  LINE_CHART_DEFAULT_CATEGORIES,
  LINE_CHART_DEFAULT_COLORS,
  LINE_CHART_DEFAULT_SERIES,
  createDefaultLineChartConfig,
  getLineCategories,
  getLineSeries,
  resolveLineChartConfig,
  resolveLineChartLayout,
  type LineAxisConfig,
  type LineChartConfig,
  type LineChartLayout,
  type LineRecord,
  type LineSeriesData,
} from './lineChartStyle'
import { DEFAULT_VISUAL_MAP, normalizeVisualMap } from './visualMap'
import { mergeChartLabelStyle, resolveChartMainAxisCategories, resolveChartThemeColors, shouldApplyChartTheme } from './chartCommon'

export type DotChartRecord = LineRecord
export interface DotChartConfig {
  [key: string]: unknown
  themeClass: string
  colors: string[]
  padding: number[]
  backgroundImage: string
  seriesModelUseTheme: boolean
  mainAxisProperty: string
  yAsMainAxis: boolean
  focusStyle: LineRecord
  visualMap: Record<string, unknown>
  loading: boolean
  loadingStyle: LineRecord
  transition: LineRecord
  hoverStyle: LineRecord
  rectSelectStyle: LineRecord
  emptyStyle: LineRecord
  legendStyle: LineRecord
  dataFilteringStyle: LineRecord
  labelStyle: LineRecord
  itemStyle: LineRecord
  lineStyle: LineRecord
  barStyle: LineRecord
  scatterStyle: LineRecord
  toolTipTrigger: string
  pointerStyle: LineRecord
  toolTipEnabled: boolean
  toolTipOption: LineRecord
  isVisible: string
  bottomPainter: string
  topPainter: string
  handleEvent: string
  xAxisList: LineAxisConfig[]
  yAxisList: LineAxisConfig[]
}
export type DotSeriesData = LineSeriesData
export type DotChartLayout = LineChartLayout

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): DotChartRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as DotChartRecord) : {}
}

export const DOT_CHART_DEFAULT_COLORS = [...LINE_CHART_DEFAULT_COLORS]
export const DOT_CHART_DEFAULT_CATEGORIES = [...LINE_CHART_DEFAULT_CATEGORIES]
export const DOT_CHART_DEFAULT_SERIES = [
  {
    name: 'value',
    displayName: 'value',
    type: 'scatter',
    seriesType: 'scatter',
    data: [...LINE_CHART_DEFAULT_SERIES[0]!.data],
  },
  {
    name: 'value2',
    displayName: 'value2',
    type: 'scatter',
    seriesType: 'scatter',
    data: [...LINE_CHART_DEFAULT_SERIES[1]!.data],
  },
]

export const DEFAULT_DOT_X_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_X_AXIS),
  name: '',
  boundaryMode: true,
}
export const DEFAULT_DOT_Y_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_Y_AXIS),
  name: 'name',
  boundaryMode: true,
  axisLabel: { ...clone(DEFAULT_LINE_AXIS_LABEL), axisGap: 6 },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK), color: 'rgba(0,128,255,0.50)' },
  axisLine: clone(DEFAULT_LINE_AXIS_LINE),
  splitLine: clone(DEFAULT_LINE_SPLIT_LINE),
}
export const DEFAULT_DOT_LOADING_STYLE = DEFAULT_LINE_LOADING_STYLE
export const DEFAULT_DOT_TRANSITION = clone(DEFAULT_LINE_TRANSITION)
export const DEFAULT_DOT_HOVER_STYLE = clone(DEFAULT_LINE_HOVER_STYLE)
export const DEFAULT_DOT_RECT_SELECT_STYLE = clone(DEFAULT_LINE_RECT_SELECT_STYLE)
export const DEFAULT_DOT_EMPTY_STYLE = clone(DEFAULT_LINE_EMPTY_STYLE)
export const DEFAULT_DOT_LEGEND_STYLE = clone(DEFAULT_LINE_LEGEND_STYLE)
export const DEFAULT_DOT_DATA_FILTERING_STYLE = clone(DEFAULT_LINE_DATA_FILTERING_STYLE)
export const DEFAULT_DOT_LABEL_STYLE = clone(DEFAULT_LINE_LABEL_STYLE)
export const DEFAULT_DOT_ITEM_STYLE = clone(DEFAULT_LINE_ITEM_STYLE)
export const DEFAULT_DOT_LINE_STYLE = clone(DEFAULT_LINE_STYLE)
export const DEFAULT_DOT_BAR_STYLE = clone(DEFAULT_LINE_BAR_STYLE)
export const DEFAULT_DOT_SCATTER_STYLE = clone(DEFAULT_LINE_SCATTER_STYLE)
export const DEFAULT_DOT_POINTER_STYLE = clone(DEFAULT_LINE_POINTER_STYLE)
export const DEFAULT_DOT_TOOLTIP_OPTION = clone(DEFAULT_LINE_TOOLTIP_OPTION)

function stripLineOnly(config: LineChartConfig): DotChartConfig {
  const { horizontal: _horizontal, ...rest } = config as LineChartConfig & { horizontal?: boolean }
  void _horizontal
  return rest as DotChartConfig
}

export function createDefaultDotChartConfig(): DotChartConfig {
  const base = stripLineOnly(createDefaultLineChartConfig())
  return {
    ...base,
    colors: [...DOT_CHART_DEFAULT_COLORS],
    loadingStyle: clone(DEFAULT_DOT_LOADING_STYLE),
    transition: clone(DEFAULT_DOT_TRANSITION),
    hoverStyle: clone(DEFAULT_DOT_HOVER_STYLE),
    rectSelectStyle: clone(DEFAULT_DOT_RECT_SELECT_STYLE),
    emptyStyle: clone(DEFAULT_DOT_EMPTY_STYLE),
    legendStyle: clone(DEFAULT_DOT_LEGEND_STYLE),
    dataFilteringStyle: clone(DEFAULT_DOT_DATA_FILTERING_STYLE),
    labelStyle: clone(DEFAULT_DOT_LABEL_STYLE),
    itemStyle: clone(DEFAULT_DOT_ITEM_STYLE),
    lineStyle: clone(DEFAULT_DOT_LINE_STYLE),
    barStyle: clone(DEFAULT_DOT_BAR_STYLE),
    scatterStyle: clone(DEFAULT_DOT_SCATTER_STYLE),
    pointerStyle: clone(DEFAULT_DOT_POINTER_STYLE),
    toolTipOption: clone(DEFAULT_DOT_TOOLTIP_OPTION),
    xAxisList: [clone(DEFAULT_DOT_X_AXIS)],
    yAxisList: [clone(DEFAULT_DOT_Y_AXIS)],
  }
}

export function resolveDotChartConfig(widgetConfig: Record<string, any> | undefined, node?: Node2D): DotChartConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.dotChartConfig)
  const defaults = createDefaultDotChartConfig()
  const merged = {
    ...defaults,
    ...raw,
    loadingStyle: raw.loadingStyle ?? defaults.loadingStyle,
    transition: raw.transition ?? defaults.transition,
    xAxisList: Array.isArray(raw.xAxisList) && raw.xAxisList.length > 0 ? raw.xAxisList : defaults.xAxisList,
    yAxisList: Array.isArray(raw.yAxisList) && raw.yAxisList.length > 0 ? raw.yAxisList : defaults.yAxisList,
  }
  const resolved = resolveLineChartConfig({ lineChartConfig: merged, chartConfig: wc.chartConfig } as Record<string, any>, node)
  return stripLineOnly(resolved)
}

export function toDotLineRenderConfig(config: DotChartConfig): LineChartConfig {
  const hover = asRecord(config.hoverStyle)
  const base = config as LineChartConfig
  return {
    ...base,
    colors: resolveChartThemeColors(config as unknown as Record<string, unknown>, config.colors),
    horizontal: Boolean(config.yAsMainAxis),
    focusStyle: {
      focusable: Boolean(asRecord(config.focusStyle).focusable ?? hover.focusable),
      blurOpacity: Math.max(0, Math.min(1, Number(asRecord(config.focusStyle).blurOpacity ?? hover.blurOpacity ?? 0.5))),
    },
    visualMap: normalizeVisualMap(asRecord(config.visualMap).mode ? config.visualMap : DEFAULT_VISUAL_MAP),
  }
}

export function normalizeDotChartNode(node: Node2D): Node2D {
  const cd = asRecord(node.chartData)
  const categories = Array.isArray(cd.categories) && cd.categories.length > 0
    ? cd.categories.map((v: unknown) => String(v ?? ''))
    : [...DOT_CHART_DEFAULT_CATEGORIES]
  const rawSeries = Array.isArray(cd.series) && cd.series.length > 0
    ? cd.series as Array<Record<string, any>>
    : DOT_CHART_DEFAULT_SERIES
  const series = rawSeries.map((entry, index) => {
    const r = asRecord(entry)
    const type = String(r.type ?? r.seriesType ?? 'scatter') || 'scatter'
    const seriesType = String(r.seriesType ?? type) || type
    return {
      ...r,
      name: String(r.name ?? (index === 0 ? 'value' : `value${index + 1}`)),
      displayName: String(r.displayName ?? r.label ?? r.name ?? (index === 0 ? 'value' : `value${index + 1}`)),
      type,
      seriesType,
      data: Array.isArray(r.data) ? r.data : categories.map(() => 0),
    }
  })
  return {
    ...node,
    chartData: {
      ...(node.chartData ?? { sourceMode: 'static' }),
      categories,
      series: series as NonNullable<Node2D['chartData']>['series'],
    },
  }
}

export function getDotChartSeries(node: Node2D, config: DotChartConfig): DotSeriesData[] {
  const lineConfig = toDotLineRenderConfig(config)
  const baseSeries = getLineSeries(normalizeDotChartNode(node), lineConfig)
  return baseSeries.map((entry, index) => {
    const isTheme = shouldApplyChartTheme(config as unknown as Record<string, unknown>)
    const color = isTheme ? lineConfig.colors[index % Math.max(1, lineConfig.colors.length)] ?? entry.color : entry.color
    return {
      ...entry,
      color,
      scatterStyle: config.seriesModelUseTheme ? clone(asRecord(config.scatterStyle)) : { ...entry.scatterStyle },
      labelStyle: mergeChartLabelStyle(entry, config.labelStyle),
    }
  })
}

export function getDotChartCategories(node: Node2D, config?: DotChartConfig): string[] {
  const resolved = config ?? resolveDotChartConfig(node.widgetConfig ?? {}, node)
  const series = getDotChartSeries(node, resolved)
  return resolveChartMainAxisCategories(getLineCategories(normalizeDotChartNode(node), toDotLineRenderConfig(resolved)), resolved.mainAxisProperty, series)
}

export function resolveDotChartLayout(node: Node2D, config: DotChartConfig, series?: DotSeriesData[]): DotChartLayout {
  const normalized = normalizeDotChartNode(node)
  const lineConfig = toDotLineRenderConfig(config)
  const effectiveSeries = series ?? getDotChartSeries(node, config)
  const categories = resolveChartMainAxisCategories(getLineCategories(normalized, lineConfig), config.mainAxisProperty, effectiveSeries)
  const layoutNode: Node2D = { ...normalized, chartData: { ...(normalized.chartData ?? { sourceMode: 'static' }), categories } }
  return resolveLineChartLayout(layoutNode, lineConfig, effectiveSeries)
}
