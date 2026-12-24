import {
  DEFAULT_LINE_AXIS_LABEL,
  DEFAULT_LINE_AXIS_LINE,
  DEFAULT_LINE_AXIS_TICK,
  DEFAULT_LINE_BAR_STYLE,
  DEFAULT_LINE_LOADING_STYLE,
  DEFAULT_LINE_POINTER_STYLE,
  DEFAULT_LINE_SPLIT_LINE,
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
import { mergeChartLabelStyle, resolveChartMainAxisCategories, resolveChartThemeColors, shouldApplyChartTheme } from './chartCommon'

export type HBarChartConfig = LineChartConfig
export type HBarRecord = LineRecord
export type HBarSeriesData = LineSeriesData
export type HBarChartLayout = LineChartLayout

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): HBarRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as HBarRecord) : {}
}

export const HBAR_CHART_DEFAULT_COLORS = [...LINE_CHART_DEFAULT_COLORS]
export const HBAR_CHART_DEFAULT_CATEGORIES = [...LINE_CHART_DEFAULT_CATEGORIES]
export const HBAR_CHART_DEFAULT_SERIES = [
  { name: 'value', displayName: 'value', type: 'bar', seriesType: 'bar', data: [...LINE_CHART_DEFAULT_SERIES[0]!.data] },
  { name: 'value2', displayName: 'value2', type: 'bar', seriesType: 'bar', data: [...LINE_CHART_DEFAULT_SERIES[1]!.data] },
]

export const STACKED_HBAR_CHART_DEFAULT_CATEGORIES = [...HBAR_CHART_DEFAULT_CATEGORIES]
export const STACKED_HBAR_CHART_DEFAULT_SERIES = HBAR_CHART_DEFAULT_SERIES.map((s) => ({ ...s, stack: 'total', data: [...s.data] }))

export const PERCENT_HBAR_CHART_DEFAULT_CATEGORIES = [...HBAR_CHART_DEFAULT_CATEGORIES]
export const PERCENT_HBAR_CHART_DEFAULT_SERIES = HBAR_CHART_DEFAULT_SERIES.map((s) => ({ ...s, type: 'percentBar', seriesType: 'percentBar', data: [...s.data] }))

export const DEFAULT_HBAR_X_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_X_AXIS),
  type: 'value',
  name: '',
  position: 'bottom',
  boundaryMode: true,
  axisLabel: { ...clone(DEFAULT_LINE_AXIS_LABEL), axisGap: 10 },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK), visible: false, color: 'rgba(0,128,255,0.50)' },
  axisLine: { ...clone(DEFAULT_LINE_AXIS_LINE), visible: false },
  splitLine: { ...clone(DEFAULT_LINE_SPLIT_LINE), visible: true },
}
export const DEFAULT_HBAR_Y_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_Y_AXIS),
  type: 'category',
  name: 'name',
  position: 'left',
  bodyGap: 6,
  boundaryMode: true,
  axisLabel: { ...clone(DEFAULT_LINE_AXIS_LABEL), axisGap: 6 },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK), visible: false, color: 'rgba(0,128,255,0.50)' },
  axisLine: { ...clone(DEFAULT_LINE_AXIS_LINE), visible: false },
  splitLine: { ...clone(DEFAULT_LINE_SPLIT_LINE), visible: false },
}
export const DEFAULT_HBAR_BAR_STYLE: HBarRecord = {
  ...clone(DEFAULT_LINE_BAR_STYLE),
  barWidth: 0.5,
  barGap: 1,
  categoryPadding: 0,
}
export const DEFAULT_STACKED_HBAR_BAR_STYLE: HBarRecord = {
  ...clone(DEFAULT_HBAR_BAR_STYLE),
  barGap: 0,
  categoryPadding: 0,
}
export const DEFAULT_PERCENT_HBAR_X_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_HBAR_X_AXIS),
  min: 0,
  max: 100,
}
export const DEFAULT_PERCENT_HBAR_BAR_STYLE: HBarRecord = {
  ...clone(DEFAULT_HBAR_BAR_STYLE),
  barWidth: 0.5,
  barGap: 0,
  categoryPadding: 0,
}
export const DEFAULT_HBAR_POINTER_STYLE = clone(DEFAULT_LINE_POINTER_STYLE)
export const DEFAULT_HBAR_LOADING_STYLE = DEFAULT_LINE_LOADING_STYLE
export const DEFAULT_HBAR_TRANSITION = clone(DEFAULT_LINE_TRANSITION)

export function createDefaultHBarChartConfig(mode: 'hbar' | 'stacked' | 'percent' = 'hbar'): HBarChartConfig {
  const base = createDefaultLineChartConfig()
  return {
    ...base,
    horizontal: true,
    colors: [...HBAR_CHART_DEFAULT_COLORS],
    barStyle: clone(mode === 'percent' ? DEFAULT_PERCENT_HBAR_BAR_STYLE : mode === 'stacked' ? DEFAULT_STACKED_HBAR_BAR_STYLE : DEFAULT_HBAR_BAR_STYLE),
    pointerStyle: clone(DEFAULT_HBAR_POINTER_STYLE),
    loadingStyle: clone(DEFAULT_HBAR_LOADING_STYLE),
    transition: clone(DEFAULT_HBAR_TRANSITION),
    xAxisList: [clone(mode === 'percent' ? DEFAULT_PERCENT_HBAR_X_AXIS : DEFAULT_HBAR_X_AXIS)],
    yAxisList: [clone(DEFAULT_HBAR_Y_AXIS)],
  }
}

export function resolveHBarChartConfig(widgetConfig: Record<string, any> | undefined, node?: any): HBarChartConfig {
  const wc = widgetConfig && typeof widgetConfig === 'object' ? widgetConfig : {}
  const raw = asRecord(wc.hbarChartConfig)
  const defaults = createDefaultHBarChartConfig(node?.type === 'chart-stacked-hbar' ? 'stacked' : node?.type === 'chart-percent-hbar' ? 'percent' : 'hbar')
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

export function getHBarChartSeries(node: any, config: HBarChartConfig): HBarSeriesData[] {
  const stacked = node?.type === 'chart-stacked-hbar'
  const percent = node?.type === 'chart-percent-hbar'
  const fallback = percent ? PERCENT_HBAR_CHART_DEFAULT_SERIES : stacked ? STACKED_HBAR_CHART_DEFAULT_SERIES : HBAR_CHART_DEFAULT_SERIES
  const rawSeries = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : fallback
  const normalized = rawSeries.map((entry: unknown) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? { ...(entry as HBarRecord) } : {}
    const type = rec.type ?? rec.seriesType ?? (percent ? 'percentBar' : 'bar')
    const out: HBarRecord = { ...rec, type, seriesType: rec.seriesType ?? type }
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

export function resolveHBarChartLayout(node: any, config: HBarChartConfig, series?: HBarSeriesData[]): HBarChartLayout {
  const effectiveSeries = series ?? getHBarChartSeries(node, config)
  const categories = resolveChartMainAxisCategories(getLineCategories(node), config.mainAxisProperty, effectiveSeries)
  const layoutNode = { ...node, chartData: { ...(node?.chartData ?? {}), categories } }
  return resolveLineChartLayout(layoutNode, config, effectiveSeries)
}

export { getLineCategories }
