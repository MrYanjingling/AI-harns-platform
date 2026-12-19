export type SideMenuSpacing = [number, number, number, number]

export interface SideMenuBadge {
  icon?: string
  toolTip?: string
  bodyColor?: string
  rotation?: number
  isVisible?: string
  getBodyColor?: string
  onClick?: string
  onDoubleClick?: string
  [key: string]: unknown
}

export interface SideMenuDataNode {
  id: string
  parentId?: string
  displayName: string
  tag?: string
  toolTip?: string
  permission?: string
  sceneURL?: string
  refDatas?: string[]
  visible?: boolean
  disabled?: boolean
  expand?: boolean
  lazy?: boolean
  loading?: boolean
  icon?: string
  iconBlend?: string
  rowBackground?: string
  rowBackgroundImage?: string
  renderType?: '' | 'separator' | 'title'
  badges?: SideMenuBadge[]
  labelStyle?: Record<string, unknown>
  hoverStyle?: Record<string, unknown>
  selectStyle?: Record<string, unknown>
  disabledStyle?: Record<string, unknown>
  [key: string]: unknown
}

export interface SideMenuFontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export const DEFAULT_SIDE_MENU_DATA: SideMenuDataNode[] = [
  { id: 'parent1', displayName: 'parent1', expand: true, icon: 'node_image' },
  { id: 'children1', parentId: 'parent1', displayName: 'children1' },
  { id: 'children2', parentId: 'parent1', displayName: 'children2', expand: true },
  { id: 'children2_2', parentId: 'children2', displayName: 'children2_2' },
  { id: 'parent2', displayName: 'parent2', disabled: false },
]

