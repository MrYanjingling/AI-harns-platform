import type { Node2D } from '@twin-studio/schema'

export type RankRecord = Record<string, any>
export interface RankSourceItem { key: string; label: string; num: number; icon?: string; seriesName?: string; visible?: boolean; increaseTime?: number; sortTime?: number }
export interface RankSnapshot { name: string; dataSource: RankSourceItem[] }

export const RANK_CHART_DEFAULT_COLORS = ['#69c1f2', 'rgb(66,117,255)', 'rgb(20,62,179)', 'rgb(255,216,59)', 'rgb(252,182,154)', 'rgb(98,245,242)', '#68d48f', 'rgb(138,117,255)']
export const RANK_CHART_DEFAULT_ICONS = ['drawing.gold', 'drawing.silver', 'drawing.copper']
export const RANK_CHART_DEFAULT_ITEMS: RankSnapshot[] = [
  { name: '2020', dataSource: [
    { key: 'city1', label: 'city1', num: 600 },
    { key: 'city2', label: 'city2', num: 350 },
    { key: 'city3', label: 'city3', num: 200 },
  ] },
  { name: '2021', dataSource: [
    { key: 'city1', label: 'city1', num: 400 },
    { key: 'city2', label: 'city2', num: 500 },
    { key: 'city3', label: 'city3', num: 100 },
  ] },
  { name: '2022', dataSource: [
    { key: 'city1', label: 'city1', num: 450 },
    { key: 'city2', label: 'city2', num: 200 },
    { key: 'city3', label: 'city3', num: 600 },
  ] },
]
const DEFAULT_AXIS_LABEL = {
  visible: true,
  interval: 0,
  color: 'rgb(121,165,209)',
  font: '12px arial, sans-serif',
  lineHeight: 0,
  axisGap: 2,
  angle: 0,
  precision: null as number | null,
  offsetX: 0,
  offsetY: 0,
  formatter: '',
  getFormatter: '',
  rich: [] as unknown[],
}
const DEFAULT_AXIS_TICK = {
  visible: true,
  inside: false,
  color: 'rgba(0,128,255,0.50)',
  interval: 0,
  length: 3,
  width: 1,
  pattern: [] as number[],
  dashOffset: 0,
}
const DEFAULT_AXIS_LINE = {
  visible: true,
  color: 'rgba(0,128,255,0.50)',
  width: 1,
  pattern: [] as number[],
  dashOffset: 0,
  onZero: true,
}
const DEFAULT_SPLIT_LINE = {
  visible: false,
  color: 'rgba(145,175,255,0.30)',
  interval: 0,
  width: 1,
  pattern: [] as number[],
  dashOffset: 0,
  areaWidth: 0,
  areaColor: '',
  areaImage: '',
  minorLineCount: 0,
  minorLineStyle: { color: '', width: 1, pattern: [] as number[], dashOffset: 0 },
}
export const DEFAULT_RANK_CONFIG = {
  themeClass: '',
  colors: RANK_CHART_DEFAULT_COLORS,
  rankBackgrounds: null as unknown[] | null,
  action: '',
  maxNum: 600,
  barHeight: 20,
  barLineGap: 15,
  padding: [10, 50, 20, 30] as [number, number, number, number],
  loop: true,
  ignoreZero: false,
  increaseFromZero: true,
  rankIconFollow: true,
  rankIcons: RANK_CHART_DEFAULT_ICONS,
  loading: false,
  loadingStyle: { image: 'drawing.loading', width: 64, height: 64, background: 'rgba(28,37,48,0.80)' },
  barStyle: {
    background: ['linear', 0, 0.5, 1, 0.5, 0, 'rgb(98,245,242)', 1, 'rgb(66,117,255)'],
    bottomBackground: '',
    bottomBackgroundImage: '',
    cornerRadius: 2,
    shadowColor: '',
    shadowBlur: 6,
    shadowOffsetX: 3,
    shadowOffsetY: 3,
  },
  iconStyle: { visible: true, position: 'barLeft', width: 16, height: 16, offsetX: -7, offsetY: 0, cornerRadius: 0, backgroundImage: '', backgroundImageWidth: 16, backgroundImageHeight: 16 },
  labelStyle: { visible: true, position: 'inBar', align: 'right', font: '12px arial, sans-serif', color: 'rgb(255,255,255)', offsetX: -10, offsetY: 0 },
  numLabelStyle: { visible: true, position: 'barRight', decimal: 2, separatorVisible: false, separator: ',', separatorGap: 2, font: '12px sans-serif, Arial', color: 'rgb(121,165,209)', offsetX: 10, offsetY: 0 },
  xAxisStyle: {
    visible: true,
    size: 0,
    extendSize: 0,
    bodyGap: 2,
    splitNumber: null as number | null,
    minInterval: null as number | null,
    position: 'bottom',
    axisLabel: DEFAULT_AXIS_LABEL,
    axisTick: DEFAULT_AXIS_TICK,
    axisLine: DEFAULT_AXIS_LINE,
    splitLine: DEFAULT_SPLIT_LINE,
  },
  draw: '',
  handleEvent: '',
}
export type RankChartConfig = typeof DEFAULT_RANK_CONFIG & RankRecord

