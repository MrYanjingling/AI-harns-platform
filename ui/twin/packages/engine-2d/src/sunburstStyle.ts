import type { Node2D } from '@twin-studio/schema'
import { createLoadingStyle } from './loadingStyle'
import { callListFunction } from './listStyle'

export type SunburstRecord = Record<string, any>

export const SUNBURST_DEFAULT_COLORS = [
  'rgb(105,193,242)',
  'rgb(66,117,255)',
  'rgb(20,62,179)',
  'rgb(255,216,59)',
  'rgb(252,182,154)',
  'rgb(98,245,242)',
  'rgb(104,212,143)',
  'rgb(138,117,255)',
]

export const SUNBURST_DEFAULT_BORDER_COLORS = [
  'rgb(184,179,255)',
  'rgb(145,160,255)',
  'rgb(158,216,255)',
  'rgb(145,242,255)',
  'rgb(184,255,250)',
  'rgb(199,255,246)',
  'rgb(114,219,202)',
  'rgb(255,224,184)',
]

export const SUNBURST_DEFAULT_ITEMS: SunburstRecord[] = [
  {
    name: '1',
    children: [
      {
        name: '1-1',
        value: 15,
        children: [{ name: '1-1-1', value: 10 }],
      },
      { name: '1-2', value: 15 },
    ],
  },
  {
    name: '2',
    children: [{ name: '2-1', value: 15 }],
  },
]

export const DEFAULT_SUNBURST_ITEM_STYLE: SunburstRecord = {
  gradientFromCenter: false,
  color: '',
  innerCornerRadius: 0,
  outerCornerRadius: 0,
  shadowColor: 'rgb(0,0,0)',
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  innerBorderVisible: true,
  borderColor: '',
  borderWidth: 0,
  borderPattern: [],
  borderDashOffset: 0,
  borderCap: 'butt',
  borderJoin: 'miter',
}

export const DEFAULT_SUNBURST_LABEL_STYLE: SunburstRecord = {
  visible: true,
  position: 'inside',
  distance: 5,
  align: 'center',
  vAlign: 'middle',
  rotate: 0,
  rotateType: 'fromRotate',
  color: 'rgb(255,255,255)',
  font: '14px arial, sans-serif',
  lineHeight: 0,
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

export const DEFAULT_SUNBURST_LEVEL_STYLE: SunburstRecord = {
  innerRadius: '',
  outerRadius: '',
  itemStyle: {},
  labelStyle: {},
  hoverStyle: { itemStyle: {}, labelStyle: {} },
}

export const DEFAULT_SUNBURST_HOVER_STYLE: SunburstRecord = {
  focus: 'none',
  blurOpacity: 0.5,
  cursor: 'pointer',
  itemStyle: {},
  labelStyle: {},
}

export const DEFAULT_SUNBURST_TRANSITION: SunburstRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const DEFAULT_SUNBURST_VALUE_OPTION: SunburstRecord = {
  accessKey: 'value',
  accessType: 'a',
  getValue: '',
}

export interface SunburstConfig {
  [key: string]: unknown
  themeClass: string
  colors: unknown[]
  borderColors: unknown[]
  sortType: string
  loading: boolean
  showZero: boolean
  clickDrill: boolean
  loadingStyle: SunburstRecord
  transition: SunburstRecord
  valueOption: SunburstRecord
  centerX: number
  centerY: number
  innerRadius: number
  outerRadius: number
  levelGap: number
  maxValue: number
  clockwise: boolean
  startAngle: number
  totalAngle: number
  minAngle: number
  minShowLabelAngle: number
  itemStyle: SunburstRecord
  labelStyle: SunburstRecord
  levelsStyle: SunburstRecord[]
  hoverStyle: SunburstRecord
  showRing: boolean
  ringBackground: string
  toolTipEnabled: boolean
  toolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  draw: string
  handleEvent: string
}

function asRecord(v: unknown): SunburstRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as SunburstRecord) : {}
}
function num(v: unknown, f: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : f
}
function bool(v: unknown, f: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return f
}
function str(v: unknown, f = ''): string {
  return typeof v === 'string' ? v : f
}
function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    if (value === undefined || value === null) continue
    const text = String(value)
    if (text.length > 0) return text
  }
  return ''
}
function paintValue(v: unknown, fallback: string): unknown {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return clone(v)
  return fallback
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}
function normalizeList(v: unknown, fallback: unknown[]): unknown[] {
  if (!Array.isArray(v) || v.length === 0) return clone(fallback)
  return v.filter((x) => x !== null && x !== undefined && x !== '').map((x) => (Array.isArray(x) ? clone(x) : String(x)))
}
function normalizePadding(v: unknown, fallback: [number, number, number, number]): [number, number, number, number] {
  if (Array.isArray(v)) {
    const list = v.map((x) => num(x, 0))
    if (list.length === 1) return [list[0]!, list[0]!, list[0]!, list[0]!]
    if (list.length === 2) return [list[0]!, list[1]!, list[0]!, list[1]!]
    if (list.length === 3) return [list[0]!, list[1]!, list[2]!, list[1]!]
    if (list.length >= 4) return [list[0]!, list[1]!, list[2]!, list[3]!]
  }
  if (typeof v === 'number' && Number.isFinite(v)) return [v, v, v, v]
  return [...fallback] as [number, number, number, number]
}

