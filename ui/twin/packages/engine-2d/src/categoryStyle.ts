export type CategoryAlign = 'left' | 'center' | 'right'
export type CategoryVAlign = 'top' | 'middle' | 'bottom'

export interface CategoryFontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export interface CategoryDataNode {
  id: string
  parentId?: string
  displayName: string
  tag?: string
  icon?: string
  childVisible?: boolean
  disabled?: boolean
  labelStyle?: Record<string, any>
  iconStyle?: Record<string, any>
  [key: string]: unknown
}

export interface CategoryColumnStyle {
  visible: boolean
  selectable: boolean
  multiple: boolean
  cancelableWhenSingle: boolean
  width: number
  align: CategoryAlign
  vAlign: CategoryVAlign
  itemHGap: number
  itemVGap: number
  itemBackground: string
  iconLabelGap: number
  itemCornerRadius: number
  itemBorderWidth: number
  itemBorderColor: string
  itemWidth: number
  itemHeight: number
  areaXExtend: number
  areaYExtend: number
  [key: string]: any
}

export interface CategoryStateColumnStyle {
  itemBackground?: string
  labelColor?: string
  drawItemBackground?: string
  [key: string]: any
}

export interface CategoryStateStyle {
  cursor?: string
  triggerEvent?: boolean
  column: CategoryStateColumnStyle[]
  [key: string]: any
}

export const CATEGORY_FALLBACK_COLUMN_STYLE: CategoryColumnStyle = {
  visible: true,
  selectable: true,
  multiple: true,
  cancelableWhenSingle: true,
  width: 0.1,
  align: 'left',
  vAlign: 'top',
  itemHGap: 0,
  itemVGap: 0,
  itemBackground: '',
  iconLabelGap: 5,
  itemCornerRadius: 0,
  itemBorderWidth: 0,
  itemBorderColor: '',
  itemWidth: 0,
  itemHeight: 0,
  areaXExtend: 0,
  areaYExtend: 0,
}

export const DEFAULT_CATEGORY_COLUMN_STYLES: CategoryColumnStyle[] = [
  {
    ...CATEGORY_FALLBACK_COLUMN_STYLE,
    width: 120,
    align: 'center',
    vAlign: 'middle',
    iconLabelGap: 8,
  },
  {
    ...CATEGORY_FALLBACK_COLUMN_STYLE,
    width: 0.1,
    align: 'left',
    vAlign: 'top',
    itemVGap: 15,
    itemHGap: 25,
    itemBackground: 'rgba(184,203,255,0.05)',
    itemCornerRadius: 2,
    itemBorderWidth: 1,
    itemBorderColor: 'rgba(201,221,255,0.10)',
    areaXExtend: 60,
    areaYExtend: 5,
    iconLabelGap: 8,
  },
]

export const DEFAULT_CATEGORY_DATA: CategoryDataNode[] = [
  { id: 'cat1', displayName: 'Category1' },
  { id: 'cat1_item1', parentId: 'cat1', displayName: 'Item1' },
  { id: 'cat1_item2', parentId: 'cat1', displayName: 'Item2' },
  { id: 'cat1_item3', parentId: 'cat1', displayName: 'Item3' },
  { id: 'cat1_item4', parentId: 'cat1', displayName: 'Item4' },
  { id: 'cat2', displayName: 'Category2' },
  { id: 'cat2_item1', parentId: 'cat2', displayName: 'Item1' },
  { id: 'cat2_item2', parentId: 'cat2', displayName: 'Item2' },
  { id: 'cat2_item3', parentId: 'cat2', displayName: 'Item3' },
  { id: 'cat2_item4', parentId: 'cat2', displayName: 'Item4' },
]

export const DEFAULT_CATEGORY_LABEL_STYLE = {
  visible: true,
  font: '14px arial, sans-serif',
  color: 'rgb(130,138,161)',
  lineHeight: 24,
}

export const DEFAULT_CATEGORY_ICON_STYLE = {
  visible: true,
  icon: 'drawing.circle',
  width: 10,
  height: 10,
}

