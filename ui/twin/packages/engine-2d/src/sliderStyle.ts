import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

export type SliderStyleRecord = Record<string, any>

export interface SliderMark {
  value: number
  label?: string
  gap?: number
  otherSide?: boolean
  signVisible?: boolean
  width?: number
  height?: number
  background?: string
  labelColor?: string
  font?: string
  image?: string
  formatter?: string
  radial?: boolean
}

export interface MultiSliderDataItem {
  [key: string]: unknown
  value: number
  displayName?: string
  name?: string
  visible?: boolean
  disabled?: boolean
  background?: string
  borderColor?: string
  borderWidth?: number
  image?: string
  width?: number
  height?: number
  offsetX?: number
  offsetY?: number
}

export function createDefaultMultiSliderData(): MultiSliderDataItem[] {
  return [{ value: 2 }, { value: -1 }, { value: 7 }]
}

export function normalizeMultiSliderData(value: unknown): MultiSliderDataItem[] {
  let raw: unknown = value
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return []
    try {
      raw = JSON.parse(trimmed) as unknown
    } catch {
      return []
    }
  }
  if (!Array.isArray(raw)) return []
  const out: MultiSliderDataItem[] = []
  for (const entry of raw) {
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const rec = { ...(entry as Record<string, unknown>) }
      const n = Number(rec.value)
      if (!Number.isFinite(n)) continue
      rec.value = n
      out.push(rec as MultiSliderDataItem)
    } else if (entry !== undefined && entry !== null && Number.isFinite(Number(entry))) {
      out.push({ value: Number(entry) })
    }
  }
  return out
}

export function mergeMultiSliderBindingData(
  raw: unknown,
  staticItems: MultiSliderDataItem[] = [],
): MultiSliderDataItem[] {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    try {
      value = JSON.parse(trimmed) as unknown
    } catch {
      return []
    }
  }
  if (!Array.isArray(value)) return []
  const existing = staticItems.length > 0 ? staticItems : []
  const template = existing[0]
  const used = new Set<number>()
  const result: MultiSliderDataItem[] = []
  const styleKeys = ['visible', 'disabled', 'background', 'borderColor', 'borderWidth', 'image', 'width', 'height', 'offsetX', 'offsetY'] as const
  value.forEach((entry, index) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? (entry as Record<string, unknown>)
      : null
    let matchIndex = -1
    if (rec) {
      const nameRaw = rec.name !== undefined ? String(rec.name ?? '') : ''
      const displayRaw = rec.displayName !== undefined ? String(rec.displayName ?? '') : ''
      if (nameRaw) matchIndex = existing.findIndex((item, i) => !used.has(i) && (item.name ?? '') === nameRaw)
      if (matchIndex < 0 && displayRaw) matchIndex = existing.findIndex((item, i) => !used.has(i) && (item.displayName ?? '') === displayRaw)
    }
    if (matchIndex < 0 && index < existing.length && !used.has(index)) matchIndex = index
    const staticItem = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    if (rec) {
      const hasValue = Object.prototype.hasOwnProperty.call(rec, 'value')
      const n = Number(rec.value)
      if (hasValue && !Number.isFinite(n)) return
      if (staticItem) {
        const out: MultiSliderDataItem = { ...staticItem }
        if (hasValue) out.value = n
        if (Object.prototype.hasOwnProperty.call(rec, 'displayName')) out.displayName = rec.displayName === null || rec.displayName === undefined ? '' : String(rec.displayName)
        if (Object.prototype.hasOwnProperty.call(rec, 'name')) out.name = rec.name === null || rec.name === undefined ? '' : String(rec.name)
        result.push(out)
        return
      }
      const out: MultiSliderDataItem = { value: hasValue ? n : 0 }
      if (Object.prototype.hasOwnProperty.call(rec, 'displayName')) out.displayName = rec.displayName === null || rec.displayName === undefined ? '' : String(rec.displayName)
      if (Object.prototype.hasOwnProperty.call(rec, 'name')) out.name = rec.name === null || rec.name === undefined ? '' : String(rec.name)
      if (template) {
        for (const key of styleKeys) {
          if (key === 'visible' || key === 'disabled') continue
          if (template[key] !== undefined) (out as Record<string, unknown>)[key] = template[key]
        }
      }
      result.push(out)
      return
    }
    if (typeof entry === 'number' || (typeof entry === 'string' && entry.trim() !== '' && Number.isFinite(Number(entry)))) {
      const n = Number(entry)
      if (!Number.isFinite(n)) return
      if (staticItem) {
        result.push({ ...staticItem, value: n })
        return
      }
      const out: MultiSliderDataItem = { value: n }
      if (template) {
        for (const key of styleKeys) {
          if (key === 'visible' || key === 'disabled') continue
          if (template[key] !== undefined) (out as Record<string, unknown>)[key] = template[key]
        }
      }
      result.push(out)
    }
  })
  return result
}

