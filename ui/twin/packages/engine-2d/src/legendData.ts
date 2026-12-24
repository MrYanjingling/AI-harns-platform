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

export function parseLegendBindingPayload(raw: unknown): {
  items?: unknown
  selectedOption?: string
} | null {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    } else {
      return { items: trimmed }
    }
  }
  if (Array.isArray(value)) return { items: value }
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>
  const itemsRaw = obj.items ?? obj.dataModel ?? obj.data ?? obj.datas ?? obj.legendData
  const selectedRaw = obj.selectedOption ?? obj.selected ?? obj.value
  let selectedOption: string | undefined
  if (typeof selectedRaw === 'string') selectedOption = selectedRaw
  else if (Array.isArray(selectedRaw)) selectedOption = selectedRaw.map((v) => String(v ?? '')).filter(Boolean).join(',')
  if (itemsRaw === undefined && selectedOption === undefined) return null
  return {
    ...(itemsRaw !== undefined ? { items: itemsRaw } : {}),
    ...(selectedOption !== undefined ? { selectedOption } : {}),
  }
}

const LEGEND_BINDING_DATA_KEYS = new Set(['displayName', 'name', 'label', 'title', 'icon'])

export function mergeLegendBindingData(rawItems: unknown, staticItems: LegendDataNode[] = []): LegendDataNode[] {
  let value = rawItems
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return []
      }
    } else {
      value = trimmed.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean)
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    value = obj.items ?? obj.dataModel ?? obj.data ?? obj.datas ?? obj.legendData
  }
  if (!Array.isArray(value)) return []
  const existing = Array.isArray(staticItems) ? staticItems : []
  const template = existing[0]
  const used = new Set<number>()
  let fallbackCursor = 0
  const identityKeys = ['displayName', 'name', 'label', 'title'] as const
  const findStatic = (rec: Record<string, unknown> | null, text: string): number => {
    if (rec) {
      for (const key of identityKeys) {
        const candidate = rec[key]
        if (candidate === undefined || candidate === null || candidate === '') continue
        const found = existing.findIndex((item, idx) => {
          if (used.has(idx)) return false
          const raw = item as unknown as Record<string, unknown>
          return String(raw[key] ?? item.displayName ?? '') === String(candidate)
        })
        if (found >= 0) return found
      }
    } else if (text) {
      const found = existing.findIndex((item, idx) => !used.has(idx) && (item.displayName === text || String(item.name ?? '') === text))
      if (found >= 0) return found
    }
    for (let idx = fallbackCursor; idx < existing.length; idx += 1) {
      if (!used.has(idx)) {
        fallbackCursor = idx + 1
        return idx
      }
    }
    return -1
  }
  return value.map((entry, index) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : null
    const text = typeof entry === 'string' || typeof entry === 'number' ? String(entry) : ''
    const matchIndex = findStatic(rec, text)
    const matched = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    const out: LegendDataNode = matched ? { ...matched } : { displayName: '' }
    if (!matched && template) {
      for (const [key, item] of Object.entries(template as Record<string, unknown>)) {
        if (LEGEND_BINDING_DATA_KEYS.has(key)) continue
        if (item && typeof item === 'object') out[key] = Array.isArray(item) ? item.map((v) => (v && typeof v === 'object' ? { ...(v as Record<string, unknown>) } : v)) : { ...(item as Record<string, unknown>) }
        else out[key] = item
      }
    }
    if (rec) {
      const displayRaw = rec.displayName ?? rec.label ?? rec.title ?? rec.name
      if (displayRaw !== undefined) out.displayName = displayRaw === null ? '' : String(displayRaw)
      if (rec.icon !== undefined) {
        const icon = rec.icon === null ? '' : String(rec.icon).trim()
        if (icon) out.icon = icon
        else delete out.icon
      }
      if (rec.name !== undefined && displayRaw === undefined) out.displayName = rec.name === null ? '' : String(rec.name)
    } else if (text) {
      out.displayName = text
    }
    if (!out.displayName) out.displayName = `图例${index + 1}`
    return out
  })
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
