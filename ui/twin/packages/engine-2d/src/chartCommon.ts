import type { LineRecord, LineSeriesData } from './lineChartStyle'

export const CHART_THEME_COLORS = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc']

function asRecord(v: unknown): LineRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as LineRecord) : {}
}
function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

export function applyChartThemeClass(canvas: HTMLCanvasElement | null | undefined, themeClass: string): void {
  if (!canvas || !canvas.classList) return
  const prev = (canvas.dataset?.themeClass || '').split(/\s+/).filter(Boolean)
  const next = String(themeClass || '').split(/\s+/).filter(Boolean)
  for (const cls of prev) {
    if (!next.includes(cls)) canvas.classList.remove(cls)
  }
  for (const cls of next) canvas.classList.add(cls)
  if (canvas.dataset) {
    if (next.length > 0) canvas.dataset.themeClass = next.join(' ')
    else delete canvas.dataset.themeClass
  }
}

export function shouldApplyChartTheme(config: Record<string, unknown>): boolean {
  return String(config.themeClass ?? '').trim().length > 0 || Boolean(config.seriesModelUseTheme)
}

export function resolveChartThemeColors(config: Record<string, unknown>, fallback: string[]): string[] {
  if (shouldApplyChartTheme(config)) return [...CHART_THEME_COLORS]
  return [...fallback]
}

export function resolveChartMainAxisCategories(categories: string[], mainAxisProperty: unknown, seriesList: LineSeriesData[]): string[] {
  const prop = String(mainAxisProperty ?? '').trim()
  if (!prop || prop === 'name') return [...categories]
  const source = seriesList.find((s) => s.name === prop || s.displayName === prop)
    ?? (prop === 'value' ? seriesList[0] : undefined)
  if (!source) return [...categories]
  return categories.map((category, index) => {
    const value = source.data[index]
    return value === undefined || value === null || !Number.isFinite(Number(value)) ? category : String(value)
  })
}

export function mergeChartLabelStyle(series: LineSeriesData, componentLabelStyle: LineRecord): LineRecord {
  const rawLabel = asRecord(asRecord(series.raw).labelStyle)
  const next: LineRecord = { ...series.labelStyle }
  for (const [key, value] of Object.entries(componentLabelStyle)) {
    if (key in rawLabel) continue
    next[key] = value && typeof value === 'object' ? clone(value) : value
  }
  return next
}