function asRecord(v: unknown): RankRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as RankRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function num(v: unknown, fallback: number): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }
function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') { const l = v.trim().toLowerCase(); if (['false', '0', 'no', 'off', ''].includes(l)) return false; if (['true', '1', 'yes', 'on'].includes(l)) return true }
  return fallback
}
function parseIcons(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string') return v.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)
  return [...RANK_CHART_DEFAULT_ICONS]
}
function parsePadding(v: unknown): [number, number, number, number] {
  if (Array.isArray(v)) { const a = v.map((x) => num(x, 0)); return [a[0] ?? 10, a[1] ?? 50, a[2] ?? 20, a[3] ?? 30] }
  if (typeof v === 'number') return [v, v, v, v]
  return [10, 50, 20, 30]
}
function mergeRecord<T extends RankRecord>(base: T, raw: unknown): T {
  return { ...clone(base), ...asRecord(raw) }
}

interface IncomingRankItem { key?: string; label?: string; num?: number; increaseTime?: number; sortTime?: number }
interface IncomingRankSnapshot { name?: string; dataSource: IncomingRankItem[]; increaseTime?: number; sortTime?: number }

function maybeParseJson(input: unknown): unknown {
  if (typeof input !== 'string') return input
  const t = input.trim()
  if ((t.startsWith('[') && t.endsWith(']')) || (t.startsWith('{') && t.endsWith('}'))) {
    try { return JSON.parse(t) } catch { return input }
  }
  return input
}

function extractIncomingRankSnapshots(input: unknown): IncomingRankSnapshot[] | null {
  let raw = maybeParseJson(input)
  for (let depth = 0; depth < 3 && raw && typeof raw === 'object' && !Array.isArray(raw); depth += 1) {
    const obj = raw as Record<string, unknown>
    if (obj.rankItems !== undefined) raw = maybeParseJson(obj.rankItems)
    else if (obj.dataModel !== undefined && !('dataSource' in obj)) raw = maybeParseJson(obj.dataModel)
    else if (obj.data !== undefined && !('dataSource' in obj)) raw = maybeParseJson(obj.data)
    else if (Array.isArray(obj.d)) raw = obj.d
    else if (Array.isArray(obj.dataSource) || Array.isArray(obj.items)) raw = [obj]
    else break
  }
  if (!Array.isArray(raw)) return null
  return raw.map((entry) => {
    const rec = asRecord(entry)
    const p = asRecord(rec.p)
    const s = asRecord(rec.s)
    const sourceRaw = Array.isArray(s.dataSource) ? s.dataSource : Array.isArray(rec.dataSource) ? rec.dataSource : Array.isArray(rec.items) ? rec.items : []
    const nameRaw = p.displayName ?? p.name ?? rec.displayName ?? rec.name ?? s.name
    const dataSource = sourceRaw.map((src) => {
      const r = asRecord(src)
      const keyRaw = r.key ?? r.name
      const labelRaw = r.label ?? r.name ?? r.displayName ?? r.title
      const numRaw = r.num ?? r.value
      const inc: IncomingRankItem = {}
      if (keyRaw !== undefined && keyRaw !== null) inc.key = String(keyRaw)
      if (labelRaw !== undefined && labelRaw !== null) inc.label = String(labelRaw)
      if (numRaw !== undefined && numRaw !== null && Number.isFinite(Number(numRaw))) inc.num = Number(numRaw)
      if (r.increaseTime !== undefined && r.increaseTime !== null && Number.isFinite(Number(r.increaseTime))) inc.increaseTime = Number(r.increaseTime)
      if (r.sortTime !== undefined && r.sortTime !== null && Number.isFinite(Number(r.sortTime))) inc.sortTime = Number(r.sortTime)
      return inc
    })
    const snapshot: IncomingRankSnapshot = { dataSource }
    if (nameRaw !== undefined && nameRaw !== null) snapshot.name = String(nameRaw)
    if (s.increaseTime !== undefined && s.increaseTime !== null && Number.isFinite(Number(s.increaseTime))) snapshot.increaseTime = Number(s.increaseTime)
    if (s.sortTime !== undefined && s.sortTime !== null && Number.isFinite(Number(s.sortTime))) snapshot.sortTime = Number(s.sortTime)
    return snapshot
  })
}

