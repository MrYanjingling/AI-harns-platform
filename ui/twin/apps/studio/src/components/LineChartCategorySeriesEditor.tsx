import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { buildLineChartSeriesSections, LineChartBarStyleEditor } from '@/components/inspector/LineChartSeriesFields'

type SeriesItem = Record<string, any>
type SeriesCell = number | null | Array<number | null>
function asRecordStyle(v: unknown): SeriesItem { return v && typeof v === 'object' && !Array.isArray(v) ? (v as SeriesItem) : {} }
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

function seriesKind(series: SeriesItem | undefined, fallback: string): string {
  const raw = String(series?.seriesType ?? series?.type ?? fallback)
  if (raw === 'area') return 'line'
  if (raw === 'percentageBar') return 'percentBar'
  return raw
}
function isStructuredType(type: string): boolean { return type === 'candlestick' || type === 'boxplot' }
function defaultStructuredCell(type: string, base = 50): number[] {
  if (type === 'candlestick') {
    const open = base
    const close = base + 4
    return [Math.max(open, close) + 4, Math.min(open, close) - 5, open, close]
  }
  return [base - 20, base - 10, base, base + 10, base + 20, base]
}
function normalizeStructuredCell(type: string, value: unknown, fallbackBase = 50): number[] {
  const raw = Array.isArray(value) ? value : []
  if (type === 'candlestick') {
    const defaults = defaultStructuredCell('candlestick', fallbackBase)
    return [0, 1, 2, 3].map((i) => {
      const v = raw[i]
      return v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? defaults[i]! : Number(v)
    })
  }
  const defaults = defaultStructuredCell('boxplot', fallbackBase)
  const out: number[] = []
  for (let i = 0; i < 6; i += 1) {
    const v = raw[i]
    if (v === null || v === undefined || v === '') {
      if (i < 5) out.push(defaults[i]!)
      else if (raw.length > 5) out.push(defaults[5]!)
      continue
    }
    if (Number.isFinite(Number(v))) out.push(Number(v))
  }
  while (out.length < 5) out.push(defaults[out.length] ?? 0)
  return out
}
function structuredScalar(type: string, value: unknown): number | null {
  if (!Array.isArray(value)) return value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value)
  if (type === 'candlestick') return Number.isFinite(Number(value[3])) ? Number(value[3]) : null
  return Number.isFinite(Number(value[4])) ? Number(value[4]) : null
}
function cellForType(type: string, base: number, index: number): SeriesCell {
  if (!isStructuredType(type)) return base
  const cell = defaultStructuredCell(type, base)
  if (type === 'candlestick') {
    const offset = index * 0.5
    return [cell[0]! + offset, cell[1]! - offset, cell[2]! + offset, cell[3]!]
  }
  return [...cell]
}
function formatCell(type: string, value: unknown): string {
  if (!isStructuredType(type)) return String(value ?? 0)
  const arr = Array.isArray(value) ? value : normalizeStructuredCell(type, value)
  return arr.map((v) => (v === null || v === undefined || v === '' ? '-' : String(v))).join(', ')
}
function bindingValueType(type: string): 'number' | 'object' { return isStructuredType(type) ? 'object' : 'number' }

