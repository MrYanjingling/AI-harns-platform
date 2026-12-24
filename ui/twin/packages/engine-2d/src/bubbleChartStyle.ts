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

export type BubbleChartRecord = LineRecord
export type BubbleColor = string | unknown[]

export interface BubbleChartConfig {
  [key: string]: unknown
  themeClass: string
  colors: BubbleColor[]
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

export type BubbleSeriesData = LineSeriesData
export type BubbleChartLayout = LineChartLayout

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function asRecord(v: unknown): BubbleChartRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as BubbleChartRecord) : {}
}
function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}

export const BUBBLE_CHART_DEFAULT_COLORS: BubbleColor[] = [
  ['radial', 0.5, 0.5, 0.5, 0.00435, 'rgb(105,222,255)', 0.9913, 'rgba(105,222,255,0.30)'],
  'rgb(60,98,232)',
  'rgb(0,153,255)',
  'rgb(105,222,255)',
  'rgb(104,212,143)',
  'rgb(255,145,145)',
  'rgb(255,201,211)',
  'rgb(255,179,79)',
  'rgb(255,208,69)',
]

export const BUBBLE_CHART_DEFAULT_CATEGORIES = [...LINE_CHART_DEFAULT_CATEGORIES]

export const BUBBLE_CHART_DEFAULT_SERIES = [
  {
    name: 'value',
    displayName: 'value',
    type: 'scatter',
    seriesType: 'scatter',
    data: [...LINE_CHART_DEFAULT_SERIES[0]!.data],
    scatterStyle: {
      size: 5,
      maxSize: 50,
      borderWidth: 1,
    },
  },
]

export const DEFAULT_BUBBLE_X_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_X_AXIS),
  name: '',
  boundaryMode: true,
  axisLabel: { ...clone(DEFAULT_LINE_AXIS_LABEL), axisGap: 10 },
  axisTick: clone(DEFAULT_LINE_AXIS_TICK),
  axisLine: clone(DEFAULT_LINE_AXIS_LINE),
  splitLine: clone(DEFAULT_LINE_SPLIT_LINE),
}

export const DEFAULT_BUBBLE_Y_AXIS: LineAxisConfig = {
  ...clone(DEFAULT_LINE_Y_AXIS),
  name: 'name',
  boundaryMode: true,
  axisLabel: { ...clone(DEFAULT_LINE_AXIS_LABEL), axisGap: 6 },
  axisTick: { ...clone(DEFAULT_LINE_AXIS_TICK), color: 'rgba(0,128,255,0.50)' },
  axisLine: clone(DEFAULT_LINE_AXIS_LINE),
  splitLine: clone(DEFAULT_LINE_SPLIT_LINE),
}

export const DEFAULT_BUBBLE_LOADING_STYLE = DEFAULT_LINE_LOADING_STYLE
export const DEFAULT_BUBBLE_TRANSITION = clone(DEFAULT_LINE_TRANSITION)
export const DEFAULT_BUBBLE_HOVER_STYLE = clone(DEFAULT_LINE_HOVER_STYLE)
export const DEFAULT_BUBBLE_RECT_SELECT_STYLE = clone(DEFAULT_LINE_RECT_SELECT_STYLE)
export const DEFAULT_BUBBLE_EMPTY_STYLE = clone(DEFAULT_LINE_EMPTY_STYLE)
export const DEFAULT_BUBBLE_LEGEND_STYLE: LineRecord = { ...clone(DEFAULT_LINE_LEGEND_STYLE), visible: false }
export const DEFAULT_BUBBLE_DATA_FILTERING_STYLE = clone(DEFAULT_LINE_DATA_FILTERING_STYLE)
export const DEFAULT_BUBBLE_LABEL_STYLE = clone(DEFAULT_LINE_LABEL_STYLE)
export const DEFAULT_BUBBLE_ITEM_STYLE = clone(DEFAULT_LINE_ITEM_STYLE)
export const DEFAULT_BUBBLE_LINE_STYLE = clone(DEFAULT_LINE_STYLE)
export const DEFAULT_BUBBLE_BAR_STYLE = clone(DEFAULT_LINE_BAR_STYLE)
export const DEFAULT_BUBBLE_SCATTER_STYLE = clone(DEFAULT_LINE_SCATTER_STYLE)
export const DEFAULT_BUBBLE_POINTER_STYLE = clone(DEFAULT_LINE_POINTER_STYLE)
export const DEFAULT_BUBBLE_TOOLTIP_OPTION = clone(DEFAULT_LINE_TOOLTIP_OPTION)

