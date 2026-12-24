import type { Node2D } from '@twin-studio/schema'

import { callListFunction } from './listStyle'
import { createLoadingStyle } from './loadingStyle'

export type WordCloudRecord = Record<string, any>

export interface WordCloudDataItem extends WordCloudRecord {
  displayName?: string
  name?: string
  tag?: string
  toolTip?: string
  weight?: number
  font?: string
  color?: string
  visible?: boolean
}

export interface WordCloudConfig extends WordCloudRecord {
  themeClass: string
  valueOption: WordCloudRecord
  colors: unknown[]
  font: string
  shapeType: string
  rotateRatio: number
  minRotation: number
  maxRotation: number
  minFontSize: number
  maxFontSize: number
  zoomToFit: boolean
  randomSeedEnabled: boolean
  randomSeed?: number
  loading: boolean
  loadingStyle: WordCloudRecord
  transition: WordCloudRecord
  hoverStyle: WordCloudRecord
  toolTipEnabled: boolean
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  getLabelColor: string
  isVisible: string
  handleEvent: string
}

export const WORD_CLOUD_DEFAULT_COLORS = [
  '#69c1f2',
  'rgb(66,117,255)',
  'rgb(20,62,179)',
  'rgb(255,216,59)',
  'rgb(252,182,154)',
  'rgb(98,245,242)',
  '#68d48f',
  'rgb(138,117,255)',
]

export const WORD_CLOUD_DEFAULT_ITEMS: WordCloudDataItem[] = [
  { displayName: 'WordCloud', weight: 50 },
  { displayName: 'HT', weight: 30 },
  { displayName: 'Hightopo', weight: 30 },
]

export const WORD_CLOUD_SHAPE_VALUES = [
  'circle',
  'square',
  'triangle-up',
  'triangle-right',
  'pentagon',
  'star',
  'diamond',
  'cardioid',
] as const

export const WORD_CLOUD_DEFAULT_LOADING_STYLE = {
  image: 'drawing.loading',
  background: 'rgba(28,37,48,0.80)',
  width: 64,
  height: 64,
  offsetX: 0,
  offsetY: 0,
}

export const WORD_CLOUD_DEFAULT_TRANSITION: WordCloudRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const WORD_CLOUD_DEFAULT_HOVER_STYLE: WordCloudRecord = {
  enabled: true,
  cursor: 'pointer',
  scale: 1,
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
  getShadowColor: '',
}

export const WORD_CLOUD_DEFAULT_VALUE_OPTION: WordCloudRecord = {
  accessKey: 'weight',
  accessType: 's',
  getValue: '',
}

function asRecord(v: unknown): WordCloudRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as WordCloudRecord) : {}
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function intOrUndefined(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? Math.trunc(n) : undefined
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

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}

function normalizeTransition(rawValue: unknown): WordCloudRecord {
  const raw = asRecord(rawValue)
  const base = WORD_CLOUD_DEFAULT_TRANSITION
  return {
    enabled: bool(raw.enabled, true),
    duration: Math.max(0, num(raw.duration, base.duration)),
    frames: intOrUndefined(raw.frames) !== undefined ? Math.max(0, intOrUndefined(raw.frames)!) : undefined,
    easing: str(raw.easing, ''),
  }
}

function normalizeHoverStyle(rawValue: unknown): WordCloudRecord {
  const raw = asRecord(rawValue)
  const base = WORD_CLOUD_DEFAULT_HOVER_STYLE
  return {
    enabled: bool(raw.enabled, true),
    cursor: str(raw.cursor, str(base.cursor, 'pointer')) || 'pointer',
    scale: num(raw.scale, num(base.scale, 1)),
    shadowColor: str(raw.shadowColor, ''),
    shadowBlur: Math.max(0, num(raw.shadowBlur, num(base.shadowBlur, 6))),
    shadowOffsetX: num(raw.shadowOffsetX, num(base.shadowOffsetX, 3)),
    shadowOffsetY: num(raw.shadowOffsetY, num(base.shadowOffsetY, 3)),
    getShadowColor: str(raw.getShadowColor, ''),
  }
}

function normalizeValueOption(rawValue: unknown): WordCloudRecord {
  const raw = asRecord(rawValue)
  const accessTypeRaw = str(raw.accessType, 's')
  const accessType = accessTypeRaw === 'a' || accessTypeRaw === 's' || accessTypeRaw === 'p' ? accessTypeRaw : 's'
  return {
    accessKey: str(raw.accessKey, 'weight') || 'weight',
    accessType,
    getValue: str(raw.getValue, ''),
  }
}

