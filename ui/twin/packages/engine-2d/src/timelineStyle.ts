import type { Node2D } from '@twin-studio/schema'

export type TimelineFontStyle = 'normal' | 'bold' | 'italic'

export interface TimelineStyleRecord {
  [key: string]: unknown
}

export interface TimelineItem {
  displayName: string
  time: string
  name?: string
  tag?: unknown
  icon?: string
  raw?: string
  labelStyle?: TimelineStyleRecord
  timeLabelStyle?: TimelineStyleRecord
  iconStyle?: TimelineStyleRecord
  connectLineStyle?: TimelineStyleRecord
  extra?: TimelineStyleRecord
}

export interface TimelineResolvedConfig {
  items: TimelineItem[]
  vertical: boolean
  gap: number
  padding: [number, number, number, number]
  autoScrollToSelected: boolean
  scrollToMiddle: boolean
  autoSlide: boolean
  autoSlideTimeGap: number
  slideTime: number
  getContent: string
  eventHandler: string
  labelStyle: TimelineStyleRecord
  timeLabelStyle: TimelineStyleRecord
  iconStyle: TimelineStyleRecord
  connectLineStyle: TimelineStyleRecord
  timeLineStyle: TimelineStyleRecord
  progressLineStyle: TimelineStyleRecord
  selectStyle: TimelineStyleRecord
  scrollbarStyle: TimelineStyleRecord
}

export const DEFAULT_TIMELINE_ITEMS: TimelineItem[] = [
  { displayName: 'Content1', time: 'Time1' },
  { displayName: 'Content2', time: 'Time2' },
  { displayName: 'Content3', time: 'Time3' },
]

export const DEFAULT_TIMELINE_LABEL_STYLE: TimelineStyleRecord = {
  align: 'center',
  vAlign: 'top',
  offsetX: 0,
  offsetY: 1,
  font: '12px arial, sans-serif',
  color: 'rgba(163,215,255,0.6)',
  lineHeight: undefined,
  backgroundImage: '',
  backgroundImageOffsetX: 0,
  backgroundImageOffsetY: 0,
  backgroundImagePadding: [0, 0, 0, 0],
  icon: '',
  iconWidth: undefined,
  iconHeight: undefined,
  draw: '',
}

export const DEFAULT_TIMELINE_TIME_LABEL_STYLE: TimelineStyleRecord = {
  align: 'center',
  vAlign: 'bottom',
  offsetX: 0,
  offsetY: 0,
  formatter: '',
  font: '14px arial, sans-serif',
  color: '#5bb5f9',
  lineHeight: undefined,
  backgroundImage: '',
  backgroundImageOffsetX: 0,
  backgroundImageOffsetY: 0,
  backgroundImagePadding: [0, 0, 0, 0],
  icon: '',
  iconWidth: undefined,
  iconHeight: undefined,
  draw: '',
}

export const DEFAULT_TIMELINE_ICON_STYLE: TimelineStyleRecord = {
  icon: 'drawing.time',
  width: 12,
  height: 12,
  draw: '',
}

export const DEFAULT_TIMELINE_CONNECT_LINE_STYLE: TimelineStyleRecord = {
  color: 'rgba(91,181,249,0.2)',
  width: 0,
  pattern: [],
}

export const DEFAULT_TIMELINE_TIME_LINE_STYLE: TimelineStyleRecord = {
  position: 'hMiddle',
  width: 2,
  color: 'rgba(91,181,249,0.2)',
  pattern: [],
  roundLinecap: false,
}

export const DEFAULT_TIMELINE_PROGRESS_LINE_STYLE: TimelineStyleRecord = {
  width: 2,
  color: '',
  pattern: [],
  roundLinecap: false,
}

export const DEFAULT_TIMELINE_SELECT_STYLE: TimelineStyleRecord = {
  icon: '',
  width: undefined,
  height: undefined,
  contentLabelFont: '14px sans-serif, Arial',
  contentLabelColor: 'rgb(130,138,161)',
  timeLabelFont: '16px sans-serif, Arial',
  timeLabelColor: 'rgb(31,229,255)',
}

export const DEFAULT_TIMELINE_AUTO_SCROLL_STYLE: TimelineStyleRecord = {
  direction: '',
  step: 1,
  pauseWhenHover: true,
  animationType: 'loop',
  walkDistance: 20,
  pauseDuration: 1000,
}

