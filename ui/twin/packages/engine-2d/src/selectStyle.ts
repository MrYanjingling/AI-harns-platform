export type SelectAlign = 'left' | 'center' | 'right'
export type SelectPopupDirection = 'bottom' | 'top'
export type SelectBoxAlign = 'left' | 'center' | 'right'
export type SelectSpacing = [number, number, number, number]

export interface SelectFontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export interface SelectOption {
  value: string
  label: string
  icon?: string
  [key: string]: unknown
}

export interface SelectPrefixStyle {
  text: string
  textFont: string
  textColor: string
  textLeftGap: number
  textRightGap: number
  textBackground: string
  icon: string
  iconWidth: number
  iconHeight: number
  iconLeftGap: number
  iconRightGap: number
}

export const DEFAULT_SELECT_OPTIONS: SelectOption[] = [
  { value: 'A 栋 · 研发中心', label: 'A 栋 · 研发中心', icon: '' },
  { value: 'B 栋 · 数据中心', label: 'B 栋 · 数据中心', icon: '' },
  { value: '冷站机房', label: '冷站机房', icon: '' },
]

export const DEFAULT_SELECT_LABEL_STYLE = {
  color: 'rgb(255,255,255)',
  font: '14px arial, sans-serif',
  align: 'left' as SelectAlign,
  textOverflow: 'clip',
  formatter: '',
  getFormatter: '',
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

export const DEFAULT_SELECT_BORDER_STYLE = {
  color: 'rgba(91,181,249,0.2)',
  width: 1,
  pattern: [] as number[],
  dashOffset: 0,
  cap: 'butt',
  join: 'round',
  cornerRadius: 3,
  simpleMode: false,
}

export const DEFAULT_SELECT_CLEAR_BUTTON_STYLE = {
  icon: '',
  rightGap: 12,
  width: 16,
  height: 16,
  cursor: 'pointer',
  showWhenHover: true,
}

export const DEFAULT_SELECT_DROPDOWN_ICON_STYLE = {
  icon: '',
  color: '#5bb5f9',
  width: 12,
  height: 12,
  rightGap: 8,
  cursor: 'pointer',
}

export const DEFAULT_SELECT_ICON_STYLE = {
  width: 14,
  height: 14,
  offsetX: 0,
  offsetY: 0,
}

export const DEFAULT_SELECT_HOVER_STYLE = {
  borderColor: 'rgba(91,181,249,0.6)',
  background: '',
  backgroundImage: '',
  cursor: 'text',
}

export const DEFAULT_SELECT_SELECT_STYLE = {
  borderColor: 'rgba(91,181,249,0.6)',
  background: 'rgba(99,164,255,0.20)',
  backgroundImage: '',
  labelColor: '',
  cursor: 'text',
}

export const DEFAULT_SELECT_WARN_STYLE = {
  borderColor: 'rgb(255,120,80)',
  background: 'rgba(255,190,184,0.08)',
  backgroundImage: '',
}

export const DEFAULT_SELECT_DISABLED_STYLE = {
  borderColor: 'rgba(120,128,136,0.2)',
  background: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
  backgroundImage: '',
  labelColor: 'rgba(120,128,136,0.6)',
  dropdownIconColor: 'rgba(145,175,255,0.30)',
  cursor: 'not-allowed',
}

export const DEFAULT_SELECT_PREFIX_STYLE: SelectPrefixStyle = {
  text: '',
  textFont: '12px sans-serif, Arial',
  textColor: 'rgb(0,0,0)',
  textLeftGap: 6,
  textRightGap: 6,
  textBackground: 'rgb(247,247,247)',
  icon: '',
  iconWidth: 12,
  iconHeight: 12,
  iconLeftGap: 6,
  iconRightGap: 6,
}

export const DEFAULT_SELECT_POPOVER_STYLE = {
  trigger: 'hover',
  placement: 'left',
  image: '',
  distance: 0,
  width: 0,
  height: 0,
  hideLater: true,
}

export const DEFAULT_SELECT_TRANSITION = {
  enabled: true,
  duration: 500,
  frames: 0,
  easing: 'easeOut',
}

const DEFAULT_SELECT_DROPDOWN_SCROLLBAR = {
  scrollbarColor: 'rgba(91,181,249,0.2)',
  scrollbarGap: 0,
  scrollbarWidth: 4,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0] as SelectSpacing,
  trackStyle: { color: '', cornerRadius: 0, extendSize: 0 },
  autoScrollStyle: { direction: '', step: 1, pauseWhenHover: true, animationType: 'loop', walkDistance: 20, pauseDuration: 1000 },
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
  resetWhenClear: true,
}