export function resolveRankChartConfig(widgetConfig: Record<string, any> | undefined, _node?: Node2D): RankChartConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.rankChartConfig)
  const d = DEFAULT_RANK_CONFIG
  const rawAxis = asRecord(raw.xAxisStyle)
  const legacyAxisLabel: RankRecord = {}
  if (rawAxis.font !== undefined) legacyAxisLabel.font = rawAxis.font
  if (rawAxis.color !== undefined) legacyAxisLabel.color = rawAxis.color
  if (rawAxis.axisGap !== undefined) legacyAxisLabel.axisGap = rawAxis.axisGap
  const xAxisStyle = {
    ...clone(d.xAxisStyle),
    ...rawAxis,
    axisLabel: { ...clone(d.xAxisStyle.axisLabel), ...legacyAxisLabel, ...asRecord(rawAxis.axisLabel) },
    axisTick: { ...clone(d.xAxisStyle.axisTick), ...asRecord(rawAxis.axisTick) },
    axisLine: { ...clone(d.xAxisStyle.axisLine), ...asRecord(rawAxis.axisLine) },
    splitLine: {
      ...clone(d.xAxisStyle.splitLine),
      ...asRecord(rawAxis.splitLine),
      minorLineStyle: { ...clone(d.xAxisStyle.splitLine.minorLineStyle), ...asRecord(asRecord(rawAxis.splitLine).minorLineStyle) },
    },
  }
  return {
    ...clone(d),
    ...raw,
    themeClass: String(raw.themeClass ?? ''),
    colors: Array.isArray(raw.colors) && raw.colors.length > 0 ? raw.colors.map(String) : [...RANK_CHART_DEFAULT_COLORS],
    rankBackgrounds: Array.isArray(raw.rankBackgrounds) ? clone(raw.rankBackgrounds) : null,
    action: raw.action === undefined || raw.action === null ? '' : String(raw.action),
    maxNum: Math.max(1, num(raw.maxNum, 600)),
    barHeight: Math.max(2, num(raw.barHeight, 20)),
    barLineGap: Math.max(0, num(raw.barLineGap, 15)),
    padding: parsePadding(raw.padding),
    loop: bool(raw.loop, true),
    ignoreZero: bool(raw.ignoreZero, false),
    increaseFromZero: bool(raw.increaseFromZero, true),
    rankIconFollow: bool(raw.rankIconFollow, true),
    rankIcons: (() => { const icons = parseIcons(raw.rankIcons); return icons.length > 0 ? icons : [...RANK_CHART_DEFAULT_ICONS] })(),
    loading: bool(raw.loading, false),
    loadingStyle: mergeRecord(d.loadingStyle, raw.loadingStyle),
    barStyle: mergeRecord(d.barStyle, raw.barStyle),
    iconStyle: mergeRecord(d.iconStyle, raw.iconStyle),
    labelStyle: mergeRecord(d.labelStyle, raw.labelStyle),
    numLabelStyle: mergeRecord(d.numLabelStyle, raw.numLabelStyle),
    xAxisStyle,
    draw: String(raw.draw ?? ''),
    handleEvent: String(raw.handleEvent ?? ''),
  } as unknown as RankChartConfig
}