function normalizeItemStyle(raw: unknown, base: SunburstRecord = DEFAULT_SUNBURST_ITEM_STYLE): SunburstRecord {
  const r = asRecord(raw)
  const b = asRecord(base)
  return {
    ...b,
    ...r,
    gradientFromCenter: bool(r.gradientFromCenter ?? b.gradientFromCenter, false),
    color: paintValue(r.color ?? b.color, ''),
    innerCornerRadius: Math.max(0, num(r.innerCornerRadius ?? b.innerCornerRadius, 0)),
    outerCornerRadius: Math.max(0, num(r.outerCornerRadius ?? b.outerCornerRadius, 0)),
    shadowColor: str(r.shadowColor ?? b.shadowColor, ''),
    shadowBlur: Math.max(0, num(r.shadowBlur ?? b.shadowBlur, 0)),
    shadowOffsetX: num(r.shadowOffsetX ?? b.shadowOffsetX, 0),
    shadowOffsetY: num(r.shadowOffsetY ?? b.shadowOffsetY, 0),
    innerBorderVisible: bool(r.innerBorderVisible ?? b.innerBorderVisible, true),
    borderColor: str(r.borderColor ?? b.borderColor, ''),
    borderWidth: Math.max(0, num(r.borderWidth ?? b.borderWidth, 0)),
    borderPattern: Array.isArray(r.borderPattern ?? b.borderPattern) ? (r.borderPattern ?? b.borderPattern).map((x: unknown) => Math.max(0, num(x, 0))).filter((x: number) => x > 0) : [],
    borderDashOffset: num(r.borderDashOffset ?? b.borderDashOffset, 0),
    borderCap: str(r.borderCap ?? b.borderCap, 'butt') || 'butt',
    borderJoin: str(r.borderJoin ?? b.borderJoin, 'miter') || 'miter',
  }
}

function normalizeLabelStyle(raw: unknown, base: SunburstRecord = DEFAULT_SUNBURST_LABEL_STYLE): SunburstRecord {
  const r = asRecord(raw)
  const b = asRecord(base)
  const position = str(r.position ?? b.position, 'inside')
  const rotateType = str(r.rotateType ?? b.rotateType, 'fromRotate')
  const overflow = str(r.overflow ?? b.overflow, 'clip')
  return {
    ...b,
    ...r,
    visible: bool(r.visible ?? b.visible, true),
    position: position === 'outside' ? 'outside' : 'inside',
    distance: num(r.distance ?? b.distance, 5),
    align: ['', 'left', 'center', 'right'].includes(String(r.align ?? b.align)) ? String(r.align ?? b.align) : 'center',
    vAlign: ['', 'top', 'middle', 'bottom'].includes(String(r.vAlign ?? b.vAlign)) ? String(r.vAlign ?? b.vAlign) : 'middle',
    rotate: num(r.rotate ?? b.rotate, 0),
    rotateType: ['fromRotate', 'radial', 'tangential'].includes(rotateType) ? rotateType : 'fromRotate',
    color: paintValue(r.color ?? b.color, 'rgb(255,255,255)'),
    font: str(r.font ?? b.font, '14px arial, sans-serif') || '14px arial, sans-serif',
    lineHeight: Math.max(0, num(r.lineHeight ?? b.lineHeight, 0)),
    overflow: ['clip', 'ellipsis', 'break', 'breakWord'].includes(overflow) ? overflow : 'clip',
    ellipsis: str(r.ellipsis ?? b.ellipsis, '...'),
    formatter: str(r.formatter ?? b.formatter, ''),
    getFormatter: str(r.getFormatter ?? b.getFormatter, ''),
    rich: Array.isArray(r.rich ?? b.rich) ? clone((r.rich ?? b.rich) as unknown[]) : [],
    padding: normalizePadding(r.padding ?? b.padding, [0, 0, 0, 0]),
    width: Math.max(0, num(r.width ?? b.width, 0)),
    height: Math.max(0, num(r.height ?? b.height, 0)),
    background: paintValue(r.background ?? b.background, ''),
    draw: str(r.draw ?? b.draw, ''),
    borderColor: str(r.borderColor ?? b.borderColor, ''),
    borderWidth: Math.max(0, num(r.borderWidth ?? b.borderWidth, 0)),
    borderPattern: Array.isArray(r.borderPattern ?? b.borderPattern) ? (r.borderPattern ?? b.borderPattern).map((x: unknown) => Math.max(0, num(x, 0))).filter((x: number) => x > 0) : [],
    borderDashOffset: num(r.borderDashOffset ?? b.borderDashOffset, 0),
    cornerRadius: Math.max(0, num(r.cornerRadius ?? b.cornerRadius, 0)),
    shadowColor: str(r.shadowColor ?? b.shadowColor, ''),
    shadowBlur: Math.max(0, num(r.shadowBlur ?? b.shadowBlur, 6)),
    shadowOffsetX: num(r.shadowOffsetX ?? b.shadowOffsetX, 3),
    shadowOffsetY: num(r.shadowOffsetY ?? b.shadowOffsetY, 3),
  }
}

function normalizeLevelStyle(raw: unknown): SunburstRecord {
  const r = asRecord(raw)
  const hover = asRecord(r.hoverStyle)
  return {
    innerRadius: typeof r.innerRadius === 'number' ? r.innerRadius : str(r.innerRadius, ''),
    outerRadius: typeof r.outerRadius === 'number' ? r.outerRadius : str(r.outerRadius, ''),
    itemStyle: { ...asRecord(r.itemStyle) },
    labelStyle: { ...asRecord(r.labelStyle) },
    hoverStyle: {
      itemStyle: { ...asRecord(hover.itemStyle) },
      labelStyle: { ...asRecord(hover.labelStyle) },
    },
  }
}