export const DEFAULT_TIMELINE_TRACK_STYLE: TimelineStyleRecord = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

export const DEFAULT_TIMELINE_SCROLLBAR_STYLE: TimelineStyleRecord = {
  scrollbarColor: '#0097f7',
  scrollbarGap: 0,
  scrollbarWidth: 6,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0],
  trackStyle: { ...DEFAULT_TIMELINE_TRACK_STYLE },
  autoScrollStyle: { ...DEFAULT_TIMELINE_AUTO_SCROLL_STYLE },
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
}

export const DEFAULT_TIMELINE_STYLES = {
  labelStyle: DEFAULT_TIMELINE_LABEL_STYLE,
  timeLabelStyle: DEFAULT_TIMELINE_TIME_LABEL_STYLE,
  iconStyle: DEFAULT_TIMELINE_ICON_STYLE,
  connectLineStyle: DEFAULT_TIMELINE_CONNECT_LINE_STYLE,
  timeLineStyle: DEFAULT_TIMELINE_TIME_LINE_STYLE,
  progressLineStyle: DEFAULT_TIMELINE_PROGRESS_LINE_STYLE,
  selectStyle: DEFAULT_TIMELINE_SELECT_STYLE,
  scrollbarStyle: DEFAULT_TIMELINE_SCROLLBAR_STYLE,
} as const

function asRecord(value: unknown): TimelineStyleRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as TimelineStyleRecord) : {}
}

export function timelineNum(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function timelineBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function timelineStr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function mergeObject(base: TimelineStyleRecord, value: unknown): TimelineStyleRecord {
  const src = asRecord(value)
  const out: TimelineStyleRecord = { ...base, ...src }
  for (const key of Object.keys(base)) {
    if (out[key] === undefined) out[key] = base[key]
  }
  return out
}

export function normalizeTimelinePadding(value: unknown, fallback: [number, number, number, number] = [15, 40, 15, 40]): [number, number, number, number] {
  if (Array.isArray(value)) {
    const nums = value.map((v, i) => timelineNum(v, fallback[Math.min(i, fallback.length - 1)] ?? 0))
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    if (nums.length >= 4) return [nums[0]!, nums[1]!, nums[2]!, nums[3]!]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value)
    if (Number.isFinite(n)) return [n, n, n, n]
  }
  return [...fallback] as [number, number, number, number]
}

function parseStyleObject(value: unknown): TimelineStyleRecord | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const obj = asRecord(value)
  return Object.keys(obj).length > 0 ? obj : undefined
}

function parseTimelineItemEntry(entry: unknown, index: number): TimelineItem | null {
  if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
    const rec = asRecord(entry)
    const displayName = String(
      rec.displayName ?? rec.label ?? rec.title ?? rec.text ?? rec.content ?? rec.name ?? '',
    ).trim()
    const time = String(rec.time ?? rec.date ?? rec.timeLabel ?? '').trim()
    if (!displayName && !time && !rec.icon) return null
    const item: TimelineItem = {
      displayName: displayName || `Content${index + 1}`,
      time,
      raw: typeof rec.raw === 'string' ? rec.raw : undefined,
    }
    if (rec.name !== undefined) item.name = String(rec.name)
    if (rec.tag !== undefined) item.tag = rec.tag
    if (rec.icon !== undefined) item.icon = String(rec.icon ?? '')
    const labelStyle = parseStyleObject(rec.labelStyle)
    const timeLabelStyle = parseStyleObject(rec.timeLabelStyle)
    const iconStyle = parseStyleObject(rec.iconStyle)
    const connectLineStyle = parseStyleObject(rec.connectLineStyle)
    if (labelStyle) item.labelStyle = labelStyle
    if (timeLabelStyle) item.timeLabelStyle = timeLabelStyle
    if (iconStyle) item.iconStyle = iconStyle
    if (connectLineStyle) item.connectLineStyle = connectLineStyle
    const always = new Set([
      'displayName', 'label', 'title', 'text', 'content', 'name', 'time', 'date', 'timeLabel', 'raw', 'tag', 'icon',
      'labelStyle', 'timeLabelStyle', 'iconStyle', 'connectLineStyle',
    ])
    const extra: TimelineStyleRecord = {}
    for (const [k, v] of Object.entries(rec)) {
      if (!always.has(k)) extra[k] = v
    }
    if (Object.keys(extra).length > 0) item.extra = extra
    return item
  }
  if (typeof entry === 'string') {
    const raw = entry.trim()
    if (!raw) return null
    if ((raw.startsWith('{') && raw.endsWith('}')) || (raw.startsWith('[') && raw.endsWith(']'))) {
      try {
        return parseTimelineItemEntry(JSON.parse(raw) as unknown, index)
      } catch {
        // fall through to plain text parsing
      }
    }
    const pipe = raw.indexOf('|')
    if (pipe >= 0) {
      const left = raw.slice(0, pipe).trim()
      const right = raw.slice(pipe + 1).trim()
      if (left && right) return { displayName: right, time: left, raw }
    }
    const sp = raw.indexOf(' ')
    if (sp > 0) {
      const left = raw.slice(0, sp).trim()
      const right = raw.slice(sp + 1).trim()
      if (left && right) return { displayName: right, time: left, raw }
    }
    return { displayName: raw, time: '', raw }
  }
  return null
}

