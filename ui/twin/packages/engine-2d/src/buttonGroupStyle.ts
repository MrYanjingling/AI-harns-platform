export type ButtonGroupAlign = 'left' | 'center' | 'right'
export type ButtonGroupVAlign = 'top' | 'middle' | 'bottom'
export type ButtonGroupIconPosition = 'left' | 'right' | 'top' | 'bottom'
export type ButtonGroupSpacing = [number, number, number, number]

export interface ButtonGroupFontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export interface ButtonGroupDataNode {
  id: string
  name?: string
  displayName: string
  value?: string
  checked?: boolean
  visible?: boolean
  disabled?: boolean
  icon?: string
  toolTip?: string
  background?: string
  backgroundImage?: string
  labelStyle?: Record<string, any>
  iconStyle?: Record<string, any>
  borderStyle?: Record<string, any>
  hoverStyle?: Record<string, any>
  activeStyle?: Record<string, any>
  disabledStyle?: Record<string, any>
  selectStyle?: Record<string, any>
  selectHoverStyle?: Record<string, any>
  selectActiveStyle?: Record<string, any>
  [key: string]: unknown
}

export const DEFAULT_BUTTON_GROUP_LABEL_STYLE = {
  visible: true,
  color: 'rgb(255,255,255)',
  font: '14px arial, sans-serif',
  align: 'center' as ButtonGroupAlign,
  offsetX: 0,
  offsetY: 0,
  lineHeight: 0,
  vGap: 0,
  decoration: '',
  letterGap: 0,
  strokeWidth: 0,
  strokeColor: '',
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

export const DEFAULT_BUTTON_GROUP_ICON_STYLE = {
  position: 'left' as ButtonGroupIconPosition,
  gap: 5,
  width: 14,
  height: 14,
  offsetX: 0,
  offsetY: 0,
  color: '',
}

export const DEFAULT_BUTTON_GROUP_BORDER_STYLE = {
  color: '#ffffff',
  width: 0,
  pattern: [] as number[],
  dashOffset: 0,
  cap: 'butt',
  join: 'round',
  cornerRadius: 0,
}

export const DEFAULT_BUTTON_GROUP_HOVER_STYLE = {
  labelColor: 'rgb(255,255,255)',
  labelShadowColor: '',
  labelDecoration: '',
  font: '',
  icon: '',
  iconColor: '',
  borderColor: 'rgba(91,181,249,0.6)',
  background: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
  backgroundImage: '',
  scale: 1,
  cursor: 'pointer',
}

export const DEFAULT_BUTTON_GROUP_ACTIVE_STYLE = {
  labelColor: 'rgb(255,255,255)',
  labelShadowColor: '',
  labelDecoration: '',
  font: '',
  icon: '',
  iconColor: '',
  borderColor: 'rgb(91,181,249)',
  background: 'linear-gradient(180deg, rgba(56,120,232,0.8) 0%, rgb(91,181,249) 100%)',
  backgroundImage: '',
  scale: 1,
}

export const DEFAULT_BUTTON_GROUP_SELECT_STYLE = {
  labelColor: 'rgb(255,255,255)',
  labelShadowColor: '',
  labelDecoration: '',
  font: '',
  icon: '',
  iconColor: '',
  borderColor: 'rgba(91,181,249,0.2)',
  background: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
  backgroundImage: '',
  scale: 1,
}

export const DEFAULT_BUTTON_GROUP_SELECT_HOVER_STYLE = {
  labelColor: 'rgb(255,255,255)',
  labelShadowColor: '',
  labelDecoration: '',
  font: '',
  icon: '',
  iconColor: '',
  borderColor: 'rgba(91,181,249,0.6)',
  background: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
  backgroundImage: '',
  scale: 1,
}

export const DEFAULT_BUTTON_GROUP_SELECT_ACTIVE_STYLE = {
  labelColor: 'rgb(255,255,255)',
  labelShadowColor: '',
  labelDecoration: '',
  font: '',
  icon: '',
  iconColor: '',
  borderColor: 'rgb(91,181,249)',
  background: 'linear-gradient(180deg, rgba(56,120,232,0.8) 0%, rgb(91,181,249) 100%)',
  backgroundImage: '',
  scale: 1,
}

export const DEFAULT_BUTTON_GROUP_DISABLED_STYLE = {
  labelColor: 'rgba(120,128,136,0.6)',
  labelShadowColor: '',
  labelDecoration: '',
  font: '',
  icon: '',
  iconColor: '',
  borderColor: 'rgba(120,128,136,0.2)',
  background: 'linear-gradient(180deg, rgba(120,128,136,0.2) 0%, rgba(120,128,136,0.1) 100%)',
  backgroundImage: '',
  scale: 1,
  triggerEvent: false,
  cursor: 'not-allowed',
}

export const DEFAULT_BUTTON_GROUP_LAYOUT_STYLE = {
  width: 0,
  height: 0,
  hGap: 0,
  vGap: 0,
  boxDirection: '',
}

export const DEFAULT_BUTTON_GROUP_POPOVER_STYLE = {
  trigger: 'hover',
  placement: 'left',
  image: '',
  distance: 0,
  width: 0,
  height: 0,
  hideLater: true,
}

export const DEFAULT_BUTTON_GROUP_TRACK_STYLE = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

export const DEFAULT_BUTTON_GROUP_AUTO_SCROLL_STYLE = {
  direction: '',
  step: 1,
  pauseWhenHover: true,
  animationType: 'loop',
  walkDistance: 20,
  pauseDuration: 1000,
}

export const DEFAULT_BUTTON_GROUP_SCROLLBAR_STYLE = {
  scrollbarColor: 'rgba(23,139,255,0.60)',
  scrollbarGap: 0,
  scrollbarWidth: 6,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0] as ButtonGroupSpacing,
  trackStyle: { ...DEFAULT_BUTTON_GROUP_TRACK_STYLE },
  autoScrollStyle: { ...DEFAULT_BUTTON_GROUP_AUTO_SCROLL_STYLE },
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
}