function stripLineOnly(config: LineChartConfig): BubbleChartConfig {
  const { horizontal: _horizontal, ...rest } = config as LineChartConfig & { horizontal?: boolean }
  void _horizontal
  return {
    ...rest,
    colors: rest.colors as unknown as BubbleColor[],
  } as BubbleChartConfig
}

export function normalizeBubbleColors(raw: unknown): BubbleColor[] {
  if (!Array.isArray(raw) || raw.length === 0) return clone(BUBBLE_CHART_DEFAULT_COLORS)
  return raw
    .map((entry) => (Array.isArray(entry) ? clone(entry) : String(entry ?? '')))
    .filter((entry) => (Array.isArray(entry) ? entry.length > 0 : Boolean(entry))) as BubbleColor[]
}

export function createDefaultBubbleChartConfig(): BubbleChartConfig {
  const base = stripLineOnly(createDefaultLineChartConfig())
  return {
    ...base,
    colors: clone(BUBBLE_CHART_DEFAULT_COLORS),
    toolTipTrigger: 'item',
    loadingStyle: clone(DEFAULT_BUBBLE_LOADING_STYLE),
    transition: clone(DEFAULT_BUBBLE_TRANSITION),
    hoverStyle: clone(DEFAULT_BUBBLE_HOVER_STYLE),
    rectSelectStyle: clone(DEFAULT_BUBBLE_RECT_SELECT_STYLE),
    emptyStyle: clone(DEFAULT_BUBBLE_EMPTY_STYLE),
    legendStyle: clone(DEFAULT_BUBBLE_LEGEND_STYLE),
    dataFilteringStyle: clone(DEFAULT_BUBBLE_DATA_FILTERING_STYLE),
    labelStyle: clone(DEFAULT_BUBBLE_LABEL_STYLE),
    itemStyle: clone(DEFAULT_BUBBLE_ITEM_STYLE),
    lineStyle: clone(DEFAULT_BUBBLE_LINE_STYLE),
    barStyle: clone(DEFAULT_BUBBLE_BAR_STYLE),
    scatterStyle: clone(DEFAULT_BUBBLE_SCATTER_STYLE),
    pointerStyle: clone(DEFAULT_BUBBLE_POINTER_STYLE),
    toolTipOption: clone(DEFAULT_BUBBLE_TOOLTIP_OPTION),
    xAxisList: [clone(DEFAULT_BUBBLE_X_AXIS)],
    yAxisList: [clone(DEFAULT_BUBBLE_Y_AXIS)],
  }
}

