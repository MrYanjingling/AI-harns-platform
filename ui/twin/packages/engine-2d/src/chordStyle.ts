import type { Node2D } from '@twin-studio/schema'

import { callListFunction } from './listStyle'
import { createLoadingStyle } from './loadingStyle'

export type ChordRecord = Record<string, any>

export interface ChordNodeItem extends ChordRecord {
  displayName?: string
  name?: string
  tag?: string
  value?: number
  itemStyle?: ChordRecord
  labelStyle?: ChordRecord
  hoverStyle?: ChordRecord
}

export interface ChordLinkItem extends ChordRecord {
  source: string
  target: string
  value: number
  lineStyle?: ChordRecord
  hoverStyle?: ChordRecord
}

export interface ChordConfig extends ChordRecord {
  themeClass: string
  colors: unknown[]
  links: ChordLinkItem[]
  linkMerge: boolean
  loading: boolean
  loadingStyle: ChordRecord
  transition: ChordRecord
  valueOption: ChordRecord
  itemStyle: ChordRecord
  labelStyle: ChordRecord
  lineStyle: ChordRecord
  hoverStyle: ChordRecord
  centerX: number
  centerY: number
  radius: number
  dataWidth: number
  startAngle: number
  gapAngle: number
  toolTipEnabled: boolean
  dataToolTipFormatter: string
  edgeToolTipFormatter: string
  getToolTipFormatter: string
  toolTipImage: string
  getToolTipSize: string
  getToolTipAttr: string
  handleEvent: string
}

export const CHORD_DEFAULT_COLORS = [
  'rgb(105,193,242)',
  'rgb(66,117,255)',
  'rgb(20,62,179)',
  'rgb(255,216,59)',
  'rgb(252,182,154)',
  'rgb(98,245,242)',
  'rgb(104,212,143)',
  'rgb(138,117,255)',
]

export const CHORD_DEFAULT_NODES: ChordNodeItem[] = ['A', 'B', 'C', 'D', 'E', 'F'].map((displayName) => ({ displayName }))

export const CHORD_DEFAULT_LINKS: ChordLinkItem[] = [
  { source: 'A', target: 'B', value: 2 },
  { source: 'B', target: 'C', value: 2 },
  { source: 'A', target: 'C', value: 2 },
  { source: 'C', target: 'D', value: 2 },
  { source: 'C', target: 'E', value: 2 },
  { source: 'D', target: 'E', value: 2 },
  { source: 'E', target: 'F', value: 2 },
]

export const CHORD_DEFAULT_ITEM_STYLE: ChordRecord = {
  color: '',
  innerCornerRadius: 0,
  outerCornerRadius: 0,
  shadowColor: '',
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  borderColor: '',
  borderWidth: 0,
  borderPattern: [],
  borderDashOffset: 0,
}

export const CHORD_DEFAULT_LABEL_STYLE: ChordRecord = {
  surround: false,
  gap: 5,
  color: 'rgb(255,255,255)',
  font: '14px arial, sans-serif',
}

export const CHORD_DEFAULT_LINE_STYLE: ChordRecord = {
  color: '',
  opacity: 0.5,
}

export const CHORD_DEFAULT_HOVER_STYLE: ChordRecord = {
  focusable: true,
  blurOpacity: 0.1,
  lineOpacity: 0.8,
  cursor: 'pointer',
  itemStyle: {},
  labelStyle: {},
  lineStyle: {},
}

export const CHORD_DEFAULT_TRANSITION: ChordRecord = {
  enabled: true,
  duration: 500,
  frames: undefined,
  easing: '',
}

export const CHORD_DEFAULT_VALUE_OPTION: ChordRecord = {
  accessKey: 'value',
  accessType: 'a',
  getValue: '',
}

const ITEM_STYLE_KEYS = ['color', 'innerCornerRadius', 'outerCornerRadius', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'borderColor', 'borderWidth', 'borderPattern', 'borderDashOffset'] as const
const LABEL_STYLE_KEYS = ['surround', 'gap', 'color', 'font'] as const
const LINE_STYLE_KEYS = ['color', 'opacity'] as const