export function normalizeTimelineData(raw: unknown, fallback: TimelineItem[] = DEFAULT_TIMELINE_ITEMS): TimelineItem[] {
  let source: unknown = raw
  if (source === undefined || source === null) return fallback.map((item) => ({ ...item }))
  if (typeof source === 'string') {
    const trimmed = source.trim()
    if (!trimmed) return fallback.map((item) => ({ ...item }))
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        source = JSON.parse(trimmed) as unknown
      } catch {
        source = [trimmed]
      }
    } else {
      source = [trimmed]
    }
  }
  if (source && typeof source === 'object' && !Array.isArray(source)) {
    const obj = asRecord(source)
    if (Array.isArray(obj.dataModel)) source = obj.dataModel
    else if (Array.isArray(obj.items)) source = obj.items
    else if (Array.isArray(obj.datas)) source = obj.datas
    else if (Array.isArray(obj.data)) source = obj.data
    else if ('displayName' in obj || 'time' in obj) source = [obj]
    else source = []
  }
  if (!Array.isArray(source)) return fallback.map((item) => ({ ...item }))
  const list = source
    .map((entry, idx) => parseTimelineItemEntry(entry, idx))
    .filter((item): item is TimelineItem => Boolean(item))
  return list.length > 0 ? list : fallback.map((item) => ({ ...item }))
}

export function parseTimelinePayload(evaluated: unknown): { items: TimelineItem[]; selectedOption?: string } | null {
  let source = evaluated
  let selectedOption: string | undefined
  if (typeof source === 'string') {
    const trimmed = source.trim()
    if (!trimmed) return null
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        source = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    } else {
      return { items: normalizeTimelineData(trimmed, []) }
    }
  }
  if (Array.isArray(source)) {
    const items = normalizeTimelineData(source, [])
    return items.length > 0 ? { items } : null
  }
  if (source && typeof source === 'object') {
    const obj = asRecord(source)
    if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
    else if (typeof obj.selected === 'string') selectedOption = obj.selected
    else if (obj.selected && typeof obj.selected === 'object') {
      const sel = asRecord(obj.selected)
      selectedOption = String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
    }
    let raw: unknown = obj.dataModel ?? obj.items ?? obj.datas ?? obj.data
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const nested = asRecord(raw)
      raw = nested.dataModel ?? nested.items ?? nested.datas ?? nested.data ?? raw
    }
    if (!raw) return selectedOption !== undefined ? { items: [], selectedOption } : null
    const items = normalizeTimelineData(raw, [])
    if (items.length === 0 && selectedOption === undefined) return null
    return { items, selectedOption }
  }
  return null
}

export function serializeTimelineItem(item: TimelineItem): string {
  const out: TimelineStyleRecord = { displayName: item.displayName, time: item.time }
  if (item.name !== undefined) out.name = item.name
  if (item.tag !== undefined) out.tag = item.tag
  if (item.icon !== undefined && item.icon !== '') out.icon = item.icon
  if (item.labelStyle && Object.keys(item.labelStyle).length > 0) out.labelStyle = item.labelStyle
  if (item.timeLabelStyle && Object.keys(item.timeLabelStyle).length > 0) out.timeLabelStyle = item.timeLabelStyle
  if (item.iconStyle && Object.keys(item.iconStyle).length > 0) out.iconStyle = item.iconStyle
  if (item.connectLineStyle && Object.keys(item.connectLineStyle).length > 0) out.connectLineStyle = item.connectLineStyle
  if (item.extra) Object.assign(out, item.extra)
  return JSON.stringify(out)
}