export const DEFAULT_CATEGORY_HOVER_STYLE: CategoryStateStyle = {
  cursor: 'pointer',
  column: [{ labelColor: 'rgb(90,134,196)' }, { itemBackground: 'rgba(184,203,255,0.16)' }],
}

export const DEFAULT_CATEGORY_SELECT_STYLE: CategoryStateStyle = {
  column: [
    { labelColor: 'rgb(99,164,255)' },
    {
      itemBackground:
        'linear-gradient(180deg, rgb(51,201,255) 0%, rgb(61,94,255) 100%)',
      labelColor: 'rgb(255,255,255)',
    },
  ],
}

export const DEFAULT_CATEGORY_DISABLED_STYLE: CategoryStateStyle = {
  triggerEvent: false,
  cursor: 'not-allowed',
  column: [
    { labelColor: 'rgba(135,151,173,0.40)' },
    { labelColor: 'rgba(130,138,161,0.38)' },
  ],
}

export const DEFAULT_CATEGORY_TRACK_STYLE = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

export const DEFAULT_CATEGORY_AUTO_SCROLL_STYLE = {
  direction: '',
  step: 1,
  pauseWhenHover: true,
  animationType: 'loop',
  walkDistance: 20,
  pauseDuration: 1000,
}

export const DEFAULT_CATEGORY_SCROLLBAR_STYLE = {
  scrollbarColor: 'rgba(23,139,255,0.60)',
  scrollbarGap: 0,
  scrollbarWidth: 6,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0] as [number, number, number, number],
  trackStyle: { ...DEFAULT_CATEGORY_TRACK_STYLE },
  autoScrollStyle: { ...DEFAULT_CATEGORY_AUTO_SCROLL_STYLE },
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
}

export const DEFAULT_CATEGORY_CONFIG = {
  hGap: 25,
  vGap: 30,
  paddingTop: 5,
  paddingBottom: 5,
  columnLineWidth: 2,
  columnLineColor: 'linear-gradient(180deg, rgb(61,168,255) 0%, rgb(120,87,250) 100%)',
  columnLineSplit: true,
  columnStyle: DEFAULT_CATEGORY_COLUMN_STYLES,
  labelStyle: { ...DEFAULT_CATEGORY_LABEL_STYLE },
  iconStyle: { ...DEFAULT_CATEGORY_ICON_STYLE },
  hoverStyle: DEFAULT_CATEGORY_HOVER_STYLE,
  selectStyle: DEFAULT_CATEGORY_SELECT_STYLE,
  disabledStyle: DEFAULT_CATEGORY_DISABLED_STYLE,
  scrollbarStyle: { ...DEFAULT_CATEGORY_SCROLLBAR_STYLE },
  toolTipEnabled: true,
  toolTipFormatter: '',
  getToolTipFormatter: '',
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  handleEvent: '',
}

export type CategoryConfig = typeof DEFAULT_CATEGORY_CONFIG & Record<string, any>

