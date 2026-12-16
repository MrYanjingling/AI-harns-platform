import type { BindingSlot, CustomProperty, Node2D } from '@twin-studio/schema'
import { Code2, Link2, Plus, SlidersHorizontal, Table2, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { DataSourceBindingDialog, formatBindingSlotSummary } from '@/components/DataSourceBindingDialog'
import { PropertyBindingDialog } from '@/components/PropertyBindingDialog'
import { useResourceStore } from '@/store/resource-store'
import { getWidgetDataEditorKind } from '@twin-studio/engine-2d'

type ChartDataSpec = NonNullable<Node2D['chartData']>

type DataEditorKind =
  | 'scalar'
  | 'range-scalar'
  | 'category-series'
  | 'pie'
  | 'radar'
  | 'scatter'
  | 'ohlc'
  | 'boxplot'
  | 'map'
  | 'options-list'
  | 'items-list'
  | 'table-columns'
  | 'pipeline'
  | 'generic'

function resolveDataEditorKind(type: Node2D['type']): DataEditorKind {
  return getWidgetDataEditorKind(type)
}

const DEFAULT_PALETTE = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#fb7185']
const DEFAULT_CATEGORIES = ['00h', '04h', '08h', '12h', '16h', '20h']
const DEFAULT_SERIES: NonNullable<ChartDataSpec['series']> = [
  { name: '系列1', data: [42, 58, 65, 81, 74, 62] },
  { name: '系列2', data: [28, 42, 48, 56, 62, 50] },
]
const DEFAULT_PIE = [
  { name: '空调系统', value: 42 },
  { name: '算力机柜', value: 31 },
  { name: '配电储能', value: 19 },
  { name: '照明其他', value: 14 },
]
const DEFAULT_RADAR = [
  { name: '能效', max: 100, value: 86 },
  { name: '负载', max: 100, value: 76 },
  { name: '温控', max: 100, value: 82 },
  { name: '安全', max: 100, value: 91 },
  { name: '健康', max: 100, value: 84 },
]
const DEFAULT_SCATTER = [
  { x: 18, y: 36, size: 12, label: '点1' },
  { x: 35, y: 64, size: 18, label: '点2' },
  { x: 58, y: 52, size: 24, label: '点3' },
  { x: 76, y: 84, size: 16, label: '点4' },
]
const DEFAULT_OHLC = [
  { label: '周一', open: 20, close: 34, low: 15, high: 38 },
  { label: '周二', open: 34, close: 28, low: 24, high: 36 },
  { label: '周三', open: 28, close: 42, low: 26, high: 45 },
  { label: '周四', open: 42, close: 39, low: 35, high: 48 },
]
const DEFAULT_BOXPLOT: NonNullable<ChartDataSpec['boxplotRows']> = [
  { label: '机房A', values: [22, 30, 36, 44, 52] },
  { label: '机房B', values: [26, 34, 42, 50, 58] },
  { label: '机房C', values: [18, 28, 34, 40, 48] },
]
const DEFAULT_MAP = [
  { name: '华北中心', x: 52, y: 54, value: 92 },
  { name: '西北节点', x: 22, y: 62, value: 64 },
  { name: '华东园区', x: 78, y: 66, value: 85 },
  { name: '华南基地', x: 68, y: 28, value: 78 },
]

/**
 * 1:1 对标 CDP dO (compTypeDataInspector)：
 * 顶部「数据配置」按钮（绑定到场景属性）+ 下方「数据模型 (dataModel)」列表（带 🔗 绑定与实时画布预览）
 */
export function ChartDataBindingPanel({
  node,
  availableIconProps = [],
  onCreateIconProp,
  onChange,
}: {
  node: Node2D
  availableIconProps?: CustomProperty[]
  onCreateIconProp?: (prop: CustomProperty) => void
  onChange: (patch: Partial<Node2D>) => void
}) {
  const [editFormat, setEditFormat] = useState<'table' | 'json'>('table')
  const [jsonDraft, setJsonDraft] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [fieldBindingTarget, setFieldBindingTarget] = useState<{
    property: string
    label: string
    valueType: 'number' | 'string' | 'object'
    defaultValue: string | number
  } | null>(null)
  const [expandedSeriesIdx, setExpandedSeriesIdx] = useState<number | null>(null)

  const nodeBindings: BindingSlot[] = node.bindings ?? []
  const getFieldBinding = (property: string): BindingSlot | undefined =>
    nodeBindings.find((b) => b.property === property)

  const saveFieldBinding = (property: string, res: { boundAttrs: string[]; expression: string }) => {
    const sourceId = res.boundAttrs.join(',')
    const expr = res.expression.trim()
    const rest = nodeBindings.filter((b) => b.property !== property)
    if (!sourceId && !expr) {
      onChange({ bindings: rest })
      return
    }
    const existing = getFieldBinding(property)
    const nextSlot: BindingSlot = {
      id: existing?.id ?? `bind-${property}-${Date.now().toString(36)}`,
      property,
      sourceType: 'property',
      sourceId: sourceId || undefined,
      expression: expr || undefined,
    }
    onChange({ bindings: [...rest, nextSlot] })
  }

  const clearFieldBinding = (property: string) => {
    onChange({ bindings: nodeBindings.filter((b) => b.property !== property) })
  }

  const saveFieldDataSourceBinding = (property: string, slot: BindingSlot | null) => {
    const rest = nodeBindings.filter((b) => b.property !== property)
    if (!slot) {
      onChange({ bindings: rest })
      return
    }
    onChange({ bindings: [...rest, { ...slot, property }] })
  }

  const isAssetDesignMode = Boolean(useResourceStore((s) => s.editingAssetId))

  const renderFieldBindBtn = (
    property: string,
    label: string,
    valueType: 'number' | 'string' | 'object',
    defaultValue: string | number,
  ) => {
    const slot = getFieldBinding(property)
    const dsSummary = formatBindingSlotSummary(slot)
    const active = Boolean(slot && (dsSummary || slot.sourceId || slot.expression))
    const boundText =
      slot && slot.sourceType && slot.sourceType !== 'property' && slot.sourceType !== 'attr'
        ? dsSummary
        : slot?.sourceId
          ? slot.sourceId
              .split(',')
              .filter(Boolean)
              .map((k) => availableIconProps.find((p) => p.key === k)?.label || k)
              .join(', ')
          : slot?.expression
            ? '表达式'
            : ''
    return (
      <span className="inline-flex items-center gap-0.5">
        <button
          type="button"
          title={
            active
              ? `「${label}」已绑定：${boundText}（点击修改）`
              : isAssetDesignMode
                ? `单独绑定「${label}」到资产属性`
                : `单独绑定「${label}」到数据源（数据集/点位/设备）`
          }
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setFieldBindingTarget({ property, label, valueType, defaultValue })
          }}
          className={`inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[9px] transition ${
            active
              ? 'border-emerald-500/60 bg-emerald-500/15 font-medium text-emerald-300'
              : 'border-slate-700/80 bg-slate-900/80 text-slate-400 hover:border-sky-500 hover:text-sky-300'
          }`}
        >
          <Link2 className="size-2.5" />
          {active ? <span className="max-w-[54px] truncate">{boundText}</span> : null}
        </button>
        {active ? (
          <button
            type="button"
            title={`解除「${label}」绑定，恢复静态值`}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              clearFieldBinding(property)
            }}
            className="rounded p-0.5 text-slate-400 hover:text-rose-400"
          >
            <X className="size-2.5" />
          </button>
        ) : null}
      </span>
    )
  }

  const kind = resolveDataEditorKind(node.type)
  const chartData: ChartDataSpec = {
    sourceMode: 'static',
    ...(node.chartData ?? {}),
  }

  const patchChartData = (patch: Partial<ChartDataSpec>) => {
    onChange({ chartData: { ...chartData, ...patch } })
  }

  const boundAttrs = chartData.boundAttr ? chartData.boundAttr.split(',').filter(Boolean) : []
  const wholeDsSummary = formatBindingSlotSummary(chartData.bindingSlot)
  const isBound = Boolean(wholeDsSummary) || boundAttrs.length > 0
  const boundDisplayLabel = wholeDsSummary
    ? wholeDsSummary
    : boundAttrs
        .map((key) => availableIconProps.find((p) => p.key === key)?.label || key)
        .join(', ')

  const categories = chartData.categories ?? DEFAULT_CATEGORIES
  const seriesList = chartData.series && chartData.series.length > 0 ? chartData.series : DEFAULT_SERIES
  const pieItems = chartData.pieItems ?? DEFAULT_PIE
  const radarItems = chartData.radarItems ?? DEFAULT_RADAR
  const scatterPoints = chartData.scatterPoints ?? DEFAULT_SCATTER
  const ohlcRows = chartData.ohlcRows ?? DEFAULT_OHLC
  const boxplotRows = chartData.boxplotRows ?? DEFAULT_BOXPLOT
  const mapPoints = chartData.mapPoints ?? DEFAULT_MAP

  const optionItems =
    node.options && node.options.length > 0
      ? node.options
      : node.type === 'button-group'
        ? ['按钮1', '按钮2', '按钮3']
        : node.type === 'switch-group'
          ? ['自动', '手动', '检修']
          : ['选项1', '选项2', '选项3']
  const widgetItems =
    node.widgetConfig?.items && node.widgetConfig.items.length > 0
      ? node.widgetConfig.items
      : node.type === 'dynamic-panel'
        ? ['冷机 #1|185 kW', '冷机 #2|162 kW', '水泵 #1|24 kW', '冷却塔|88 kW']
        : node.type === 'collapse-panel'
          ? ['设备运行参数|进水温度 12.4℃，出水压力 0.42 MPa', '能耗统计指标|当日用电 1,280 kWh', '告警联动规则|暂无活动告警']
          : node.type === 'legend'
            ? ['正常', '预警', '告警', '离线']
            : node.type === 'timeline-box'
              ? ['08:00 机组启动', '11:30 负载达峰', '14:15 巡检完成']
              : node.type === 'transfer-box'
                ? ['1# 冷机', '2# 水泵', '4# 冷却塔']
                : node.type === 'carousel'
                  ? ['轮播卡片 1', '轮播卡片 2', '轮播卡片 3']
                  : ['条目1', '条目2', '条目3']
  const dynamicStates =
    node.widgetConfig?.states && node.widgetConfig.states.length > 0
      ? node.widgetConfig.states
      : node.type === 'transfer-box'
        ? ['3# 变电']
        : ['默认态', '运行态', '告警态']
  const carouselImages = node.widgetConfig?.frameImages ?? []
  const tableCols =
    node.tableColumns && node.tableColumns.length > 0
      ? node.tableColumns
      : node.type === 'tree-table'
        ? ['名称', '运行指标/状态', '运行指标/功耗']
        : ['设备名称', '运行指标/状态', '运行指标/功率']

  const getCurrentStaticPayload = () => {
    switch (kind) {
      case 'pie':
        return pieItems.map(({ name, value }) => ({ name, value }))
      case 'radar':
        return radarItems
      case 'scatter':
        return scatterPoints
      case 'ohlc':
        return ohlcRows
      case 'boxplot':
        return boxplotRows
      case 'map':
        return mapPoints
      case 'category-series':
        return { categories, series: seriesList.map(({ name, data }) => ({ name, data })) }
      case 'scalar':
        return node.type === 'count-card' || node.type === 'flop' || node.type === 'input-number'
          ? { value: node.value }
          : { value: node.value, min: node.minValue ?? 0, max: node.maxValue ?? 100, unit: node.unit ?? '' }
      case 'range-scalar':
        return {
          min: node.minValue ?? 0,
          max: node.maxValue ?? 100,
          rangeMin: node.widgetConfig?.rangeMin ?? 20,
          ...(node.type === 'multi-slider' ? { value: node.value } : {}),
          rangeMax: node.widgetConfig?.rangeMax ?? 78,
          unit: node.unit ?? '',
        }
      case 'options-list':
        return { options: optionItems, selectedOption: node.selectedOption ?? optionItems[0] ?? '' }
      case 'items-list':
        if (node.type === 'transfer-box') {
          return {
            sourceData: widgetItems,
            targetData: dynamicStates,
          }
        }
        if (node.type === 'carousel') {
          return widgetItems.map((name, idx) => ({
            name,
            backImage: carouselImages[idx] ?? '',
          }))
        }
        return node.type === 'dynamic-panel'
          ? {
              activeState: node.widgetConfig?.activeState ?? dynamicStates[0] ?? '默认态',
              states: dynamicStates,
              items: widgetItems,
            }
          : { items: widgetItems }
      case 'table-columns':
        return { columns: tableCols }
      case 'pipeline':
        return { flowEnabled: node.flowEnabled ?? false, flowSpeed: node.flowSpeed ?? 1 }
      default:
        return { value: node.text ?? '', placeholder: node.placeholder ?? '' }
    }
  }

  const switchToJson = () => {
    setJsonDraft(JSON.stringify(getCurrentStaticPayload(), null, 2))
    setJsonError(null)
    setEditFormat('json')
  }

  const applyJsonDraft = () => {
    try {
      const parsed = JSON.parse(jsonDraft) as unknown
      if (kind === 'pie' && Array.isArray(parsed)) {
        patchChartData({ pieItems: parsed as ChartDataSpec['pieItems'] })
      } else if (kind === 'radar' && Array.isArray(parsed)) {
        patchChartData({ radarItems: parsed as ChartDataSpec['radarItems'] })
      } else if (kind === 'scatter' && Array.isArray(parsed)) {
        patchChartData({ scatterPoints: parsed as ChartDataSpec['scatterPoints'] })
      } else if (kind === 'ohlc' && Array.isArray(parsed)) {
        patchChartData({ ohlcRows: parsed as ChartDataSpec['ohlcRows'] })
      } else if (kind === 'boxplot' && Array.isArray(parsed)) {
        patchChartData({ boxplotRows: parsed as ChartDataSpec['boxplotRows'] })
      } else if (kind === 'map' && Array.isArray(parsed)) {
        patchChartData({ mapPoints: parsed as ChartDataSpec['mapPoints'] })
      } else if (kind === 'category-series' && parsed && typeof parsed === 'object') {
        const obj = parsed as { categories?: string[]; series?: ChartDataSpec['series'] }
        patchChartData({
          categories: Array.isArray(obj.categories) ? obj.categories : chartData.categories,
          series: Array.isArray(obj.series) ? obj.series : chartData.series,
        })
      } else if (kind === 'scalar' && typeof parsed === 'number' && !Number.isNaN(parsed)) {
        onChange({ value: parsed })
      } else if (kind === 'scalar' && parsed && typeof parsed === 'object') {
        const obj = parsed as { value?: number; min?: number; max?: number; unit?: string }
        if (node.type === 'count-card' || node.type === 'flop' || node.type === 'input-number') {
          onChange({ value: typeof obj.value === 'number' ? obj.value : node.value })
        } else {
          onChange({
            value: typeof obj.value === 'number' ? obj.value : node.value,
            minValue: typeof obj.min === 'number' ? obj.min : node.minValue,
            maxValue: typeof obj.max === 'number' ? obj.max : node.maxValue,
            unit: typeof obj.unit === 'string' ? obj.unit : node.unit,
          })
        }
      } else if (kind === 'range-scalar' && parsed && typeof parsed === 'object') {
        const obj = parsed as {
          min?: number
          max?: number
          rangeMin?: number
          rangeMax?: number
          value?: number
          unit?: string
        }
        onChange({
          ...(typeof obj.value === 'number' ? { value: obj.value } : {}),
          minValue: typeof obj.min === 'number' ? obj.min : node.minValue,
          maxValue: typeof obj.max === 'number' ? obj.max : node.maxValue,
          unit: typeof obj.unit === 'string' ? obj.unit : node.unit,
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            ...(typeof obj.rangeMin === 'number' ? { rangeMin: obj.rangeMin } : {}),
            ...(typeof obj.rangeMax === 'number' ? { rangeMax: obj.rangeMax } : {}),
          },
        })
      } else if (kind === 'options-list') {
        if (Array.isArray(parsed)) {
          const nextOpts = parsed.map((v) => String(v).trim()).filter(Boolean)
          onChange({ options: nextOpts })
        } else if (parsed && typeof parsed === 'object') {
          const obj = parsed as { options?: unknown[]; selectedOption?: unknown }
          if (!Array.isArray(obj.options)) {
            setJsonError('JSON 需为字符串数组或包含 options 数组的对象')
            return
          }
          const nextOpts = obj.options.map((v) => String(v).trim()).filter(Boolean)
          onChange({
            options: nextOpts,
            ...(typeof obj.selectedOption === 'string' ? { selectedOption: obj.selectedOption } : {}),
          })
        } else {
          setJsonError('JSON 结构与当前组件数据类型不匹配')
          return
        }
      } else if (kind === 'items-list') {
        if (node.type === 'transfer-box' && parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const obj = parsed as { sourceData?: unknown[]; targetData?: unknown[]; items?: unknown[]; states?: unknown[] }
          const src = Array.isArray(obj.sourceData) ? obj.sourceData : Array.isArray(obj.items) ? obj.items : null
          const dst = Array.isArray(obj.targetData) ? obj.targetData : Array.isArray(obj.states) ? obj.states : null
          if (!src && !dst) {
            setJsonError('穿梭框 JSON 需包含 sourceData 或 targetData 数组')
            return
          }
          onChange({
            widgetConfig: {
              ...(node.widgetConfig ?? {}),
              ...(src ? { items: src.map((v) => String(v).trim()).filter(Boolean) } : {}),
              ...(dst ? { states: dst.map((v) => String(v).trim()).filter(Boolean) } : {}),
            },
          })
          setJsonError(null)
          setEditFormat('table')
          return
        }
        if (node.type === 'carousel' && Array.isArray(parsed)) {
          const nextNames: string[] = []
          const nextImages: string[] = []
          for (let i = 0; i < parsed.length; i++) {
            const v = parsed[i]
            if (v && typeof v === 'object') {
              const rec = v as { name?: unknown; title?: unknown; backImage?: unknown; image?: unknown }
              nextNames.push(String(rec.name ?? rec.title ?? `data${i + 1}`).trim() || `data${i + 1}`)
              nextImages.push(typeof rec.backImage === 'string' ? rec.backImage : typeof rec.image === 'string' ? rec.image : '')
            } else {
              const s = String(v).trim()
              if (s) {
                nextNames.push(s)
                nextImages.push('')
              }
            }
          }
          onChange({
            widgetConfig: {
              ...(node.widgetConfig ?? {}),
              items: nextNames,
              frameImages: nextImages,
            },
          })
          setJsonError(null)
          setEditFormat('table')
          return
        }
        const normalizeItems = (arr: unknown[]) =>
          arr
            .map((v) => {
              if (v && typeof v === 'object') {
                const rec = v as { title?: unknown; name?: unknown; value?: unknown }
                const k = String(rec.title ?? rec.name ?? '').trim()
                const val = rec.value !== undefined ? String(rec.value).trim() : ''
                return val ? `${k}|${val}` : k
              }
              return String(v).trim()
            })
            .filter(Boolean)
        if (Array.isArray(parsed)) {
          onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), items: normalizeItems(parsed) } })
        } else if (parsed && typeof parsed === 'object') {
          const obj = parsed as { items?: unknown[]; states?: unknown[]; activeState?: unknown }
          const patch: Partial<NonNullable<Node2D['widgetConfig']>> = {}
          if (Array.isArray(obj.items)) patch.items = normalizeItems(obj.items)
          if (Array.isArray(obj.states)) patch.states = obj.states.map((v) => String(v).trim()).filter(Boolean)
          if (typeof obj.activeState === 'string') patch.activeState = obj.activeState
          if (Object.keys(patch).length === 0) {
            setJsonError('JSON 需包含 items 或 states 数组')
            return
          }
          onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), ...patch } })
        } else {
          setJsonError('JSON 结构与当前组件数据类型不匹配')
          return
        }
      } else if (kind === 'table-columns') {
        if (Array.isArray(parsed)) {
          const nextCols = parsed.map((v) => String(v).trim()).filter(Boolean)
          onChange({ tableColumns: nextCols })
        } else if (parsed && typeof parsed === 'object') {
          const obj = parsed as { columns?: unknown[] }
          if (!Array.isArray(obj.columns)) {
            setJsonError('JSON 需为列名数组或包含 columns 数组的对象')
            return
          }
          const nextCols = obj.columns.map((v) => String(v).trim()).filter(Boolean)
          onChange({ tableColumns: nextCols })
        } else {
          setJsonError('JSON 结构与当前组件数据类型不匹配')
          return
        }
      } else if (kind === 'pipeline') {
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setJsonError('JSON 需为包含 flowEnabled 或 flowSpeed 的对象')
          return
        }
        const obj = parsed as { flowEnabled?: unknown; flowSpeed?: unknown }
        const patch: Partial<Node2D> = {}
        if ('flowEnabled' in obj) {
          patch.flowEnabled =
            typeof obj.flowEnabled === 'boolean'
              ? obj.flowEnabled
              : ['true', '1', 'yes'].includes(String(obj.flowEnabled).toLowerCase())
        }
        if ('flowSpeed' in obj) {
          const speed = Number(obj.flowSpeed)
          if (Number.isFinite(speed)) patch.flowSpeed = Math.max(0, speed)
        }
        if (Object.keys(patch).length === 0) {
          setJsonError('JSON 需包含 flowEnabled 或 flowSpeed 字段')
          return
        }
        onChange(patch)
      } else if (kind === 'generic') {
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const obj = parsed as { value?: unknown; placeholder?: unknown }
          const patch: Partial<Node2D> = {}
          if ('value' in obj) {
            patch.text = obj.value === null || obj.value === undefined ? '' : String(obj.value)
          }
          if ('placeholder' in obj) {
            patch.placeholder =
              obj.placeholder === null || obj.placeholder === undefined ? '' : String(obj.placeholder)
          }
          if (Object.keys(patch).length === 0) {
            setJsonError('JSON 需包含 value 或 placeholder 字段')
            return
          }
          onChange(patch)
        } else if (typeof parsed === 'string' || typeof parsed === 'number' || typeof parsed === 'boolean') {
          onChange({ text: String(parsed) })
        } else {
          setJsonError('JSON 结构与当前组件数据类型不匹配')
          return
        }
      } else {
        setJsonError('JSON 结构与当前组件数据类型不匹配')
        return
      }
      setJsonError(null)
    } catch {
      setJsonError('JSON 格式错误，请检查括号与引号')
    }
  }

  return (
    <div className="space-y-2.5 text-xs">
      {/* 「数据模型」列表（带 🔗 属性绑定与实时画布同步） */}
      <section className="space-y-2 rounded-lg border border-slate-800/90 bg-slate-950/40 p-2.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-medium text-sky-400">数据模型</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title={
                isBound
                  ? `已绑定：${boundDisplayLabel}`
                  : isAssetDesignMode
                    ? '绑定数据模型到资产属性'
                    : '绑定数据模型到数据源（数据集/点位/设备）'
              }
              onClick={() => setDialogOpen(true)}
              className={`rounded border p-1 transition ${
                isBound
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              <Link2 className="size-3" />
            </button>
            <div className="flex rounded border border-slate-700 bg-slate-950 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setEditFormat('table')}
                className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 ${
                  editFormat === 'table' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Table2 className="size-3" /> 列表
              </button>
              <button
                type="button"
                onClick={switchToJson}
                className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 ${
                  editFormat === 'json' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code2 className="size-3" /> JSON
              </button>
            </div>
          </div>
        </div>

        {isBound ? (
          <div className="flex items-center justify-between gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-300">
            <span className="truncate">整体已绑定：{boundDisplayLabel}</span>
            <button
              type="button"
              title="解除数据绑定"
              onClick={() =>
                patchChartData({ sourceMode: 'static', boundAttr: '', transformExpr: '', bindingSlot: undefined })
              }
              className="flex shrink-0 items-center gap-0.5 text-rose-300 hover:underline"
            >
              <X className="size-3" /> 解绑
            </button>
          </div>
        ) : null}

        {nodeBindings.length > 0 ? (
          <div className="space-y-1 rounded border border-emerald-500/30 bg-emerald-500/5 px-2 py-1.5 text-[10px]">
            <div className="text-emerald-300">已独立绑定 {nodeBindings.length} 个属性（其余属性保持静态值）：</div>
            <div className="flex flex-wrap gap-1">
              {nodeBindings.map((slot) => (
                <span
                  key={slot.id}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] text-emerald-300"
                >
                  <span>
                    {slot.property} → {formatBindingSlotSummary(slot) || slot.sourceId || '表达式'}
                  </span>
                  <button
                    type="button"
                    title="解除此属性绑定"
                    onClick={() => clearFieldBinding(slot.property)}
                    className="hover:text-rose-400"
                  >
                    <X className="size-2.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {editFormat === 'json' ? (
          <div className="space-y-1.5">
            <textarea
              rows={9}
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              className="w-full rounded border border-slate-700 bg-slate-950 p-2 font-mono text-[10px] text-slate-200 outline-none focus:border-sky-500"
            />
            {jsonError ? <p className="text-[10px] text-rose-400">{jsonError}</p> : null}
            <button
              type="button"
              onClick={applyJsonDraft}
              className="w-full rounded bg-sky-600 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
            >
              应用 JSON 数据
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {kind === 'scalar' ? (
              node.type === 'pagination' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">当前页</span>
                      {renderFieldBindBtn('current', '当前页', 'number', node.value || 1)}
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={node.value || 1}
                      onChange={(e) => onChange({ value: Math.max(1, Number(e.target.value) || 1) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('current') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">每页条数</span>
                      {renderFieldBindBtn('pageSize', '每页条数', 'number', node.widgetConfig?.pageSize ?? 10)}
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={node.widgetConfig?.pageSize ?? 10}
                      onChange={(e) =>
                        onChange({
                          widgetConfig: { ...(node.widgetConfig ?? {}), pageSize: Math.max(1, Number(e.target.value) || 10) },
                        })
                      }
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('pageSize') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">总页数</span>
                      {renderFieldBindBtn('pageCount', '总页数', 'number', node.maxValue ?? 10)}
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={node.maxValue ?? 10}
                      onChange={(e) => onChange({ maxValue: Math.max(1, Number(e.target.value) || 1) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('pageCount') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">总条数</span>
                      {renderFieldBindBtn('itemCount', '总条数', 'number', node.widgetConfig?.total ?? 100)}
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={node.widgetConfig?.total ?? 100}
                      onChange={(e) =>
                        onChange({
                          widgetConfig: { ...(node.widgetConfig ?? {}), total: Math.max(0, Number(e.target.value) || 0) },
                        })
                      }
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('itemCount') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                </div>
              ) : node.type === 'input-number' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="col-span-2 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">当前数值</span>
                      {renderFieldBindBtn('value', '当前数值', 'number', node.value)}
                    </div>
                    <input
                      type="number"
                      step="any"
                      value={node.value}
                      onChange={(e) => {
                        const next = Number(e.target.value)
                        if (!Number.isNaN(next)) onChange({ value: next })
                      }}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">最小值</span>
                      {renderFieldBindBtn('minValue', '最小值', 'number', node.minValue ?? 0)}
                    </div>
                    <input
                      type="number"
                      value={node.minValue ?? 0}
                      onChange={(e) => onChange({ minValue: Number(e.target.value) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('minValue') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">最大值</span>
                      {renderFieldBindBtn('maxValue', '最大值', 'number', node.maxValue ?? 100)}
                    </div>
                    <input
                      type="number"
                      value={node.maxValue ?? 100}
                      onChange={(e) => onChange({ maxValue: Number(e.target.value) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('maxValue') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                </div>
              ) : node.type === 'count-card' || node.type === 'flop' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">当前数值</span>
                    {renderFieldBindBtn('value', '当前数值', 'number', node.value)}
                  </div>
                  <input
                    type="number"
                    step="any"
                    value={node.value}
                    onChange={(e) => {
                      const next = Number(e.target.value)
                      if (!Number.isNaN(next)) onChange({ value: next })
                    }}
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">当前数值</span>
                      {renderFieldBindBtn('value', '当前数值', 'number', node.value)}
                    </div>
                    <input
                      type="number"
                      step="any"
                      value={node.value}
                      onChange={(e) => onChange({ value: Number(e.target.value) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">单位</span>
                      {renderFieldBindBtn('unit', '单位', 'string', node.unit ?? '')}
                    </div>
                    <input
                      value={node.unit ?? ''}
                      onChange={(e) => onChange({ unit: e.target.value })}
                      placeholder="%"
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('unit') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">最小值</span>
                      {renderFieldBindBtn('minValue', '最小值', 'number', node.minValue ?? 0)}
                    </div>
                    <input
                      type="number"
                      value={node.minValue ?? 0}
                      onChange={(e) => onChange({ minValue: Number(e.target.value) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('minValue') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">最大值</span>
                      {renderFieldBindBtn('maxValue', '最大值', 'number', node.maxValue ?? 100)}
                    </div>
                    <input
                      type="number"
                      value={node.maxValue ?? 100}
                      onChange={(e) => onChange({ maxValue: Number(e.target.value) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('maxValue') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                </div>
              )
            ) : null}

            {kind === 'range-scalar' ? (
              <div className="grid grid-cols-2 gap-1.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">最小值</span>
                    {renderFieldBindBtn('minValue', '最小值', 'number', node.minValue ?? 0)}
                  </div>
                  <input
                    type="number"
                    value={node.minValue ?? 0}
                    onChange={(e) => onChange({ minValue: Number(e.target.value) })}
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('minValue') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">最大值</span>
                    {renderFieldBindBtn('maxValue', '最大值', 'number', node.maxValue ?? 100)}
                  </div>
                  <input
                    type="number"
                    value={node.maxValue ?? 100}
                    onChange={(e) => onChange({ maxValue: Number(e.target.value) })}
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('maxValue') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">区间下限</span>
                    {renderFieldBindBtn('rangeMin', '区间下限', 'number', node.widgetConfig?.rangeMin ?? 20)}
                  </div>
                  <input
                    type="number"
                    value={node.widgetConfig?.rangeMin ?? 20}
                    onChange={(e) =>
                      onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), rangeMin: Number(e.target.value) } })
                    }
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-sky-200 ${
                      getFieldBinding('rangeMin') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">区间上限</span>
                    {renderFieldBindBtn('rangeMax', '区间上限', 'number', node.widgetConfig?.rangeMax ?? 78)}
                  </div>
                  <input
                    type="number"
                    value={node.widgetConfig?.rangeMax ?? 78}
                    onChange={(e) =>
                      onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), rangeMax: Number(e.target.value) } })
                    }
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-sky-200 ${
                      getFieldBinding('rangeMax') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
                {node.type === 'multi-slider' ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">中间滑块值</span>
                      {renderFieldBindBtn('value', '中间滑块值', 'number', node.value)}
                    </div>
                    <input
                      type="number"
                      value={node.value}
                      onChange={(e) => onChange({ value: Number(e.target.value) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-emerald-200 ${
                        getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                ) : null}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">单位</span>
                    {renderFieldBindBtn('unit', '单位', 'string', node.unit ?? '')}
                  </div>
                  <input
                    value={node.unit ?? ''}
                    onChange={(e) => onChange({ unit: e.target.value })}
                    placeholder="%"
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('unit') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
              </div>
            ) : null}

            {kind === 'pie' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>名称 / 数值 ({pieItems.length})</span>
                    {renderFieldBindBtn('pieItems', '数据项', 'object', JSON.stringify(pieItems))}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchChartData({
                        pieItems: [
                          ...pieItems,
                          {
                            name: `类别${pieItems.length + 1}`,
                            value: 25,
                          },
                        ],
                      })
                    }
                    className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                  >
                    <Plus className="size-3" /> 添加
                  </button>
                </div>
                {pieItems.map((item, idx) => {
                  const palette =
                    node.chartConfig?.colors && node.chartConfig.colors.length > 0
                      ? node.chartConfig.colors
                      : DEFAULT_PALETTE
                  const segColor = palette[idx % palette.length]!
                  return (
                    <div key={idx} className="flex items-center gap-1">
                      <span
                        title="颜色由「属性 → 配色方案」控制"
                        className="size-2.5 shrink-0 rounded-full border border-slate-700"
                        style={{ backgroundColor: segColor }}
                      />
                      <input
                        value={item.name}
                        onChange={(e) =>
                          patchChartData({
                            pieItems: pieItems.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p)),
                          })
                        }
                        className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                      />
                      <input
                        type="number"
                        value={item.value}
                        onChange={(e) =>
                          patchChartData({
                            pieItems: pieItems.map((p, i) => (i === idx ? { ...p, value: Number(e.target.value) } : p)),
                          })
                        }
                        className={`w-14 rounded border bg-slate-950 px-1.5 py-0.5 text-right text-[11px] text-sky-200 ${
                          getFieldBinding(`pieItems[${idx}].value`) ? 'border-emerald-500/60' : 'border-slate-700'
                        }`}
                      />
                      {renderFieldBindBtn(
                        `pieItems[${idx}].value`,
                        item.name || `第 ${idx + 1} 项`,
                        'number',
                        item.value,
                      )}
                      {pieItems.length > 2 ? (
                        <button
                          type="button"
                          onClick={() => patchChartData({ pieItems: pieItems.filter((_, i) => i !== idx) })}
                          className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ) : null}

            {kind === 'category-series' ? (
              <div className="space-y-2.5">
                {/* 系列模型 */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span>系列 ({seriesList.length})</span>
                      {renderFieldBindBtn('series', '系列数据', 'object', JSON.stringify(seriesList))}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = seriesList.length + 1
                        patchChartData({
                          categories,
                          series: [
                            ...seriesList,
                            {
                              name: `系列${nextIdx}`,
                              data: categories.map(() => 50),
                            },
                          ],
                        })
                      }}
                      className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                    >
                      <Plus className="size-3" /> 系列
                    </button>
                  </div>
                  <div className="space-y-1">
                    {seriesList.map((s, sIdx) => {
                      const palette =
                        node.chartConfig?.colors && node.chartConfig.colors.length > 0
                          ? node.chartConfig.colors
                          : DEFAULT_PALETTE
                      const defaultSeriesKind =
                        node.type === 'chart-bar' ||
                        node.type === 'chart-stacked-column' ||
                        node.type === 'chart-hbar' ||
                        node.type === 'chart-stacked-hbar'
                          ? 'bar'
                          : node.type === 'chart-percent-hbar'
                            ? 'percentBar'
                            : node.type === 'chart-histogram'
                              ? 'histogram'
                              : node.type === 'chart-area' || node.type === 'chart-stacked-area'
                                ? 'area'
                                : 'line'
                      const effType = s.seriesType ?? defaultSeriesKind
                      const isExpanded = expandedSeriesIdx === sIdx
                      const st = s.style ?? {}
                      const patchSeriesStyle = (patch: Partial<NonNullable<typeof s.style>>) =>
                        patchChartData({
                          categories,
                          series: seriesList.map((ser, i) =>
                            i === sIdx ? { ...ser, style: { ...(ser.style ?? {}), ...patch } } : ser,
                          ),
                        })
                      return (
                      <div key={sIdx} className="space-y-1">
                      <div className="flex items-center gap-1">
                        <span
                          title="颜色由「属性 → 配色方案」控制"
                          className="size-2.5 shrink-0 rounded-full border border-slate-700"
                          style={{ backgroundColor: palette[sIdx % palette.length]! }}
                        />
                        <input
                          value={s.name}
                          onChange={(e) =>
                            patchChartData({
                              categories,
                              series: seriesList.map((ser, i) => (i === sIdx ? { ...ser, name: e.target.value } : ser)),
                            })
                          }
                          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                        />
                        <select
                          title="系列类型（支持柱线混合）"
                          value={s.seriesType ?? ''}
                          onChange={(e) => {
                            const nextType = e.target.value as NonNullable<typeof s.seriesType> | ''
                            patchChartData({
                              categories,
                              series: seriesList.map((ser, i) =>
                                i === sIdx ? { ...ser, seriesType: nextType || undefined } : ser,
                              ),
                            })
                          }}
                          className="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-sky-300"
                        >
                          <option value="">默认</option>
                          <option value="line">线图</option>
                          <option value="area">面积</option>
                          <option value="bar">柱图</option>
                          <option value="scatter">点图</option>
                          <option value="percentBar">百分比柱</option>
                          <option value="histogram">直方</option>
                          <option value="candlestick">K线</option>
                          <option value="boxplot">箱线</option>
                        </select>
                        {renderFieldBindBtn(
                          `series[${sIdx}].data`,
                          s.name || `系列 ${sIdx + 1}`,
                          'object',
                          JSON.stringify(s.data),
                        )}
                        <button
                          type="button"
                          title="配置该系列专属样式"
                          onClick={() => setExpandedSeriesIdx(isExpanded ? null : sIdx)}
                          className={`rounded border p-0.5 transition ${
                            isExpanded
                              ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                              : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                          }`}
                        >
                          <SlidersHorizontal className="size-3" />
                        </button>
                        {node.chartConfig?.yAxisList && node.chartConfig.yAxisList.length > 1 ? (
                          <select
                            title="关联纵轴"
                            value={s.yAxisIndex ?? (sIdx < node.chartConfig.yAxisList.length ? sIdx : 0)}
                            onChange={(e) =>
                              patchChartData({
                                categories,
                                series: seriesList.map((ser, i) => (i === sIdx ? { ...ser, yAxisIndex: Number(e.target.value) } : ser)),
                              })
                            }
                            className="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-emerald-300"
                          >
                            {node.chartConfig.yAxisList.map((ya, yIdx) => (
                              <option key={yIdx} value={yIdx}>
                                {ya.name?.trim() ? `Y${yIdx + 1}:${ya.name}` : `Y${yIdx + 1}`}
                              </option>
                            ))}
                          </select>
                        ) : null}
                        {seriesList.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (expandedSeriesIdx === sIdx) setExpandedSeriesIdx(null)
                              patchChartData({
                                categories,
                                series: seriesList.filter((_, i) => i !== sIdx),
                              })
                            }}
                            className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        ) : null}
                      </div>
                      {isExpanded ? (
                        <div className="space-y-1.5 rounded border border-slate-800 bg-slate-950/80 p-2 text-[10px]">
                          <div className="flex items-center justify-between text-slate-400">
                            <span>系列样式（{effType === 'line' ? '线图' : effType === 'area' ? '面积' : effType === 'bar' ? '柱图' : effType === 'scatter' ? '点图' : effType === 'percentBar' ? '百分比柱' : effType === 'histogram' ? '直方' : effType === 'candlestick' ? 'K线' : '箱线'}）</span>
                            <label className="flex items-center gap-1 text-slate-300">
                              <input
                                type="checkbox"
                                checked={Boolean(s.stack)}
                                onChange={(e) =>
                                  patchChartData({
                                    categories,
                                    series: seriesList.map((ser, i) =>
                                      i === sIdx ? { ...ser, stack: e.target.checked ? 's' : undefined } : ser,
                                    ),
                                  })
                                }
                                className="accent-sky-400"
                              />
                              参与堆叠
                            </label>
                          </div>
                          {effType === 'line' || effType === 'area' ? (
                            <div className="grid grid-cols-2 gap-1.5">
                              <label className="flex items-center gap-1 text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={st.smooth ?? node.chartSmooth !== false}
                                  onChange={(e) => patchSeriesStyle({ smooth: e.target.checked })}
                                  className="accent-sky-400"
                                />
                                平滑曲线
                              </label>
                              <label className="flex items-center gap-1 text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={st.showSymbol ?? node.chartConfig?.showSymbol !== false}
                                  onChange={(e) => patchSeriesStyle({ showSymbol: e.target.checked })}
                                  className="accent-sky-400"
                                />
                                显示拐点
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">线宽 (px)</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={10}
                                  value={st.lineWidth ?? node.chartConfig?.lineWidth ?? 2}
                                  onChange={(e) => patchSeriesStyle({ lineWidth: Math.max(1, Number(e.target.value) || 2) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">线型</span>
                                <select
                                  value={st.lineType ?? node.chartConfig?.lineType ?? 'solid'}
                                  onChange={(e) => patchSeriesStyle({ lineType: e.target.value as 'solid' | 'dashed' | 'dotted' })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                                >
                                  <option value="solid">实线</option>
                                  <option value="dashed">虚线</option>
                                  <option value="dotted">点线</option>
                                </select>
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">拐点形状</span>
                                <select
                                  value={st.symbolType ?? node.chartConfig?.symbolType ?? 'circle'}
                                  onChange={(e) => patchSeriesStyle({ symbolType: e.target.value as 'circle' | 'rect' | 'triangle' | 'diamond' })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                                >
                                  <option value="circle">圆形</option>
                                  <option value="rect">方形</option>
                                  <option value="triangle">三角</option>
                                  <option value="diamond">菱形</option>
                                </select>
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">拐点大小</span>
                                <input
                                  type="number"
                                  min={2}
                                  max={20}
                                  value={st.symbolSize ?? node.chartConfig?.symbolSize ?? 6}
                                  onChange={(e) => patchSeriesStyle({ symbolSize: Math.max(2, Number(e.target.value) || 6) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                              {effType === 'area' ? (
                                <label className="col-span-2 space-y-0.5">
                                  <span className="text-slate-400">面积透明度 ({st.areaOpacity ?? node.chartConfig?.areaOpacity ?? 0.42})</span>
                                  <input
                                    type="range"
                                    min={0.05}
                                    max={0.95}
                                    step={0.05}
                                    value={st.areaOpacity ?? node.chartConfig?.areaOpacity ?? 0.42}
                                    onChange={(e) => patchSeriesStyle({ areaOpacity: Number(e.target.value) })}
                                    className="w-full accent-sky-400"
                                  />
                                </label>
                              ) : null}
                            </div>
                          ) : effType === 'bar' || effType === 'percentBar' || effType === 'histogram' ? (
                            <div className="grid grid-cols-2 gap-1.5">
                              <label className="space-y-0.5">
                                <span className="text-slate-400">柱宽 (px)</span>
                                <input
                                  type="number"
                                  min={4}
                                  max={50}
                                  value={st.barWidth ?? node.chartConfig?.barWidth ?? 14}
                                  onChange={(e) => patchSeriesStyle({ barWidth: Math.max(4, Number(e.target.value) || 14) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">圆角 (px)</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={20}
                                  value={st.barRadius ?? node.chartConfig?.barRadius ?? 4}
                                  onChange={(e) => patchSeriesStyle({ barRadius: Math.max(0, Number(e.target.value) || 0) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">边框宽 (px)</span>
                                <input
                                  type="number"
                                  min={0}
                                  max={6}
                                  value={st.barBorderWidth ?? node.chartConfig?.barBorderWidth ?? 0}
                                  onChange={(e) => patchSeriesStyle({ barBorderWidth: Math.max(0, Number(e.target.value) || 0) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                              <label className="flex items-end gap-1 pb-1 text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={st.showBarBackground ?? Boolean(node.chartConfig?.showBarBackground)}
                                  onChange={(e) => patchSeriesStyle({ showBarBackground: e.target.checked })}
                                  className="accent-sky-400"
                                />
                                显示背景槽
                              </label>
                            </div>
                          ) : effType === 'scatter' ? (
                            <div className="grid grid-cols-2 gap-1.5">
                              <label className="space-y-0.5">
                                <span className="text-slate-400">点形状</span>
                                <select
                                  value={st.symbolType ?? node.chartConfig?.symbolType ?? 'circle'}
                                  onChange={(e) => patchSeriesStyle({ symbolType: e.target.value as 'circle' | 'rect' | 'triangle' | 'diamond' })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                                >
                                  <option value="circle">圆形</option>
                                  <option value="rect">方形</option>
                                  <option value="triangle">三角</option>
                                  <option value="diamond">菱形</option>
                                </select>
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">点大小 (px)</span>
                                <input
                                  type="number"
                                  min={3}
                                  max={24}
                                  value={st.symbolSize ?? node.chartConfig?.symbolSize ?? 9}
                                  onChange={(e) => patchSeriesStyle({ symbolSize: Math.max(3, Number(e.target.value) || 9) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                            </div>
                          ) : effType === 'candlestick' ? (
                            <div className="flex items-center gap-3">
                              <label className="flex items-center gap-1 text-slate-300">
                                阳线
                                <input
                                  type="color"
                                  value={st.upColor ?? node.chartConfig?.upColor ?? '#22c55e'}
                                  onChange={(e) => patchSeriesStyle({ upColor: e.target.value })}
                                  className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                                />
                              </label>
                              <label className="flex items-center gap-1 text-slate-300">
                                阴线
                                <input
                                  type="color"
                                  value={st.downColor ?? node.chartConfig?.downColor ?? '#ef4444'}
                                  onChange={(e) => patchSeriesStyle({ downColor: e.target.value })}
                                  className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                                />
                              </label>
                            </div>
                          ) : (
                            <label className="block space-y-0.5">
                              <span className="text-slate-400">箱体线宽 (px)</span>
                              <input
                                type="number"
                                min={1}
                                max={6}
                                step={0.5}
                                value={st.boxBorderWidth ?? node.chartConfig?.boxBorderWidth ?? 2}
                                onChange={(e) => patchSeriesStyle({ boxBorderWidth: Math.max(1, Number(e.target.value) || 2) })}
                                className="w-24 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                              />
                            </label>
                          )}
                          <label className="flex items-center gap-1 border-t border-slate-800/80 pt-1 text-slate-300">
                            <input
                              type="checkbox"
                              checked={st.showLabel ?? Boolean(node.chartConfig?.showLabel)}
                              onChange={(e) => patchSeriesStyle({ showLabel: e.target.checked })}
                              className="accent-sky-400"
                            />
                            独立显示数值标签
                          </label>
                        </div>
                      ) : null}
                      </div>
                      )
                    })}
                  </div>
                </div>

                {/* 数据行 */}
                <div className="space-y-1 border-t border-slate-800/80 pt-2">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span>类目数据 ({categories.length} 行)</span>
                      {renderFieldBindBtn('categories', '类目轴数据', 'object', JSON.stringify(categories))}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchChartData({
                          categories: [...categories, `项${categories.length + 1}`],
                          series: seriesList.map((s) => ({ ...s, data: [...s.data, 50] })),
                        })
                      }
                      className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-emerald-400 hover:bg-slate-800"
                    >
                      <Plus className="size-3" /> 行
                    </button>
                  </div>
                  <div className="max-h-44 space-y-1 overflow-x-auto overflow-y-auto pr-0.5">
                    {categories.map((cat, rIdx) => (
                      <div key={`${cat}-${rIdx}`} className="flex items-center gap-1">
                        <input
                          value={cat}
                          onChange={(e) => {
                            const nextCats = categories.map((c, i) => (i === rIdx ? e.target.value : c))
                            patchChartData({ categories: nextCats, series: seriesList })
                          }}
                          className="w-14 shrink-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                        />
                        {seriesList.map((s, sIdx) => (
                          <input
                            key={`${s.name}-${sIdx}`}
                            type="number"
                            title={s.name}
                            value={s.data[rIdx] ?? 0}
                            onChange={(e) => {
                              const val = Number(e.target.value)
                              const nextSeries = seriesList.map((ser, i) =>
                                i === sIdx
                                  ? { ...ser, data: categories.map((_, j) => (j === rIdx ? val : (ser.data[j] ?? 0))) }
                                  : ser,
                              )
                              patchChartData({ categories, series: nextSeries })
                            }}
                            className="w-12 shrink-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-sky-200"
                          />
                        ))}
                        {categories.length > 2 ? (
                          <button
                            type="button"
                            onClick={() =>
                              patchChartData({
                                categories: categories.filter((_, i) => i !== rIdx),
                                series: seriesList.map((s) => ({ ...s, data: s.data.filter((_, i) => i !== rIdx) })),
                              })
                            }
                            className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {kind === 'radar' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>维度 / 上限 / 数值</span>
                    {renderFieldBindBtn('radarItems', '雷达维度', 'object', JSON.stringify(radarItems))}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchChartData({ radarItems: [...radarItems, { name: `维度${radarItems.length + 1}`, max: 100, value: 75 }] })
                    }
                    className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                  >
                    <Plus className="size-3" /> 维度
                  </button>
                </div>
                {radarItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-1">
                    <input
                      value={item.name}
                      onChange={(e) =>
                        patchChartData({
                          radarItems: radarItems.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)),
                        })
                      }
                      className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                    />
                    <input
                      type="number"
                      title="上限"
                      value={item.max}
                      onChange={(e) =>
                        patchChartData({
                          radarItems: radarItems.map((r, i) => (i === idx ? { ...r, max: Number(e.target.value) } : r)),
                        })
                      }
                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-slate-400"
                    />
                    <input
                      type="number"
                      title="数值"
                      value={item.value}
                      onChange={(e) =>
                        patchChartData({
                          radarItems: radarItems.map((r, i) => (i === idx ? { ...r, value: Number(e.target.value) } : r)),
                        })
                      }
                      className={`w-12 rounded border bg-slate-950 px-1 py-0.5 text-right text-[11px] text-sky-200 ${
                        getFieldBinding(`radarItems[${idx}].value`) ? 'border-emerald-500/60' : 'border-slate-700'
                      }`}
                    />
                    {renderFieldBindBtn(
                      `radarItems[${idx}].value`,
                      item.name || `维度 ${idx + 1}`,
                      'number',
                      item.value,
                    )}
                    {radarItems.length > 3 ? (
                      <button
                        type="button"
                        onClick={() => patchChartData({ radarItems: radarItems.filter((_, i) => i !== idx) })}
                        className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {kind === 'scatter' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>X / Y / 气泡大小</span>
                    {renderFieldBindBtn('scatterPoints', '散点坐标', 'object', JSON.stringify(scatterPoints))}
                  </span>
                  <button
                    type="button"
                    onClick={() => patchChartData({ scatterPoints: [...scatterPoints, { x: 50, y: 50, size: 16 }] })}
                    className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                  >
                    <Plus className="size-3" /> 点
                  </button>
                </div>
                {scatterPoints.map((pt, idx) => (
                  <div key={idx} className="flex items-center gap-1">
                    <input
                      type="number"
                      value={pt.x}
                      onChange={(e) =>
                        patchChartData({
                          scatterPoints: scatterPoints.map((p, i) => (i === idx ? { ...p, x: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 flex-1 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-slate-200"
                    />
                    <input
                      type="number"
                      value={pt.y}
                      onChange={(e) =>
                        patchChartData({
                          scatterPoints: scatterPoints.map((p, i) => (i === idx ? { ...p, y: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 flex-1 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-sky-200"
                    />
                    <input
                      type="number"
                      value={pt.size ?? 14}
                      onChange={(e) =>
                        patchChartData({
                          scatterPoints: scatterPoints.map((p, i) => (i === idx ? { ...p, size: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-amber-300"
                    />
                    {renderFieldBindBtn(`scatterPoints[${idx}]`, pt.label || `点 ${idx + 1}`, 'object', JSON.stringify(pt))}
                    {scatterPoints.length > 2 ? (
                      <button
                        type="button"
                        onClick={() => patchChartData({ scatterPoints: scatterPoints.filter((_, i) => i !== idx) })}
                        className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {kind === 'ohlc' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>周期 / 开 / 收 / 低 / 高</span>
                    {renderFieldBindBtn('ohlcRows', 'K线数据', 'object', JSON.stringify(ohlcRows))}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchChartData({
                        ohlcRows: [...ohlcRows, { label: `D${ohlcRows.length + 1}`, open: 30, close: 36, low: 25, high: 42 }],
                      })
                    }
                    className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                  >
                    <Plus className="size-3" /> K线
                  </button>
                </div>
                {ohlcRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-5 gap-1">
                    <input
                      value={row.label}
                      onChange={(e) =>
                        patchChartData({
                          ohlcRows: ohlcRows.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)),
                        })
                      }
                      className="rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-[10px] text-slate-200"
                    />
                    {(['open', 'close', 'low', 'high'] as const).map((field) => (
                      <input
                        key={field}
                        type="number"
                        value={row[field]}
                        onChange={(e) =>
                          patchChartData({
                            ohlcRows: ohlcRows.map((r, i) => (i === idx ? { ...r, [field]: Number(e.target.value) } : r)),
                          })
                        }
                        className="rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[10px] text-sky-200"
                      />
                    ))}
                    <div className="col-span-5 flex justify-end">
                      {renderFieldBindBtn(`ohlcRows[${idx}]`, row.label || `周期 ${idx + 1}`, 'object', JSON.stringify(row))}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {kind === 'boxplot' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>分组（最小 / Q1 / 中位 / Q3 / 最大）</span>
                    {renderFieldBindBtn('boxplotRows', '箱线数据', 'object', JSON.stringify(boxplotRows))}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchChartData({
                        boxplotRows: [...boxplotRows, { label: `分组${boxplotRows.length + 1}`, values: [20, 30, 40, 50, 60] }],
                      })
                    }
                    className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                  >
                    <Plus className="size-3" /> 分组
                  </button>
                </div>
                {boxplotRows.map((row, idx) => (
                  <div key={idx} className="space-y-1 rounded border border-slate-800 bg-slate-950/60 p-1.5">
                    <input
                      value={row.label}
                      onChange={(e) =>
                        patchChartData({
                          boxplotRows: boxplotRows.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)),
                        })
                      }
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-200"
                    />
                    <div className="grid grid-cols-5 gap-1">
                      {row.values.map((v, vIdx) => (
                        <input
                          key={vIdx}
                          type="number"
                          value={v}
                          onChange={(e) => {
                            const nextVals = [...row.values] as [number, number, number, number, number]
                            nextVals[vIdx] = Number(e.target.value)
                            patchChartData({
                              boxplotRows: boxplotRows.map((r, i) => (i === idx ? { ...r, values: nextVals } : r)),
                            })
                          }}
                          className="rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[10px] text-sky-200"
                        />
                      ))}
                    </div>
                    <div className="flex justify-end">
                      {renderFieldBindBtn(`boxplotRows[${idx}]`, row.label || `分组 ${idx + 1}`, 'object', JSON.stringify(row))}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {kind === 'map' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>站点名称 / X / Y</span>
                    {renderFieldBindBtn('mapPoints', '地理点位', 'object', JSON.stringify(mapPoints))}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchChartData({
                        mapPoints: [...mapPoints, { name: `节点${mapPoints.length + 1}`, x: 50, y: 50, value: 80 }],
                      })
                    }
                    className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                  >
                    <Plus className="size-3" /> 站点
                  </button>
                </div>
                {mapPoints.map((pt, idx) => (
                  <div key={idx} className="flex items-center gap-1">
                    <input
                      value={pt.name}
                      onChange={(e) =>
                        patchChartData({
                          mapPoints: mapPoints.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p)),
                        })
                      }
                      className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                    />
                    <input
                      type="number"
                      value={pt.x}
                      onChange={(e) =>
                        patchChartData({
                          mapPoints: mapPoints.map((p, i) => (i === idx ? { ...p, x: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-sky-200"
                    />
                    <input
                      type="number"
                      value={pt.y}
                      onChange={(e) =>
                        patchChartData({
                          mapPoints: mapPoints.map((p, i) => (i === idx ? { ...p, y: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-sky-200"
                    />
                    {renderFieldBindBtn(`mapPoints[${idx}].value`, pt.name || `站点 ${idx + 1}`, 'number', pt.value ?? 0)}
                  </div>
                ))}
              </div>
            ) : null}

            {kind === 'options-list' ? (() => {
              const isMulti = Boolean(node.widgetConfig?.multiple || node.type === 'multi-select' || node.type === 'checkbox-group')
              const cancelable = Boolean(node.widgetConfig?.cancelableWhenSingle)
              const selectedSet = new Set(
                node.selectedOption === undefined
                  ? [optionItems[0]!]
                  : node.selectedOption === ''
                    ? []
                    : isMulti
                      ? node.selectedOption.split(',').map((s) => s.trim()).filter(Boolean)
                      : [node.selectedOption],
              )
              const toggleSelect = (opt: string) => {
                if (isMulti) {
                  const next = new Set(selectedSet)
                  if (next.has(opt)) next.delete(opt)
                  else next.add(opt)
                  onChange({ options: optionItems, selectedOption: Array.from(next).join(',') })
                } else if (selectedSet.has(opt) && cancelable) {
                  onChange({ options: optionItems, selectedOption: '' })
                } else {
                  onChange({ options: optionItems, selectedOption: opt })
                }
              }
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span>选中 / 选项文案（共 {optionItems.length} 项）</span>
                      {renderFieldBindBtn('options', '选项列表', 'object', JSON.stringify(optionItems))}
                      {renderFieldBindBtn('selectedOption', '当前选中值', 'string', node.selectedOption ?? '')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({ options: [...optionItems, `选项${optionItems.length + 1}`] })
                      }
                      className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                    >
                      <Plus className="size-3" /> 选项
                    </button>
                  </div>
                  {optionItems.map((opt, idx) => {
                    const isSel = selectedSet.has(opt)
                    return (
                      <div key={idx} className="flex items-center gap-1">
                        <button
                          type="button"
                          title={isSel ? '当前已选中' : '点击设为选中'}
                          onClick={() => toggleSelect(opt)}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                            isSel
                              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                              : 'border-slate-700 bg-slate-900 text-slate-600 hover:border-slate-500'
                          }`}
                        >
                          {isSel ? '✓' : ''}
                        </button>
                        <input
                          value={opt}
                          onChange={(e) => {
                            const nextVal = e.target.value
                            const nextOpts = optionItems.map((o, i) => (i === idx ? nextVal : o))
                            let nextSelected = node.selectedOption
                            if (isSel) {
                              if (isMulti) {
                                const nextSet = new Set(selectedSet)
                                nextSet.delete(opt)
                                if (nextVal) nextSet.add(nextVal)
                                nextSelected = Array.from(nextSet).join(',')
                              } else {
                                nextSelected = nextVal
                              }
                            }
                            onChange({ options: nextOpts, selectedOption: nextSelected })
                          }}
                          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                        />
                        {renderFieldBindBtn(`options[${idx}]`, opt || `选项 ${idx + 1}`, 'string', opt)}
                        {optionItems.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpts = optionItems.filter((_, i) => i !== idx)
                              const nextSel = isMulti
                                ? Array.from(selectedSet)
                                    .filter((s) => s !== opt)
                                    .join(',')
                                : selectedSet.has(opt)
                                  ? (nextOpts[0] ?? '')
                                  : node.selectedOption
                              onChange({ options: nextOpts, selectedOption: nextSel })
                            }}
                            className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )
            })() : null}

            {kind === 'items-list' ? (() => {
              if (node.type === 'transfer-box') {
                return (
                  <div className="space-y-2">
                    <div className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <span>源数据（共 {widgetItems.length} 项）</span>
                          {renderFieldBindBtn('items', '源数据', 'object', JSON.stringify(widgetItems))}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              widgetConfig: {
                                ...(node.widgetConfig ?? {}),
                                items: [...widgetItems, `设备 ${widgetItems.length + 1}`],
                                states: dynamicStates,
                              },
                            })
                          }
                          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                        >
                          <Plus className="size-3" /> 源数据
                        </button>
                      </div>
                      {widgetItems.map((it, idx) => (
                        <div key={`src-${idx}`} className="flex items-center gap-1">
                          <input
                            value={it}
                            onChange={(e) =>
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.map((v, i) => (i === idx ? e.target.value : v)),
                                  states: dynamicStates,
                                },
                              })
                            }
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                          />
                          <button
                            type="button"
                            title="移至目标数据"
                            onClick={() =>
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.filter((_, i) => i !== idx),
                                  states: [...dynamicStates, it],
                                },
                              })
                            }
                            className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800"
                          >
                            →
                          </button>
                          {renderFieldBindBtn(`items[${idx}]`, it || `源数据 ${idx + 1}`, 'string', it)}
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.filter((_, i) => i !== idx),
                                  states: dynamicStates,
                                },
                              })
                            }
                            className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <span>目标数据（共 {dynamicStates.length} 项）</span>
                          {renderFieldBindBtn('states', '目标数据', 'object', JSON.stringify(dynamicStates))}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              widgetConfig: {
                                ...(node.widgetConfig ?? {}),
                                items: widgetItems,
                                states: [...dynamicStates, `已选设备 ${dynamicStates.length + 1}`],
                              },
                            })
                          }
                          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-emerald-400 hover:bg-slate-800"
                        >
                          <Plus className="size-3" /> 目标数据
                        </button>
                      </div>
                      {dynamicStates.map((it, idx) => (
                        <div key={`dst-${idx}`} className="flex items-center gap-1">
                          <button
                            type="button"
                            title="移回源数据"
                            onClick={() =>
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: [...widgetItems, it],
                                  states: dynamicStates.filter((_, i) => i !== idx),
                                },
                              })
                            }
                            className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-amber-400 hover:bg-slate-800"
                          >
                            ←
                          </button>
                          <input
                            value={it}
                            onChange={(e) =>
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems,
                                  states: dynamicStates.map((v, i) => (i === idx ? e.target.value : v)),
                                },
                              })
                            }
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-emerald-300"
                          />
                          {renderFieldBindBtn(`states[${idx}]`, it || `目标数据 ${idx + 1}`, 'string', it)}
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems,
                                  states: dynamicStates.filter((_, i) => i !== idx),
                                },
                              })
                            }
                            className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              }
              if (node.type === 'carousel') {
                const activeSlide = node.selectedOption ?? widgetItems[0] ?? ''
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span>轮播项（共 {widgetItems.length} 页）</span>
                        {renderFieldBindBtn('items', '轮播项', 'object', JSON.stringify(widgetItems))}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextName = `data${widgetItems.length + 1}`
                          const nextImages = widgetItems.map((_, i) => carouselImages[i] ?? '')
                          nextImages.push('')
                          onChange({
                            widgetConfig: {
                              ...(node.widgetConfig ?? {}),
                              items: [...widgetItems, nextName],
                              frameImages: nextImages,
                            },
                          })
                        }}
                        className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                      >
                        <Plus className="size-3" /> 轮播页
                      </button>
                    </div>
                    {widgetItems.map((slideName, idx) => {
                      const imgUrl = carouselImages[idx] ?? ''
                      const isAct = slideName === activeSlide
                      const patchSlideImage = (nextUrl: string) => {
                        const nextImages = widgetItems.map((_, i) => (i === idx ? nextUrl : (carouselImages[i] ?? '')))
                        onChange({
                          widgetConfig: {
                            ...(node.widgetConfig ?? {}),
                            items: widgetItems,
                            frameImages: nextImages,
                          },
                        })
                      }
                      return (
                        <div key={`slide-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title={isAct ? '当前预览页' : '点击切换预览此页'}
                              onClick={() => onChange({ selectedOption: slideName })}
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                                isAct
                                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                  : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                              }`}
                            >
                              ●
                            </button>
                            <input
                              value={slideName}
                              placeholder={`data${idx + 1}`}
                              onChange={(e) => {
                                const nextName = e.target.value
                                onChange({
                                  ...(isAct ? { selectedOption: nextName } : {}),
                                  widgetConfig: {
                                    ...(node.widgetConfig ?? {}),
                                    items: widgetItems.map((v, i) => (i === idx ? nextName : v)),
                                    frameImages: widgetItems.map((_, i) => carouselImages[i] ?? ''),
                                  },
                                })
                              }}
                              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                            />
                            {renderFieldBindBtn(`items[${idx}]`, slideName || `第 ${idx + 1} 页`, 'string', slideName)}
                            {widgetItems.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextItems = widgetItems.filter((_, i) => i !== idx)
                                  const nextImages = widgetItems
                                    .map((_, i) => carouselImages[i] ?? '')
                                    .filter((_, i) => i !== idx)
                                  onChange({
                                    ...(isAct ? { selectedOption: nextItems[0] ?? '' } : {}),
                                    widgetConfig: {
                                      ...(node.widgetConfig ?? {}),
                                      items: nextItems,
                                      frameImages: nextImages,
                                    },
                                  })
                                }}
                                className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                              >
                                <Trash2 className="size-3" />
                              </button>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1">
                            <input
                              value={imgUrl.startsWith('data:') ? '已上传本地图片' : imgUrl}
                              readOnly={imgUrl.startsWith('data:')}
                              placeholder="背景图 URL（backImage）或点击上传"
                              onChange={(e) => patchSlideImage(e.target.value)}
                              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-300 placeholder:text-slate-600"
                            />
                            <label className="cursor-pointer rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800">
                              上传
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0]
                                  if (!file) return
                                  const reader = new FileReader()
                                  reader.onload = () => {
                                    if (typeof reader.result === 'string') patchSlideImage(reader.result)
                                  }
                                  reader.readAsDataURL(file)
                                  e.target.value = ''
                                }}
                              />
                            </label>
                            {imgUrl ? (
                              <button
                                type="button"
                                onClick={() => patchSlideImage('')}
                                className="rounded border border-slate-700 px-1 py-0.5 text-[10px] text-slate-400 hover:text-rose-400"
                              >
                                清空
                              </button>
                            ) : null}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              }
              const isCollapse = node.type === 'collapse-panel'
              const isDynamic = node.type === 'dynamic-panel'
              const isTimeline = node.type === 'timeline-box'
              const expandedTitle = node.widgetConfig?.collapsed
                ? ''
                : (node.selectedOption ?? (widgetItems[0]?.split('|')[0] || ''))
              const activeState = node.widgetConfig?.activeState ?? dynamicStates[0] ?? ''
              const activeTimeline = node.selectedOption ?? widgetItems[0] ?? ''
              return (
                <div className="space-y-1.5">
                  {isDynamic ? (
                    <div className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                      <div className="text-[10px] text-slate-400">当前激活状态（外层页签）</div>
                      <div className="flex flex-wrap gap-1">
                        {dynamicStates.map((st, si) => {
                          const isAct = st === activeState
                          return (
                            <button
                              key={`${st}-${si}`}
                              type="button"
                              onClick={() =>
                                onChange({
                                  widgetConfig: {
                                    ...(node.widgetConfig ?? {}),
                                    states: dynamicStates,
                                    activeState: st,
                                  },
                                })
                              }
                              className={`rounded border px-2 py-0.5 text-[10px] transition ${
                                isAct
                                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                  : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                              }`}
                            >
                              {st}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span>
                        {isCollapse
                          ? `折叠分组（共 ${widgetItems.length} 项）`
                          : isDynamic
                            ? `内层卡片数据（共 ${widgetItems.length} 项）`
                            : isTimeline
                              ? `时间节点（共 ${widgetItems.length} 项）`
                              : `条目列表（共 ${widgetItems.length} 项）`}
                      </span>
                      {renderFieldBindBtn('items', '条目数据', 'object', JSON.stringify(widgetItems))}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          widgetConfig: {
                            ...(node.widgetConfig ?? {}),
                            items: [
                              ...widgetItems,
                              isCollapse
                                ? `分组${widgetItems.length + 1}|展开内容说明`
                                : isDynamic
                                  ? `设备 #${widgetItems.length + 1}|正常`
                                  : isTimeline
                                    ? `16:00 事件${widgetItems.length + 1}`
                                    : `条目${widgetItems.length + 1}`,
                            ],
                          },
                        })
                      }
                      className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                    >
                      <Plus className="size-3" /> {isCollapse ? '分组' : isDynamic ? '卡片' : isTimeline ? '节点' : '条目'}
                    </button>
                  </div>
                  {widgetItems.map((it, idx) => {
                    if (isDynamic) {
                      const sepIdx = it.indexOf('|')
                      const cardTitle = sepIdx >= 0 ? it.slice(0, sepIdx) : it
                      const cardVal = sepIdx >= 0 ? it.slice(sepIdx + 1) : ''
                      return (
                        <div key={idx} className="flex items-center gap-1">
                          <input
                            value={cardTitle}
                            placeholder="卡片标题"
                            onChange={(e) => {
                              const nextT = e.target.value
                              const nextItem = cardVal ? `${nextT}|${cardVal}` : nextT
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.map((v, i) => (i === idx ? nextItem : v)),
                                },
                              })
                            }}
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                          />
                          <input
                            value={cardVal}
                            placeholder="数值/状态"
                            onChange={(e) => {
                              const nextV = e.target.value
                              const nextItem = nextV ? `${cardTitle}|${nextV}` : cardTitle
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.map((v, i) => (i === idx ? nextItem : v)),
                                },
                              })
                            }}
                            className="w-20 shrink-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-sky-300 placeholder:text-slate-600"
                          />
                          {widgetItems.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                onChange({
                                  widgetConfig: {
                                    ...(node.widgetConfig ?? {}),
                                    items: widgetItems.filter((_, i) => i !== idx),
                                  },
                                })
                              }
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          ) : null}
                        </div>
                      )
                    }
                    if (isTimeline) {
                      const spIdx = it.indexOf(' ')
                      const timeStr = spIdx > 0 ? it.slice(0, spIdx) : ''
                      const evStr = spIdx > 0 ? it.slice(spIdx + 1) : it
                      const isAct = it === activeTimeline
                      return (
                        <div key={idx} className="flex items-center gap-1">
                          <button
                            type="button"
                            title={isAct ? '当前高亮节点' : '点击设为高亮节点'}
                            onClick={() => onChange({ selectedOption: it })}
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                              isAct
                                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                            }`}
                          >
                            ●
                          </button>
                          <input
                            value={timeStr}
                            placeholder="时间"
                            onChange={(e) => {
                              const nextTime = e.target.value.replace(/\s+/g, '')
                              const nextItem = nextTime ? `${nextTime} ${evStr}` : evStr
                              onChange({
                                ...(isAct ? { selectedOption: nextItem } : {}),
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.map((v, i) => (i === idx ? nextItem : v)),
                                },
                              })
                            }}
                            className="w-16 shrink-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-sky-300 placeholder:text-slate-600"
                          />
                          <input
                            value={evStr}
                            placeholder="事件描述"
                            onChange={(e) => {
                              const nextEv = e.target.value
                              const nextItem = timeStr ? `${timeStr} ${nextEv}` : nextEv
                              onChange({
                                ...(isAct ? { selectedOption: nextItem } : {}),
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.map((v, i) => (i === idx ? nextItem : v)),
                                },
                              })
                            }}
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                          />
                          {renderFieldBindBtn(`items[${idx}]`, it || `条目 ${idx + 1}`, 'string', it)}
                          {widgetItems.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                onChange({
                                  widgetConfig: {
                                    ...(node.widgetConfig ?? {}),
                                    items: widgetItems.filter((_, i) => i !== idx),
                                  },
                                })
                              }
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          ) : null}
                        </div>
                      )
                    }
                    if (!isCollapse) {
                      return (
                        <div key={idx} className="flex items-center gap-1">
                          <input
                            value={it}
                            onChange={(e) =>
                              onChange({
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.map((v, i) => (i === idx ? e.target.value : v)),
                                },
                              })
                            }
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                          />
                          {renderFieldBindBtn(`items[${idx}]`, it || `条目 ${idx + 1}`, 'string', it)}
                          {widgetItems.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                onChange({
                                  widgetConfig: {
                                    ...(node.widgetConfig ?? {}),
                                    items: widgetItems.filter((_, i) => i !== idx),
                                  },
                                })
                              }
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          ) : null}
                        </div>
                      )
                    }
                    const sepIdx = it.indexOf('|')
                    const pTitle = sepIdx >= 0 ? it.slice(0, sepIdx) : it
                    const pBody = sepIdx >= 0 ? it.slice(sepIdx + 1) : ''
                    const isExp = pTitle === expandedTitle
                    return (
                      <div key={idx} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title={isExp ? '当前已展开（点击收起）' : '点击设为默认展开'}
                            onClick={() =>
                              onChange({
                                selectedOption: isExp ? '' : pTitle,
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems,
                                  collapsed: isExp,
                                },
                              })
                            }
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                              isExp
                                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                : 'border-slate-700 bg-slate-950 text-slate-500 hover:border-slate-500'
                            }`}
                          >
                            {isExp ? '▾' : '▸'}
                          </button>
                          <input
                            value={pTitle}
                            placeholder="分组标题"
                            onChange={(e) => {
                              const nextTitle = e.target.value
                              const nextItem = pBody ? `${nextTitle}|${pBody}` : nextTitle
                              onChange({
                                ...(isExp ? { selectedOption: nextTitle } : {}),
                                widgetConfig: {
                                  ...(node.widgetConfig ?? {}),
                                  items: widgetItems.map((v, i) => (i === idx ? nextItem : v)),
                                },
                              })
                            }}
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                          />
                          {renderFieldBindBtn(`items[${idx}]`, it || `条目 ${idx + 1}`, 'string', it)}
                          {widgetItems.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                onChange({
                                  widgetConfig: {
                                    ...(node.widgetConfig ?? {}),
                                    items: widgetItems.filter((_, i) => i !== idx),
                                  },
                                })
                              }
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          ) : null}
                        </div>
                        <input
                          value={pBody}
                          placeholder="展开内容文案（可选）"
                          onChange={(e) => {
                            const nextBody = e.target.value
                            const nextItem = nextBody ? `${pTitle}|${nextBody}` : pTitle
                            onChange({
                              widgetConfig: {
                                ...(node.widgetConfig ?? {}),
                                items: widgetItems.map((v, i) => (i === idx ? nextItem : v)),
                              },
                            })
                          }}
                          className="w-full rounded border border-slate-800 bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-slate-400 placeholder:text-slate-600"
                        />
                        <div className="flex justify-end">
                          {renderFieldBindBtn(`items[${idx}]`, pTitle || `分组 ${idx + 1}`, 'string', it)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })() : null}

            {kind === 'table-columns' ? (() => {
              const parsedCols = tableCols.map((raw) => {
                const idx = raw.indexOf('/')
                return idx > 0
                  ? { group: raw.slice(0, idx), label: raw.slice(idx + 1) }
                  : { group: '', label: raw }
              })
              const commitCols = (next: Array<{ group: string; label: string }>) => {
                onChange({
                  tableColumns: next.map((c) => (c.group.trim() ? `${c.group.trim()}/${c.label}` : c.label)),
                })
              }
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span>分组表头（可选） / 列标题</span>
                      {renderFieldBindBtn('tableColumns', '表头列定义', 'object', JSON.stringify(tableCols))}
                      {renderFieldBindBtn('tableRows', '行数据', 'object', '[]')}
                    </span>
                    <button
                      type="button"
                      onClick={() => commitCols([...parsedCols, { group: '', label: `列${parsedCols.length + 1}` }])}
                      className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                    >
                      <Plus className="size-3" /> 添加列
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    相邻列填写相同「分组名」即自动合并为多级复合表头
                  </div>
                  {parsedCols.map((col, idx) => (
                    <div key={idx} className="flex items-center gap-1">
                      <input
                        value={col.group}
                        placeholder="分组(可选)"
                        onChange={(e) =>
                          commitCols(parsedCols.map((c, i) => (i === idx ? { ...c, group: e.target.value } : c)))
                        }
                        className="w-20 shrink-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-sky-300 placeholder:text-slate-600"
                      />
                      <input
                        value={col.label}
                        placeholder="列标题"
                        onChange={(e) =>
                          commitCols(parsedCols.map((c, i) => (i === idx ? { ...c, label: e.target.value } : c)))
                        }
                        className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                      />
                      {renderFieldBindBtn(`tableColumns[${idx}]`, col.label || `列 ${idx + 1}`, 'string', col.label)}
                      {parsedCols.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => commitCols(parsedCols.filter((_, i) => i !== idx))}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              )
            })() : null}

            {kind === 'pipeline' ? (
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">是否流动</span>
                    {renderFieldBindBtn('flowEnabled', '是否流动', 'string', String(node.flowEnabled ?? false))}
                  </div>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(node.flowEnabled)}
                      onChange={(e) => onChange({ flowEnabled: e.target.checked })}
                      className="accent-sky-500"
                    />
                    <span>{node.flowEnabled ? '流动' : '不流动'}</span>
                  </label>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">流速</span>
                    {renderFieldBindBtn('flowSpeed', '流速', 'number', node.flowSpeed ?? 1)}
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={node.flowSpeed ?? 1}
                    onChange={(e) => {
                      const next = Number(e.target.value)
                      onChange({ flowSpeed: Number.isFinite(next) ? Math.max(0, next) : 0 })
                    }}
                    placeholder="1"
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('flowSpeed') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
              </div>
            ) : null}

            {kind === 'generic' ? (
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">
                      {node.type === 'color-picker' ? '当前颜色值' : '当前值'}
                    </span>
                    {renderFieldBindBtn('value', '当前值', 'string', node.text ?? '')}
                  </div>
                  {node.type === 'color-picker' ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={node.text?.startsWith('#') && node.text.length === 7 ? node.text : '#38bdf8'}
                        onChange={(e) => onChange({ text: e.target.value })}
                        className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
                      />
                      <input
                        value={node.text ?? '#38bdf8'}
                        onChange={(e) => onChange({ text: e.target.value })}
                        className={`min-w-0 flex-1 rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                          getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                        }`}
                      />
                    </div>
                  ) : (
                    <input
                      value={node.text ?? ''}
                      onChange={(e) => onChange({ text: e.target.value })}
                      placeholder="输入静态值，或点右侧 🔗 单独绑定"
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">占位提示</span>
                    {renderFieldBindBtn('placeholder', '占位提示', 'string', node.placeholder ?? '')}
                  </div>
                  <input
                    value={node.placeholder ?? ''}
                    onChange={(e) => onChange({ placeholder: e.target.value })}
                    placeholder="请输入…"
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('placeholder') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
              </div>
            ) : null}
          </div>
        )}
      </section>

      {fieldBindingTarget ? (
        isAssetDesignMode ? (
          <PropertyBindingDialog
            key={`${node.id}-field-${fieldBindingTarget.property}`}
            open
            title={`${node.name || '组件'} · ${fieldBindingTarget.label}`}
            targetProperty={fieldBindingTarget.property}
            valueType={fieldBindingTarget.valueType}
            defaultValue={fieldBindingTarget.defaultValue}
            availableProps={availableIconProps}
            initialAttrs={
              getFieldBinding(fieldBindingTarget.property)?.sourceId?.split(',').filter(Boolean) ?? []
            }
            initialExpression={getFieldBinding(fieldBindingTarget.property)?.expression}
            onCreateProp={onCreateIconProp}
            onClose={() => setFieldBindingTarget(null)}
            onConfirm={(res) => {
              saveFieldBinding(fieldBindingTarget.property, res)
              setFieldBindingTarget(null)
            }}
          />
        ) : (
          <DataSourceBindingDialog
            key={`${node.id}-ds-field-${fieldBindingTarget.property}`}
            open
            title={`${node.name || '组件'} · ${fieldBindingTarget.label}`}
            targetProperty={fieldBindingTarget.property}
            valueType={fieldBindingTarget.valueType}
            initialBinding={getFieldBinding(fieldBindingTarget.property)}
            onClose={() => setFieldBindingTarget(null)}
            onConfirm={(slot) => {
              saveFieldDataSourceBinding(fieldBindingTarget.property, slot)
              setFieldBindingTarget(null)
            }}
          />
        )
      ) : null}

      {dialogOpen ? (
        isAssetDesignMode ? (
          <PropertyBindingDialog
            key={`${node.id}-dataModel`}
            open
            title={`${node.name || '组件'} · 数据`}
            targetProperty="dataModel"
            valueType={kind === 'scalar' ? 'number' : 'object'}
            defaultValue={kind === 'scalar' ? node.value : JSON.stringify(getCurrentStaticPayload())}
            availableProps={availableIconProps}
            initialAttrs={boundAttrs}
            initialExpression={chartData.transformExpr}
            onCreateProp={onCreateIconProp}
            onClose={() => setDialogOpen(false)}
            onConfirm={(res) => {
              patchChartData({
                sourceMode: res.boundAttrs.length > 0 ? 'property' : 'static',
                boundAttr: res.boundAttrs.join(','),
                transformExpr: res.expression || undefined,
              })
              setDialogOpen(false)
            }}
          />
        ) : (
          <DataSourceBindingDialog
            key={`${node.id}-ds-dataModel`}
            open
            title={`${node.name || '组件'} · 数据模型`}
            targetProperty="dataModel"
            valueType={kind === 'scalar' ? 'number' : 'object'}
            initialBinding={chartData.bindingSlot}
            onClose={() => setDialogOpen(false)}
            onConfirm={(slot) => {
              patchChartData({
                sourceMode: slot ? 'datasource' : 'static',
                boundAttr: '',
                bindingSlot: slot ?? undefined,
                transformExpr: slot?.expression || undefined,
              })
              setDialogOpen(false)
            }}
          />
        )
      ) : null}
    </div>
  )
}