function asRecord(v: unknown): ChordRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as ChordRecord) : {}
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

function paintValue(v: unknown, fallback: string | unknown[]): string | unknown[] {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return clone(v)
  return Array.isArray(fallback) ? clone(fallback) : fallback
}

function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    if (value === undefined || value === null) continue
    const text = String(value)
    if (text.length > 0) return text
  }
  return ''
}

function normalizeTransition(rawValue: unknown): ChordRecord {
  const raw = asRecord(rawValue)
  const frames = intOrUndefined(raw.frames)
  return {
    enabled: bool(raw.enabled, true),
    duration: Math.max(0, num(raw.duration, 500)),
    frames: frames !== undefined ? Math.max(0, frames) : undefined,
    easing: str(raw.easing, ''),
  }
}

function normalizeValueOption(rawValue: unknown): ChordRecord {
  const raw = asRecord(rawValue)
  const accessTypeRaw = str(raw.accessType, 'a')
  return {
    accessKey: str(raw.accessKey, 'value') || 'value',
    accessType: accessTypeRaw === 'a' || accessTypeRaw === 's' || accessTypeRaw === 'p' ? accessTypeRaw : 'a',
    getValue: str(raw.getValue, ''),
  }
}

export function normalizeChordItemStyle(rawValue: unknown, overrideOnly = false): ChordRecord {
  const raw = asRecord(rawValue)
  if (overrideOnly) {
    const out: ChordRecord = {}
    for (const key of ITEM_STYLE_KEYS) {
      if (raw[key] === undefined) continue
      if (key === 'color') out[key] = paintValue(raw[key], '')
      else if (key === 'shadowColor' || key === 'borderColor') out[key] = str(raw[key], '')
      else if (key === 'borderPattern') out[key] = Array.isArray(raw[key]) ? raw[key].map((v: unknown) => Math.max(0, num(v, 0))).filter((v: number) => v > 0) : []
      else if (key === 'innerCornerRadius' || key === 'outerCornerRadius' || key === 'shadowBlur' || key === 'borderWidth') out[key] = Math.max(0, num(raw[key], 0))
      else out[key] = num(raw[key], 0)
    }
    return out
  }
  const base = CHORD_DEFAULT_ITEM_STYLE
  const out: ChordRecord = { ...base, ...raw }
  out.color = paintValue(out.color, '')
  out.innerCornerRadius = Math.max(0, num(out.innerCornerRadius, 0))
  out.outerCornerRadius = Math.max(0, num(out.outerCornerRadius, 0))
  out.shadowColor = str(out.shadowColor, '')
  out.shadowBlur = Math.max(0, num(out.shadowBlur, 0))
  out.shadowOffsetX = num(out.shadowOffsetX, 0)
  out.shadowOffsetY = num(out.shadowOffsetY, 0)
  out.borderColor = str(out.borderColor, '')
  out.borderWidth = Math.max(0, num(out.borderWidth, 0))
  out.borderPattern = Array.isArray(raw.borderPattern)
    ? raw.borderPattern.map((v: unknown) => Math.max(0, num(v, 0))).filter((v: number) => v > 0)
    : []
  out.borderDashOffset = num(out.borderDashOffset, 0)
  return out
}

export function normalizeChordLabelStyle(rawValue: unknown, overrideOnly = false): ChordRecord {
  const raw = asRecord(rawValue)
  if (overrideOnly) {
    const out: ChordRecord = {}
    for (const key of LABEL_STYLE_KEYS) {
      if (raw[key] === undefined) continue
      if (key === 'surround') out[key] = bool(raw[key], false)
      else if (key === 'gap') out[key] = num(raw[key], 5)
      else if (key === 'color') out[key] = paintValue(raw[key], '')
      else out[key] = str(raw[key], '')
    }
    return out
  }
  const base = CHORD_DEFAULT_LABEL_STYLE
  const out: ChordRecord = { ...base, ...raw }
  out.surround = bool(out.surround, false)
  out.gap = num(out.gap, 5)
  out.color = paintValue(out.color, 'rgb(255,255,255)')
  out.font = str(out.font, '14px arial, sans-serif')
  return out
}