export function cloneCategoryValue<T>(value: T): T {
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

export function createDefaultCategoryConfig(): CategoryConfig {
  return cloneCategoryValue(DEFAULT_CATEGORY_CONFIG) as CategoryConfig
}

export function createDefaultCategoryData(): CategoryDataNode[] {
  return cloneCategoryValue(DEFAULT_CATEGORY_DATA)
}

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

export function normalizeCategoryColumnStyle(input: unknown): CategoryColumnStyle {
  const raw = isRecord(input) ? input : {}
  const widthRaw = raw.width
  const width = Number.isFinite(Number(widthRaw)) ? Number(widthRaw) : CATEGORY_FALLBACK_COLUMN_STYLE.width
  const alignRaw = String(raw.align ?? CATEGORY_FALLBACK_COLUMN_STYLE.align)
  const vAlignRaw = String(raw.vAlign ?? CATEGORY_FALLBACK_COLUMN_STYLE.vAlign)
  return {
    ...CATEGORY_FALLBACK_COLUMN_STYLE,
    ...raw,
    visible: asBool(raw.visible, CATEGORY_FALLBACK_COLUMN_STYLE.visible),
    selectable: asBool(raw.selectable, CATEGORY_FALLBACK_COLUMN_STYLE.selectable),
    multiple: asBool(raw.multiple, CATEGORY_FALLBACK_COLUMN_STYLE.multiple),
    cancelableWhenSingle: asBool(
      raw.cancelableWhenSingle,
      CATEGORY_FALLBACK_COLUMN_STYLE.cancelableWhenSingle,
    ),
    width,
    align: alignRaw === 'center' || alignRaw === 'right' ? alignRaw : 'left',
    vAlign: vAlignRaw === 'middle' || vAlignRaw === 'bottom' ? vAlignRaw : 'top',
    itemHGap: Math.max(0, Number(raw.itemHGap ?? CATEGORY_FALLBACK_COLUMN_STYLE.itemHGap) || 0),
    itemVGap: Math.max(0, Number(raw.itemVGap ?? CATEGORY_FALLBACK_COLUMN_STYLE.itemVGap) || 0),
    itemBackground: typeof raw.itemBackground === 'string' ? raw.itemBackground : '',
    iconLabelGap: Math.max(0, Number(raw.iconLabelGap ?? CATEGORY_FALLBACK_COLUMN_STYLE.iconLabelGap) || 0),
    itemCornerRadius: Math.max(0, Number(raw.itemCornerRadius ?? CATEGORY_FALLBACK_COLUMN_STYLE.itemCornerRadius) || 0),
    itemBorderWidth: Math.max(0, Number(raw.itemBorderWidth ?? CATEGORY_FALLBACK_COLUMN_STYLE.itemBorderWidth) || 0),
    itemBorderColor: typeof raw.itemBorderColor === 'string' ? raw.itemBorderColor : '',
    itemWidth: Math.max(0, Number(raw.itemWidth ?? CATEGORY_FALLBACK_COLUMN_STYLE.itemWidth) || 0),
    itemHeight: Math.max(0, Number(raw.itemHeight ?? CATEGORY_FALLBACK_COLUMN_STYLE.itemHeight) || 0),
    areaXExtend: Math.max(0, Number(raw.areaXExtend ?? CATEGORY_FALLBACK_COLUMN_STYLE.areaXExtend) || 0),
    areaYExtend: Math.max(0, Number(raw.areaYExtend ?? CATEGORY_FALLBACK_COLUMN_STYLE.areaYExtend) || 0),
  }
}

function normalizeStateStyle(defaults: CategoryStateStyle, input: unknown): CategoryStateStyle {
  const raw = isRecord(input) ? input : {}
  const defaultsColumns = Array.isArray(defaults.column) ? defaults.column : []
  const rawColumns = Array.isArray(raw.column) ? raw.column : defaultsColumns
  const column = rawColumns.map((entry, idx) => {
    const base = isRecord(defaultsColumns[idx]) ? defaultsColumns[idx] : {}
    return { ...base, ...(isRecord(entry) ? entry : {}) }
  })
  return {
    ...defaults,
    ...raw,
    ...(defaults.triggerEvent !== undefined || raw.triggerEvent !== undefined
      ? { triggerEvent: asBool(raw.triggerEvent, Boolean(defaults.triggerEvent)) }
      : {}),
    column,
  }
}

export function resolveCategoryConfig(widgetConfig: Record<string, any> | undefined): CategoryConfig {
  const wc = widgetConfig ?? {}
  const raw = isRecord(wc.categoryConfig) ? wc.categoryConfig : {}
  const config = createDefaultCategoryConfig() as Record<string, any>
  for (const key of Object.keys(raw)) {
    if (key === 'columnStyle') continue
    const value = raw[key]
    if (value === undefined) continue
    const defaults = (DEFAULT_CATEGORY_CONFIG as Record<string, any>)[key]
    if (key === 'labelStyle' || key === 'iconStyle' || key === 'scrollbarStyle') {
      config[key] = { ...cloneCategoryValue(defaults), ...cloneCategoryValue(isRecord(value) ? value : {}) }
    } else if (key === 'hoverStyle' || key === 'selectStyle' || key === 'disabledStyle') {
      config[key] = normalizeStateStyle(defaults as CategoryStateStyle, value)
    } else {
      config[key] = cloneCategoryValue(value)
    }
  }
  const columnsRaw = raw.columnStyle
  config.columnStyle = Array.isArray(columnsRaw)
    ? columnsRaw.map((entry) => normalizeCategoryColumnStyle(entry))
    : cloneCategoryValue(DEFAULT_CATEGORY_COLUMN_STYLES)
  config.labelStyle = { ...DEFAULT_CATEGORY_LABEL_STYLE, ...(isRecord(config.labelStyle) ? config.labelStyle : {}) }
  config.iconStyle = { ...DEFAULT_CATEGORY_ICON_STYLE, ...(isRecord(config.iconStyle) ? config.iconStyle : {}) }
  config.hoverStyle = normalizeStateStyle(DEFAULT_CATEGORY_HOVER_STYLE, config.hoverStyle)
  config.selectStyle = normalizeStateStyle(DEFAULT_CATEGORY_SELECT_STYLE, config.selectStyle)
  config.disabledStyle = normalizeStateStyle(DEFAULT_CATEGORY_DISABLED_STYLE, config.disabledStyle)
  config.scrollbarStyle = {
    ...cloneCategoryValue(DEFAULT_CATEGORY_SCROLLBAR_STYLE),
    ...(isRecord(config.scrollbarStyle) ? config.scrollbarStyle : {}),
  }
  if (isRecord(config.scrollbarStyle)) {
    config.scrollbarStyle.trackStyle = {
      ...DEFAULT_CATEGORY_TRACK_STYLE,
      ...(isRecord(config.scrollbarStyle.trackStyle) ? config.scrollbarStyle.trackStyle : {}),
    }
    config.scrollbarStyle.autoScrollStyle = {
      ...DEFAULT_CATEGORY_AUTO_SCROLL_STYLE,
      ...(isRecord(config.scrollbarStyle.autoScrollStyle) ? config.scrollbarStyle.autoScrollStyle : {}),
    }
  }
  // Legacy flat category config migration
  if (!isRecord(raw) || Object.keys(raw).length === 0) {
    const legacy = wc as Record<string, unknown>
    if (legacy.hGap !== undefined) config.hGap = Number(legacy.hGap) || 0
    if (legacy.vGap !== undefined) config.vGap = Number(legacy.vGap) || 0
    if (legacy.paddingTop !== undefined) config.paddingTop = Number(legacy.paddingTop) || 0
    if (legacy.paddingBottom !== undefined) config.paddingBottom = Number(legacy.paddingBottom) || 0
    if (legacy.columnLineWidth !== undefined) config.columnLineWidth = Number(legacy.columnLineWidth) || 0
    if (legacy.columnLineColor !== undefined) config.columnLineColor = String(legacy.columnLineColor)
    if (legacy.columnLineSplit !== undefined) config.columnLineSplit = Boolean(legacy.columnLineSplit)
    if (legacy.labelColor !== undefined) config.labelStyle.color = String(legacy.labelColor)
    if (legacy.labelFontSize !== undefined) {
      const parts = parseCategoryFont(String(config.labelStyle.font), 14)
      config.labelStyle.font = serializeCategoryFont({ ...parts, fontSize: Number(legacy.labelFontSize) || 14 })
    }
    if (legacy.labelLineHeight !== undefined) config.labelStyle.lineHeight = Number(legacy.labelLineHeight) || 24
    if (legacy.labelVisible !== undefined) config.labelStyle.visible = Boolean(legacy.labelVisible)
    if (legacy.iconVisible !== undefined) config.iconStyle.visible = Boolean(legacy.iconVisible)
    if (legacy.icon !== undefined) config.iconStyle.icon = String(legacy.icon)
    if (legacy.iconWidth !== undefined) config.iconStyle.width = Number(legacy.iconWidth) || 10
    if (legacy.iconHeight !== undefined) config.iconStyle.height = Number(legacy.iconHeight) || 10
    if (legacy.columnWidth !== undefined || legacy.itemBackground !== undefined) {
      const base = config.columnStyle[0] ?? normalizeCategoryColumnStyle({})
      const second = config.columnStyle[1] ?? normalizeCategoryColumnStyle({})
      config.columnStyle = [
        {
          ...base,
          ...(legacy.columnWidth !== undefined ? { width: Number(legacy.columnWidth) || 0 } : {}),
          ...(legacy.columnAlign !== undefined ? { align: String(legacy.columnAlign) } : {}),
          ...(legacy.columnVAlign !== undefined ? { vAlign: String(legacy.columnVAlign) } : {}),
          ...(legacy.iconLabelGap !== undefined ? { iconLabelGap: Number(legacy.iconLabelGap) || 0 } : {}),
        },
        {
          ...second,
          ...(legacy.itemBackground !== undefined ? { itemBackground: String(legacy.itemBackground) } : {}),
          ...(legacy.itemCornerRadius !== undefined ? { itemCornerRadius: Number(legacy.itemCornerRadius) || 0 } : {}),
          ...(legacy.itemBorderWidth !== undefined ? { itemBorderWidth: Number(legacy.itemBorderWidth) || 0 } : {}),
          ...(legacy.itemBorderColor !== undefined ? { itemBorderColor: String(legacy.itemBorderColor) } : {}),
          ...(legacy.itemHGap !== undefined ? { itemHGap: Number(legacy.itemHGap) || 0 } : {}),
          ...(legacy.itemVGap !== undefined ? { itemVGap: Number(legacy.itemVGap) || 0 } : {}),
          ...(legacy.areaXExtend !== undefined ? { areaXExtend: Number(legacy.areaXExtend) || 0 } : {}),
          ...(legacy.areaYExtend !== undefined ? { areaYExtend: Number(legacy.areaYExtend) || 0 } : {}),
          ...(legacy.iconLabelGap !== undefined ? { iconLabelGap: Number(legacy.iconLabelGap) || 0 } : {}),
        },
      ].map((entry) => normalizeCategoryColumnStyle(entry))
    }
    if (legacy.multiple !== undefined) {
      const multiple = Boolean(legacy.multiple)
      config.columnStyle = config.columnStyle.map((entry: CategoryColumnStyle) => ({
        ...entry,
        multiple,
      }))
    }
    if (legacy.cancelableWhenSingle !== undefined) {
      const cancelable = Boolean(legacy.cancelableWhenSingle)
      config.columnStyle = config.columnStyle.map((entry: CategoryColumnStyle) => ({
        ...entry,
        cancelableWhenSingle: cancelable,
      }))
    }
    if (legacy.hoverBgColor !== undefined || legacy.hoverTextColor !== undefined) {
      config.hoverStyle.column = normalizeStateStyle(DEFAULT_CATEGORY_HOVER_STYLE, {
        column: [
          { labelColor: legacy.hoverTextColor ?? DEFAULT_CATEGORY_HOVER_STYLE.column[0]?.labelColor },
          { itemBackground: legacy.hoverBgColor ?? DEFAULT_CATEGORY_HOVER_STYLE.column[1]?.itemBackground },
        ],
      }).column
    }
    if (legacy.focusBgColor !== undefined || legacy.focusTextColor !== undefined) {
      config.selectStyle.column = normalizeStateStyle(DEFAULT_CATEGORY_SELECT_STYLE, {
        column: [
          { labelColor: legacy.focusTextColor ?? DEFAULT_CATEGORY_SELECT_STYLE.column[0]?.labelColor },
          { itemBackground: legacy.focusBgColor ?? DEFAULT_CATEGORY_SELECT_STYLE.column[1]?.itemBackground },
        ],
      }).column
    }
    if (legacy.disabledBgColor !== undefined || legacy.disabledTextColor !== undefined) {
      config.disabledStyle.column = normalizeStateStyle(DEFAULT_CATEGORY_DISABLED_STYLE, {
        column: [
          { labelColor: legacy.disabledTextColor ?? DEFAULT_CATEGORY_DISABLED_STYLE.column[0]?.labelColor },
          { labelColor: legacy.disabledTextColor ?? DEFAULT_CATEGORY_DISABLED_STYLE.column[1]?.labelColor },
        ],
      }).column
    }
  }
  config.hGap = Math.max(0, Number(config.hGap ?? 0) || 0)
  config.vGap = Math.max(0, Number(config.vGap ?? 0) || 0)
  config.paddingTop = Math.max(0, Number(config.paddingTop ?? 0) || 0)
  config.paddingBottom = Math.max(0, Number(config.paddingBottom ?? 0) || 0)
  config.columnLineWidth = Math.max(0, Number(config.columnLineWidth ?? 0) || 0)
  return config as CategoryConfig
}

export function parseCategoryFont(raw: string | undefined, fallbackSize = 14): CategoryFontParts {
  const value = (raw ?? '').trim() || `${fallbackSize}px arial, sans-serif`
  const tokens = value.split(/\s+/)
  let fontSize = fallbackSize
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  let familyStart = -1
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? ''
    const sizeMatch = /^(\d+(?:\.\d+)?)px(?:\/.*)?$/i.exec(token)
    if (sizeMatch) {
      fontSize = Number(sizeMatch[1]) || fallbackSize
      familyStart = i + 1
      break
    }
    const lower = token.toLowerCase()
    if (lower === 'italic' || lower === 'oblique') fontStyle = 'italic'
    else if (/^(bold|normal|[1-9]00)$/i.test(token)) {
      if (lower === 'bold' || Number(lower) >= 600) fontWeight = 'bold'
    }
  }
  const fontFamily =
    familyStart >= 0 && familyStart < tokens.length ? tokens.slice(familyStart).join(' ') : 'arial, sans-serif'
  return { fontSize: Math.max(6, fontSize), fontFamily, fontWeight, fontStyle }
}

