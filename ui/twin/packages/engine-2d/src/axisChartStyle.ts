import type { Node2D } from '@twin-studio/schema'

export type AxisRecord = Record<string, any>
export type AxisKey = 'x' | 'y'

export const AXIS_DEFAULT_OUTER_GAP_FN = `function anonymous(info, data, view
) {
var axis = info.axis;
var outerIndex = info.outerIndex;

if (axis === 'x') {
    return 200;
}

if (axis === 'y') {
    return 200;
}
}`

export const AXIS_DEFAULT_INNER_GAPS_FN = `function anonymous(info, data, view
) {
var axis = info.axis;
var zoom = info.zoom;
var outerIndex = info.outerIndex;
var outerGap = info.outerGap;

function getGapsBySplitNum(splitNum) {
    var splitWidth = outerGap / splitNum;
    var innerGaps = [];
    for (var i = 0; i < splitNum; i++) {
        innerGaps.push(splitWidth);
    }
    return innerGaps;
}

if (axis === 'x') {
    if (zoom < 2) {
        return getGapsBySplitNum(4);
    }
    else if (zoom >= 2 && zoom < 3) {
        return getGapsBySplitNum(6);
    }
    else if (zoom >= 3 && zoom < 14) {
        return getGapsBySplitNum(12);
    }
    else {
        return getGapsBySplitNum(60);
    }
}

if (axis === 'y') {
    if (zoom < 2) {
        return getGapsBySplitNum(4);
    }
    else if (zoom >= 2 && zoom < 3) {
        return getGapsBySplitNum(8);
    }
    else if (zoom >= 3 && zoom < 14) {
        return getGapsBySplitNum(20);
    }
    else {
        return getGapsBySplitNum(40);
    }
}
}`

export const AXIS_DEFAULT_TICK_WIDTH_FN = `function anonymous(info, data, view
) {
var axis = info.axis;
var zoom = info.zoom;
var outerIndex = info.outerIndex;
var innerIndex = info.innerIndex;
var innerLength = info.innerLength;

if (axis === 'x') {
    return 1;
}

if (axis === 'y') {
    return innerIndex === 0 ? 8 : 4;
}
}`

export const AXIS_DEFAULT_TICK_HEIGHT_FN = `function anonymous(info, data, view
) {
var axis = info.axis;
var zoom = info.zoom;
var outerIndex = info.outerIndex;
var innerIndex = info.innerIndex;
var innerLength = info.innerLength;

if (axis === 'x') {
    return innerIndex === 0 ? 8 : 4;
}

if (axis === 'y') {
    return 1;
}
}`

export const AXIS_DEFAULT_TICK_LABEL_FN = `function anonymous(info, data, view
) {
var axis = info.axis;
var zoom = info.zoom;
var outerIndex = info.outerIndex;
var innerIndex = info.innerIndex;
var innerLength = info.innerLength;

if (axis === 'x') {
    var minutes = [];
    if (zoom < 2) {
        for (var i = 0; i < 4; i++) {
            minutes.push(i * 15 < 10 ? '0' + i * 15 : i * 15);
        }
    }
    else if (zoom >= 2 && zoom < 3) {
        for (var i = 0; i < 6; i++) {
            minutes.push(i * 10 < 10 ? '0' + i * 10 : i * 10);
        }
    }
    else if (zoom >= 3 && zoom < 14) {
        for (var i = 0; i < 12; i++) {
            minutes.push(i * 5 < 10 ? '0' + i * 5 : i * 5);
        }
    }
    else {
        for (var i = 0; i < 60; i++) {
            minutes.push(i < 10 ? '0' + i : i);
        }
    }
    var _hour = outerIndex % 24;
    _hour = _hour >= 0 ? _hour : (_hour + 24);
    var hour = _hour < 10 ? '0' + _hour : _hour;
    return hour + ':' + minutes[innerIndex];
}

if (axis === 'y') {
    return outerIndex * 200 + innerIndex * 200 / innerLength;
}
}`