export function LineChartCategorySeriesEditor({
  categories,
  seriesList,
  palette = [],
  locale = 'zh-CN',
  onPatch,
  renderFieldBindBtn,
  showBarStyle = false,
  categoryStyles = [],
  defaultSeriesType = 'line',
  newSeriesDefaults,
  defaultBarWidth = 0,
  seriesEditorVariant,
}: {
  categories: string[]
  seriesList: SeriesItem[]
  palette?: string[]
  locale?: string
  onPatch: (patch: { categories?: string[]; series?: SeriesItem[]; categoryStyles?: SeriesItem[] }) => void
  renderFieldBindBtn: RenderBind
  showBarStyle?: boolean
  categoryStyles?: SeriesItem[]
  defaultSeriesType?: string
  newSeriesDefaults?: Record<string, unknown>
  defaultBarWidth?: number
  seriesEditorVariant?: 'butterfly'
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openSeries, setOpenSeries] = useState<number | null>(null)
  const [openCategory, setOpenCategory] = useState<number | null>(null)
  const activeSeries = openSeries !== null ? seriesList[openSeries] : undefined
  const activeCategory = openCategory !== null ? categories[openCategory] : undefined

  const patchSeries = (idx: number, patch: SeriesItem) => {
    const prev = seriesList[idx] ?? {}
    const prevType = seriesKind(prev, defaultSeriesType)
    const hasTypeChange = patch.type !== undefined || patch.seriesType !== undefined
    const nextType = hasTypeChange ? seriesKind({ ...prev, ...patch }, defaultSeriesType) : prevType
    const next: SeriesItem = { ...prev, ...patch }
    if (hasTypeChange && nextType !== prevType) {
      const data = Array.isArray(prev.data) ? prev.data : []
      if (isStructuredType(nextType) && !isStructuredType(prevType)) {
        next.data = categories.map((_, i) => {
          const base = Number(data[i])
          return defaultStructuredCell(nextType, Number.isFinite(base) ? base : 50 + i * 5)
        })
      } else if (isStructuredType(nextType) && isStructuredType(prevType) && nextType !== prevType) {
        next.data = categories.map((_, i) => {
          const base = structuredScalar(prevType, data[i])
          return defaultStructuredCell(nextType, base === null ? 50 + i * 5 : base)
        })
      } else if (!isStructuredType(nextType) && isStructuredType(prevType)) {
        next.data = categories.map((_, i) => structuredScalar(prevType, data[i]))
      }
      next.type = nextType
      next.seriesType = nextType
    }
    onPatch({
      categories,
      series: seriesList.map((s, i) => (i === idx ? next : s)),
    })
  }
  const patchCategoryName = (idx: number, value: string) => onPatch({
    categories: categories.map((c, i) => (i === idx ? value : c)),
    series: seriesList,
  })
  const patchCategoryCell = (sIdx: number, cIdx: number, value: SeriesCell) => onPatch({
    categories,
    series: seriesList.map((ser, i) => i === sIdx
      ? {
          ...ser,
          data: categories.map((_, j) => (j === cIdx ? value : (ser.data?.[j] ?? cellForType(seriesKind(ser, defaultSeriesType), 50, j)))),
        }
      : ser),
  })
  const patchCategoryNumber = (sIdx: number, cIdx: number, value: number) => patchCategoryCell(sIdx, cIdx, value)
  const patchCategoryStructured = (sIdx: number, cIdx: number, type: string, fieldIndex: number, value: number | null) => {
    const series = seriesList[sIdx]
    const current = normalizeStructuredCell(type, series?.data?.[cIdx], 50)
    const next = [...current]
    if (value === null) {
      if (type === 'boxplot' && fieldIndex === 5) next.splice(5, 1)
      else next[fieldIndex] = 0
    } else {
      while (next.length <= fieldIndex) next.push(0)
      next[fieldIndex] = value
    }
    patchCategoryCell(sIdx, cIdx, next)
  }
  const patchCategoryBarStyle = (idx: number, next: SeriesItem) => {
    const styles = (Array.isArray(categoryStyles) ? categoryStyles : []).map((s) => ({ ...asRecordStyle(s) }))
    while (styles.length <= idx) styles.push({})
    styles[idx] = { ...styles[idx], barStyle: next }
    onPatch({ categories, series: seriesList, categoryStyles: styles })
  }
  const seriesType = (s: SeriesItem) => seriesKind(s, defaultSeriesType)
  const seriesTypeLabel = (type: string) => type === 'line' ? L('折线图', 'Line') : type === 'bar' ? L('柱图', 'Bar') : type === 'scatter' ? L('点图', 'Scatter') : type === 'percentBar' ? L('百分比柱图', 'Percent Bar') : type === 'histogram' ? L('直方图', 'Histogram') : type === 'candlestick' ? L('K 线', 'Candlestick') : type === 'boxplot' ? L('箱线图', 'Boxplot') : type === 'rangeBar' ? L('区间柱', 'Range Bar') : type

  const seriesSections: InspectorSubLayerSection[] = activeSeries && openSeries !== null
    ? buildLineChartSeriesSections({ series: { ...activeSeries, type: activeSeries.type ?? activeSeries.seriesType ?? defaultSeriesType, seriesType: activeSeries.seriesType ?? activeSeries.type ?? defaultSeriesType }, locale, onPatch: (p) => patchSeries(openSeries, p), defaultBarWidth, variant: seriesEditorVariant })
    : []

  const renderCellEditor = (sIdx: number, s: SeriesItem, cIdx: number) => {
    const type = seriesType(s)
    if (type === 'candlestick') {
      const labels = [L('高', 'High'), L('低', 'Low'), L('开', 'Open'), L('收', 'Close')]
      const cell = normalizeStructuredCell(type, s.data?.[cIdx], 50)
      return (
        <div className="grid grid-cols-2 gap-1">
          {labels.map((label, i) => (
            <label key={label} className="flex items-center gap-1 text-[10px] text-slate-400">
              <span className="w-5 shrink-0">{label}</span>
              <NumberInput value={cell[i] ?? 0} onChange={(e) => patchCategoryStructured(sIdx, cIdx, type, i, Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0)} className="min-w-0 flex-1 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black" />
            </label>
          ))}
        </div>
      )
    }
    if (type === 'boxplot') {
      const labels = [L('最小', 'Min'), 'Q1', L('中位', 'Median'), 'Q3', L('最大', 'Max'), L('均值', 'Mean')]
      const cell = normalizeStructuredCell(type, s.data?.[cIdx], 50)
      const hasMean = Array.isArray(s.data?.[cIdx]) && (s.data?.[cIdx] as unknown[]).length > 5
      return (
        <div className="grid grid-cols-2 gap-1">
          {labels.map((label, i) => (
            <label key={label} className="flex items-center gap-1 text-[10px] text-slate-400">
              <span className="w-9 shrink-0">{label}</span>
              {i === 5 ? (
                <input
                  type="number"
                  value={hasMean ? String(cell[5] ?? '') : ''}
                  placeholder="-"
                  onChange={(e) => {
                    const raw = e.target.value
                    patchCategoryStructured(sIdx, cIdx, type, 5, raw === '' ? null : Number(raw))
                  }}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
                />
              ) : (
                <NumberInput value={cell[i] ?? 0} onChange={(e) => patchCategoryStructured(sIdx, cIdx, type, i, Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0)} className="min-w-0 flex-1 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black" />
              )}
            </label>
          ))}
        </div>
      )
    }
    const value = Number(s.data?.[cIdx] ?? 0)
    return <NumberInput value={Number.isFinite(value) ? value : 0} onChange={(e) => patchCategoryNumber(sIdx, cIdx, Number(e.target.value) || 0)} className="w-full rounded border border-slate-700 bg-white px-2 py-1 text-right text-[11px] text-black" />
  }

  const categorySections: InspectorSubLayerSection[] = activeCategory !== undefined && openCategory !== null ? [
    {
      id: 'category-base',
      label: L('基础', 'Basic'),
      defaultOpen: true,
      content: (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] text-slate-400">{L('类目名称', 'Category Name')}</span>
            {renderFieldBindBtn(`categories[${openCategory}]`, L('类目名称', 'Category Name'), 'string', activeCategory)}
          </div>
          <input value={activeCategory} onChange={(e) => patchCategoryName(openCategory, e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200" />
          {seriesList.map((s, sIdx) => {
            const type = seriesType(s)
            const value = s.data?.[openCategory]
            return (
              <div key={`${s.name}-${sIdx}`} className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] text-slate-400">{String(s.displayName || s.name || `系列 ${sIdx + 1}`)}</span>
                  {renderFieldBindBtn(`series[${sIdx}].data[${openCategory}]`, String(s.displayName || s.name || `系列 ${sIdx + 1}`), bindingValueType(type), isStructuredType(type) ? JSON.stringify(value ?? defaultStructuredCell(type, 50)) : value ?? 0)}
                </div>
                {renderCellEditor(sIdx, s, openCategory)}
              </div>
            )
          })}
          {showBarStyle ? (
            <LineChartBarStyleEditor
              value={asRecordStyle(asRecordStyle(categoryStyles[openCategory]).barStyle)}
              onChange={(next) => patchCategoryBarStyle(openCategory, next)}
              locale={locale}
            />
          ) : null}
        </div>
      ),
    },
  ] : []

  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span>{L('系列', 'Series')} ({seriesList.length})</span>
            {renderFieldBindBtn('series', L('系列数据', 'Series Data'), 'object', JSON.stringify(seriesList))}
          </span>
          <button
            type="button"
            onClick={() => onPatch({ categories, series: [...seriesList, { ...(newSeriesDefaults ?? {}), name: `系列${seriesList.length + 1}`, data: categories.map((_, i) => cellForType(defaultSeriesType, 50, i)), type: defaultSeriesType, seriesType: defaultSeriesType }] })}
            className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
          >
            <Plus className="size-3" /> {L('系列', 'Series')}
          </button>
        </div>
        <div className="space-y-1">
          {seriesList.map((s, sIdx) => {
            const color = String(s.color || palette[sIdx % Math.max(1, palette.length)] || '#38bdf8')
            return (
              <div key={`${s.name}-${sIdx}`} className="flex items-center gap-1">
                <span title={L('颜色', 'Color')} className="size-2.5 shrink-0 rounded-full border border-slate-700" style={{ backgroundColor: color }} />
                <input value={String(s.name ?? '')} onChange={(e) => patchSeries(sIdx, { name: e.target.value })} className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
                {renderFieldBindBtn(`series[${sIdx}].data`, L('系列数据', 'Series Data'), 'object', JSON.stringify(Array.isArray(s.data) ? s.data : []))}
                <button
                  type="button"
                  title={L('属性', 'Properties')}
                  onClick={() => setOpenSeries(openSeries === sIdx ? null : sIdx)}
                  className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
                >
                  <SlidersHorizontal className="size-3" />
                </button>
                {seriesList.length > 1 ? (
                  <button type="button" onClick={() => onPatch({ categories, series: seriesList.filter((_, i) => i !== sIdx) })} className="rounded p-0.5 text-slate-500 hover:text-rose-400">
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>

      <div className="space-y-1 border-t border-slate-800/80 pt-2">
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span>{L('类目数据', 'Category Data')} ({categories.length} {L('行', 'rows')})</span>
            {renderFieldBindBtn('categories', L('类目轴数据', 'Category Data'), 'object', JSON.stringify(categories))}
          </span>
          <button
            type="button"
            onClick={() => onPatch({ categories: [...categories, `项${categories.length + 1}`], series: seriesList.map((s, sIdx) => ({ ...s, data: [...(s.data ?? []), cellForType(seriesType(s), 50, categories.length + sIdx)] })), categoryStyles: [...(categoryStyles ?? []), {}] })}
            className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
          >
            <Plus className="size-3" /> {L('行', 'Row')}
          </button>
        </div>
        <div className="max-h-56 space-y-1 overflow-x-auto overflow-y-auto pr-0.5">
          {categories.map((cat, rIdx) => (
            <div key={`${cat}-${rIdx}`} className="flex items-center gap-1">
              <span className="size-2.5 shrink-0" />
              <input value={cat} onChange={(e) => patchCategoryName(rIdx, e.target.value)} className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
              {renderFieldBindBtn(`categories[${rIdx}]`, cat || L('类目', 'Category'), 'string', cat)}
              <button
                type="button"
                title={L('属性', 'Properties')}
                onClick={() => setOpenCategory(openCategory === rIdx ? null : rIdx)}
                className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
              >
                <SlidersHorizontal className="size-3" />
              </button>
              {categories.length > 2 ? (
                <button
                  type="button"
                  onClick={() => onPatch({ categories: categories.filter((_, i) => i !== rIdx), series: seriesList.map((s) => ({ ...s, data: (s.data ?? []).filter((_v: unknown, i: number) => i !== rIdx) })), categoryStyles: (categoryStyles ?? []).filter((_, i) => i !== rIdx) })}
                  className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="size-3" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <InspectorSubLayer
        open={openSeries !== null && Boolean(activeSeries)}
        onClose={() => setOpenSeries(null)}
        locale={locale}
        sections={seriesSections}
        preview={activeSeries ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(activeSeries.name || '')} · {seriesTypeLabel(seriesType(activeSeries))}</div> : undefined}
      />
      <InspectorSubLayer
        open={openCategory !== null && activeCategory !== undefined}
        onClose={() => setOpenCategory(null)}
        locale={locale}
        sections={categorySections}
        preview={activeCategory !== undefined ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{activeCategory} · {seriesList.map((s) => formatCell(seriesType(s), s.data?.[openCategory ?? 0])).join(' / ')}</div> : undefined}
      />
    </div>
  )
}