export const DEFAULT_BUTTON_GROUP_CONFIG = {
  groupAlign: 'left' as ButtonGroupAlign,
  groupVAlign: 'top' as ButtonGroupVAlign,
  vertical: false,
  gap: 8,
  padding: [5, 5, 5, 5] as ButtonGroupSpacing,
  disabled: false,
  checkMode: true,
  multiple: false,
  cancelableWhenSingle: false,
  valueMode: false,
  background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
  backgroundImage: '',
  labelStyle: { ...DEFAULT_BUTTON_GROUP_LABEL_STYLE },
  iconStyle: { ...DEFAULT_BUTTON_GROUP_ICON_STYLE },
  borderStyle: { ...DEFAULT_BUTTON_GROUP_BORDER_STYLE },
  hoverStyle: { ...DEFAULT_BUTTON_GROUP_HOVER_STYLE },
  activeStyle: { ...DEFAULT_BUTTON_GROUP_ACTIVE_STYLE },
  selectStyle: { ...DEFAULT_BUTTON_GROUP_SELECT_STYLE },
  selectHoverStyle: { ...DEFAULT_BUTTON_GROUP_SELECT_HOVER_STYLE },
  selectActiveStyle: { ...DEFAULT_BUTTON_GROUP_SELECT_ACTIVE_STYLE },
  disabledStyle: { ...DEFAULT_BUTTON_GROUP_DISABLED_STYLE },
  layoutStyle: { ...DEFAULT_BUTTON_GROUP_LAYOUT_STYLE },
  popoverStyle: { ...DEFAULT_BUTTON_GROUP_POPOVER_STYLE },
  scrollbarStyle: { ...DEFAULT_BUTTON_GROUP_SCROLLBAR_STYLE },
  toolTipEnabled: true,
  toolTipFormatter: '',
  getToolTipFormatter: '',
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  isSelectable: '',
  handleEvent: '',
}

export type ButtonGroupConfig = typeof DEFAULT_BUTTON_GROUP_CONFIG & Record<string, any>

export const DEFAULT_BUTTON_GROUP_DATA: ButtonGroupDataNode[] = [
  { id: 'bg_1', name: '按钮1', displayName: '按钮1', checked: true },
  { id: 'bg_2', name: '按钮2', displayName: '按钮2' },
  { id: 'bg_3', name: '按钮3', displayName: '按钮3' },
]

export const DEFAULT_BUTTON_GROUP_DATA_EN: ButtonGroupDataNode[] = [
  { id: 'bg_1', name: 'Option 1', displayName: 'Option 1', checked: true },
  { id: 'bg_2', name: 'Option 2', displayName: 'Option 2' },
  { id: 'bg_3', name: 'Option 3', displayName: 'Option 3' },
]

function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}