export const SIDE_MENU_DEFAULT_LABEL_STYLE = {
  color: 'rgb(99,164,255)',
  font: '14px arial, sans-serif',
  lineHeight: 1.2,
  overflow: 'clip',
  rich: [],
  formatter: '',
  getFormatter: '',
  getColor: '',
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

export const SIDE_MENU_DEFAULT_HOVER_STYLE = {
  labelColor: 'rgb(99,164,255)',
  font: '',
  background: 'rgba(99,164,255,0.30)',
  rowBackgroundImage: '',
  labelShadowColor: '',
  cursor: '',
}

export const SIDE_MENU_DEFAULT_SELECT_STYLE = {
  labelColor: 'rgb(204,231,255)',
  font: '',
  background: 'rgba(0,106,255,0.70)',
  rowBackgroundImage: '',
  labelShadowColor: '',
}

export const SIDE_MENU_DEFAULT_DISABLED_STYLE = {
  labelColor: 'rgba(130,138,161,0.38)',
  font: '',
  background: 'rgba(184,203,255,0.05)',
  rowBackgroundImage: '',
  labelShadowColor: '',
  triggerEvent: false,
  cursor: 'not-allowed',
}

export const SIDE_MENU_DEFAULT_ICON_STYLE = {
  icon: '',
  iconBlend: '',
  width: 10,
  height: 10,
  offsetX: 0,
  offsetY: 0,
  rightGap: 6,
  mask: true,
  getIcon: '',
}

export const SIDE_MENU_DEFAULT_BADGE_STYLE = {
  width: 16,
  height: 16,
  gap: 6,
  color: '',
  rightGap: 10,
  float: false,
  getBadges: '',
}

export const SIDE_MENU_DEFAULT_ROW_LINE_STYLE = {
  width: 0,
  color: 'rgba(0,0,0,0)',
  pattern: [] as number[],
  cap: 'butt',
}

export const SIDE_MENU_DEFAULT_EXPAND_ICON_STYLE = {
  expandIcon: 'drawing.triangle',
  collapseIcon: '',
  loadingIcon: 'drawing.loading',
  rightGap: 6,
  width: 8,
  height: 8,
  offsetX: 0,
  offsetY: 0,
  expandRotation: 0,
  collapseRotation: 3.14159,
  iconColor: '',
  triggerByIcon: false,
}

export const SIDE_MENU_DEFAULT_SEPARATOR_STYLE = {
  width: 0.8,
  color: 'rgba(145,175,255,0.30)',
  pattern: [] as number[],
  cap: 'round',
  padding: [8, 20, 8, 20] as SideMenuSpacing,
}

export const SIDE_MENU_DEFAULT_ROW_DRAG_STYLE = {
  draggingRowOpacity: 0.5,
  dropLineColor: 'rgba(0,106,255,0.70)',
  cursor: 'move',
  rowDraggable: false,
  droppable: true,
  isDraggable: '',
  isDroppable: '',
}

export const SIDE_MENU_DEFAULT_EMPTY_STYLE = {
  label: '',
  image: 'drawing.emptyList',
  width: 130,
  height: 135,
  offsetX: 0,
  offsetY: 0,
}

export const SIDE_MENU_DEFAULT_TITLE_STYLE = {
  color: 'rgb(164,190,222)',
  font: '',
  indent: 0,
  rowHeight: 40,
  background:
    'linear-gradient(180deg, rgba(191,233,255,0.20) 0%, rgba(191,233,255,0.20) 8.26%, rgba(178,219,255,0.12) 90%, rgba(168,200,255,0.10) 100%, rgba(56,64,105,0.20) 100%)',
}

export const SIDE_MENU_DEFAULT_TRACK_STYLE = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

export const SIDE_MENU_DEFAULT_AUTO_SCROLL_STYLE = {
  direction: '',
  step: 1,
  pauseWhenHover: true,
  animationType: 'loop',
  walkDistance: 20,
  pauseDuration: 1000,
}

export const SIDE_MENU_DEFAULT_SCROLLBAR_STYLE = {
  scrollbarColor: 'rgba(23,139,255,0.60)',
  scrollbarGap: 0,
  scrollbarWidth: 4,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  scrollSpeed: 1,
  padding: [0, 0, 0, 0] as SideMenuSpacing,
  trackStyle: SIDE_MENU_DEFAULT_TRACK_STYLE,
  autoScrollStyle: SIDE_MENU_DEFAULT_AUTO_SCROLL_STYLE,
  scrollable: true,
  pannable: true,
  autoHideScrollbar: false,
  momentumScroll: true,
  stopPropagation: false,
  resetWhenClear: true,
}

export const SIDE_MENU_DEFAULT_LOADING_STYLE = {
  image: 'drawing.loading',
  background: 'rgba(28,37,48,0.80)',
  width: 64,
  height: 64,
  offsetX: 0,
  offsetY: 0,
}

export const SIDE_MENU_DEFAULT_TRANSITION = {
  enabled: false,
  duration: 500,
  frames: 0,
  easing: '',
}

export const SIDE_MENU_DEFAULT_BORDER_STYLE = {
  color: '',
  width: 0,
  pattern: [] as number[],
  dashOffset: 0,
  cap: 'butt',
  join: 'round',
  cornerRadius: 0,
}

export const SIDE_MENU_DEFAULT_EMPTY_IMAGE = 'drawing.emptyList'
export const SIDE_MENU_DEFAULT_LOADING_IMAGE = 'drawing.loading'

export const DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES = {
  'box.vAlign': 'middle',
  'box.popupDirection': 'right',
  'box.nextArrowImage': '',
  'box.minHeight': 0,
  'box.maxHeight': 0,
  'box.popupGap': 0,
  'box.borderWidth': 0,
  'box.borderColor': '',
  'box.cornerRadius': 0,
  'box.background': 'rgb(38,40,46)',
  'box.shadow': true,
  'box.shadowColor': 'rgba(0,0,0,0.80)',
  'box.shadowBlur': 6,
  'box.shadowOffsetX': 0,
  'box.shadowOffsetY': 2,
  image: 'ht.drawing.list',
  rowHeight: 36,
  rowBackgroundImage: '',
  rowBackgroundPattern: [] as string[],
  rowPadding: [0, 20, 0, 20] as SideMenuSpacing,
  transition: { ...SIDE_MENU_DEFAULT_TRANSITION },
  labelStyle: {
    ...SIDE_MENU_DEFAULT_LABEL_STYLE,
    color: 'rgb(63,131,255)',
    font: '14px arial, sans-serif',
    align: 'left',
  },
  hoverStyle: {
    ...SIDE_MENU_DEFAULT_HOVER_STYLE,
    labelColor: 'rgb(184,209,255)',
    background: 'rgba(0,128,255,0.20)',
  },
  selectStyle: {
    ...SIDE_MENU_DEFAULT_SELECT_STYLE,
    labelColor: 'rgb(138,200,255)',
    background: 'rgba(0,81,255,0.30)',
  },
  disabledStyle: {
    ...SIDE_MENU_DEFAULT_DISABLED_STYLE,
    labelColor: 'rgb(161,161,161)',
    background: 'rgba(201,201,201,0.20)',
    cursor: 'not-allowed',
  },
  iconStyle: { ...SIDE_MENU_DEFAULT_ICON_STYLE, width: 12, height: 12 },
  badgeStyle: { ...SIDE_MENU_DEFAULT_BADGE_STYLE },
  rowLineStyle: { ...SIDE_MENU_DEFAULT_ROW_LINE_STYLE },
  rowDragStyle: {
    ...SIDE_MENU_DEFAULT_ROW_DRAG_STYLE,
    dropLineColor: 'rgb(63,131,255)',
  },
  borderStyle: { ...SIDE_MENU_DEFAULT_BORDER_STYLE },
  separatorStyle: { ...SIDE_MENU_DEFAULT_SEPARATOR_STYLE },
  titleStyle: { ...SIDE_MENU_DEFAULT_TITLE_STYLE },
  emptyStyle: { ...SIDE_MENU_DEFAULT_EMPTY_STYLE },
  scrollbarStyle: {
    ...SIDE_MENU_DEFAULT_SCROLLBAR_STYLE,
    scrollbarWidth: 6,
  },
  sortFunc: '',
  isDisabled: '',
  isSelectable: '',
  getRowHeight: '',
  drawRowBackground: '',
  drawRow: '',
  handleEvent: '',
}

export const DEFAULT_SIDE_MENU_CONFIG = {
  indent: 14,
  rowHeight: 36,
  rowBackgroundPattern: [] as string[],
  rowBackgroundByLevel: false,
  rowClipRadius: 0,
  rowPadding: [0, 12, 0, 12] as SideMenuSpacing,
  labelStyle: { ...SIDE_MENU_DEFAULT_LABEL_STYLE },
  hoverStyle: { ...SIDE_MENU_DEFAULT_HOVER_STYLE },
  selectStyle: { ...SIDE_MENU_DEFAULT_SELECT_STYLE },
  disabledStyle: { ...SIDE_MENU_DEFAULT_DISABLED_STYLE },
  iconStyle: { ...SIDE_MENU_DEFAULT_ICON_STYLE },
  badgeStyle: { ...SIDE_MENU_DEFAULT_BADGE_STYLE },
  rowLineStyle: { ...SIDE_MENU_DEFAULT_ROW_LINE_STYLE },
  expandIconStyle: { ...SIDE_MENU_DEFAULT_EXPAND_ICON_STYLE },
  separatorStyle: { ...SIDE_MENU_DEFAULT_SEPARATOR_STYLE },
  rowDragStyle: { ...SIDE_MENU_DEFAULT_ROW_DRAG_STYLE },
  emptyStyle: { ...SIDE_MENU_DEFAULT_EMPTY_STYLE },
  titleStyle: { ...SIDE_MENU_DEFAULT_TITLE_STYLE },
  scrollbarStyle: { ...SIDE_MENU_DEFAULT_SCROLLBAR_STYLE },
  collapsed: false,
  syncSize: false,
  popupByDOM: false,
  dropdownProperties: DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES,
  loading: false,
  loadingStyle: { ...SIDE_MENU_DEFAULT_LOADING_STYLE },
  transition: { ...SIDE_MENU_DEFAULT_TRANSITION },
  toolTipEnabled: true,
  toolTipFormatter: '',
  getToolTipFormatter: '',
  toolTipImage: '',
  getToolTipSize: '',
  getToolTipAttr: '',
  sortFunc: '',
  isVisible: '',
  isDisabled: '',
  isSelectable: '',
  isEditable: '',
  getRowHeight: '',
  drawRowBackground: '',
  drawRow: '',
  drawBottomPainter: '',
  drawTopPainter: '',
  handleEvent: '',
}

export type SideMenuConfig = typeof DEFAULT_SIDE_MENU_CONFIG & Record<string, any>

export function cloneSideMenuValue<T>(value: T): T {
  if (value === null || value === undefined) return value
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // fallback below
    }
  }
  return JSON.parse(JSON.stringify(value)) as T
}