export function resolveBubbleChartConfig(widgetConfig: Record<string, any> | undefined, node?: Node2D): BubbleChartConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.bubbleChartConfig)
  const defaults = createDefaultBubbleChartConfig()
  const colors = normalizeBubbleColors(raw.colors ?? defaults.colors)
  const merged = {
    ...defaults,
    ...raw,
    colors: defaults.colors.map(() => '#69c1f2'),
    loadingStyle: raw.loadingStyle ?? defaults.loadingStyle,
    transition: raw.transition ?? defaults.transition,
    xAxisList: Array.isArray(raw.xAxisList) && raw.xAxisList.length > 0 ? raw.xAxisList : defaults.xAxisList,
    yAxisList: Array.isArray(raw.yAxisList) && raw.yAxisList.length > 0 ? raw.yAxisList : defaults.yAxisList,
  }
  const resolved = resolveLineChartConfig({ lineChartConfig: merged, chartConfig: wc.chartConfig } as Record<string, any>, node)
  const rawLegend = asRecord(raw.legendStyle)
  const resolvedLegend = resolved.legendStyle
  const legendStyle: LineRecord = {
    ...clone(DEFAULT_BUBBLE_LEGEND_STYLE),
    ...resolvedLegend,
    visible: rawLegend.visible !== undefined ? bool(rawLegend.visible, false) : false,
    labelStyle: { ...clone(DEFAULT_BUBBLE_LEGEND_STYLE.labelStyle), ...asRecord(resolvedLegend.labelStyle) },
    itemStyle: { ...clone(DEFAULT_BUBBLE_LEGEND_STYLE.itemStyle), ...asRecord(resolvedLegend.itemStyle) },
    iconStyle: { ...clone(DEFAULT_BUBBLE_LEGEND_STYLE.iconStyle), ...asRecord(resolvedLegend.iconStyle) },
    hoverStyle: { ...clone(DEFAULT_BUBBLE_LEGEND_STYLE.hoverStyle), ...asRecord(resolvedLegend.hoverStyle) },
    invisibleStyle: { ...clone(DEFAULT_BUBBLE_LEGEND_STYLE.invisibleStyle), ...asRecord(resolvedLegend.invisibleStyle) },
    scrollbarStyle: { ...clone(DEFAULT_BUBBLE_LEGEND_STYLE.scrollbarStyle), ...asRecord(resolvedLegend.scrollbarStyle) },
  }
  return {
    ...stripLineOnly(resolved),
    colors,
    legendStyle,
    toolTipTrigger: String(resolved.toolTipTrigger ?? 'item') || 'item',
  } as BubbleChartConfig
}

function shouldUseHorizontalBubbleLayout(config: BubbleChartConfig): boolean {
  const xType = String(config.xAxisList?.[0]?.type ?? 'category').trim()
  const yType = String(config.yAxisList?.[0]?.type ?? 'value').trim()
  const valueLike = (t: string) => t === 'value' || t === 'log'
  return (Boolean(config.yAsMainAxis) && valueLike(xType) && valueLike(yType)) || yType === 'category' || yType === 'time'
}

export function toBubbleLineRenderConfig(config: BubbleChartConfig): LineChartConfig {
  const hover = asRecord(config.hoverStyle)
  const base = config as unknown as LineChartConfig
  return {
    ...base,
    colors: config.colors as unknown as string[],
    horizontal: shouldUseHorizontalBubbleLayout(config),
    focusStyle: {
      focusable: Boolean(asRecord(config.focusStyle).focusable ?? hover.focusable),
      blurOpacity: Math.max(0, Math.min(1, Number(asRecord(config.focusStyle).blurOpacity ?? hover.blurOpacity ?? 0.5))),
    },
    visualMap: normalizeVisualMap(asRecord(config.visualMap).mode ? config.visualMap : DEFAULT_VISUAL_MAP),
    toolTipTrigger: String(config.toolTipTrigger ?? 'item') || 'item',
  }
}

export function normalizeBubbleChartNode(node: Node2D): Node2D {
  const cd = asRecord(node.chartData)
  const categories = Array.isArray(cd.categories) && cd.categories.length > 0
    ? (cd.categories as unknown[]).map((v) => String(v ?? ''))
    : [...BUBBLE_CHART_DEFAULT_CATEGORIES]
  const rawSeries = Array.isArray(cd.series) && cd.series.length > 0
    ? (cd.series as Array<Record<string, any>>)
    : clone(BUBBLE_CHART_DEFAULT_SERIES)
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
      series: series as unknown as NonNullable<Node2D['chartData']>['series'],
    },
  }
}

