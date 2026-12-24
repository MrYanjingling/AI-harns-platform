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
  createDefaultLineChartConfig,
  getLineSeries,
  resolveLineChartConfig,
  resolveLineChartLayout,
  type LineChartConfig,
  type LineAxisConfig,
  type LineChartLayout,
  type LineRecord,
  type LineSeriesData,
} from './lineChartStyle'

export type AreaChartConfig = LineChartConfig
export type AreaRecord = LineRecord
export type AreaSeriesData = LineSeriesData
export type AreaChartLayout = LineChartLayout

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }

export const AREA_CHART_DEFAULT_COLORS = [...LINE_CHART_DEFAULT_COLORS]
export const AREA_CHART_DEFAULT_CATEGORIES = [...LINE_CHART_DEFAULT_CATEGORIES]
export const AREA_CHART_DEFAULT_AREA_COLOR = ['linear', 0.5, 0, 0.5, 1, 0, 'rgba(87,132,255,0.50)', 1, 'rgba(87,132,255,0.00)']
export const AREA_CHART_DEFAULT_ITEM_STYLE: AreaRecord = {
  visible: true, type: 'circle', image: '', width: 5, height: 5, offsetX: 0, offsetY: 0,
  borderWidth: 1, borderColor: '', background: '', getBackground: '', getBorderColor: '', draw: '',
}
export const AREA_CHART_DEFAULT_SERIES = [
  {
    name: 'value',
    displayName: 'value',
    type: 'line',
    seriesType: 'line',
    data: [141, 165, 90, 133, 115, 46, 157],
    areaStyle: { color: [...AREA_CHART_DEFAULT_AREA_COLOR], image: '', origin: 'auto', anotherTag: '', fallColor: '', onBoundary: false },
    itemStyle: { ...AREA_CHART_DEFAULT_ITEM_STYLE },
  },
]

export const STACKED_AREA_CHART_DEFAULT_CATEGORIES = [...AREA_CHART_DEFAULT_CATEGORIES]
export const STACKED_AREA_CHART_DEFAULT_SERIES = [
  {
    name: 'value',
    displayName: 'value',
    type: 'line',
    seriesType: 'line',
    stack: 'total',
    smooth: 0,
    data: [141, 165, 90, 133, 115, 46, 157],
    areaStyle: { color: ['linear', 0.5, 0, 0.5, 1, 0, 'rgba(105,193,242,0.50)', 1, 'rgba(105,193,242,0.00)'], image: '', origin: 'auto', anotherTag: '', fallColor: '', onBoundary: false },
    itemStyle: { ...AREA_CHART_DEFAULT_ITEM_STYLE },
  },
  {
    name: 'value2',
    displayName: 'value2',
    type: 'line',
    seriesType: 'line',
    stack: 'total',
    smooth: 0,
    data: [31, 39, 47, 106, 88, 84, 45],
    areaStyle: { color: ['linear', 0.5, 0, 0.5, 1, 0, 'rgba(66,117,255,0.50)', 1, 'rgba(66,117,255,0.00)'], image: '', origin: 'auto', anotherTag: '', fallColor: '', onBoundary: false },
    itemStyle: { ...AREA_CHART_DEFAULT_ITEM_STYLE },
  },
]

export const DEFAULT_AREA_AXIS_LABEL = clone(DEFAULT_LINE_AXIS_LABEL)
export const DEFAULT_AREA_AXIS_TICK = clone(DEFAULT_LINE_AXIS_TICK)
export const DEFAULT_AREA_AXIS_LINE = clone(DEFAULT_LINE_AXIS_LINE)
export const DEFAULT_AREA_SPLIT_LINE = clone(DEFAULT_LINE_SPLIT_LINE)
export const DEFAULT_AREA_X_AXIS: LineAxisConfig = { ...clone(DEFAULT_LINE_X_AXIS), boundaryMode: true }
export const DEFAULT_AREA_Y_AXIS: LineAxisConfig = { ...clone(DEFAULT_LINE_Y_AXIS), boundaryMode: true }
export const DEFAULT_AREA_LINE_STYLE = clone(DEFAULT_LINE_STYLE)
export const DEFAULT_AREA_ITEM_STYLE = clone(DEFAULT_LINE_ITEM_STYLE)
export const DEFAULT_AREA_AREA_STYLE: AreaRecord = { color: [...AREA_CHART_DEFAULT_AREA_COLOR], image: '', origin: 'auto', anotherTag: '', fallColor: '', onBoundary: false }
export const DEFAULT_AREA_LABEL_STYLE = clone(DEFAULT_LINE_LABEL_STYLE)
export const DEFAULT_AREA_HOVER_STYLE = clone(DEFAULT_LINE_HOVER_STYLE)
export const DEFAULT_AREA_RECT_SELECT_STYLE = clone(DEFAULT_LINE_RECT_SELECT_STYLE)
export const DEFAULT_AREA_EMPTY_STYLE = clone(DEFAULT_LINE_EMPTY_STYLE)
export const DEFAULT_AREA_LEGEND_STYLE: AreaRecord = { ...clone(DEFAULT_LINE_LEGEND_STYLE), visible: false }
export const DEFAULT_AREA_DATA_FILTERING_STYLE = clone(DEFAULT_LINE_DATA_FILTERING_STYLE)
export const DEFAULT_AREA_POINTER_STYLE: AreaRecord = { ...clone(DEFAULT_LINE_POINTER_STYLE), type: 'line', color: 'rgba(104,143,212,0.50)', lineStyle: { ...clone(DEFAULT_LINE_POINTER_STYLE.lineStyle), color: 'rgba(104,143,212,0.50)' } }
export const DEFAULT_AREA_TOOLTIP_OPTION = clone(DEFAULT_LINE_TOOLTIP_OPTION)
export const DEFAULT_AREA_LOADING_STYLE = DEFAULT_LINE_LOADING_STYLE
export const DEFAULT_AREA_TRANSITION = clone(DEFAULT_LINE_TRANSITION)
export const DEFAULT_AREA_BAR_STYLE = clone(DEFAULT_LINE_BAR_STYLE)
export const DEFAULT_AREA_SCATTER_STYLE = clone(DEFAULT_LINE_SCATTER_STYLE)