export function createDefaultSideMenuConfig(): SideMenuConfig {
  return cloneSideMenuValue(DEFAULT_SIDE_MENU_CONFIG) as SideMenuConfig
}

export function createDefaultSideMenuData(): SideMenuDataNode[] {
  return cloneSideMenuValue(DEFAULT_SIDE_MENU_DATA)
}

function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function mergeObject<T extends Record<string, any>>(defaults: T, input: unknown): T {
  if (!isRecord(input)) return cloneSideMenuValue(defaults)
  const result: Record<string, any> = cloneSideMenuValue(defaults)
  for (const key of Object.keys(input)) {
    const value = input[key]
    if (value === undefined) continue
    if (isRecord(value) && isRecord(result[key])) {
      result[key] = mergeObject(result[key], value)
    } else {
      result[key] = cloneSideMenuValue(value)
    }
  }
  return result as T
}

function normalizeStyleObject<T extends Record<string, any>>(defaults: T, input: unknown): T {
  const merged = mergeObject(defaults, input) as Record<string, any>
  const defaultsRecord = defaults as Record<string, any>
  if (Array.isArray(merged.padding)) {
    merged.padding = normalizeSideMenuSpacing(merged.padding, defaultsRecord.padding)
  }
  if (Array.isArray(merged.rowPadding)) {
    merged.rowPadding = normalizeSideMenuSpacing(merged.rowPadding, defaultsRecord.rowPadding)
  }
  if (merged.trackStyle) merged.trackStyle = mergeObject(SIDE_MENU_DEFAULT_TRACK_STYLE, merged.trackStyle)
  if (merged.autoScrollStyle) {
    merged.autoScrollStyle = mergeObject(SIDE_MENU_DEFAULT_AUTO_SCROLL_STYLE, merged.autoScrollStyle)
  }
  return merged as T
}

