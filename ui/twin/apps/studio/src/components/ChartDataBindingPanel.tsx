import { NumberInput } from '@/components/NumberInput'
import type { BindingSlot, CustomProperty, Node2D } from '@twin-studio/schema'
import { DEFAULT_TIMELINE_ITEMS, GradientColorPicker, normalizeCollapseDataModel, normalizeCompassAngle, normalizeTimelineData, parseTimelinePayload, resolveCollapseDataModel, serializeTimelineItem, timelineItemsToStrings, type CollapseDataNode } from '@twin-studio/engine-2d'
import { Code2, Link2, Plus, SlidersHorizontal, Table2, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { DataSourceBindingDialog, formatBindingSlotSummary } from '@/components/DataSourceBindingDialog'
import { PropertyBindingDialog } from '@/components/PropertyBindingDialog'
import { useI18n } from '@/providers/I18nProvider'
import { useResourceStore } from '@/store/resource-store'
import { LegendDataEditor, SideMenuTreeDataEditor, TopMenuTreeDataEditor } from '@/components/MenuTreeDataEditors'
import { ButtonGroupDataEditor } from '@/components/ButtonGroupDataEditor'
import { SelectDataEditor } from '@/components/SelectDataEditor'
import { RotatePanelDataEditor } from '@/components/RotatePanelDataEditor'
import { TimelineDataEditor } from '@/components/TimelineDataEditor'
import { CarouselDataEditor } from '@/components/CarouselDataEditor'
import { MultiSelectDataEditor } from '@/components/MultiSelectDataEditor'
import { TemplateSelectDataEditor } from '@/components/TemplateSelectDataEditor'
import { CategoryTreeDataEditor } from '@/components/CategoryTreeDataEditor'
import { buttonGroupDataToOptions, categoryDataToItems, createDefaultSelectData, normalizeSelectData, parseSelectPayload, resolveSelectConfig, resolveSelectValue, selectDataToOptions, categoryDataToTree, createDefaultButtonGroupData, createDefaultTopMenuData, getAreaOptions, getMultiSelectOptions, getTemplateSelectOptions, getWidgetDataEditorKind, normalizeAreaOptions, normalizeMultiSelectOptions, normalizeTemplateSelectOptions, normalizeButtonGroupData, normalizeCarouselItemStyle, normalizeCarouselLabelStyle, normalizeCategoryData, normalizeSideMenuData, normalizeTopMenuData, legendDataToItems, normalizeLegendData, normalizeWeatherKey, parseButtonGroupPayload, resolveButtonGroupConfig, resolveLegendData, sideMenuDataToItems, sideMenuDataToTree, topMenuDataToFlatLabels } from '@twin-studio/engine-2d'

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
  | 'button-group-list'
  | 'select-options'
  | 'items-list'
  | 'side-menu-tree'
  | 'top-menu-tree'
  | 'category-nav-tree'
  | 'collapse-model'
  | 'table-columns'
  | 'pipeline'
  | 'calendar-dates'
  | 'timeline-items'
  | 'generic'
  | 'none'

function resolveDataEditorKind(type: Node2D['type']): DataEditorKind {
  return getWidgetDataEditorKind(type)
}

function FlopValueInput({
  value,
  onCommit,
  className,
}: {
  value: number
  onCommit: (text: string) => void
  className: string
}) {
  const [text, setText] = useState(() => (Number.isFinite(value) ? String(value) : '0'))
  useEffect(() => {
    setText((prev) => {
      const trimmed = prev.trim()
      if (trimmed !== '' && Number.isFinite(Number(trimmed)) && Number(trimmed) === value) return prev
      return Number.isFinite(value) ? String(value) : '0'
    })
  }, [value])
  return (
    <input
      type="text"
      inputMode="decimal"
      value={text}
      onChange={(e) => {
        const next = e.target.value
        setText(next)
        const trimmed = next.trim()
        if (trimmed === '') return
        const n = Number(trimmed)
        if (Number.isFinite(n)) onCommit(next)
      }}
      className={className}
    />
  )
}

function normalizeTopMenuPayloadItem(value: unknown): string {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>
    const label = String(rec.displayName ?? rec.name ?? rec.label ?? rec.title ?? '').trim()
    if (!label) return ''
    const childrenRaw = Array.isArray(rec.children)
      ? rec.children
      : Array.isArray(rec.dataModel)
        ? rec.dataModel
        : []
    const children = childrenRaw.map(normalizeTopMenuPayloadItem).filter(Boolean)
    const next: Record<string, unknown> = { displayName: label }
    if (rec.tag !== undefined) next.tag = rec.tag
    if (rec.sceneURL !== undefined) next.sceneURL = rec.sceneURL
    if (rec.permission !== undefined) next.permission = rec.permission
    if (Array.isArray(rec.refDatas)) next.refDatas = rec.refDatas.map(String)
    if (rec.visible === false) next.visible = false
    if (rec.disabled === true) next.disabled = true
    if (rec.icon !== undefined) next.icon = rec.icon
    if (rec.itemStyle !== undefined) next.itemStyle = rec.itemStyle
    if (rec.iconStyle !== undefined) next.iconStyle = rec.iconStyle
    if (rec.labelStyle !== undefined) next.labelStyle = rec.labelStyle
    if (rec.badgeStyle !== undefined) next.badgeStyle = rec.badgeStyle
    if (rec.dropDownIconStyle !== undefined) next.dropDownIconStyle = rec.dropDownIconStyle
    if (children.length > 0) next.children = children
    return JSON.stringify(next)
  }
  return String(value ?? '').trim()
}