export function timelineItemsToStrings(items: TimelineItem[]): string[] {
  return items.map((item) => serializeTimelineItem(item))
}

export function timelineItemMatches(item: TimelineItem, selectedOption: string | undefined): boolean {
  if (!selectedOption) return false
  return (
    selectedOption === item.displayName ||
    (item.raw !== undefined && selectedOption === item.raw) ||
    (item.time !== '' && selectedOption === item.time) ||
    selectedOption === `${item.time} ${item.displayName}` ||
    selectedOption === item.name
  )
}

export function findTimelineActiveIndex(items: TimelineItem[], selectedOption?: string): number {
  if (!selectedOption) return -1
  return items.findIndex((item) => timelineItemMatches(item, selectedOption))
}

export function parseTimelineFont(font: string | undefined) {
  const raw = (font ?? '').trim() || '14px arial, sans-serif'
  let fontSize = 14
  let weight: 'normal' | 'bold' = 'normal'
  let italic: 'normal' | 'italic' = 'normal'
  const rest: string[] = []
  for (const token of raw.split(/\s+/)) {
    if (/^\d+(?:\.\d+)?px$/i.test(token)) fontSize = parseFloat(token)
    else if (token.toLowerCase() === 'bold' || /^[6-9]00$/.test(token)) weight = 'bold'
    else if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') italic = 'italic'
    else rest.push(token)
  }
  const family = rest.join(' ') || 'arial, sans-serif'
  return {
    fontFamily: family,
    fontSize: Math.max(6, fontSize),
    fontWeight: weight,
    fontStyle: italic,
    konvaFontStyle: `${italic === 'italic' ? 'italic ' : ''}${weight === 'bold' ? 'bold' : ''}`.trim() || 'normal',
    css: `${italic === 'italic' ? 'italic ' : ''}${weight === 'bold' ? 'bold ' : ''}${Math.max(6, fontSize)}px ${family}`,
  }
}

function pad2(value: number, size = 2) {
  return String(value).padStart(size, '0')
}

const WEEK_LABELS_ZH = ['日', '一', '二', '三', '四', '五', '六']
const WEEK_LABELS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function formatTimelineTime(raw: string, formatter?: string): string {
  const value = raw.trim()
  if (!formatter) return value
  let d: Date
  if (/^\d{13}$/.test(value)) d = new Date(Number(value))
  else if (/^\d{10}$/.test(value)) d = new Date(Number(value) * 1000)
  else d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  const tokens: Record<string, string> = {
    YYYY: String(d.getFullYear()),
    YY: String(d.getFullYear()).slice(-2),
    MM: pad2(d.getMonth() + 1),
    M: String(d.getMonth() + 1),
    DD: pad2(d.getDate()),
    D: String(d.getDate()),
    HH: pad2(d.getHours()),
    H: String(d.getHours()),
    mm: pad2(d.getMinutes()),
    m: String(d.getMinutes()),
    ss: pad2(d.getSeconds()),
    s: String(d.getSeconds()),
    SSS: pad2(d.getMilliseconds(), 3),
    SS: pad2(Math.floor(d.getMilliseconds() / 10)),
    S: String(d.getMilliseconds()),
    W: WEEK_LABELS_ZH[d.getDay()] ?? '',
  }
  const enWeek = /en/i.test(formatter)
  if (enWeek) tokens.W = WEEK_LABELS_EN[d.getDay()] ?? ''
  return formatter.replace(/YYYY|YY|MM|M|DD|D|HH|H|mm|m|ss|s|SSS|SS|S|W/g, (token) => tokens[token] ?? token)
}