export function normalizeSideMenuSpacing(
  value: unknown,
  fallback: SideMenuSpacing = [0, 0, 0, 0],
): SideMenuSpacing {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return [value, value, value, value]
  }
  if (Array.isArray(value)) {
    const nums = value.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
    if (nums.length === 1) return [nums[0]!, nums[0]!, nums[0]!, nums[0]!]
    if (nums.length === 2) return [nums[0]!, nums[1]!, nums[0]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    if (nums.length >= 4) return [nums[0]!, nums[1]!, nums[2]!, nums[3]!]
  }
  return [...fallback] as SideMenuSpacing
}

export function parseSideMenuFont(raw: string | undefined, fallbackSize = 14): SideMenuFontParts {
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

export function serializeSideMenuFont(parts: SideMenuFontParts): string {
  const prefix = [parts.fontStyle === 'italic' ? 'italic' : '', parts.fontWeight === 'bold' ? 'bold' : '']
    .filter(Boolean)
    .join(' ')
  return `${prefix ? `${prefix} ` : ''}${Math.round(parts.fontSize)}px ${parts.fontFamily.trim() || 'arial, sans-serif'}`
}

export function sideMenuFontStyle(parts: Pick<SideMenuFontParts, 'fontWeight' | 'fontStyle'>): string {
  const list = [parts.fontStyle === 'italic' ? 'italic' : '', parts.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean)
  return list.join(' ') || 'normal'
}

function normalizeBadgeList(raw: unknown): SideMenuBadge[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((entry) => isRecord(entry))
    .map((entry) => {
      const rec = entry as Record<string, unknown>
      return {
        ...rec,
        icon: typeof rec.icon === 'string' ? rec.icon : undefined,
        toolTip: typeof rec.toolTip === 'string' ? rec.toolTip : undefined,
        bodyColor: typeof rec.bodyColor === 'string' ? rec.bodyColor : undefined,
        rotation: typeof rec.rotation === 'number' ? rec.rotation : undefined,
      }
    })
}

function asBool(value: unknown, fallback: boolean | undefined): boolean | undefined {
  if (value === undefined || value === null) return fallback
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    return true
  }
  return Boolean(value)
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

function normalizeNode(entry: unknown, index: number, prefix = 'sm'): SideMenuDataNode | null {
  if (typeof entry === 'string' || typeof entry === 'number') {
    const displayName = String(entry).trim()
    if (!displayName) return null
    return { id: `${prefix}_${index}`, displayName }
  }
  if (!isRecord(entry)) return null
  const rec = entry as Record<string, unknown>
  const rawId = rec.id ?? rec.uuid ?? rec.i ?? rec.key
  const id = rawId !== undefined && rawId !== null && String(rawId).trim() !== '' ? String(rawId) : `${prefix}_${index}`
  const displayName = String(
    rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? `data${index + 1}`,
  ).trim() || `data${index + 1}`
  const renderTypeRaw = String(rec.renderType ?? '').trim()
  const renderType =
    renderTypeRaw === 'separator' || renderTypeRaw === 'title' ? (renderTypeRaw as 'separator' | 'title') : ''
  const node: SideMenuDataNode = {
    ...rec,
    id,
    displayName,
    parentId: coerceParentId(rec.parentId ?? rec.parent),
    tag: rec.tag !== undefined && rec.tag !== null ? String(rec.tag) : undefined,
    toolTip: rec.toolTip !== undefined && rec.toolTip !== null ? String(rec.toolTip) : undefined,
    visible: asBool(rec.visible, undefined),
    disabled: asBool(rec.disabled, undefined),
    expand: asBool(rec.expand, undefined),
    lazy: asBool(rec.lazy, undefined),
    loading: asBool(rec.loading, undefined),
    icon: typeof rec.icon === 'string' ? rec.icon : undefined,
    iconBlend: typeof rec.iconBlend === 'string' ? rec.iconBlend : undefined,
    rowBackground: typeof rec.rowBackground === 'string' ? rec.rowBackground : undefined,
    rowBackgroundImage: typeof rec.rowBackgroundImage === 'string' ? rec.rowBackgroundImage : undefined,
    renderType,
    permission: rec.permission !== undefined && rec.permission !== null ? String(rec.permission) : undefined,
    sceneURL: rec.sceneURL !== undefined && rec.sceneURL !== null ? String(rec.sceneURL) : undefined,
    refDatas: Array.isArray(rec.refDatas)
      ? rec.refDatas.map((item) => String(item ?? '').trim()).filter(Boolean)
      : typeof rec.refDatas === 'string' && rec.refDatas.trim()
        ? [rec.refDatas.trim()]
        : undefined,
    badges: normalizeBadgeList(rec.badges),
  }
  if (isRecord(rec.labelStyle)) node.labelStyle = rec.labelStyle
  if (isRecord(rec.hoverStyle)) node.hoverStyle = rec.hoverStyle
  if (isRecord(rec.selectStyle)) node.selectStyle = rec.selectStyle
  if (isRecord(rec.disabledStyle)) node.disabledStyle = rec.disabledStyle
  return node
}

function flattenNodes(
  rawList: unknown[],
  result: SideMenuDataNode[],
  seenIds: Set<string>,
  parentId?: string,
  prefix = 'sm',
): void {
  rawList.forEach((entry, index) => {
    const node = normalizeNode(entry, result.length + index, prefix)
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
      flattenNodes(entry.children, result, seenIds, node.id, `${node.id}_child`)
      if (node.expand === undefined) node.expand = true
    }
  })
}