function normalizeRotatePanelItemPayload(value: unknown): string {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>
    const label = String(rec.displayName ?? rec.label ?? rec.name ?? rec.title ?? '').trim()
    if (!label) return ''
    const angleRaw = rec.offsetAngle ?? rec.angle
    const angle = Number(angleRaw)
    const hasExtra = ['disabled', 'icon', 'iconStyle', 'selectStyle'].some(
      (key) => rec[key] !== undefined && rec[key] !== '',
    )
    if (hasExtra) {
      const next: Record<string, unknown> = { displayName: label }
      if (rec.disabled !== undefined) next.disabled = Boolean(rec.disabled)
      if (rec.icon !== undefined) next.icon = rec.icon
      if (angleRaw !== undefined && Number.isFinite(angle)) next.offsetAngle = angle
      if (rec.iconStyle !== undefined) next.iconStyle = rec.iconStyle
      if (rec.selectStyle !== undefined) next.selectStyle = rec.selectStyle
      return JSON.stringify(next)
    }
    return angleRaw !== undefined && Number.isFinite(angle) ? `${label}|${angle}` : label
  }
  return String(value ?? '').trim()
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
    valueType: 'number' | 'string' | 'boolean' | 'object'
    defaultValue: string | number | boolean
  } | null>(null)
  const [expandedSeriesIdx, setExpandedSeriesIdx] = useState<number | null>(null)
  const { locale } = useI18n()
  const L = (zh: string, enText: string) => (locale === 'en-US' ? enText : zh)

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
    valueType: 'number' | 'string' | 'boolean' | 'object',
    defaultValue: string | number | boolean,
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
  if (kind === 'none') {
    return (
      <div className="rounded border border-dashed border-slate-700 bg-slate-950/50 p-3 text-center text-[11px] text-slate-500">
        {L('该组件未定义数据绑定模型', 'No data binding model defined for this component')}
      </div>
    )
  }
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
  const areaOptionItems = node.type === 'area-select' ? getAreaOptions(node) : []
  const widgetItems =
    node.widgetConfig?.items && node.widgetConfig.items.length > 0
      ? node.widgetConfig.items
      : node.type === 'collapse-panel'
          ? ['设备运行参数|进水温度 12.4℃，出水压力 0.42 MPa', '能耗统计指标|当日用电 1,280 kWh', '告警联动规则|暂无活动告警']
          : node.type === 'legend'
            ? ['正常', '预警', '告警', '离线']
            : node.type === 'timeline-box'
              ? DEFAULT_TIMELINE_ITEMS.map(serializeTimelineItem)
              : node.type === 'transfer-box'
                ? ['1# 冷机', '2# 水泵', '4# 冷却塔']
                : node.type === 'carousel'
                  ? ['page1', 'page2', 'page3']
                  : node.type === 'rotate-panel'
                    ? locale === 'en-US'
                      ? ['Panel 1', 'Panel 2', 'Panel 3', 'Panel 4', 'Panel 5', 'Panel 6']
                      : ['面板 1', '面板 2', '面板 3', '面板 4', '面板 5', '面板 6']
                    : node.type === 'top-menu'
                      ? locale === 'en-US'
                        ? ['Menu1|Menu1_0,Menu1_1,Menu1_2', 'Menu2', 'Menu3|Menu3_0,Menu3_1']
                        : ['菜单1|菜单1_0,菜单1_1,菜单1_2', '菜单2', '菜单3|菜单3_0,菜单3_1']
                      : node.type === 'tab-box'
                      ? ['Tab1', 'Tab2', 'Tab3']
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
        if (node.type === 'compass') {
          return { value: normalizeCompassAngle(node.widgetConfig?.angle) ?? 0 }
        }
        if (node.type === 'flop') {
          return { value: node.value }
        }
        return node.type === 'count-card' || node.type === 'input-number' || node.type === 'button'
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
      case 'select-options': {
        const data = normalizeSelectData(node.dropdownData ?? node.options, createDefaultSelectData())
        const selected = resolveSelectValue(
          node.selectedOption,
          data,
          Boolean(resolveSelectConfig(node.widgetConfig ?? {}).invalidValueVisible),
        )
        return {
          options: data.map((item) => ({ value: item.value, label: item.label })),
          selectedOption: selected.value,
        }
      }
      case 'button-group-list': {
        const data = normalizeButtonGroupData(
          node.widgetConfig?.buttonGroupData ?? node.options,
          createDefaultButtonGroupData(locale),
        )
        return {
          data,
          options: buttonGroupDataToOptions(data),
          selectedOption: node.selectedOption ?? '',
          valueMode: Boolean(resolveButtonGroupConfig(node.widgetConfig ?? {}).valueMode),
        }
      }
      case 'options-list':
        if (node.type === 'multi-select') {
          return { options: getMultiSelectOptions(node), selectedOption: node.selectedOption ?? '' }
        }
        if (node.type === 'tpl-select') {
          return { options: getTemplateSelectOptions(node), selectedOption: node.selectedOption ?? '' }
        }
        if (node.type === 'area-select') {
          return {
            options: areaOptionItems,
            selectedOption: node.selectedOption ?? areaOptionItems[0]?.value ?? '',
          }
        }
        return { options: optionItems, selectedOption: node.selectedOption ?? optionItems[0] ?? '' }
      case 'collapse-model':
        return { dataModel: resolveCollapseDataModel(node) }
      case 'category-nav-tree':
        return {
          data: categoryDataToTree(normalizeCategoryData(node.widgetConfig?.categoryData ?? node.widgetConfig?.items)),
          selectedOption: node.selectedOption ?? '',
        }
      case 'side-menu-tree':
        return {
          data: sideMenuDataToTree(normalizeSideMenuData(node.widgetConfig?.sideMenuData ?? node.widgetConfig?.items)),
          selectedOption: node.selectedOption ?? '',
        }
      case 'top-menu-tree':
        return {
          data: normalizeTopMenuData(node.widgetConfig?.topMenuData ?? node.widgetConfig?.items),
          selectedOption: node.selectedOption ?? '',
        }
      case 'items-list':
        if (node.type === 'legend') {
          return { items: resolveLegendData(node.widgetConfig ?? {}) }
        }
        if (node.type === 'tab-box') {
          return { items: widgetItems, selectedOption: node.selectedOption ?? widgetItems[0] ?? '' }
        }
        if (node.type === 'rotate-panel') {
          return { items: widgetItems, selectedOption: node.selectedOption ?? '' }
        }
        if (node.type === 'top-menu') {
          return { items: widgetItems, selectedOption: node.selectedOption ?? '' }
        }
        if (node.type === 'transfer-box') {
          return {
            source: widgetItems,
            target: dynamicStates,
          }
        }
        if (node.type === 'carousel') {
          const itemStyles = node.widgetConfig?.carouselItemStyles ?? []
          const itemLabelStyles = node.widgetConfig?.carouselItemLabelStyles ?? []
          return widgetItems.map((name, idx) => ({
            name,
            backImage: carouselImages[idx] ?? '',
            itemStyle: itemStyles[idx] ?? {},
            labelStyle: itemLabelStyles[idx] ?? {},
          }))
        }
        return { items: widgetItems }
      case 'timeline-items':
        return {
          dataModel: normalizeTimelineData(widgetItems, []),
          selectedOption: node.selectedOption ?? '',
        }
      case 'calendar-dates':
        return {
          dates: Array.isArray(node.widgetConfig?.dates) ? node.widgetConfig!.dates : [],
        }
      case 'table-columns':
        return { columns: tableCols }
      case 'pipeline':
        return { flowEnabled: node.flowEnabled ?? false, flowSpeed: node.flowSpeed ?? 1 }
      default:
        if (node.type === 'weather-ctrl') {
          return { code: node.widgetConfig?.activeWeather ?? 'sunny' }
        }
        if (node.type === 'toggle-button' || node.type === 'switch') {
          return { checked: Boolean(node.checked) }
        }
        if (node.type === 'text-box') return { value: node.text ?? '' }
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
        if (node.type === 'compass') {
          const angle = normalizeCompassAngle(parsed) ?? 0
          onChange({ value: angle, widgetConfig: { ...(node.widgetConfig ?? {}), angle } as Node2D['widgetConfig'] })
        } else if (node.type === 'flop') {
          onChange({
            value: parsed,
            widgetConfig: { ...(node.widgetConfig ?? {}), content: String(parsed) } as Node2D['widgetConfig'],
          })
        } else {
          onChange({ value: parsed })
        }
      } else if (kind === 'scalar' && parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown> & { value?: unknown; min?: number; max?: number; unit?: string }
        if (node.type === 'compass') {
          const angle = normalizeCompassAngle(obj)
          if (angle === undefined) {
            setJsonError(L('指南针 JSON 需为角度数字或包含 value / angle / heading 的对象', 'Compass JSON must be a numeric angle or an object containing value / angle / heading'))
            return
          }
          onChange({ value: angle, widgetConfig: { ...(node.widgetConfig ?? {}), angle } as Node2D['widgetConfig'] })
        } else if (node.type === 'flop') {
          const raw = obj.value !== undefined ? obj.value : obj.content
          if (raw === undefined || raw === null) {
            setJsonError(L('数字翻牌器 JSON 需包含 value 当前值', 'Flop JSON must contain value'))
            return
          }
          const text = String(raw)
          const n = Number(text)
          onChange({
            ...(text.trim() !== '' && Number.isFinite(n) ? { value: n } : {}),
            widgetConfig: {
              ...(node.widgetConfig ?? {}),
              content: text,
            } as Node2D['widgetConfig'],
          })
        } else if (node.type === 'count-card' || node.type === 'input-number' || node.type === 'button') {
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
        if (node.type === 'tpl-select') {
          const obj = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown })
            : null
          const raw = Array.isArray(parsed) ? parsed : obj?.options ?? obj?.dropdownData
          const nextOpts = normalizeTemplateSelectOptions(raw)
          if (!Array.isArray(raw) || (nextOpts.length === 0 && raw.length > 0)) {
            setJsonError(L('模板单选 JSON 需为 [{ label, value }] 数组或包含 options/dropdownData 数组的对象', 'Template select JSON must be an array of { label, value } or an object with options/dropdownData'))
            return
          }
          onChange({
            dropdownData: nextOpts,
            options: nextOpts.map((o) => o.label),
            ...(obj && typeof obj.selectedOption === 'string' ? { selectedOption: obj.selectedOption } : {}),
          })
        } else if (node.type === 'multi-select') {
          const obj = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown })
            : null
          const raw = Array.isArray(parsed) ? parsed : obj?.options ?? obj?.dropdownData
          const nextOpts = normalizeMultiSelectOptions(raw)
          if (!Array.isArray(raw) || (nextOpts.length === 0 && raw.length > 0)) {
            setJsonError(L('多项选择 JSON 需为 [{ label, value }] 数组或包含 options/dropdownData 数组的对象', 'Multiple select JSON must be an array of { label, value } or an object with options/dropdownData'))
            return
          }
          onChange({
            dropdownData: nextOpts,
            options: nextOpts.map((o) => o.label),
            ...(obj && typeof obj.selectedOption === 'string' ? { selectedOption: obj.selectedOption } : {}),
          })
        } else if (node.type === 'area-select') {
          const obj = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown })
            : null
          const raw = Array.isArray(parsed) ? parsed : obj?.options ?? obj?.dropdownData
          if (!Array.isArray(raw)) {
            setJsonError(L('分区下拉 JSON 需为 [{ label, value }] 数组或包含 options/dropdownData 数组的对象', 'Area select JSON must be an array of { label, value } or an object with options/dropdownData'))
            return
          }
          const nextOpts = normalizeAreaOptions(raw)
          if (nextOpts.length === 0 && raw.length > 0) {
            setJsonError(L('每项需包含 label 和 value', 'Each item needs label and value'))
            return
          }
          onChange({
            dropdownData: nextOpts,
            options: nextOpts.map((o) => o.label),
            ...(obj && typeof obj.selectedOption === 'string' ? { selectedOption: obj.selectedOption } : {}),
          })
        } else if (Array.isArray(parsed)) {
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
      } else if (kind === 'select-options') {
        const model = parseSelectPayload(parsed)
        if (!model) {
          setJsonError(
            L(
              '单项选择 JSON 需为选项数组或包含 dropdownData / options 数组的对象',
              'Single select JSON must be an array or an object containing dropdownData / options array',
            ),
          )
          return
        }
        const existing = normalizeSelectData(node.dropdownData ?? node.options, [])
        const existingIcons = new Map(existing.map((item) => [item.value, item.icon]))
        const nextData = model.data.map((item) => ({
          ...item,
          icon: existingIcons.get(item.value) ?? existing.find((prev) => prev.label === item.label)?.icon ?? '',
        }))
        onChange({
          ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
          dropdownData: nextData,
          options: selectDataToOptions(nextData),
        } as Partial<Node2D>)
        setJsonError(null)
        setEditFormat('table')
        return
      } else if (kind === 'button-group-list') {
        const model = parseButtonGroupPayload(parsed)
        if (!model) {
          setJsonError(
            L(
              '按钮组 JSON 需为按钮数组或包含 dataModel / options / items 数组的对象',
              'Button group JSON must be an array or an object containing dataModel / options / items array',
            ),
          )
          return
        }
        onChange({
          ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            buttonGroupData: model.data,
            options: model.options,
          } as Node2D['widgetConfig'],
        })
        setJsonError(null)
        setEditFormat('table')
        return
      } else if (kind === 'collapse-model') {
        const raw =
          Array.isArray(parsed)
            ? parsed
            : parsed && typeof parsed === 'object'
              ? (parsed as { dataModel?: unknown }).dataModel ?? parsed
              : undefined
        if (raw === undefined) {
          setJsonError(L('折叠面板 JSON 需为数组或包含 dataModel 数组的对象', 'Collapse JSON must be an array or an object containing a dataModel array'))
          return
        }
        onChange({
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            dataModel: normalizeCollapseDataModel(raw, []),
          },
        })
      } else if (kind === 'category-nav-tree') {
        let raw: unknown = parsed
        let selectedOption: string | undefined
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const obj = parsed as Record<string, unknown>
          raw = obj.dataModel ?? obj.items ?? obj.datas ?? obj.data
          if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
          else if (Array.isArray(obj.selectedOption)) selectedOption = obj.selectedOption.map(String).join(',')
          else if (typeof obj.selected === 'string') selectedOption = obj.selected
          else if (Array.isArray(obj.selected)) selectedOption = obj.selected.map(String).join(',')
        }
        if (!Array.isArray(raw)) {
          setJsonError(L('分类导航 JSON 需为节点数组或包含 data/items 数组的对象', 'Category nav JSON must be an array or an object containing data/items array'))
          return
        }
        const nodes = normalizeCategoryData(raw, [])
        onChange({
          ...(selectedOption !== undefined ? { selectedOption } : {}),
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            categoryData: nodes,
            items: categoryDataToItems(nodes),
          },
        })
        setJsonError(null)
        setEditFormat('table')
        return
      } else if (kind === 'top-menu-tree') {
        let raw: unknown = parsed
        let selectedOption: string | undefined
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const obj = parsed as Record<string, unknown>
          raw = obj.dataModel ?? obj.items ?? obj.datas ?? obj.data
          if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
          else if (typeof obj.selected === 'string') selectedOption = obj.selected
          else if (obj.selected && typeof obj.selected === 'object') {
            const sel = obj.selected as Record<string, unknown>
            selectedOption = String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
          }
        }
        if (!Array.isArray(raw) && typeof raw !== 'string') {
          setJsonError(L('顶部导航 JSON 需为节点数组或包含 data/items 数组的对象', 'Top menu JSON must be an array or an object containing data/items array'))
          return
        }
        const nodes = normalizeTopMenuData(raw, createDefaultTopMenuData())
        onChange({
          ...(selectedOption !== undefined ? { selectedOption } : {}),
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            topMenuData: nodes,
            items: topMenuDataToFlatLabels(nodes),
          },
        })
        setJsonError(null)
        setEditFormat('table')
        return
      } else if (kind === 'side-menu-tree') {
        let raw: unknown = parsed
        let selectedOption: string | undefined
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const obj = parsed as Record<string, unknown>
          raw = obj.dataModel ?? obj.items ?? obj.datas ?? obj.data
          if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
          else if (typeof obj.selected === 'string') selectedOption = obj.selected
          else if (obj.selected && typeof obj.selected === 'object') {
            const sel = obj.selected as Record<string, unknown>
            selectedOption = String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
          }
        }
        if (!Array.isArray(raw)) {
          setJsonError(L('侧边导航 JSON 需为节点数组或包含 data/items 数组的对象', 'Side menu JSON must be an array or an object containing data/items array'))
          return
        }
        const nodes = normalizeSideMenuData(raw, [])
        onChange({
          ...(selectedOption !== undefined ? { selectedOption } : {}),
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            sideMenuData: nodes,
            items: sideMenuDataToItems(nodes),
          },
        })
        setJsonError(null)
        setEditFormat('table')
        return
      } else if (kind === 'items-list') {
        if (node.type === 'legend') {
          let rawItems: unknown[] | null = null
          if (Array.isArray(parsed)) {
            rawItems = parsed
          } else if (parsed && typeof parsed === 'object') {
            const obj = parsed as Record<string, unknown>
            if (Array.isArray(obj.items)) rawItems = obj.items
            else if (Array.isArray(obj.dataModel)) rawItems = obj.dataModel
            else if (Array.isArray(obj.data)) rawItems = obj.data
            else if (Array.isArray(obj.datas)) rawItems = obj.datas
          }
          if (!rawItems) {
            setJsonError(L('图例 JSON 需为数组或包含 items / dataModel 数组的对象', 'Legend JSON must be an array or an object with an items/dataModel array'))
            return
          }
          const nextLegendData = normalizeLegendData(rawItems, [])
          if (nextLegendData.length === 0) {
            setJsonError(L('图例数据不能为空', 'Legend data cannot be empty'))
            return
          }
          onChange({
            widgetConfig: {
              ...(node.widgetConfig ?? {}),
              legendData: nextLegendData,
              items: legendDataToItems(nextLegendData),
            },
          })
          setJsonError(null)
          setEditFormat('table')
          return
        }
        if (node.type === 'top-menu') {
          let rawItems: unknown[] | null = null
          let selected: string | undefined
          let selectedItem: string | undefined
          if (Array.isArray(parsed)) {
            rawItems = parsed
          } else if (parsed && typeof parsed === 'object') {
            const obj = parsed as Record<string, unknown>
            if (Array.isArray(obj.items)) rawItems = obj.items
            else if (Array.isArray(obj.dataModel)) rawItems = obj.dataModel
            if (typeof obj.selectedOption === 'string') selected = obj.selectedOption
            else if (typeof obj.selected === 'string') selected = obj.selected
            else if (obj.selected && typeof obj.selected === 'object') {
              const sel = obj.selected as Record<string, unknown>
              selected = String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
            }
          }
          if (!rawItems) {
            setJsonError(L('顶部导航 JSON 需为数组或包含 items/dataModel 数组的对象', 'Menu JSON must be an array or an object with items/dataModel array'))
            return
          }
          const items = rawItems.map(normalizeTopMenuPayloadItem).filter(Boolean)
          selectedItem = selected
          onChange({
            widgetConfig: { ...(node.widgetConfig ?? {}), items },
            ...(selectedItem !== undefined
              ? { selectedOption: selectedItem }
              : items.length > 0 && !(node.selectedOption && items.includes(node.selectedOption))
                ? { selectedOption: selectedItem ?? '' }
                : {}),
          })
          setJsonError(null)
          setEditFormat('table')
          return
        }
        if (node.type === 'rotate-panel') {
          const normalizeRotateItem = normalizeRotatePanelItemPayload
          let rawItems: unknown[] | null = null
          let selected: string | undefined
          if (Array.isArray(parsed)) {
            rawItems = parsed
          } else if (parsed && typeof parsed === 'object') {
            const obj = parsed as Record<string, unknown>
            if (Array.isArray(obj.items)) rawItems = obj.items
            else if (Array.isArray(obj.dataModel)) rawItems = obj.dataModel
            if (typeof obj.selectedOption === 'string') selected = obj.selectedOption
            else if (typeof obj.selected === 'string') selected = obj.selected
            else if (obj.selected && typeof obj.selected === 'object') {
              const sel = obj.selected as Record<string, unknown>
              selected = String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
            }
          }
          if (!rawItems) {
            setJsonError(L('旋转面板 JSON 需为数组或包含 items/dataModel 数组的对象', 'Rotate panel JSON must be an array or an object with items/dataModel array'))
            return
          }
          const items = rawItems.map(normalizeRotateItem).filter(Boolean)
          onChange({
            widgetConfig: { ...(node.widgetConfig ?? {}), items },
            ...(selected !== undefined
              ? { selectedOption: selected }
              : items.length > 0 && !(node.selectedOption && items.includes(node.selectedOption))
                ? { selectedOption: items[0] }
                : {}),
          })
          setJsonError(null)
          setEditFormat('table')
          return
        }
        if (node.type === 'transfer-box' && parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const obj = parsed as { source?: unknown[]; target?: unknown[]; sourceData?: unknown[]; targetData?: unknown[]; items?: unknown[]; states?: unknown[] }
          const src = Array.isArray(obj.source) ? obj.source : Array.isArray(obj.sourceData) ? obj.sourceData : Array.isArray(obj.items) ? obj.items : null
          const dst = Array.isArray(obj.target) ? obj.target : Array.isArray(obj.targetData) ? obj.targetData : Array.isArray(obj.states) ? obj.states : null
          if (!src && !dst) {
            setJsonError('穿梭框 JSON 需包含 source 或 target 数组')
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
        const carouselObj =
          !Array.isArray(parsed) && parsed && typeof parsed === 'object'
            ? (parsed as { items?: unknown; dataModel?: unknown; selectedOption?: unknown })
            : null
        const carouselArray = Array.isArray(parsed)
          ? parsed
          : Array.isArray(carouselObj?.items)
            ? (carouselObj!.items as unknown[])
            : Array.isArray(carouselObj?.dataModel)
              ? (carouselObj!.dataModel as unknown[])
              : null
        if (node.type === 'carousel' && carouselArray) {
          const nextNames: string[] = []
          const nextImages: string[] = []
          const nextStyles: ReturnType<typeof normalizeCarouselItemStyle>[] = []
          const nextLabelStyles: ReturnType<typeof normalizeCarouselLabelStyle>[] = []
          for (let i = 0; i < carouselArray.length; i++) {
            const v = carouselArray[i]
            if (v && typeof v === 'object') {
              const rec = v as {
                name?: unknown
                title?: unknown
                displayName?: unknown
                label?: unknown
                backImage?: unknown
                image?: unknown
                backgroundImage?: unknown
                itemStyle?: unknown
                labelStyle?: unknown
              }
              nextNames.push(
                String(rec.name ?? rec.title ?? rec.displayName ?? rec.label ?? `page${i + 1}`).trim() ||
                  `page${i + 1}`,
              )
              nextImages.push(
                typeof rec.backImage === 'string'
                  ? rec.backImage
                  : typeof rec.image === 'string'
                    ? rec.image
                    : typeof rec.backgroundImage === 'string'
                      ? rec.backgroundImage
                      : '',
              )
              nextStyles.push(normalizeCarouselItemStyle(rec.itemStyle))
              nextLabelStyles.push(normalizeCarouselLabelStyle(rec.labelStyle))
            } else {
              const s = String(v).trim()
              if (s) {
                nextNames.push(s)
                nextImages.push('')
                nextStyles.push({})
                nextLabelStyles.push({})
              }
            }
          }
          const nextSelected =
            carouselObj && typeof carouselObj.selectedOption === 'string' ? carouselObj.selectedOption : undefined
          onChange({
            ...(nextSelected !== undefined ? { selectedOption: nextSelected } : {}),
            widgetConfig: {
              ...(node.widgetConfig ?? {}),
              items: nextNames,
              frameImages: nextImages,
              carouselItemStyles: nextStyles,
              carouselItemLabelStyles: nextLabelStyles,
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
                const rec = v as { title?: unknown; name?: unknown; label?: unknown; displayName?: unknown; value?: unknown }
                if (node.type === 'tab-box') {
                  return String(rec.label ?? rec.displayName ?? rec.title ?? rec.name ?? '').trim()
                }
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
          onChange({
            widgetConfig: { ...(node.widgetConfig ?? {}), ...patch },
            ...(node.type === 'tab-box' && typeof (obj as { selectedOption?: unknown }).selectedOption === 'string'
              ? { selectedOption: (obj as { selectedOption: string }).selectedOption }
              : {}),
          })
        } else {
          setJsonError('JSON 结构与当前组件数据类型不匹配')
          return
        }
      } else if (kind === 'timeline-items') {
        const model = parseTimelinePayload(parsed)
        if (!model) {
          setJsonError(L('时间轴 JSON 需为节点数组或包含 dataModel / items 数组的对象', 'Timeline JSON must be an array or an object containing dataModel/items array'))
          return
        }
        onChange({
          ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            items: timelineItemsToStrings(model.items),
          },
        })
        setJsonError(null)
        setEditFormat('table')
        return
      } else if (kind === 'calendar-dates') {
        let datesRaw: unknown[] | null = null
        if (Array.isArray(parsed)) {
          datesRaw = parsed
        } else if (parsed && typeof parsed === 'object') {
          const obj = parsed as Record<string, unknown>
          if (Array.isArray(obj.dates)) datesRaw = obj.dates
          else if (Array.isArray(obj.value)) datesRaw = obj.value
        }
        if (!datesRaw) {
          setJsonError(L('日历 JSON 需为日期数组或包含 dates 数组的对象', 'Calendar JSON must be a date array or an object with dates array'))
          return
        }
        const dates = datesRaw
          .map((v) => {
            if (typeof v === 'string') return v.trim()
            if (v instanceof Date && !Number.isNaN(v.getTime())) {
              return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`
            }
            return ''
          })
          .filter(Boolean)
        onChange({
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            dates,
          },
        })
        setJsonError(null)
        setEditFormat('table')
        return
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
        if (node.type === 'weather-ctrl') {
          const raw = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as { code?: unknown; activeWeather?: unknown; value?: unknown }).code ??
              (parsed as { activeWeather?: unknown }).activeWeather ??
              (parsed as { value?: unknown }).value
            : parsed
          const nextWeather = normalizeWeatherKey(raw)
          if (!nextWeather) {
            setJsonError(L('天气控制 JSON 需为天气标识（sunny/snow/rain/wind/thunder/sand/fog）或包含 code 的对象，如 {"code":"sand"}', 'Weather JSON must be a weather key (sunny/snow/rain/wind/thunder/sand/fog) or an object with code, e.g. {"code":"sand"}'))
            return
          }
          onChange({
            widgetConfig: { ...(node.widgetConfig ?? {}), activeWeather: nextWeather },
          })
        } else if (node.type === 'toggle-button' || node.type === 'switch') {
          if (typeof parsed === 'boolean') {
            onChange({ checked: parsed })
          } else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'checked' in parsed) {
            const raw = (parsed as { checked?: unknown }).checked
            const checked =
              typeof raw === 'boolean'
                ? raw
                : !['false', '0', '', 'off', 'no'].includes(String(raw ?? '').trim().toLowerCase())
            onChange({ checked })
          } else {
            setJsonError(L('开关/切换按钮 JSON 需为 boolean 或包含 checked 布尔字段的对象', 'Switch JSON must be a boolean or an object with a boolean checked field'))
            return
          }
        } else if (node.type === 'text-box' && parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const obj = parsed as { value?: unknown; text?: unknown }
          if ('value' in obj) {
            onChange({ text: obj.value === null || obj.value === undefined ? '' : String(obj.value) })
          } else if ('text' in obj) {
            onChange({ text: obj.text === null || obj.text === undefined ? '' : String(obj.text) })
          } else {
            setJsonError(L('文本盒 JSON 需包含 value 字段', 'Text box JSON must contain a value field'))
            return
          }
        } else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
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
                    <NumberInput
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
                    <NumberInput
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
                    <NumberInput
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
                    <NumberInput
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
                    <NumberInput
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
                    <NumberInput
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
                    <NumberInput
                      value={node.maxValue ?? 100}
                      onChange={(e) => onChange({ maxValue: Number(e.target.value) })}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('maxValue') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                </div>
              ) : node.type === 'compass' ? (() => {
                const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
                const angle = normalizeCompassAngle(wc.angle) ?? 0
                const patchAngle = (next: number) => {
                  const normalized = normalizeCompassAngle(next) ?? 0
                  onChange({
                    value: normalized,
                    widgetConfig: { ...(node.widgetConfig ?? {}), angle: normalized } as Node2D['widgetConfig'],
                  })
                }
                return (
                  <div className="space-y-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] text-slate-400">{L('方向角度 (value)', 'Heading Angle (value)')}</span>
                        {renderFieldBindBtn('value', L('方向角度', 'Heading Angle'), 'number', angle)}
                      </div>
                      <NumberInput
                        step={1}
                        value={angle}
                        onChange={(e) => {
                          const n = Number(e.target.value)
                          if (Number.isFinite(n)) patchAngle(n)
                        }}
                        className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                          getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                        }`}
                      />
                      <div className="text-[9px] leading-3 text-slate-500">
                        {L('角度单位 °；0=北，90=东，180=南，270=西，可绑定任意角度数值。', 'Degrees; 0=North, 90=East, 180=South, 270=West. Bind any numeric angle.')}
                      </div>
                    </div>
                  </div>
                )
              })() : node.type === 'flop' ? (() => {
                return (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('当前数值', 'Current Value')}</span>
                      {renderFieldBindBtn('value', L('当前数值', 'Current Value'), 'number', node.value)}
                    </div>
                    <FlopValueInput
                      value={node.value}
                      onCommit={(text) => {
                        const next = Number(text.trim())
                        if (!Number.isFinite(next)) return
                        onChange({
                          value: next,
                          widgetConfig: {
                            ...(node.widgetConfig ?? {}),
                            content: text,
                          } as Node2D['widgetConfig'],
                        })
                      }}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                )
              })() : node.type === 'count-card' || node.type === 'button' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">当前数值</span>
                    {renderFieldBindBtn('value', '当前数值', 'number', node.value)}
                  </div>
                  <NumberInput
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
                    <NumberInput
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
                    <NumberInput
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
                    <NumberInput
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
                  <NumberInput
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
                  <NumberInput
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
                  <NumberInput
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
                  <NumberInput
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
                    <NumberInput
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
                      <NumberInput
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
                                <NumberInput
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
                                <NumberInput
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
                                <NumberInput
                                  min={4}
                                  max={50}
                                  value={st.barWidth ?? node.chartConfig?.barWidth ?? 14}
                                  onChange={(e) => patchSeriesStyle({ barWidth: Math.max(4, Number(e.target.value) || 14) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">圆角 (px)</span>
                                <NumberInput
                                  min={0}
                                  max={20}
                                  value={st.barRadius ?? node.chartConfig?.barRadius ?? 4}
                                  onChange={(e) => patchSeriesStyle({ barRadius: Math.max(0, Number(e.target.value) || 0) })}
                                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                                />
                              </label>
                              <label className="space-y-0.5">
                                <span className="text-slate-400">边框宽 (px)</span>
                                <NumberInput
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
                                <NumberInput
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
                                <GradientColorPicker
                                  value={st.upColor ?? node.chartConfig?.upColor ?? '#22c55e'}
                                  fallback="#22c55e"
                                  onChange={(next) => patchSeriesStyle({ upColor: next })}
                                  className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                                />
                              </label>
                              <label className="flex items-center gap-1 text-slate-300">
                                阴线
                                <GradientColorPicker
                                  value={st.downColor ?? node.chartConfig?.downColor ?? '#ef4444'}
                                  fallback="#ef4444"
                                  onChange={(next) => patchSeriesStyle({ downColor: next })}
                                  className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                                />
                              </label>
                            </div>
                          ) : (
                            <label className="block space-y-0.5">
                              <span className="text-slate-400">箱体线宽 (px)</span>
                              <NumberInput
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
                          <NumberInput
                            key={`${s.name}-${sIdx}`}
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
                    <NumberInput
                      title="上限"
                      value={item.max}
                      onChange={(e) =>
                        patchChartData({
                          radarItems: radarItems.map((r, i) => (i === idx ? { ...r, max: Number(e.target.value) } : r)),
                        })
                      }
                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-slate-400"
                    />
                    <NumberInput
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
                    <NumberInput
                      value={pt.x}
                      onChange={(e) =>
                        patchChartData({
                          scatterPoints: scatterPoints.map((p, i) => (i === idx ? { ...p, x: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 flex-1 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-slate-200"
                    />
                    <NumberInput
                      value={pt.y}
                      onChange={(e) =>
                        patchChartData({
                          scatterPoints: scatterPoints.map((p, i) => (i === idx ? { ...p, y: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 flex-1 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-sky-200"
                    />
                    <NumberInput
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
                      <NumberInput
                        key={field}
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
                        <NumberInput
                          key={vIdx}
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
                    <NumberInput
                      value={pt.x}
                      onChange={(e) =>
                        patchChartData({
                          mapPoints: mapPoints.map((p, i) => (i === idx ? { ...p, x: Number(e.target.value) } : p)),
                        })
                      }
                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-sky-200"
                    />
                    <NumberInput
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

            {kind === 'timeline-items' ? (
              <TimelineDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderFieldBindBtn} />
            ) : null}

            {kind === 'calendar-dates' ? (() => {
              const allDates = Array.isArray(node.widgetConfig?.dates) ? node.widgetConfig.dates.map(String) : []
              const multiple = Boolean(node.widgetConfig?.multiple)
              const dates = multiple ? allDates : allDates.slice(0, 1)
              const today = new Date()
              const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
              const patchDates = (next: string[]) =>
                onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), dates: next } })
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{L(`日期（共 ${dates.length} 项）`, `Dates (${dates.length})`)}</span>
                    {(!multiple && dates.length === 0) || multiple ? (
                      <button
                        type="button"
                        onClick={() => patchDates(multiple ? [...dates, todayKey] : [todayKey])}
                        className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                      >
                        <Plus className="size-3" /> {L('日期', 'Date')}
                      </button>
                    ) : null}
                  </div>
                  {dates.length === 0 ? (
                    <div className="rounded border border-dashed border-slate-800 py-1.5 text-center text-[10px] text-slate-500">{L('空', 'Empty')}</div>
                  ) : (
                    <div className="space-y-1">
                      {dates.map((date, idx) => (
                        <div key={`${idx}-${date}`} className="flex items-center gap-1">
                          <button
                            type="button"
                            title={L('点击设为当前日期', 'Set as current date')}
                            onClick={() => onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), dates: [date, ...dates.filter((_, i) => i !== idx)] } })}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-700 bg-slate-900 text-[10px] text-slate-500 hover:border-sky-500 hover:text-sky-300"
                          >
                            {idx === 0 ? '●' : ''}
                          </button>
                          <input
                            value={date}
                            placeholder="YYYY-MM-DD"
                            onChange={(e) => patchDates(dates.map((v, i) => (i === idx ? e.target.value : v)))}
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                          />
                          {renderFieldBindBtn(`dates[${idx}]`, date || `${L('日期', 'Date')} ${idx + 1}`, 'string', date)}
                          {multiple ? (
                            <button
                              type="button"
                              onClick={() => patchDates(dates.filter((_, i) => i !== idx))}
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })() : null}

            {kind === 'options-list' ? (() => {
              if (node.type === 'tpl-select') {
                return (
                  <TemplateSelectDataEditor
                    node={node}
                    onChange={onChange}
                    locale={locale}
                    renderBind={renderFieldBindBtn}
                  />
                )
              }
              if (node.type === 'multi-select') {
                return (
                  <MultiSelectDataEditor
                    node={node}
                    onChange={onChange}
                    locale={locale}
                    renderBind={renderFieldBindBtn}
                  />
                )
              }
              if (node.type === 'area-select') {
                const selectedVal = node.selectedOption ?? areaOptionItems[0]?.value ?? ''
                const patchOptions = (next: Array<{ label: string; value: string; icon?: string }>, selectedOption?: string) =>
                  onChange({
                    dropdownData: next,
                    options: next.map((o) => o.label),
                    ...(selectedOption !== undefined ? { selectedOption } : {}),
                  })
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{L('选项', 'Options')}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const n = areaOptionItems.length + 1
                          const next = [...areaOptionItems, { label: `分区${n}`, value: `area_${n}` }]
                          patchOptions(next, selectedVal || next[0]?.value)
                        }}
                        className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                      >
                        <Plus className="size-3" /> {L('选项', 'Option')}
                      </button>
                    </div>
                    {areaOptionItems.map((opt, idx) => {
                      const isSel = opt.value === selectedVal
                      return (
                        <div key={`${opt.value}-${idx}`} className="flex items-center gap-1">
                          <button
                            type="button"
                            title={isSel ? L('当前已选中', 'Selected') : L('点击设为选中', 'Select')}
                            onClick={() => patchOptions(areaOptionItems, opt.value)}
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                              isSel
                                ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                : 'border-slate-700 bg-slate-900 text-slate-600 hover:border-slate-500'
                            }`}
                          >
                            {isSel ? '✓' : ''}
                          </button>
                          <input
                            value={opt.label}
                            placeholder={L('选项名称', 'Option Label')}
                            onChange={(e) => {
                              const nextLabel = e.target.value
                              const next = areaOptionItems.map((o, i) => (i === idx ? { ...o, label: nextLabel } : o))
                              patchOptions(next)
                            }}
                            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                          />
                          {renderFieldBindBtn(
                            `options[${idx}]`,
                            opt.label || `${L('选项', 'Option')} ${idx + 1}`,
                            'object',
                            JSON.stringify({ label: opt.label, value: opt.value, ...(opt.icon ? { icon: opt.icon } : {}) }),
                          )}
                          {areaOptionItems.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => {
                                const next = areaOptionItems.filter((_, i) => i !== idx)
                                const nextSelected = isSel ? (next[0]?.value ?? '') : selectedVal
                                patchOptions(next, nextSelected)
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
              }
              const isMulti = Boolean(node.widgetConfig?.multiple || node.type === 'checkbox-group')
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

            {kind === 'select-options' ? (
              <SelectDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderFieldBindBtn} />
            ) : null}

            {kind === 'button-group-list' ? (
              <ButtonGroupDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderFieldBindBtn} />
            ) : null}

            {kind === 'category-nav-tree' ? (
              <CategoryTreeDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderFieldBindBtn} />
            ) : null}

            {kind === 'top-menu-tree' ? (
              <TopMenuTreeDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderFieldBindBtn} />
            ) : null}

            {kind === 'side-menu-tree' ? (
              <SideMenuTreeDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderFieldBindBtn} />
            ) : null}

            {kind === 'collapse-model' ? (() => {
              const dataModel = resolveCollapseDataModel(node)
              const saveDataModel = (next: CollapseDataNode[]) => {
                onChange({
                  widgetConfig: { ...(node.widgetConfig ?? {}), dataModel: next },
                })
              }
              const renderRows = (
                list: CollapseDataNode[],
                setList: (next: CollapseDataNode[]) => void,
                depth = 0,
              ): React.ReactNode =>
                list.map((item, idx) => {
                  const updateItem = (patch: Partial<CollapseDataNode>) =>
                    setList(list.map((row, i) => (i === idx ? { ...row, ...patch } : row)))
                  const children = item.children ?? []
                  return (
                    <div key={idx} className="space-y-1" style={{ marginLeft: depth * 12 }}>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title={L('展开状态', 'Expand state')}
                          onClick={() => updateItem({ expand: !item.expand })}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                            item.expand
                              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                              : 'border-slate-700 bg-slate-950 text-slate-500'
                          }`}
                        >
                          {item.expand ? '▾' : '▸'}
                        </button>
                        <input
                          value={item.displayName}
                          placeholder={L('面板名称', 'Panel Name')}
                          onChange={(e) => updateItem({ displayName: e.target.value })}
                          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                        />
                        <button
                          type="button"
                          title={L('添加子面板', 'Add child panel')}
                          onClick={() =>
                            updateItem({
                              children: [...children, { displayName: `Panel${idx + 1}-${children.length + 1}`, expand: false }],
                            })
                          }
                          className="rounded border border-slate-700 px-1 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          title={L('删除', 'Delete')}
                          onClick={() => setList(list.filter((_, i) => i !== idx))}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                      {children.length > 0
                        ? renderRows(
                            children,
                            (nextChildren) => updateItem({ children: nextChildren }),
                            depth + 1,
                          )
                        : null}
                    </div>
                  )
                })
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{L(`折叠面板（共 ${dataModel.length} 项）`, `Collapse panels (${dataModel.length})`)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        saveDataModel([
                          ...dataModel,
                          { displayName: `Panel${dataModel.length + 1}`, expand: false },
                        ])
                      }
                      className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                    >
                      <Plus className="size-3" /> {L('面板', 'Panel')}
                    </button>
                  </div>
                  <div className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                    {dataModel.length === 0 ? (
                      <div className="py-1 text-center text-[10px] text-slate-500">{L('空', 'Empty')}</div>
                    ) : (
                      renderRows(dataModel, saveDataModel)
                    )}
                  </div>
                </div>
              )
            })() : null}

            {kind === 'items-list' ? (() => {
              if (node.type === 'legend') {
                return (
                  <LegendDataEditor
                    node={node}
                    onChange={onChange}
                    locale={locale}
                    renderBind={renderFieldBindBtn}
                  />
                )
              }
              if (node.type === 'top-menu') {
                const parseTopEntry = (raw: string) => {
                  const trimmed = raw.trim()
                  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
                    try {
                      const obj = JSON.parse(trimmed) as Record<string, unknown>
                      const label = String(obj.displayName ?? obj.name ?? obj.label ?? obj.title ?? '').trim()
                      const children = (Array.isArray(obj.children) ? obj.children : Array.isArray(obj.dataModel) ? obj.dataModel : [])
                        .map((c) => {
                          if (typeof c === 'string') return c
                          if (c && typeof c === 'object') {
                            const cr = c as Record<string, unknown>
                            return String(cr.displayName ?? cr.name ?? cr.label ?? cr.title ?? '').trim()
                          }
                          return String(c ?? '').trim()
                        })
                        .filter(Boolean)
                      return { label: label || L('菜单', 'Menu'), children, obj }
                    } catch {
                      // fall through
                    }
                  }
                  const sep = trimmed.indexOf('|')
                  const label = sep >= 0 ? trimmed.slice(0, sep).trim() : trimmed
                  const children = sep >= 0 ? trimmed.slice(sep + 1).split(/[,，]/).map((x) => x.trim()).filter(Boolean) : []
                  return { label, children, obj: undefined as Record<string, unknown> | undefined }
                }
                const selectedLabel = (node.selectedOption ?? '').trim()
                const updateTopItem = (idx: number, label: string, children: string[]) => {
                  const prevRaw = widgetItems[idx] ?? ''
                  const prev = parseTopEntry(prevRaw)
                  let nextValue: string
                  if (prev.obj) {
                    nextValue = JSON.stringify({ ...prev.obj, displayName: label, children })
                  } else {
                    nextValue = children.length > 0 ? `${label}|${children.join(',')}` : label
                  }
                  const next = widgetItems.map((v, i) => (i === idx ? nextValue : v))
                  const shouldMoveSelected = selectedLabel === prev.label && label !== prev.label
                  onChange({
                    widgetConfig: { ...(node.widgetConfig ?? {}), items: next },
                    ...(shouldMoveSelected ? { selectedOption: label } : {}),
                  })
                }
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{L(`菜单数据（共 ${widgetItems.length} 项）`, `Menu Data (${widgetItems.length})`)}</span>
                        {renderFieldBindBtn('dataModel', L('菜单数据', 'Menu Data'), 'object', JSON.stringify(widgetItems))}
                        {renderFieldBindBtn('selectedOption', L('当前选中项', 'Selected Item'), 'string', selectedLabel)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            widgetConfig: {
                              ...(node.widgetConfig ?? {}),
                              items: [...widgetItems, L(`菜单 ${widgetItems.length + 1}`, `Menu ${widgetItems.length + 1}`)],
                            },
                            ...(!selectedLabel && widgetItems.length === 0
                              ? { selectedOption: L('菜单 1', 'Menu 1') }
                              : {}),
                          })
                        }
                        className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                      >
                        <Plus className="size-3" /> {L('菜单', 'Menu')}
                      </button>
                    </div>
                    {widgetItems.map((raw, idx) => {
                      const parsed = parseTopEntry(raw)
                      const isActive = selectedLabel === parsed.label
                      return (
                        <div key={`top-menu-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title={isActive ? L('当前选中', 'Selected') : L('设为选中', 'Select')}
                              onClick={() => onChange({ selectedOption: parsed.label })}
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                                isActive
                                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                  : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                              }`}
                            >
                              {isActive ? '●' : ''}
                            </button>
                            <input
                              value={parsed.label}
                              placeholder={L('菜单名称', 'Menu Name')}
                              onChange={(e) => updateTopItem(idx, e.target.value, parsed.children)}
                              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                            />
                            {renderFieldBindBtn(`items[${idx}]`, parsed.label || `${L('菜单', 'Menu')} ${idx + 1}`, 'string', raw)}
                            {widgetItems.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = widgetItems.filter((_, i) => i !== idx)
                                  const nextSelected = isActive ? parseTopEntry(next[0] ?? '').label : selectedLabel
                                  onChange({
                                    widgetConfig: { ...(node.widgetConfig ?? {}), items: next },
                                    selectedOption: nextSelected,
                                  })
                                }}
                                className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                              >
                                <Trash2 className="size-3" />
                              </button>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="w-12 shrink-0 text-[9px] text-slate-500">{L('子项', 'Children')}</span>
                            <input
                              value={parsed.children.join(', ')}
                              placeholder={L('子项1, 子项2', 'Child1, Child2')}
                              onChange={(e) =>
                                updateTopItem(
                                  idx,
                                  parsed.label,
                                  e.target.value
                                    .split(/[,，]/)
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                )
                              }
                              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-300"
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              }
              if (node.type === 'rotate-panel') {
                return (
                  <RotatePanelDataEditor
                    node={node}
                    onChange={onChange}
                    locale={locale}
                    renderBind={renderFieldBindBtn}
                  />
                )
              }
              if (node.type === 'transfer-box') {
                return (
                  <div className="space-y-2">
                    <div className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>源数据（共 {widgetItems.length} 项）</span>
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
                          {renderFieldBindBtn(`source[${idx}]`, it || `源数据 ${idx + 1}`, 'string', it)}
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
                        <span>目标数据（共 {dynamicStates.length} 项）</span>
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
                          {renderFieldBindBtn(`target[${idx}]`, it || `目标数据 ${idx + 1}`, 'string', it)}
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
                return (
                  <CarouselDataEditor
                    node={node}
                    onChange={onChange}
                    locale={locale}
                    renderBind={renderFieldBindBtn}
                  />
                )
              }
              const isCollapse = node.type === 'collapse-panel'
              const isTimeline = node.type === 'timeline-box'
              const expandedTitle = node.widgetConfig?.collapsed
                ? ''
                : (node.selectedOption ?? (widgetItems[0]?.split('|')[0] || ''))
              const activeTimeline = node.selectedOption ?? widgetItems[0] ?? ''
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span>
                        {isCollapse
                          ? `折叠分组（共 ${widgetItems.length} 项）`
                          : isTimeline
                              ? `时间节点（共 ${widgetItems.length} 项）`
                              : `条目列表（共 ${widgetItems.length} 项）`}
                      </span>
                      {renderFieldBindBtn('items', '条目数据', 'object', JSON.stringify(widgetItems))}
                      {node.type === 'tab-box'
                        ? renderFieldBindBtn('selectedOption', '当前标签', 'string', node.selectedOption ?? widgetItems[0] ?? '')
                        : null}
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
                                : isTimeline
                                    ? `16:00 事件${widgetItems.length + 1}`
                                    : `条目${widgetItems.length + 1}`,
                            ],
                          },
                        })
                      }
                      className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
                    >
                      <Plus className="size-3" /> {isCollapse ? '分组' : isTimeline ? '节点' : '条目'}
                    </button>
                  </div>
                  {widgetItems.map((it, idx) => {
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
                      const isTabActive = node.type === 'tab-box' && (node.selectedOption ?? widgetItems[0]) === it
                      return (
                        <div key={idx} className="flex items-center gap-1">
                          {node.type === 'tab-box' ? (
                            <button
                              type="button"
                              title={isTabActive ? L('当前标签页', 'Active tab') : L('点击设为当前标签页', 'Set as active tab')}
                              onClick={() => onChange({ selectedOption: it })}
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] transition ${
                                isTabActive
                                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                                  : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
                              }`}
                            >
                              ●
                            </button>
                          ) : null}
                          <input
                            value={it}
                            onChange={(e) =>
                              onChange({
                                ...(node.type === 'tab-box' && isTabActive ? { selectedOption: e.target.value } : {}),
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
                  <NumberInput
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
              node.type === 'textarea' ? (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('当前值', 'Current Value')}</span>
                      {renderFieldBindBtn('value', L('当前值', 'Current Value'), 'string', node.text ?? '')}
                    </div>
                    <textarea
                      rows={3}
                      value={node.text ?? ''}
                      onChange={(e) => onChange({ text: e.target.value })}
                      placeholder={L('输入静态值，或点右侧单独绑定', 'Enter static value or bind on the right')}
                      className={`w-full resize-y rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                </div>
              ) : node.type === 'text-box' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">{L('内容', 'Content')}</span>
                    {renderFieldBindBtn('value', L('内容', 'Content'), 'string', node.text ?? '')}
                  </div>
                  <textarea
                    rows={4}
                    value={node.text ?? ''}
                    onChange={(e) => onChange({ text: e.target.value })}
                    placeholder={L('请输入说明文本', 'Please enter text')}
                    className={`w-full resize-y rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('value') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  />
                </div>
              ) : node.type === 'weather-ctrl' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">{L('当前天气代码', 'Current Weather Code')}</span>
                    {renderFieldBindBtn(
                      'widgetConfig.activeWeather',
                      L('当前天气代码', 'Current Weather Code'),
                      'string',
                      node.widgetConfig?.activeWeather ?? 'sunny',
                    )}
                  </div>
                  <select
                    value={node.widgetConfig?.activeWeather ?? 'sunny'}
                    onChange={(e) =>
                      onChange({
                        widgetConfig: { ...(node.widgetConfig ?? {}), activeWeather: e.target.value as NonNullable<Node2D['widgetConfig']>['activeWeather'] },
                      })
                    }
                    className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                      getFieldBinding('widgetConfig.activeWeather') ? 'border-emerald-500/50' : 'border-slate-700'
                    }`}
                  >
                    {(
                      [
                        ['sunny', L('晴', 'Sunny')],
                        ['snow', L('雪', 'Snow')],
                        ['rain', L('雨', 'Rain')],
                        ['wind', L('风', 'Wind')],
                        ['thunder', L('雷电', 'Thunder')],
                        ['sand', L('狂沙', 'Sandstorm')],
                        ['fog', L('浓雾', 'Fog')],
                      ] as const
                    ).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label} ({value})
                      </option>
                    ))}
                  </select>
                </div>
              ) : node.type === 'image-card' ? (
                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('图片', 'Image')}</span>
                      {renderFieldBindBtn('imageUrl', L('图片', 'Image'), 'string', node.imageUrl ?? '')}
                    </div>
                    <input
                      value={node.imageUrl ?? ''}
                      onChange={(e) => onChange({ imageUrl: e.target.value || undefined })}
                      placeholder={L('输入图片 URL 或 data:image/...;base64,...，或点击右侧绑定数据', 'Enter image URL or data:image/...;base64,..., or bind data on the right')}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('imageUrl') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400">{L('标题', 'Title')}</span>
                      {renderFieldBindBtn('text', L('标题', 'Title'), 'string', node.text ?? '')}
                    </div>
                    <input
                      value={node.text ?? ''}
                      onChange={(e) => onChange({ text: e.target.value })}
                      placeholder={L('留空则不显示标题条', 'Leave empty to hide caption')}
                      className={`w-full rounded border bg-slate-950 px-2 py-1 text-xs text-slate-100 ${
                        getFieldBinding('text') ? 'border-emerald-500/50' : 'border-slate-700'
                      }`}
                    />
                  </div>
                </div>
              ) : node.type === 'toggle-button' || node.type === 'switch' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">{L('选中状态', 'Active State')}</span>
                    {renderFieldBindBtn('checked', L('选中状态', 'Active State'), 'boolean', Boolean(node.checked))}
                  </div>
                  <label className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100">
                    <input
                      type="checkbox"
                      checked={Boolean(node.checked)}
                      onChange={(e) => onChange({ checked: e.target.checked })}
                      className="size-3 accent-sky-500"
                    />
                    <span>{Boolean(node.checked) ? L('true（开启）', 'true (on)') : L('false（关闭）', 'false (off)')}</span>
                  </label>
                </div>
              ) : (
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-slate-400">
                      {node.type === 'color-picker'
                        ? L('当前颜色值', 'Current Color')
                        : node.type === 'search-box'
                          ? L('输入值', 'Value')
                          : L('当前值', 'Current Value')}
                    </span>
                    {renderFieldBindBtn('value', node.type === 'search-box' ? L('输入值', 'Value') : L('当前值', 'Current Value'), 'string', node.text ?? '')}
                  </div>
                  {node.type === 'color-picker' ? (
                    <div className="flex items-center gap-1.5">
                      <GradientColorPicker
                        value={node.text ?? '#38bdf8'}
                        fallback="#38bdf8"
                        onChange={(next) => onChange({ text: next })}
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
                    <span className="text-[10px] text-slate-400">{L('占位提示', 'Placeholder')}</span>
                    {renderFieldBindBtn('placeholder', L('占位提示', 'Placeholder'), 'string', node.placeholder ?? '')}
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
              )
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
            targetProperty={node.type === 'toggle-button' || node.type === 'switch' ? 'checked' : 'dataModel'}
            valueType={node.type === 'toggle-button' || node.type === 'switch' ? 'boolean' : kind === 'scalar' ? 'number' : 'object'}
            defaultValue={
              node.type === 'toggle-button' || node.type === 'switch'
                ? Boolean(node.checked)
                : kind === 'scalar'
                  ? node.value
                  : JSON.stringify(getCurrentStaticPayload())
            }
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
            targetProperty={node.type === 'toggle-button' || node.type === 'switch' ? 'checked' : 'dataModel'}
            valueType={node.type === 'toggle-button' || node.type === 'switch' ? 'boolean' : kind === 'scalar' ? 'number' : 'object'}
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