function normalizeHoverStyle(raw: unknown): SunburstRecord {
  const r = asRecord(raw)
  const focus = str(r.focus, 'none')
  return {
    focus: ['none', 'self', 'ancestor', 'descendant'].includes(focus) ? focus : 'none',
    blurOpacity: Math.max(0, Math.min(1, num(r.blurOpacity, 0.5))),
    cursor: str(r.cursor, 'pointer') || 'pointer',
    itemStyle: { ...asRecord(r.itemStyle) },
    labelStyle: { ...asRecord(r.labelStyle) },
  }
}

export function createDefaultSunburstConfig(): SunburstConfig {
  return {
    themeClass: '',
    colors: [...SUNBURST_DEFAULT_COLORS],
    borderColors: [...SUNBURST_DEFAULT_BORDER_COLORS],
    sortType: '',
    loading: false,
    showZero: true,
    clickDrill: true,
    loadingStyle: createLoadingStyle(),
    transition: clone(DEFAULT_SUNBURST_TRANSITION),
    valueOption: { ...DEFAULT_SUNBURST_VALUE_OPTION },
    centerX: 0.5,
    centerY: 0.5,
    innerRadius: 0,
    outerRadius: 1,
    levelGap: 0,
    maxValue: 0,
    clockwise: true,
    startAngle: 90,
    totalAngle: 360,
    minAngle: 0,
    minShowLabelAngle: 0,
    itemStyle: { ...DEFAULT_SUNBURST_ITEM_STYLE, borderPattern: [] },
    labelStyle: { ...DEFAULT_SUNBURST_LABEL_STYLE, rich: [], padding: [0, 0, 0, 0], borderPattern: [] },
    levelsStyle: [],
    hoverStyle: { ...DEFAULT_SUNBURST_HOVER_STYLE, itemStyle: {}, labelStyle: {} },
    showRing: false,
    ringBackground: '',
    toolTipEnabled: true,
    toolTipFormatter: '',
    getToolTipFormatter: '',
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    draw: '',
    handleEvent: '',
  }
}

export function resolveSunburstConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): SunburstConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.sunburstConfig && typeof wc.sunburstConfig === 'object' ? wc.sunburstConfig : {})
  const base = createDefaultSunburstConfig()
  const valueOptionRaw = asRecord(raw.valueOption)
  const sortTypeRaw = str(raw.sortType, base.sortType)
  const levelsRaw = Array.isArray(raw.levelsStyle) ? raw.levelsStyle : []
  const hoverRaw = asRecord(raw.hoverStyle)
  const toolTipImage = typeof raw.toolTipImage === 'string' ? raw.toolTipImage : str(asRecord(raw.toolTipImage).value, '')
  return {
    themeClass: str(raw.themeClass, base.themeClass),
    colors: normalizeList(raw.colors, base.colors),
    borderColors: normalizeList(raw.borderColors, base.borderColors),
    sortType: ['', 'asc', 'desc'].includes(sortTypeRaw) ? sortTypeRaw : '',
    loading: bool(raw.loading, base.loading),
    showZero: bool(raw.showZero, base.showZero),
    clickDrill: bool(raw.clickDrill, base.clickDrill),
    loadingStyle: createLoadingStyle(raw.loadingStyle, base.loadingStyle),
    transition: { ...clone(base.transition), ...asRecord(raw.transition) },
    valueOption: {
      accessKey: str(valueOptionRaw.accessKey, 'value') || 'value',
      accessType: ['a', 's', 'p'].includes(str(valueOptionRaw.accessType, 'a')) ? str(valueOptionRaw.accessType, 'a') : 'a',
      getValue: str(valueOptionRaw.getValue, ''),
    },
    centerX: Math.max(0, num(raw.centerX, base.centerX)),
    centerY: Math.max(0, num(raw.centerY, base.centerY)),
    innerRadius: Math.max(0, num(raw.innerRadius, base.innerRadius)),
    outerRadius: Math.max(0, num(raw.outerRadius, base.outerRadius)),
    levelGap: Math.max(0, num(raw.levelGap, base.levelGap)),
    maxValue: Math.max(0, num(raw.maxValue, base.maxValue)),
    clockwise: bool(raw.clockwise, base.clockwise),
    startAngle: num(raw.startAngle, base.startAngle),
    totalAngle: Math.max(0, num(raw.totalAngle, base.totalAngle)),
    minAngle: Math.max(0, num(raw.minAngle, base.minAngle)),
    minShowLabelAngle: Math.max(0, num(raw.minShowLabelAngle, base.minShowLabelAngle)),
    itemStyle: normalizeItemStyle(raw.itemStyle),
    labelStyle: normalizeLabelStyle(raw.labelStyle),
    levelsStyle: levelsRaw.map((level) => normalizeLevelStyle(level)),
    hoverStyle: normalizeHoverStyle(hoverRaw),
    showRing: bool(raw.showRing, base.showRing),
    ringBackground: str(raw.ringBackground, base.ringBackground),
    toolTipEnabled: bool(raw.toolTipEnabled, base.toolTipEnabled),
    toolTipFormatter: str(raw.toolTipFormatter, base.toolTipFormatter),
    getToolTipFormatter: str(raw.getToolTipFormatter, ''),
    toolTipImage,
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    draw: str(raw.draw, ''),
    handleEvent: str(raw.handleEvent, ''),
  }
}

export interface SunburstItemData {
  id: string
  index: number
  name: string
  tag: string
  value: number
  hasValue: boolean
  visible: boolean
  depth: number
  siblingIndex: number
  color: unknown
  itemStyle: SunburstRecord
  labelStyle: SunburstRecord
  hoverStyle: SunburstRecord
  children: SunburstItemData[]
  parent: SunburstItemData | null
  rootParent: SunburstItemData | null
  raw: SunburstRecord
}

