export interface TopMenuDataNode {
  displayName: string
  tag?: string
  icon?: string
  visible?: boolean
  disabled?: boolean
  sceneURL?: string
  permission?: string
  refDatas?: string[]
  itemStyle?: Record<string, any>
  iconStyle?: Record<string, any>
  labelStyle?: Record<string, any>
  badgeStyle?: Record<string, any>
  dropDownIconStyle?: Record<string, any>
  children?: TopMenuDataNode[]
  [key: string]: unknown
}

export interface TopMenuTreeNode extends TopMenuDataNode {
  children: TopMenuDataNode[]
}

export const DEFAULT_TOP_MENU_ITEM_STYLE = {
  width: 0,
  height: 28,
  leftGap: 20,
  rightGap: 20,
  cornerRadius: 4,
  background: '',
  backgroundImage: '',
  draw: '',
}

export const DEFAULT_TOP_MENU_ICON_STYLE = {
  icon: '',
  width: 10,
  height: 10,
  blendColor: '',
}

export const DEFAULT_TOP_MENU_LABEL_STYLE = {
  visible: true,
  font: '14px arial, sans-serif',
  color: 'rgba(163,215,255,0.6)',
  lineHeight: 0,
}

export const DEFAULT_TOP_MENU_BADGE_STYLE = {
  icon: '',
  width: 10,
  height: 10,
}

export const DEFAULT_TOP_MENU_DROPDOWN_ICON_STYLE = {
  visible: true,
  icon: 'drawing.triangle',
  blendColor: '',
  width: 10,
  height: 10,
  leftGap: 8,
}

export const DEFAULT_TOP_MENU_DATA: TopMenuDataNode[] = [
  {
    displayName: 'Menu1',
    children: [
      { displayName: 'Menu1_0' },
      { displayName: 'Menu1_1' },
      { displayName: 'Menu1_2' },
    ],
  },
  { displayName: 'Menu2' },
  {
    displayName: 'Menu3',
    children: [
      { displayName: 'Menu3_0' },
      { displayName: 'Menu3_1' },
    ],
  },
]

export function cloneTopMenuData<T>(value: T): T {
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

export function createDefaultTopMenuData(): TopMenuDataNode[] {
  return cloneTopMenuData(DEFAULT_TOP_MENU_DATA)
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

function normalizeMenuNode(entry: unknown, index: number): TopMenuDataNode | null {
  if (typeof entry === 'string' || typeof entry === 'number') {
    const raw = String(entry).trim()
    if (!raw) return null
    if (raw.startsWith('{') && raw.endsWith('}')) {
      try {
        return normalizeMenuNode(JSON.parse(raw), index)
      } catch {
        // fall through to legacy delimiter
      }
    }
    const sep = raw.indexOf('|')
    if (sep >= 0) {
      const displayName = raw.slice(0, sep).trim() || `Menu${index + 1}`
      const children = raw
        .slice(sep + 1)
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ displayName: name }))
      return { displayName, children }
    }
    return { displayName: raw }
  }
  if (!isRecord(entry)) return null
  const rawName = entry.displayName ?? entry.name ?? entry.label ?? entry.title
  const displayName = rawName === undefined || rawName === null ? `Menu${index + 1}` : String(rawName)
  const node: TopMenuDataNode = {
    ...entry,
    displayName,
  }
  if (entry.tag !== undefined && entry.tag !== null) node.tag = String(entry.tag)
  if (entry.icon !== undefined && entry.icon !== null) node.icon = String(entry.icon)
  if (entry.sceneURL !== undefined && entry.sceneURL !== null) node.sceneURL = String(entry.sceneURL)
  if (entry.permission !== undefined && entry.permission !== null) node.permission = String(entry.permission)
  if (Array.isArray(entry.refDatas)) {
    const refs = entry.refDatas.map((item) => String(item ?? '').trim()).filter(Boolean)
    if (refs.length > 0) node.refDatas = refs
    else delete node.refDatas
  } else if (typeof entry.refDatas === 'string' && entry.refDatas.trim()) {
    node.refDatas = [entry.refDatas.trim()]
  } else if (entry.refDatas !== undefined) {
    delete node.refDatas
  }
  if (entry.visible !== undefined) node.visible = asBool(entry.visible, true)
  if (entry.disabled !== undefined) node.disabled = asBool(entry.disabled, false)
  if (isRecord(entry.itemStyle)) node.itemStyle = { ...entry.itemStyle }
  if (isRecord(entry.iconStyle)) node.iconStyle = { ...entry.iconStyle }
  if (isRecord(entry.labelStyle)) node.labelStyle = { ...entry.labelStyle }
  if (isRecord(entry.badgeStyle)) node.badgeStyle = { ...entry.badgeStyle }
  if (isRecord(entry.dropDownIconStyle)) node.dropDownIconStyle = { ...entry.dropDownIconStyle }
  const childrenRaw = Array.isArray(entry.children)
    ? entry.children
    : Array.isArray(entry.dataModel)
      ? entry.dataModel
      : []
  const children = childrenRaw
    .map((child, idx) => normalizeMenuNode(child, idx))
    .filter((child): child is TopMenuDataNode => Boolean(child))
  if (children.length > 0) node.children = children
  else delete node.children
  return node
}

export function normalizeTopMenuData(input: unknown, fallback?: TopMenuDataNode[]): TopMenuDataNode[] {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        raw = null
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
    else if (Array.isArray(obj.children)) raw = [obj]
  }
  if (Array.isArray(raw)) {
    const result = raw
      .map((entry, idx) => normalizeMenuNode(entry, idx))
      .filter((node): node is TopMenuDataNode => Boolean(node))
    return result
  }
  if (fallback) return cloneTopMenuData(fallback)
  return createDefaultTopMenuData()
}

export function topMenuDataToTree(nodes: TopMenuDataNode[]): TopMenuTreeNode[] {
  return nodes.map((node) => ({
    ...node,
    children: Array.isArray(node.children) ? topMenuDataToTree(node.children) : [],
  }))
}

export function topMenuDataToFlatLabels(nodes: TopMenuDataNode[]): string[] {
  const labels: string[] = []
  const walk = (list: TopMenuDataNode[]) => {
    for (const node of list) {
      if (node.displayName) labels.push(node.displayName)
      if (Array.isArray(node.children) && node.children.length > 0) walk(node.children)
    }
  }
  walk(nodes)
  return labels
}

export function findTopMenuNodeByDisplayName(
  nodes: TopMenuDataNode[],
  displayName: string,
): TopMenuDataNode | undefined {
  for (const node of nodes) {
    if (node.displayName === displayName) return node
    if (node.children) {
      const found = findTopMenuNodeByDisplayName(node.children, displayName)
      if (found) return found
    }
  }
  return undefined
}

export interface TopMenuTreePathStep {
  index?: number
  key?: string
}

export function parseTopMenuTreePath(property: string): TopMenuTreePathStep[] | null {
  const m = /^(?:topMenuData|dataModel)((?:\.[A-Za-z0-9_]+|\[\d+\])+)$/.exec(property)
  if (!m) return null
  const steps: TopMenuTreePathStep[] = []
  const re = /\.([A-Za-z0-9_]+)|\[(\d+)\]/g
  let match: RegExpExecArray | null
  while ((match = re.exec(m[1]!))) {
    if (match[2] !== undefined) steps.push({ index: Number(match[2]) })
    else if (match[1] !== undefined) steps.push({ key: match[1] })
  }
  return steps.length > 0 ? steps : null
}