export function createDefaultWordCloudConfig(): WordCloudConfig {
  return {
    themeClass: '',
    valueOption: { ...WORD_CLOUD_DEFAULT_VALUE_OPTION },
    colors: [...WORD_CLOUD_DEFAULT_COLORS],
    font: '12px sans-serif, Arial',
    shapeType: 'circle',
    rotateRatio: 0.2,
    minRotation: -1.5708,
    maxRotation: 1.5708,
    minFontSize: 6,
    maxFontSize: 32,
    zoomToFit: false,
    randomSeedEnabled: false,
    randomSeed: undefined,
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: { ...WORD_CLOUD_DEFAULT_TRANSITION },
    hoverStyle: { ...WORD_CLOUD_DEFAULT_HOVER_STYLE },
    toolTipEnabled: true,
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    getLabelColor: '',
    isVisible: '',
    handleEvent: '',
  }
}

export function resolveWordCloudConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): WordCloudConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.wordCloudConfig)
  const defaults = createDefaultWordCloudConfig()
  const shapeTypeRaw = str(raw.shapeType, defaults.shapeType)
  const shapeType = (WORD_CLOUD_SHAPE_VALUES as readonly string[]).includes(shapeTypeRaw) ? shapeTypeRaw : defaults.shapeType
  const minFontSize = Math.max(1, num(raw.minFontSize, defaults.minFontSize))
  const maxFontSize = Math.max(minFontSize, num(raw.maxFontSize, defaults.maxFontSize))
  const fontRaw = str(raw.font, defaults.font)
  return {
    themeClass: str(raw.themeClass, ''),
    valueOption: normalizeValueOption(raw.valueOption),
    colors: Array.isArray(raw.colors) ? clone(raw.colors) : [...WORD_CLOUD_DEFAULT_COLORS],
    font: fontRaw || defaults.font,
    shapeType,
    rotateRatio: Math.max(0, Math.min(1, num(raw.rotateRatio, defaults.rotateRatio))),
    minRotation: num(raw.minRotation, defaults.minRotation),
    maxRotation: num(raw.maxRotation, defaults.maxRotation),
    minFontSize,
    maxFontSize,
    zoomToFit: bool(raw.zoomToFit, false),
    randomSeedEnabled: bool(raw.randomSeedEnabled, false),
    randomSeed: intOrUndefined(raw.randomSeed),
    loading: bool(raw.loading, false),
    loadingStyle: createLoadingStyle(raw.loadingStyle),
    transition: normalizeTransition(raw.transition),
    hoverStyle: normalizeHoverStyle(raw.hoverStyle),
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    getLabelColor: str(raw.getLabelColor, ''),
    isVisible: str(raw.isVisible, ''),
    handleEvent: str(raw.handleEvent, str(wc.handleEvent, '')),
  }
}

export function wordCloudItemText(item: WordCloudDataItem): string {
  const text = item.displayName ?? item.name ?? item.label ?? item.title
  return text === undefined || text === null ? '' : String(text)
}

export function normalizeWordCloudItem(raw: unknown, index: number): WordCloudDataItem {
  const rec = asRecord(raw)
  const rawName = rec.displayName ?? rec.name ?? rec.label ?? rec.title
  const displayName = rawName === undefined || rawName === null || rawName === '' ? `Word${index + 1}` : String(rawName)
  const rawWeight = rec.weight ?? rec.value ?? rec.count
  const weight = Number.isFinite(Number(rawWeight)) ? Number(rawWeight) : 0
  const item: WordCloudDataItem = {
    ...rec,
    displayName,
    weight,
  }
  if (rec.name !== undefined && rec.name !== null) item.name = String(rec.name)
  if (rec.tag !== undefined && rec.tag !== null) item.tag = String(rec.tag)
  const toolTip = rec.toolTip ?? rec.tooltip
  if (toolTip !== undefined && toolTip !== null) item.toolTip = String(toolTip)
  if (rec.font !== undefined && rec.font !== null) item.font = String(rec.font)
  if (rec.color !== undefined && rec.color !== null) item.color = String(rec.color)
  if (rec.visible !== undefined) item.visible = Boolean(rec.visible)
  return item
}