export const DEFAULT_SELECT_DROPDOWN_PROPERTIES = {
  'box.width': 0,
  'box.minHeight': 0,
  'box.maxHeight': 0,
  'box.popupGap': 0,
  'box.popupDirection': 'bottom' as SelectPopupDirection,
  'box.align': 'left' as SelectBoxAlign,
  'box.borderWidth': 1,
  'box.borderColor': 'rgba(91,181,249,0.4)',
  'box.cornerRadius': 4,
  'box.background': 'linear-gradient(180deg, rgba(12,24,43,0.9) 0%, rgba(16,42,79,0.90) 100%)',
  'box.shadow': true,
  'box.shadowColor': 'rgba(9,18,41,0.8)',
  'box.shadowBlur': 12,
  'box.shadowOffsetX': 0,
  'box.shadowOffsetY': 4,
  image: 'ht.drawing.list',
  rowHeight: 36,
  rowBackgroundImage: '',
  rowBackgroundPattern: ['rgba(212,225,255,0.04)', 'linear-gradient(180deg, rgba(91,181,249,0.1) 0%, rgba(66,136,235,0.10) 100%)'],
  rowPadding: [0, 20, 0, 20] as SelectSpacing,
  rowIcon: '',
  transition: { enabled: false, duration: 500, frames: 0, easing: '' },
  checkMode: false,
  clearWhenHitBlank: false,
  checkIconStyle: { checkIcon: '', uncheckIcon: '', width: 15, height: 15, rightGap: 6, offsetX: 0, offsetY: 0 },
  labelStyle: { color: '#5bb5f9', font: '14px arial, sans-serif', align: 'left' as SelectAlign, overflow: 'clip' },
  hoverStyle: { labelColor: '#acd9fb', background: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)', backgroundImage: '' },
  selectStyle: { labelColor: 'rgb(255,255,255)', background: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)', backgroundImage: '' },
  disabledStyle: { labelColor: 'rgba(181,204,255,0.40)', background: 'rgba(209,230,255,0.04)', backgroundImage: '', cursor: 'not-allowed' },
  iconStyle: { width: 12, height: 12, rightGap: 6, offsetX: 0, offsetY: 0 },
  badgeStyle: { width: 16, height: 16, gap: 6, rightGap: 10 },
  separatorStyle: { width: 0.8, color: 'rgba(145,175,255,0.30)', cap: 'round', padding: [8, 20, 8, 20] as SelectSpacing },
  titleStyle: { color: 'rgb(164,190,222)', indent: 0, rowHeight: 40, background: 'linear-gradient(180deg, rgba(191,233,255,0.20) 0%, rgba(178,219,255,0.12) 8%, rgba(168,200,255,0.10) 90%, rgba(56,64,105,0.20) 100%)' },
  emptyStyle: { image: '', width: 130, height: 135 },
  rowDragStyle: { cursor: 'move', draggingRowOpacity: 0.5, dropLineColor: 'rgb(63,131,255)' },
  scrollbarStyle: DEFAULT_SELECT_DROPDOWN_SCROLLBAR,
}

export const DEFAULT_SELECT_CONFIG = {
  value: '',
  placeholder: '请选择…',
  disabled: false,
  padding: [0, 0, 0, 8] as SelectSpacing,
  warning: false,
  background: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
  backgroundImage: '',
  placeholderLabelColor: 'rgba(255,255,255,0.5)',
  readonly: false,
  invalidValueVisible: false,
  selectable: true,
  searchable: false,
  maxLength: 100,
  enterEndable: true,
  escCancelable: true,
  selectTextOnFocus: true,
  instant: true,
  iconLabelGap: 5,
  labelStyle: { ...DEFAULT_SELECT_LABEL_STYLE },
  iconStyle: { ...DEFAULT_SELECT_ICON_STYLE },
  borderStyle: { ...DEFAULT_SELECT_BORDER_STYLE },
  clearButtonStyle: { ...DEFAULT_SELECT_CLEAR_BUTTON_STYLE },
  dropdownIconStyle: { ...DEFAULT_SELECT_DROPDOWN_ICON_STYLE },
  hoverStyle: { ...DEFAULT_SELECT_HOVER_STYLE },
  selectStyle: { ...DEFAULT_SELECT_SELECT_STYLE },
  warnStyle: { ...DEFAULT_SELECT_WARN_STYLE },
  disabledStyle: { ...DEFAULT_SELECT_DISABLED_STYLE },
  prefixStyle: { ...DEFAULT_SELECT_PREFIX_STYLE },
  popoverStyle: { ...DEFAULT_SELECT_POPOVER_STYLE },
  transition: { ...DEFAULT_SELECT_TRANSITION },
  dropdownProperties: { ...DEFAULT_SELECT_DROPDOWN_PROPERTIES },
  remoteSearchFunc: '',
  handleEvent: '',
}