function asNumber(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function normalizeSpacing(value: unknown, fallback: ButtonGroupSpacing): ButtonGroupSpacing {
  if (Array.isArray(value) && value.length > 0) {
    const n = value.map((v) => asNumber(v, 0))
    return [n[0] ?? 0, n[1] ?? n[0] ?? 0, n[2] ?? n[0] ?? 0, n[3] ?? n[1] ?? n[0] ?? 0]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  return [...fallback] as ButtonGroupSpacing
}

function normalizeColumnRadius(value: unknown, fallback: number): number {
  if (Array.isArray(value)) return asNumber(value[0], fallback)
  return asNumber(value, fallback)
}

function normalizeStyleObject<T extends Record<string, any>>(defaults: T, input: unknown): T {
  const raw = isRecord(input) ? input : {}
  const next: Record<string, any> = { ...defaults, ...raw }
  if ('cornerRadius' in defaults) next.cornerRadius = normalizeColumnRadius(raw.cornerRadius, defaults.cornerRadius)
  if ('padding' in defaults) next.padding = normalizeSpacing(raw.padding, defaults.padding)
  if ('pattern' in defaults) next.pattern = Array.isArray(raw.pattern) ? raw.pattern.map((v: unknown) => asNumber(v, 0)) : [...(defaults.pattern ?? [])]
  return next as T
}

function normalizeStateStyle<T extends Record<string, any>>(defaults: T, input: unknown): T {
  const merged = normalizeStyleObject(defaults, input) as Record<string, any>
  if ('triggerEvent' in defaults) {
    merged.triggerEvent = asBool((input as Record<string, unknown> | undefined)?.triggerEvent, Boolean(defaults.triggerEvent))
  }
  if ('scale' in defaults) merged.scale = Math.max(0.01, asNumber(merged.scale, 1))
  return merged as T
}

function normalizeBoxDirection(value: unknown): string {
  if (typeof value !== 'string') return ''
  const allowed = [
    '',
    'left-top',
    'left-bottom',
    'right-top',
    'right-bottom',
    'top-left',
    'top-right',
    'bottom-left',
    'bottom-right',
  ]
  return allowed.includes(value) ? value : ''
}

export function cloneButtonGroupValue<T>(value: T): T {
  if (value === null || value === undefined) return value
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // fallback
    }
  }
  return JSON.parse(JSON.stringify(value)) as T
}

export function createDefaultButtonGroupConfig(): ButtonGroupConfig {
  return cloneButtonGroupValue(DEFAULT_BUTTON_GROUP_CONFIG) as ButtonGroupConfig
}