export function getWordCloudItems(node: Node2D): WordCloudDataItem[] {
  const chartData = asRecord(node.chartData)
  if (Array.isArray(chartData.wordCloudItems)) {
    return chartData.wordCloudItems.map((entry, index) => normalizeWordCloudItem(entry, index))
  }
  if (Array.isArray(chartData.pieItems)) {
    return chartData.pieItems.map((entry: unknown, index: number) => {
      const rec = asRecord(entry)
      return normalizeWordCloudItem(
        {
          displayName: rec.displayName ?? rec.name,
          weight: rec.value ?? rec.weight ?? 0,
          ...(rec.tag !== undefined ? { tag: rec.tag } : {}),
          ...(rec.color !== undefined ? { color: rec.color } : {}),
          ...(rec.visible !== undefined ? { visible: rec.visible } : {}),
        },
        index,
      )
    })
  }
  return clone(WORD_CLOUD_DEFAULT_ITEMS)
}

function extractWordCloudRawItems(input: unknown): unknown[] | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        return null
      }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.wordCloudItems !== undefined) raw = obj.wordCloudItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.values !== undefined) raw = obj.values
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.d)) {
      return obj.d.map((entry) => {
        const rec = asRecord(entry)
        const p = asRecord(rec.p)
        const s = asRecord(rec.s)
        return {
          displayName: p.displayName ?? p.name ?? rec.displayName ?? rec.name,
          tag: p.tag ?? rec.tag,
          toolTip: p.toolTip ?? p.tooltip ?? rec.toolTip,
          weight: s.weight ?? rec.weight ?? p.weight,
          font: s.font ?? rec.font,
          color: s.color ?? rec.color,
          visible: s.visible ?? rec.visible,
        }
      })
    }
    if (
      obj.displayName !== undefined ||
      obj.name !== undefined ||
      obj.weight !== undefined ||
      obj.toolTip !== undefined
    ) {
      return [obj]
    }
  }
  if (Array.isArray(raw)) return raw
  return null
}

export function parseWordCloudItemsPayload(input: unknown): WordCloudDataItem[] | null {
  const raw = extractWordCloudRawItems(input)
  if (!raw) return null
  const output: WordCloudDataItem[] = []
  raw.forEach((entry, index) => {
    if (entry === null || entry === undefined) return
    if (typeof entry === 'number') {
      output.push(normalizeWordCloudItem({ displayName: String(entry), weight: entry }, output.length))
      return
    }
    if (typeof entry === 'string') {
      output.push(normalizeWordCloudItem({ displayName: entry, weight: 0 }, output.length))
      return
    }
    if (typeof entry === 'object' && !Array.isArray(entry)) {
      output.push(normalizeWordCloudItem(entry, index))
    }
  })
  return output
}

const WORD_CLOUD_STYLE_KEYS = new Set(['font', 'color', 'visible'])