export type SelectConfig = typeof DEFAULT_SELECT_CONFIG & Record<string, any>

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

export function cloneSelectValue<T>(value: T): T {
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

function normalizeSpacing(value: unknown, fallback: SelectSpacing): SelectSpacing {
  if (Array.isArray(value) && value.length > 0) {
    const n = value.map((v) => asNumber(v, 0))
    return [n[0] ?? 0, n[1] ?? n[0] ?? 0, n[2] ?? n[0] ?? 0, n[3] ?? n[1] ?? n[0] ?? 0]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  return [...fallback] as SelectSpacing
}

function normalizeCorner(value: unknown, fallback: number): number {
  if (Array.isArray(value)) return asNumber(value[0], fallback)
  return asNumber(value, fallback)
}

function normalizeStyle<T extends Record<string, any>>(defaults: T, input: unknown): T {
  const raw = isRecord(input) ? input : {}
  const next: Record<string, any> = { ...defaults, ...raw }
  if ('cornerRadius' in defaults) next.cornerRadius = normalizeCorner(raw.cornerRadius, defaults.cornerRadius)
  if ('padding' in defaults) next.padding = normalizeSpacing(raw.padding, defaults.padding as SelectSpacing)
  if ('pattern' in defaults) next.pattern = Array.isArray(raw.pattern) ? raw.pattern.map((v: unknown) => asNumber(v, 0)) : [...(defaults.pattern ?? [])]
  return next as T
}

function normalizeDropdownProperties(input: unknown) {
  const raw = isRecord(input) ? input : {}
  const defaults = cloneSelectValue(DEFAULT_SELECT_DROPDOWN_PROPERTIES) as Record<string, any>
  const result: Record<string, any> = { ...defaults }
  for (const key of Object.keys(raw)) {
    if (raw[key] === undefined) continue
    if (['transition', 'checkIconStyle', 'labelStyle', 'hoverStyle', 'selectStyle', 'disabledStyle', 'iconStyle', 'badgeStyle', 'separatorStyle', 'titleStyle', 'emptyStyle', 'rowDragStyle'].includes(key)) {
      result[key] = normalizeStyle(isRecord(defaults[key]) ? defaults[key] : {}, raw[key])
    } else if (key === 'scrollbarStyle') {
      const sc = isRecord(raw.scrollbarStyle) ? raw.scrollbarStyle : {}
      result.scrollbarStyle = {
        ...normalizeStyle(DEFAULT_SELECT_DROPDOWN_SCROLLBAR, sc),
        padding: normalizeSpacing(sc.padding, DEFAULT_SELECT_DROPDOWN_SCROLLBAR.padding),
        trackStyle: normalizeStyle(DEFAULT_SELECT_DROPDOWN_SCROLLBAR.trackStyle, sc.trackStyle),
        autoScrollStyle: normalizeStyle(DEFAULT_SELECT_DROPDOWN_SCROLLBAR.autoScrollStyle, sc.autoScrollStyle),
      }
    } else {
      result[key] = cloneSelectValue(raw[key])
    }
  }
  result.rowPadding = normalizeSpacing(result.rowPadding, defaults.rowPadding)
  result['box.cornerRadius'] = normalizeCorner(result['box.cornerRadius'], defaults['box.cornerRadius'])
  result.rowBackgroundPattern = Array.isArray(result.rowBackgroundPattern)
    ? result.rowBackgroundPattern.map((v: unknown) => String(v ?? ''))
    : defaults.rowBackgroundPattern
  result.rowHeight = Math.max(1, asNumber(result.rowHeight, defaults.rowHeight))
  result['box.borderWidth'] = Math.max(0, asNumber(result['box.borderWidth'], defaults['box.borderWidth']))
  return result
}

export function createDefaultSelectConfig(): SelectConfig {
  return cloneSelectValue(DEFAULT_SELECT_CONFIG) as SelectConfig
}

export function resolveSelectConfig(widgetConfig: Record<string, any> | undefined): SelectConfig {
  const wc = widgetConfig ?? {}
  const raw = isRecord(wc.selectConfig) ? wc.selectConfig : {}
  const source: Record<string, any> = isRecord(wc.selectConfig) ? raw : wc
  const config = createDefaultSelectConfig() as Record<string, any>
  for (const key of Object.keys(source)) {
    const value = source[key]
    if (value === undefined) continue
    if (['labelStyle', 'iconStyle', 'borderStyle', 'clearButtonStyle', 'dropdownIconStyle', 'hoverStyle', 'selectStyle', 'warnStyle', 'disabledStyle', 'prefixStyle', 'popoverStyle', 'transition'].includes(key)) {
      const defaults = (DEFAULT_SELECT_CONFIG as Record<string, any>)[key]
      config[key] = normalizeStyle(defaults, value)
    } else if (key === 'dropdownProperties') {
      config.dropdownProperties = normalizeDropdownProperties(value)
    } else if (key === 'padding') {
      config.padding = normalizeSpacing(value, DEFAULT_SELECT_CONFIG.padding)
    } else {
      config[key] = cloneSelectValue(value)
    }
  }
  config.padding = normalizeSpacing(config.padding, DEFAULT_SELECT_CONFIG.padding)
  config.backgroundImage = asString(config.backgroundImage, '')
  config.placeholder = asString(config.placeholder, DEFAULT_SELECT_CONFIG.placeholder)
  config.placeholderLabelColor = asString(config.placeholderLabelColor, DEFAULT_SELECT_CONFIG.placeholderLabelColor)
  config.labelStyle = normalizeStyle(DEFAULT_SELECT_LABEL_STYLE, config.labelStyle)
  config.iconStyle = normalizeStyle(DEFAULT_SELECT_ICON_STYLE, config.iconStyle)
  config.borderStyle = normalizeStyle(DEFAULT_SELECT_BORDER_STYLE, config.borderStyle)
  config.clearButtonStyle = normalizeStyle(DEFAULT_SELECT_CLEAR_BUTTON_STYLE, config.clearButtonStyle)
  config.dropdownIconStyle = normalizeStyle(DEFAULT_SELECT_DROPDOWN_ICON_STYLE, config.dropdownIconStyle)
  config.hoverStyle = normalizeStyle(DEFAULT_SELECT_HOVER_STYLE, config.hoverStyle)
  config.selectStyle = normalizeStyle(DEFAULT_SELECT_SELECT_STYLE, config.selectStyle)
  config.warnStyle = normalizeStyle(DEFAULT_SELECT_WARN_STYLE, config.warnStyle)
  config.disabledStyle = normalizeStyle(DEFAULT_SELECT_DISABLED_STYLE, config.disabledStyle)
  config.prefixStyle = normalizeStyle(DEFAULT_SELECT_PREFIX_STYLE, config.prefixStyle)
  config.popoverStyle = normalizeStyle(DEFAULT_SELECT_POPOVER_STYLE, config.popoverStyle)
  config.transition = normalizeStyle(DEFAULT_SELECT_TRANSITION, config.transition)
  config.transition.enabled = asBool(config.transition.enabled, true)
  config.transition.duration = Math.max(0, asNumber(config.transition.duration, 500))
  config.transition.frames = Math.max(0, Math.round(asNumber(config.transition.frames, 0)))
  config.transition.easing = asString(config.transition.easing, 'easeOut')
  config.dropdownProperties = normalizeDropdownProperties(config.dropdownProperties)
  config.disabled = asBool(config.disabled, false)
  config.warning = asBool(config.warning, false)
  config.readonly = asBool(config.readonly, false)
  config.invalidValueVisible = asBool(config.invalidValueVisible, false)
  config.selectable = asBool(config.selectable, true)
  config.searchable = asBool(config.searchable, false)
  config.maxLength = Math.max(0, Math.round(asNumber(config.maxLength, 100)))
  config.enterEndable = asBool(config.enterEndable, true)
  config.escCancelable = asBool(config.escCancelable, true)
  config.selectTextOnFocus = asBool(config.selectTextOnFocus, true)
  config.instant = asBool(config.instant, true)
  config.iconLabelGap = Math.max(0, asNumber(config.iconLabelGap, 5))
  config.remoteSearchFunc = asString(config.remoteSearchFunc, '')
  config.handleEvent = asString(config.handleEvent, '')
  return config as SelectConfig
}

function normalizeOption(entry: unknown, index: number): SelectOption | null {
  if (typeof entry === 'string' || typeof entry === 'number') {
    const text = String(entry).trim()
    if (!text) return null
    return { value: text, label: text, icon: '' }
  }
  if (!isRecord(entry)) return null
  const rec = entry
  const rawLabel = rec.label ?? rec.name ?? rec.displayName ?? rec.title
  const rawValue = rec.value ?? rec.id ?? rawLabel
  const label = rawLabel === undefined || rawLabel === null ? `选项${index + 1}` : String(rawLabel)
  const value = rawValue === undefined || rawValue === null ? label : String(rawValue)
  return {
    ...rec,
    value,
    label,
    icon: rec.icon !== undefined && rec.icon !== null ? String(rec.icon) : '',
  }
}

export function normalizeSelectData(input: unknown, fallback?: SelectOption[]): SelectOption[] {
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
    if (obj.dropdownData !== undefined) raw = obj.dropdownData
    else if (obj.options !== undefined) raw = obj.options
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
  }
  if (Array.isArray(raw)) {
    const result: SelectOption[] = []
    raw.forEach((entry, index) => {
      const option = normalizeOption(entry, index)
      if (option) result.push(option)
    })
    return result
  }
  if (fallback && fallback.length > 0) return cloneSelectValue(fallback)
  return createDefaultSelectData()
}

export function createDefaultSelectData(): SelectOption[] {
  return cloneSelectValue(DEFAULT_SELECT_OPTIONS)
}

export function selectDataToOptions(data: SelectOption[]): string[] {
  return data.map((item) => item.label)
}

export function selectItemMatchesValue(item: SelectOption, value: string): boolean {
  return item.value === value || item.label === value
}

export function resolveSelectValue(selectedOption: unknown, data: SelectOption[], invalidValueVisible = false): {
  item?: SelectOption
  value: string
  text: string
  isPlaceholder: boolean
} {
  const raw = selectedOption === undefined || selectedOption === null ? '' : String(selectedOption)
  if (raw === '') return { value: '', text: '', isPlaceholder: true }
  const item = data.find((entry) => selectItemMatchesValue(entry, raw))
  if (item) return { item, value: raw, text: item.label || item.value, isPlaceholder: false }
  if (invalidValueVisible) return { value: raw, text: raw, isPlaceholder: false }
  return { value: raw, text: '', isPlaceholder: true }
}

export function parseSelectPayload(input: unknown): {
  data: SelectOption[]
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
        // fall through
      }
    }
  }
  if (isRecord(raw)) {
    const obj = raw as Record<string, unknown>
    if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
    else if (Array.isArray(obj.selectedOption)) selectedOption = obj.selectedOption.map(String).join(',')
    else if (typeof obj.selected === 'string') selectedOption = obj.selected
    else if (Array.isArray(obj.selected)) selectedOption = obj.selected.map(String).join(',')
    else if (typeof obj.value === 'string') selectedOption = obj.value
    else if (Array.isArray(obj.value)) selectedOption = obj.value.map(String).join(',')
    if (obj.dropdownData !== undefined) raw = obj.dropdownData
    else if (obj.options !== undefined) raw = obj.options
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
  }
  if (!Array.isArray(raw)) return null
  const data = normalizeSelectData(raw, []).map((item) => ({ value: item.value, label: item.label }))
  return { data, options: selectDataToOptions(data), selectedOption }
}

export function parseSelectFont(raw: string | undefined, fallbackSize = 14): SelectFontParts {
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

export function serializeSelectFont(parts: SelectFontParts): string {
  const prefix = [parts.fontStyle === 'italic' ? 'italic' : '', parts.fontWeight === 'bold' ? 'bold' : '']
    .filter(Boolean)
    .join(' ')
  return `${prefix ? `${prefix} ` : ''}${Math.max(6, Math.round(parts.fontSize))}px ${parts.fontFamily || 'arial, sans-serif'}`
}

export function selectFontStyle(parts: Pick<SelectFontParts, 'fontWeight' | 'fontStyle'>): string {
  const style = parts.fontStyle === 'italic' ? 'italic' : ''
  const weight = parts.fontWeight === 'bold' ? 'bold' : ''
  return [style, weight].filter(Boolean).join(' ') || 'normal'
}