function parseLegacyItems(items: string[]): SideMenuDataNode[] {
  const result: SideMenuDataNode[] = []
  const seen = new Set<string>()
  items.forEach((raw, idx) => {
    const text = String(raw ?? '').trim()
    if (!text) return
    const sep = text.indexOf('|')
    if (sep >= 0) {
      const label = text.slice(0, sep).trim() || `menu${idx + 1}`
      const children = text
        .slice(sep + 1)
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean)
      const parentId = `legacy_${idx}_${label}`
      const node: SideMenuDataNode = { id: parentId, displayName: label, expand: true }
      if (!seen.has(parentId)) {
        seen.add(parentId)
        result.push(node)
      }
      children.forEach((child, cidx) => {
        const childId = `${parentId}_${cidx}`
        if (!seen.has(childId)) {
          seen.add(childId)
          result.push({ id: childId, parentId, displayName: child })
        }
      })
    } else if (!seen.has(`legacy_${idx}_${text}`)) {
      const id = `legacy_${idx}_${text}`
      seen.add(id)
      result.push({ id, displayName: text })
    }
  })
  return result
}

export function normalizeSideMenuData(input: unknown, fallback?: SideMenuDataNode[]): SideMenuDataNode[] {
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
    const allStrings = raw.every((v) => typeof v === 'string')
    if (allStrings && raw.some((v) => String(v).includes('|'))) {
      const legacy = parseLegacyItems(raw as string[])
      if (legacy.length > 0) return legacy
    }
    const result: SideMenuDataNode[] = []
    const seen = new Set<string>()
    if (raw.length === 0) return []
    flattenNodes(raw, result, seen)
    if (result.length > 0) {
      // Resolve parent references that point to displayName instead of id.
      const idSet = new Set(result.map((node) => node.id))
      const nameToId = new Map<string, string>()
      for (const node of result) {
        if (!nameToId.has(node.displayName)) nameToId.set(node.displayName, node.id)
      }
      for (const node of result) {
        if (node.parentId && !idSet.has(node.parentId)) {
          const mapped = nameToId.get(node.parentId)
          if (mapped && mapped !== node.id) node.parentId = mapped
        }
        if (node.parentId === node.id) node.parentId = undefined
      }
      return result
    }
  }
  if (fallback && fallback.length > 0) return cloneSideMenuValue(fallback)
  return createDefaultSideMenuData()
}