export function serializeCategoryFont(parts: CategoryFontParts): string {
  const prefix = [parts.fontStyle === 'italic' ? 'italic' : '', parts.fontWeight === 'bold' ? 'bold' : '']
    .filter(Boolean)
    .join(' ')
  return `${prefix ? `${prefix} ` : ''}${Math.round(parts.fontSize)}px ${parts.fontFamily.trim() || 'arial, sans-serif'}`
}

export function categoryFontStyle(parts: Pick<CategoryFontParts, 'fontWeight' | 'fontStyle'>): string {
  const list = [parts.fontStyle === 'italic' ? 'italic' : '', parts.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean)
  return list.join(' ') || 'normal'
}

function coerceParentId(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (isRecord(value)) {
    if (value.__i !== undefined) return String(value.__i)
    if (value.id !== undefined) return String(value.id)
    if (value.uuid !== undefined) return String(value.uuid)
    if (value.i !== undefined) return String(value.i)
  }
  return undefined
}

function normalizeCategoryNode(entry: unknown, index: number, prefix = 'cat'): CategoryDataNode | null {
  if (typeof entry === 'string' || typeof entry === 'number') {
    const displayName = String(entry).trim()
    if (!displayName) return null
    return { id: `${prefix}_${index}`, displayName }
  }
  if (!isRecord(entry)) return null
  const rec = entry
  const rawId = rec.id ?? rec.uuid ?? rec.i ?? rec.key
  const id = rawId !== undefined && rawId !== null && String(rawId).trim() !== '' ? String(rawId) : `${prefix}_${index}`
  const displayName = String(rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? `data${index + 1}`).trim() || `data${index + 1}`
  const node: CategoryDataNode = {
    ...rec,
    id,
    displayName,
    parentId: coerceParentId(rec.parentId ?? rec.parent),
    tag: rec.tag !== undefined && rec.tag !== null ? String(rec.tag) : undefined,
    icon: typeof rec.icon === 'string' ? rec.icon : undefined,
    childVisible: rec.childVisible === undefined ? undefined : asBool(rec.childVisible, true),
    disabled: rec.disabled === undefined ? undefined : asBool(rec.disabled, false),
  }
  if (isRecord(rec.labelStyle)) node.labelStyle = rec.labelStyle
  if (isRecord(rec.iconStyle)) node.iconStyle = rec.iconStyle
  return node
}