export function getBubbleChartSeries(node: Node2D, config: BubbleChartConfig): BubbleSeriesData[] {
  const normalized = normalizeBubbleChartNode(node)
  const rawConfig = asRecord(asRecord(node.widgetConfig).bubbleChartConfig)
  const rawPanelScatter = asRecord(rawConfig.scatterStyle)
  const baseSeries = getLineSeries(normalized, toBubbleLineRenderConfig(config))
  const defaultSeriesScatter = asRecord(BUBBLE_CHART_DEFAULT_SERIES[0]?.scatterStyle)
  const defaultPanelScatter = asRecord(DEFAULT_BUBBLE_SCATTER_STYLE)
  return baseSeries.map((entry, index) => {
    const rawSeries = asRecord(entry.raw)
    const rawSeriesScatter = asRecord(rawSeries.scatterStyle)
    let scatterStyle: LineRecord = { ...entry.scatterStyle }
    if (config.seriesModelUseTheme) {
      scatterStyle = clone(asRecord(config.scatterStyle))
    } else {
      for (const [key, value] of Object.entries(rawPanelScatter)) {
        if (JSON.stringify(value) === JSON.stringify(defaultPanelScatter[key])) continue
        const seriesDefault = defaultSeriesScatter[key]
        const seriesExplicit = key in rawSeriesScatter && JSON.stringify(rawSeriesScatter[key]) !== JSON.stringify(seriesDefault)
        if (seriesExplicit) continue
        scatterStyle[key] = Array.isArray(value) ? clone(value) : value
      }
    }
    const rawLabel = asRecord(rawSeries.labelStyle)
    const labelStyle: LineRecord = { ...entry.labelStyle }
    for (const [key, value] of Object.entries(config.labelStyle)) {
      if (key in rawLabel) continue
      labelStyle[key] = value && typeof value === 'object' ? clone(value) : value
    }
    const color = config.seriesModelUseTheme
      ? clone(config.colors[index % Math.max(1, config.colors.length)] ?? config.colors[0] ?? '#69c1f2')
      : entry.color
    return {
      ...entry,
      color: color as unknown as string,
      scatterStyle,
      labelStyle,
    }
  })
}

function resolveBubbleDisplayCategories(node: Node2D, config: BubbleChartConfig, seriesList: BubbleSeriesData[]): string[] {
  const normalized = normalizeBubbleChartNode(node)
  const baseCategories = getLineCategories(normalized, toBubbleLineRenderConfig(config))
  const mainProperty = String(config.mainAxisProperty ?? '').trim()
  if (!mainProperty || mainProperty === 'name') return baseCategories
  const source = seriesList.find((s) => s.name === mainProperty || s.displayName === mainProperty)
    ?? (mainProperty === 'value' ? seriesList[0] : undefined)
  if (!source) return baseCategories
  return baseCategories.map((category, index) => {
    const raw = source.data[index]
    return raw === undefined || raw === null || !Number.isFinite(Number(raw)) ? category : String(raw)
  })
}

export function getBubbleChartCategories(node: Node2D, config?: BubbleChartConfig): string[] {
  const resolved = config ?? resolveBubbleChartConfig(node.widgetConfig ?? {}, node)
  return resolveBubbleDisplayCategories(node, resolved, getBubbleChartSeries(node, resolved))
}

export function resolveBubbleChartLayout(node: Node2D, config: BubbleChartConfig, series?: BubbleSeriesData[]): BubbleChartLayout {
  const normalized = normalizeBubbleChartNode(node)
  const lineConfig = toBubbleLineRenderConfig(config)
  const effectiveSeries = series ?? getBubbleChartSeries(node, config)
  const categories = resolveBubbleDisplayCategories(normalized, config, effectiveSeries)
  const layoutNode: Node2D = {
    ...normalized,
    chartData: {
      ...(normalized.chartData ?? { sourceMode: 'static' }),
      categories,
    },
  }
  return resolveLineChartLayout(layoutNode, lineConfig, effectiveSeries)
}