export const AXIS_DEFAULT_TICK_LABEL_FIELDS: AxisRecord = {
  visible: true,
  alignReferPoint: '',
  position: 'top',
  distance: 5,
  align: 'center',
  vAlign: 'bottom',
  offsetX: 0,
  offsetY: 0,
  rotate: 0,
  color: 'rgb(255,255,255)',
  font: '14px sans-serif, Arial',
  lineHeight: 14,
  vGap: 0,
  letterGap: 0,
  overflow: 'clip',
  ellipsis: '...',
  formatter: '',
  getFormatter: '',
  rich: [],
  padding: [0, 0, 0, 0],
  width: 0,
  height: 0,
  background: '',
  draw: '',
  borderColor: '',
  borderWidth: 0,
  borderPattern: [],
  borderDashOffset: 0,
  cornerRadius: 0,
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

const X_AXIS_STYLE_DEFAULTS: AxisRecord = {
  axisLine: { vAlign: 'top', width: 1, color: 'rgb(51,153,255)' },
  tickLine: { vAlign: 'top', color: 'rgb(51,153,255)' },
  tickLabel: { ...AXIS_DEFAULT_TICK_LABEL_FIELDS },
  interactiveArea: { vAlign: 'top', height: 30, background: 'rgba(216,216,216,0.10)' },
}

const Y_AXIS_STYLE_DEFAULTS: AxisRecord = {
  axisLine: { align: 'left', width: 1, color: 'rgb(51,153,255)' },
  tickLine: { align: 'left', color: 'rgb(51,153,255)' },
  tickLabel: { ...AXIS_DEFAULT_TICK_LABEL_FIELDS, position: 'left', align: 'right', vAlign: 'middle' },
  interactiveArea: { align: 'left', width: 50, background: 'rgba(216,216,216,0.10)' },
}

export interface AxisChartConfig extends AxisRecord {
  themeClass: string
  draggable: boolean
  zoomable: boolean
  boxSelectable: boolean
  dataZoomBackground: string
  dataZoomBorderColor: string
  padding: [number, number, number, number]
  getResizeRect: string
  draw: string
  xVisible: boolean
  tx: number
  zx: number
  minZx: number
  xMinOuterIndex?: number
  xMaxOuterIndex?: number
  xAxisStyle: AxisRecord
  yVisible: boolean
  ty: number
  zy: number
  minZy: number
  yMinOuterIndex?: number
  yMaxOuterIndex?: number
  yAxisStyle: AxisRecord
  getOuterGap: string
  getInnerGaps: string
  getTickWidth: string
  getTickHeight: string
  getTickLabel: string
  toolTipEnabled: boolean
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
}

export function asAxisRecord(value: unknown): AxisRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as AxisRecord) : {}
}

export function axisNum(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function axisBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false
  return fallback
}

function axisStr(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value
  if (value === undefined || value === null) return fallback
  return String(value)
}

function axisOptionalInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? Math.trunc(n) : undefined
}

export function axisPadding(value: unknown, fallback: [number, number, number, number]): [number, number, number, number] {
  if (!Array.isArray(value)) return [...fallback]
  const nums = value.map((v) => axisNum(v, 0))
  if (nums.length >= 4) return [nums[0]!, nums[1]!, nums[2]!, nums[3]!]
  if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
  if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
  if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
  return [...fallback]
}

function normalizeTickLabel(rawValue: unknown, axis: AxisKey): AxisRecord {
  const raw = asAxisRecord(rawValue)
  const defaults = axis === 'x'
    ? AXIS_DEFAULT_TICK_LABEL_FIELDS
    : { ...AXIS_DEFAULT_TICK_LABEL_FIELDS, position: 'left', align: 'right', vAlign: 'middle' }
  const merged: AxisRecord = { ...defaults, ...raw }
  if (merged.alignReferPoint === 'undefined') merged.alignReferPoint = ''
  if (merged.align === null || merged.align === undefined) merged.align = ''
  if (merged.vAlign === null || merged.vAlign === undefined) merged.vAlign = ''
  merged.rich = Array.isArray(raw.rich) ? JSON.parse(JSON.stringify(raw.rich)) as unknown[] : []
  merged.padding = axisPadding(raw.padding, [0, 0, 0, 0])
  merged.borderPattern = Array.isArray(raw.borderPattern)
    ? raw.borderPattern.map((v: unknown) => axisNum(v, 0)).filter((v: number) => Number.isFinite(v))
    : []
  merged.visible = axisBool(raw.visible, defaults.visible as boolean)
  merged.alignReferPoint = axisStr(merged.alignReferPoint, '')
  merged.position = axisStr(merged.position, defaults.position as string)
  merged.distance = axisNum(merged.distance, defaults.distance as number)
  merged.align = axisStr(merged.align, '')
  merged.vAlign = axisStr(merged.vAlign, '')
  merged.offsetX = axisNum(merged.offsetX, 0)
  merged.offsetY = axisNum(merged.offsetY, 0)
  merged.rotate = axisNum(merged.rotate, 0)
  merged.color = axisStr(merged.color, defaults.color as string)
  merged.font = axisStr(merged.font, defaults.font as string)
  merged.lineHeight = Math.max(0, axisNum(merged.lineHeight, defaults.lineHeight as number))
  merged.vGap = axisNum(merged.vGap, 0)
  merged.letterGap = axisNum(merged.letterGap, 0)
  merged.overflow = axisStr(merged.overflow, 'clip')
  merged.ellipsis = axisStr(merged.ellipsis, '...')
  merged.formatter = axisStr(merged.formatter, '')
  merged.getFormatter = axisStr(merged.getFormatter, '')
  merged.width = Math.max(0, axisNum(merged.width, 0))
  merged.height = Math.max(0, axisNum(merged.height, 0))
  merged.background = axisStr(merged.background, '')
  merged.draw = axisStr(merged.draw, '')
  merged.borderColor = axisStr(merged.borderColor, '')
  merged.borderWidth = Math.max(0, axisNum(merged.borderWidth, 0))
  merged.borderDashOffset = axisNum(merged.borderDashOffset, 0)
  merged.cornerRadius = axisNum(merged.cornerRadius, 0)
  merged.shadowColor = axisStr(merged.shadowColor, '')
  merged.shadowBlur = Math.max(0, axisNum(merged.shadowBlur, 6))
  merged.shadowOffsetX = axisNum(merged.shadowOffsetX, 3)
  merged.shadowOffsetY = axisNum(merged.shadowOffsetY, 3)
  return merged
}

