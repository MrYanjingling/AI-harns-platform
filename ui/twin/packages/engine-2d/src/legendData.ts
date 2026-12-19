export interface LegendDataNode {
  displayName: string
  icon?: string
  [key: string]: unknown
}

export const DEFAULT_LEGEND_DATA: LegendDataNode[] = [
  { displayName: '正常' },
  { displayName: '预警' },
  { displayName: '告警' },
  { displayName: '离线' },
]

export function cloneLegendData<T>(value: T): T {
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

export function createDefaultLegendData(): LegendDataNode[] {
  return cloneLegendData(DEFAULT_LEGEND_DATA)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
}

function normalizeLegendEntry(entry: unknown, index: number): LegendDataNode | null {
  if (typeof entry === 'string' || typeof entry === 'number') {
    const raw = String(entry).trim()
    if (!raw) return null
    if (raw.startsWith('{') && raw.endsWith('}')) {
      try {
        return normalizeLegendEntry(JSON.parse(raw), index)
      } catch {
        // fall through to plain label
      }
    }
    return { displayName: raw }
  }
  const rec = asRecord(entry)
  if (!rec) return null
  const rawName = rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? rec.content
  const displayName = rawName === undefined || rawName === null ? `图例${index + 1}` : String(rawName)
  const node: LegendDataNode = { ...rec, displayName }
  if (rec.icon !== undefined && rec.icon !== null) {
    const icon = String(rec.icon).trim()
    if (icon) node.icon = icon
    else delete node.icon
  }
  return node
}

export function normalizeLegendData(input: unknown, fallback: LegendDataNode[] = []): LegendDataNode[] {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) raw = null
    else if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        raw = null
      }
    } else {
      raw = trimmed.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean)
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (Array.isArray(obj.items)) raw = obj.items
    else if (Array.isArray(obj.dataModel)) raw = obj.dataModel
    else if (Array.isArray(obj.data)) raw = obj.data
    else if (Array.isArray(obj.datas)) raw = obj.datas
    else if (obj.displayName !== undefined || obj.name !== undefined || obj.label !== undefined || obj.title !== undefined) raw = [obj]
    else raw = null
  }
  if (!Array.isArray(raw)) return cloneLegendData(fallback)
  const data = raw
    .map((entry, idx) => normalizeLegendEntry(entry, idx))
    .filter((entry): entry is LegendDataNode => Boolean(entry))
  return data.length > 0 ? data : cloneLegendData(fallback)
}

export function legendDataToItems(data: LegendDataNode[]): string[] {
  return data.map((item) => item.displayName)
}

export function resolveLegendData(widgetConfig: Record<string, unknown> | undefined): LegendDataNode[] {
  const wc = widgetConfig ?? {}
  const fromData = normalizeLegendData(wc.legendData, [])
  const fromItems = normalizeLegendData(wc.items, [])
  if (fromItems.length > 0) {
    return fromItems.map((item, idx) => {
      const base = fromData[idx]
      return base ? { ...base, displayName: item.displayName } : item
    })
  }
  if (fromData.length > 0) return fromData
  return createDefaultLegendData()
}