export function normalizeChordLineStyle(rawValue: unknown, overrideOnly = false): ChordRecord {
  const raw = asRecord(rawValue)
  if (overrideOnly) {
    const out: ChordRecord = {}
    for (const key of LINE_STYLE_KEYS) {
      if (raw[key] === undefined) continue
      if (key === 'color') out[key] = paintValue(raw[key], '')
      else out[key] = Math.max(0, Math.min(1, num(raw[key], 0.5)))
    }
    return out
  }
  const base = CHORD_DEFAULT_LINE_STYLE
  const out: ChordRecord = { ...base, ...raw }
  out.color = paintValue(out.color, '')
  out.opacity = Math.max(0, Math.min(1, num(out.opacity, 0.5)))
  return out
}

function normalizeHoverStyle(rawValue: unknown): ChordRecord {
  const raw = asRecord(rawValue)
  const base = CHORD_DEFAULT_HOVER_STYLE
  const cursorRaw = str(raw.cursor, 'pointer')
  return {
    focusable: bool(raw.focusable, true),
    blurOpacity: Math.max(0, Math.min(1, num(raw.blurOpacity, base.blurOpacity))),
    lineOpacity: Math.max(0, Math.min(1, num(raw.lineOpacity, base.lineOpacity))),
    cursor: cursorRaw || 'pointer',
    itemStyle: normalizeChordItemStyle(raw.itemStyle, true),
    labelStyle: normalizeChordLabelStyle(raw.labelStyle, true),
    lineStyle: normalizeChordLineStyle(raw.lineStyle, true),
  }
}

export function normalizeChordNode(raw: unknown, index: number): ChordNodeItem {
  const rec = asRecord(raw)
  const scalarName = typeof raw === 'string' ? raw : typeof raw === 'number' ? String(raw) : undefined
  const nameRaw = firstNonEmpty(rec.displayName, rec.name, rec.label, rec.title) || scalarName || ''
  const displayName = raw === undefined || raw === null ? `data_${index}` : nameRaw
  const item: ChordNodeItem = {
    ...rec,
    displayName,
  }
  if (rec.name !== undefined && rec.name !== null) item.name = String(rec.name)
  if (rec.tag !== undefined && rec.tag !== null) item.tag = String(rec.tag)
  if (rec.value !== undefined && rec.value !== null && rec.value !== '' && Number.isFinite(Number(rec.value))) item.value = Number(rec.value)
  if (rec.itemStyle && typeof rec.itemStyle === 'object' && !Array.isArray(rec.itemStyle)) item.itemStyle = normalizeChordItemStyle(rec.itemStyle, true)
  if (rec.labelStyle && typeof rec.labelStyle === 'object' && !Array.isArray(rec.labelStyle)) item.labelStyle = normalizeChordLabelStyle(rec.labelStyle, true)
  if (rec.hoverStyle && typeof rec.hoverStyle === 'object' && !Array.isArray(rec.hoverStyle)) {
    const hs = asRecord(rec.hoverStyle)
    const next: ChordRecord = {}
    if (hs.itemStyle && typeof hs.itemStyle === 'object') next.itemStyle = normalizeChordItemStyle(hs.itemStyle, true)
    if (hs.labelStyle && typeof hs.labelStyle === 'object') next.labelStyle = normalizeChordLabelStyle(hs.labelStyle, true)
    if (Object.keys(next).length > 0) item.hoverStyle = next
  }
  return item
}