function normalizeAxisStyle(rawValue: unknown, axis: AxisKey): AxisRecord {
  const raw = asAxisRecord(rawValue)
  const defaults = axis === 'x' ? X_AXIS_STYLE_DEFAULTS : Y_AXIS_STYLE_DEFAULTS
  const rawLine = asAxisRecord(raw.axisLine)
  const axisLine: AxisRecord = { ...(defaults.axisLine as AxisRecord), ...rawLine }
  axisLine.width = Math.max(0, axisNum(axisLine.width, 1))
  axisLine.color = axisStr(axisLine.color, 'rgb(51,153,255)')
  if (axis === 'x') {
    axisLine.vAlign = axisStr(axisLine.vAlign, 'top')
  } else {
    axisLine.align = axisStr(axisLine.align, 'left')
  }

  const rawTick = asAxisRecord(raw.tickLine)
  const tickLine: AxisRecord = { ...(defaults.tickLine as AxisRecord), ...rawTick }
  tickLine.color = axisStr(tickLine.color, 'rgb(51,153,255)')
  if (axis === 'x') {
    tickLine.vAlign = axisStr(tickLine.vAlign, 'top')
  } else {
    tickLine.align = axisStr(tickLine.align, 'left')
  }

  const rawArea = asAxisRecord(raw.interactiveArea)
  const interactiveArea: AxisRecord = { ...(defaults.interactiveArea as AxisRecord), ...rawArea }
  interactiveArea.background = axisStr(interactiveArea.background, 'rgba(216,216,216,0.10)')
  if (axis === 'x') {
    interactiveArea.vAlign = axisStr(interactiveArea.vAlign, 'top')
    interactiveArea.height = Math.max(0, axisNum(interactiveArea.height, 30))
  } else {
    interactiveArea.align = axisStr(interactiveArea.align, 'left')
    interactiveArea.width = Math.max(0, axisNum(interactiveArea.width, 50))
  }

  return {
    axisLine,
    tickLine,
    tickLabel: normalizeTickLabel(raw.tickLabel, axis),
    interactiveArea,
  }
}

function defaultAxisConfig(): AxisChartConfig {
  return {
    themeClass: '',
    draggable: true,
    zoomable: true,
    boxSelectable: true,
    dataZoomBackground: 'rgba(216,216,216,0.1)',
    dataZoomBorderColor: 'rgb(216,216,216)',
    padding: [30, 0, 0, 50],
    getResizeRect: '',
    draw: '',
    xVisible: true,
    tx: 0,
    zx: 1,
    minZx: 0.1,
    xMinOuterIndex: undefined,
    xMaxOuterIndex: undefined,
    xAxisStyle: {
      axisLine: { vAlign: 'top', width: 1, color: 'rgb(51,153,255)' },
      tickLine: { vAlign: 'top', color: 'rgb(51,153,255)' },
      tickLabel: { ...AXIS_DEFAULT_TICK_LABEL_FIELDS },
      interactiveArea: { vAlign: 'top', height: 30, background: 'rgba(216,216,216,0.10)' },
    },
    yVisible: true,
    ty: 0,
    zy: 1,
    minZy: 0.1,
    yMinOuterIndex: undefined,
    yMaxOuterIndex: undefined,
    yAxisStyle: {
      axisLine: { align: 'left', width: 1, color: 'rgb(51,153,255)' },
      tickLine: { align: 'left', color: 'rgb(51,153,255)' },
      tickLabel: { ...AXIS_DEFAULT_TICK_LABEL_FIELDS, position: 'left', align: 'right', vAlign: 'middle' },
      interactiveArea: { align: 'left', width: 50, background: 'rgba(216,216,216,0.10)' },
    },
    getOuterGap: AXIS_DEFAULT_OUTER_GAP_FN,
    getInnerGaps: AXIS_DEFAULT_INNER_GAPS_FN,
    getTickWidth: AXIS_DEFAULT_TICK_WIDTH_FN,
    getTickHeight: AXIS_DEFAULT_TICK_HEIGHT_FN,
    getTickLabel: AXIS_DEFAULT_TICK_LABEL_FN,
    toolTipEnabled: true,
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
  }
}