function readAccessValue(raw: SunburstRecord, key: string, accessType: string): unknown {
  if (accessType === 's') {
    const styles = asRecord(raw.s ?? raw.styles)
    if (key in styles) return styles[key]
    const itemStyle = asRecord(raw.itemStyle)
    if (key in itemStyle) return itemStyle[key]
    return raw[key]
  }
  if (accessType === 'p') {
    const props = asRecord(raw.p ?? raw.properties)
    if (key in props) return props[key]
    return raw[key]
  }
  const attrs = asRecord(raw.a ?? raw.attrs)
  if (key in attrs) return attrs[key]
  return raw[key]
}

function itemValue(raw: SunburstRecord, config: SunburstConfig, node: Node2D): number | undefined {
  const opt = config.valueOption
  const key = str(opt.accessKey, 'value') || 'value'
  if (str(opt.getValue, '').trim()) {
    const custom = callListFunction(str(opt.getValue), ['info', 'data', 'view'], [{ valueData: raw, data: raw }, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null && Number.isFinite(Number(custom))) return Math.max(0, Number(custom))
    return undefined
  }
  const rawValue = readAccessValue(raw, key, str(opt.accessType, 'a'))
  if (rawValue === undefined || rawValue === null || rawValue === '') return undefined
  const n = Number(rawValue)
  return Number.isFinite(n) ? Math.max(0, n) : undefined
}

function parseSunburstItemRecord(entry: SunburstRecord, idx: number, fallbackPrefix: string): SunburstRecord {
  const rec = asRecord(entry)
  const props = asRecord(rec.p)
  const attrs = asRecord(rec.a ?? rec.attrs)
  const styles = asRecord(rec.s ?? rec.styles)
  const nameSource = firstNonEmpty(rec.name, rec.displayName, props.displayName, props.name, rec.label, rec.title, props.label, props.title)
  const item: SunburstRecord = { name: nameSource || `${fallbackPrefix}${idx + 1}` }
  Object.defineProperty(item, '__sunburstHasName', { value: Boolean(nameSource), enumerable: false })
  if (rec.id !== undefined && rec.id !== null) item.id = String(rec.id)
  else if (rec.i !== undefined && rec.i !== null) item.id = String(rec.i)
  if (rec.displayName !== undefined && rec.displayName !== null) item.displayName = String(rec.displayName)
  else if (props.displayName !== undefined && props.displayName !== null) item.displayName = String(props.displayName)
  if (rec.label !== undefined && rec.label !== null) item.label = String(rec.label)
  if (rec.title !== undefined && rec.title !== null) item.title = String(rec.title)
  if (rec.tag !== undefined && rec.tag !== null) item.tag = String(rec.tag)
  else if (rec.a !== undefined && typeof rec.a === 'object' && !Array.isArray(rec.a) && rec.a.tag !== undefined) item.tag = String(rec.a.tag)
  else if (props.tag !== undefined && props.tag !== null) item.tag = String(props.tag)
  if (typeof rec.visible === 'boolean' || rec.visible === false || rec.visible === true) item.visible = rec.visible !== false
  const valueRaw = rec.value ?? attrs.value ?? props.value
  if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) item.value = Number(valueRaw)
  const colorRaw = rec.color ?? attrs.color ?? styles.color ?? props.color
  if (typeof colorRaw === 'string' || Array.isArray(colorRaw)) item.color = Array.isArray(colorRaw) ? clone(colorRaw) : colorRaw
  const styleSources = [
    rec.itemStyle,
    attrs.itemStyle,
    styles.itemStyle,
    asRecord(styles.styles).itemStyle,
  ]
  for (const source of styleSources) {
    if (source && typeof source === 'object' && !Array.isArray(source)) {
      item.itemStyle = { ...asRecord(item.itemStyle), ...asRecord(source) }
    }
  }
  const labelSources = [rec.labelStyle, attrs.labelStyle, styles.labelStyle, asRecord(styles.styles).labelStyle]
  for (const source of labelSources) {
    if (source && typeof source === 'object' && !Array.isArray(source)) {
      item.labelStyle = { ...asRecord(item.labelStyle), ...asRecord(source) }
    }
  }
  const hoverSources = [rec.hoverStyle, attrs.hoverStyle, styles.hoverStyle, asRecord(styles.styles).hoverStyle]
  for (const source of hoverSources) {
    if (source && typeof source === 'object' && !Array.isArray(source)) {
      item.hoverStyle = { ...asRecord(item.hoverStyle), ...asRecord(source) }
    }
  }
  const childRaw = rec.children ?? props.children ?? attrs.children
  if (Array.isArray(childRaw)) {
    item.children = convertSunburstList(childRaw, fallbackPrefix)
  }
  return item
}

function convertSunburstList(list: unknown[], fallbackPrefix = ''): SunburstRecord[] {
  const out: SunburstRecord[] = []
  list.forEach((entry, idx) => {
    if (entry === null || entry === undefined) return
    if (typeof entry === 'number' || typeof entry === 'string') {
      const n = Number(entry)
      out.push({ name: String(entry), value: Number.isFinite(n) ? n : 0 })
      return
    }
    if (typeof entry !== 'object' || Array.isArray(entry)) return
    out.push(parseSunburstItemRecord(entry as SunburstRecord, idx, fallbackPrefix))
  })
  return out
}