export function resolveMultiSliderData(widgetConfig: Record<string, any> | undefined, nodeValue?: unknown): MultiSliderDataItem[] {
  const wc = asRecord(widgetConfig)
  const explicit = normalizeMultiSliderData(wc.multiSliderData)
  if (explicit.length > 0) return explicit
  if (wc.rangeMin !== undefined || wc.rangeMax !== undefined) {
    const minV = wc.rangeMin !== undefined && Number.isFinite(Number(wc.rangeMin)) ? Number(wc.rangeMin) : 0
    const maxV = wc.rangeMax !== undefined && Number.isFinite(Number(wc.rangeMax)) ? Number(wc.rangeMax) : 5
    const midV = Number.isFinite(Number(nodeValue)) ? Number(nodeValue) : (minV + maxV) / 2
    return [{ value: midV }, { value: minV }, { value: maxV }]
  }
  return createDefaultMultiSliderData()
}

export interface SliderConfig {
  [key: string]: unknown
  included: boolean
  reverse: boolean
  vertical: boolean
  disabled: boolean
  instant: boolean
  step: number
  trackDraggable: boolean
  minRange: number
  valueName: string
  startAngle: number
  endAngle: number
  arcPadding: number
  marks: SliderMark[]
  barStyle: SliderStyleRecord
  valueBarStyle: SliderStyleRecord
  sliderStyle: SliderStyleRecord
  valueTipStyle: SliderStyleRecord
  markStyle: SliderStyleRecord
  disabledStyle: SliderStyleRecord
  toolTipEnabled: boolean
  toolTip: string
  toolTipFormatterCode: string
  toolTipImage: string
  toolTipSizeCode: string
  toolTipAttrCode: string
  handleEvent: string
}

function asRecord(value: unknown): SliderStyleRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as SliderStyleRecord) : {}
}

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}

function clone<T>(value: T): T {
  if (value === null || value === undefined) return value
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // JSON fallback
    }
  }
  return JSON.parse(JSON.stringify(value)) as T
}

function radiusValue(value: unknown, fallback: number): number {
  if (Array.isArray(value)) return num(value[0], fallback)
  return num(value, fallback)
}

export function normalizeSliderMarks(value: unknown): SliderMark[] {
  let raw: unknown = value
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return []
    try {
      raw = JSON.parse(trimmed) as unknown
    } catch {
      return []
    }
  }
  if (!Array.isArray(raw)) return []
  const out: SliderMark[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const rec = item as Record<string, unknown>
    const valueNumber = Number(rec.value)
    if (!Number.isFinite(valueNumber)) continue
    const mark: SliderMark = { value: valueNumber }
    if (typeof rec.label === 'string') mark.label = rec.label
    if (rec.gap !== undefined && Number.isFinite(Number(rec.gap))) mark.gap = Number(rec.gap)
    if (rec.otherSide !== undefined) mark.otherSide = bool(rec.otherSide, false)
    if (rec.signVisible !== undefined) mark.signVisible = bool(rec.signVisible, true)
    if (rec.width !== undefined && Number.isFinite(Number(rec.width))) mark.width = Number(rec.width)
    if (rec.height !== undefined && Number.isFinite(Number(rec.height))) mark.height = Number(rec.height)
    if (typeof rec.background === 'string' && rec.background) mark.background = rec.background
    if (typeof rec.labelColor === 'string' && rec.labelColor) mark.labelColor = rec.labelColor
    if (typeof rec.font === 'string' && rec.font) mark.font = rec.font
    if (typeof rec.image === 'string' && rec.image) mark.image = rec.image
    if (typeof rec.formatter === 'string' && rec.formatter) mark.formatter = rec.formatter
    if (rec.radial !== undefined) mark.radial = bool(rec.radial, false)
    out.push(mark)
  }
  return out
}