export function normalizeChordLink(raw: unknown, index: number): ChordLinkItem {
  const rec = asRecord(raw)
  const source = rec.source === undefined || rec.source === null ? '' : String(rec.source)
  const target = rec.target === undefined || rec.target === null ? '' : String(rec.target)
  const rawValue = rec.value ?? rec.count
  const value = rawValue !== undefined && rawValue !== null && rawValue !== '' && Number.isFinite(Number(rawValue))
    ? Math.max(0, Number(rawValue))
    : 0
  const item: ChordLinkItem = {
    ...rec,
    source,
    target,
    value,
  }
  if (rec.name !== undefined && rec.name !== null) item.name = String(rec.name)
  if (rec.disabled !== undefined) item.disabled = Boolean(rec.disabled)
  if (rec.lineStyle && typeof rec.lineStyle === 'object' && !Array.isArray(rec.lineStyle)) {
    item.lineStyle = normalizeChordLineStyle(rec.lineStyle, true)
  }
  if (rec.labelStyle && typeof rec.labelStyle === 'object' && !Array.isArray(rec.labelStyle)) {
    item.labelStyle = { ...asRecord(rec.labelStyle) }
  }
  if (rec.hoverStyle && typeof rec.hoverStyle === 'object' && !Array.isArray(rec.hoverStyle)) {
    const hs = asRecord(rec.hoverStyle)
    const next: ChordRecord = {}
    if (hs.lineStyle && typeof hs.lineStyle === 'object') next.lineStyle = normalizeChordLineStyle(hs.lineStyle, true)
    if (Object.keys(next).length > 0) item.hoverStyle = next
  }
  if (rec.selectStyle && typeof rec.selectStyle === 'object' && !Array.isArray(rec.selectStyle)) {
    const ss = asRecord(rec.selectStyle)
    item.selectStyle = ss.lineStyle && typeof ss.lineStyle === 'object'
      ? { ...ss, lineStyle: normalizeChordLineStyle(ss.lineStyle, true) }
      : { ...ss }
  }
  void index
  return item
}

export function chordNodeLabel(item: ChordNodeItem): string {
  return firstNonEmpty(item.displayName, item.name)
}

export function getChordNodes(node: Node2D): ChordNodeItem[] {
  const chartData = asRecord(node.chartData)
  if (Array.isArray(chartData.chordNodes)) {
    return chartData.chordNodes.map((entry, index) => normalizeChordNode(entry, index))
  }
  if (Array.isArray(chartData.categories) && chartData.categories.length > 0) {
    return chartData.categories.map((name: unknown, index: number) => normalizeChordNode({ displayName: String(name ?? '') }, index))
  }
  return clone(CHORD_DEFAULT_NODES)
}

export function getChordLinks(node: Node2D, config?: ChordConfig): ChordLinkItem[] {
  if (config && Array.isArray(config.links)) {
    return config.links.map((entry, index) => normalizeChordLink(entry, index))
  }
  const chartData = asRecord(node.chartData)
  if (Array.isArray(chartData.chordLinks)) {
    return chartData.chordLinks.map((entry, index) => normalizeChordLink(entry, index))
  }
  return clone(CHORD_DEFAULT_LINKS)
}

export function createDefaultChordConfig(): ChordConfig {
  return {
    themeClass: '',
    colors: [...CHORD_DEFAULT_COLORS],
    links: clone(CHORD_DEFAULT_LINKS),
    linkMerge: false,
    loading: false,
    loadingStyle: createLoadingStyle(),
    transition: { ...CHORD_DEFAULT_TRANSITION },
    valueOption: { ...CHORD_DEFAULT_VALUE_OPTION },
    itemStyle: clone(CHORD_DEFAULT_ITEM_STYLE),
    labelStyle: clone(CHORD_DEFAULT_LABEL_STYLE),
    lineStyle: clone(CHORD_DEFAULT_LINE_STYLE),
    hoverStyle: clone(CHORD_DEFAULT_HOVER_STYLE),
    centerX: 0.5,
    centerY: 0.5,
    radius: 0.4,
    dataWidth: 20,
    startAngle: 90,
    gapAngle: 8,
    toolTipEnabled: true,
    dataToolTipFormatter: '{a}: {b}',
    edgeToolTipFormatter: '',
    getToolTipFormatter: '',
    toolTipImage: '',
    getToolTipSize: '',
    getToolTipAttr: '',
    handleEvent: '',
  }
}