export interface SideMenuTreeNode extends SideMenuDataNode {
  children: SideMenuTreeNode[]
}

export function sideMenuDataToTree(data: SideMenuDataNode[]): SideMenuTreeNode[] {
  const map = new Map<string, SideMenuTreeNode>()
  for (const node of data) {
    map.set(node.id, { ...node, children: [] })
  }
  const roots: SideMenuTreeNode[] = []
  for (const node of data) {
    const treeNode = map.get(node.id)!
    if (node.parentId && map.has(node.parentId) && node.parentId !== node.id) {
      map.get(node.parentId)!.children.push(treeNode)
    } else {
      roots.push(treeNode)
    }
  }
  return roots
}

export function sideMenuDataToItems(data: SideMenuDataNode[]): string[] {
  return data.map((item) => item.displayName).filter(Boolean)
}

export function resolveSideMenuConfig(widgetConfig: Record<string, any> | undefined): SideMenuConfig {
  const wc = widgetConfig ?? {}
  const raw = isRecord(wc.sideMenuConfig) ? wc.sideMenuConfig : {}
  const config = createDefaultSideMenuConfig() as Record<string, any>
  for (const key of Object.keys(raw)) {
    if (key === 'dropdownProperties') continue
    const value = raw[key]
    if (value === undefined) continue
    const defaults = (DEFAULT_SIDE_MENU_CONFIG as Record<string, any>)[key]
    if (isRecord(defaults) && isRecord(value)) {
      config[key] = normalizeStyleObject(defaults, value)
    } else if (Array.isArray(defaults) && key.endsWith('Padding')) {
      config[key] = normalizeSideMenuSpacing(value, defaults as SideMenuSpacing)
    } else if (key === 'rowBackgroundPattern' || key === 'rowBackgroundPatternList') {
      config[key] = Array.isArray(value) ? value : config[key]
    } else {
      config[key] = cloneSideMenuValue(value)
    }
  }
  // normalize known nested objects even when defaults were used
  for (const key of Object.keys(DEFAULT_SIDE_MENU_CONFIG)) {
    if (key === 'dropdownProperties') continue
    const defaults = (DEFAULT_SIDE_MENU_CONFIG as Record<string, any>)[key]
    if (isRecord(defaults) && isRecord(config[key])) {
      config[key] = normalizeStyleObject(defaults, config[key])
    }
  }
  config.rowPadding = normalizeSideMenuSpacing(config.rowPadding, [0, 12, 0, 12])
  config.dropdownProperties = normalizeDropdownProperties(raw.dropdownProperties)
  // legacy flat property migration
  if (!isRecord(raw) || Object.keys(raw).length === 0) {
    const legacy = wc as Record<string, any>
    if (legacy.rowHeight !== undefined) config.rowHeight = Number(legacy.rowHeight) || config.rowHeight
    if (legacy.indent !== undefined) config.indent = Number(legacy.indent) || config.indent
    if (legacy.rowClipRadius !== undefined) config.rowClipRadius = Number(legacy.rowClipRadius) || 0
    if (legacy.rowPadding !== undefined) config.rowPadding = normalizeSideMenuSpacing(legacy.rowPadding, config.rowPadding)
    if (legacy.collapsed !== undefined) config.collapsed = Boolean(legacy.collapsed)
    if (legacy.labelColor !== undefined) config.labelStyle.color = String(legacy.labelColor)
    if (legacy.labelFontSize !== undefined || legacy.labelFontFamily !== undefined) {
      const parts = parseSideMenuFont(config.labelStyle.font, Number(legacy.labelFontSize ?? 14) || 14)
      if (legacy.labelFontFamily) parts.fontFamily = String(legacy.labelFontFamily)
      if (legacy.labelFontSize) parts.fontSize = Number(legacy.labelFontSize) || 14
      config.labelStyle.font = serializeSideMenuFont(parts)
    }
    if (legacy.hoverBgColor !== undefined) config.hoverStyle.background = String(legacy.hoverBgColor)
    if (legacy.hoverTextColor !== undefined) config.hoverStyle.labelColor = String(legacy.hoverTextColor)
    if (legacy.focusBgColor !== undefined) config.selectStyle.background = String(legacy.focusBgColor)
    if (legacy.focusTextColor !== undefined) config.selectStyle.labelColor = String(legacy.focusTextColor)
    if (legacy.disabledBgColor !== undefined) config.disabledStyle.background = String(legacy.disabledBgColor)
    if (legacy.disabledTextColor !== undefined) config.disabledStyle.labelColor = String(legacy.disabledTextColor)
    if (legacy.expandIcon !== undefined) config.expandIconStyle.expandIcon = String(legacy.expandIcon)
    if (legacy.collapseIcon !== undefined) config.expandIconStyle.collapseIcon = String(legacy.collapseIcon)
    if (legacy.loadingIcon !== undefined) config.expandIconStyle.loadingIcon = String(legacy.loadingIcon)
    if (legacy.expandIconWidth !== undefined) config.expandIconStyle.width = Number(legacy.expandIconWidth) || 8
    if (legacy.expandIconHeight !== undefined) config.expandIconStyle.height = Number(legacy.expandIconHeight) || 8
    if (legacy.expandIconRightGap !== undefined) {
      config.expandIconStyle.rightGap = Number(legacy.expandIconRightGap) || 6
    }
    if (legacy.expandIconOffsetX !== undefined) config.expandIconStyle.offsetX = Number(legacy.expandIconOffsetX) || 0
    if (legacy.expandIconOffsetY !== undefined) config.expandIconStyle.offsetY = Number(legacy.expandIconOffsetY) || 0
    if (legacy.expandRotation !== undefined) config.expandIconStyle.expandRotation = Number(legacy.expandRotation) || 0
    if (legacy.collapseRotation !== undefined) {
      config.expandIconStyle.collapseRotation = Number(legacy.collapseRotation) || 3.14159
    }
    if (legacy.expandTriggerByIcon !== undefined) config.expandIconStyle.triggerByIcon = Boolean(legacy.expandTriggerByIcon)
    if (legacy.separatorWidth !== undefined) config.separatorStyle.width = Number(legacy.separatorWidth) || 0
    if (legacy.separatorColor !== undefined) config.separatorStyle.color = String(legacy.separatorColor)
    if (legacy.toolTipFormatter !== undefined) config.toolTipFormatter = String(legacy.toolTipFormatter)
    if (legacy.loading !== undefined) config.loading = Boolean(legacy.loading)
  }
  // Keep old keys used by other generic code in sync.
  ;(config as Record<string, any>).__legacyCollapsed = config.collapsed
  return config as SideMenuConfig
}

function normalizeDropdownProperties(input: unknown): Record<string, any> {
  const defaults = DEFAULT_SIDE_MENU_DROPDOWN_PROPERTIES as Record<string, any>
  const raw = isRecord(input) ? input : {}
  const result: Record<string, any> = { ...cloneSideMenuValue(defaults) }
  for (const key of Object.keys(raw)) {
    const value = raw[key]
    if (value === undefined) continue
    if (isRecord(defaults[key]) && isRecord(value)) {
      result[key] = normalizeStyleObject(defaults[key], value)
    } else {
      result[key] = cloneSideMenuValue(value)
    }
  }
  for (const key of ['labelStyle', 'hoverStyle', 'selectStyle', 'disabledStyle', 'iconStyle', 'badgeStyle', 'rowLineStyle', 'rowDragStyle', 'borderStyle', 'separatorStyle', 'titleStyle', 'emptyStyle', 'scrollbarStyle', 'transition']) {
    result[key] = normalizeStyleObject(defaults[key], result[key])
  }
  result.rowPadding = normalizeSideMenuSpacing(result.rowPadding, [0, 20, 0, 20])
  result.scrollbarStyle = normalizeStyleObject(defaults.scrollbarStyle, result.scrollbarStyle)
  return result
}