export function parseSunburstItemsPayload(input: unknown): SunburstRecord[] | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        raw = input
      }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    const inner = asRecord(obj.dataModel)
    if (obj.sunburstItems !== undefined) raw = obj.sunburstItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (inner.d !== undefined && Array.isArray(inner.d)) raw = inner.d
    else if (obj.children !== undefined) raw = [obj]
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.d)) raw = obj.d
  }
  if (!Array.isArray(raw)) return null
  const records = raw.filter((entry) => entry !== null && entry !== undefined && typeof entry === 'object' && !Array.isArray(entry)) as SunburstRecord[]
  const flatRefs = records.length > 0 && raw.every((entry) => entry !== null && entry !== undefined && typeof entry === 'object' && !Array.isArray(entry))
    && records.some((rec) => rec.i !== undefined || (rec.p && typeof rec.p === 'object' && !Array.isArray(rec.p) && (asRecord(rec.p).parent !== undefined || asRecord(rec.p).displayName !== undefined)))
  if (flatRefs && records.some((rec) => rec.i !== undefined || (rec.p && typeof rec.p === 'object' && asRecord(rec.p).parent !== undefined))) {
    const items = raw.map((entry, idx) => {
      if (entry === null || entry === undefined) return null
      if (typeof entry === 'number' || typeof entry === 'string') return { name: String(entry), value: Number.isFinite(Number(entry)) ? Number(entry) : 0 }
      if (typeof entry !== 'object' || Array.isArray(entry)) return null
      return parseSunburstItemRecord(entry as SunburstRecord, idx, '')
    })
    const byId = new Map<string, { item: SunburstRecord; parentKey?: string }>()
    const ordered: Array<{ item: SunburstRecord; parentKey?: string }> = []
    raw.forEach((entry, idx) => {
      const item = items[idx]
      if (!item) return
      const rec = asRecord(entry)
      const props = asRecord(rec.p)
      const id = firstNonEmpty(rec.i, rec.id, item.id)
      const parentRaw = props.parent ?? rec.parent ?? rec.parentId
      let parentKey = ''
      if (parentRaw && typeof parentRaw === 'object' && !Array.isArray(parentRaw)) {
        const pr = asRecord(parentRaw)
        parentKey = firstNonEmpty(pr.__i, pr.i, pr.id)
      } else if (parentRaw !== undefined && parentRaw !== null) {
        parentKey = String(parentRaw)
      }
      const entryInfo = { item, ...(parentKey ? { parentKey } : {}) }
      ordered.push(entryInfo)
      if (id) byId.set(id, entryInfo)
    })
    const roots: SunburstRecord[] = []
    for (const info of ordered) {
      if (info.parentKey && byId.has(info.parentKey)) {
        const parent = byId.get(info.parentKey)!.item
        const children = Array.isArray(parent.children) ? parent.children : []
        children.push(info.item)
        parent.children = children
      } else {
        roots.push(info.item)
      }
    }
    return roots
  }
  return convertSunburstList(raw)
}

function copySunburstTemplateStyle(base: SunburstRecord, template?: SunburstRecord): void {
  if (!template) return
  for (const key of ['itemStyle', 'labelStyle', 'hoverStyle'] as const) {
    if (base[key] === undefined && template[key] !== undefined) base[key] = clone(template[key])
  }
}

function sunburstIdentityValues(raw: SunburstRecord): Set<string> {
  const values = new Set<string>()
  const add = (value: unknown) => {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item === undefined || item === null) continue
      const text = String(item).trim()
      if (text) values.add(text)
    }
  }
  for (const key of ['id', 'tag', 'name', 'displayName', 'label', 'title']) add(raw[key])
  return values
}

function mergeSunburstItem(staticRaw: SunburstRecord | undefined, incomingRaw: SunburstRecord, templateRaw?: SunburstRecord): SunburstRecord {
  const base = staticRaw ? clone(staticRaw) : { name: firstNonEmpty(incomingRaw.name, incomingRaw.displayName, incomingRaw.label, incomingRaw.title) || '1' }
  copySunburstTemplateStyle(base, templateRaw)
  const hasExplicitName = (incomingRaw as SunburstRecord).__sunburstHasName !== false
  if (hasExplicitName) {
    const displayName = firstNonEmpty(incomingRaw.name, incomingRaw.displayName, incomingRaw.label, incomingRaw.title)
    if (displayName) base.name = displayName
  }
  if (incomingRaw.displayName !== undefined && incomingRaw.displayName !== null) base.displayName = String(incomingRaw.displayName)
  if (incomingRaw.label !== undefined && incomingRaw.label !== null) base.label = String(incomingRaw.label)
  if (incomingRaw.title !== undefined && incomingRaw.title !== null) base.title = String(incomingRaw.title)
  if (incomingRaw.id !== undefined && incomingRaw.id !== null && incomingRaw.id !== '') base.id = String(incomingRaw.id)
  if (incomingRaw.tag !== undefined && incomingRaw.tag !== null) base.tag = String(incomingRaw.tag)
  if (incomingRaw.value !== undefined && incomingRaw.value !== null && incomingRaw.value !== '' && Number.isFinite(Number(incomingRaw.value))) base.value = Number(incomingRaw.value)
  if (Array.isArray(incomingRaw.children)) {
    const staticChildren = Array.isArray(base.children) ? (base.children as SunburstRecord[]) : []
    base.children = mergeSunburstList(staticChildren, incomingRaw.children as SunburstRecord[], staticChildren[0])
  } else if (staticRaw && Array.isArray(staticRaw.children)) {
    base.children = clone(staticRaw.children)
  }
  for (const key of ['itemStyle', 'labelStyle', 'hoverStyle'] as const) {
    if (staticRaw && staticRaw[key] !== undefined) base[key] = clone(staticRaw[key])
    else if (staticRaw) delete base[key]
  }
  return base
}