export function resolveChordConfig(widgetConfig: Record<string, any> | undefined, node?: Node2D): ChordConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.chordConfig)
  const defaults = createDefaultChordConfig()
  return {
    themeClass: str(raw.themeClass, ''),
    colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? clone(raw.colors) : [...CHORD_DEFAULT_COLORS],
    links: Array.isArray(raw.links)
      ? raw.links.map((entry: unknown, index: number) => normalizeChordLink(entry, index))
      : Array.isArray(node?.chartData?.chordLinks)
        ? node!.chartData!.chordLinks.map((entry: unknown, index: number) => normalizeChordLink(entry, index))
        : clone(CHORD_DEFAULT_LINKS),
    linkMerge: bool(raw.linkMerge, false),
    loading: bool(raw.loading, false),
    loadingStyle: createLoadingStyle(raw.loadingStyle),
    transition: normalizeTransition(raw.transition),
    valueOption: normalizeValueOption(raw.valueOption),
    itemStyle: normalizeChordItemStyle(raw.itemStyle),
    labelStyle: normalizeChordLabelStyle(raw.labelStyle),
    lineStyle: normalizeChordLineStyle(raw.lineStyle),
    hoverStyle: normalizeHoverStyle(raw.hoverStyle),
    centerX: num(raw.centerX, defaults.centerX),
    centerY: num(raw.centerY, defaults.centerY),
    radius: num(raw.radius, defaults.radius),
    dataWidth: Math.max(0, num(raw.dataWidth, defaults.dataWidth)),
    startAngle: num(raw.startAngle, defaults.startAngle),
    gapAngle: Math.max(0, num(raw.gapAngle, defaults.gapAngle)),
    toolTipEnabled: bool(raw.toolTipEnabled, true),
    dataToolTipFormatter: str(raw.dataToolTipFormatter, defaults.dataToolTipFormatter),
    edgeToolTipFormatter: str(raw.edgeToolTipFormatter, defaults.edgeToolTipFormatter),
    getToolTipFormatter: str(raw.getToolTipFormatter, ''),
    toolTipImage: str(raw.toolTipImage, ''),
    getToolTipSize: str(raw.getToolTipSize, ''),
    getToolTipAttr: str(raw.getToolTipAttr, ''),
    handleEvent: str(raw.handleEvent, str(wc.handleEvent, '')),
  }
}