export function createDefaultSliderConfig(): SliderConfig {
  return {
    included: true,
    reverse: false,
    vertical: false,
    disabled: false,
    instant: true,
    step: 0,
    trackDraggable: true,
    minRange: 0,
    valueName: 'value',
    startAngle: -180,
    endAngle: 0,
    arcPadding: 10,
    marks: [],
    barStyle: {
      width: 4,
      background: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
      borderWidth: 0,
      borderColor: 'rgba(255,255,255,0)',
      cornerRadius: 2,
      cursor: 'pointer',
      draw: '',
    },
    valueBarStyle: {
      width: 0,
      background: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
      borderWidth: 0,
      borderColor: 'rgba(255,255,255,0)',
      draw: '',
    },
    sliderStyle: {
      image: '',
      background: 'linear-gradient(180deg, rgba(249,252,254,1.00) 0%, rgba(207,233,253,1.00) 100%)',
      width: 8,
      height: 8,
      offsetX: 0,
      offsetY: 0,
      borderWidth: 0.5,
      borderColor: 'rgba(91,181,249,0.6)',
      cornerRadius: 0.5,
      shadowColor: '',
      shadowBlur: 6,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      cursor: 'pointer',
      draw: '',
    },
    valueTipStyle: {
      enabled: true,
      otherSide: false,
      gap: 12,
      labelColor: 'rgba(163,215,255,0.6)',
      font: '14px arial, sans-serif',
      draw: '',
    },
    markStyle: {
      gap: 12,
      labelColor: 'rgba(163,215,255,0.6)',
      font: '14px arial, sans-serif',
      background: '',
    },
    disabledStyle: {
      barBorderColor: 'rgba(255,255,255,0)',
      barBackground: 'rgba(184,203,255,0.12)',
      valueBarBorderColor: 'rgba(255,255,255,0)',
      valueBarBackground: 'rgba(167,180,219,0.51)',
      sliderBorderColor: 'rgb(116,124,143)',
      sliderBackground: 'rgb(99,108,135)',
      markLabelColor: 'rgba(130,138,161,0.38)',
      markBackground: 'rgba(130,138,161,0.38)',
      valueTipLabelColor: 'rgba(130,138,161,0.38)',
      cursor: 'not-allowed',
    },
    toolTipEnabled: false,
    toolTip: '',
    toolTipFormatterCode: '',
    toolTipImage: '',
    toolTipSizeCode: '',
    toolTipAttrCode: '',
    handleEvent: '',
  }
}

function mergeStyle(base: SliderStyleRecord, raw: unknown, radiusKey = 'cornerRadius'): SliderStyleRecord {
  const src = asRecord(raw)
  const next = { ...base, ...src }
  if (radiusKey in next) next[radiusKey] = radiusValue(next[radiusKey], radiusValue(base[radiusKey], 0))
  return next
}