function mergeSunburstList(staticList: SunburstRecord[], incomingList: SunburstRecord[], template?: SunburstRecord): SunburstRecord[] {
  const used = new Set<number>()
  const merged: SunburstRecord[] = []
  incomingList.forEach((incoming, index) => {
    const incomingValues = sunburstIdentityValues(incoming)
    let staticIdx = -1
    if (incomingValues.size > 0) {
      staticIdx = staticList.findIndex((item, i) => {
        if (used.has(i)) return false
        for (const value of sunburstIdentityValues(item)) if (incomingValues.has(value)) return true
        return false
      })
    }
    if (staticIdx < 0 && index < staticList.length && !used.has(index)) staticIdx = index
    const staticItem = staticIdx >= 0 ? staticList[staticIdx] : undefined
    if (staticIdx >= 0) used.add(staticIdx)
    merged.push(mergeSunburstItem(staticItem, incoming, staticItem ? undefined : template))
  })
  return merged
}

export function mergeSunburstItemPayload(staticRaw: SunburstRecord | undefined, incomingRaw: unknown): SunburstRecord | null {
  let parsed: SunburstRecord[] | null = null
  if (Array.isArray(incomingRaw)) parsed = parseSunburstItemsPayload(incomingRaw)
  else if (incomingRaw && typeof incomingRaw === 'object') parsed = parseSunburstItemsPayload([incomingRaw])
  else parsed = parseSunburstItemsPayload(incomingRaw)
  const incoming = parsed?.[0]
  if (!incoming) return null
  return mergeSunburstItem(staticRaw, incoming, staticRaw ? undefined : undefined)
}

export function mergeSunburstBindingData(node: Node2D, input: unknown): { items: SunburstRecord[] } | null {
  const incoming = parseSunburstItemsPayload(input)
  if (!incoming) return null
  const existing = Array.isArray(asRecord(node.chartData).sunburstItems)
    ? (asRecord(node.chartData).sunburstItems as SunburstRecord[]).map((entry) => ({ ...entry }))
    : []
  const template = existing[0]
  return { items: mergeSunburstList(existing, incoming, template) }
}

export function getSunburstItems(node: Node2D, config?: SunburstConfig): SunburstItemData[] {
  const cfg = config ?? resolveSunburstConfig(node.widgetConfig ?? {}, node)
  const chartData = asRecord(node.chartData)
  let source: unknown[] = SUNBURST_DEFAULT_ITEMS
  if (Array.isArray(chartData.sunburstItems)) source = chartData.sunburstItems as unknown[]
  let index = 0
  const build = (list: unknown[], parent: SunburstItemData | null, depth: number, rootParent: SunburstItemData | null, prefix: string): SunburstItemData[] => {
    const out: SunburstItemData[] = []
    list.forEach((entry, siblingIndex) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return
      const raw = asRecord(entry)
      const childRaw = Array.isArray(raw.children) ? raw.children : []
      const ownValue = itemValue(raw, cfg, node)
      const hasValue = ownValue !== undefined
      const item: SunburstItemData = {
        id: prefix ? `${prefix}.${siblingIndex}` : String(siblingIndex),
        index: index++,
        name: firstNonEmpty(raw.displayName, raw.name, raw.label, raw.title) || `类别${siblingIndex + 1}`,
        tag: str(raw.tag, ''),
        value: ownValue ?? 0,
        hasValue,
        visible: raw.visible !== false,
        depth,
        siblingIndex,
        color: typeof raw.color === 'string' || Array.isArray(raw.color) ? raw.color : '',
        itemStyle: { ...asRecord(raw.itemStyle) },
        labelStyle: { ...asRecord(raw.labelStyle) },
        hoverStyle: normalizeHoverStyle(raw.hoverStyle),
        children: [],
        parent,
        rootParent,
        raw,
      }
      if (childRaw.length > 0) {
        item.children = build(childRaw, item, depth + 1, rootParent ?? item, item.id)
      }
      if (!hasValue && item.children.length > 0) {
        item.value = item.children.filter((c) => c.visible).reduce((sum, c) => sum + Math.max(0, c.value), 0)
      }
      out.push(item)
    })
    const visible = out.filter((it) => it.visible)
    out.forEach((it) => {
      it.siblingIndex = visible.indexOf(it)
    })
    return out
  }
  const result = build(source, null, 0, null, '')
  return result
}

export function getSunburstVisibleItems(items: SunburstItemData[]): SunburstItemData[] {
  return items.filter((it) => it.visible)
}

export function getSunburstLabel(item: SunburstItemData): string {
  return item.name || item.tag || ''
}

function findSunburstItem(items: SunburstItemData[], id: string | null | undefined): SunburstItemData | null {
  if (!id) return null
  for (const item of items) {
    if (item.id === id) return item
    const found = findSunburstItem(item.children, id)
    if (found) return found
  }
  return null
}

export function mergeSunburstItemStyle(config: SunburstConfig, depth: number, item: SunburstItemData, hovered = false): SunburstRecord {
  const level = config.levelsStyle[depth] ?? {}
  const merged = normalizeItemStyle({ ...config.itemStyle, ...asRecord(level.itemStyle), ...item.itemStyle }, config.itemStyle)
  if (!hovered) return merged
  return normalizeItemStyle({
    ...merged,
    ...asRecord(config.hoverStyle.itemStyle),
    ...asRecord(asRecord(level.hoverStyle).itemStyle),
    ...asRecord(item.hoverStyle.itemStyle),
  }, merged)
}