function extractChordRawPayload(input: unknown): { nodes?: unknown[]; links?: unknown[] } | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        return null
      }
    }
  }
  if (Array.isArray(raw)) {
    if (raw.length === 0) return { links: [] }
    const nodes: unknown[] = []
    const links: unknown[] = []
    for (const entry of raw) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry) && ('source' in (entry as Record<string, unknown>) || 'target' in (entry as Record<string, unknown>))) {
        links.push(entry)
      } else {
        nodes.push(entry)
      }
    }
    const out: { nodes?: unknown[]; links?: unknown[] } = {}
    if (nodes.length > 0) out.nodes = nodes
    if (links.length > 0) out.links = links
    return out.nodes || out.links ? out : null
  }
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const out: { nodes?: unknown[]; links?: unknown[] } = {}
  const unwrapHTDataModel = (value: unknown): unknown[] | undefined => {
    if (Array.isArray(value)) return value
    const rec = asRecord(value)
    if (Array.isArray(rec.d)) {
      return rec.d.map((entry) => {
        const item = asRecord(entry)
        const p = asRecord(item.p)
        const s = asRecord(item.s)
        const a = asRecord(item.a)
        return {
          id: p.id ?? item.id ?? item.i,
          displayName: firstNonEmpty(p.displayName, p.name, p.label, p.title, item.displayName, item.name, item.label, item.title),
          tag: p.tag ?? item.tag,
          value: a.value ?? s.value ?? item.value,
          itemStyle: s.itemStyle instanceof Object ? s.itemStyle : undefined,
          labelStyle: s.labelStyle instanceof Object ? s.labelStyle : undefined,
          hoverStyle: s.hoverStyle instanceof Object ? s.hoverStyle : undefined,
        }
      })
    }
    return undefined
  }
  const nodeCandidate = obj.chordNodes ?? obj.nodes ?? obj.dataModel ?? obj.datas ?? obj.data
  const nodes = unwrapHTDataModel(nodeCandidate)
  if (nodes) out.nodes = nodes
  const linksCandidate = obj.chordLinks ?? obj.links ?? obj.edges
  if (Array.isArray(linksCandidate)) out.links = linksCandidate
  else if (linksCandidate && typeof linksCandidate === 'object') {
    const linksRec = asRecord(linksCandidate)
    if (Array.isArray(linksRec.d)) out.links = linksRec.d.map((entry) => {
      const item = asRecord(entry)
      const p = asRecord(item.p)
      const a = asRecord(item.a)
      const s = asRecord(item.s)
      return {
        source: p.source ?? a.source ?? item.source,
        target: p.target ?? a.target ?? item.target,
        value: a.value ?? s.value ?? item.value,
        lineStyle: s.lineStyle instanceof Object ? s.lineStyle : undefined,
        hoverStyle: s.hoverStyle instanceof Object ? s.hoverStyle : undefined,
      }
    })
  }
  if (!out.nodes && !out.links) {
    if ('source' in obj || 'target' in obj) return { links: [obj] }
    if ('displayName' in obj || 'name' in obj) return { nodes: [obj] }
  }
  return out.nodes || out.links ? out : null
}

export function parseChordDataPayload(input: unknown): { nodes?: ChordNodeItem[]; links?: ChordLinkItem[] } | null {
  const payload = extractChordRawPayload(input)
  if (!payload) return null
  const out: { nodes?: ChordNodeItem[]; links?: ChordLinkItem[] } = {}
  if (payload.nodes) {
    out.nodes = payload.nodes.map((entry, index) => normalizeChordNode(entry, index))
  }
  if (payload.links) {
    out.links = payload.links.map((entry, index) => normalizeChordLink(entry, index))
  }
  return out
}

const CHORD_NODE_STYLE_KEYS = new Set(['itemStyle', 'labelStyle', 'hoverStyle'])
const CHORD_LINK_STYLE_KEYS = new Set(['lineStyle', 'labelStyle', 'hoverStyle', 'selectStyle'])
const CHORD_IDENTITY_KEYS = ['id', 'tag', 'name', 'displayName', 'label', 'title'] as const

