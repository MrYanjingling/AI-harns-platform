export type SeriesBindingRecord = Record<string, unknown>

export const CATEGORY_SERIES_CHART_TYPES = new Set<string>([
  'chart-line',
  'chart-area',
  'chart-stacked-area',
  'chart-bar',
  'chart-stacked-column',
  'chart-hbar',
  'chart-stacked-hbar',
  'chart-percent-hbar',
  'chart-percent-column',
  'chart-histogram',
  'chart-dot',
  'chart-bubble',
  'chart-candlestick',
  'chart-boxplot',
  'chart-butterfly',
])

const SERIES_IDENTITY_KEYS = ['id', 'tag', 'name', 'displayName', 'label', 'title', 'key'] as const
const SERIES_DATA_COPY_SKIP_KEYS = new Set([
  'id',
  'tag',
  'name',
  'displayName',
  'label',
  'title',
  'key',
  'data',
  'value',
  'children',
])

export function isCategorySeriesChartType(type: string): boolean {
  return CATEGORY_SERIES_CHART_TYPES.has(type)
}

export function isStructuredSeriesChartType(type: string): boolean {
  return type === 'chart-candlestick' || type === 'chart-boxplot'
}

function isRecord(value: unknown): value is SeriesBindingRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function toCategorySeriesDataNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function toCategorySeriesCellValue(
  v: unknown,
  structured: boolean,
): number | Array<number | null> | null {
  if (!structured) return toCategorySeriesDataNumber(v)
  let value = v
  if (typeof value === 'string' && value.trim().startsWith('[')) {
    try {
      value = JSON.parse(value)
    } catch {
      value = v
    }
  }
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (item === null || item === undefined || item === '') return null
      const n = Number(item)
      return Number.isFinite(n) ? n : null
    })
  }
  return toCategorySeriesDataNumber(value)
}

export function normalizeCategorySeriesData(
  value: unknown,
  structured: boolean,
): unknown[] {
  if (!Array.isArray(value)) return []
  return value.map((entry) => toCategorySeriesCellValue(entry, structured))
}

function applyCategorySeriesDataFields(
  out: SeriesBindingRecord,
  raw: SeriesBindingRecord | null,
  structured: boolean,
  allowData: boolean,
  dataValue?: unknown,
): void {
  if (!raw) {
    if (allowData) out.data = normalizeCategorySeriesData(dataValue, structured)
    return
  }
  if (Object.prototype.hasOwnProperty.call(raw, 'id')) out.id = raw.id === null || raw.id === undefined ? '' : String(raw.id)
  if (Object.prototype.hasOwnProperty.call(raw, 'tag')) out.tag = raw.tag === null || raw.tag === undefined ? '' : String(raw.tag)
  if (Object.prototype.hasOwnProperty.call(raw, 'name')) out.name = raw.name === null || raw.name === undefined ? '' : String(raw.name)
  if (Object.prototype.hasOwnProperty.call(raw, 'displayName')) {
    out.displayName = raw.displayName === null || raw.displayName === undefined ? '' : String(raw.displayName)
  } else if (Object.prototype.hasOwnProperty.call(raw, 'label')) {
    out.displayName = raw.label === null || raw.label === undefined ? '' : String(raw.label)
  } else if (Object.prototype.hasOwnProperty.call(raw, 'title')) {
    out.displayName = raw.title === null || raw.title === undefined ? '' : String(raw.title)
  }
  const rawSeriesType = raw.seriesType ?? raw.type
  if (rawSeriesType !== undefined && rawSeriesType !== null && rawSeriesType !== '') {
    const value = String(rawSeriesType)
    const internal = value === 'percentageBar' ? 'percentBar' : value
    out.seriesType = internal
    out.type = internal === 'percentBar' ? 'percentageBar' : internal
  }
  if (Object.prototype.hasOwnProperty.call(raw, 'data')) {
    out.data = normalizeCategorySeriesData(raw.data, structured)
  }
}