function flattenCategoryNodes(
  rawList: unknown[],
  result: CategoryDataNode[],
  seenIds: Set<string>,
  parentId?: string,
  prefix = 'cat',
): void {
  rawList.forEach((entry, index) => {
    const node = normalizeCategoryNode(entry, result.length + index, prefix)
    if (!node) return
    if (parentId) node.parentId = parentId
    if (seenIds.has(node.id)) {
      let n = 2
      while (seenIds.has(`${node.id}_${n}`)) n++
      node.id = `${node.id}_${n}`
    }
    seenIds.add(node.id)
    result.push(node)
    if (isRecord(entry) && Array.isArray(entry.children)) {
      flattenCategoryNodes(entry.children, result, seenIds, node.id, `${node.id}_child`)
    }
  })
}

export function normalizeCategoryData(input: unknown, fallback?: CategoryDataNode[]): CategoryDataNode[] {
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
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
  }
  if (Array.isArray(raw)) {
    if (raw.length === 0) return []
    const result: CategoryDataNode[] = []
    const seen = new Set<string>()
    flattenCategoryNodes(raw, result, seen)
    if (result.length > 0) {
      const idSet = new Set(result.map((node) => node.id))
      const nameToId = new Map<string, string>()
      for (const node of result) {
        const key = `${node.parentId ?? ''}:${node.displayName}`
        if (!nameToId.has(key)) nameToId.set(key, node.id)
        if (!nameToId.has(node.displayName)) nameToId.set(node.displayName, node.id)
      }
      for (const node of result) {
        if (node.parentId && !idSet.has(node.parentId)) {
          const candidate =
            nameToId.get(node.parentId) ??
            result.find((item) => item.displayName === node.parentId)?.id
          if (candidate && candidate !== node.id) node.parentId = candidate
        }
        if (node.parentId === node.id) node.parentId = undefined
      }
      return result
    }
  }
  if (fallback && fallback.length > 0) return cloneCategoryValue(fallback)
  return createDefaultCategoryData()
}