export function mergeChordBindingData(node: Node2D, input: unknown): { nodes?: ChordNodeItem[]; links?: ChordLinkItem[] } | null {
  const payload = extractChordRawPayload(input)
  if (!payload) return null
  const out: { nodes?: ChordNodeItem[]; links?: ChordLinkItem[] } = {}

  if (payload.nodes) {
    const existing = Array.isArray(node.chartData?.chordNodes)
      ? node.chartData!.chordNodes.map((entry, index) => normalizeChordNode(entry, index) as Record<string, unknown>)
      : getChordNodes(node) as Array<Record<string, unknown>>
    const template = existing[0]
    const used = new Set<number>()
    const mergedNodes: ChordNodeItem[] = []
    payload.nodes.forEach((entry, index) => {
      if (entry === null || entry === undefined) return
      const rec = typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : undefined
      const incomingName = rec
        ? firstNonEmpty(rec.displayName, rec.name, rec.label, rec.title).trim()
        : String(entry).trim()
      const incomingValues = new Set<string>()
      if (incomingName) incomingValues.add(incomingName)
      if (rec) {
        for (const key of CHORD_IDENTITY_KEYS) {
          const incomingValue = firstNonEmpty(rec[key]).trim()
          if (incomingValue) incomingValues.add(incomingValue)
        }
      }
      let staticIdx = -1
      if (incomingValues.size > 0) {
        staticIdx = existing.findIndex((item, i) => {
          if (used.has(i)) return false
          if (incomingValues.has(chordNodeLabel(item as ChordNodeItem))) return true
          for (const key of CHORD_IDENTITY_KEYS) {
            const staticValue = firstNonEmpty(item?.[key]).trim()
            if (staticValue && incomingValues.has(staticValue)) return true
          }
          return false
        })
      }
      if (staticIdx < 0 && index < existing.length && !used.has(index)) staticIdx = index
      const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
      if (staticIdx >= 0) used.add(staticIdx)
      const base: ChordNodeItem = staticItem
        ? clone(staticItem) as ChordNodeItem
        : { displayName: incomingName || `data_${index}` }
      if (!staticItem && template) {
        for (const key of CHORD_NODE_STYLE_KEYS) {
          if (base[key] === undefined && template[key] !== undefined) base[key] = clone(template[key])
        }
      }
      if (rec) {
        const rawDisplay = rec.displayName ?? rec.name ?? rec.label ?? rec.title
        if (rawDisplay !== undefined && rawDisplay !== null) {
          base.displayName = firstNonEmpty(rec.displayName, rec.name, rec.label, rec.title)
        }
        if (rec.id !== undefined && rec.id !== null && rec.id !== '') base.id = String(rec.id)
        if (rec.tag !== undefined && rec.tag !== null) base.tag = String(rec.tag)
        if (rec.value !== undefined && rec.value !== null && rec.value !== '' && Number.isFinite(Number(rec.value))) base.value = Number(rec.value)
      } else if (typeof entry === 'string') {
        base.displayName = entry
      }
      for (const key of CHORD_NODE_STYLE_KEYS) {
        if (staticItem && staticItem[key] !== undefined) base[key] = clone(staticItem[key])
        else if (staticItem) delete base[key]
      }
      if (!base.displayName) base.displayName = incomingName || `data_${index}`
      mergedNodes.push(base)
    })
    out.nodes = mergedNodes
  }

  if (payload.links) {
    const rawConfig = asRecord(asRecord(node.widgetConfig).chordConfig)
    const configLinks = Array.isArray(rawConfig.links) ? rawConfig.links : undefined
    const existing = configLinks
      ? configLinks.map((entry: unknown, index: number) => normalizeChordLink(entry, index) as Record<string, unknown>)
      : Array.isArray(node.chartData?.chordLinks)
        ? node.chartData!.chordLinks.map((entry, index) => normalizeChordLink(entry, index) as Record<string, unknown>)
        : []
    const template = existing[0]
    const used = new Set<number>()
    const mergedLinks: ChordLinkItem[] = []
    payload.links.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return
      const rec = entry as Record<string, unknown>
      const source = rec.source === undefined || rec.source === null ? '' : String(rec.source)
      const target = rec.target === undefined || rec.target === null ? '' : String(rec.target)
      let staticIdx = -1
      if (source && target) {
        staticIdx = existing.findIndex((item, i) => !used.has(i) && String(item?.source ?? '') === source && String(item?.target ?? '') === target)
      }
      if (staticIdx < 0 && index < existing.length && !used.has(index)) staticIdx = index
      const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
      if (staticIdx >= 0) used.add(staticIdx)
      const base: ChordLinkItem = staticItem
        ? clone(staticItem) as ChordLinkItem
        : { source, target, value: 0 }
      if (!staticItem && template) {
        for (const key of CHORD_LINK_STYLE_KEYS) {
          if (base[key] === undefined && template[key] !== undefined) base[key] = clone(template[key])
        }
      }
      base.source = source
      base.target = target
      const valueRaw = rec.value ?? rec.count
      if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) {
        base.value = Math.max(0, Number(valueRaw))
      } else if (!staticItem) base.value = 0
      if (rec.name !== undefined && rec.name !== null) base.name = String(rec.name)
      if (rec.disabled !== undefined) base.disabled = Boolean(rec.disabled)
      for (const key of CHORD_LINK_STYLE_KEYS) {
        if (rec[key] !== undefined && rec[key] !== null) base[key] = clone(rec[key])
        else if (staticItem && staticItem[key] !== undefined) base[key] = clone(staticItem[key])
        else if (staticItem) delete base[key]
      }
      mergedLinks.push(base)
    })
    out.links = mergedLinks
    if (!payload.nodes) {
      const existingNodes = Array.isArray(node.chartData?.chordNodes)
        ? node.chartData!.chordNodes.map((entry, index) => normalizeChordNode(entry, index) as Record<string, unknown>)
        : getChordNodes(node) as Array<Record<string, unknown>>
      const nodeTemplate = existingNodes[0]
      const usedNodes = new Set<number>()
      const seen = new Set<string>()
      const derivedNodes: ChordNodeItem[] = []
      for (const link of mergedLinks) {
        for (const endpoint of [link.source, link.target]) {
          const label = String(endpoint ?? '').trim()
          if (!label || seen.has(label)) continue
          seen.add(label)
          const staticIdx = existingNodes.findIndex((item, i) => {
            if (usedNodes.has(i)) return false
            if (chordNodeLabel(item as ChordNodeItem) === label) return true
            for (const key of CHORD_IDENTITY_KEYS) {
              if (firstNonEmpty(item?.[key]).trim() === label) return true
            }
            return false
          })
          const staticItem = staticIdx >= 0 ? existingNodes[staticIdx] : undefined
          if (staticIdx >= 0) usedNodes.add(staticIdx)
          const base = (staticItem ? clone(staticItem) : { displayName: label }) as ChordNodeItem
          if (!staticItem && nodeTemplate) {
            for (const key of CHORD_NODE_STYLE_KEYS) {
              if (base[key] === undefined && nodeTemplate[key] !== undefined) base[key] = clone(nodeTemplate[key])
            }
          }
          base.displayName = label
          derivedNodes.push(base)
        }
      }
      out.nodes = derivedNodes
    }
  }

  return out.nodes || out.links ? out : null
}