export function createDefaultAreaChartConfig(): AreaChartConfig {
  const base = createDefaultLineChartConfig()
  return {
    ...base,
    colors: [...AREA_CHART_DEFAULT_COLORS],
    legendStyle: clone(DEFAULT_AREA_LEGEND_STYLE),
    pointerStyle: clone(DEFAULT_AREA_POINTER_STYLE),
    xAxisList: [clone(DEFAULT_AREA_X_AXIS)],
    yAxisList: [clone(DEFAULT_AREA_Y_AXIS)],
  }
}

export function resolveAreaChartConfig(widgetConfig: Record<string, any> | undefined, node?: any): AreaChartConfig {
  const wc = widgetConfig && typeof widgetConfig === 'object' ? widgetConfig : {}
  const raw = wc.areaChartConfig && typeof wc.areaChartConfig === 'object' && !Array.isArray(wc.areaChartConfig) ? wc.areaChartConfig : {}
  const defaults = createDefaultAreaChartConfig()
  const merged = {
    ...defaults,
    ...raw,
    legendStyle: { ...defaults.legendStyle, ...(raw.legendStyle && typeof raw.legendStyle === 'object' ? raw.legendStyle : {}) },
    pointerStyle: { ...defaults.pointerStyle, ...(raw.pointerStyle && typeof raw.pointerStyle === 'object' ? raw.pointerStyle : {}) },
    xAxisList: Array.isArray(raw.xAxisList) ? raw.xAxisList : defaults.xAxisList,
    yAxisList: Array.isArray(raw.yAxisList) ? raw.yAxisList : defaults.yAxisList,
  }
  return resolveLineChartConfig({ ...wc, lineChartConfig: merged }, node)
}

export function getAreaChartSeries(node: any, config: AreaChartConfig): AreaSeriesData[] {
  const stacked = node?.type === 'chart-stacked-area'
  const fallback = stacked ? STACKED_AREA_CHART_DEFAULT_SERIES : AREA_CHART_DEFAULT_SERIES
  const rawSeries = Array.isArray(node?.chartData?.series) && node.chartData.series.length > 0 ? node.chartData.series : fallback
  const normalized = rawSeries.map((entry: unknown) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? { ...(entry as AreaRecord) } : {}
    const type = rec.type ?? rec.seriesType ?? 'line'
    const out: AreaRecord = { ...rec, type, seriesType: rec.seriesType ?? type }
    if (type === 'area' || type === 'line') {
      if (stacked && out.stack === undefined) out.stack = 'total'
      const area = rec.areaStyle && typeof rec.areaStyle === 'object' && !Array.isArray(rec.areaStyle) ? { ...(rec.areaStyle as AreaRecord) } : {}
      if (area.color === undefined || (typeof area.color === 'string' && !area.color.trim())) area.color = [...AREA_CHART_DEFAULT_AREA_COLOR]
      out.areaStyle = area
      if (!rec.itemStyle || typeof rec.itemStyle !== 'object' || Array.isArray(rec.itemStyle)) out.itemStyle = { ...AREA_CHART_DEFAULT_ITEM_STYLE }
    }
    return out
  })
  return getLineSeries({ ...node, chartData: { ...(node?.chartData ?? {}), series: normalized } }, config)
}

export function resolveAreaChartLayout(node: any, config: AreaChartConfig, series?: AreaSeriesData[]): AreaChartLayout {
  return resolveLineChartLayout(node, config, series ?? getAreaChartSeries(node, config))
}
