import {
  BAR_CHART_DEFAULT_COLORS,
  createDefaultBarChartConfig,
  type BarChartConfig,
  type BarChartLayout,
  type BarRecord,
  type BarSeriesData,
} from './barChartStyle'
import { getLineSeries, resolveLineChartConfig, resolveLineChartLayout } from './lineChartStyle'

export type BoxplotChartConfig = BarChartConfig
export type BoxplotRecord = BarRecord
export type BoxplotSeriesData = BarSeriesData
export type BoxplotChartLayout = BarChartLayout

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): BoxplotRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as BoxplotRecord) : {}
}

export const BOXPLOT_CHART_DEFAULT_COLORS = [...BAR_CHART_DEFAULT_COLORS]
export const BOXPLOT_CHART_DEFAULT_ROWS = [
  { label: 'Subject1', values: [50, 65, 85, 91, 100, 80] },
  { label: 'Subject2', values: [46, 54, 70, 85, 98] },
  { label: 'Subject3', values: [54, 64, 78, 85, 92] },
  { label: 'Subject4', values: [42, 65, 75, 87, 100] },
  { label: 'Subject5', values: [35, 70, 88, 96, 99] },
]
export const BOXPLOT_CHART_DEFAULT_CATEGORIES = BOXPLOT_CHART_DEFAULT_ROWS.map((r) => r.label)
export const DEFAULT_BOXPLOT_STYLE: BoxplotRecord = {
  fitColors: false,
  width: 20,
  endLineLength: 12,
  upperBackground: '',
  lowerBackground: '',
  borderStyle: { color: '', width: 1, pattern: [], dashOffset: 0, cap: 'butt', join: 'round' },
  medianLineStyle: { color: '', width: 1, pattern: [], dashOffset: 0, cap: 'butt', join: 'round' },
  meanLineStyle: { color: '', width: 1, pattern: [2, 2], dashOffset: 0, cap: 'butt', join: 'round' },
}
export const BOXPLOT_CHART_DEFAULT_SERIES = [
  {
    name: 'value',
    displayName: 'value',
    type: 'boxplot',
    seriesType: 'boxplot',
    data: BOXPLOT_CHART_DEFAULT_ROWS.map((r) => [...r.values]),
    boxplotStyle: clone(DEFAULT_BOXPLOT_STYLE),
  },
]

export function createDefaultBoxplotChartConfig(): BoxplotChartConfig {
  const base = createDefaultBarChartConfig()
  return { ...base, colors: [...BOXPLOT_CHART_DEFAULT_COLORS] }
}

export function resolveBoxplotChartConfig(widgetConfig: Record<string, any> | undefined, node?: any): BoxplotChartConfig {
  const wc = widgetConfig && typeof widgetConfig === 'object' ? widgetConfig : {}
  const raw = asRecord(wc.boxplotChartConfig)
  const defaults = createDefaultBoxplotChartConfig()
  const merged = {
    ...defaults,
    ...raw,
    boxplotStyle: undefined,
    xAxisList: Array.isArray(raw.xAxisList) && raw.xAxisList.length > 0 ? raw.xAxisList : defaults.xAxisList,
    yAxisList: Array.isArray(raw.yAxisList) && raw.yAxisList.length > 0 ? raw.yAxisList : defaults.yAxisList,
  }
  delete merged.boxplotStyle
  return resolveLineChartConfig({ ...wc, lineChartConfig: merged }, node)
}

function rowsForCategories(categories: unknown[], seriesRaw: BoxplotRecord, seriesIndex: number): Array<{ label: string; values: number[] }> {
  const data = Array.isArray(seriesRaw.data) ? seriesRaw.data as unknown[] : []
  return categories.map((cat: unknown, index: number) => {
    const fallback = BOXPLOT_CHART_DEFAULT_ROWS[(index + seriesIndex) % BOXPLOT_CHART_DEFAULT_ROWS.length]!
    const cell = data[index]
    const arr = Array.isArray(cell) ? cell : []
    const values = arr.slice(0, 6).map((v, i) => {
      const fallbackValue = fallback.values[i] ?? fallback.values[fallback.values.length - 1] ?? 0
      return v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? fallbackValue : Number(v)
    })
    while (values.length < 5) values.push(values[values.length - 1] ?? fallback.values[values.length] ?? 0)
    return { label: String(cat ?? `S${index + 1}`), values }
  })
}

export function getBoxplotChartRows(node: any, seriesIndex = 0): Array<{ label: string; values: number[] }> {
  const rawCats = Array.isArray(node?.chartData?.categories) && node.chartData.categories.length > 0 ? node.chartData.categories : BOXPLOT_CHART_DEFAULT_CATEGORIES
  const rawList: unknown[] = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : BOXPLOT_CHART_DEFAULT_SERIES
  const seriesRaw = asRecord(rawList[seriesIndex] ?? rawList[0] ?? BOXPLOT_CHART_DEFAULT_SERIES[0] ?? {})
  return rowsForCategories(rawCats, seriesRaw, seriesIndex)
}

export function normalizeBoxplotChartNode(node: any): any {
  const rawCats = Array.isArray(node?.chartData?.categories) && node.chartData.categories.length > 0 ? node.chartData.categories : BOXPLOT_CHART_DEFAULT_CATEGORIES
  const rawList: unknown[] = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : BOXPLOT_CHART_DEFAULT_SERIES
  const categories = rawCats.map((cat: unknown, index: number) => String(cat ?? `S${index + 1}`))
  const seriesList = rawList.map((entry, index) => {
    const baseRaw = asRecord(entry)
    const rows = rowsForCategories(categories, baseRaw, index)
    const style = {
      ...clone(DEFAULT_BOXPLOT_STYLE),
      ...asRecord(baseRaw.boxplotStyle),
      borderStyle: { ...clone(DEFAULT_BOXPLOT_STYLE.borderStyle), ...asRecord(asRecord(baseRaw.boxplotStyle).borderStyle) },
      medianLineStyle: { ...clone(DEFAULT_BOXPLOT_STYLE.medianLineStyle), ...asRecord(asRecord(baseRaw.boxplotStyle).medianLineStyle) },
      meanLineStyle: { ...clone(DEFAULT_BOXPLOT_STYLE.meanLineStyle), ...asRecord(asRecord(baseRaw.boxplotStyle).meanLineStyle) },
    }
    return {
      ...baseRaw,
      name: baseRaw.name ?? `value${index === 0 ? '' : index + 1}`,
      displayName: baseRaw.displayName ?? baseRaw.name ?? `value${index === 0 ? '' : index + 1}`,
      type: 'boxplot',
      seriesType: 'boxplot',
      data: rows.map((r) => r.values[4] ?? 0),
      boxplotStyle: style,
      boxplotRows: rows,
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

export function getBoxplotChartSeries(node: any, config: BoxplotChartConfig): BoxplotSeriesData[] {
  return getLineSeries(normalizeBoxplotChartNode(node), config)
}

export function resolveBoxplotChartLayout(node: any, config: BoxplotChartConfig, series?: BoxplotSeriesData[]): BoxplotChartLayout {
  return resolveLineChartLayout(normalizeBoxplotChartNode(node), config, series ?? getBoxplotChartSeries(node, config))
}