export function resolveSliderConfig(widgetConfig: Record<string, any> | undefined): SliderConfig {
  const wc = asRecord(widgetConfig)
  const hasNested = Boolean(wc.sliderConfig && typeof wc.sliderConfig === 'object' && !Array.isArray(wc.sliderConfig))
  const raw = hasNested ? asRecord(wc.sliderConfig) : wc
  const base = createDefaultSliderConfig()
  const next: SliderConfig = {
    included: bool(raw.included, base.included),
    reverse: bool(raw.reverse, base.reverse),
    vertical: bool(raw.vertical, base.vertical),
    disabled: bool(raw.disabled, base.disabled),
    instant: bool(raw.instant, base.instant),
    step: Math.max(0, num(raw.step, base.step)),
    trackDraggable: bool(raw.trackDraggable, base.trackDraggable),
    minRange: Math.max(0, num(raw.minRange, base.minRange)),
    valueName: str(raw.valueName, base.valueName),
    startAngle: num(raw.startAngle, base.startAngle),
    endAngle: num(raw.endAngle, base.endAngle),
    arcPadding: num(raw.arcPadding ?? (Array.isArray(raw.padding) ? raw.padding[0] : raw.padding), base.arcPadding),
    marks: normalizeSliderMarks(raw.marks),
    barStyle: mergeStyle(base.barStyle, raw.barStyle),
    valueBarStyle: mergeStyle(base.valueBarStyle, raw.valueBarStyle, ''),
    sliderStyle: mergeStyle(base.sliderStyle, raw.sliderStyle),
    valueTipStyle: mergeStyle(base.valueTipStyle, raw.valueTipStyle),
    markStyle: mergeStyle(base.markStyle, raw.markStyle),
    disabledStyle: mergeStyle(base.disabledStyle, raw.disabledStyle),
    toolTipEnabled: bool(raw.toolTipEnabled ?? raw.toolEnabled, base.toolTipEnabled),
    toolTip: str(raw.toolTip ?? raw.tooltip, base.toolTip),
    toolTipFormatterCode: str(raw.toolTipFormatterCode ?? raw.getToolTipFormatter, base.toolTipFormatterCode),
    toolTipImage: str(raw.toolTipImage ?? raw.tooltipImage, base.toolTipImage),
    toolTipSizeCode: str(raw.toolTipSizeCode ?? raw.getToolTipSize, base.toolTipSizeCode),
    toolTipAttrCode: str(raw.toolTipAttrCode ?? raw.getToolTipAttr, base.toolTipAttrCode),
    handleEvent: str(raw.handleEvent, base.handleEvent),
  }

  if (!hasNested) {
    // 兼容旧版 twin slider 的 widgetConfig 字段
    if (wc.trackSize !== undefined) next.barStyle.width = Math.max(1, num(wc.trackSize, next.barStyle.width))
    if (typeof wc.inactiveColor === 'string' && wc.inactiveColor) next.barStyle.background = wc.inactiveColor
    if (typeof wc.activeColor === 'string' && wc.activeColor) next.valueBarStyle.background = wc.activeColor
    if (wc.thumbSize !== undefined) {
      const size = Math.max(2, num(wc.thumbSize, next.sliderStyle.width))
      next.sliderStyle.width = size
      next.sliderStyle.height = size
    }
    if (typeof wc.thumbColor === 'string' && wc.thumbColor) next.sliderStyle.background = wc.thumbColor
    if (typeof wc.disabledBgColor === 'string' && wc.disabledBgColor) next.disabledStyle.barBackground = wc.disabledBgColor
  }

  return next
}

/** 与 CDP `Wo` 相同：小于 1 的圆角按最小边长比例换算，否则按像素 */
export function sliderCornerRadius(value: unknown, minDimension: number): number {
  const n = radiusValue(value, 0)
  const resolved = n < 1 ? n * minDimension : n
  return Math.max(0, resolved)
}

export function sliderMinValue(node: Node2D): number {
  const n = Number(node.minValue)
  return Number.isFinite(n) ? n : -10
}

export function sliderMaxValue(node: Node2D): number {
  const min = sliderMinValue(node)
  const n = Number(node.maxValue)
  return Number.isFinite(n) && n > min ? n : Math.max(min + 1, 10)
}

export function sliderClampValue(value: unknown, min: number, max: number, step = 0): number {
  let out = Number(value)
  if (!Number.isFinite(out)) out = min
  out = Math.max(min, Math.min(max, out))
  if (step > 0) {
    const snapped = min + Math.round((out - min) / step) * step
    out = Math.max(min, Math.min(max, snapped))
  }
  return Number(out.toFixed(10))
}

