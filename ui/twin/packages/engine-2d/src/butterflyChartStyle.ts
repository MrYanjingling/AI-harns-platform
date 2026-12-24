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
  createDefaultLineChartConfig,
  getLineCategories,
  getLineSeries,
  resolveLineChartConfig,
  type LineAxisConfig,
  type LineChartConfig,
  type LineRecord,
  type LineSeriesData,
} from './lineChartStyle'

export type ButterflyChartConfig = LineChartConfig & {
  leftBackgroundImage: string
  rightBackgroundImage: string
  mainAxisProperty: string
  seriesModelUseTheme: boolean
}
export type ButterflyRecord = LineRecord
export type ButterflySeriesData = LineSeriesData

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): ButterflyRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as ButterflyRecord) : {}
}

export const BUTTERFLY_CHART_DEFAULT_COLORS = [
  '#69c1f2',
  'rgb(66,117,255)',
  'rgb(20,62,179)',
  'rgb(255,216,59)',
  'rgb(252,182,154)',
  'rgb(98,245,242)',
  '#68d48f',
  'rgb(138,117,255)',
]
export const BUTTERFLY_CHART_DEFAULT_CATEGORIES = ['01', '02', '03', '04', '05', '06', '07']
export const BUTTERFLY_CHART_DEFAULT_SERIES = [
  { name: 'value', displayName: 'value', type: 'bar', seriesType: 'bar', data: [51, 89, 140, 164, 135, 143, 68] },
  { name: 'value2', displayName: 'value2', type: 'bar', seriesType: 'bar', data: [43, 61, 122, 181, 148, 156, 98] },
]
export const DEFAULT_BUTTERFLY_X_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_X_AXIS),
  type: 'value',
  position: 'bottom',
  visible: true,
  bodyGap: 0,
  reverse: true,
  axisLabel: {
    ...clone(DEFAULT_LINE_AXIS_LABEL),
    visible: true,
    avoidLabelOverlap: true,
    font: '12px arial, sans-serif',
    color: 'rgb(121,165,209)',
    axisGap: 10,
  },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK), visible: false, color: 'rgba(0,128,255,0.5)' },
  axisLine: { ...clone(DEFAULT_LINE_AXIS_LINE), visible: false, color: 'rgba(0,128,255,0.5)' },
  splitLine: { ...clone(DEFAULT_LINE_SPLIT_LINE), visible: true, color: 'rgba(145,175,255,0.30)', width: 1, dashOffset: 0 },
} as unknown as LineAxisConfig
export const DEFAULT_BUTTERFLY_Y_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_Y_AXIS),
  type: 'category',
  name: 'name',
  position: 'center',
  reverse: false,
  visible: true,
  extendSize: 0,
  zoomable: false,
  axisLabel: {
    ...clone(DEFAULT_LINE_AXIS_LABEL),
    visible: true,
    avoidLabelOverlap: true,
    interval: 0,
    font: '12px arial, sans-serif',
    color: 'rgb(121,165,209)',
    axisGap: 14,
  },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK), visible: false, length: 3, width: 1 },
  axisLine: { ...clone(DEFAULT_LINE_AXIS_LINE), visible: false, color: 'rgba(0,128,255,0.5)' },
  splitLine: { ...clone(DEFAULT_LINE_SPLIT_LINE), visible: false, width: 1, dashOffset: 0 },
} as unknown as LineAxisConfig

export function createDefaultButterflyChartConfig(): ButterflyChartConfig {
  const base = createDefaultLineChartConfig()
  return {
    ...base,
    colors: [...BUTTERFLY_CHART_DEFAULT_COLORS],
    xAxisList: [clone(DEFAULT_BUTTERFLY_X_AXIS)],
    yAxisList: [clone(DEFAULT_BUTTERFLY_Y_AXIS)],
    barStyle: { ...clone(DEFAULT_LINE_BAR_STYLE), ...clone(base.barStyle), barWidth: 0.5, barGap: 0, categoryPadding: 4 },
    pointerStyle: { ...clone(DEFAULT_LINE_POINTER_STYLE), ...clone(base.pointerStyle), type: 'background', color: 'rgba(99,164,255,0.30)' },
    toolTipTrigger: 'axis',
    seriesModelUseTheme: false,
    leftBackgroundImage: '',
    rightBackgroundImage: '',
    mainAxisProperty: '',
  } as ButterflyChartConfig
}

export function resolveButterflyChartConfig(widgetConfig: Record<string, any> | undefined, node?: any): ButterflyChartConfig {
  const wc = widgetConfig && typeof widgetConfig === 'object' ? widgetConfig : {}
  const raw = asRecord(wc.butterflyChartConfig)
  const defaults = createDefaultButterflyChartConfig()
  const merged = {
    ...defaults,
    ...raw,
    colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? raw.colors : defaults.colors,
    xAxisList: Array.isArray(raw.xAxisList) && raw.xAxisList.length > 0 ? raw.xAxisList : defaults.xAxisList,
    yAxisList: Array.isArray(raw.yAxisList) && raw.yAxisList.length > 0 ? raw.yAxisList : defaults.yAxisList,
    loadingStyle: { ...clone(DEFAULT_LINE_LOADING_STYLE), ...asRecord(raw.loadingStyle) },
    transition: { ...clone(DEFAULT_LINE_TRANSITION), ...asRecord(raw.transition) },
  }
  const resolved = resolveLineChartConfig({ ...wc, lineChartConfig: merged }, node)
  return {
    ...resolved,
    leftBackgroundImage: String(raw.leftBackgroundImage ?? ''),
    rightBackgroundImage: String(raw.rightBackgroundImage ?? ''),
    mainAxisProperty: String(raw.mainAxisProperty ?? ''),
    seriesModelUseTheme: Boolean(raw.seriesModelUseTheme ?? false),
  } as ButterflyChartConfig
}

export function normalizeButterflyChartNode(node: any): any {
  const rawCats = Array.isArray(node?.chartData?.categories) && node.chartData.categories.length > 0 ? node.chartData.categories : BUTTERFLY_CHART_DEFAULT_CATEGORIES
  const rawList = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : BUTTERFLY_CHART_DEFAULT_SERIES
  return {
    ...node,
    chartData: {
      ...(node?.chartData ?? {}),
      categories: rawCats.map((c: unknown) => String(c ?? '')),
      series: rawList.map((s: unknown, i: number) => ({
        ...asRecord(s),
        name: String(asRecord(s).name ?? `value${i === 0 ? '' : i + 1}`),
        type: 'bar',
        seriesType: 'bar',
        data: Array.isArray(asRecord(s).data) ? asRecord(s).data : [],
      })),
    },
  }
}

export function getButterflyChartSeries(node: any, config: ButterflyChartConfig): ButterflySeriesData[] {
  return getLineSeries(normalizeButterflyChartNode(node), config)
}
export function getButterflyChartCategories(node: any): string[] {
  return getLineCategories(normalizeButterflyChartNode(node))
}