export function resolveButtonGroupConfig(widgetConfig: Record<string, any> | undefined): ButtonGroupConfig {
  const wc = widgetConfig ?? {}
  const raw = isRecord(wc.buttonGroupConfig) ? wc.buttonGroupConfig : {}
  const config = createDefaultButtonGroupConfig() as Record<string, any>
  const source = isRecord(wc.buttonGroupConfig) ? raw : wc
  for (const key of Object.keys(source)) {
    const value = source[key]
    if (value === undefined) continue
    if (key === 'labelStyle') config.labelStyle = normalizeStyleObject(DEFAULT_BUTTON_GROUP_LABEL_STYLE, value)
    else if (key === 'iconStyle') config.iconStyle = normalizeStyleObject(DEFAULT_BUTTON_GROUP_ICON_STYLE, value)
    else if (key === 'borderStyle') config.borderStyle = normalizeStyleObject(DEFAULT_BUTTON_GROUP_BORDER_STYLE, value)
    else if (key === 'hoverStyle') config.hoverStyle = normalizeStateStyle(DEFAULT_BUTTON_GROUP_HOVER_STYLE, value)
    else if (key === 'activeStyle') config.activeStyle = normalizeStateStyle(DEFAULT_BUTTON_GROUP_ACTIVE_STYLE, value)
    else if (key === 'selectStyle') config.selectStyle = normalizeStateStyle(DEFAULT_BUTTON_GROUP_SELECT_STYLE, value)
    else if (key === 'selectHoverStyle') config.selectHoverStyle = normalizeStateStyle(DEFAULT_BUTTON_GROUP_SELECT_HOVER_STYLE, value)
    else if (key === 'selectActiveStyle') config.selectActiveStyle = normalizeStateStyle(DEFAULT_BUTTON_GROUP_SELECT_ACTIVE_STYLE, value)
    else if (key === 'disabledStyle') config.disabledStyle = normalizeStateStyle(DEFAULT_BUTTON_GROUP_DISABLED_STYLE, value)
    else if (key === 'layoutStyle') config.layoutStyle = normalizeStyleObject(DEFAULT_BUTTON_GROUP_LAYOUT_STYLE, value)
    else if (key === 'popoverStyle') config.popoverStyle = normalizeStyleObject(DEFAULT_BUTTON_GROUP_POPOVER_STYLE, value)
    else if (key === 'scrollbarStyle') config.scrollbarStyle = normalizeScrollbarStyle(value)
    else config[key] = cloneButtonGroupValue(value)
  }
  config.padding = normalizeSpacing(config.padding, DEFAULT_BUTTON_GROUP_CONFIG.padding)
  config.layoutStyle = normalizeStyleObject(DEFAULT_BUTTON_GROUP_LAYOUT_STYLE, config.layoutStyle)
  config.layoutStyle.boxDirection = normalizeBoxDirection(config.layoutStyle.boxDirection)
  config.backgroundImage = asString(config.backgroundImage, '')
  config.groupAlign = ['left', 'center', 'right'].includes(config.groupAlign) ? config.groupAlign : 'left'
  config.groupVAlign = ['top', 'middle', 'bottom'].includes(config.groupVAlign) ? config.groupVAlign : 'top'
  config.vertical = asBool(config.vertical, false)
  config.disabled = asBool(config.disabled, false)
  config.checkMode = asBool(config.checkMode, true)
  config.multiple = asBool(config.multiple, false)
  config.cancelableWhenSingle = asBool(config.cancelableWhenSingle, false)
  config.valueMode = asBool(config.valueMode, false)
  config.gap = Math.max(0, asNumber(config.gap, 8))
  config.toolTipEnabled = asBool(config.toolTipEnabled, true)
  config.toolTipFormatter = asString(config.toolTipFormatter, '')
  config.getToolTipFormatter = asString(config.getToolTipFormatter, '')
  config.toolTipImage = asString(config.toolTipImage, '')
  config.getToolTipSize = asString(config.getToolTipSize, '')
  config.getToolTipAttr = asString(config.getToolTipAttr, '')
  config.isSelectable = asString(config.isSelectable, '')
  config.handleEvent = asString(config.handleEvent, '')
  config.scrollbarStyle = normalizeScrollbarStyle(config.scrollbarStyle)
  return config as ButtonGroupConfig
}

function normalizeScrollbarStyle(input: unknown) {
  const raw = isRecord(input) ? input : {}
  return {
    ...normalizeStyleObject(DEFAULT_BUTTON_GROUP_SCROLLBAR_STYLE, raw),
    padding: normalizeSpacing(raw.padding, DEFAULT_BUTTON_GROUP_SCROLLBAR_STYLE.padding),
    trackStyle: normalizeStyleObject(DEFAULT_BUTTON_GROUP_TRACK_STYLE, raw.trackStyle),
    autoScrollStyle: normalizeStyleObject(DEFAULT_BUTTON_GROUP_AUTO_SCROLL_STYLE, raw.autoScrollStyle),
  }
}

function normalizeDataNode(entry: unknown, index: number, prefix: string): ButtonGroupDataNode | null {
  if (typeof entry === 'string' || typeof entry === 'number') {
    const displayName = String(entry).trim()
    if (!displayName) return null
    return { id: `${prefix}_${index + 1}`, name: displayName, displayName }
  }
  if (!isRecord(entry)) return null
  const rec = entry
  const rawId = rec.id ?? rec.uuid ?? rec.key ?? rec.name
  const id = rawId !== undefined && rawId !== null && String(rawId).trim() ? String(rawId) : `${prefix}_${index + 1}`
  const displayName =
    String(rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? rec.value ?? `按钮${index + 1}`).trim() ||
    `按钮${index + 1}`
  const node: ButtonGroupDataNode = { ...rec, id, displayName }
  if (rec.name !== undefined && rec.name !== null) node.name = String(rec.name)
  if (rec.value !== undefined && rec.value !== null) node.value = String(rec.value)
  if (rec.checked !== undefined) node.checked = asBool(rec.checked, false)
  else if (rec.selected !== undefined) node.checked = asBool(rec.selected, false)
  if (rec.visible !== undefined) node.visible = asBool(rec.visible, true)
  if (rec.disabled !== undefined) node.disabled = asBool(rec.disabled, false)
  if (rec.icon !== undefined && rec.icon !== null) node.icon = String(rec.icon)
  if (rec.toolTip !== undefined && rec.toolTip !== null) node.toolTip = String(rec.toolTip)
  if (rec.background !== undefined && rec.background !== null) node.background = String(rec.background)
  if (rec.backgroundImage !== undefined && rec.backgroundImage !== null) node.backgroundImage = String(rec.backgroundImage)
  for (const key of ['labelStyle', 'iconStyle', 'borderStyle', 'hoverStyle', 'activeStyle', 'disabledStyle', 'selectStyle', 'selectHoverStyle', 'selectActiveStyle'] as const) {
    if (isRecord(rec[key])) node[key] = { ...rec[key] }
  }
  return node
}