export function resolveTimelineConfig(node: Node2D): TimelineResolvedConfig {
  const wc = (node.widgetConfig ?? {}) as TimelineStyleRecord
  const labelStyle = mergeObject(DEFAULT_TIMELINE_LABEL_STYLE, wc.labelStyle)
  const timeLabelStyle = mergeObject(DEFAULT_TIMELINE_TIME_LABEL_STYLE, wc.timeLabelStyle)
  const iconStyle = mergeObject(DEFAULT_TIMELINE_ICON_STYLE, wc.iconStyle)
  const connectLineStyle = mergeObject(DEFAULT_TIMELINE_CONNECT_LINE_STYLE, wc.connectLineStyle)
  const timeLineStyle = mergeObject(DEFAULT_TIMELINE_TIME_LINE_STYLE, wc.timeLineStyle)
  const progressLineStyle = mergeObject(DEFAULT_TIMELINE_PROGRESS_LINE_STYLE, wc.progressLineStyle)
  const selectStyle = mergeObject(DEFAULT_TIMELINE_SELECT_STYLE, wc.selectStyle)
  const scrollbarStyle = mergeObject(DEFAULT_TIMELINE_SCROLLBAR_STYLE, wc.scrollbarStyle)
  const trackRaw = asRecord(wc.scrollbarStyle).trackStyle
  const autoScrollRaw = asRecord(wc.scrollbarStyle).autoScrollStyle
  scrollbarStyle.trackStyle = mergeObject(DEFAULT_TIMELINE_TRACK_STYLE, trackRaw)
  scrollbarStyle.autoScrollStyle = mergeObject(DEFAULT_TIMELINE_AUTO_SCROLL_STYLE, autoScrollRaw)

  // Legacy flat fields: only fill missing nested values so existing documents keep working.
  if (asRecord(wc.labelStyle).align === undefined && typeof wc.labelAlign === 'string') labelStyle.align = wc.labelAlign
  if (asRecord(wc.labelStyle).vAlign === undefined && typeof wc.labelVAlign === 'string') labelStyle.vAlign = wc.labelVAlign
  if (asRecord(wc.labelStyle).color === undefined && typeof wc.labelColor === 'string') labelStyle.color = wc.labelColor
  if (asRecord(wc.labelStyle).offsetX === undefined && wc.labelOffsetX !== undefined) labelStyle.offsetX = timelineNum(wc.labelOffsetX, 0)
  if (asRecord(wc.labelStyle).offsetY === undefined && wc.labelOffsetY !== undefined) labelStyle.offsetY = timelineNum(wc.labelOffsetY, 1)
  if (asRecord(wc.labelStyle).lineHeight === undefined && wc.labelLineHeight !== undefined) labelStyle.lineHeight = timelineNum(wc.labelLineHeight, 1.2)
  if (asRecord(wc.labelStyle).font === undefined && typeof wc.labelFontSize === 'number') {
    labelStyle.font = `${Math.max(6, wc.labelFontSize)}px arial, sans-serif`
  }
  if (asRecord(wc.timeLabelStyle).align === undefined && typeof wc.timeLabelAlign === 'string') timeLabelStyle.align = wc.timeLabelAlign
  if (asRecord(wc.timeLabelStyle).vAlign === undefined && typeof wc.timeLabelVAlign === 'string') timeLabelStyle.vAlign = wc.timeLabelVAlign
  if (asRecord(wc.timeLabelStyle).color === undefined && typeof wc.timeLabelColor === 'string') timeLabelStyle.color = wc.timeLabelColor
  if (asRecord(wc.timeLabelStyle).offsetX === undefined && wc.timeLabelOffsetX !== undefined) timeLabelStyle.offsetX = timelineNum(wc.timeLabelOffsetX, 0)
  if (asRecord(wc.timeLabelStyle).offsetY === undefined && wc.timeLabelOffsetY !== undefined) timeLabelStyle.offsetY = timelineNum(wc.timeLabelOffsetY, 0)
  if (asRecord(wc.timeLabelStyle).formatter === undefined && typeof wc.timeLabelFormatter === 'string') timeLabelStyle.formatter = wc.timeLabelFormatter
  if (asRecord(wc.timeLabelStyle).font === undefined && typeof wc.timeLabelFontSize === 'number') {
    timeLabelStyle.font = `${Math.max(6, wc.timeLabelFontSize)}px arial, sans-serif`
  }
  if (asRecord(wc.iconStyle).icon === undefined && typeof wc.timeIcon === 'string' && wc.timeIcon.trim()) iconStyle.icon = wc.timeIcon
  if (asRecord(wc.iconStyle).width === undefined && wc.timeIconWidth !== undefined) iconStyle.width = timelineNum(wc.timeIconWidth, 12)
  if (asRecord(wc.iconStyle).height === undefined && wc.timeIconHeight !== undefined) iconStyle.height = timelineNum(wc.timeIconHeight, 12)
  if (asRecord(wc.connectLineStyle).color === undefined && typeof wc.connectLineColor === 'string') connectLineStyle.color = wc.connectLineColor
  if (asRecord(wc.connectLineStyle).width === undefined && wc.connectLineWidth !== undefined) connectLineStyle.width = timelineNum(wc.connectLineWidth, 0)
  if (asRecord(wc.connectLineStyle).pattern === undefined && Array.isArray(wc.connectLinePattern)) connectLineStyle.pattern = wc.connectLinePattern
  if (asRecord(wc.timeLineStyle).position === undefined && typeof wc.timeLinePosition === 'string') timeLineStyle.position = wc.timeLinePosition
  else if (asRecord(wc.timeLineStyle).position === undefined && wc.vertical === true) timeLineStyle.position = 'vCenter'
  if (asRecord(wc.timeLineStyle).width === undefined && wc.timeLineWidth !== undefined) timeLineStyle.width = timelineNum(wc.timeLineWidth, 2)
  if (asRecord(wc.timeLineStyle).color === undefined && typeof wc.timeLineColor === 'string') timeLineStyle.color = wc.timeLineColor
  if (asRecord(wc.timeLineStyle).pattern === undefined && Array.isArray(wc.timeLinePattern)) timeLineStyle.pattern = wc.timeLinePattern
  if (asRecord(wc.timeLineStyle).roundLinecap === undefined && typeof wc.timeLineRoundLinecap === 'boolean') timeLineStyle.roundLinecap = wc.timeLineRoundLinecap
  if (asRecord(wc.progressLineStyle).width === undefined && wc.progressLineWidth !== undefined) progressLineStyle.width = timelineNum(wc.progressLineWidth, 2)
  if (asRecord(wc.progressLineStyle).color === undefined && typeof wc.progressLineColor === 'string') progressLineStyle.color = wc.progressLineColor
  if (asRecord(wc.progressLineStyle).pattern === undefined && Array.isArray(wc.progressLinePattern)) progressLineStyle.pattern = wc.progressLinePattern
  if (asRecord(wc.progressLineStyle).roundLinecap === undefined && typeof wc.progressLineRoundLinecap === 'boolean') progressLineStyle.roundLinecap = wc.progressLineRoundLinecap
  if (asRecord(wc.selectStyle).contentLabelColor === undefined && typeof wc.selectContentColor === 'string') selectStyle.contentLabelColor = wc.selectContentColor
  if (asRecord(wc.selectStyle).timeLabelColor === undefined && typeof wc.selectTimeColor === 'string') selectStyle.timeLabelColor = wc.selectTimeColor
  if (asRecord(wc.selectStyle).contentLabelFont === undefined && typeof wc.selectContentFontSize === 'number') {
    selectStyle.contentLabelFont = `${Math.max(6, wc.selectContentFontSize)}px sans-serif, Arial`
  }
  if (asRecord(wc.selectStyle).timeLabelFont === undefined && typeof wc.selectTimeFontSize === 'number') {
    selectStyle.timeLabelFont = `${Math.max(6, wc.selectTimeFontSize)}px sans-serif, Arial`
  }

  const rawItems = wc.items ?? wc.dataModel
  const items = normalizeTimelineData(rawItems, DEFAULT_TIMELINE_ITEMS)
  return {
    items,
    vertical: timelineBool(wc.vertical, false),
    gap: Math.max(0, timelineNum(wc.gap, 110)),
    padding: normalizeTimelinePadding(wc.padding),
    autoScrollToSelected: timelineBool(wc.autoScrollToSelected, true),
    scrollToMiddle: timelineBool(wc.scrollToMiddle, false),
    autoSlide: timelineBool(wc.autoSlide, false),
    autoSlideTimeGap: Math.max(1, timelineNum(wc.autoSlideTimeGap, 2000)),
    slideTime: Math.max(0, timelineNum(wc.slideTime, 360)),
    getContent: timelineStr(wc.getContent, ''),
    eventHandler: timelineStr(wc.timelineEventHandler, timelineStr(wc.handleEvent, '')),
    labelStyle,
    timeLabelStyle,
    iconStyle,
    connectLineStyle,
    timeLineStyle,
    progressLineStyle,
    selectStyle,
    scrollbarStyle,
  }
}