export interface CategoryDataTreeNode extends CategoryDataNode {
  children: CategoryDataTreeNode[]
}

export function categoryDataToTree(data: CategoryDataNode[]): CategoryDataTreeNode[] {
  const byId = new Map(data.map((item) => [item.id, item]))
  const children = new Map<string, CategoryDataNode[]>()
  const roots: CategoryDataNode[] = []
  for (const item of data) {
    if (item.parentId && byId.has(item.parentId) && item.parentId !== item.id) {
      const list = children.get(item.parentId) ?? []
      list.push(item)
      children.set(item.parentId, list)
    } else {
      roots.push(item)
    }
  }
  const seen = new Set<string>()
  const build = (item: CategoryDataNode): CategoryDataTreeNode => {
    seen.add(item.id)
    const kids = (children.get(item.id) ?? []).filter((child) => !seen.has(child.id))
    return { ...item, children: kids.map(build) }
  }
  const result = roots.filter((item) => !seen.has(item.id)).map(build)
  for (const item of data) {
    if (!seen.has(item.id)) result.push(build(item))
  }
  return result
}

export function categoryDataToItems(data: CategoryDataNode[]): string[] {
  return data.map((item) => item.displayName).filter(Boolean)
}

export function normalizeCategorySelection(value: unknown, data: CategoryDataNode[]): string[] {
  const raw = Array.isArray(value) ? value.map(String) : String(value ?? '').split(/[,，]/)
  const tokens = raw.map((s) => s.trim()).filter(Boolean)
  const ids = new Set(data.map((d) => d.id))
  const result: string[] = []
  for (const token of tokens) {
    if (ids.has(token)) {
      if (!result.includes(token)) result.push(token)
      continue
    }
    const byTag = data.find((d) => d.tag === token)
    if (byTag) {
      if (!result.includes(byTag.id)) result.push(byTag.id)
      continue
    }
    const matches = data.filter((d) => d.displayName === token)
    if (matches.length === 1 && !result.includes(matches[0]!.id)) result.push(matches[0]!.id)
  }
  return result
}