export function normalizeButtonGroupData(input: unknown, fallback?: ButtonGroupDataNode[]): ButtonGroupDataNode[] {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        raw = trimmed
      }
    } else if (trimmed) {
      raw = trimmed.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean)
    } else {
      raw = null
    }
  }
  if (isRecord(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.options !== undefined) raw = obj.options
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.buttonGroupData !== undefined) raw = obj.buttonGroupData
  }
  if (Array.isArray(raw)) {
    if (raw.length === 0) return []
    const result: ButtonGroupDataNode[] = []
    const seen = new Set<string>()
    raw.forEach((entry, index) => {
      const node = normalizeDataNode(entry, index, 'bg')
      if (!node) return
      if (seen.has(node.id)) {
        let n = 2
        while (seen.has(`${node.id}_${n}`)) n += 1
        node.id = `${node.id}_${n}`
      }
      seen.add(node.id)
      result.push(node)
    })
    if (result.length > 0) return result
  }
  if (fallback && fallback.length > 0) return cloneButtonGroupValue(fallback)
  return createDefaultButtonGroupData()
}

export function createDefaultButtonGroupData(locale = 'zh-CN'): ButtonGroupDataNode[] {
  return cloneButtonGroupValue(locale === 'en-US' ? DEFAULT_BUTTON_GROUP_DATA_EN : DEFAULT_BUTTON_GROUP_DATA)
}

export function buttonGroupDataToOptions(data: ButtonGroupDataNode[]): string[] {
  return data.map((item) => item.displayName)
}

export function buttonGroupItemKey(item: ButtonGroupDataNode, valueMode = false): string {
  if (valueMode) return item.value ?? item.name ?? item.displayName
  return item.name ?? item.displayName
}

export function buttonGroupItemMatches(item: ButtonGroupDataNode, token: string, valueMode = false): boolean {
  if (!token) return false
  return (
    token === buttonGroupItemKey(item, valueMode) ||
    token === item.displayName ||
    token === item.name ||
    token === item.value ||
    token === item.id
  )
}

export function resolveButtonGroupSelectedKeys(
  selectedOption: unknown,
  data: ButtonGroupDataNode[],
  valueMode = false,
): string[] {
  const raw = Array.isArray(selectedOption)
    ? selectedOption.map((v) => String(v)).join(',')
    : typeof selectedOption === 'string'
      ? selectedOption
      : ''
  const tokens = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (tokens.length > 0) {
    return data.filter((item) => tokens.some((token) => buttonGroupItemMatches(item, token, valueMode))).map((item) => buttonGroupItemKey(item, valueMode))
  }
  if (selectedOption === undefined || selectedOption === null) {
    const checked = data.filter((item) => item.checked)
    if (checked.length > 0) return checked.map((item) => buttonGroupItemKey(item, valueMode))
    if (data.length > 0) return [buttonGroupItemKey(data[0]!, valueMode)]
  }
  return []
}

export const BUTTON_GROUP_BINDING_STYLE_KEYS = new Set([
  'visible',
  'disabled',
  'icon',
  'toolTip',
  'background',
  'backgroundImage',
  'labelStyle',
  'iconStyle',
  'borderStyle',
  'hoverStyle',
  'activeStyle',
  'disabledStyle',
  'selectStyle',
  'selectHoverStyle',
  'selectActiveStyle',
])