function readValueOptionField(item: ChordNodeItem, key: string, accessType: string): unknown {
  if (accessType === 's') {
    const styles = asRecord(item.styles)
    return key in styles ? styles[key] : item[key]
  }
  if (accessType === 'p') {
    const props = asRecord(item.properties)
    return key in props ? props[key] : item[key]
  }
  const attrs = asRecord(item.attrs)
  return key in attrs ? attrs[key] : item[key]
}

export function resolveChordNodeValue(
  item: ChordNodeItem,
  valueOption: ChordRecord,
  node: Node2D,
  view: Record<string, unknown>,
): number | undefined {
  const code = String(valueOption.getValue || '').trim()
  if (code) {
    const custom = callListFunction(code, ['info', 'data', 'view'], [{ valueData: item }, node, view])
    if (custom === undefined || custom === null) return undefined
    const n = Number(custom)
    return Number.isFinite(n) ? n : undefined
  }
  const key = String(valueOption.accessKey || 'value')
  const accessType = String(valueOption.accessType || 'a')
  const raw = readValueOptionField(item, key, accessType)
  if (raw === undefined || raw === null || raw === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

export function createChordNodeDataDefaults(): { chartData: Record<string, unknown>; widgetConfig: Record<string, unknown> } {
  return {
    chartData: {
      sourceMode: 'static',
      chordNodes: clone(CHORD_DEFAULT_NODES),
    },
    widgetConfig: {
      chordConfig: createDefaultChordConfig() as unknown as Record<string, unknown>,
    },
  }
}
