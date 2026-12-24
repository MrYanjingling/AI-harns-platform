import {
  BAR_CHART_DEFAULT_COLORS,
  createDefaultBarChartConfig,
  type BarChartConfig,
  type BarChartLayout,
  type BarRecord,
  type BarSeriesData,
} from './barChartStyle'
import { getLineSeries, resolveLineChartConfig, resolveLineChartLayout } from './lineChartStyle'

export type CandlestickChartConfig = BarChartConfig
export type CandlestickRecord = BarRecord
export type CandlestickSeriesData = BarSeriesData
export type CandlestickChartLayout = BarChartLayout

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): CandlestickRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as CandlestickRecord) : {}
}

export const CANDLESTICK_CHART_DEFAULT_COLORS = [...BAR_CHART_DEFAULT_COLORS]
export const CANDLESTICK_CHART_DEFAULT_ROWS = [
  { label: '10-09', high: 31.7, low: 20, open: 28.8, close: 24 },
  { label: '10-10', high: 30.7, low: 24.6, open: 28.2, close: 27 },
  { label: '10-14', high: 28, low: 22.5, open: 24.8, close: 25.9 },
  { label: '10-15', high: 25.4, low: 17.7, open: 24.2, close: 18.5 },
  { label: '10-16', high: 19.9, low: 16.55, open: 18.55, close: 17.95 },
  { label: '10-17', high: 19.9, low: 13.6, open: 17.9, close: 14.15 },
  { label: '10-19', high: 20.3, low: 12.85, open: 13.55, close: 18.6 },
]
export const CANDLESTICK_CHART_DEFAULT_CATEGORIES = CANDLESTICK_CHART_DEFAULT_ROWS.map((r) => r.label)
export const DEFAULT_CANDLESTICK_STYLE: CandlestickRecord = {
  width: 8,
  negativeColor: 'rgb(48,242,120)',
  lineStyle: { color: '', width: 2, pattern: [], dashOffset: 0, cap: 'butt' },
}
export const CANDLESTICK_CHART_DEFAULT_SERIES = [
  {
    name: 'value',
    displayName: 'value',
    type: 'candlestick',
    seriesType: 'candlestick',
    data: CANDLESTICK_CHART_DEFAULT_ROWS.map((r) => [r.high, r.low, r.open, r.close]),
    candlestickStyle: clone(DEFAULT_CANDLESTICK_STYLE),
  },
]

export function createDefaultCandlestickChartConfig(): CandlestickChartConfig {
  const base = createDefaultBarChartConfig()
  return { ...base, colors: [...CANDLESTICK_CHART_DEFAULT_COLORS] }
}

export function resolveCandlestickChartConfig(widgetConfig: Record<string, any> | undefined, node?: any): CandlestickChartConfig {
  const wc = widgetConfig && typeof widgetConfig === 'object' ? widgetConfig : {}
  const raw = asRecord(wc.candlestickChartConfig)
  const defaults = createDefaultCandlestickChartConfig()
  const merged = {
    ...defaults,
    ...raw,
    candlestickStyle: undefined,
    xAxisList: Array.isArray(raw.xAxisList) && raw.xAxisList.length > 0 ? raw.xAxisList : defaults.xAxisList,
    yAxisList: Array.isArray(raw.yAxisList) && raw.yAxisList.length > 0 ? raw.yAxisList : defaults.yAxisList,
  }
  delete merged.candlestickStyle
  return resolveLineChartConfig({ ...wc, lineChartConfig: merged }, node)
}

function rowsForCategories(categories: unknown[], seriesRaw: CandlestickRecord, seriesIndex: number): Array<{ label: string; open: number; close: number; low: number; high: number }> {
  const data = Array.isArray(seriesRaw.data) ? seriesRaw.data as unknown[] : []
  return categories.map((cat: unknown, index: number) => {
    const fallback = CANDLESTICK_CHART_DEFAULT_ROWS[(index + seriesIndex) % CANDLESTICK_CHART_DEFAULT_ROWS.length]!
    const cell = data[index]
    const arr = Array.isArray(cell) ? cell : []
    const n = (i: number, fallbackValue: number) => {
      const v = arr[i]
      return v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? fallbackValue : Number(v)
    }
    return {
      label: String(cat ?? `D${index + 1}`),
      high: n(0, fallback.high),
      low: n(1, fallback.low),
      open: n(2, fallback.open),
      close: n(3, fallback.close),
    }
  })
}

export function getCandlestickChartRows(node: any, seriesIndex = 0): Array<{ label: string; open: number; close: number; low: number; high: number }> {
  const rawCats = Array.isArray(node?.chartData?.categories) && node.chartData.categories.length > 0 ? node.chartData.categories : CANDLESTICK_CHART_DEFAULT_CATEGORIES
  const rawList: unknown[] = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : CANDLESTICK_CHART_DEFAULT_SERIES
  const seriesRaw = asRecord(rawList[seriesIndex] ?? rawList[0] ?? CANDLESTICK_CHART_DEFAULT_SERIES[0] ?? {})
  return rowsForCategories(rawCats, seriesRaw, seriesIndex)
}

export function normalizeCandlestickChartNode(node: any): any {
  const rawCats = Array.isArray(node?.chartData?.categories) && node.chartData.categories.length > 0 ? node.chartData.categories : CANDLESTICK_CHART_DEFAULT_CATEGORIES
  const rawList: unknown[] = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : CANDLESTICK_CHART_DEFAULT_SERIES
  const categories = rawCats.map((cat: unknown, index: number) => String(cat ?? `D${index + 1}`))
  const seriesList = rawList.map((entry, index) => {
    const baseRaw = asRecord(entry)
    const rows = rowsForCategories(categories, baseRaw, index)
    const style = { ...clone(DEFAULT_CANDLESTICK_STYLE), ...asRecord(baseRaw.candlestickStyle), lineStyle: { ...clone(DEFAULT_CANDLESTICK_STYLE.lineStyle), ...asRecord(asRecord(baseRaw.candlestickStyle).lineStyle) } }
    return {
      ...baseRaw,
      name: baseRaw.name ?? `value${index === 0 ? '' : index + 1}`,
      displayName: baseRaw.displayName ?? baseRaw.name ?? `value${index === 0 ? '' : index + 1}`,
      type: 'candlestick',
      seriesType: 'candlestick',
      data: rows.map((r) => r.close),
      candlestickStyle: style,
      ohlcRows: rows,
    }
  })
  return {
    ...node,
    chartData: {
      ...(node?.chartData ?? {}),
      categories,
      series: seriesList,
    },
  }
}

export function getCandlestickChartSeries(node: any, config: CandlestickChartConfig): CandlestickSeriesData[] {
  return getLineSeries(normalizeCandlestickChartNode(node), config)
}

export function resolveCandlestickChartLayout(node: any, config: CandlestickChartConfig, series?: CandlestickSeriesData[]): CandlestickChartLayout {
  return resolveLineChartLayout(normalizeCandlestickChartNode(node), config, series ?? getCandlestickChartSeries(node, config))
}