export function createDefaultAxisChartConfig(): AxisChartConfig {
  return JSON.parse(JSON.stringify(defaultAxisConfig())) as AxisChartConfig
}

export function resolveAxisChartConfig(widgetConfig: unknown): AxisChartConfig {
  const wc = asAxisRecord(widgetConfig)
  const raw = asAxisRecord(wc.chartAxisConfig)
  const defaults = defaultAxisConfig()
  const minZx = Math.max(0.01, axisNum(raw.minZx, defaults.minZx))
  const minZy = Math.max(0.01, axisNum(raw.minZy, defaults.minZy))
  const zx = Math.max(minZx, axisNum(raw.zx, defaults.zx))
  const zy = Math.max(minZy, axisNum(raw.zy, defaults.zy))

  return {
    themeClass: axisStr(raw.themeClass, defaults.themeClass),
    draggable: axisBool(raw.draggable, defaults.draggable),
    zoomable: axisBool(raw.zoomable, defaults.zoomable),
    boxSelectable: axisBool(raw.boxSelectable, defaults.boxSelectable),
    dataZoomBackground: axisStr(raw.dataZoomBackground, defaults.dataZoomBackground),
    dataZoomBorderColor: axisStr(raw.dataZoomBorderColor, defaults.dataZoomBorderColor),
    padding: axisPadding(raw.padding, defaults.padding),
    getResizeRect: axisStr(raw.getResizeRect, defaults.getResizeRect),
    draw: axisStr(raw.draw, defaults.draw),
    xVisible: axisBool(raw.xVisible, defaults.xVisible),
    tx: axisNum(raw.tx, defaults.tx),
    zx,
    minZx,
    xMinOuterIndex: axisOptionalInt(raw.xMinOuterIndex),
    xMaxOuterIndex: axisOptionalInt(raw.xMaxOuterIndex),
    xAxisStyle: normalizeAxisStyle(raw.xAxisStyle, 'x'),
    yVisible: axisBool(raw.yVisible, defaults.yVisible),
    ty: axisNum(raw.ty, defaults.ty),
    zy,
    minZy,
    yMinOuterIndex: axisOptionalInt(raw.yMinOuterIndex),
    yMaxOuterIndex: axisOptionalInt(raw.yMaxOuterIndex),
    yAxisStyle: normalizeAxisStyle(raw.yAxisStyle, 'y'),
    getOuterGap: axisStr(raw.getOuterGap, defaults.getOuterGap),
    getInnerGaps: axisStr(raw.getInnerGaps, defaults.getInnerGaps),
    getTickWidth: axisStr(raw.getTickWidth, defaults.getTickWidth),
    getTickHeight: axisStr(raw.getTickHeight, defaults.getTickHeight),
    getTickLabel: axisStr(raw.getTickLabel, defaults.getTickLabel),
    toolTipEnabled: axisBool(raw.toolTipEnabled, defaults.toolTipEnabled),
    toolTipImage: axisStr(raw.toolTipImage, defaults.toolTipImage),
    getToolTipSize: axisStr(raw.getToolTipSize, defaults.getToolTipSize),
    getToolTipAttr: axisStr(raw.getToolTipAttr, defaults.getToolTipAttr),
  }
}

export function defaultAxisStyle(axis: AxisKey): AxisRecord {
  return axis === 'x'
    ? {
        axisLine: { vAlign: 'top', width: 1, color: 'rgb(51,153,255)' },
        tickLine: { vAlign: 'top', color: 'rgb(51,153,255)' },
        tickLabel: { ...AXIS_DEFAULT_TICK_LABEL_FIELDS },
        interactiveArea: { vAlign: 'top', height: 30, background: 'rgba(216,216,216,0.10)' },
      }
    : {
        axisLine: { align: 'left', width: 1, color: 'rgb(51,153,255)' },
        tickLine: { align: 'left', color: 'rgb(51,153,255)' },
        tickLabel: { ...AXIS_DEFAULT_TICK_LABEL_FIELDS, position: 'left', align: 'right', vAlign: 'middle' },
        interactiveArea: { align: 'left', width: 50, background: 'rgba(216,216,216,0.10)' },
      }
}

export function resolveAxisChartNode(node: Node2D): AxisChartConfig {
  return resolveAxisChartConfig(node.widgetConfig)
}