export function parseButtonGroupPayload(
  input: unknown,
  staticData: ButtonGroupDataNode[] = [],
): {
  data: ButtonGroupDataNode[]
  options: string[]
  selectedOption?: string
} | null {
  let raw: unknown = input
  let selectedOption: string | undefined
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        // fall through to list parsing
      }
    }
  }
  if (isRecord(raw)) {
    const obj = raw as Record<string, unknown>
    if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
    else if (Array.isArray(obj.selectedOption)) selectedOption = obj.selectedOption.map((v) => String(v)).join(',')
    else if (typeof obj.selected === 'string') selectedOption = obj.selected
    else if (Array.isArray(obj.selected)) selectedOption = obj.selected.map((v) => String(v)).join(',')
    else if (typeof obj.value === 'string') selectedOption = obj.value
    else if (Array.isArray(obj.value)) selectedOption = obj.value.map((v) => String(v)).join(',')
    if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.buttonGroupData !== undefined) raw = obj.buttonGroupData
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.options !== undefined) raw = obj.options
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
  }
  if (!Array.isArray(raw)) return null
  const existing = staticData.length > 0 ? staticData : []
  const used = new Set<number>()
  const merged = raw.map((entry, idx) => {
    const rec = isRecord(entry) ? entry : null
    const incomingId = rec ? String(rec.id ?? rec.uuid ?? rec.key ?? '').trim() : ''
    const incomingName = rec
      ? String(rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? rec.value ?? '').trim()
      : String(entry ?? '').trim()
    let staticIdx = -1
    if (incomingId) {
      staticIdx = existing.findIndex((item, i) => !used.has(i) && String(item.id) === incomingId)
    }
    if (staticIdx < 0 && incomingName) {
      staticIdx = existing.findIndex((item, i) => !used.has(i) && (
        String(item.displayName ?? '') === incomingName ||
        String(item.name ?? '') === incomingName ||
        String(item.value ?? '') === incomingName
      ))
    }
    if (staticIdx < 0 && idx < existing.length && !used.has(idx)) staticIdx = idx
    const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
    if (staticIdx >= 0) used.add(staticIdx)
    if (!rec) {
      if (staticItem) return { ...staticItem, displayName: incomingName || staticItem.displayName }
      return { displayName: incomingName }
    }
    if (!staticItem) {
      const dataOnly: Record<string, unknown> = {}
      for (const key of ['id', 'name', 'displayName', 'value']) {
        if (rec[key] !== undefined && rec[key] !== null) dataOnly[key] = rec[key]
      }
      return dataOnly
    }
    const out: Record<string, unknown> = { ...staticItem }
    if (rec.displayName !== undefined || rec.name !== undefined || rec.label !== undefined || rec.title !== undefined) {
      const label = rec.displayName ?? rec.name ?? rec.label ?? rec.title
      if (label !== undefined && label !== null) out.displayName = String(label)
    }
    if (rec.name !== undefined && rec.name !== null) out.name = String(rec.name)
    if (rec.value !== undefined && rec.value !== null) out.value = String(rec.value)
    return out
  })
  const data = normalizeButtonGroupData(merged, [])
  return { data, options: buttonGroupDataToOptions(data), selectedOption }
}

export function parseButtonGroupFont(raw: string | undefined, fallbackSize = 14): ButtonGroupFontParts {
  const text = (raw ?? '').trim() || `${fallbackSize}px arial, sans-serif`
  let fontSize = fallbackSize
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  const family: string[] = []
  for (const token of text.split(/\s+/)) {
    if (/^\d+(?:\.\d+)?px$/i.test(token)) fontSize = Math.max(6, parseFloat(token))
    else if (token.toLowerCase() === 'bold' || /^[6-9]00$/.test(token)) fontWeight = 'bold'
    else if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') fontStyle = 'italic'
    else family.push(token)
  }
  return { fontSize, fontFamily: family.join(' ') || 'arial, sans-serif', fontWeight, fontStyle }
}

export function serializeButtonGroupFont(parts: ButtonGroupFontParts): string {
  const prefix = [parts.fontStyle === 'italic' ? 'italic' : '', parts.fontWeight === 'bold' ? 'bold' : '']
    .filter(Boolean)
    .join(' ')
  return `${prefix ? `${prefix} ` : ''}${Math.max(6, Math.round(parts.fontSize))}px ${parts.fontFamily || 'arial, sans-serif'}`
}

export function buttonGroupFontStyle(parts: Pick<ButtonGroupFontParts, 'fontWeight' | 'fontStyle'>): string {
  const style = parts.fontStyle === 'italic' ? 'italic' : ''
  const weight = parts.fontWeight === 'bold' ? 'bold' : ''
  return [style, weight].filter(Boolean).join(' ') || 'normal'
}