function decimalLength(value: number): number {
  const text = String(value)
  const dot = text.indexOf('.')
  return dot < 0 ? 0 : Math.min(8, text.length - dot - 1)
}

export function sliderFormatValue(value: number, min: number, max: number, step = 0): string {
  if (!Number.isFinite(value)) return ''
  const precision = Math.min(8, Math.max(decimalLength(value), decimalLength(min), decimalLength(max), decimalLength(step)))
  return precision > 0 ? String(parseFloat(value.toFixed(precision))) : String(Math.round(value))
}

export function sliderValueToFraction(value: number, min: number, max: number): number {
  const span = max - min
  if (span <= 0) return 0
  return Math.max(0, Math.min(1, (value - min) / span))
}

export function sliderFractionToValue(fraction: number, min: number, max: number, step = 0): number {
  const clamped = Math.max(0, Math.min(1, fraction))
  return sliderClampValue(min + clamped * (max - min), min, max, step)
}

export function callSliderFunction(
  code: unknown,
  argNames: string[],
  values: unknown[],
  tag = 'slider',
): any {
  const trimmed = typeof code === 'string' ? code.trim() : ''
  if (!trimmed) return undefined
  try {
    let fn: Function | null = null
    try {
      const expr = new Function(`return (${trimmed})`)()
      if (typeof expr === 'function') fn = expr
    } catch {
      // body form fallback
    }
    if (!fn) fn = new Function(...argNames, trimmed)
    return fn(...values)
  } catch (error) {
    console.warn(`[${tag}] function failed:`, error)
    return undefined
  }
}

export function sliderTooltipText(
  node: Node2D,
  config: SliderConfig,
  value: number,
  min: number,
  max: number,
): string {
  const fallback = sliderFormatValue(value, min, max, config.step)
  if (!config.toolTipEnabled) return ''
  const info = { value, min, max }
  const data = { id: node.id, name: node.name, value, min, max, disabled: Boolean(node.disabled || config.disabled) }
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  if (config.toolTipFormatterCode.trim()) {
    const formatted = callSliderFunction(
      config.toolTipFormatterCode,
      ['info', 'data', 'view'],
      [info, data, view],
      'slider.tooltip',
    )
    if (formatted !== undefined && formatted !== null) return String(formatted)
  }
  if (config.toolTip) {
    return config.toolTip
      .replace(/\{value\}/g, fallback)
      .replace(/\{a\}/g, fallback)
      .replace(/\{0\}/g, fallback)
  }
  return fallback
}

export function sliderMarkLabel(mark: SliderMark, min: number, max: number, step = 0): string {
  const fallback = mark.label || sliderFormatValue(mark.value, min, max, step)
  const formatter = (mark.formatter ?? '').trim()
  if (!formatter) return fallback
  if (/^function\b|=>|\breturn\b/.test(formatter)) {
    const result = callSliderFunction(
      formatter,
      ['info', 'data', 'view'],
      [{ value: mark.value, label: fallback }, { value: mark.value }, { width: 0, height: 0 }],
      'slider.mark.formatter',
    )
    if (result !== undefined && result !== null) return String(result)
  }
  return formatter.replace(/\{value\}/g, fallback).replace(/\{a\}/g, fallback)
}

export function runSliderHandleEvent(
  node: Node2D,
  event: {
    kind?: string
    type?: string
    oldValue?: number
    newValue?: number
    value?: number
    nativeEvent?: unknown
  },
  config: SliderConfig,
) {
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const value = event.newValue ?? event.value ?? sliderClampValue(node.value, min, max, config.step)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name, type: node.type }
  runNodeComponentEvent(
    node,
    {
      ...event,
      kind: event.kind ?? 'change',
      type: event.type ?? 'change',
      oldValue: event.oldValue,
      newValue: value,
      value,
    },
    view,
  )
}

export function cloneSliderConfig(config: SliderConfig): SliderConfig {
  return clone(config)
}
