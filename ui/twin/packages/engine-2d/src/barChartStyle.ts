import {
  DEFAULT_LINE_BAR_STYLE,
  DEFAULT_LINE_X_AXIS,
  DEFAULT_LINE_LOADING_STYLE,
  DEFAULT_LINE_POINTER_STYLE,
  DEFAULT_LINE_TRANSITION,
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
import { mergeChartLabelStyle, resolveChartMainAxisCategories, resolveChartThemeColors, shouldApplyChartTheme } from './chartCommon'

export type BarChartConfig = LineChartConfig
export type BarRecord = LineRecord
export type BarSeriesData = LineSeriesData
export type BarChartLayout = LineChartLayout

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): BarRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as BarRecord) : {}
}

export const BAR_CHART_DEFAULT_COLORS = [...LINE_CHART_DEFAULT_COLORS]
export const BAR_CHART_DEFAULT_CATEGORIES = [...LINE_CHART_DEFAULT_CATEGORIES]
export const BAR_CHART_DEFAULT_SERIES = [
  {
    name: 'value',
    displayName: 'value',
    type: 'bar',
    seriesType: 'bar',
    data: [...LINE_CHART_DEFAULT_SERIES[0]!.data],
  },
  {
    name: 'value2',
    displayName: 'value2',
    type: 'bar',
    seriesType: 'bar',
    data: [...LINE_CHART_DEFAULT_SERIES[1]!.data],
  },
]

export const STACKED_COLUMN_CHART_DEFAULT_CATEGORIES = [...BAR_CHART_DEFAULT_CATEGORIES]
export const STACKED_COLUMN_CHART_DEFAULT_SERIES = BAR_CHART_DEFAULT_SERIES.map((s) => ({ ...s, stack: 'total', data: [...s.data] }))

export const HISTOGRAM_CHART_DEFAULT_CATEGORIES = ['[0,1]', '[1,3]', '[3,4]', '[4,7]', '[7,8]', '[8,10]']
export const HISTOGRAM_CHART_DEFAULT_SERIES = [
  { name: 'value', displayName: 'value', type: 'histogram', seriesType: 'histogram', data: [141, 165, 165, 65, 115, 46] },
]

export const DEFAULT_BAR_BAR_STYLE: BarRecord = {
  ...clone(DEFAULT_LINE_BAR_STYLE),
  barWidth: 0.5,
  barGap: 2,
  categoryPadding: 5,
  containerVisible: false,
  containerOpacity: 0.15,
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}
export const DEFAULT_STACKED_COLUMN_BAR_STYLE: BarRecord = {
  ...clone(DEFAULT_BAR_BAR_STYLE),
  barGap: 0,
  categoryPadding: 5,
}
export const DEFAULT_HISTOGRAM_BAR_STYLE: BarRecord = {
  ...clone(DEFAULT_BAR_BAR_STYLE),
  barWidth: 1,
  barGap: 0,
  categoryPadding: 0,
}
export const DEFAULT_HISTOGRAM_X_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_X_AXIS),
  type: 'value',
  name: '横轴对象1',
  position: 'bottom',
  boundaryMode: true,
}
export const DEFAULT_BAR_POINTER_STYLE = clone(DEFAULT_LINE_POINTER_STYLE)
export const DEFAULT_BAR_LOADING_STYLE = DEFAULT_LINE_LOADING_STYLE
export const DEFAULT_BAR_TRANSITION = clone(DEFAULT_LINE_TRANSITION)

export function createDefaultBarChartConfig(mode: 'bar' | 'stacked-column' | 'histogram' = 'bar'): BarChartConfig {
  const base = createDefaultLineChartConfig()
  return {
    ...base,
    colors: [...BAR_CHART_DEFAULT_COLORS],
    barStyle: clone(mode === 'histogram' ? DEFAULT_HISTOGRAM_BAR_STYLE : mode === 'stacked-column' ? DEFAULT_STACKED_COLUMN_BAR_STYLE : DEFAULT_BAR_BAR_STYLE),
    pointerStyle: clone(DEFAULT_BAR_POINTER_STYLE),
    loadingStyle: clone(DEFAULT_BAR_LOADING_STYLE),
    transition: clone(DEFAULT_BAR_TRANSITION),
    ...(mode === 'histogram' ? { xAxisList: [clone(DEFAULT_HISTOGRAM_X_AXIS)] } : {}),
  }
}

export function resolveBarChartConfig(widgetConfig: Record<string, any> | undefined, node?: any): BarChartConfig {
  const wc = widgetConfig && typeof widgetConfig === 'object' ? widgetConfig : {}
  const raw = asRecord(wc.barChartConfig)
  const defaults = createDefaultBarChartConfig(node?.type === 'chart-stacked-column' ? 'stacked-column' : node?.type === 'chart-histogram' ? 'histogram' : 'bar')
  const merged = {
    ...defaults,
    ...raw,
    barStyle: { ...clone(defaults.barStyle), ...asRecord(raw.barStyle) },
    xAxisList: Array.isArray(raw.xAxisList) && raw.xAxisList.length > 0 ? raw.xAxisList : defaults.xAxisList,
    yAxisList: Array.isArray(raw.yAxisList) && raw.yAxisList.length > 0 ? raw.yAxisList : defaults.yAxisList,
  }
  const resolved = resolveLineChartConfig({ ...wc, lineChartConfig: merged }, node)
  return {
    ...resolved,
    horizontal: Boolean(resolved.horizontal) !== Boolean(resolved.yAsMainAxis),
    colors: resolveChartThemeColors(resolved as unknown as Record<string, unknown>, resolved.colors),
  }
}

export function getBarChartSeries(node: any, config: BarChartConfig): BarSeriesData[] {
  const stacked = node?.type === 'chart-stacked-column'
  const histogram = node?.type === 'chart-histogram'
  const fallback = histogram ? HISTOGRAM_CHART_DEFAULT_SERIES : stacked ? STACKED_COLUMN_CHART_DEFAULT_SERIES : BAR_CHART_DEFAULT_SERIES
  const rawSeries = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : fallback
  const normalized = rawSeries.map((entry: unknown) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? { ...(entry as BarRecord) } : {}
    const type = rec.type ?? rec.seriesType ?? (histogram ? 'histogram' : 'bar')
    const out: BarRecord = { ...rec, type, seriesType: rec.seriesType ?? type }
    if (stacked && type === 'bar' && out.stack === undefined) out.stack = 'total'
    return out
  })
  const list = getLineSeries({ ...node, chartData: { ...(node?.chartData ?? {}), series: normalized } }, config)
  return list.map((entry, index) => {
    const isTheme = shouldApplyChartTheme(config as unknown as Record<string, unknown>)
    const color = isTheme ? config.colors[index % Math.max(1, config.colors.length)] ?? entry.color : entry.color
    return {
      ...entry,
      color,
      barStyle: config.seriesModelUseTheme ? clone(asRecord(config.barStyle)) : { ...entry.barStyle },
      labelStyle: mergeChartLabelStyle(entry, config.labelStyle),
    }
  })
}

export function resolveBarChartLayout(node: any, config: BarChartConfig, series?: BarSeriesData[]): BarChartLayout {
  const effectiveSeries = series ?? getBarChartSeries(node, config)
  const categories = resolveChartMainAxisCategories(getLineCategories(node), config.mainAxisProperty, effectiveSeries)
  const layoutNode = { ...node, chartData: { ...(node?.chartData ?? {}), categories } }
  return resolveLineChartLayout(layoutNode, config, effectiveSeries)
}

export { getLineCategories }
export type { LineAxisConfig }