export function mergeWordCloudBindingItems(node: Node2D, input: unknown): WordCloudDataItem[] | null {
  const rawItems = extractWordCloudRawItems(input)
  if (!rawItems) return null
  const existing = Array.isArray(node.chartData?.wordCloudItems)
    ? (node.chartData?.wordCloudItems as Array<Record<string, unknown>>)
    : []
  const template = existing[0]
  const used = new Set<number>()
  const output: WordCloudDataItem[] = []

  const pickTemplateStyle = (base: WordCloudDataItem) => {
    if (!template) return
    for (const key of WORD_CLOUD_STYLE_KEYS) {
      if (base[key] === undefined && template[key] !== undefined) base[key] = clone(template[key])
    }
  }

  rawItems.forEach((entry, index) => {
    if (entry === null || entry === undefined) return
    const rec = typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : undefined
    const incomingName = rec
      ? String(rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? '').trim()
      : typeof entry === 'string'
        ? entry.trim()
        : ''
    let staticIdx = -1
    if (incomingName) {
      staticIdx = existing.findIndex(
        (item, i) => !used.has(i) && String(item?.displayName ?? item?.name ?? '') === incomingName,
      )
    }
    if (staticIdx < 0 && rec) {
      for (const key of ['id', 'tag', 'name', 'displayName', 'label', 'title'] as const) {
        const incomingValue = rec[key]
        if (incomingValue === undefined || incomingValue === null || incomingValue === '') continue
        const found = existing.findIndex(
          (item, i) => !used.has(i) && String(item?.[key] ?? '') === String(incomingValue),
        )
        if (found >= 0) {
          staticIdx = found
          break
        }
      }
    }
    if (staticIdx < 0 && index < existing.length && !used.has(index)) staticIdx = index
    const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
    if (staticIdx >= 0) used.add(staticIdx)

    const base: WordCloudDataItem = staticItem
      ? clone(staticItem) as WordCloudDataItem
      : normalizeWordCloudItem({ displayName: `Word${index + 1}`, weight: 0 }, index)
    pickTemplateStyle(base)

    if (rec) {
      const displayName = rec.displayName ?? rec.name ?? rec.label ?? rec.title
      if (displayName !== undefined && displayName !== null) base.displayName = String(displayName)
      if (rec.tag !== undefined && rec.tag !== null) base.tag = String(rec.tag)
      const toolTip = rec.toolTip ?? rec.tooltip
      if (toolTip !== undefined && toolTip !== null) base.toolTip = String(toolTip)
      const weightRaw = rec.weight ?? rec.value ?? rec.count
      if (weightRaw !== undefined && weightRaw !== null && weightRaw !== '' && Number.isFinite(Number(weightRaw))) {
        base.weight = Number(weightRaw)
      }
      for (const key of WORD_CLOUD_STYLE_KEYS) {
        if (staticItem && staticItem[key] !== undefined) base[key] = clone(staticItem[key])
        else if (staticItem) delete base[key]
      }
    } else if (typeof entry === 'number' && Number.isFinite(entry)) {
      base.weight = entry
    } else if (typeof entry === 'string') {
      base.displayName = entry
    }
    if (!base.displayName) base.displayName = `Word${index + 1}`
    output.push(base)
  })
  return output
}

function readWordCloudItemValue(item: WordCloudDataItem, key: string, accessType: string): unknown {
  if (accessType === 's') {
    const styles = asRecord(item.styles)
    return key in styles ? styles[key] : item[key]
  }
  if (accessType === 'p') {
    const getterName = `get${key.charAt(0).toUpperCase()}${key.slice(1)}`
    const getter = (item as WordCloudRecord)[getterName]
    if (typeof getter === 'function') return getter.call(item)
    const props = asRecord(item.properties)
    return key in props ? props[key] : item[key]
  }
  const attrs = asRecord(item.attrs)
  return key in attrs ? attrs[key] : item[key]
}

export function resolveWordCloudItemWeight(
  item: WordCloudDataItem,
  valueOption: WordCloudRecord,
  node: Node2D,
  view: Record<string, unknown>,
): number {
  const getValue = String(valueOption.getValue || '').trim()
  if (getValue) {
    const custom = callListFunction(getValue, ['info', 'data', 'view'], [{ valueData: item }, node, view])
    if (custom !== undefined && custom !== null) {
      const n = Number(custom)
      if (Number.isFinite(n)) return n
    }
  }
  const key = String(valueOption.accessKey || 'weight')
  const accessType = String(valueOption.accessType || 's')
  const raw = readWordCloudItemValue(item, key, accessType)
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

export function isWordCloudItemVisible(
  item: WordCloudDataItem,
  config: WordCloudConfig,
  node: Node2D,
  view: Record<string, unknown>,
): boolean {
  const code = config.isVisible.trim()
  if (code) {
    const result = callListFunction(code, ['info', 'data', 'view'], [{ data: item }, node, view])
    return Boolean(result)
  }
  return item.visible !== false
}

export function resolveWordCloudItemColor(
  item: WordCloudDataItem,
  baseColor: unknown,
  config: WordCloudConfig,
  node: Node2D,
  view: Record<string, unknown>,
  info: { text: string; weight: number },
): unknown {
  const code = config.getLabelColor.trim()
  if (!code) return baseColor
  const result = callListFunction(
    code,
    ['info', 'data', 'view'],
    [{ data: item, text: info.text, weight: info.weight, color: baseColor }, node, view],
  )
  if (Array.isArray(result) || (typeof result === 'string' && result.trim())) return result
  return baseColor
}

export function createWordCloudNodeDataDefaults(): { chartData: Record<string, unknown>; widgetConfig: Record<string, unknown> } {
  return {
    chartData: {
      sourceMode: 'static',
      wordCloudItems: clone(WORD_CLOUD_DEFAULT_ITEMS),
    },
    widgetConfig: {
      wordCloudConfig: createDefaultWordCloudConfig() as unknown as Record<string, unknown>,
    },
  }
}