export function parseRankItemsPayload(input: unknown): RankSnapshot[] | null {
  const incoming = extractIncomingRankSnapshots(input)
  if (!incoming) return null
  return incoming.map((snap, index) => ({
    name: snap.name ?? `Rank${index + 1}`,
    dataSource: snap.dataSource.map((r, si) => {
      const item: RankSourceItem = {
        key: r.key ?? `${index}-${si}`,
        label: r.label ?? `item${si + 1}`,
        num: r.num ?? 0,
      }
      if (r.increaseTime !== undefined) item.increaseTime = r.increaseTime
      else if (snap.increaseTime !== undefined) item.increaseTime = snap.increaseTime
      if (r.sortTime !== undefined) item.sortTime = r.sortTime
      else if (snap.sortTime !== undefined) item.sortTime = snap.sortTime
      return item
    }),
  }))
}

function matchStaticSnapshot(staticItems: RankSnapshot[], name: string | undefined, index: number): RankSnapshot | undefined {
  if (name !== undefined) {
    const byName = staticItems.find((snap) => snap.name === name)
    if (byName) return byName
  }
  return staticItems[index]
}

function matchStaticItem(items: RankSourceItem[], incoming: IncomingRankItem, index: number): RankSourceItem | undefined {
  if (incoming.key !== undefined) {
    const byKey = items.find((item) => item.key === incoming.key)
    if (byKey) return byKey
  }
  if (items[index]) return items[index]
  if (incoming.label !== undefined) {
    const byLabel = items.find((item) => item.label === incoming.label)
    if (byLabel) return byLabel
  }
  return undefined
}

export function mergeRankItemsPayload(
  staticItems: RankSnapshot[] | undefined,
  input: unknown,
  options: { acceptTimes?: boolean } = {},
): RankSnapshot[] | null {
  const incoming = extractIncomingRankSnapshots(input)
  if (!incoming) return null
  const staticList = Array.isArray(staticItems) ? staticItems : []
  const templateItem = staticList[0]?.dataSource[0]
  return incoming.map((snap, index) => {
    const matchedSnapshot = matchStaticSnapshot(staticList, snap.name, index)
    const staticSource = matchedSnapshot?.dataSource ?? []
    const dataSource = snap.dataSource.map((inc, si) => {
      const base = matchStaticItem(staticSource, inc, si)
      const merged: RankSourceItem = base ? { ...base } : templateItem ? { ...templateItem, key: '', label: '', num: 0 } : { key: '', label: '', num: 0 }
      merged.key = inc.key ?? base?.key ?? `${index}-${si}`
      merged.label = inc.label ?? base?.label ?? `item${si + 1}`
      merged.num = inc.num ?? base?.num ?? 0
      if (options.acceptTimes) {
        if (inc.increaseTime !== undefined) merged.increaseTime = inc.increaseTime
        else if (snap.increaseTime !== undefined) merged.increaseTime = snap.increaseTime
        else if (base?.increaseTime !== undefined) merged.increaseTime = base.increaseTime
        if (inc.sortTime !== undefined) merged.sortTime = inc.sortTime
        else if (snap.sortTime !== undefined) merged.sortTime = snap.sortTime
        else if (base?.sortTime !== undefined) merged.sortTime = base.sortTime
      } else {
        const timeTemplate = base?.increaseTime !== undefined || base?.sortTime !== undefined ? base : templateItem
        if (timeTemplate?.increaseTime !== undefined) merged.increaseTime = timeTemplate.increaseTime
        if (timeTemplate?.sortTime !== undefined) merged.sortTime = timeTemplate.sortTime
      }
      return merged
    })
    return { name: snap.name ?? matchedSnapshot?.name ?? `Rank${index + 1}`, dataSource }
  })
}

export function getRankItems(node: Node2D): RankSnapshot[] {
  const cd = asRecord(node.chartData)
  const parsed = parseRankItemsPayload(cd.rankItems)
  return parsed && parsed.length > 0 ? parsed : clone(RANK_CHART_DEFAULT_ITEMS)
}