export function mergeSunburstLabelStyle(config: SunburstConfig, depth: number, item: SunburstItemData, hovered = false): SunburstRecord {
  const level = config.levelsStyle[depth] ?? {}
  const merged = normalizeLabelStyle({ ...config.labelStyle, ...asRecord(level.labelStyle), ...item.labelStyle }, config.labelStyle)
  if (!hovered) return merged
  return normalizeLabelStyle({
    ...merged,
    ...asRecord(config.hoverStyle.labelStyle),
    ...asRecord(asRecord(level.hoverStyle).labelStyle),
    ...asRecord(item.hoverStyle.labelStyle),
  }, merged)
}

export interface SunburstArc {
  item: SunburstItemData
  depth: number
  rootIndex: number
  startAngle: number
  endAngle: number
  angle: number
  midAngle: number
  cx: number
  cy: number
  r0: number
  r: number
  color: unknown
  borderColor: unknown
  value: number
  percent: number
}

export interface SunburstLayout {
  arcs: SunburstArc[]
  cx: number
  cy: number
  innerRadius: number
  outerRadius: number
  startAngle: number
  totalAngle: number
  maxDepth: number
  total: number
  currentRoot: SunburstItemData | null
  displayedItems: SunburstItemData[]
}

function toRadius(value: unknown, refRadius: number, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value <= 1) return Math.max(0, value * refRadius)
    return Math.max(0, value)
  }
  if (typeof value === 'string') {
    const raw = value.trim()
    if (!raw) return fallback
    if (raw.endsWith('%')) {
      const p = Number.parseFloat(raw)
      return Number.isFinite(p) ? Math.max(0, (p / 100) * refRadius) : fallback
    }
    const n = Number.parseFloat(raw)
    if (!Number.isFinite(n)) return fallback
    return n <= 1 ? Math.max(0, n * refRadius) : Math.max(0, n)
  }
  return fallback
}

function nodeMaxDepth(items: SunburstItemData[]): number {
  let max = 0
  const walk = (list: SunburstItemData[], depth: number) => {
    for (const it of list) {
      max = Math.max(max, depth)
      if (it.children.length > 0) walk(it.children, depth + 1)
    }
  }
  walk(items, 0)
  return max
}

function sortItems(items: SunburstItemData[], sortType: string): SunburstItemData[] {
  const list = [...items]
  if (sortType === 'asc' || sortType === 'desc') {
    const dir = sortType === 'asc' ? 1 : -1
    list.sort((a, b) => (a.value - b.value) * dir || a.siblingIndex - b.siblingIndex)
  }
  return list
}