export function mergeBoundSeriesCollection(
  raw: unknown,
  chartType: string,
  staticSeries: unknown,
  structured = isStructuredSeriesChartType(chartType),
): SeriesBindingRecord[] | null {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    }
  }
  // Allow binding a single series object like {"name":"value","type":"line","data":[...]}
  if (isRecord(value) && (Array.isArray(value.data) || Object.prototype.hasOwnProperty.call(value, 'name') || Object.prototype.hasOwnProperty.call(value, 'displayName'))) {
    value = [value]
  }
  if (!Array.isArray(value)) return null
  const existing = Array.isArray(staticSeries) ? staticSeries.filter(isRecord) : []
  const template = existing[0]
  const used = new Set<number>()
  const result: SeriesBindingRecord[] = []
  value.forEach((entry, index) => {
    const rawRecord = isRecord(entry) ? entry : null
    if (!rawRecord && !Array.isArray(entry)) return
    let matchIndex = -1
    if (rawRecord) {
      for (const key of SERIES_IDENTITY_KEYS) {
        const valueRaw = rawRecord[key]
        if (valueRaw === undefined || valueRaw === null || valueRaw === '') continue
        const found = existing.findIndex((item, i) => !used.has(i) && String(item[key] ?? '') === String(valueRaw))
        if (found >= 0) {
          matchIndex = found
          break
        }
      }
    }
    if (matchIndex < 0 && index < existing.length && !used.has(index)) matchIndex = index
    const staticItem = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    if (staticItem) {
      const out: SeriesBindingRecord = { ...staticItem }
      if (rawRecord) applyCategorySeriesDataFields(out, rawRecord, structured, false)
      else if (Array.isArray(entry)) out.data = normalizeCategorySeriesData(entry, structured)
      result.push(out)
      return
    }
    const out: SeriesBindingRecord = {
      name: rawRecord && Object.prototype.hasOwnProperty.call(rawRecord, 'name')
        ? String(rawRecord.name ?? '')
        : `value${index === 0 ? '' : index + 1}`,
      data: [],
    }
    if (rawRecord) {
      applyCategorySeriesDataFields(out, rawRecord, structured, true)
    } else if (Array.isArray(entry)) {
      out.data = normalizeCategorySeriesData(entry, structured)
    }
    if (template) {
      for (const [key, val] of Object.entries(template)) {
        if (SERIES_DATA_COPY_SKIP_KEYS.has(key)) continue
        if (!(key in out)) out[key] = val
      }
    }
    result.push(out)
  })
  return result
}

export function mergeCategorySeriesBindingData(
  raw: unknown,
  chartType: string,
  staticSeries: unknown,
  staticCategories?: unknown,
): { categories?: string[]; series?: SeriesBindingRecord[] } | null {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    }
  }
  if (Array.isArray(value)) {
    const series = mergeBoundSeriesCollection(value, chartType, staticSeries)
    return series ? { series } : null
  }
  if (!isRecord(value)) return null
  // Single series object bound directly (e.g. { name, type, data: [...] })
  if (!Array.isArray(value.series) && !Array.isArray(value.seriesData) && Array.isArray(value.data) && (value.name !== undefined || value.displayName !== undefined || value.type !== undefined || value.seriesType !== undefined)) {
    const series = mergeBoundSeriesCollection([value], chartType, staticSeries)
    return series ? { series } : null
  }
  const result: { categories?: string[]; series?: SeriesBindingRecord[] } = {}
  if (Array.isArray(value.categories)) {
    result.categories = value.categories.map((item) => String(item ?? ''))
  } else if (Array.isArray(staticCategories) && value.categories === undefined) {
    void staticCategories
  }
  const rawSeries = value.series ?? value.data ?? value.seriesData
  if (rawSeries !== undefined) {
    const series = mergeBoundSeriesCollection(rawSeries, chartType, staticSeries)
    if (series) result.series = series
  }
  return Object.keys(result).length > 0 ? result : null
}

export function mergeBoundSeriesEntry(
  raw: unknown,
  chartType: string,
  staticItem: SeriesBindingRecord | undefined,
): SeriesBindingRecord | null {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    }
  }
  if (!isRecord(value)) return null
  const merged = mergeBoundSeriesCollection([value], chartType, staticItem ? [staticItem] : [])
  return merged?.[0] ?? null
}