export function resolveSunburstLayout(node: Node2D, config?: SunburstConfig, items?: SunburstItemData[], currentRootId?: string | null): SunburstLayout {
  const cfg = config ?? resolveSunburstConfig(node.widgetConfig ?? {}, node)
  const allItems = items ?? getSunburstItems(node, cfg)
  const currentRoot = findSunburstItem(allItems, currentRootId)
  const displayedItems = currentRoot && currentRoot.children.length > 0
    ? currentRoot.children.filter((it) => it.visible)
    : currentRoot
      ? [currentRoot]
      : allItems.filter((it) => it.visible)
  const minSide = Math.min(node.width, node.height)
  const refRadius = minSide / 2
  const cx = node.width * cfg.centerX
  const cy = node.height * cfg.centerY
  const innerRadius = toRadius(cfg.innerRadius, refRadius, 0)
  const outerRadius = Math.max(innerRadius, toRadius(cfg.outerRadius, refRadius, refRadius))
  const maxDepth = nodeMaxDepth(displayedItems)
  const ringCount = maxDepth + 1
  const gap = Math.max(0, cfg.levelGap)
  const available = Math.max(0, outerRadius - innerRadius - gap * Math.max(0, ringCount - 1))
  const thickness = ringCount > 0 ? available / ringCount : 0
  const boundsFor = (depth: number): [number, number] => {
    const level = cfg.levelsStyle[depth] ?? {}
    const baseR0 = innerRadius + depth * (thickness + gap)
    const baseR = baseR0 + thickness
    const r0 = toRadius(level.innerRadius, refRadius, baseR0)
    const r = toRadius(level.outerRadius, refRadius, baseR)
    return [Math.max(0, r0), Math.max(0, r)]
  }
  const startAngle = (-cfg.startAngle * Math.PI) / 180
  const totalAngle = (Math.max(0, cfg.totalAngle) * Math.PI) / 180
  const dir = cfg.clockwise ? 1 : -1
  const arcs: SunburstArc[] = []
  const rootTotal = displayedItems.filter((it) => it.visible && (cfg.showZero || it.value > 0)).reduce((sum, it) => sum + Math.max(0, it.value), 0)
  const denominator = cfg.maxValue > 0 ? Math.max(cfg.maxValue, rootTotal) : rootTotal
  const rootSpan = denominator > 0 ? totalAngle * (rootTotal / denominator) : totalAngle

  const allocate = (
    siblings: SunburstItemData[],
    depth: number,
    start: number,
    span: number,
    rootIndex: number,
    parentValue: number,
  ) => {
    const list = sortItems(siblings, cfg.sortType).filter((it) => it.visible && (cfg.showZero || it.value > 0))
    if (list.length === 0 || span <= 0) return
    const sum = list.reduce((s, it) => s + Math.max(0, it.value), 0)
    const minRad = (Math.max(0, cfg.minAngle) * Math.PI) / 180
    const reserved = minRad * list.length
    const fixed = reserved > span ? 0 : reserved
    const rest = Math.max(0, span - fixed)
    const effectiveSum = sum > 0 ? sum : list.length
    const [baseR0, baseR] = boundsFor(depth)
    let cursor = start
    list.forEach((item) => {
      const value = Math.max(0, item.value)
      const arcSpan = sum > 0
        ? fixed > 0 ? minRad + rest * (value / effectiveSum) : span * (value / sum)
        : span / list.length
      const signed = dir * arcSpan
      const a0 = cursor
      const a1 = cursor + signed
      cursor = a1
      const style = mergeSunburstItemStyle(cfg, depth, item)
      const ownColor = (typeof style.color === 'string' && style.color.trim()) || Array.isArray(style.color) && style.color.length > 0 ? style.color : item.color
      const depthColor = cfg.colors[depth % Math.max(1, cfg.colors.length)] ?? '#69c1f2'
      const color = (typeof ownColor === 'string' && ownColor.trim()) || Array.isArray(ownColor) && ownColor.length > 0 ? ownColor : depthColor
      const borderColor = (typeof style.borderColor === 'string' && style.borderColor.trim()) || Array.isArray(style.borderColor) && style.borderColor.length > 0 ? style.borderColor : (cfg.borderColors[depth % Math.max(1, cfg.borderColors.length)] ?? '#ffffff')
      const percent = rootTotal > 0 ? value / rootTotal : parentValue > 0 ? value / parentValue : 0
      const arc: SunburstArc = {
        item,
        depth,
        rootIndex,
        startAngle: a0,
        endAngle: a1,
        angle: arcSpan,
        midAngle: a0 + signed / 2,
        cx,
        cy,
        r0: baseR0,
        r: baseR,
        color,
        borderColor,
        value,
        percent,
      }
      arcs.push(arc)
      if (item.children.length > 0) {
        allocate(item.children, depth + 1, a0, arcSpan, rootIndex, value)
      }
    })
  }

  const rootList = sortItems(displayedItems, cfg.sortType).filter((it) => it.visible && (cfg.showZero || it.value > 0))
  let cursor = startAngle
  const rootsSum = rootList.reduce((s, it) => s + Math.max(0, it.value), 0)
  const minRad = (Math.max(0, cfg.minAngle) * Math.PI) / 180
  const reservedRoot = minRad * rootList.length
  const fixedRoot = reservedRoot > rootSpan ? 0 : reservedRoot
  const restRoot = Math.max(0, rootSpan - fixedRoot)
  rootList.forEach((item, rootIndex) => {
    const value = Math.max(0, item.value)
    const arcSpan = rootsSum > 0
      ? fixedRoot > 0 ? minRad + restRoot * (value / rootsSum) : rootSpan * (value / rootsSum)
      : rootSpan / rootList.length
    const signed = dir * arcSpan
    const a0 = cursor
    const a1 = cursor + signed
    cursor = a1
    const [baseR0, baseR] = boundsFor(0)
    const style = mergeSunburstItemStyle(cfg, 0, item)
    const color = (typeof style.color === 'string' && style.color.trim()) || Array.isArray(style.color) && style.color.length > 0 ? style.color : (item.color || cfg.colors[0 % Math.max(1, cfg.colors.length)] || '#69c1f2')
    const borderColor = (typeof style.borderColor === 'string' && style.borderColor.trim()) || Array.isArray(style.borderColor) && style.borderColor.length > 0 ? style.borderColor : (cfg.borderColors[0 % Math.max(1, cfg.borderColors.length)] ?? '#ffffff')
    const arc: SunburstArc = {
      item,
      depth: 0,
      rootIndex,
      startAngle: a0,
      endAngle: a1,
      angle: arcSpan,
      midAngle: a0 + signed / 2,
      cx,
      cy,
      r0: baseR0,
      r: baseR,
      color,
      borderColor,
      value,
      percent: rootTotal > 0 ? value / rootTotal : 0,
    }
    arcs.push(arc)
    if (item.children.length > 0) {
      allocate(item.children, 1, a0, arcSpan, rootIndex, value)
    }
  })
  return {
    arcs,
    cx,
    cy,
    innerRadius,
    outerRadius,
    startAngle,
    totalAngle,
    maxDepth,
    total: rootTotal,
    currentRoot,
    displayedItems,
  }
}

function normalizeAngle(a: number): number {
  let v = a
  while (v < 0) v += Math.PI * 2
  while (v >= Math.PI * 2) v -= Math.PI * 2
  return v
}

export function sunburstPointInArc(x: number, y: number, arc: SunburstArc): boolean {
  const dx = x - arc.cx
  const dy = y - arc.cy
  const r = Math.hypot(dx, dy)
  if (r < Math.min(arc.r0, arc.r) || r > Math.max(arc.r0, arc.r)) return false
  const pointAngle = Math.atan2(dy, dx)
  const start = arc.startAngle
  const end = arc.endAngle
  if (arc.angle >= Math.PI * 2 - 1e-4) return true
  const lo = Math.min(start, end)
  const hi = Math.max(start, end)
  const sweep = hi - lo
  if (sweep >= Math.PI * 2) return true
  const a = normalizeAngle(pointAngle)
  const s = normalizeAngle(lo)
  const rel = normalizeAngle(a - s)
  return rel <= sweep
}

export function findSunburstArcAt(layout: SunburstLayout, x: number, y: number): SunburstArc | null {
  for (let i = layout.arcs.length - 1; i >= 0; i -= 1) {
    const arc = layout.arcs[i]!
    if (sunburstPointInArc(x, y, arc)) return arc
  }
  return null
}
