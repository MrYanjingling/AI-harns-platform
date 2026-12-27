import type { BindingSlot, CustomProperty, DatasetBindingItem, Node2D } from '@twin-studio/schema'
import { parseCirclePackItemsPayload } from './circlePackStyle'
import { mergeRankItemsPayload } from './rankChartStyle'
import { getSankeyNodes, mergeSankeyBindingData, resolveSankeyChartConfig } from './sankeyChartStyle'
import { getAreaOptions, mergeAreaBindingOptions, normalizeAreaOptions } from './areaSelectStyle'
import {
  normalizeSelectData,
  parseSelectPayload,
  selectDataToOptions,
  selectItemMatchesValue,
  type SelectOption,
} from './selectStyle'
import {
  checkboxGroupDataToOptions,
  getCheckboxGroupData,
  mergeCheckboxGroupBindingData,
  normalizeCheckboxGroupData,
  resolveCheckboxGroupConfig,
  syncCheckboxGroupSelection,
  type CheckboxGroupOption,
} from './checkboxGroupStyle'
import { normalizeMultiSelectOptions } from './multiSelectStyle'
import { normalizeTemplateMultiSelectOptions } from './templateMultiSelectStyle'
import { normalizeTemplateSelectOptions } from './templateSelectStyle'
import {
  BUTTON_GROUP_BINDING_STYLE_KEYS,
  buttonGroupDataToOptions,
  buttonGroupItemKey,
  buttonGroupItemMatches,
  normalizeButtonGroupData,
  parseButtonGroupPayload,
  resolveButtonGroupConfig,
  resolveButtonGroupSelectedKeys,
  type ButtonGroupDataNode,
} from './buttonGroupStyle'
import { mergeCollapseBindingData } from './collapseStyle'
import { categoryDataToItems, normalizeCategoryData, type CategoryDataNode } from './categoryStyle'
import { normalizeSideMenuData, sideMenuDataToItems, type SideMenuDataNode } from './sideMenuStyle'
import { cloneTopMenuData, normalizeTopMenuData, parseTopMenuTreePath, topMenuDataToFlatLabels, type TopMenuDataNode } from './topMenuData'
import { normalizeWeatherKey } from './weatherStyle'
import { mergeMultiSliderBindingData, resolveMultiSliderData } from './sliderStyle'
import { getIconGroupItemData, mergeIconGroupBindingItems, parseIconGroupBindingPayload } from './iconGroupStyle'
import { paginationPageCount, resolvePaginationConfig } from './paginationStyle'
import { normalizeCompassAngle } from './compassStyle'
import {
  isCategorySeriesChartType,
  isStructuredSeriesChartType,
  mergeBoundSeriesCollection,
  mergeBoundSeriesEntry,
  mergeCategorySeriesBindingData,
  normalizeCategorySeriesData,
  toCategorySeriesCellValue,
  toCategorySeriesDataNumber,
} from './seriesBinding'
import { normalizeTimelineData, parseTimelinePayload, serializeTimelineItem, timelineItemsToStrings, type TimelineItem } from './timelineStyle'
import { legendDataToItems, mergeLegendBindingData, parseLegendBindingPayload, resolveLegendData, type LegendDataNode } from './legendData'
import { getListItems, listItemsToStorage, mergeListBindingItems, normalizeListItem, parseListBindingPayload } from './listStyle'
import { getTreeItemDescendants, getTreeItems, mergeTreeBindingItems, parseTreeBindingPayload, treeItemsToStorage } from './treeStyle'
import { mergeTableBindingColumns, mergeTableBindingRows, normalizeTreeTableColumns, parseTableBindingPayload, resolveTreeTableLayout } from './treeTableStyle'
import { normalizeTidyTreeItems } from './tidyTreeStyle'
import { mergeSunburstBindingData, mergeSunburstItemPayload } from './sunburstStyle'
import { getWordCloudItems, mergeWordCloudBindingItems } from './wordCloudStyle'
import { getFunnelItems, mergeFunnelBindingItems } from './funnelStyle'
import { getChordNodes, mergeChordBindingData, resolveChordConfig } from './chordStyle'

function firstNonEmptyBinding(...values: unknown[]): string {
  for (const value of values) {
    if (value === undefined || value === null) continue
    const text = String(value)
    if (text.length > 0) return text
  }
  return ''
}
import { resolvePieConfig, resolvePieValue } from './pieStyle'
import { buildNestedTableColumns, flattenTableColumns, toTableCompatNode } from './tableCompat'
import { resolveTableConfig } from './tableStyle'

const NUMERIC_NODE_KEYS = new Set<string>([
  'x',
  'y',
  'width',
  'height',
  'rotation',
  'opacity',
  'strokeWidth',
  'cornerRadius',
  'fontSize',
  'value',
  'min',
  'max',
  'minValue',
  'maxValue',
  'shadowBlur',
  'shadowOffsetX',
  'shadowOffsetY',
  'anchorX',
  'anchorY',
  'scaleX',
  'scaleY',
  'flowSpeed',
  'flowStep',
  'flowBeginPercent',
  'flowGap',
  'flowLength',
  'flowPrecision',
  'letterSpacing',
  'lineHeight',
  'textBorderWidth',
  'textFrameWidth',
  'clipPercentage',
  'starRatio',
  'sides',
  'startAngle',
  'endAngle',
  'edgeGap',
  'edgeOrtho',
  'edgeSourceAnchorX',
  'edgeSourceAnchorY',
  'edgeSourceOffsetX',
  'edgeSourceOffsetY',
  'edgeSourceArrowScale',
  'edgeTargetAnchorX',
  'edgeTargetAnchorY',
  'edgeTargetOffsetX',
  'edgeTargetOffsetY',
  'edgeTargetArrowScale',
  'edgeWidth',
  'dashWidth',
  'dashOffset',
])

const BOOLEAN_NODE_KEYS = new Set<string>([
  'visible',
  'locked',
  'shadowEnabled',
  'shadowInset',
  'pixelPerfect',
  'selectable',
  'draggable',
  'resizable',
  'rotatable',
  'flowEnabled',
  'flowGradient',
  'isClickDisabled',
  'checked',
  'shapeCircle',
  'arcCircle',
  'arcClose',
  'closePath',
  'dashEnabled',
  'dash3d',
  'border3d',
  'borderWidthAbsolute',
  'edgeSourceArrowShow',
  'edgeTargetArrowShow',
  'gray',
  'interactive',
  'movable',
  'editable',
])

function parseAttrKeys(raw: string | undefined): string[] {
  if (!raw) return []
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (s.startsWith('attr@') ? s.slice(5) : s))
}

function evaluateBindingExpression(
  attrKeys: string[],
  expression: string | undefined,
  attrMap: Record<string, unknown>,
  node: Node2D,
): unknown {
  const values = attrKeys.map((k) => attrMap[k])
  const trimmed = (expression ?? '').trim()

  // 快速路径：默认单变量直通表达式，无需编译函数
  if (!trimmed || trimmed === 'return v1;' || trimmed === 'return v1') {
    return values[0]
  }

  try {
    const dataApi = {
      id: node.id,
      name: node.name,
      a: (key: string) => attrMap[key],
      getAttr: (key: string) => attrMap[key],
    }
    const argNames = ['data', 'view', ...attrKeys.map((_, idx) => `v${idx + 1}`)]
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const fn = new Function(...argNames, trimmed) as (...args: unknown[]) => unknown
    return fn(dataApi, {}, ...values)
  } catch {
    return undefined
  }
}

function extractDatasetFieldValue(data: unknown, fieldKey: string): unknown {
  if (data === null || data === undefined) return undefined
  if (fieldKey === '*' || fieldKey === '__row__' || fieldKey === '') {
    return data
  }
  const pick = (row: unknown) => {
    if (!row || typeof row !== 'object') return undefined
    return (row as Record<string, unknown>)[fieldKey]
  }
  if (Array.isArray(data)) {
    for (const row of data) {
      const val = pick(row)
      if (val !== undefined) return val
    }
    return undefined
  }
  return pick(data)
}

function resolveDynamicDeviceKey(
  rawDeviceKey: string | undefined,
  datasetData: Record<string, unknown>,
  attrMap?: Record<string, unknown>,
): string {
  const trimmed = (rawDeviceKey ?? '').trim()
  if (!trimmed) return ''
  const match = /^\{\{\s*([^{}\s]+)\s*\}\}$/.exec(trimmed)
  if (!match) return trimmed
  const varKey = match[1]!
  const varsObj =
    datasetData.variables && typeof datasetData.variables === 'object'
      ? (datasetData.variables as Record<string, unknown>)
      : undefined
  const resolved = varsObj?.[varKey] ?? attrMap?.[varKey] ?? datasetData[varKey]
  return resolved === undefined || resolved === null ? '' : String(resolved).trim()
}

function extractIoTAllDevicesList(data: unknown): unknown[] | undefined {
  if (Array.isArray(data)) return data
  if (!data || typeof data !== 'object') return undefined
  const rec = data as Record<string, unknown>
  if (Array.isArray(rec._list)) return rec._list
  if (rec._devices && typeof rec._devices === 'object' && !Array.isArray(rec._devices)) {
    return Object.values(rec._devices as Record<string, unknown>)
  }
  return undefined
}

function resolveDatasetBindingItemData(
  item: DatasetBindingItem,
  datasetData: Record<string, unknown>,
  attrMap?: Record<string, unknown>,
): { targetData: unknown; fieldValue: unknown } {
  const raw = datasetData[item.datasetId]
  if (raw === null || raw === undefined) {
    return { targetData: undefined, fieldValue: undefined }
  }
  const hasDeviceSelector = Boolean(item.deviceKey && item.deviceKey.trim())
  if (!hasDeviceSelector) {
    return {
      targetData: raw,
      fieldValue: extractDatasetFieldValue(raw, item.fieldKey),
    }
  }

  const deviceKey = resolveDynamicDeviceKey(item.deviceKey, datasetData, attrMap)
  if (!deviceKey) {
    return {
      targetData: raw,
      fieldValue: extractDatasetFieldValue(raw, item.fieldKey),
    }
  }

  if (deviceKey === '__all__') {
    const list = extractIoTAllDevicesList(raw) ?? []
    if (item.fieldKey === '*' || item.fieldKey === '__row__' || item.fieldKey === '') {
      return { targetData: list, fieldValue: list }
    }
    return {
      targetData: list,
      fieldValue: list.map((row) =>
        row && typeof row === 'object' ? (row as Record<string, unknown>)[item.fieldKey] : undefined,
      ),
    }
  }

  if (Array.isArray(raw)) {
    const hit = raw.find(
      (row) =>
        row &&
        typeof row === 'object' &&
        ((row as Record<string, unknown>).deviceKey === deviceKey ||
          (item.deviceId && (row as Record<string, unknown>).thingId === item.deviceId)),
    )
    return {
      targetData: hit,
      fieldValue: extractDatasetFieldValue(hit, item.fieldKey),
    }
  }

  if (typeof raw === 'object') {
    const rec = raw as Record<string, unknown>
    const devMap =
      rec._devices && typeof rec._devices === 'object' && !Array.isArray(rec._devices)
        ? (rec._devices as Record<string, unknown>)
        : undefined
    if (devMap) {
      const devSnapshot = devMap[deviceKey]
      return {
        targetData: devSnapshot,
        fieldValue: extractDatasetFieldValue(devSnapshot, item.fieldKey),
      }
    }
    if (rec.deviceKey === undefined || rec.deviceKey === deviceKey) {
      return {
        targetData: rec,
        fieldValue: extractDatasetFieldValue(rec, item.fieldKey),
      }
    }
  }

  return { targetData: undefined, fieldValue: undefined }
}

function evaluateDatasetBinding(
  binding: BindingSlot,
  datasetData: Record<string, unknown>,
  node: Node2D,
  attrMap?: Record<string, unknown>,
): unknown {
  const cfg = binding.datasetConfig
  if (!cfg || cfg.items.length === 0) return undefined
  const resolvedItems = cfg.items.map((item) =>
    resolveDatasetBindingItemData(item, datasetData, attrMap),
  )
  const values = resolvedItems.map((entry) => entry.fieldValue)
  const varNames = cfg.items.map((item, idx) => item.variate || `v${idx + 1}`)
  const trimmed = cfg.transformEnabled ? (cfg.transformFunc ?? '').trim() : ''
  if (!trimmed || trimmed === 'return v1;' || trimmed === 'return v1') {
    return values[0]
  }
  try {
    const argNames = ['rt', 'dm', 'data', 'result', ...varNames]
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const fn = new Function(...argNames, trimmed) as (...args: unknown[]) => unknown
    const rawResult =
      resolvedItems.length === 1
        ? (resolvedItems[0]!.targetData ?? datasetData[cfg.items[0]!.datasetId])
        : resolvedItems.map((entry, idx) => entry.targetData ?? datasetData[cfg.items[idx]!.datasetId])
    return fn({}, datasetData, node, rawResult, ...values)
  } catch {
    return values[0]
  }
}

function coerceResourcePropertyValue(
  type: CustomProperty['type'],
  raw: unknown,
): string | number | boolean {
  if (type === 'boolean') {
    if (typeof raw === 'boolean') return raw
    if (typeof raw === 'number') return raw !== 0
    if (typeof raw === 'string') {
      const value = raw.trim().toLowerCase()
      return !['', 'false', '0', 'no', 'off', 'null', 'undefined'].includes(value)
    }
    return Boolean(raw)
  }
  if (
    type === 'number' ||
    type === 'int' ||
    type === 'percentage' ||
    type === 'opacity' ||
    type === 'angle'
  ) {
    const numeric = Number(raw)
    if (!Number.isFinite(numeric)) return 0
    return type === 'int' ? Math.trunc(numeric) : numeric
  }
  if (typeof raw === 'string') return raw
  if (typeof raw === 'number' || typeof raw === 'boolean') return String(raw)
  try {
    return JSON.stringify(raw)
  } catch {
    return ''
  }
}

function evaluateResourceBindingSlot(
  slot: BindingSlot,
  datasetData: Record<string, unknown>,
  node: Node2D,
  attrMap: Record<string, unknown>,
): unknown {
  if (slot.sourceType === 'dataset' || slot.datasetConfig) {
    return evaluateDatasetBinding(slot, datasetData, node, attrMap)
  }
  if (slot.sourceType === 'code') {
    const script = (slot.codeConfig?.script ?? slot.expression ?? '').trim()
    if (!script) return undefined
    try {
      const fn = new Function('rt', 'dm', 'data', 'datasets', script) as (...args: unknown[]) => unknown
      return fn({}, datasetData, node, datasetData)
    } catch {
      return undefined
    }
  }
  if (slot.sourceType === 'i18n') {
    return slot.i18nConfig?.value || slot.i18nConfig?.defaultValue || slot.sourceId
  }
  const keys = parseAttrKeys(slot.sourceId)
  const attrExprMap: Record<string, unknown> = { ...attrMap }
  let directValue: unknown
  if (slot.sourceId && Object.prototype.hasOwnProperty.call(datasetData, slot.sourceId)) {
    directValue = datasetData[slot.sourceId]
  }
  for (const key of keys) {
    if (!(key in attrExprMap) && Object.prototype.hasOwnProperty.call(datasetData, key)) {
      attrExprMap[key] = datasetData[key]
    }
  }
  if (directValue !== undefined) {
    for (const key of keys) {
      if (!(key in attrExprMap)) attrExprMap[key] = directValue
    }
  }
  if (slot.expression?.trim()) {
    return evaluateBindingExpression(keys, slot.expression, attrExprMap, node)
  }
  if (directValue !== undefined) return directValue
  if (keys.length > 1) {
    const values = keys.map((key) => attrExprMap[key])
    const present = values.filter((value) => value !== undefined)
    if (present.length > 0) return present
  }
  return slot.sourceId ? datasetData[slot.sourceId] : undefined
}

function toBoundResourceJson(evaluated: unknown): Record<string, unknown> | null {
  let value = evaluated
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        value = JSON.parse(trimmed)
      } catch {
        return null
      }
    } else {
      return null
    }
  }
  if (Array.isArray(value)) {
    const firstRecord = value.find(
      (item) => item !== null && typeof item === 'object' && !Array.isArray(item),
    )
    if (!firstRecord) return null
    value = firstRecord
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function applyResourceInstanceBindings(
  node: Node2D,
  attrMap: Record<string, unknown>,
  datasetData: Record<string, unknown>,
): Node2D {
  if (!node.customProperties || node.customProperties.length === 0) return node
  const nextProps = node.customProperties.map((prop) => ({ ...prop }))
  const propByKey = new Map(nextProps.map((prop) => [prop.key, prop]))

  const wholeSlot = node.chartData?.bindingSlot
  if (wholeSlot) {
    const boundJson = toBoundResourceJson(
      evaluateResourceBindingSlot(wholeSlot, datasetData, node, attrMap),
    )
    if (boundJson) {
      for (const prop of nextProps) {
        if (!Object.prototype.hasOwnProperty.call(boundJson, prop.key)) continue
        const rawValue = boundJson[prop.key]
        if (rawValue === undefined || rawValue === null) continue
        prop.value = coerceResourcePropertyValue(prop.type, rawValue)
      }
    }
  }

  for (const binding of node.bindings ?? []) {
    const propKey = binding.property.startsWith('a:')
      ? binding.property.slice(2)
      : binding.property
    const prop = propByKey.get(propKey)
    if (!prop) continue
    const evaluated =
      binding.sourceType === 'property' || binding.sourceType === 'attr' || !binding.sourceType
        ? evaluateBindingExpression(parseAttrKeys(binding.sourceId), binding.expression, attrMap, node)
        : evaluateResourceBindingSlot(binding, datasetData, node, attrMap)
    if (evaluated === undefined || evaluated === null) continue
    prop.value = coerceResourcePropertyValue(prop.type, evaluated)
  }

  return { ...node, customProperties: nextProps }
}

function parseCheckboxButtonPayload(
  input: unknown,
  staticData: CheckboxGroupOption[] = [],
): { data: CheckboxGroupOption[]; selectedOption?: string } | null {
  let rawOptions: unknown = input
  let selected: string | undefined
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const obj = input as Record<string, unknown>
    if (obj.checkboxGroupData !== undefined) rawOptions = obj.checkboxGroupData
    else if (obj.options !== undefined) rawOptions = obj.options
    else if (obj.dropdownData !== undefined) rawOptions = obj.dropdownData
    else if (obj.dataModel !== undefined) rawOptions = obj.dataModel
    else if (obj.datas !== undefined) rawOptions = obj.datas
    const sel = obj.selectedOption ?? obj.selected ?? obj.value
    if (typeof sel === 'string') selected = sel
    else if (Array.isArray(sel)) selected = sel.map(String).join(',')
  }
  if (typeof rawOptions === 'string') {
    const trimmed = rawOptions.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown
        rawOptions = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>).options ?? (parsed as Record<string, unknown>).checkboxGroupData ?? (parsed as Record<string, unknown>).datas ?? parsed
          : parsed
      } catch {
        // keep raw string
      }
    }
  }
  const data = mergeCheckboxGroupBindingData(rawOptions, staticData)
  if (data.length === 0) return null
  if (selected === undefined) {
    const checked = data.filter((item) => item.checked).map((item) => item.name)
    if (checked.length > 0) selected = checked.join(',')
  }
  return { data, selectedOption: selected }
}

function checkboxButtonSelectionPatch(
  node: Pick<Node2D, 'widgetConfig' | 'selectedOption'>,
  data: CheckboxGroupOption[],
  selectedRaw: string,
  extraConfig: Record<string, unknown> = {},
): { selectedOption: string; data: CheckboxGroupOption[]; value: string[]; widgetConfig: Node2D['widgetConfig'] } {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const cfg = resolveCheckboxGroupConfig(wc)
  const tokens = selectedRaw.split(',').map((v) => v.trim()).filter(Boolean)
  const rawCfg = wc.checkboxGroupConfig && typeof wc.checkboxGroupConfig === 'object' && !Array.isArray(wc.checkboxGroupConfig)
    ? { ...(wc.checkboxGroupConfig as Record<string, unknown>) }
    : {}
  const synced = syncCheckboxGroupSelection(data, tokens)
  return {
    selectedOption: tokens.join(','),
    data: synced,
    value: tokens,
    widgetConfig: {
      ...wc,
      checkboxGroupData: synced,
      options: checkboxGroupDataToOptions(synced),
      checkboxGroupConfig: {
        ...rawCfg,
        ...extraConfig,
        value: tokens,
        ...(cfg.valueMode ? { datas: synced } : {}),
      },
    } as Node2D['widgetConfig'],
  }
}

function parseCarouselPayload(evaluated: unknown): {
  items: string[]
  frameImages: string[]
  selectedOption?: string
} | null {
  let raw: unknown[] | null = null
  let selectedOption: string | undefined
  if (Array.isArray(evaluated)) {
    raw = evaluated
  } else if (evaluated && typeof evaluated === 'object') {
    const obj = evaluated as Record<string, unknown>
    if (Array.isArray(obj.items)) raw = obj.items
    else if (Array.isArray(obj.dataModel)) raw = obj.dataModel
    else if (Array.isArray(obj.datas)) raw = obj.datas
    if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
  }
  if (!raw || raw.length === 0) return null
  const items: string[] = []
  const frameImages: string[] = []
  raw.forEach((entry, idx) => {
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>
      const name = String(rec.name ?? rec.title ?? rec.displayName ?? rec.label ?? `page${idx + 1}`).trim() || `page${idx + 1}`
      const image =
        typeof rec.backImage === 'string'
          ? rec.backImage
          : typeof rec.image === 'string'
            ? rec.image
            : typeof rec.backgroundImage === 'string'
              ? rec.backgroundImage
              : ''
      items.push(name)
      frameImages.push(image)
    } else if (typeof entry === 'string' || typeof entry === 'number') {
      const name = String(entry).trim()
      if (name) {
        items.push(name)
        frameImages.push('')
      }
    }
  })
  return items.length > 0 ? { items, frameImages, selectedOption } : null
}

function parseSideMenuPayload(evaluated: unknown): {
  data: SideMenuDataNode[]
  items: string[]
  selectedOption?: string
} | null {
  let raw: unknown = evaluated
  let selectedOption: string | undefined
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        return null
      }
    } else {
      return null
    }
  }
  if (Array.isArray(raw)) {
    const data = normalizeSideMenuData(raw, [])
    return { data, items: sideMenuDataToItems(data), selectedOption }
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
    else if (typeof obj.selected === 'string') selectedOption = obj.selected
    else if (obj.selected && typeof obj.selected === 'object') {
      const sel = obj.selected as Record<string, unknown>
      selectedOption =
        String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
    }
    let list: unknown = obj.dataModel ?? obj.items ?? obj.datas ?? obj.data
    if (typeof list === 'string') {
      try {
        list = JSON.parse(list)
      } catch {
        return null
      }
    }
    if (!Array.isArray(list)) return null
    const data = normalizeSideMenuData(list, [])
    return { data, items: sideMenuDataToItems(data), selectedOption }
  }
  return null
}

function setButtonGroupNestedValue(
  record: Record<string, unknown>,
  path: string[],
  value: unknown,
): Record<string, unknown> {
  if (path.length === 0) return record
  const [head, ...rest] = path
  if (!head) return record
  if (rest.length === 0) {
    return { ...record, [head]: value }
  }
  const current = record[head]
  const nextChild = current && typeof current === 'object' && !Array.isArray(current) ? { ...(current as Record<string, unknown>) } : {}
  return { ...record, [head]: setButtonGroupNestedValue(nextChild, rest, value) }
}

function parseBooleanBindingValue(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return !['', 'false', '0', 'no', 'off', 'null', 'undefined'].includes(normalized)
  }
  return Boolean(value)
}

function applySearchBoxBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const canonical = field ? field.trim().replace(/^widgetConfig\./, '') : ''
  const patch: Partial<Node2D> = {}
  if (canonical) {
    if (canonical === 'placeholder') patch.placeholder = evaluated === undefined || evaluated === null ? '' : String(evaluated)
    else if (canonical === 'value' || canonical === 'text') patch.text = evaluated === undefined || evaluated === null ? '' : String(evaluated)
    else return node
  } else if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    if ('value' in rec) patch.text = rec.value === undefined || rec.value === null ? '' : String(rec.value)
    else if (rec.text !== undefined) patch.text = rec.text === undefined || rec.text === null ? '' : String(rec.text)
    if ('placeholder' in rec) patch.placeholder = rec.placeholder === undefined || rec.placeholder === null ? '' : String(rec.placeholder)
    if (patch.text === undefined && patch.placeholder === undefined) return node
  } else if (evaluated !== undefined && evaluated !== null) {
    patch.text = String(evaluated)
  } else {
    return node
  }
  return { ...node, ...patch }
}

function applyRoamBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const canonical = field ? field.trim().replace(/^widgetConfig\./, '') : ''
  if (canonical && canonical !== 'roamState') return node
  let nextState: unknown
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    nextState = rec.roamState ?? rec.state
  } else nextState = evaluated
  if (nextState === undefined || nextState === null) return node
  const state = String(nextState).trim()
  if (!state) return node
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  if (String(wc.roamState ?? '') === state) return node
  return { ...node, widgetConfig: { ...wc, roamState: state as Node2D['widgetConfig'] extends { roamState?: infer T } ? T : string } as Node2D['widgetConfig'] }
}

function applyImageCardBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const canonical = field ? field.trim().replace(/^widgetConfig\./, '') : ''
  const patch: Partial<Node2D> = {}
  const setText = (raw: unknown) => { patch.text = raw === undefined || raw === null ? '' : String(raw) }
  const setUrl = (raw: unknown) => { patch.imageUrl = raw === undefined || raw === null ? '' : String(raw) }
  if (canonical) {
    if (canonical === 'text' || canonical === 'value') setText(evaluated)
    else if (canonical === 'imageUrl') setUrl(evaluated)
    else return node
  } else if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    if (rec.imageUrl !== undefined) setUrl(rec.imageUrl)
    if (rec.text !== undefined) setText(rec.text)
    else if (rec.value !== undefined) setText(rec.value)
    else if (rec.title !== undefined) setText(rec.title)
    if (patch.imageUrl === undefined && patch.text === undefined) return node
  } else if (typeof evaluated === 'string') {
    if (/^(https?:|data:|blob:|\/|\.\/)/i.test(evaluated.trim())) setUrl(evaluated)
    else setText(evaluated)
  } else if (evaluated !== undefined && evaluated !== null) {
    setText(evaluated)
  } else return node
  const changed = (patch.text !== undefined && patch.text !== node.text) || (patch.imageUrl !== undefined && patch.imageUrl !== (node.imageUrl ?? ''))
  return changed ? { ...node, ...patch } : node
}

function applyCountCardBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const canonical = field ? field.trim().replace(/^widgetConfig\./, '') : ''
  if (canonical && canonical !== 'value') return node
  let raw = evaluated
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    raw = rec.value ?? rec.rawValue ?? rec.num
  }
  const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').trim())
  if (!Number.isFinite(n)) return node
  if (node.value === n) return node
  return { ...node, value: n }
}

function applyWeatherBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const canonical = field ? field.trim().replace(/^widgetConfig\./, '') : ''
  if (canonical && canonical !== 'activeWeather' && canonical !== 'code' && canonical !== 'value') return node
  let raw = evaluated
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    raw = rec.code ?? rec.activeWeather ?? rec.value
  }
  const key = normalizeWeatherKey(raw)
  if (!key) return node
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  if (wc.activeWeather === key) return node
  return { ...node, widgetConfig: { ...wc, activeWeather: key } as Node2D['widgetConfig'] }
}

function applyAreaBoundPayload(node: Node2D, evaluated: unknown): Node2D {
  let raw: unknown = evaluated
  let selected: string | undefined
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    const candidate = rec.options ?? rec.dropdownData ?? rec.dataModel ?? rec.data
    if (candidate !== undefined) raw = candidate
    if (typeof rec.selectedOption === 'string') selected = rec.selectedOption
  }
  if (raw === undefined) return selected !== undefined ? { ...node, selectedOption: selected } : node
  const staticOptions = getAreaOptions(node)
  const merged = mergeAreaBindingOptions(raw, staticOptions)
  if (merged.length === 0 && Array.isArray(raw)) {
    return {
      ...node,
      ...(selected !== undefined ? { selectedOption: selected } : {}),
      dropdownData: [],
      options: [],
    }
  }
  if (merged.length === 0) return selected !== undefined ? { ...node, selectedOption: selected } : node
  return {
    ...node,
    ...(selected !== undefined ? { selectedOption: selected } : {}),
    dropdownData: merged,
    options: merged.map((o) => o.label),
  }
}

function parseToggleCheckedValue(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value !== 0 : undefined
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', '', 'off', 'no', 'false'].includes(lower)) return false
    if (['true', '1', 'on', 'yes'].includes(lower)) return true
    return true
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>
    if (rec.checked !== undefined) return parseToggleCheckedValue(rec.checked)
    if (rec.value !== undefined) return parseToggleCheckedValue(rec.value)
  }
  return undefined
}

function applyToggleSwitchBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  if (field) {
    const key = field.trim().replace(/^widgetConfig\./, '')
    if (key !== 'checked' && key !== 'value') return node
    const checked = parseToggleCheckedValue(evaluated)
    return checked === undefined ? node : { ...node, checked }
  }
  const checked = parseToggleCheckedValue(evaluated)
  return checked === undefined ? node : { ...node, checked }
}

function applyButtonBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const canonical = field ? field.trim().replace(/^widgetConfig\./, '') : ''
  const patch: Partial<Node2D> = {}
  const applyText = (raw: unknown) => {
    patch.text = raw === undefined || raw === null ? '' : String(raw)
  }
  const applyNumber = (raw: unknown): boolean => {
    if (typeof raw === 'boolean') {
      patch.value = raw ? 1 : 0
      return true
    }
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      patch.value = raw
      return true
    }
    if (typeof raw === 'string' && raw.trim() !== '' && Number.isFinite(Number(raw))) {
      patch.value = Number(raw)
      return true
    }
    return false
  }
  if (canonical) {
    if (canonical === 'text') applyText(evaluated)
    else if (canonical === 'value') {
      if (evaluated !== undefined && evaluated !== null && !applyNumber(evaluated)) applyText(evaluated)
    } else return node
  } else if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    if (rec.text !== undefined) applyText(rec.text)
    if (rec.value !== undefined) {
      if (!applyNumber(rec.value) && rec.text === undefined) applyText(rec.value)
    }
    if (patch.text === undefined && patch.value === undefined) return node
  } else if (typeof evaluated === 'boolean' || typeof evaluated === 'number') {
    applyNumber(evaluated)
  } else if (typeof evaluated === 'string') {
    if (!applyNumber(evaluated)) applyText(evaluated)
  } else {
    return node
  }
  const changed = (patch.text !== undefined && patch.text !== node.text) || (patch.value !== undefined && patch.value !== node.value)
  return changed ? { ...node, ...patch } : node
}

const DIALOG_BINDING_FIELDS = new Set(['text', 'dialogMessage', 'dialogCancelText', 'dialogConfirmText'])
const LEGEND_ITEM_BINDING_DATA_KEYS = new Set(['displayName', 'name', 'label', 'title', 'icon'])

function dialogCanonicalBindingField(raw: string): 'text' | 'dialogMessage' | 'dialogCancelText' | 'dialogConfirmText' | '' {
  const key = raw.trim().replace(/^widgetConfig\./, '')
  return DIALOG_BINDING_FIELDS.has(key) ? key as 'text' | 'dialogMessage' | 'dialogCancelText' | 'dialogConfirmText' : ''
}

function applyDialogBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const patch: Record<string, unknown> = {}
  if (field) {
    const canonical = dialogCanonicalBindingField(field)
    if (!canonical) return node
    patch[canonical] = evaluated
  } else if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    for (const key of DIALOG_BINDING_FIELDS) {
      if (rec[key] !== undefined) patch[key] = rec[key]
    }
    if (Object.keys(patch).length === 0) return node
  } else if (evaluated !== undefined && evaluated !== null) {
    patch.text = evaluated
  } else {
    return node
  }
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  const nextWc: Record<string, unknown> = { ...wc }
  let nextText = node.text
  for (const [key, value] of Object.entries(patch)) {
    const text = value === undefined || value === null ? '' : String(value)
    if (key === 'text') nextText = text
    else nextWc[key] = text
  }
  return {
    ...node,
    ...(nextText !== node.text ? { text: nextText } : {}),
    ...(nextWc.dialogMessage !== wc.dialogMessage || nextWc.dialogCancelText !== wc.dialogCancelText || nextWc.dialogConfirmText !== wc.dialogConfirmText
      ? { widgetConfig: nextWc as Node2D['widgetConfig'] }
      : {}),
  }
}

function applyLegendBoundPayload(node: Node2D, evaluated: unknown): Node2D {
  const model = parseLegendBindingPayload(evaluated)
  if (!model) return node
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  if (model.items === undefined) {
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
    }
  }
  const staticData = resolveLegendData(wc)
  const merged = mergeLegendBindingData(model.items, staticData)
  return {
    ...node,
    ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
    widgetConfig: {
      ...wc,
      legendData: merged,
      items: legendDataToItems(merged),
    } as Node2D['widgetConfig'],
  }
}

const EMBEDDED_BINDING_TYPES = new Set(['embed-view', 'iframe2d', 'html-box'])

function embedCanonicalBindingField(node: Node2D, rawField: string): 'mediaUrl' | 'embedSceneId' | '' {
  const key = rawField.trim().replace(/^widgetConfig\./, '')
  if (node.type === 'embed-view') return key === 'embedSceneId' ? 'embedSceneId' : ''
  if (node.type === 'iframe2d' || node.type === 'html-box') return key === 'mediaUrl' ? 'mediaUrl' : ''
  return ''
}

function applyEmbeddedBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const extract = (): { mediaUrl?: unknown; embedSceneId?: unknown } => {
    if (field) {
      const canonical = embedCanonicalBindingField(node, field)
      if (!canonical) return {}
      return { [canonical]: evaluated }
    }
    let value = evaluated
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (node.type !== 'embed-view' && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
        try { value = JSON.parse(trimmed) as unknown } catch { value = evaluated }
      } else if (node.type === 'embed-view' && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
        try { value = JSON.parse(trimmed) as unknown } catch { value = evaluated }
      }
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const rec = value as Record<string, unknown>
      if (node.type === 'embed-view') {
        return rec.embedSceneId !== undefined ? { embedSceneId: rec.embedSceneId } : {}
      }
      return rec.mediaUrl !== undefined ? { mediaUrl: rec.mediaUrl } : {}
    }
    if (typeof value === 'string' || typeof value === 'number') {
      return node.type === 'embed-view' ? { embedSceneId: value } : { mediaUrl: value }
    }
    return {}
  }
  const patch = extract()
  if (patch.mediaUrl !== undefined) {
    const nextUrl = patch.mediaUrl === null || patch.mediaUrl === undefined ? '' : String(patch.mediaUrl)
    if (nextUrl === (node.mediaUrl ?? '')) return node
    return { ...node, mediaUrl: nextUrl }
  }
  if (patch.embedSceneId !== undefined) {
    const nextId = patch.embedSceneId === null || patch.embedSceneId === undefined ? '' : String(patch.embedSceneId)
    const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
    if (nextId === String(wc.embedSceneId ?? '')) return node
    const nextWc: Record<string, unknown> = { ...wc, embedSceneId: nextId || undefined }
    if (nextId !== String(wc.embedSceneId ?? '')) {
      delete nextWc.embedSceneName
      delete nextWc.embedSceneMode
    }
    return { ...node, widgetConfig: nextWc as Node2D['widgetConfig'] }
  }
  return node
}

const TREE_ITEM_BINDING_DATA_KEYS = new Set(['id', 'tag', 'name', 'displayName', 'label', 'title', 'toolTip', 'value', 'parent', 'level'])
const TABLE_COLUMN_BINDING_DATA_KEYS = new Set(['name', 'displayName', 'label', 'title', 'key', 'field', 'group'])
const TABLE_ROW_BINDING_FORBIDDEN_KEYS = new Set([
  'visible', 'disabled', 'selected', 'checked', 'checkState', 'span', 'badges',
  'icon', 'iconBlend', 'rowIcon', 'rowBackgroundImage', 'rowBackground',
  'expand', 'lazy', 'loading',
])

function applyTableColumnBindingEntry(target: Record<string, unknown>, evaluated: unknown, field?: string): boolean {
  if (!field) {
    if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
      const rec = evaluated as Record<string, unknown>
      for (const [key, value] of Object.entries(rec)) {
        if (!TABLE_COLUMN_BINDING_DATA_KEYS.has(key) || value === undefined) continue
        target[key] = value === null ? '' : value
      }
    } else {
      target.displayName = evaluated === undefined || evaluated === null ? '' : String(evaluated)
    }
    return true
  }
  const key = field.split('.').pop() ?? field
  if (!TABLE_COLUMN_BINDING_DATA_KEYS.has(key)) return false
  target[key] = evaluated === undefined || evaluated === null ? '' : evaluated
  return true
}

function isTableRowFieldBindingAllowed(fieldPath: string): boolean {
  if (!fieldPath) return true
  const segments = fieldPath.split('.').filter(Boolean)
  for (const raw of segments) {
    const key = raw.replace(/\[\d+\]$/, '')
    if (TABLE_ROW_BINDING_FORBIDDEN_KEYS.has(key)) return false
  }
  return true
}

function applyTableRowBindingEntry(target: Record<string, unknown>, evaluated: unknown): void {
  if (Array.isArray(evaluated)) {
    target.cells = evaluated.map((v) => (v === undefined || v === null ? '' : typeof v === 'object' ? String((v as { displayName?: unknown; label?: unknown; name?: unknown }).displayName ?? (v as { label?: unknown }).label ?? (v as { name?: unknown }).name ?? JSON.stringify(v)) : String(v)))
    return
  }
  if (evaluated && typeof evaluated === 'object') {
    const rec = evaluated as Record<string, unknown>
    for (const [key, value] of Object.entries(rec)) {
      if (TABLE_ROW_BINDING_FORBIDDEN_KEYS.has(key) || key === 'children' || value === undefined) continue
      target[key] = value
    }
    return
  }
  const text = evaluated === undefined || evaluated === null ? '' : String(evaluated)
  target.displayName = text
  const cells = Array.isArray(target.cells) ? [...target.cells] : []
  target.cells = cells.length > 0 ? cells.map((v, idx) => (idx === 0 ? text : v)) : [text]
}

const ICON_GROUP_ITEM_BINDING_DATA_KEYS = new Set(['id', 'name', 'displayName', 'label', 'title', 'tag', 'icon', 'toolTip', 'value'])

function applyIconGroupBoundPayload(node: Node2D, evaluated: unknown): Node2D {
  const model = parseIconGroupBindingPayload(evaluated)
  if (!model) return node
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  if (model.items === undefined) {
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
    }
  }
  const staticItems = getIconGroupItemData(node)
  const merged = mergeIconGroupBindingItems(model.items, staticItems)
  const rawCfg = wc.iconGroupConfig && typeof wc.iconGroupConfig === 'object' && !Array.isArray(wc.iconGroupConfig)
    ? { ...(wc.iconGroupConfig as Record<string, unknown>) }
    : {}
  return {
    ...node,
    ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
    widgetConfig: {
      ...wc,
      items: merged.items,
      iconGroupConfig: { ...rawCfg, itemProps: merged.itemProps },
    } as Node2D['widgetConfig'],
  }
}

function paginationCanonicalField(raw: string): string {
  const key = raw.trim().replace(/^widgetConfig\./, '').replace(/^paginationConfig\./, '')
  if (['current', 'currentPage', 'page', 'value'].includes(key)) return 'current'
  if (key === 'pageSize' || key === 'size') return 'pageSize'
  if (['pageCount', 'totalPage', 'maxValue'].includes(key)) return 'pageCount'
  if (['itemCount', 'total', 'totalCount'].includes(key)) return 'itemCount'
  return ''
}

function applyPaginationBoundPayload(node: Node2D, evaluated: unknown, field?: string): Node2D {
  const payload: Record<string, unknown> = {}
  if (field) {
    const canonical = paginationCanonicalField(field)
    if (canonical) payload[canonical] = evaluated
  } else if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const rec = evaluated as Record<string, unknown>
    for (const [key, value] of Object.entries(rec)) {
      const canonical = paginationCanonicalField(key)
      if (canonical && value !== undefined) payload[canonical] = value
    }
  } else if (evaluated !== undefined && evaluated !== null && evaluated !== '') {
    payload.current = evaluated
  }
  if (Object.keys(payload).length === 0) return node
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  const rawCfg = wc.paginationConfig && typeof wc.paginationConfig === 'object' && !Array.isArray(wc.paginationConfig)
    ? { ...(wc.paginationConfig as Record<string, unknown>) }
    : {}
  const prev = resolvePaginationConfig(wc)
  let current = prev.current
  let pageSize = prev.pageSize
  let itemCount = prev.itemCount
  let pageCount = prev.pageCount
  let pageCountTouched = false
  if (payload.current !== undefined) {
    const n = Number(payload.current)
    if (Number.isFinite(n)) current = Math.max(1, Math.round(n))
  }
  if (payload.pageSize !== undefined) {
    const n = Number(payload.pageSize)
    if (Number.isFinite(n) && n > 0) {
      pageSize = Math.max(1, Math.round(n))
      if (payload.pageCount === undefined) {
        pageCount = null
        pageCountTouched = true
      }
    }
  }
  if (payload.itemCount !== undefined) {
    const n = Number(payload.itemCount)
    if (Number.isFinite(n)) {
      itemCount = Math.max(0, Math.round(n))
      if (payload.pageCount === undefined) {
        pageCount = null
        pageCountTouched = true
      }
    }
  }
  if (payload.pageCount !== undefined) {
    const n = Number(payload.pageCount)
    pageCount = Number.isFinite(n) && n > 0 ? Math.max(1, Math.round(n)) : null
    pageCountTouched = true
  }
  const nextCfg: Record<string, unknown> = {
    ...rawCfg,
    current,
    pageSize,
    itemCount,
    ...(pageCountTouched ? { pageCount } : {}),
  }
  const resolved = resolvePaginationConfig({ ...wc, paginationConfig: nextCfg })
  const pages = paginationPageCount(resolved)
  const clampedCurrent = Math.max(1, Math.min(pages, Math.round(nextCfg.current as number || 1)))
  nextCfg.current = clampedCurrent
  const nextWc: Record<string, unknown> = {
    ...wc,
    paginationConfig: nextCfg,
  }
  if (payload.pageSize !== undefined) nextWc.pageSize = pageSize
  if (payload.itemCount !== undefined) nextWc.total = itemCount
  if (pageCountTouched) nextWc.maxValue = pageCount ?? 0
  return {
    ...node,
    value: clampedCurrent,
    widgetConfig: nextWc as Node2D['widgetConfig'],
  }
}

function applyTreeBoundPayload(node: Node2D, evaluated: unknown): Node2D {
  const model = parseTreeBindingPayload(evaluated)
  if (!model) return node
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  const rawCfg = wc.treeConfig && typeof wc.treeConfig === 'object' && !Array.isArray(wc.treeConfig)
    ? { ...(wc.treeConfig as Record<string, unknown>) }
    : {}
  if (model.items === undefined) {
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
    }
  }
  const staticItems = getTreeItems(node, 'zh-CN')
  const normalized = mergeTreeBindingItems(model.items, staticItems, 'zh-CN')
  const stored = treeItemsToStorage(normalized)
  return {
    ...node,
    ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
    widgetConfig: {
      ...wc,
      items: stored.items,
      treeConfig: { ...rawCfg, itemProps: stored.itemProps },
    } as Node2D['widgetConfig'],
  }
}

function applyTableBoundPayload(node: Node2D, evaluated: unknown, tree: boolean): Node2D {
  const model = parseTableBindingPayload(evaluated)
  if (!model) return node
  const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
  const cfgKey = tree ? 'treeTableConfig' : 'tableConfig'
  const cfg = wc[cfgKey] && typeof wc[cfgKey] === 'object' && !Array.isArray(wc[cfgKey])
    ? { ...(wc[cfgKey] as Record<string, unknown>) }
    : {}
  let nextCfg: Record<string, unknown> = { ...cfg }
  let legacyColumns = node.tableColumns
  const buildNode = (columnsPayload: Record<string, unknown>): Node2D => ({
    ...node,
    tableColumns: legacyColumns,
    widgetConfig: { ...wc, [cfgKey]: columnsPayload } as Node2D['widgetConfig'],
  })
  let rawNode = buildNode(nextCfg)
  let resolvedCfg = resolveTableConfig(rawNode.widgetConfig, tree)
  let normalizedColumns = normalizeTreeTableColumns(rawNode, resolvedCfg, 'zh-CN')
  if (model.columns !== undefined) {
    const staticCols = Array.isArray(nextCfg.columns) && nextCfg.columns.length > 0
      ? nextCfg.columns as unknown[]
      : normalizedColumns
    const mergedRawColumns = mergeTableBindingColumns(model.columns, staticCols)
    const mergedCfg = { ...nextCfg, columns: mergedRawColumns }
    const tempNode = buildNode(mergedCfg)
    const tempCfg = resolveTableConfig({ ...wc, [cfgKey]: mergedCfg }, tree)
    normalizedColumns = normalizeTreeTableColumns(tempNode, { ...tempCfg, columns: mergedRawColumns as any } as any, 'zh-CN')
    nextCfg = { ...mergedCfg, columns: buildNestedTableColumns(normalizedColumns) }
    legacyColumns = normalizedColumns.map((c) => c.group ? `${c.group}/${c.displayName}` : String(c.displayName ?? c.name))
    rawNode = buildNode(nextCfg)
  }
  if (model.rows !== undefined) {
    const layoutNode = tree ? node : toTableCompatNode(node, 'zh-CN')
    const layout = resolveTreeTableLayout(layoutNode, { locale: 'zh-CN' })
    nextCfg = {
      ...nextCfg,
      rows: mergeTableBindingRows(model.rows, normalizedColumns, layout.rows, 'zh-CN', tree),
    }
  }
  return {
    ...node,
    ...(legacyColumns !== node.tableColumns ? { tableColumns: legacyColumns } : {}),
    ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
    widgetConfig: { ...wc, [cfgKey]: nextCfg } as Node2D['widgetConfig'],
  }
}

function syncButtonGroupSelection(
  data: ButtonGroupDataNode[],
  selectedOption: string,
  valueMode: boolean,
): ButtonGroupDataNode[] {
  return data.map((item) => {
    const checked = selectedOption
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .some((token) => buttonGroupItemMatches(item, token, valueMode))
    if (item.checked === checked) return item
    return { ...item, checked }
  })
}

function mergeSelectOptionIcons(
  nextData: SelectOption[],
  existingData: SelectOption[],
): SelectOption[] {
  return nextData.map((item) => {
    const match = existingData.find((entry) => entry.value === item.value) ?? existingData.find((entry) => entry.label === item.label)
    if (!match) return { ...item, icon: '' }
    const merged: Record<string, unknown> = { ...(item as Record<string, unknown>) }
    for (const [key, value] of Object.entries(match as Record<string, unknown>)) {
      if (key === 'value' || key === 'label') continue
      merged[key] = value
    }
    return merged as SelectOption
  })
}

type SelectLikeBoundOption = { label: string; value: string }

function unwrapSelectLikeOptionEntries(raw: unknown): unknown[] | null {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as { options?: unknown; dropdownData?: unknown }
    value = obj.options ?? obj.dropdownData
  }
  return Array.isArray(value) ? value : null
}

function mergeSelectLikeBoundOptions<T extends SelectLikeBoundOption>(
  raw: unknown,
  normalize: (raw: unknown) => T[],
  staticOptions: T[],
): T[] {
  const entries = unwrapSelectLikeOptionEntries(raw)
  const items: Array<{ normalized: T; source: unknown }> = []
  if (entries) {
    for (const entry of entries) {
      const [normalized] = normalize([entry])
      if (normalized) items.push({ normalized, source: entry })
    }
  } else {
    for (const normalized of normalize(raw)) items.push({ normalized, source: undefined })
  }
  const used = new Set<number>()
  const mergedOptions: T[] = []
  items.forEach(({ normalized, source }, index) => {
    const incoming = normalized as unknown as Record<string, unknown>
    const incomingValue = typeof incoming.value === 'string' ? incoming.value : ''
    const incomingLabel = typeof incoming.label === 'string' ? incoming.label : ''
    let matchIndex = staticOptions.findIndex((entry, i) => !used.has(i) && entry.value === incomingValue)
    if (matchIndex < 0) matchIndex = staticOptions.findIndex((entry, i) => !used.has(i) && entry.label === incomingLabel)
    if (matchIndex < 0 && index < staticOptions.length && !used.has(index)) matchIndex = index
    const staticItem = matchIndex >= 0 ? staticOptions[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    if (!staticItem) {
      mergedOptions.push({ label: incomingLabel, value: incomingValue } as T)
      return
    }
    const sourceRecord = source && typeof source === 'object' && !Array.isArray(source)
      ? (source as Record<string, unknown>)
      : null
    const labelDeclared = !sourceRecord || ['label', 'name', 'title'].some((key) => sourceRecord[key] !== undefined)
    const valueDeclared = !sourceRecord || ['value', 'id'].some((key) => sourceRecord[key] !== undefined)
    const out: Record<string, unknown> = { ...(staticItem as unknown as Record<string, unknown>) }
    if (labelDeclared) out.label = normalized.label
    if (valueDeclared) out.value = normalized.value
    mergedOptions.push(out as T)
  })
  return mergedOptions
}

function resolveSelectLikeStaticOptions<T extends SelectLikeBoundOption>(
  node: Node2D,
  normalize: (raw: unknown) => T[],
): T[] {
  return normalize(node.dropdownData ?? node.options)
}

function parseCategoryPayload(evaluated: unknown): {
  data: CategoryDataNode[]
  items: string[]
  selectedOption?: string
} | null {
  let raw: unknown = evaluated
  let selectedOption: string | undefined
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        return null
      }
    } else {
      return null
    }
  }
  if (Array.isArray(raw)) {
    const data = normalizeCategoryData(raw, [])
    return { data, items: categoryDataToItems(data), selectedOption }
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
    else if (Array.isArray(obj.selectedOption)) selectedOption = obj.selectedOption.map(String).join(',')
    else if (typeof obj.selected === 'string') selectedOption = obj.selected
    else if (Array.isArray(obj.selected)) selectedOption = obj.selected.map(String).join(',')
    let list: unknown = obj.dataModel ?? obj.items ?? obj.datas ?? obj.data
    if (typeof list === 'string') {
      try {
        list = JSON.parse(list)
      } catch {
        return null
      }
    }
    if (!Array.isArray(list)) return null
    const data = normalizeCategoryData(list, [])
    return { data, items: categoryDataToItems(data), selectedOption }
  }
  return null
}

function parseTopMenuPayload(evaluated: unknown): {
  data: TopMenuDataNode[]
  items: string[]
  selectedOption?: string
} | null {
  let raw: unknown = evaluated
  let selectedOption: string | undefined
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        return null
      }
    } else if (trimmed) {
      raw = trimmed.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean)
    } else {
      return null
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (typeof obj.selectedOption === 'string') selectedOption = obj.selectedOption
    else if (typeof obj.selected === 'string') selectedOption = obj.selected
    else if (obj.selected && typeof obj.selected === 'object') {
      const sel = obj.selected as Record<string, unknown>
      selectedOption =
        String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
    }
    const nextRaw = obj.dataModel ?? obj.items ?? obj.datas ?? obj.data
    if (nextRaw === undefined) return null
    raw = nextRaw
  }
  if (!Array.isArray(raw)) return null
  const data = normalizeTopMenuData(raw, [])
  return { data, items: topMenuDataToFlatLabels(data), selectedOption }
}

function coerceTopMenuFieldValue(key: string, value: unknown): unknown {
  if (value === undefined || value === null) return undefined
  if (key === 'visible' || key === 'disabled') {
    if (typeof value === 'boolean') return value
    const lower = String(value).trim().toLowerCase()
    return !['false', '0', 'no', 'off', ''].includes(lower)
  }
  if (
    ['width', 'height', 'leftGap', 'rightGap', 'cornerRadius', 'fontSize', 'lineHeight', 'topGap', 'blendGap', 'mask'].includes(
      key,
    )
  ) {
    const n = Number(value)
    return Number.isFinite(n) ? n : value
  }
  if (['itemStyle', 'iconStyle', 'labelStyle', 'badgeStyle', 'dropDownIconStyle'].includes(key)) {
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
      } catch {
        return undefined
      }
    }
    return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined
  }
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return value
}

function setTopMenuPath(
  nodes: TopMenuDataNode[],
  steps: ReturnType<typeof parseTopMenuTreePath>,
  fieldKey: string | undefined,
  evaluated: unknown,
): TopMenuDataNode[] {
  if (!steps || steps.length === 0) return nodes
  const root = cloneTopMenuData(nodes)
  const apply = (current: any, index: number): any => {
    const step = steps[index]!
    if (step.index !== undefined) {
      if (!Array.isArray(current)) return current
      const arr = current.slice()
      if (index === steps.length - 1) {
        if (fieldKey) {
          const existing = arr[step.index]
          if (existing && typeof existing === 'object') {
            arr[step.index] = {
              ...existing,
              [fieldKey]: coerceTopMenuFieldValue(fieldKey, evaluated),
            }
          }
        } else if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
          const normalized = normalizeTopMenuData([evaluated], [])
          arr[step.index] = normalized[0] ?? arr[step.index]
        } else if (typeof evaluated === 'string' || typeof evaluated === 'number') {
          const existing = arr[step.index]
          arr[step.index] =
            existing && typeof existing === 'object'
              ? { ...existing, displayName: String(evaluated) }
              : { displayName: String(evaluated) }
        }
        return arr
      }
      if (arr[step.index] === undefined) arr[step.index] = {}
      arr[step.index] = apply(arr[step.index], index + 1)
      return arr
    }
    const key = step.key!
    if (!current || typeof current !== 'object' || Array.isArray(current)) current = {}
    const obj = { ...current }
    if (index === steps.length - 1) {
      const targetField = fieldKey ?? key
      const coerced = coerceTopMenuFieldValue(targetField, evaluated)
      if (coerced !== undefined) obj[targetField] = coerced
      else if (targetField === 'tag' || targetField === 'icon' || targetField === 'sceneURL' || targetField === 'permission') {
        obj[targetField] = String(evaluated ?? '')
      }
      return obj
    }
    obj[key] = apply(obj[key], index + 1)
    return obj
  }
  return apply(root, 0) as TopMenuDataNode[]
}

function coerceNodeProperty(key: string, val: unknown): unknown {
  if (val === undefined || val === null) return undefined
  if (key === 'text' || key === 'placeholder') {
    return typeof val === 'string' ? val : String(val)
  }
  if (NUMERIC_NODE_KEYS.has(key)) {
    const num = typeof val === 'number' ? val : Number(val)
    return Number.isFinite(num) ? num : undefined
  }
  if (BOOLEAN_NODE_KEYS.has(key)) {
    if (typeof val === 'boolean') return val
    if (typeof val === 'string') {
      const lower = val.trim().toLowerCase()
      if (lower === 'false' || lower === '0' || lower === '') return false
      return true
    }
    return Boolean(val)
  }
  return val
}

function liquidPatchFromEvaluated(evaluated: unknown): Partial<Node2D> | null {
  const patch: Partial<Node2D> = {}
  const applyNumber = (key: 'value' | 'minValue' | 'maxValue', raw: unknown) => {
    if (raw === undefined || raw === null || raw === '') return
    const n = typeof raw === 'number' ? raw : Number(raw)
    if (Number.isFinite(n)) patch[key] = n
  }
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const obj = evaluated as Record<string, unknown>
    const data = obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : undefined
    applyNumber('value', obj.value ?? obj.rawValue ?? data?.value ?? data?.rawValue)
    applyNumber('minValue', obj.min ?? obj.minValue ?? data?.min ?? data?.minValue)
    applyNumber('maxValue', obj.max ?? obj.maxValue ?? data?.max ?? data?.maxValue)
  } else {
    applyNumber('value', evaluated)
  }
  return Object.keys(patch).length > 0 ? patch : null
}

function progressPatchFromEvaluated(evaluated: unknown): Partial<Node2D> | null {
  const patch: Partial<Node2D> = {}
  const applyNumber = (key: 'value' | 'minValue' | 'maxValue', raw: unknown) => {
    if (raw === undefined || raw === null || raw === '') return
    const n = typeof raw === 'number' ? raw : Number(raw)
    if (Number.isFinite(n)) patch[key] = n
  }
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const obj = evaluated as Record<string, unknown>
    const data = obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : undefined
    applyNumber('value', obj.value ?? obj.rawValue ?? obj.percent ?? data?.value ?? data?.rawValue ?? data?.percent)
    applyNumber('minValue', obj.min ?? obj.minValue ?? data?.min ?? data?.minValue)
    applyNumber('maxValue', obj.max ?? obj.maxValue ?? data?.max ?? data?.maxValue)
  } else {
    applyNumber('value', evaluated)
  }
  return Object.keys(patch).length > 0 ? patch : null
}

function gaugePatchFromEvaluated(evaluated: unknown): Partial<Node2D> | null {
  const patch: Partial<Node2D> = {}
  const applyNumber = (key: 'value' | 'minValue' | 'maxValue', raw: unknown) => {
    if (raw === undefined || raw === null || raw === '') return
    const n = typeof raw === 'number' ? raw : Number(raw)
    if (Number.isFinite(n)) patch[key] = n
  }
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const obj = evaluated as Record<string, unknown>
    const data = obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : undefined
    applyNumber('value', obj.value ?? obj.rawValue ?? data?.value ?? data?.rawValue)
    applyNumber('minValue', obj.minValue ?? obj.min ?? data?.minValue ?? data?.min)
    applyNumber('maxValue', obj.maxValue ?? obj.max ?? data?.maxValue ?? data?.max)
  } else {
    applyNumber('value', evaluated)
  }
  return Object.keys(patch).length > 0 ? patch : null
}

function textInputPatchFromEvaluated(evaluated: unknown, includePlaceholder = true): Partial<Node2D> | null {
  const patch: Partial<Node2D> = {}
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const obj = evaluated as { value?: unknown; text?: unknown; placeholder?: unknown }
    if ('value' in obj) {
      patch.text = obj.value === null || obj.value === undefined ? '' : String(obj.value)
    } else if ('text' in obj && obj.text !== undefined) {
      patch.text = obj.text === null || obj.text === undefined ? '' : String(obj.text)
    }
    if (includePlaceholder && 'placeholder' in obj) {
      patch.placeholder = obj.placeholder === null || obj.placeholder === undefined ? '' : String(obj.placeholder)
    }
  } else if (evaluated !== undefined && evaluated !== null) {
    patch.text = String(evaluated)
  }
  return Object.keys(patch).length > 0 ? patch : null
}

function flopPatchFromEvaluated(node: Node2D, evaluated: unknown): Partial<Node2D> | null {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const patchWc: Record<string, unknown> = { ...wc }
  let hasPatch = false
  let nextValue: number | undefined = node.value
  let text: string | undefined
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    const obj = evaluated as Record<string, unknown>
    if (obj.value !== undefined && obj.value !== null) text = String(obj.value)
    else if (obj.content !== undefined && obj.content !== null) text = String(obj.content)
  } else if (evaluated !== null && evaluated !== undefined) {
    text = String(evaluated)
  }
  if (text !== undefined) {
    patchWc.content = text
    const n = Number(text)
    if (text.trim() !== '' && Number.isFinite(n)) nextValue = n
    hasPatch = true
  }
  if (!hasPatch) return null
  return {
    ...(nextValue !== undefined ? { value: nextValue } : {}),
    widgetConfig: patchWc as Node2D['widgetConfig'],
  }
}

function sliderPatchFromEvaluated(evaluated: unknown, node?: Node2D): Partial<Node2D> | null {
  const patch: Partial<Node2D> = {}
  const wcPatch: Record<string, unknown> = {}
  let multiItemsRaw: unknown
  if (Array.isArray(evaluated)) {
    if (node?.type === 'multi-slider') multiItemsRaw = evaluated
  } else if (evaluated && typeof evaluated === 'object') {
    const obj = evaluated as Record<string, unknown>
    if (node?.type === 'multi-slider' && (Array.isArray(obj.items) || Array.isArray(obj.multiSliderData) || Array.isArray(obj.values) || Array.isArray(obj.dataModel) || Array.isArray(obj.data))) {
      multiItemsRaw = obj.items ?? obj.multiSliderData ?? obj.values ?? obj.dataModel ?? obj.data
    }
  }
  const applyObject = (obj: Record<string, unknown>) => {
    const valueRaw = obj.value ?? obj.current
    const minRaw = obj.min ?? obj.minValue
    const maxRaw = obj.max ?? obj.maxValue
    const rangeMinRaw = obj.rangeMin ?? obj.start
    const rangeMaxRaw = obj.rangeMax ?? obj.end
    if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) {
      patch.value = Number(valueRaw)
    }
    if (minRaw !== undefined && minRaw !== null && minRaw !== '' && Number.isFinite(Number(minRaw))) {
      patch.minValue = Number(minRaw)
    }
    if (maxRaw !== undefined && maxRaw !== null && maxRaw !== '' && Number.isFinite(Number(maxRaw))) {
      patch.maxValue = Number(maxRaw)
    }
    if (rangeMinRaw !== undefined && rangeMinRaw !== null && rangeMinRaw !== '' && Number.isFinite(Number(rangeMinRaw))) {
      wcPatch.rangeMin = Number(rangeMinRaw)
    }
    if (rangeMaxRaw !== undefined && rangeMaxRaw !== null && rangeMaxRaw !== '' && Number.isFinite(Number(rangeMaxRaw))) {
      wcPatch.rangeMax = Number(rangeMaxRaw)
    }
    if (Array.isArray(obj.values) && obj.values.length >= 2 && node?.type !== 'multi-slider') {
      const nums = obj.values.map(Number)
      if (nums.every((n) => Number.isFinite(n))) {
        if (node?.type === 'range-slider' || node?.type === 'arc-range-slider') {
          wcPatch.rangeMin = Math.min(nums[0]!, nums[1]!)
          wcPatch.rangeMax = Math.max(nums[0]!, nums[1]!)
        }
      }
    }
  }
  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
    applyObject(evaluated as Record<string, unknown>)
  } else if (Array.isArray(evaluated)) {
    applyObject({ values: evaluated })
  } else if (evaluated !== undefined && evaluated !== null && String(evaluated).trim() !== '') {
    const n = Number(evaluated)
    if (Number.isFinite(n)) patch.value = n
  }
  if (multiItemsRaw !== undefined) {
    const staticItems = node ? resolveMultiSliderData(node.widgetConfig, node.value) : []
    const nextItems = mergeMultiSliderBindingData(multiItemsRaw, staticItems)
    if (nextItems.length > 0 || (Array.isArray(multiItemsRaw) && multiItemsRaw.length === 0)) {
      wcPatch.multiSliderData = nextItems
    }
  }
  if (Object.keys(wcPatch).length > 0) {
    patch.widgetConfig = { ...(node?.widgetConfig ?? {}), ...wcPatch } as Node2D['widgetConfig']
  }
  return Object.keys(patch).length > 0 ? patch : null
}

function parseRingItemsPayload(
  input: unknown,
  preserveRoseExtras = false,
  valueResolver?: (item: Record<string, unknown>, index: number) => number | undefined,
): Array<{
  name: string
  value: number
  maxValue?: number
  color?: string
  visible?: boolean
  itemStyle?: Record<string, unknown>
  labelStyle?: Record<string, unknown>
  valueLabelStyle?: Record<string, unknown>
  hoverStyle?: Record<string, unknown>
}> | null {
  let raw: unknown = input
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const obj = input as Record<string, unknown>
    if (obj.pieItems !== undefined) raw = obj.pieItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.values !== undefined) raw = obj.values
  }
  if (!Array.isArray(raw)) return null
  const list = raw
    .map((entry, entryIndex) => {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as Record<string, unknown>
        const name = String(rec.name ?? rec.displayName ?? rec.label ?? rec.title ?? '').trim()
        const resolvedValue = valueResolver?.(rec, entryIndex)
        const valueNum = resolvedValue !== undefined ? resolvedValue : Number(rec.value ?? rec.count ?? 0)
        if (!Number.isFinite(valueNum)) return null
        const maxNum = rec.maxValue !== undefined && rec.maxValue !== null && Number.isFinite(Number(rec.maxValue))
          ? Number(rec.maxValue)
          : undefined
        const item: Record<string, unknown> = { name: name || '1', value: valueNum }
        if (maxNum !== undefined && maxNum > 0) item.maxValue = maxNum
        if (typeof rec.color === 'string' && rec.color.trim()) item.color = rec.color.trim()
        if (typeof rec.visible === 'boolean') item.visible = rec.visible
        if (rec.itemStyle && typeof rec.itemStyle === 'object' && !Array.isArray(rec.itemStyle)) item.itemStyle = rec.itemStyle
        if (rec.labelStyle && typeof rec.labelStyle === 'object' && !Array.isArray(rec.labelStyle)) item.labelStyle = rec.labelStyle
        if (rec.valueLabelStyle && typeof rec.valueLabelStyle === 'object' && !Array.isArray(rec.valueLabelStyle)) item.valueLabelStyle = rec.valueLabelStyle
        if (rec.hoverStyle && typeof rec.hoverStyle === 'object' && !Array.isArray(rec.hoverStyle)) item.hoverStyle = rec.hoverStyle
        if (preserveRoseExtras) {
          if (typeof rec.borderColor === 'string' && rec.borderColor.trim()) item.borderColor = rec.borderColor.trim()
          if (rec.offset !== undefined && Number.isFinite(Number(rec.offset))) item.offset = Number(rec.offset)
          if (typeof rec.selectable === 'boolean') item.selectable = rec.selectable
          if (typeof rec.tag === 'string') item.tag = rec.tag
          if (typeof rec.legendVisible === 'boolean') item.legendVisible = rec.legendVisible
          if (typeof rec.icon === 'string') item.icon = rec.icon
          if (rec.iconWidth !== undefined && Number.isFinite(Number(rec.iconWidth))) item.iconWidth = Number(rec.iconWidth)
          if (rec.iconHeight !== undefined && Number.isFinite(Number(rec.iconHeight))) item.iconHeight = Number(rec.iconHeight)
          for (const key of ['innerLabelStyle', 'outerLabelStyle', 'labelLineStyle', 'selectStyle'] as const) {
            const val = rec[key]
            if (val && typeof val === 'object' && !Array.isArray(val)) item[key] = val
          }
        }
        return item
      }
      const n = Number(entry)
      if (Number.isFinite(n)) return { name: String(entry), value: n }
      return null
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
  return list as Array<{
    name: string
    value: number
    maxValue?: number
    color?: string
    visible?: boolean
    borderColor?: string
    offset?: number
    selectable?: boolean
    tag?: string
    legendVisible?: boolean
    icon?: string
    iconWidth?: number
    iconHeight?: number
    itemStyle?: Record<string, unknown>
    labelStyle?: Record<string, unknown>
    innerLabelStyle?: Record<string, unknown>
    outerLabelStyle?: Record<string, unknown>
    labelLineStyle?: Record<string, unknown>
    valueLabelStyle?: Record<string, unknown>
    hoverStyle?: Record<string, unknown>
    selectStyle?: Record<string, unknown>
  }>
}

const PIE_ITEM_STYLE_KEYS = [
  'itemStyle',
  'labelStyle',
  'valueLabelStyle',
  'innerLabelStyle',
  'outerLabelStyle',
  'labelLineStyle',
  'hoverStyle',
  'selectStyle',
  'color',
  'borderColor',
  'icon',
  'iconWidth',
  'iconHeight',
  'legendVisible',
  'offset',
  'visible',
  'selectable',
] as const

function mergeStaticPieStyle(staticValue: unknown, incomingValue: unknown): unknown {
  const staticRecord = staticValue && typeof staticValue === 'object' && !Array.isArray(staticValue)
    ? staticValue as Record<string, unknown>
    : undefined
  const incomingRecord = incomingValue && typeof incomingValue === 'object' && !Array.isArray(incomingValue)
    ? incomingValue as Record<string, unknown>
    : undefined
  if (staticRecord && incomingRecord) {
    const merged: Record<string, unknown> = { ...incomingRecord }
    for (const [key, val] of Object.entries(staticRecord)) {
      if (val === undefined) continue
      if (merged[key] !== undefined) merged[key] = mergeStaticPieStyle(val, merged[key])
      else merged[key] = val
    }
    return merged
  }
  if (staticValue === undefined || staticValue === null || staticValue === '') return incomingValue
  return staticValue
}

function mergePieItemWithStatic(incomingEntry: unknown, staticValue: unknown): Record<string, unknown> {
  const staticRecord = staticValue && typeof staticValue === 'object' && !Array.isArray(staticValue)
    ? staticValue as Record<string, unknown>
    : undefined
  if (incomingEntry && typeof incomingEntry === 'object' && !Array.isArray(incomingEntry)) {
    const incoming = incomingEntry as Record<string, unknown>
    const merged: Record<string, unknown> = staticRecord ? { ...staticRecord } : {}
    const styleKeySet = new Set<string>(PIE_ITEM_STYLE_KEYS)
    for (const [key, value] of Object.entries(incoming)) {
      if (value === undefined || styleKeySet.has(key)) continue
      merged[key] = value
    }
    for (const key of PIE_ITEM_STYLE_KEYS) {
      if (staticRecord && staticRecord[key] !== undefined) merged[key] = staticRecord[key]
      else delete merged[key]
    }
    return merged
  }
  const numeric = Number(incomingEntry)
  if (!Number.isFinite(numeric)) return staticRecord ? { ...staticRecord } : {}
  if (staticRecord) return { ...staticRecord, value: numeric }
  return { name: String(incomingEntry ?? ''), value: numeric }
}

function extractPieBoundRawItems(input: unknown): unknown[] | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        return null
      }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.pieItems !== undefined) raw = obj.pieItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.values !== undefined) raw = obj.values
  }
  if (!Array.isArray(raw)) return null
  return raw
}

const RING_PIE3D_STYLE_KEYS = new Set([
  'itemStyle', 'labelStyle', 'valueLabelStyle', 'innerLabelStyle', 'outerLabelStyle', 'labelLineStyle',
  'hoverStyle', 'selectStyle', 'color', 'borderColor', 'topColor', 'bottomColor', 'outerArcColor',
  'innerArcColor', 'startFaceColor', 'endFaceColor', 'height', 'offset', 'offsetY', 'visible', 'selectable',
  'icon', 'iconWidth', 'iconHeight', 'legendVisible',
])

function parseRingPie3DDataItems(node: Node2D, input: unknown): ReturnType<typeof parseRingItemsPayload> {
  const rawItems = extractPieBoundRawItems(input)
  if (!rawItems) return null
  const existing = Array.isArray(node.chartData?.pieItems)
    ? (node.chartData?.pieItems as Array<Record<string, unknown>>)
    : []
  const used = new Set<number>()
  const output: Array<Record<string, unknown>> = []
  rawItems.forEach((entry, idx) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? entry as Record<string, unknown>
      : undefined
    const incomingName = rec
      ? String(rec.name ?? rec.displayName ?? rec.label ?? rec.title ?? '').trim()
      : ''
    let staticIdx = -1
    if (incomingName) {
      staticIdx = existing.findIndex((item, i) => !used.has(i) && String(item?.name ?? item?.displayName ?? '') === incomingName)
      if (staticIdx < 0) staticIdx = existing.findIndex((item, i) => !used.has(i) && String(item?.name ?? item?.displayName ?? '') === String(entry ?? ''))
    }
    if (staticIdx < 0 && idx < existing.length && !used.has(idx)) staticIdx = idx
    const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
    if (staticIdx >= 0) used.add(staticIdx)
    const next: Record<string, unknown> = staticItem ? { ...staticItem } : { name: String(idx + 1), value: 0 }
    if (rec) {
      if (incomingName) next.name = incomingName
      if (rec.displayName !== undefined && incomingName) next.displayName = incomingName
      const rawValue = rec.value !== undefined ? rec.value : rec.count
      if (rawValue !== undefined && rawValue !== null && rawValue !== '' && Number.isFinite(Number(rawValue))) next.value = Number(rawValue)
      if (rec.maxValue !== undefined && rec.maxValue !== null && Number.isFinite(Number(rec.maxValue)) && Number(rec.maxValue) > 0) next.maxValue = Number(rec.maxValue)
      if (typeof rec.tag === 'string') next.tag = rec.tag
    } else if (Number.isFinite(Number(entry))) {
      next.value = Number(entry)
    } else if (typeof entry === 'string' && !staticItem) {
      next.name = entry
    }
    for (const styleKey of RING_PIE3D_STYLE_KEYS) {
      if (staticItem && staticItem[styleKey] !== undefined) next[styleKey] = staticItem[styleKey]
      else if (!staticItem) delete next[styleKey]
    }
    output.push(next)
  })
  return output as ReturnType<typeof parseRingItemsPayload>
}

function applyRingPie3DDataOnlyToItem(current: Record<string, unknown>, incoming: Record<string, unknown>): void {
  const name = incoming.name ?? incoming.displayName ?? incoming.label ?? incoming.title
  if (name !== undefined && name !== null) current.name = String(name)
  if (incoming.displayName !== undefined && incoming.displayName !== null) current.displayName = String(incoming.displayName)
  const rawValue = incoming.value !== undefined ? incoming.value : incoming.count
  if (rawValue !== undefined && rawValue !== null && rawValue !== '' && Number.isFinite(Number(rawValue))) current.value = Number(rawValue)
  if (incoming.maxValue !== undefined && incoming.maxValue !== null && Number.isFinite(Number(incoming.maxValue)) && Number(incoming.maxValue) > 0) current.maxValue = Number(incoming.maxValue)
  if (typeof incoming.tag === 'string') current.tag = incoming.tag
}

const RADAR_ITEM_STYLE_KEYS = new Set([
  'lineStyle', 'symbolStyle', 'areaStyle', 'labelStyle', 'hoverStyle',
  'icon', 'iconWidth', 'iconHeight', 'visible', 'legendVisible',
])

function parseRadarDataItems(node: Node2D, input: unknown): ReturnType<typeof parseRadarItemsPayload> {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try { raw = JSON.parse(trimmed) } catch { raw = input }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.radarItems !== undefined) raw = obj.radarItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.values !== undefined) raw = obj.values
  }
  if (!Array.isArray(raw)) return null
  const existing = Array.isArray(node.chartData?.radarItems)
    ? (node.chartData?.radarItems as Array<Record<string, unknown>>)
    : []
  const used = new Set<number>()
  if (raw.length > 0 && raw.every((entry) => typeof entry === 'number' || typeof entry === 'string')) {
    const values = raw.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
    const staticItem = existing[0]
    const next: Record<string, unknown> = staticItem ? { ...staticItem } : { name: 'series1', value: [] }
    next.value = values
    return [next] as ReturnType<typeof parseRadarItemsPayload>
  }
  const output: Array<Record<string, unknown>> = []
  raw.forEach((entry, idx) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? entry as Record<string, unknown>
      : undefined
    const incomingName = rec
      ? String(rec.name ?? rec.displayName ?? rec.title ?? rec.label ?? '').trim()
      : ''
    let staticIdx = -1
    if (incomingName) {
      staticIdx = existing.findIndex((item, i) => !used.has(i) && String(item?.name ?? item?.displayName ?? '') === incomingName)
    }
    if (staticIdx < 0 && idx < existing.length && !used.has(idx)) staticIdx = idx
    const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
    if (staticIdx >= 0) used.add(staticIdx)
    if (!rec && !Array.isArray(entry) && !Number.isFinite(Number(entry))) return
    const next: Record<string, unknown> = staticItem ? { ...staticItem } : { name: incomingName || `series${idx + 1}`, value: [] }
    if (Array.isArray(entry)) {
      next.value = entry.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
    } else if (rec) {
      if (incomingName) next.name = incomingName
      if (typeof rec.tag === 'string') next.tag = rec.tag
      if (rec.value !== undefined || rec.values !== undefined || rec.data !== undefined) {
        next.value = parseRadarSeriesValue(rec.value ?? rec.values ?? rec.data)
      }
      const rawItem = rec.item ?? rec.items
      if (Array.isArray(rawItem)) {
        next.item = rawItem.map((v) => (typeof v === 'string' ? v : String((v as { name?: unknown })?.name ?? v ?? '')))
      }
    } else if (Number.isFinite(Number(entry))) {
      next.value = [Number(entry)]
    }
    for (const key of RADAR_ITEM_STYLE_KEYS) {
      if (staticItem && staticItem[key] !== undefined) next[key] = staticItem[key]
      else if (!staticItem) delete next[key]
    }
    output.push(next)
  })
  return output as ReturnType<typeof parseRadarItemsPayload>
}

function applyRadarDataOnlyToItem(current: Record<string, unknown>, incoming: Record<string, unknown>): void {
  const name = incoming.name ?? incoming.displayName ?? incoming.title ?? incoming.label
  if (name !== undefined && name !== null) current.name = String(name)
  if (typeof incoming.tag === 'string') current.tag = incoming.tag
  if (incoming.value !== undefined || incoming.values !== undefined || incoming.data !== undefined) {
    current.value = parseRadarSeriesValue(incoming.value ?? incoming.values ?? incoming.data)
  }
  const rawItem = incoming.item ?? incoming.items
  if (Array.isArray(rawItem)) {
    current.item = rawItem.map((v) => (typeof v === 'string' ? v : String((v as { name?: unknown })?.name ?? v ?? '')))
  }
}

function parsePieItemsWithStatic(node: Node2D, input: unknown) {
  const rawItems = extractPieBoundRawItems(input)
  if (!rawItems) return null
  const existing = Array.isArray(node.chartData?.pieItems)
    ? (node.chartData?.pieItems as Array<Record<string, unknown>>)
    : []
  const used = new Set<number>()
  const mergedItems = rawItems.map((entry, idx) => {
    const incomingRecord = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? entry as Record<string, unknown>
      : undefined
    const incomingName = incomingRecord
      ? String(incomingRecord.name ?? incomingRecord.displayName ?? incomingRecord.label ?? incomingRecord.title ?? '').trim()
      : ''
    let staticIdx = -1
    if (incomingName) {
      staticIdx = existing.findIndex((item, i) => !used.has(i) && String(item?.name ?? item?.displayName ?? '') === incomingName)
    }
    if (staticIdx < 0 && incomingName) {
      staticIdx = existing.findIndex((item, i) => !used.has(i) && String(item?.name ?? item?.displayName ?? '') === String(entry ?? ''))
    }
    if (staticIdx < 0 && idx < existing.length && !used.has(idx)) staticIdx = idx
    const staticItem = staticIdx >= 0 ? existing[staticIdx] : undefined
    if (staticIdx >= 0) used.add(staticIdx)
    return mergePieItemWithStatic(entry, staticItem)
  })
  const config = resolvePieConfig(node.widgetConfig ?? {}, node)
  return parseRingItemsPayload(mergedItems, true, (rec, idx) => resolvePieValue(rec, idx, config, node))
}


function parseRadarSeriesValue(raw: unknown): number[] {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        value = JSON.parse(trimmed)
      } catch {
        value = raw
      }
    }
  }
  if (Array.isArray(value)) return value.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
  if (value !== undefined && value !== null && Number.isFinite(Number(value))) return [Number(value)]
  return []
}

function parseRadarItemsPayload(input: unknown): Array<Record<string, unknown>> | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        raw = input
      }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.radarItems !== undefined) raw = obj.radarItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.values !== undefined) raw = obj.values
  }
  if (!Array.isArray(raw)) return null
  if (raw.length > 0 && raw.every((entry) => typeof entry === 'number' || typeof entry === 'string')) {
    return [{ name: 'series1', value: raw.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0)) }]
  }
  const list = raw.map((entry, index) => {
    if (Array.isArray(entry)) return { name: `series${index + 1}`, value: parseRadarSeriesValue(entry) }
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>
      const rawItem = rec.item ?? rec.items
      const out: Record<string, unknown> = {
        name: String(rec.name ?? rec.displayName ?? rec.title ?? rec.label ?? '').trim() || `series${index + 1}`,
        value: parseRadarSeriesValue(rec.value ?? rec.values ?? rec.data),
      }
      if (Array.isArray(rawItem)) out.item = rawItem.map((v: unknown) => (typeof v === 'string' ? v : String((v as { name?: unknown })?.name ?? v ?? '')))
      if (typeof rec.tag === 'string') out.tag = rec.tag
      if (typeof rec.visible === 'boolean') out.visible = rec.visible
      for (const key of ['lineStyle', 'symbolStyle', 'areaStyle', 'labelStyle', 'hoverStyle']) {
        if (rec[key] && typeof rec[key] === 'object' && !Array.isArray(rec[key])) out[key] = rec[key]
      }
      if (typeof rec.icon === 'string') out.icon = rec.icon
      if (Number.isFinite(Number(rec.iconWidth))) out.iconWidth = Number(rec.iconWidth)
      if (Number.isFinite(Number(rec.iconHeight))) out.iconHeight = Number(rec.iconHeight)
      if (typeof rec.legendVisible === 'boolean') out.legendVisible = rec.legendVisible
      return out
    }
    if (Number.isFinite(Number(entry))) return { name: `series${index + 1}`, value: [Number(entry)] }
    return null
  }).filter((entry): entry is Record<string, unknown> => Boolean(entry))
  return list
}

function parseTreeMapItemsPayload(input: unknown): Array<Record<string, unknown>> | null {
  let raw: unknown = input
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        raw = JSON.parse(trimmed)
      } catch {
        raw = input
      }
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>
    if (obj.treeMapItems !== undefined) raw = obj.treeMapItems
    else if (obj.items !== undefined) raw = obj.items
    else if (obj.dataModel !== undefined) raw = obj.dataModel
    else if (obj.datas !== undefined) raw = obj.datas
    else if (obj.data !== undefined) raw = obj.data
    else if (obj.children !== undefined) raw = [obj]
  }
  if (!Array.isArray(raw)) return null
  const convert = (list: unknown[]): Array<Record<string, unknown>> => {
    const out: Array<Record<string, unknown>> = []
    list.forEach((entry, index) => {
      if (entry === null || entry === undefined) return
      if (typeof entry === 'number' || typeof entry === 'string') {
        const n = Number(entry)
        out.push({ name: String(entry), value: Number.isFinite(n) ? n : 0 })
        return
      }
      if (typeof entry !== 'object' || Array.isArray(entry)) return
      const rec = entry as Record<string, unknown>
      const item: Record<string, unknown> = {
        name: String(rec.name ?? rec.displayName ?? rec.label ?? rec.title ?? '').trim() || String(index + 1),
      }
      if (rec.displayName !== undefined) item.displayName = String(rec.displayName)
      if (rec.tag !== undefined) item.tag = String(rec.tag)
      if (typeof rec.visible === 'boolean') item.visible = rec.visible
      if (rec.value !== undefined && Number.isFinite(Number(rec.value))) item.value = Number(rec.value)
      if (typeof rec.background === 'string') item.background = rec.background
      if (typeof rec.backgroundImage === 'string') item.backgroundImage = rec.backgroundImage
      if (rec.cornerRadius !== undefined) item.cornerRadius = rec.cornerRadius
      if (Array.isArray(rec.children)) item.children = convert(rec.children)
      out.push(item)
    })
    return out
  }
  return convert(raw)
}


function parseTidyTreePayload(input: unknown): Record<string, unknown>[] | null {
  if (input === undefined || input === null) return null
  if (typeof input === 'string') {
    const trimmed = input.trim()
    if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) return null
  }
  const items = normalizeTidyTreeItems(input)
  if (items.length > 0) return items as Record<string, unknown>[]
  if (Array.isArray(input)) return []
  if (input && typeof input === 'object') return []
  return null
}

function parseTidyTreePath(prop: string): { indices: number[]; field?: string } | null {
  const match = /^(?:treeItems|chartData\.treeItems|dataModel|datas|data)((?:\[\d+\](?:\.children\[\d+\])*))(?:\.(name|displayName|tag|disabled|value|itemStyle|labelStyle|lineStyle|hoverStyle|disabledStyle))?$/.exec(prop)
  if (!match) return null
  const indices = Array.from(match[1]!.matchAll(/\[(\d+)\]/g)).map((m) => Number(m[1]))
  return { indices, field: match[2] }
}

function getTidyTreeAtPath(items: Record<string, unknown>[], indices: number[]): Record<string, unknown> | null {
  let list = items
  let node: Record<string, unknown> | null = null
  for (const index of indices) {
    const next = Array.isArray(list) ? list[index] : undefined
    if (!next || typeof next !== 'object' || Array.isArray(next)) return null
    node = next as Record<string, unknown>
    list = Array.isArray(node.children) ? (node.children as Record<string, unknown>[]) : []
  }
  return node
}

function updateTidyTreeAtPath(items: Record<string, unknown>[], indices: number[], updater: (node: Record<string, unknown>) => Record<string, unknown>): Record<string, unknown>[] {
  const [index, ...rest] = indices
  if (index === undefined) return items
  const copy = items.map((item) => ({ ...(item as Record<string, unknown>) }))
  while (copy.length <= index) copy.push({ name: `1-${copy.length + 1}`, displayName: `1-${copy.length + 1}`, value: 0, children: [] })
  if (rest.length === 0) {
    copy[index] = updater({ ...(copy[index] ?? {}) })
    return copy
  }
  const current = { ...(copy[index] ?? {}) }
  const children = Array.isArray(current.children) ? (current.children as Record<string, unknown>[]).map((c) => ({ ...c })) : []
  current.children = updateTidyTreeAtPath(children, rest, updater)
  copy[index] = current
  return copy
}

function withChordLinksConfig(node: Node2D, links: unknown[]): Node2D['widgetConfig'] {
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const cfg = resolveChordConfig(wc, node)
  return { ...wc, chordConfig: { ...cfg, links } } as unknown as Node2D['widgetConfig']
}

function withSankeyLinksConfig(node: Node2D, links: unknown[]): Node2D['widgetConfig'] {
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const cfg = resolveSankeyChartConfig(wc, node)
  return { ...wc, sankeyConfig: { ...cfg, links } } as unknown as Node2D['widgetConfig']
}

function applyChordLinksWithNodes(node: Node2D, links: unknown[]): Node2D {
  const merged = mergeChordBindingData(node, { links })
  return {
    ...node,
    chartData: {
      ...(node.chartData ?? {}),
      sourceMode: node.chartData?.sourceMode ?? 'static',
      ...(merged?.nodes ? { chordNodes: merged.nodes } : {}),
    },
    widgetConfig: withChordLinksConfig(node, links),
  }
}

function applySankeyLinksWithNodes(node: Node2D, links: unknown[]): Node2D {
  const merged = mergeSankeyBindingData(node, { links })
  return {
    ...node,
    chartData: {
      ...(node.chartData ?? {}),
      sourceMode: node.chartData?.sourceMode ?? 'static',
      ...(merged?.nodes ? { sankeyNodes: merged.nodes as NonNullable<Node2D['chartData']>['sankeyNodes'] } : {}),
    },
    widgetConfig: withSankeyLinksConfig(node, links),
  }
}

function applyChordGraphBinding(node: Node2D, input: unknown, sourceMode: 'static' | 'datasource'): Node2D | null {
  const merged = mergeChordBindingData(node, input)
  if (!merged) return null
  let next: Node2D = {
    ...node,
    chartData: {
      ...(node.chartData ?? {}),
      sourceMode,
      ...(merged.nodes ? { chordNodes: merged.nodes } : {}),
    },
  }
  if (merged.links) next = { ...next, widgetConfig: withChordLinksConfig(node, merged.links) }
  return next
}

function applySankeyGraphBinding(node: Node2D, input: unknown, sourceMode: 'static' | 'datasource'): Node2D | null {
  const merged = mergeSankeyBindingData(node, input)
  if (!merged) return null
  let next: Node2D = {
    ...node,
    chartData: {
      ...(node.chartData ?? {}),
      sourceMode,
      ...(merged.nodes ? { sankeyNodes: merged.nodes as NonNullable<Node2D['chartData']>['sankeyNodes'] } : {}),
    },
  }
  if (merged.links) next = { ...next, widgetConfig: withSankeyLinksConfig(node, merged.links) }
  return next
}

function applyChartDataBinding(node: Node2D, attrMap: Record<string, unknown>): Node2D {
  const chartData = node.chartData
  if (!chartData || chartData.sourceMode !== 'property') return node
  const attrKeys = parseAttrKeys(chartData.boundAttr)
  if (attrKeys.length === 0 && !chartData.transformExpr?.trim()) return node

  const result = evaluateBindingExpression(attrKeys, chartData.transformExpr, attrMap, node)
  if (result === undefined || result === null) return node

  let parsed: unknown = result
  if (typeof result === 'string') {
    const trimmed = result.trim()
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        parsed = JSON.parse(trimmed)
      } catch {
        parsed = result
      }
    }
  }

  if (node.type === 'date-picker' || node.type === 'color-picker') {
    let rawValue: unknown = parsed
    let placeholder: string | undefined
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>
      rawValue = node.type === 'color-picker'
        ? obj.value ?? obj.color ?? obj.stroke ?? obj.text
        : obj.value ?? obj.date ?? obj.text
      if (node.type === 'date-picker' && obj.placeholder !== undefined) {
        placeholder = obj.placeholder === null ? '' : String(obj.placeholder)
      }
    }
    if (rawValue === undefined || rawValue === null) return node
    const value = String(rawValue)
    return {
      ...node,
      ...(node.type === 'color-picker' ? { stroke: value } : { text: value }),
      ...(placeholder !== undefined ? { placeholder } : {}),
    }
  }
  if (node.type === 'search-box') {
    if (typeof parsed === 'string' || typeof parsed === 'number' || typeof parsed === 'boolean') {
      return { ...node, text: String(parsed) }
    }
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as { value?: unknown; placeholder?: unknown; text?: unknown }
      const patch: Partial<Node2D> = {}
      if ('value' in obj) {
        patch.text = obj.value === null || obj.value === undefined ? '' : String(obj.value)
      } else if ('text' in obj && obj.text !== undefined) {
        patch.text = String(obj.text)
      }
      if ('placeholder' in obj) {
        patch.placeholder = obj.placeholder === null || obj.placeholder === undefined ? '' : String(obj.placeholder)
      }
      if (Object.keys(patch).length > 0) return { ...node, ...patch }
    }
    return node
  }
  if (node.type === 'data-list') {
    const model = parseListBindingPayload(parsed)
    if (!model) return node
    const wc = ((node.widgetConfig ?? {}) as Record<string, unknown>)
    const rawCfg = wc.listConfig && typeof wc.listConfig === 'object' && !Array.isArray(wc.listConfig)
      ? { ...(wc.listConfig as Record<string, unknown>) }
      : {}
    let widgetConfig = node.widgetConfig
    if (model.items !== undefined) {
      const staticItems = getListItems(node, false, 'zh-CN')
      const normalized = mergeListBindingItems(model.items, staticItems, 'zh-CN')
      const stored = listItemsToStorage(normalized)
      widgetConfig = {
        ...wc,
        items: stored.items,
        listConfig: { ...rawCfg, itemProps: stored.itemProps },
      } as Node2D['widgetConfig']
    }
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
      ...(widgetConfig !== node.widgetConfig ? { widgetConfig } : {}),
    }
  }
  if (node.type === 'dialog-box') {
    return applyDialogBoundPayload(node, parsed)
  }
  if (node.type === 'legend') {
    return applyLegendBoundPayload(node, parsed)
  }
  if (EMBEDDED_BINDING_TYPES.has(node.type)) {
    return applyEmbeddedBoundPayload(node, parsed)
  }
  if (node.type === 'icon-group') {
    return applyIconGroupBoundPayload(node, parsed)
  }
  if (node.type === 'pagination') {
    return applyPaginationBoundPayload(node, parsed)
  }
  if (node.type === 'data-tree') {
    return applyTreeBoundPayload(node, parsed)
  }
  if (node.type === 'table' || node.type === 'tree-table') {
    return applyTableBoundPayload(node, parsed, node.type === 'tree-table')
  }
  if (node.type === 'select') {
    const model = parseSelectPayload(parsed)
    if (!model) return node
    const existing = normalizeSelectData(node.dropdownData ?? node.options, [])
    const nextData = mergeSelectOptionIcons(model.data, existing)
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
      dropdownData: nextData,
      options: selectDataToOptions(nextData),
    }
  }
  if (node.type === 'checkbox-button') {
    const model = parseCheckboxButtonPayload(parsed, getCheckboxGroupData(node))
    if (!model) return node
    const fallbackSelected = node.selectedOption ?? ''
    const selected = model.selectedOption !== undefined ? model.selectedOption : fallbackSelected
    const patched = checkboxButtonSelectionPatch(node, model.data, selected)
    return {
      ...node,
      selectedOption: patched.selectedOption,
      widgetConfig: patched.widgetConfig,
    }
  }
  if (node.type === 'multi-select' || node.type === 'tpl-select' || node.type === 'tpl-multi-select') {
    let rawOptions: unknown = parsed
    let selected: string | undefined
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown; selected?: unknown }
      if (obj.options !== undefined || obj.dropdownData !== undefined) rawOptions = obj.options ?? obj.dropdownData
      if (typeof obj.selectedOption === 'string') selected = obj.selectedOption
      else if (Array.isArray(obj.selectedOption)) selected = obj.selectedOption.map(String).join(',')
      else if (typeof obj.selected === 'string') selected = obj.selected
      else if (Array.isArray(obj.selected)) selected = obj.selected.map(String).join(',')
    }
    const normalizeOptions = node.type === 'tpl-select' ? normalizeTemplateSelectOptions : node.type === 'tpl-multi-select' ? normalizeTemplateMultiSelectOptions : normalizeMultiSelectOptions
    const opts = mergeSelectLikeBoundOptions(
      rawOptions,
      normalizeOptions,
      resolveSelectLikeStaticOptions(node, normalizeOptions),
    )
    if (opts.length > 0) {
      return {
        ...node,
        dropdownData: opts,
        options: opts.map((o) => o.label),
        ...(selected !== undefined ? { selectedOption: selected } : {}),
      }
    }
    return node
  }
  if (node.type === 'area-select') {
    return applyAreaBoundPayload(node, parsed)
  }
  if (node.type === 'roam-panel') {
    return applyRoamBoundPayload(node, parsed)
  }
  if (node.type === 'button-group') {
    const staticData = normalizeButtonGroupData(node.widgetConfig?.buttonGroupData ?? node.options, [])
    const model = parseButtonGroupPayload(parsed, staticData)
    if (!model) return node
    const valueMode = Boolean(resolveButtonGroupConfig(node.widgetConfig ?? {}).valueMode)
    const selectedOption = model.selectedOption ?? node.selectedOption ?? ''
    const selectedKeys = resolveButtonGroupSelectedKeys(selectedOption, model.data, valueMode)
    const data = syncButtonGroupSelection(
      model.data.map((item) => ({
        ...item,
        checked: selectedKeys.some((token) => buttonGroupItemMatches(item, token, valueMode)),
      })),
      selectedKeys.join(','),
      valueMode,
    )
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        buttonGroupData: data,
        options: buttonGroupDataToOptions(data),
      } as Node2D['widgetConfig'],
    }
  }
  if (node.type === 'compass') {
    const angle = normalizeCompassAngle(parsed)
    if (angle === undefined) return node
    return {
      ...node,
      value: angle,
      widgetConfig: { ...(node.widgetConfig ?? {}), angle } as Node2D['widgetConfig'],
    }
  }
  if (node.type === 'flop') {
    const patch = flopPatchFromEvaluated(node, parsed)
    return patch ? { ...node, ...patch } : node
  }
  if (node.type === 'category-nav') {
    const model = parseCategoryPayload(parsed)
    if (!model) return node
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        categoryData: model.data,
        items: model.items,
      },
    }
  }
  if (node.type === 'top-menu') {
    const model = parseTopMenuPayload(parsed)
    if (!model) return node
    return {
      ...node,
      ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        topMenuData: model.data,
        items: model.items,
      },
    }
  }
  if (node.type === 'side-menu') {
    const model = parseSideMenuPayload(parsed)
    if (!model) return node
    return {
      ...node,
      ...(model.selectedOption ? { selectedOption: model.selectedOption } : {}),
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        sideMenuData: model.data,
        items: model.items,
      },
    }
  }
  if (node.type === 'carousel') {
    const model = parseCarouselPayload(parsed)
    if (!model) return node
    return {
      ...node,
      ...(model.selectedOption ? { selectedOption: model.selectedOption } : {}),
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        items: model.items,
        frameImages: model.frameImages,
      },
    }
  }
  if (node.type === 'collapse-panel') {
    if (parsed !== undefined && parsed !== null) {
      const staticData = (node.widgetConfig?.dataModel ?? node.widgetConfig?.items ?? []) as unknown
      const dataModel = mergeCollapseBindingData(parsed, Array.isArray(staticData) ? staticData as any : [])
      return {
        ...node,
        widgetConfig: { ...(node.widgetConfig ?? {}), dataModel },
      }
    }
    return node
  }
  if (node.type === 'input' || node.type === 'input-password' || node.type === 'textarea') {
    const patch = textInputPatchFromEvaluated(parsed, node.type === 'input')
    return patch ? { ...node, ...patch } : node
  }
  if (node.type === 'slider' || node.type === 'arc-slider' || node.type === 'range-slider' || node.type === 'multi-slider' || node.type === 'arc-range-slider') {
    const patch = sliderPatchFromEvaluated(parsed, node)
    return patch ? { ...node, ...patch } : node
  }
  if (node.type === 'chart-ring' || node.type === 'chart-pie' || node.type === 'chart-pie3d' || node.type === 'chart-rose') {
    const items = node.type === 'chart-pie'
      ? parsePieItemsWithStatic(node, parsed)
      : parseRingPie3DDataItems(node, parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', pieItems: items },
    }
  }
  if (node.type === 'chart-radar') {
    const items = parseRadarDataItems(node, parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', radarItems: items as NonNullable<Node2D['chartData']>['radarItems'] },
    }
  }
  if (node.type === 'chart-wordcloud') {
    const items = mergeWordCloudBindingItems(node, parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', wordCloudItems: items },
    }
  }
  if (node.type === 'chart-funnel') {
    const items = mergeFunnelBindingItems(node, parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', funnelItems: items },
    }
  }
  if (node.type === 'chart-chord') {
    const applied = applyChordGraphBinding(node, parsed, 'static')
    if (!applied) return node
    return { ...applied, chartData: { ...(applied.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property' } }
  }
  if (node.type === 'chart-treemap') {
    const items = parseTreeMapItemsPayload(parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', treeMapItems: items as NonNullable<Node2D['chartData']>['treeMapItems'] },
    }
  }
  if (node.type === 'chart-sunburst') {
    const merged = mergeSunburstBindingData(node, parsed)
    if (!merged) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', sunburstItems: merged.items as NonNullable<Node2D['chartData']>['sunburstItems'] },
    }
  }
  if (node.type === 'chart-circle-pack') {
    const items = parseCirclePackItemsPayload(parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', circlePackItems: items as NonNullable<Node2D['chartData']>['circlePackItems'] },
    }
  }
  if (node.type === 'chart-rank') {
    const items = mergeRankItemsPayload(node.chartData?.rankItems, parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', rankItems: items as NonNullable<Node2D['chartData']>['rankItems'] },
    }
  }
  if (node.type === 'chart-sankey') {
    const applied = applySankeyGraphBinding(node, parsed, 'static')
    if (!applied) return node
    return { ...applied, chartData: { ...(applied.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property' } }
  }
  if (node.type === 'chart-tree') {
    const items = parseTidyTreePayload(parsed)
    if (!items) return node
    return {
      ...node,
      chartData: { ...(node.chartData ?? {}), sourceMode: node.chartData?.sourceMode ?? 'property', treeItems: items as NonNullable<Node2D['chartData']>['treeItems'] },
    }
  }
  if (node.type === 'liquid') {
    const patch = liquidPatchFromEvaluated(parsed)
    return patch ? { ...node, ...patch } : node
  }
  if (node.type === 'progress') {
    const patch = progressPatchFromEvaluated(parsed)
    return patch ? { ...node, ...patch } : node
  }
  if (node.type === 'gauge' || node.type === 'input-number') {
    const patch = gaugePatchFromEvaluated(parsed)
    return patch ? { ...node, ...patch } : node
  }
  if (node.type === 'image-card') {
    return applyImageCardBoundPayload(node, parsed)
  }
  if (node.type === 'count-card') {
    return applyCountCardBoundPayload(node, parsed)
  }
  if (node.type === 'weather-ctrl') {
    return applyWeatherBoundPayload(node, parsed)
  }
  if (node.type === 'button') {
    return applyButtonBoundPayload(node, parsed)
  }
  if (node.type === 'toggle-button' || node.type === 'switch') {
    return applyToggleSwitchBoundPayload(node, parsed)
  }
  if (node.type === 'text') {
    const raw = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>).value ?? (parsed as Record<string, unknown>).text ?? (parsed as Record<string, unknown>).label
      : parsed
    if (raw !== undefined && raw !== null) {
      return { ...node, text: typeof raw === 'string' ? raw : String(raw) }
    }
  }
  if (node.type === 'edge' || node.type === 'pipe2d' || node.type === 'cross-line') {
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>
      const patch: Partial<Node2D> = {}
      if ('flowEnabled' in obj) {
        patch.flowEnabled = typeof obj.flowEnabled === 'boolean'
          ? obj.flowEnabled
          : !['false', '0', 'no', 'off', ''].includes(String(obj.flowEnabled ?? '').trim().toLowerCase())
      }
      if ('flowSpeed' in obj && Number.isFinite(Number(obj.flowSpeed))) {
        patch.flowSpeed = Math.max(0, Number(obj.flowSpeed))
      }
      if (Object.keys(patch).length > 0) return { ...node, ...patch }
    }
  }
  if (typeof parsed === 'number' && Number.isFinite(parsed)) {
    return { ...node, value: parsed }
  }
  if (typeof parsed === 'boolean') {
    return { ...node, value: parsed ? 1 : 0, text: parsed ? 'true' : 'false' }
  }
  if (typeof parsed === 'string') {
    const num = Number(parsed)
    if (parsed.trim() !== '' && Number.isFinite(num)) {
      return { ...node, value: num }
    }
    return { ...node, text: parsed }
  }
  if (isCategorySeriesChartType(node.type) && Array.isArray(parsed)) {
    const series = mergeBoundSeriesCollection(parsed, node.type, chartData.series)
    if (series) {
      return {
        ...node,
        chartData: {
          ...chartData,
          sourceMode: node.chartData?.sourceMode ?? 'property',
          series: series as NonNullable<Node2D['chartData']>['series'],
        },
      }
    }
  }
  if (typeof parsed === 'object' && parsed !== null) {
    const obj = parsed as Record<string, unknown>
    const next: Node2D = { ...node }
    if (typeof obj.value === 'number' && Number.isFinite(obj.value)) {
      next.value = obj.value
    } else if (typeof obj.value === 'string' && obj.value.trim() !== '' && Number.isFinite(Number(obj.value))) {
      next.value = Number(obj.value)
    }
    if (typeof obj.text === 'string') {
      next.text = obj.text
    }
    if (isCategorySeriesChartType(node.type)) {
      const merged = mergeCategorySeriesBindingData(obj, node.type, chartData.series, chartData.categories)
      if (merged) {
        next.chartData = {
          ...chartData,
          ...(merged.categories ? { categories: merged.categories } : {}),
          ...(merged.series ? { series: merged.series as NonNullable<Node2D['chartData']>['series'] } : {}),
        }
      }
    }
    return next
  }

  return node
}

function applyNodeBindings(
  node: Node2D,
  attrMap: Record<string, unknown>,
  datasetData: Record<string, unknown>,
): Node2D {
  const hasSlotBindings = (node.bindings?.length ?? 0) > 0
  const hasChartDataBinding = node.chartData?.sourceMode === 'property' && Boolean(node.chartData.boundAttr)
  const hasDataSourceModelBinding =
    node.chartData?.sourceMode === 'datasource' && Boolean(node.chartData.bindingSlot)
  const hasResourceModelBinding =
    node.type === 'resource-instance' && Boolean(node.chartData?.bindingSlot)
  if (!hasSlotBindings && !hasChartDataBinding && !hasDataSourceModelBinding && !hasResourceModelBinding) {
    return node
  }

  let next = node

  if (node.type === 'resource-instance') {
    return applyResourceInstanceBindings(node, attrMap, datasetData)
  }

  if (hasChartDataBinding) {
    next = applyChartDataBinding(next, attrMap)
  } else if (hasDataSourceModelBinding && (isCategorySeriesChartType(node.type) || node.type === 'date-picker' || node.type === 'color-picker' || node.type === 'multi-select' || node.type === 'tpl-select' || node.type === 'tpl-multi-select' || node.type === 'select' || node.type === 'text' || node.type === 'edge' || node.type === 'pipe2d' || node.type === 'cross-line' || node.type === 'text-box' || node.type === 'textarea' || node.type === 'input' || node.type === 'input-password' || node.type === 'input-number' || node.type === 'search-box' || node.type === 'area-select' || node.type === 'toggle-button' || node.type === 'switch' || node.type === 'collapse-panel' || node.type === 'transfer-box' || node.type === 'rotate-panel' || node.type === 'carousel' || node.type === 'top-menu' || node.type === 'side-menu' || node.type === 'category-nav' || node.type === 'calendar-box' || node.type === 'timeline-box' || node.type === 'flop' || node.type === 'compass' || node.type === 'liquid' || node.type === 'progress' || node.type === 'gauge' || node.type === 'chart-ring' || node.type === 'chart-pie' || node.type === 'chart-pie3d' || node.type === 'chart-rose' || node.type === 'chart-radar' || node.type === 'chart-wordcloud' || node.type === 'chart-funnel' || node.type === 'chart-chord' || node.type === 'chart-treemap' || node.type === 'chart-sunburst' || node.type === 'chart-circle-pack' || node.type === 'chart-tree' || node.type === 'chart-line' || node.type === 'chart-area' || node.type === 'chart-stacked-area' || node.type === 'chart-bar' || node.type === 'chart-stacked-column' || node.type === 'chart-hbar' || node.type === 'chart-stacked-hbar' || node.type === 'chart-percent-hbar' || node.type === 'chart-histogram' || node.type === 'chart-dot' || node.type === 'chart-bubble' || node.type === 'chart-candlestick' || node.type === 'chart-boxplot' || node.type === 'chart-butterfly' || node.type === 'chart-rank' || node.type === 'chart-sankey' || node.type === 'button-group' || node.type === 'checkbox-button' || node.type === 'slider' || node.type === 'arc-slider' || node.type === 'range-slider' || node.type === 'multi-slider' || node.type === 'arc-range-slider' || node.type === 'data-list' || node.type === 'data-tree' || node.type === 'table' || node.type === 'tree-table' || node.type === 'icon-group' || node.type === 'pagination' || node.type === 'embed-view' || node.type === 'iframe2d' || node.type === 'html-box' || node.type === 'dialog-box' || node.type === 'legend' || node.type === 'button' || node.type === 'roam-panel' || node.type === 'image-card' || node.type === 'count-card' || node.type === 'weather-ctrl' || node.type === 'tab-box')) {
    const slot = node.chartData!.bindingSlot!
    if (slot.sourceType === 'dataset' || slot.datasetConfig) {
      const evaluated = evaluateDatasetBinding(slot, datasetData, node, attrMap)
      if (evaluated !== undefined && evaluated !== null) {
        if (node.type === 'date-picker' || node.type === 'color-picker') {
          let rawValue: unknown = evaluated
          let placeholder: string | undefined
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const obj = evaluated as Record<string, unknown>
            rawValue = node.type === 'color-picker'
              ? obj.value ?? obj.color ?? obj.stroke ?? obj.text
              : obj.value ?? obj.date ?? obj.text
            if (node.type === 'date-picker' && obj.placeholder !== undefined) {
              placeholder = obj.placeholder === null ? '' : String(obj.placeholder)
            }
          }
          if (rawValue !== undefined && rawValue !== null) {
            const value = String(rawValue)
            next = {
              ...next,
              ...(node.type === 'color-picker' ? { stroke: value } : { text: value }),
              ...(placeholder !== undefined ? { placeholder } : {}),
            }
          }
        } else if (node.type === 'collapse-panel') {
          next = {
            ...next,
            widgetConfig: {
              ...(next.widgetConfig ?? {}),
              dataModel: mergeCollapseBindingData(evaluated, node.type === 'collapse-panel' ? ((node.widgetConfig?.dataModel as any) ?? (node.widgetConfig?.items as any) ?? []) : []),
            },
          }
        } else if (node.type === 'area-select') {
          next = applyAreaBoundPayload(next, evaluated)
        } else if (node.type === 'roam-panel') {
          next = applyRoamBoundPayload(next, evaluated)
        } else if (node.type === 'image-card') {
          next = applyImageCardBoundPayload(next, evaluated)
        } else if (node.type === 'count-card') {
          next = applyCountCardBoundPayload(next, evaluated)
        } else if (node.type === 'weather-ctrl') {
          next = applyWeatherBoundPayload(next, evaluated)
        } else if (node.type === 'tab-box') {
          if (Array.isArray(evaluated)) {
            const items = evaluated.map((v) => typeof v === 'string' ? v.trim() : v && typeof v === 'object' ? String((v as { label?: unknown; name?: unknown; title?: unknown; displayName?: unknown }).label ?? (v as { displayName?: unknown }).displayName ?? (v as { title?: unknown }).title ?? (v as { name?: unknown }).name ?? '').trim() : String(v ?? '').trim()).filter(Boolean)
            next = { ...next, widgetConfig: { ...(next.widgetConfig ?? {}), items } }
          } else if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const rec = evaluated as Record<string, unknown>
            const rawItems = rec.items ?? rec.dataModel ?? rec.data
            const patch: Partial<Node2D> = {}
            if (Array.isArray(rawItems)) patch.widgetConfig = { ...(next.widgetConfig ?? {}), items: rawItems.map((v) => String(v ?? '').trim()).filter(Boolean) } as Node2D['widgetConfig']
            if (typeof rec.selectedOption === 'string') patch.selectedOption = rec.selectedOption
            next = { ...next, ...patch }
          }
        } else if (node.type === 'button') {
          next = applyButtonBoundPayload(next, evaluated)
        } else if (node.type === 'toggle-button' || node.type === 'switch') {
          next = applyToggleSwitchBoundPayload(next, evaluated)
        } else if (node.type === 'liquid') {
          const patch = liquidPatchFromEvaluated(evaluated)
          if (patch) next = { ...next, ...patch }
        } else if (node.type === 'progress') {
          const patch = progressPatchFromEvaluated(evaluated)
          if (patch) next = { ...next, ...patch }
        } else if (node.type === 'gauge' || node.type === 'input-number') {
          const patch = gaugePatchFromEvaluated(evaluated)
          if (patch) next = { ...next, ...patch }
        } else if (node.type === 'chart-ring' || node.type === 'chart-pie' || node.type === 'chart-pie3d' || node.type === 'chart-rose') {
          const items = node.type === 'chart-pie'
            ? parsePieItemsWithStatic(next, evaluated)
            : parseRingPie3DDataItems(next, evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', pieItems: items },
            }
          }
        } else if (node.type === 'chart-radar') {
          const items = parseRadarDataItems(next, evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', radarItems: items as NonNullable<Node2D['chartData']>['radarItems'] },
            }
          }
        } else if (node.type === 'chart-chord') {
          const applied = applyChordGraphBinding(next, evaluated, 'datasource')
          if (applied) next = applied
        } else if (node.type === 'chart-funnel') {
          const items = mergeFunnelBindingItems(next, evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', funnelItems: items },
            }
          }
        } else if (node.type === 'chart-wordcloud') {
          const items = mergeWordCloudBindingItems(next, evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', wordCloudItems: items },
            }
          }
        } else if (node.type === 'chart-treemap') {
          const items = parseTreeMapItemsPayload(evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', treeMapItems: items as NonNullable<Node2D['chartData']>['treeMapItems'] },
            }
          }
        } else if (node.type === 'chart-sunburst') {
          const merged = mergeSunburstBindingData(next, evaluated)
          if (merged) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', sunburstItems: merged.items as NonNullable<Node2D['chartData']>['sunburstItems'] },
            }
          }
        } else if (node.type === 'chart-circle-pack') {
          const items = parseCirclePackItemsPayload(evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', circlePackItems: items as NonNullable<Node2D['chartData']>['circlePackItems'] },
            }
          }
        } else if (node.type === 'chart-sankey') {
          const applied = applySankeyGraphBinding(next, evaluated, 'datasource')
          if (applied) next = applied
        } else if (node.type === 'chart-rank') {
          const items = mergeRankItemsPayload(next.chartData?.rankItems, evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', rankItems: items as NonNullable<Node2D['chartData']>['rankItems'] },
            }
          }
        } else if (node.type === 'chart-tree') {
          const items = parseTidyTreePayload(evaluated)
          if (items) {
            next = {
              ...next,
              chartData: { ...(next.chartData ?? {}), sourceMode: 'datasource', treeItems: items as NonNullable<Node2D['chartData']>['treeItems'] },
            }
          }
        } else if (isCategorySeriesChartType(node.type)) {
          const merged = mergeCategorySeriesBindingData(
            evaluated,
            node.type,
            next.chartData?.series,
            node.chartData?.categories,
          )
          if (merged) {
            next = {
              ...next,
              chartData: {
                ...(next.chartData ?? {}),
                sourceMode: 'datasource',
                ...(merged.categories ? { categories: merged.categories } : {}),
                ...(merged.series ? { series: merged.series as NonNullable<Node2D['chartData']>['series'] } : {}),
              },
            }
          }
        } else if (node.type === 'transfer-box') {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const obj = evaluated as { source?: unknown; target?: unknown; sourceData?: unknown; targetData?: unknown; items?: unknown; states?: unknown }
            const mapList = (v: unknown) =>
              Array.isArray(v)
                ? v.map((item) => (typeof item === 'string' ? item.trim() : item && typeof item === 'object' ? String((item as { label?: unknown; name?: unknown; title?: unknown; displayName?: unknown }).label ?? (item as { displayName?: unknown }).displayName ?? (item as { title?: unknown }).title ?? (item as { name?: unknown }).name ?? '').trim() : String(item ?? '').trim())).filter(Boolean)
                : undefined
            const src = mapList(obj.source ?? obj.sourceData ?? obj.items)
            const dst = mapList(obj.target ?? obj.targetData ?? obj.states)
            if (src || dst) {
              next = {
                ...next,
                widgetConfig: {
                  ...(next.widgetConfig ?? {}),
                  ...(src ? { items: src } : {}),
                  ...(dst ? { states: dst } : {}),
                },
              }
            }
          } else if (Array.isArray(evaluated)) {
            next = { ...next, widgetConfig: { ...(next.widgetConfig ?? {}), items: evaluated.map((v) => String(v).trim()).filter(Boolean) } }
          }
        } else if (node.type === 'checkbox-button') {
          const model = parseCheckboxButtonPayload(evaluated, getCheckboxGroupData(next))
          if (model) {
            const selected = model.selectedOption !== undefined ? model.selectedOption : next.selectedOption ?? ''
            const patched = checkboxButtonSelectionPatch(next, model.data, selected)
            next = {
              ...next,
              selectedOption: patched.selectedOption,
              widgetConfig: patched.widgetConfig,
            }
          }
        } else if (node.type === 'button-group') {
          const model = parseButtonGroupPayload(evaluated, normalizeButtonGroupData(next.widgetConfig?.buttonGroupData ?? next.options, []))
          if (model) {
            const valueMode = Boolean(resolveButtonGroupConfig(next.widgetConfig ?? {}).valueMode)
            const selectedOption = model.selectedOption ?? next.selectedOption ?? ''
            const selectedKeys = resolveButtonGroupSelectedKeys(selectedOption, model.data, valueMode)
            const data = syncButtonGroupSelection(
              model.data.map((item) => ({
                ...item,
                checked: selectedKeys.some((token) => buttonGroupItemMatches(item, token, valueMode)),
              })),
              selectedKeys.join(','),
              valueMode,
            )
            next = {
              ...next,
              ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
              widgetConfig: {
                ...(next.widgetConfig ?? {}),
                buttonGroupData: data,
                options: buttonGroupDataToOptions(data),
              } as Node2D['widgetConfig'],
            }
          }
        } else if (node.type === 'category-nav') {
          const model = parseCategoryPayload(evaluated)
          if (model) {
            next = {
              ...next,
              ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
              widgetConfig: {
                ...(next.widgetConfig ?? {}),
                categoryData: model.data,
                items: model.items,
              },
            }
          }
        } else if (node.type === 'side-menu') {
          const model = parseSideMenuPayload(evaluated)
          if (model) {
            next = {
              ...next,
              ...(model.selectedOption ? { selectedOption: model.selectedOption } : {}),
              widgetConfig: {
                ...(next.widgetConfig ?? {}),
                sideMenuData: model.data,
                items: model.items,
              },
            }
          }
        } else if (node.type === 'top-menu') {
          const model = parseTopMenuPayload(evaluated)
          if (model) {
            next = {
              ...next,
              ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
              widgetConfig: {
                ...(next.widgetConfig ?? {}),
                topMenuData: model.data,
                items: model.items,
              },
            }
          }
        } else if (node.type === 'rotate-panel') {
          const normalizeItem = normalizeRotatePanelItemValue
          let raw: unknown[] | null = null
          let selected: string | undefined
          if (Array.isArray(evaluated)) {
            raw = evaluated
          } else if (evaluated && typeof evaluated === 'object') {
            const obj = evaluated as Record<string, unknown>
            if (Array.isArray(obj.items)) raw = obj.items
            else if (Array.isArray(obj.dataModel)) raw = obj.dataModel
            if (typeof obj.selectedOption === 'string') selected = obj.selectedOption
            else if (typeof obj.selected === 'string') selected = obj.selected
            else if (obj.selected && typeof obj.selected === 'object') {
              const sel = obj.selected as Record<string, unknown>
              selected = String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
            }
          }
          if (raw) {
            const items = raw.map(normalizeItem).filter(Boolean)
            next = {
              ...next,
              ...(selected !== undefined ? { selectedOption: selected } : {}),
              widgetConfig: { ...(next.widgetConfig ?? {}), items },
            }
          }
        } else if (node.type === 'compass') {
          const angle = normalizeCompassAngle(evaluated)
          if (angle !== undefined) {
            next = {
              ...next,
              value: angle,
              widgetConfig: { ...(next.widgetConfig ?? {}), angle } as Node2D['widgetConfig'],
            }
          }
        } else if (node.type === 'timeline-box') {
          const model = parseTimelinePayload(evaluated)
          if (model) {
            next = {
              ...next,
              ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
              widgetConfig: {
                ...(next.widgetConfig ?? {}),
                items: timelineItemsToStrings(model.items),
              },
            }
          }
        } else if (node.type === 'flop') {
          const patch = flopPatchFromEvaluated(next, evaluated)
          if (patch) next = { ...next, ...patch }
        } else if (node.type === 'data-list') {
          const model = parseListBindingPayload(evaluated)
          if (model) {
            const wc = ((next.widgetConfig ?? {}) as Record<string, unknown>)
            const rawCfg = wc.listConfig && typeof wc.listConfig === 'object' && !Array.isArray(wc.listConfig)
              ? { ...(wc.listConfig as Record<string, unknown>) }
              : {}
            let widgetConfig = next.widgetConfig
            if (model.items !== undefined) {
              const staticItems = getListItems(next, false, 'zh-CN')
              const normalized = mergeListBindingItems(model.items, staticItems, 'zh-CN')
              const stored = listItemsToStorage(normalized)
              widgetConfig = {
                ...wc,
                items: stored.items,
                listConfig: { ...rawCfg, itemProps: stored.itemProps },
              } as Node2D['widgetConfig']
            }
            next = {
              ...next,
              ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
              ...(widgetConfig !== next.widgetConfig ? { widgetConfig } : {}),
            }
          }
        } else if (node.type === 'dialog-box') {
          next = applyDialogBoundPayload(next, evaluated)
        } else if (node.type === 'legend') {
          next = applyLegendBoundPayload(next, evaluated)
        } else if (EMBEDDED_BINDING_TYPES.has(node.type)) {
          next = applyEmbeddedBoundPayload(next, evaluated)
        } else if (node.type === 'icon-group') {
          next = applyIconGroupBoundPayload(next, evaluated)
        } else if (node.type === 'pagination') {
          next = applyPaginationBoundPayload(next, evaluated)
        } else if (node.type === 'data-tree') {
          next = applyTreeBoundPayload(next, evaluated)
        } else if (node.type === 'table' || node.type === 'tree-table') {
          next = applyTableBoundPayload(next, evaluated, node.type === 'tree-table')
        } else if (node.type === 'slider' || node.type === 'arc-slider' || node.type === 'range-slider' || node.type === 'multi-slider' || node.type === 'arc-range-slider') {
          const patch = sliderPatchFromEvaluated(evaluated, next)
          if (patch) next = { ...next, ...patch }
        } else if (node.type === 'calendar-box') {
          let rawDates: unknown[] | null = null
          let multiple: boolean | undefined
          if (Array.isArray(evaluated)) rawDates = evaluated
          else if (evaluated && typeof evaluated === 'object') {
            const obj = evaluated as Record<string, unknown>
            if (Array.isArray(obj.dates)) rawDates = obj.dates
            else if (Array.isArray(obj.value)) rawDates = obj.value
            if (typeof obj.multiple === 'boolean') multiple = obj.multiple
          }
          if (rawDates) {
            const dates = rawDates.map((v) => String(v ?? '').trim()).filter(Boolean)
            next = {
              ...next,
              widgetConfig: {
                ...(next.widgetConfig ?? {}),
                dates,
                ...(multiple !== undefined ? { multiple } : {}),
              },
            }
          }
        } else if (node.type === 'carousel') {
          const model = parseCarouselPayload(evaluated)
          if (model) {
            next = {
              ...next,
              ...(model.selectedOption ? { selectedOption: model.selectedOption } : {}),
              widgetConfig: {
                ...(next.widgetConfig ?? {}),
                items: model.items,
                frameImages: model.frameImages,
              },
            }
          }
        } else if (node.type === 'select') {
          const model = parseSelectPayload(evaluated)
          if (model) {
            const existing = normalizeSelectData(next.dropdownData ?? next.options, [])
            const nextData = mergeSelectOptionIcons(model.data, existing)
            next = {
              ...next,
              ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
              dropdownData: nextData,
              options: selectDataToOptions(nextData),
            }
          }
        } else if (node.type === 'multi-select' || node.type === 'tpl-select' || node.type === 'tpl-multi-select') {
          let rawOptions: unknown = evaluated
          let selected: string | undefined
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const obj = evaluated as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown; selected?: unknown }
            if (obj.options !== undefined || obj.dropdownData !== undefined) rawOptions = obj.options ?? obj.dropdownData
            if (typeof obj.selectedOption === 'string') selected = obj.selectedOption
            else if (Array.isArray(obj.selectedOption)) selected = obj.selectedOption.map(String).join(',')
            else if (typeof obj.selected === 'string') selected = obj.selected
            else if (Array.isArray(obj.selected)) selected = obj.selected.map(String).join(',')
          }
          const normalizeOptions = node.type === 'tpl-select' ? normalizeTemplateSelectOptions : node.type === 'tpl-multi-select' ? normalizeTemplateMultiSelectOptions : normalizeMultiSelectOptions
          const opts = mergeSelectLikeBoundOptions(
            rawOptions,
            normalizeOptions,
            resolveSelectLikeStaticOptions(next, normalizeOptions),
          )
          if (opts.length > 0) {
            next = {
              ...next,
              dropdownData: opts,
              options: opts.map((o) => o.label),
              ...(selected !== undefined ? { selectedOption: selected } : {}),
            }
          }
        } else if (node.type === 'text') {
          const raw = evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)
            ? (evaluated as Record<string, unknown>).value ?? (evaluated as Record<string, unknown>).text ?? (evaluated as Record<string, unknown>).label
            : evaluated
          if (raw !== undefined && raw !== null) {
            next = { ...next, text: typeof raw === 'string' ? raw : String(raw) }
          }
        } else if (node.type === 'text-box' || node.type === 'textarea') {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const obj = evaluated as { value?: unknown; text?: unknown; placeholder?: unknown }
            const patch: Partial<Node2D> = {}
            if ('value' in obj) {
              patch.text = obj.value === null || obj.value === undefined ? '' : String(obj.value)
            } else if ('text' in obj) {
              patch.text = obj.text === null || obj.text === undefined ? '' : String(obj.text)
            }
            if (Object.keys(patch).length > 0) next = { ...next, ...patch }
          } else {
            next = { ...next, text: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
          }
        } else if (node.type === 'input' || node.type === 'input-password') {
          const patch = textInputPatchFromEvaluated(evaluated, node.type === 'input')
          if (patch) next = { ...next, ...patch }
        } else if (node.type === 'search-box' && evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
          const obj = evaluated as { value?: unknown; placeholder?: unknown; text?: unknown }
          const patch: Partial<Node2D> = {}
          if ('value' in obj) patch.text = obj.value === null || obj.value === undefined ? '' : String(obj.value)
          else if ('text' in obj && obj.text !== undefined) patch.text = String(obj.text)
          if ('placeholder' in obj) patch.placeholder = obj.placeholder === null || obj.placeholder === undefined ? '' : String(obj.placeholder)
          if (Object.keys(patch).length > 0) next = { ...next, ...patch }
        } else if (node.type === 'edge' || node.type === 'pipe2d' || node.type === 'cross-line') {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const obj = evaluated as Record<string, unknown>
            const patch: Partial<Node2D> = {}
            if ('flowEnabled' in obj) {
              patch.flowEnabled = typeof obj.flowEnabled === 'boolean'
                ? obj.flowEnabled
                : !['false', '0', 'no', 'off', ''].includes(String(obj.flowEnabled ?? '').trim().toLowerCase())
            }
            if ('flowSpeed' in obj && Number.isFinite(Number(obj.flowSpeed))) {
              patch.flowSpeed = Math.max(0, Number(obj.flowSpeed))
            }
            if (Object.keys(patch).length > 0) next = { ...next, ...patch }
          }
        } else {
          next = {
            ...next,
            text: typeof evaluated === 'string' ? evaluated : String(evaluated),
          }
        }
      }
    }
  }

  if (!hasSlotBindings) return next

  let mutated = next !== node
  let draft: Record<string, unknown> | null = mutated ? { ...next } : null

  for (const binding of node.bindings ?? []) {
    let evaluated: unknown
    if (binding.sourceType === 'dataset' || binding.datasetConfig) {
      evaluated = evaluateDatasetBinding(binding, datasetData, node, attrMap)
    } else {
      const attrKeys = parseAttrKeys(binding.sourceId)
      if (attrKeys.length === 0 && !binding.expression?.trim()) continue
      evaluated = evaluateBindingExpression(attrKeys, binding.expression, attrMap, node)
    }
    if (evaluated === undefined) continue
    if ((node.type === 'textarea' || node.type === 'input-password') && binding.property.trim() === 'placeholder') continue

    if (!draft) {
      draft = { ...next }
      mutated = true
    }

    if (node.type === 'dialog-box') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyDialogBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (node.type === 'search-box') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applySearchBoxBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (node.type === 'roam-panel') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyRoamBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (node.type === 'image-card') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyImageCardBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (node.type === 'count-card') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyCountCardBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (node.type === 'weather-ctrl') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyWeatherBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (node.type === 'button') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyButtonBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (node.type === 'toggle-button' || node.type === 'switch') {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyToggleSwitchBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }
    if (EMBEDDED_BINDING_TYPES.has(node.type)) {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyEmbeddedBoundPayload(baseNode, evaluated, binding.property.trim())
      if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
      continue
    }

    if (node.type === 'legend') {
      const prop = binding.property.trim()
      if (
        prop === 'items' ||
        prop === 'widgetConfig.items' ||
        prop === 'legendData' ||
        prop === 'widgetConfig.legendData' ||
        prop === 'dataModel' ||
        prop === 'widgetConfig.dataModel'
      ) {
        const baseNode = (draft ?? next) as Node2D
        const patched = applyLegendBoundPayload(baseNode, evaluated)
        if (patched !== baseNode) draft = patched as unknown as Record<string, unknown>
        continue
      }
      if (prop === 'selectedOption' || prop === 'widgetConfig.selectedOption') {
        draft = { ...(draft ?? next), selectedOption: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
        continue
      }
      const itemMatch = /^(?:items|legendData)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const field = itemMatch[2]
        if (field && !LEGEND_ITEM_BINDING_DATA_KEYS.has(field)) continue
        const baseNode = (draft ?? next) as Node2D
        const cfg = (baseNode.widgetConfig ?? {}) as Record<string, unknown>
        const current = resolveLegendData(cfg)
        while (current.length <= index) {
          current.push({ displayName: `图例${current.length + 1}` })
        }
        const existing = current[index] ?? { displayName: `图例${index + 1}` }
        if (!field) {
          const merged = mergeLegendBindingData([evaluated], [existing])
          current[index] = merged[0] ?? existing
        } else if (field === 'displayName' || field === 'name' || field === 'label' || field === 'title') {
          current[index] = { ...existing, displayName: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
        } else if (field === 'icon') {
          const nextItem: LegendDataNode = { ...existing }
          const icon = evaluated === null || evaluated === undefined ? '' : String(evaluated).trim()
          if (icon) nextItem.icon = icon
          else delete nextItem.icon
          current[index] = nextItem
        }
        draft = {
          ...baseNode,
          widgetConfig: { ...cfg, legendData: current, items: legendDataToItems(current) } as Node2D['widgetConfig'],
        }
        continue
      }
    }
    if (node.type === 'compass') {
      const prop = binding.property
      if (prop === 'value' || prop === 'angle' || prop === 'widgetConfig.angle' || prop === 'widgetConfig.value') {
        const angle = normalizeCompassAngle(evaluated)
        if (angle !== undefined) {
          draft = { ...(draft ?? next) }
          draft.value = angle
          draft.widgetConfig = {
            ...((draft.widgetConfig as Record<string, unknown> | undefined) ?? {}),
            angle,
          } as Node2D['widgetConfig']
        }
      }
      continue
    }
    if (node.type === 'timeline-box') {
      const prop = binding.property
      if (
        prop === 'items' ||
        prop === 'widgetConfig.items' ||
        prop === 'dataModel' ||
        prop === 'widgetConfig.dataModel' ||
        prop === 'timelineData' ||
        prop === 'widgetConfig.timelineData'
      ) {
        const model = parseTimelinePayload(evaluated)
        if (model) {
          draft = { ...(draft ?? next) }
          if (model.selectedOption !== undefined) draft.selectedOption = model.selectedOption
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            items: timelineItemsToStrings(model.items),
          }
          continue
        }
      }
      if (prop === 'selectedOption' || prop === 'widgetConfig.selectedOption') {
        draft = { ...(draft ?? next) }
        draft.selectedOption = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        continue
      }
      const itemMatch = /^(?:dataModel|items)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const fieldPath = itemMatch[2] ?? ''
        const cfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
        const currentItems = normalizeTimelineData(cfg.items ?? cfg.dataModel, [])
        while (currentItems.length <= index) {
          currentItems.push({ displayName: `Content${currentItems.length + 1}`, time: '' })
        }
        const currentItem: TimelineItem = { ...currentItems[index]! }
        if (!fieldPath) {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const parsed = parseTimelinePayload(evaluated)
            if (parsed?.items[0]) currentItems[index] = parsed.items[0]
            else {
              const obj = evaluated as Record<string, unknown>
              currentItem.displayName = String(obj.displayName ?? obj.label ?? obj.content ?? currentItem.displayName)
              currentItem.time = String(obj.time ?? currentItem.time)
              currentItems[index] = currentItem
            }
          } else {
            currentItem.displayName = evaluated === null || evaluated === undefined ? '' : String(evaluated)
            currentItems[index] = currentItem
          }
        } else {
          const value = typeof evaluated === 'string' ? evaluated : evaluated === null || evaluated === undefined ? '' : evaluated
          if (fieldPath === 'time' || fieldPath === 'date' || fieldPath === 'timeLabel') {
            currentItem.time = String(value)
          } else if (fieldPath === 'displayName' || fieldPath === 'label' || fieldPath === 'content' || fieldPath === 'name') {
            currentItem.displayName = String(value)
          } else if (fieldPath === 'icon') {
            currentItem.icon = String(value)
          } else {
            const parts = fieldPath.split('.').filter(Boolean)
            const rootKey = parts.shift() ?? ''
            if (['labelStyle', 'timeLabelStyle', 'iconStyle', 'connectLineStyle'].includes(rootKey)) {
              const nextStyle: Record<string, unknown> = { ...(currentItem[rootKey as keyof TimelineItem] as Record<string, unknown> | undefined) }
              if (parts.length === 0) {
                if (value && typeof value === 'object' && !Array.isArray(value)) Object.assign(nextStyle, value as Record<string, unknown>)
              } else {
                let cursor: Record<string, unknown> = nextStyle
                for (let i = 0; i < parts.length - 1; i += 1) {
                  const key = parts[i]!
                  const child = cursor[key]
                  const nextChild = child && typeof child === 'object' && !Array.isArray(child) ? { ...(child as Record<string, unknown>) } : {}
                  cursor[key] = nextChild
                  cursor = nextChild
                }
                cursor[parts[parts.length - 1]!] = value
              }
              ;(currentItem as unknown as Record<string, unknown>)[rootKey] = nextStyle
            } else if (rootKey) {
              currentItem.extra = { ...(currentItem.extra ?? {}) }
              currentItem.extra[rootKey] = value
            }
          }
          currentItems[index] = currentItem
        }
        draft = { ...(draft ?? next) }
        draft.widgetConfig = {
          ...cfg,
          items: currentItems.map(serializeTimelineItem),
        }
        continue
      }
    }
    if (node.type === 'chart-ring' || node.type === 'chart-pie' || node.type === 'chart-pie3d' || node.type === 'chart-rose') {
      const prop = binding.property.trim()
      if (
        prop === 'pieItems' ||
        prop === 'chartData.pieItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const items = node.type === 'chart-pie'
          ? parsePieItemsWithStatic(node, evaluated)
          : parseRingPie3DDataItems(node, evaluated)
        if (items) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), pieItems: items },
          }
          continue
        }
      }
      const itemMatch = /^(?:pieItems|chartData\.pieItems|dataModel|datas|data)\[(\d+)\](?:\.([A-Za-z0-9_]+)(?:\.([A-Za-z0-9_]+))?)?$/.exec(prop)
      if (itemMatch) {
        const idx = Number(itemMatch[1])
        const field = itemMatch[2]
        const subField = itemMatch[3]
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray((baseCd as Record<string, unknown>).pieItems)
          ? ((baseCd as Record<string, unknown>).pieItems as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : []
        while (list.length <= idx) list.push({ name: String(list.length + 1), value: 0, ...(node.type === 'chart-ring' ? { maxValue: 100 } : {}) })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        if (node.type === 'chart-ring' || node.type === 'chart-pie3d' || node.type === 'chart-pie' || node.type === 'chart-rose') {
          if (!field) {
            let itemValue = evaluated
            if (typeof itemValue === 'string') {
              const trimmed = itemValue.trim()
              if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
                try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
              }
            }
            if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) {
              applyRingPie3DDataOnlyToItem(current, itemValue as Record<string, unknown>)
            } else if (Number.isFinite(Number(itemValue))) {
              current.value = Number(itemValue)
            }
            list[idx] = current
            draft.chartData = { ...(baseCd as Record<string, unknown>), pieItems: list }
            continue
          }
          const rootField = String(field)
          if (RING_PIE3D_STYLE_KEYS.has(rootField)) {
            // 样式字段不允许被绑定 JSON 覆盖，保留静态样式
            continue
          }
          if (rootField === 'name' || rootField === 'displayName') {
            current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          } else if (rootField === 'value') {
            const rawValue = evaluated
            const n = Number(rawValue)
            if (Number.isFinite(n)) current.value = n
          } else if (rootField === 'maxValue') {
            const n = Number(evaluated)
            if (Number.isFinite(n) && n > 0) current.maxValue = n
          } else if (rootField === 'tag') {
            current.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          } else if (rootField === 'count') {
            const n = Number(evaluated)
            if (Number.isFinite(n)) current.value = n
          }
          list[idx] = current
          draft.chartData = { ...(baseCd as Record<string, unknown>), pieItems: list }
          continue
        }
        const roseStyleKeys = new Set(['itemStyle', 'labelStyle', 'innerLabelStyle', 'outerLabelStyle', 'labelLineStyle', 'hoverStyle', 'selectStyle', 'valueLabelStyle'])
        const parseBoolValue = (v: unknown) => typeof v === 'boolean' ? v : !['false', '0', 'no', 'off', ''].includes(String(v ?? '').trim().toLowerCase())
        if (!field) {
          let itemValue = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try {
                itemValue = JSON.parse(trimmed)
              } catch {
                itemValue = evaluated
              }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) {
            const obj = itemValue as Record<string, unknown>
            if (node.type === 'chart-pie') {
              const merged = mergePieItemWithStatic(obj, current)
              const pieConfig = resolvePieConfig(node.widgetConfig ?? {}, node)
              const parsed = parseRingItemsPayload([merged], true, (rec, i) => resolvePieValue(rec, i, pieConfig, node))?.[0]
              if (parsed) Object.assign(current, parsed)
            } else {
              if (node.type === 'chart-rose') {
                const parsed = parseRingItemsPayload([obj], true)?.[0]
                if (parsed) Object.assign(current, parsed)
              }
              if (obj.name !== undefined || obj.displayName !== undefined) current.name = String(obj.name ?? obj.displayName)
              if (obj.value !== undefined && Number.isFinite(Number(obj.value))) current.value = Number(obj.value)
              if (typeof obj.color === 'string') current.color = obj.color
              if (typeof obj.visible === 'boolean') current.visible = obj.visible
            }
          } else {
            current.value = Number(evaluated)
            if (!Number.isFinite(current.value)) current.value = 0
          }
        } else if (roseStyleKeys.has(field)) {
          let styleValue: unknown = evaluated
          if (typeof styleValue === 'string') {
            const trimmed = styleValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try { styleValue = JSON.parse(trimmed) } catch { styleValue = evaluated }
            }
          }
          if (node.type === 'chart-pie') {
            if (subField) {
              const nextStyle = { ...(current[field] && typeof current[field] === 'object' && !Array.isArray(current[field]) ? current[field] as Record<string, unknown> : {}) }
              nextStyle[subField] = styleValue
              current[field] = nextStyle
            } else if (styleValue && typeof styleValue === 'object' && !Array.isArray(styleValue)) {
              current[field] = mergeStaticPieStyle(current[field], styleValue)
            }
          } else {
            const nextStyle = { ...(current[field] && typeof current[field] === 'object' && !Array.isArray(current[field]) ? current[field] as Record<string, unknown> : {}) }
            if (subField) nextStyle[subField] = styleValue
            else if (styleValue && typeof styleValue === 'object' && !Array.isArray(styleValue)) Object.assign(nextStyle, styleValue as Record<string, unknown>)
            current[field] = nextStyle
          }
        } else if (field === 'name' || field === 'displayName') {
          current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'value') {
          const n = Number(evaluated)
          if (Number.isFinite(n)) current.value = n
        } else if (field === 'maxValue' || field === 'offset' || field === 'iconWidth' || field === 'iconHeight') {
          const n = Number(evaluated)
          if (Number.isFinite(n)) current[field] = n
        } else if (field === 'color' || field === 'borderColor' || field === 'tag' || field === 'icon') {
          current[field] = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'visible' || field === 'selectable') {
          current[field] = parseBoolValue(evaluated)
        } else {
          current[field] = evaluated
        }
        list[idx] = current
        draft.chartData = { ...(baseCd as Record<string, unknown>), pieItems: list }
        continue
      }
    }
    if (node.type === 'chart-treemap') {
      const prop = binding.property.trim()
      if (
        prop === 'treeMapItems' ||
        prop === 'chartData.treeMapItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const items = parseTreeMapItemsPayload(evaluated)
        if (items) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), treeMapItems: items as NonNullable<Node2D['chartData']>['treeMapItems'] },
          }
          continue
        }
      }
      const itemMatch = /^(?:treeMapItems|chartData\.treeMapItems|dataModel|datas|data)\[(\d+)\](?:\.(name|displayName|tag|visible|value|background|backgroundImage|cornerRadius|children))?$/.exec(prop)
      if (itemMatch) {
        const idx = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray((baseCd as Record<string, unknown>).treeMapItems)
          ? ((baseCd as Record<string, unknown>).treeMapItems as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : []
        while (list.length <= idx) list.push({ name: String(list.length + 1), value: 0 })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        if (!field) {
          let itemValue = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) { try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated } }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) {
            const parsed = parseTreeMapItemsPayload([itemValue])?.[0]
            if (parsed) Object.assign(current, parsed)
          } else if (Number.isFinite(Number(itemValue))) {
            current.value = Number(itemValue)
          }
        } else if (field === 'name' || field === 'displayName') {
          current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'tag') {
          current.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'value') {
          const n = Number(evaluated); if (Number.isFinite(n)) current.value = n
        } else if (field === 'visible') {
          current.visible = typeof evaluated === 'boolean' ? evaluated : !['false', '0', 'no', 'off', ''].includes(String(evaluated ?? '').trim().toLowerCase())
        } else if (field === 'background' || field === 'backgroundImage') {
          current[field] = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'cornerRadius') {
          if (Array.isArray(evaluated)) current.cornerRadius = evaluated.map((v) => Number(v) || 0)
          else if (Number.isFinite(Number(evaluated))) current.cornerRadius = Number(evaluated)
        } else if (field === 'children') {
          const children = parseTreeMapItemsPayload(evaluated)
          if (children) current.children = children
        }
        list[idx] = current
        draft.chartData = { ...(baseCd as Record<string, unknown>), treeMapItems: list as NonNullable<Node2D['chartData']>['treeMapItems'] }
        continue
      }
    }
    if (node.type === 'chart-sunburst') {
      const prop = binding.property.trim()
      if (
        prop === 'sunburstItems' ||
        prop === 'chartData.sunburstItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const merged = mergeSunburstBindingData((draft ?? next) as Node2D, evaluated)
        if (merged) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), sunburstItems: merged.items as NonNullable<Node2D['chartData']>['sunburstItems'] },
          }
          continue
        }
      }
      const m = /^(?:sunburstItems|chartData\.sunburstItems|dataModel|datas|data)((?:\[\d+\])+)(?:\.(.*))?$/.exec(prop)
      if (m) {
        const indices = Array.from(m[1]!.matchAll(/\[(\d+)\]/g)).map((x) => Number(x[1]))
        const fieldPath = m[2] ?? ''
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const rootList = Array.isArray((baseCd as Record<string, unknown>).sunburstItems)
          ? JSON.parse(JSON.stringify((baseCd as Record<string, unknown>).sunburstItems)) as Array<Record<string, any>>
          : []
        const getParent = (create: boolean) => {
          let list = rootList
          let parent: Record<string, any> | null = null
          for (let i = 0; i < indices.length; i += 1) {
            const idx = indices[i]!
            while (create && list.length <= idx) list.push({ name: String(list.length + 1), value: 0 })
            if (!list[idx] || typeof list[idx] !== 'object') {
              if (!create) return { list: null as Array<Record<string, any>> | null, item: null as Record<string, any> | null }
              list[idx] = { name: String(idx + 1), value: 0 }
            }
            parent = list[idx]!
            if (i < indices.length - 1) {
              if (!Array.isArray(parent.children)) parent.children = []
              list = parent.children
            }
          }
          return { list, item: parent }
        }
        const target = getParent(true)
        const current = target.item!
        if (!fieldPath) {
          let value: unknown = evaluated
          if (typeof value === 'string') {
            const t = value.trim()
            if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) { try { value = JSON.parse(t) } catch { value = evaluated } }
          }
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            const merged = mergeSunburstItemPayload(current, value)
            if (merged) {
              if (target.list) target.list[indices[indices.length - 1]!] = merged
            }
          } else if (Number.isFinite(Number(value))) current.value = Number(value)
        } else if (fieldPath === 'name' || fieldPath === 'displayName') {
          current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          if (fieldPath === 'displayName') current.displayName = current.name
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'id' || fieldPath === 'tag') {
          current[fieldPath] = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'value') {
          const n = Number(evaluated)
          if (Number.isFinite(n)) current.value = n
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'children') {
          const merged = mergeSunburstItemPayload({ children: Array.isArray(current.children) ? current.children : [] }, { children: evaluated })
          if (merged && Array.isArray(merged.children)) current.children = merged.children
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'color' || fieldPath === 'visible' || fieldPath.startsWith('itemStyle.') || fieldPath.startsWith('labelStyle.') || fieldPath.startsWith('hoverStyle.')) {
          continue
        }
        draft.chartData = { ...(baseCd as Record<string, unknown>), sunburstItems: rootList as NonNullable<Node2D['chartData']>['sunburstItems'] }
        continue
      }
    }
    if (node.type === 'chart-circle-pack') {
      const prop = binding.property.trim()
      if (
        prop === 'circlePackItems' ||
        prop === 'chartData.circlePackItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const items = parseCirclePackItemsPayload(evaluated)
        if (items) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), circlePackItems: items as NonNullable<Node2D['chartData']>['circlePackItems'] },
          }
          continue
        }
      }
      const m = /^(?:circlePackItems|chartData\.circlePackItems|dataModel|datas|data)((?:\[\d+\])+)(?:\.(.*))?$/.exec(prop)
      if (m) {
        const indices = Array.from(m[1]!.matchAll(/\[(\d+)\]/g)).map((x) => Number(x[1]))
        const fieldPath = m[2] ?? ''
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const rootList = Array.isArray((baseCd as Record<string, unknown>).circlePackItems)
          ? JSON.parse(JSON.stringify((baseCd as Record<string, unknown>).circlePackItems)) as Array<Record<string, any>>
          : []
        const getParent = (create: boolean) => {
          let list = rootList
          let parent: Record<string, any> | null = null
          for (let i = 0; i < indices.length; i += 1) {
            const idx = indices[i]!
            while (create && list.length <= idx) list.push({ name: String(list.length + 1), value: 1 })
            if (!list[idx] || typeof list[idx] !== 'object') {
              if (!create) return { list: null as Array<Record<string, any>> | null, item: null as Record<string, any> | null }
              list[idx] = { name: String(idx + 1), value: 1 }
            }
            parent = list[idx]!
            if (i < indices.length - 1) {
              if (!Array.isArray(parent.children)) parent.children = []
              list = parent.children
            }
          }
          return { list, item: parent }
        }
        const target = getParent(true)
        const current = target.item!
        if (!fieldPath) {
          let value: unknown = evaluated
          if (typeof value === 'string') {
            const t = value.trim()
            if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) { try { value = JSON.parse(t) } catch { value = evaluated } }
          }
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            const parsed = parseCirclePackItemsPayload([value])?.[0]
            if (parsed) {
              Object.assign(current, parsed)
              if (target.list) target.list[indices[indices.length - 1]!] = current
            }
          } else if (Number.isFinite(Number(value))) current.value = Number(value)
        } else if (fieldPath === 'name' || fieldPath === 'displayName') {
          current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'tag' || fieldPath === 'color' || fieldPath === 'borderColor') {
          current[fieldPath] = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'value') {
          const n = Number(evaluated)
          if (Number.isFinite(n)) current.value = n
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'visible') {
          current.visible = typeof evaluated === 'boolean' ? evaluated : !['false', '0', 'no', 'off', ''].includes(String(evaluated ?? '').trim().toLowerCase())
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath === 'children') {
          const children = parseCirclePackItemsPayload(evaluated)
          if (children) current.children = children
          if (target.list) target.list[indices[indices.length - 1]!] = current
        } else if (fieldPath.startsWith('itemStyle.') || fieldPath.startsWith('labelStyle.')) {
          const [parentKey, subKey] = fieldPath.split('.')
          const parentObj = current[parentKey!] && typeof current[parentKey!] === 'object' ? { ...current[parentKey!] } : {}
          parentObj[subKey!] = evaluated
          current[parentKey!] = parentObj
          if (target.list) target.list[indices[indices.length - 1]!] = current
        }
        draft.chartData = { ...(baseCd as Record<string, unknown>), circlePackItems: rootList as NonNullable<Node2D['chartData']>['circlePackItems'] }
        continue
      }
    }
    if (node.type === 'chart-sankey') {
      const prop = binding.property.trim()
      const baseNode = (draft ?? next) as Node2D
      if (prop === 'sankeyNodes' || prop === 'chartData.sankeyNodes' || prop === 'nodes') {
        const merged = mergeSankeyBindingData(baseNode, { nodes: evaluated })
        if (merged?.nodes) {
          draft = {
            ...baseNode,
            chartData: { ...(baseNode.chartData ?? {}), sourceMode: baseNode.chartData?.sourceMode ?? 'static', sankeyNodes: merged.nodes as NonNullable<Node2D['chartData']>['sankeyNodes'] },
            ...(merged.links ? { widgetConfig: withSankeyLinksConfig(baseNode, merged.links) } : {}),
          }
          continue
        }
      }
      const nodeMatch = /^(?:sankeyNodes|chartData\.sankeyNodes|nodes)\[(\d+)\](?:\.([A-Za-z0-9_]+))?$/.exec(prop)
      if (nodeMatch) {
        const idx = Number(nodeMatch[1])
        const field = nodeMatch[2]
        const baseCd = (baseNode.chartData as Record<string, unknown> | undefined) ?? {}
        const list = Array.isArray(baseCd.sankeyNodes)
          ? (baseCd.sankeyNodes as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : (getSankeyNodes(baseNode) as Array<Record<string, unknown>>).map((it) => ({ ...it }))
        while (list.length <= idx) list.push({ name: `node${list.length + 1}` })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        const applyNodeData = (incoming: Record<string, unknown>) => {
          if (incoming.id !== undefined && incoming.id !== null && incoming.id !== '') current.id = String(incoming.id)
          if (incoming.tag !== undefined && incoming.tag !== null) current.tag = String(incoming.tag)
          const name = firstNonEmptyBinding(incoming.name, incoming.displayName, incoming.label, incoming.title)
          if (name) current.name = name
          if (incoming.displayName !== undefined && incoming.displayName !== null) current.displayName = String(incoming.displayName)
          if (incoming.value !== undefined && incoming.value !== null && incoming.value !== '' && Number.isFinite(Number(incoming.value))) current.value = Number(incoming.value)
          if (incoming.depth !== undefined && incoming.depth !== null && incoming.depth !== '' && Number.isFinite(Number(incoming.depth))) current.depth = Number(incoming.depth)
        }
        if (!field) {
          let itemValue: unknown = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) applyNodeData(itemValue as Record<string, unknown>)
          else if (typeof itemValue === 'string' && itemValue.trim()) current.name = itemValue.trim()
          list[idx] = current
          draft = { ...baseNode, chartData: { ...baseCd, sourceMode: baseNode.chartData?.sourceMode ?? 'static', sankeyNodes: list as NonNullable<Node2D['chartData']>['sankeyNodes'] } }
          continue
        }
        const rootField = String(field)
        if (rootField === 'name' || rootField === 'label' || rootField === 'title') {
          current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'displayName') {
          current.displayName = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'id' || rootField === 'tag') {
          current[rootField] = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'value' || rootField === 'count' || rootField === 'depth') {
          if (evaluated !== undefined && evaluated !== null && evaluated !== '' && Number.isFinite(Number(evaluated))) current[rootField === 'count' ? 'value' : rootField] = Number(evaluated)
        } else {
          continue
        }
        list[idx] = current
        draft = { ...baseNode, chartData: { ...baseCd, sourceMode: baseNode.chartData?.sourceMode ?? 'static', sankeyNodes: list as NonNullable<Node2D['chartData']>['sankeyNodes'] } }
        continue
      }
      if (prop === 'sankeyLinks' || prop === 'chartData.sankeyLinks' || prop === 'links' || prop === 'edges') {
        const merged = mergeSankeyBindingData(baseNode, { links: evaluated })
        if (merged?.links) {
          let patched: Node2D = {
            ...baseNode,
            chartData: { ...(baseNode.chartData ?? {}), sourceMode: baseNode.chartData?.sourceMode ?? 'static', ...(merged.nodes ? { sankeyNodes: merged.nodes as NonNullable<Node2D['chartData']>['sankeyNodes'] } : {}) },
            widgetConfig: withSankeyLinksConfig(baseNode, merged.links),
          }
          draft = patched
          continue
        }
      }
      if (prop === 'data' || prop === 'dataModel' || prop === 'chartData' || prop === 'datas' || prop === 'graph') {
        const merged = mergeSankeyBindingData(baseNode, evaluated)
        if (merged) {
          let patched: Node2D = {
            ...baseNode,
            chartData: { ...(baseNode.chartData ?? {}), sourceMode: baseNode.chartData?.sourceMode ?? 'static', ...(merged.nodes ? { sankeyNodes: merged.nodes as NonNullable<Node2D['chartData']>['sankeyNodes'] } : {}) },
          }
          if (merged.links) patched = { ...patched, widgetConfig: withSankeyLinksConfig(baseNode, merged.links) }
          draft = patched
          continue
        }
      }
      const linkMatch = /^(?:sankeyLinks|chartData\.sankeyLinks|links|edges)\[(\d+)\](?:\.([A-Za-z0-9_]+))?$/.exec(prop)
      if (linkMatch) {
        const idx = Number(linkMatch[1])
        const field = linkMatch[2]
        const cfg = resolveSankeyChartConfig((baseNode.widgetConfig ?? {}) as Record<string, any>, baseNode)
        const list = Array.isArray(cfg.links) ? cfg.links.map((it: unknown) => ({ ...(it as Record<string, unknown>) })) : []
        while (list.length <= idx) list.push({ source: '', target: '', value: 0 })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        const applyLinkData = (incoming: Record<string, unknown>) => {
          if (incoming.name !== undefined && incoming.name !== null) current.name = String(incoming.name)
          if (incoming.source !== undefined && incoming.source !== null) current.source = String(incoming.source)
          if (incoming.target !== undefined && incoming.target !== null) current.target = String(incoming.target)
          if (incoming.disabled !== undefined) current.disabled = Boolean(incoming.disabled)
          const valueRaw = incoming.value ?? incoming.count
          if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) current.value = Math.max(0, Number(valueRaw))
        }
        if (!field) {
          let itemValue: unknown = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) applyLinkData(itemValue as Record<string, unknown>)
          list[idx] = current
          draft = applySankeyLinksWithNodes(baseNode, list)
          continue
        }
        const rootField = String(field)
        if (rootField === 'name' || rootField === 'displayName') current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        else if (rootField === 'source') current.source = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        else if (rootField === 'target') current.target = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        else if (rootField === 'disabled') current.disabled = typeof evaluated === 'boolean' ? evaluated : !['false', '0', 'no', 'off', ''].includes(String(evaluated ?? '').trim().toLowerCase())
        else if (rootField === 'value' || rootField === 'count') {
          if (evaluated !== undefined && evaluated !== null && evaluated !== '' && Number.isFinite(Number(evaluated))) current.value = Math.max(0, Number(evaluated))
        } else continue
        list[idx] = current
        draft = applySankeyLinksWithNodes(baseNode, list)
        continue
      }
    }
    if (node.type === 'chart-rank') {
      const prop = binding.property.trim()
      if (prop === 'rankItems' || prop === 'chartData.rankItems' || prop === 'dataModel' || prop === 'data') {
        const baseCd = (draft?.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const items = mergeRankItemsPayload(baseCd.rankItems as NonNullable<Node2D['chartData']>['rankItems'] | undefined, evaluated)
        if (items) {
          draft = { ...(draft ?? next), chartData: { ...baseCd, rankItems: items as NonNullable<Node2D['chartData']>['rankItems'] } }
          continue
        }
      }
      const m = /^(?:rankItems|chartData\.rankItems)\[(\d+)\](?:\.dataSource\[(\d+)\])?$/.exec(prop)
      if (m) {
        const sIdx = Number(m[1]); const dIdx = m[2] !== undefined ? Number(m[2]) : null
        const baseCd = (draft?.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray(baseCd.rankItems) ? JSON.parse(JSON.stringify(baseCd.rankItems)) as Array<Record<string, any>> : []
        while (list.length <= sIdx) list.push({ name: `Rank${list.length + 1}`, dataSource: [] })
        let v: unknown = evaluated
        if (typeof v === 'string' && v.trim().startsWith('{')) { try { v = JSON.parse(v) } catch { v = evaluated } }
        if (dIdx === null) {
          const existing = list[sIdx] ?? { name: `Rank${sIdx + 1}`, dataSource: [] }
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            const incoming = v as Record<string, unknown>
            if (Array.isArray(incoming.dataSource)) {
              const merged = mergeRankItemsPayload([existing as NonNullable<Node2D['chartData']>['rankItems'] extends Array<infer T> ? T : never], [{
                ...incoming,
                name: incoming.displayName ?? incoming.name ?? existing.name,
              }])
              list[sIdx] = merged?.[0] ?? existing
            } else if (incoming.name !== undefined || incoming.displayName !== undefined) {
              list[sIdx] = { ...existing, name: String(incoming.name ?? incoming.displayName) }
            }
          }
        } else {
          const snap = list[sIdx]!
          const ds = Array.isArray(snap.dataSource) ? [...snap.dataSource] as Array<Record<string, unknown>> : []
          while (ds.length <= dIdx) ds.push({ key: `item${ds.length + 1}`, label: `Item${ds.length + 1}`, num: 0 })
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            const incoming = v as Record<string, unknown>
            const base = ds[dIdx]!
            const nextItem: Record<string, unknown> = { ...base }
            if (incoming.key !== undefined && incoming.key !== null) nextItem.key = String(incoming.key)
            if (incoming.label !== undefined && incoming.label !== null) nextItem.label = String(incoming.label)
            if (incoming.num !== undefined && incoming.num !== null && Number.isFinite(Number(incoming.num))) nextItem.num = Number(incoming.num)
            ds[dIdx] = nextItem
          }
          snap.dataSource = ds
        }
        draft = { ...(draft ?? next), chartData: { ...baseCd, rankItems: list as NonNullable<Node2D['chartData']>['rankItems'] } }
        continue
      }
    }
    if (node.type === 'chart-chord') {
      const prop = binding.property.trim()
      const baseNode = (draft ?? next) as Node2D
      if (prop === 'chordNodes' || prop === 'chartData.chordNodes' || prop === 'nodes') {
        const merged = mergeChordBindingData(baseNode, { nodes: evaluated })
        if (merged) {
          let patched: Node2D = {
            ...baseNode,
            chartData: { ...(baseNode.chartData ?? {}), sourceMode: baseNode.chartData?.sourceMode ?? 'static', ...(merged.nodes ? { chordNodes: merged.nodes } : {}) },
          }
          if (merged.links) patched = { ...patched, widgetConfig: withChordLinksConfig(baseNode, merged.links) }
          draft = patched
          continue
        }
      }
      if (prop === 'chordLinks' || prop === 'chartData.chordLinks' || prop === 'links' || prop === 'edges') {
        const merged = mergeChordBindingData(baseNode, { links: evaluated })
        if (merged?.links) {
          let patched: Node2D = {
            ...baseNode,
            chartData: { ...(baseNode.chartData ?? {}), sourceMode: baseNode.chartData?.sourceMode ?? 'static', ...(merged.nodes ? { chordNodes: merged.nodes } : {}) },
            widgetConfig: withChordLinksConfig(baseNode, merged.links),
          }
          draft = patched
          continue
        }
      }
      if (prop === 'data' || prop === 'dataModel' || prop === 'datas' || prop === 'graph' || prop === 'chartData') {
        const merged = mergeChordBindingData(baseNode, evaluated)
        if (merged) {
          let patched: Node2D = {
            ...baseNode,
            chartData: { ...(baseNode.chartData ?? {}), sourceMode: baseNode.chartData?.sourceMode ?? 'static', ...(merged.nodes ? { chordNodes: merged.nodes } : {}) },
          }
          if (merged.links) patched = { ...patched, widgetConfig: withChordLinksConfig(baseNode, merged.links) }
          draft = patched
          continue
        }
      }
      const nodeMatch = /^(?:chordNodes|nodes|dataModel|datas|data)\[(\d+)\](?:\.([A-Za-z0-9_]+))?$/.exec(prop)
      if (nodeMatch) {
        const idx = Number(nodeMatch[1])
        const field = nodeMatch[2]
        const baseCd = (baseNode.chartData as Record<string, unknown> | undefined) ?? {}
        const list = Array.isArray(baseCd.chordNodes)
          ? (baseCd.chordNodes as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : (getChordNodes(baseNode) as Array<Record<string, unknown>>).map((it) => ({ ...it }))
        while (list.length <= idx) list.push({ displayName: `data_${list.length}` })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        const applyNodeData = (incoming: Record<string, unknown>) => {
          const displayName = incoming.displayName ?? incoming.name ?? incoming.label ?? incoming.title
          if (displayName !== undefined && displayName !== null) current.displayName = String(displayName)
          if (incoming.tag !== undefined && incoming.tag !== null) current.tag = String(incoming.tag)
          if (incoming.value !== undefined && incoming.value !== null && incoming.value !== '' && Number.isFinite(Number(incoming.value))) current.value = Number(incoming.value)
        }
        if (!field) {
          let itemValue: unknown = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) applyNodeData(itemValue as Record<string, unknown>)
          else if (typeof itemValue === 'string' && itemValue.trim()) current.displayName = itemValue.trim()
          list[idx] = current
          draft = { ...baseNode, chartData: { ...baseCd, sourceMode: baseNode.chartData?.sourceMode ?? 'static', chordNodes: list } }
          continue
        }
        const rootField = String(field)
        if (rootField === 'displayName' || rootField === 'name' || rootField === 'label' || rootField === 'title') {
          current.displayName = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'tag') {
          current.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'value' || rootField === 'count') {
          if (evaluated !== undefined && evaluated !== null && evaluated !== '' && Number.isFinite(Number(evaluated))) current.value = Number(evaluated)
        } else {
          continue
        }
        list[idx] = current
        draft = { ...baseNode, chartData: { ...baseCd, sourceMode: baseNode.chartData?.sourceMode ?? 'static', chordNodes: list } }
        continue
      }
      const linkMatch = /^(?:chordLinks|chartData\.chordLinks|links|edges)\[(\d+)\](?:\.([A-Za-z0-9_]+))?$/.exec(prop)
      if (linkMatch) {
        const idx = Number(linkMatch[1])
        const field = linkMatch[2]
        const cfg = resolveChordConfig((baseNode.widgetConfig ?? {}) as Record<string, any>, baseNode)
        const list = Array.isArray(cfg.links) ? cfg.links.map((it: unknown) => ({ ...(it as Record<string, unknown>) })) : []
        while (list.length <= idx) list.push({ source: '', target: '', value: 0 })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        const applyLinkData = (incoming: Record<string, unknown>) => {
          if (incoming.name !== undefined && incoming.name !== null) current.name = String(incoming.name)
          if (incoming.source !== undefined && incoming.source !== null) current.source = String(incoming.source)
          if (incoming.target !== undefined && incoming.target !== null) current.target = String(incoming.target)
          if (incoming.disabled !== undefined) current.disabled = Boolean(incoming.disabled)
          const valueRaw = incoming.value ?? incoming.count
          if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) current.value = Math.max(0, Number(valueRaw))
        }
        if (!field) {
          let itemValue: unknown = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) applyLinkData(itemValue as Record<string, unknown>)
          list[idx] = current
          draft = applyChordLinksWithNodes(baseNode, list)
          continue
        }
        const rootField = String(field)
        if (rootField === 'name' || rootField === 'displayName') current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        else if (rootField === 'source') current.source = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        else if (rootField === 'target') current.target = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        else if (rootField === 'disabled') current.disabled = typeof evaluated === 'boolean' ? evaluated : !['false', '0', 'no', 'off', ''].includes(String(evaluated ?? '').trim().toLowerCase())
        else if (rootField === 'value' || rootField === 'count') {
          if (evaluated !== undefined && evaluated !== null && evaluated !== '' && Number.isFinite(Number(evaluated))) current.value = Math.max(0, Number(evaluated))
        } else {
          continue
        }
        list[idx] = current
        draft = applyChordLinksWithNodes(baseNode, list)
        continue
      }
    }
    if (node.type === 'chart-funnel') {
      const prop = binding.property.trim()
      if (
        prop === 'funnelItems' ||
        prop === 'chartData.funnelItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const items = mergeFunnelBindingItems(node, evaluated)
        if (items) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), funnelItems: items },
          }
          continue
        }
      }
      const itemMatch = /^(?:funnelItems|chartData\.funnelItems|dataModel|datas|data)\[(\d+)\](?:\.([A-Za-z0-9_]+))?$/.exec(prop)
      if (itemMatch) {
        const idx = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray((baseCd as Record<string, unknown>).funnelItems)
          ? ((baseCd as Record<string, unknown>).funnelItems as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : (getFunnelItems(node) as Array<Record<string, unknown>>).map((it) => ({ ...it }))
        while (list.length <= idx) list.push({ displayName: `data_${list.length}`, value: 0 })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        const applyDataOnly = (incoming: Record<string, unknown>) => {
          if (incoming.id !== undefined && incoming.id !== null && incoming.id !== '') current.id = String(incoming.id)
          const displayName = incoming.displayName ?? incoming.name ?? incoming.label ?? incoming.title
          if (displayName !== undefined && displayName !== null) current.displayName = String(displayName)
          if (incoming.tag !== undefined && incoming.tag !== null) current.tag = String(incoming.tag)
          const valueRaw = incoming.value ?? incoming.count
          if (valueRaw !== undefined && valueRaw !== null && valueRaw !== '' && Number.isFinite(Number(valueRaw))) current.value = Number(valueRaw)
        }
        if (!field) {
          let itemValue: unknown = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) {
            applyDataOnly(itemValue as Record<string, unknown>)
          } else if (Number.isFinite(Number(itemValue))) {
            current.value = Number(itemValue)
          } else if (typeof itemValue === 'string' && itemValue.trim()) {
            current.displayName = itemValue.trim()
          }
          list[idx] = current
          draft.chartData = { ...(baseCd as Record<string, unknown>), funnelItems: list }
          continue
        }
        const rootField = String(field)
        if (rootField === 'id') {
          current.id = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'displayName' || rootField === 'name' || rootField === 'label' || rootField === 'title') {
          current.displayName = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'tag') {
          current.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'value' || rootField === 'count') {
          if (evaluated !== undefined && evaluated !== null && evaluated !== '' && Number.isFinite(Number(evaluated))) current.value = Number(evaluated)
        } else {
          continue
        }
        list[idx] = current
        draft.chartData = { ...(baseCd as Record<string, unknown>), funnelItems: list }
        continue
      }
    }
    if (node.type === 'chart-wordcloud') {
      const prop = binding.property.trim()
      if (
        prop === 'wordCloudItems' ||
        prop === 'chartData.wordCloudItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const items = mergeWordCloudBindingItems(node, evaluated)
        if (items) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), wordCloudItems: items },
          }
          continue
        }
      }
      const itemMatch = /^(?:wordCloudItems|chartData\.wordCloudItems|dataModel|datas|data)\[(\d+)\](?:\.([A-Za-z0-9_]+))?$/.exec(prop)
      if (itemMatch) {
        const idx = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray((baseCd as Record<string, unknown>).wordCloudItems)
          ? ((baseCd as Record<string, unknown>).wordCloudItems as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : (getWordCloudItems(node) as Array<Record<string, unknown>>).map((it) => ({ ...it }))
        while (list.length <= idx) list.push({ displayName: `Word${list.length + 1}`, weight: 0 })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        const applyDataOnly = (incoming: Record<string, unknown>) => {
          const displayName = incoming.displayName ?? incoming.name ?? incoming.label ?? incoming.title
          if (displayName !== undefined && displayName !== null) current.displayName = String(displayName)
          if (incoming.tag !== undefined && incoming.tag !== null) current.tag = String(incoming.tag)
          const toolTip = incoming.toolTip ?? incoming.tooltip
          if (toolTip !== undefined && toolTip !== null) current.toolTip = String(toolTip)
          const weightRaw = incoming.weight ?? incoming.value ?? incoming.count
          if (weightRaw !== undefined && weightRaw !== null && weightRaw !== '' && Number.isFinite(Number(weightRaw))) {
            current.weight = Number(weightRaw)
          }
        }
        if (!field) {
          let itemValue: unknown = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) {
            applyDataOnly(itemValue as Record<string, unknown>)
          } else if (Number.isFinite(Number(itemValue))) {
            current.weight = Number(itemValue)
          } else if (typeof itemValue === 'string' && itemValue.trim()) {
            current.displayName = itemValue.trim()
          }
          list[idx] = current
          draft.chartData = { ...(baseCd as Record<string, unknown>), wordCloudItems: list }
          continue
        }
        const rootField = String(field)
        if (rootField === 'displayName' || rootField === 'name' || rootField === 'label' || rootField === 'title') {
          current.displayName = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'tag') {
          current.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'toolTip' || rootField === 'tooltip') {
          current.toolTip = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (rootField === 'weight' || rootField === 'value' || rootField === 'count') {
          if (evaluated !== undefined && evaluated !== null && evaluated !== '' && Number.isFinite(Number(evaluated))) {
            current.weight = Number(evaluated)
          }
        } else {
          continue
        }
        list[idx] = current
        draft.chartData = { ...(baseCd as Record<string, unknown>), wordCloudItems: list }
        continue
      }
    }
    if (node.type === 'chart-radar') {
      const prop = binding.property.trim()
      if (
        prop === 'radarItems' ||
        prop === 'chartData.radarItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const items = parseRadarDataItems(node, evaluated)
        if (items) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), radarItems: items },
          }
          continue
        }
      }
      const itemMatch = /^(?:radarItems|chartData\.radarItems|dataModel|datas|data)\[(\d+)\](?:\.([A-Za-z0-9_]+)(?:\.([A-Za-z0-9_]+))?)?$/.exec(prop)
      if (itemMatch) {
        const idx = Number(itemMatch[1])
        const field = itemMatch[2]
        const subField = itemMatch[3]
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray((baseCd as Record<string, unknown>).radarItems)
          ? ((baseCd as Record<string, unknown>).radarItems as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : []
        while (list.length <= idx) list.push({ name: `series${list.length + 1}`, value: [] })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        if (node.type === 'chart-radar') {
          if (!field) {
            let itemValue = evaluated
            if (typeof itemValue === 'string') {
              const trimmed = itemValue.trim()
              if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
                try { itemValue = JSON.parse(trimmed) } catch { itemValue = evaluated }
              }
            }
            if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) {
              applyRadarDataOnlyToItem(current, itemValue as Record<string, unknown>)
            } else if (Array.isArray(itemValue)) {
              current.value = parseRadarSeriesValue(itemValue)
            } else if (itemValue !== undefined && itemValue !== null && Number.isFinite(Number(itemValue))) {
              current.value = [Number(itemValue)]
            }
            list[idx] = current
            draft.chartData = { ...(baseCd as Record<string, unknown>), radarItems: list }
            continue
          }
          const radarField = String(field)
          if (RADAR_ITEM_STYLE_KEYS.has(radarField)) continue
          if (radarField === 'name' || radarField === 'displayName') {
            current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          } else if (radarField === 'tag') {
            current.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          } else if (radarField === 'value') {
            current.value = parseRadarSeriesValue(evaluated)
          } else if (radarField === 'item' || radarField === 'items') {
            let rawItem = evaluated
            if (typeof rawItem === 'string') {
              const trimmed = rawItem.trim()
              if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                try { rawItem = JSON.parse(trimmed) } catch { rawItem = evaluated }
              }
            }
            current.item = Array.isArray(rawItem) ? rawItem.map((v) => (typeof v === 'string' ? v : String((v as { name?: unknown })?.name ?? v ?? ''))) : []
          } else {
            continue
          }
          list[idx] = current
          draft.chartData = { ...(baseCd as Record<string, unknown>), radarItems: list }
          continue
        }
        if (!field) {
          let itemValue = evaluated
          if (typeof itemValue === 'string') {
            const trimmed = itemValue.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try {
                itemValue = JSON.parse(trimmed)
              } catch {
                itemValue = evaluated
              }
            }
          }
          if (itemValue && typeof itemValue === 'object' && !Array.isArray(itemValue)) {
            const parsed = parseRadarItemsPayload([itemValue])?.[0]
            if (parsed) Object.assign(current, parsed)
          } else if (Array.isArray(itemValue)) {
            current.value = parseRadarSeriesValue(itemValue)
          } else if (itemValue !== undefined && itemValue !== null && Number.isFinite(Number(itemValue))) {
            current.value = [Number(itemValue)]
          }
        } else if (field === 'name' || field === 'displayName') {
          current.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'tag') {
          current.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'visible') {
          current.visible = typeof evaluated === 'boolean' ? evaluated : !['false', '0', 'no', 'off', ''].includes(String(evaluated ?? '').trim().toLowerCase())
        } else if (field === 'legendVisible') {
          current.legendVisible = typeof evaluated === 'boolean' ? evaluated : !['false', '0', 'no', 'off', ''].includes(String(evaluated ?? '').trim().toLowerCase())
        } else if (field === 'value') {
          current.value = parseRadarSeriesValue(evaluated)
        } else if (field === 'item' || field === 'items') {
          let rawItem = evaluated
          if (typeof rawItem === 'string') {
            const trimmed = rawItem.trim()
            if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
              try {
                rawItem = JSON.parse(trimmed)
              } catch {
                rawItem = evaluated
              }
            }
          }
          current.item = Array.isArray(rawItem) ? rawItem.map((v) => (typeof v === 'string' ? v : String((v as { name?: unknown })?.name ?? v ?? ''))) : []
        } else if (field === 'icon') {
          current.icon = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (field === 'iconWidth' || field === 'iconHeight') {
          const n = Number(evaluated)
          if (Number.isFinite(n)) current[field] = n
        } else if (field === 'lineStyle' || field === 'symbolStyle' || field === 'areaStyle' || field === 'labelStyle' || field === 'hoverStyle') {
          let obj: unknown = evaluated
          if (typeof obj === 'string') {
            const trimmed = obj.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try {
                obj = JSON.parse(trimmed)
              } catch {
                obj = undefined
              }
            }
          }
          const nextStyle = { ...(current[field] && typeof current[field] === 'object' && !Array.isArray(current[field]) ? current[field] as Record<string, unknown> : {}) }
          if (subField) nextStyle[subField] = obj
          else if (obj && typeof obj === 'object' && !Array.isArray(obj)) Object.assign(nextStyle, obj as Record<string, unknown>)
          current[field] = nextStyle
        } else {
          current[field] = evaluated
        }
        list[idx] = current
        draft.chartData = { ...(baseCd as Record<string, unknown>), radarItems: list }
        continue
      }
    }
    if (node.type === 'chart-tree') {
      const prop = binding.property.trim()
      if (
        prop === 'treeItems' ||
        prop === 'chartData.treeItems' ||
        prop === 'dataModel' ||
        prop === 'datas' ||
        prop === 'data'
      ) {
        const items = parseTidyTreePayload(evaluated)
        if (items) {
          draft = {
            ...(draft ?? next),
            chartData: { ...((draft ?? next).chartData ?? {}), treeItems: items as NonNullable<Node2D['chartData']>['treeItems'] },
          }
          continue
        }
      }
      const pathInfo = parseTidyTreePath(prop)
      if (pathInfo) {
        const baseCd = (draft?.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const rawList = Array.isArray((baseCd as Record<string, unknown>).treeItems)
          ? ((baseCd as Record<string, unknown>).treeItems as Record<string, unknown>[]).map((it) => ({ ...it }))
          : []
        const current = getTidyTreeAtPath(rawList, pathInfo.indices) ?? {}
        let nextNode: Record<string, unknown> = { ...current }
        if (!pathInfo.field) {
          let value = evaluated
          if (typeof value === 'string') {
            const trimmed = value.trim()
            if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
              try {
                value = JSON.parse(trimmed)
              } catch {
                value = evaluated
              }
            }
          }
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            const parsed = normalizeTidyTreeItems([value])[0]
            if (parsed) nextNode = { ...nextNode, ...(parsed as Record<string, unknown>) }
          } else if (Array.isArray(value)) {
            const parsed = normalizeTidyTreeItems(value)
            if (parsed.length > 0) nextNode = { ...nextNode, children: parsed as Record<string, unknown>[] }
          } else if (typeof value === 'string') {
            nextNode.name = value
            nextNode.displayName = value
          }
        } else if (pathInfo.field === 'name' || pathInfo.field === 'displayName') {
          const name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          nextNode.name = name
          nextNode.displayName = name
        } else if (pathInfo.field === 'tag') {
          nextNode.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (pathInfo.field === 'disabled') {
          nextNode.disabled = typeof evaluated === 'boolean' ? evaluated : ['true', '1', 'yes', 'on'].includes(String(evaluated ?? '').trim().toLowerCase())
        } else if (pathInfo.field === 'itemStyle' || pathInfo.field === 'labelStyle' || pathInfo.field === 'lineStyle' || pathInfo.field === 'hoverStyle' || pathInfo.field === 'disabledStyle') {
          let obj: unknown = evaluated
          if (typeof obj === 'string') {
            const trimmed = obj.trim()
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
              try {
                obj = JSON.parse(trimmed)
              } catch {
                obj = undefined
              }
            }
          }
          if (obj && typeof obj === 'object' && !Array.isArray(obj)) nextNode[pathInfo.field] = obj
        }
        const updated = updateTidyTreeAtPath(rawList, pathInfo.indices, () => nextNode)
        draft = { ...(draft ?? next) }
        draft.chartData = { ...(baseCd as Record<string, unknown>), treeItems: updated as NonNullable<Node2D['chartData']>['treeItems'] }
        continue
      }
    }
    if (isCategorySeriesChartType(node.type)) {
      const prop = binding.property.trim()
      if (prop === 'categories' || prop === 'chartData.categories') {
        let raw: unknown = evaluated
        if (typeof raw === 'string') {
          const trimmed = raw.trim()
          if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            try { raw = JSON.parse(trimmed) } catch { raw = evaluated }
          }
        }
        if (Array.isArray(raw)) {
          draft = { ...(draft ?? next), chartData: { ...((draft ?? next).chartData ?? {}), categories: raw.map((v) => String(v ?? '')) } }
          continue
        }
      }
      if (prop === 'series' || prop === 'chartData.series') {
        const baseCd = (draft?.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const series = mergeBoundSeriesCollection(evaluated, node.type, baseCd.series)
        if (series) {
          draft = { ...(draft ?? next), chartData: { ...baseCd, series: series as NonNullable<Node2D['chartData']>['series'] } }
          continue
        }
      }
      const catMatch = /^(?:categories|chartData\.categories)\[(\d+)\]$/.exec(prop)
      if (catMatch) {
        const idx = Number(catMatch[1])
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray((baseCd as Record<string, unknown>).categories)
          ? ((baseCd as Record<string, unknown>).categories as unknown[]).map((v) => String(v ?? ''))
          : []
        while (list.length <= idx) list.push(`项${list.length + 1}`)
        list[idx] = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        draft.chartData = { ...baseCd, categories: list }
        continue
      }
      const seriesMatch = /^(?:series|chartData\.series)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (seriesMatch) {
        const idx = Number(seriesMatch[1])
        const rawField = seriesMatch[2] ?? ''
        const dataMatch = /^data(?:\[(\d+)\])?(?:\[(\d+)\])?$/.exec(rawField)
        const field = dataMatch ? 'data' : rawField
        const dataIdx = dataMatch?.[1] !== undefined ? Number(dataMatch[1]) : null
        const dataSubIdx = dataMatch?.[2] !== undefined ? Number(dataMatch[2]) : null
        const structured = isStructuredSeriesChartType(node.type)
        draft = { ...(draft ?? next) }
        const baseCd = (draft.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray((baseCd as Record<string, unknown>).series)
          ? ((baseCd as Record<string, unknown>).series as Array<Record<string, unknown>>).map((it) => ({ ...it }))
          : []
        while (list.length <= idx) list.push({ name: `系列${list.length + 1}`, data: [] })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        if (!field) {
          const merged = mergeBoundSeriesEntry(evaluated, node.type, current)
          if (merged) list[idx] = merged as Record<string, unknown>
        } else if (field === 'name' || field === 'displayName' || field === 'label' || field === 'title' || field === 'tag' || field === 'id') {
          const key = field === 'label' || field === 'title' ? 'displayName' : field
          current[key] = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          list[idx] = current
        } else if (field === 'data' && dataIdx === null) {
          let rawData = evaluated
          if (typeof rawData === 'string' && (rawData.trim().startsWith('[') || rawData.trim().startsWith('{'))) { try { rawData = JSON.parse(rawData) } catch { /* ignore */ } }
          if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
            const obj = rawData as Record<string, unknown>
            if (Array.isArray(obj.data)) {
              const merged = mergeBoundSeriesEntry(rawData, node.type, current)
              if (merged) {
                list[idx] = merged as Record<string, unknown>
                draft.chartData = { ...baseCd, series: list as NonNullable<Node2D['chartData']>['series'] }
                continue
              }
              rawData = obj.data
            }
          }
          if (Array.isArray(rawData)) current.data = normalizeCategorySeriesData(rawData, structured)
          list[idx] = current
        } else if (field === 'data' && dataIdx !== null) {
          const arr = Array.isArray(current.data) ? [...(current.data as unknown[])] : []
          while (arr.length <= dataIdx) arr.push(structured ? [] : null)
          if (dataSubIdx !== null) {
            const cell = Array.isArray(arr[dataIdx]) ? [...(arr[dataIdx] as unknown[])] : []
            while (cell.length <= dataSubIdx) cell.push(null)
            cell[dataSubIdx] = toCategorySeriesDataNumber(evaluated)
            arr[dataIdx] = cell
          } else {
            arr[dataIdx] = toCategorySeriesCellValue(evaluated, structured)
          }
          current.data = arr
          list[idx] = current
        }
        draft.chartData = { ...baseCd, series: list as NonNullable<Node2D['chartData']>['series'] }
        continue
      }
    }
    if (node.type === 'chart-candlestick') {
      const prop = binding.property.trim()
      const parseRows = (raw: unknown): Array<{ label: string; open: number; close: number; low: number; high: number }> | null => {
        let value = raw
        if (typeof value === 'string' && value.trim().startsWith('[')) { try { value = JSON.parse(value) } catch { value = raw } }
        if (!Array.isArray(value)) return null
        return value.map((entry, idx) => {
          const r = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : {}
          return {
            label: String(r.label ?? `D${idx + 1}`),
            open: Number.isFinite(Number(r.open)) ? Number(r.open) : 0,
            close: Number.isFinite(Number(r.close)) ? Number(r.close) : 0,
            low: Number.isFinite(Number(r.low)) ? Number(r.low) : 0,
            high: Number.isFinite(Number(r.high)) ? Number(r.high) : 0,
          }
        })
      }
      if (prop === 'ohlcRows' || prop === 'chartData.ohlcRows') {
        const rows = parseRows(evaluated)
        if (rows) {
          draft = { ...(draft ?? next), chartData: { ...((draft ?? next).chartData ?? {}), ohlcRows: rows as NonNullable<Node2D['chartData']>['ohlcRows'] } }
          continue
        }
      }
      const rowMatch = /^(?:ohlcRows|chartData\.ohlcRows)\[(\d+)\]$/.exec(prop)
      if (rowMatch) {
        const idx = Number(rowMatch[1])
        const baseCd = (draft?.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list = Array.isArray(baseCd.ohlcRows) ? (baseCd.ohlcRows as Array<Record<string, unknown>>).map((r) => ({ ...r })) : []
        while (list.length <= idx) list.push({ label: `D${list.length + 1}`, open: 0, close: 0, low: 0, high: 0 })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        let value: unknown = evaluated
        if (typeof value === 'string' && value.trim().startsWith('{')) { try { value = JSON.parse(value) } catch { value = evaluated } }
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          const obj = value as Record<string, unknown>
          for (const k of ['label', 'open', 'close', 'low', 'high']) if (k in obj) current[k] = k === 'label' ? String(obj[k] ?? '') : (Number.isFinite(Number(obj[k])) ? Number(obj[k]) : 0)
        } else if (typeof value === 'string') {
          current.label = value
        }
        list[idx] = current
        draft = { ...(draft ?? next), chartData: { ...baseCd, ohlcRows: list as NonNullable<Node2D['chartData']>['ohlcRows'] } }
        continue
      }
    }
    if (node.type === 'chart-boxplot') {
      const prop = binding.property.trim()
      const parseRows = (raw: unknown): Array<{ label: string; values: number[] }> | null => {
        let value = raw
        if (typeof value === 'string' && value.trim().startsWith('[')) { try { value = JSON.parse(value) } catch { value = raw } }
        if (!Array.isArray(value)) return null
        return value.map((entry, idx) => {
          const r = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as Record<string, unknown>) : {}
          const arr = Array.isArray(r.values) ? (r.values as unknown[]).slice(0, 6).map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0)) : []
          while (arr.length < 5) arr.push(arr[arr.length - 1] ?? 0)
          return { label: String(r.label ?? r.name ?? `S${idx + 1}`), values: arr }
        })
      }
      if (prop === 'boxplotRows' || prop === 'chartData.boxplotRows') {
        const rows = parseRows(evaluated)
        if (rows) {
          draft = { ...(draft ?? next), chartData: { ...((draft ?? next).chartData ?? {}), boxplotRows: rows as NonNullable<Node2D['chartData']>['boxplotRows'] } }
          continue
        }
      }
      const rowMatch = /^(?:boxplotRows|chartData\.boxplotRows)\[(\d+)\]$/.exec(prop)
      if (rowMatch) {
        const idx = Number(rowMatch[1])
        const baseCd = (draft?.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list: Array<Record<string, unknown>> = Array.isArray(baseCd.boxplotRows) ? (baseCd.boxplotRows as Array<Record<string, unknown>>).map((r) => ({ ...r, values: Array.isArray(r.values) ? [...r.values] : [] })) : []
        while (list.length <= idx) list.push({ label: `S${list.length + 1}`, values: [0, 0, 0, 0, 0] })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        let value: unknown = evaluated
        if (typeof value === 'string' && value.trim().startsWith('{')) { try { value = JSON.parse(value) } catch { value = evaluated } }
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          const obj = value as Record<string, unknown>
          for (const k of ['label', 'name']) if (k in obj) current.label = String(obj[k] ?? '')
          if (Array.isArray(obj.values)) {
            const vals = (obj.values as unknown[]).slice(0, 6).map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
            while (vals.length < 5) vals.push(vals[vals.length - 1] ?? 0)
            current.values = vals
          }
          for (const k of ['max', 'q3', 'median', 'q1', 'min', 'mean']) {
            if (Array.isArray(current.values) && Number.isFinite(Number(obj[k]))) {
              const vals = [...(current.values as number[])]
              const map: Record<string, number> = { min: 0, q1: 1, median: 2, q3: 3, max: 4, mean: 5 }
              vals[map[k]!] = Number(obj[k]); current.values = vals
            }
          }
        } else if (typeof value === 'string') current.label = value
        list[idx] = current
        draft = { ...(draft ?? next), chartData: { ...baseCd, boxplotRows: list as NonNullable<Node2D['chartData']>['boxplotRows'] } }
        continue
      }
      const fieldMatch = /^(?:boxplotRows|chartData\.boxplotRows)\[(\d+)\]\.(label|values|min|q1|median|q3|max|mean)(?:\[(\d+)\])?$/.exec(prop)
      if (fieldMatch) {
        const idx = Number(fieldMatch[1]); const baseCd = (draft?.chartData as Record<string, unknown> | undefined) ?? next.chartData ?? {}
        const list: Array<Record<string, unknown>> = Array.isArray(baseCd.boxplotRows) ? (baseCd.boxplotRows as Array<Record<string, unknown>>).map((r) => ({ ...r, values: Array.isArray(r.values) ? [...r.values] : [] })) : []
        while (list.length <= idx) list.push({ label: `S${list.length + 1}`, values: [0, 0, 0, 0, 0] })
        const current: Record<string, unknown> = { ...(list[idx] ?? {}) }
        if (fieldMatch[2] === 'label' || fieldMatch[2] === 'values' && fieldMatch[3] === undefined) {
          if (fieldMatch[2] === 'label') current.label = String(evaluated ?? '')
          else { let arr = evaluated; if (typeof arr === 'string') { try { arr = JSON.parse(arr) } catch { /* ignore */ } } if (Array.isArray(arr)) { const vals = arr.slice(0, 6).map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0)); while (vals.length < 5) vals.push(vals[vals.length - 1] ?? 0); current.values = vals } }
        } else if (fieldMatch[2] === 'values' && fieldMatch[3] !== undefined) {
          const vals = [...(Array.isArray(current.values) ? current.values : [0, 0, 0, 0, 0])] as number[]; vals[Number(fieldMatch[3])] = Number.isFinite(Number(evaluated)) ? Number(evaluated) : 0; current.values = vals
        } else {
          const vals = [...(Array.isArray(current.values) ? current.values : [0, 0, 0, 0, 0])] as number[]; const map: Record<string, number> = { min: 0, q1: 1, median: 2, q3: 3, max: 4, mean: 5 }; vals[map[fieldMatch[2]!]!] = Number.isFinite(Number(evaluated)) ? Number(evaluated) : 0; current.values = vals
        }
        list[idx] = current
        draft = { ...(draft ?? next), chartData: { ...baseCd, boxplotRows: list as NonNullable<Node2D['chartData']>['boxplotRows'] } }
        continue
      }
    }
    if (node.type === 'flop') {
      const prop = binding.property
      if (prop === 'value' || prop === 'content' || prop === 'widgetConfig.content' || prop === 'widgetConfig.value') {
        const raw = evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)
          ? (evaluated as Record<string, unknown>).value ?? (evaluated as Record<string, unknown>).content
          : evaluated
        const text = raw === null || raw === undefined ? '' : String(raw)
        draft = { ...(draft ?? next) }
        const wc = { ...((draft.widgetConfig as Record<string, unknown> | undefined) ?? {}) }
        wc.content = text
        const n = Number(text)
        if (text.trim() !== '' && Number.isFinite(n)) draft.value = n
        draft.widgetConfig = wc
      }
      continue
    }
    if (node.type === 'calendar-box') {
      const prop = binding.property
      if (prop === 'dates' || prop === 'widgetConfig.dates' || prop === 'value') {
        let rawDates: unknown[] | null = null
        let multiple: boolean | undefined
        if (Array.isArray(evaluated)) rawDates = evaluated
        else if (evaluated && typeof evaluated === 'object') {
          const obj = evaluated as Record<string, unknown>
          if (Array.isArray(obj.dates)) rawDates = obj.dates
          else if (Array.isArray(obj.value)) rawDates = obj.value
          if (typeof obj.multiple === 'boolean') multiple = obj.multiple
        }
        if (rawDates) {
          const dates = rawDates.map((v) => String(v ?? '').trim()).filter(Boolean)
          draft = { ...(draft ?? next) }
          draft.widgetConfig = { ...(draft.widgetConfig ?? {}), dates, ...(multiple !== undefined ? { multiple } : {}) }
          continue
        }
      }
      if (prop === 'multiple' || prop === 'widgetConfig.multiple') {
        draft = { ...(draft ?? next) }
        draft.widgetConfig = {
          ...(draft.widgetConfig ?? {}),
          multiple: typeof evaluated === 'boolean' ? evaluated : ['true', '1', 'yes', 'on'].includes(String(evaluated ?? '').trim().toLowerCase()),
        }
        continue
      }
      const dateMatch = /^dates\[(\d+)\]$/.exec(prop)
      if (dateMatch) {
        const index = Number(dateMatch[1])
        draft = { ...(draft ?? next) }
        const cfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
        const prev = Array.isArray(cfg.dates) ? (cfg.dates as unknown[]).map((v) => String(v ?? '')) : []
        while (prev.length <= index) prev.push('')
        prev[index] = String(evaluated ?? '').trim()
        draft.widgetConfig = { ...cfg, dates: prev }
        continue
      }
    }
    if (node.type === 'carousel') {
      const prop = binding.property
      if (
        prop === 'items' ||
        prop === 'widgetConfig.items' ||
        prop === 'dataModel' ||
        prop === 'widgetConfig.dataModel'
      ) {
        const model = parseCarouselPayload(evaluated)
        if (model) {
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            items: model.items,
            frameImages: model.frameImages,
          }
          if (model.selectedOption) draft.selectedOption = model.selectedOption
          continue
        }
      }
      if (prop === 'frameImages' || prop === 'widgetConfig.frameImages') {
        if (Array.isArray(evaluated)) {
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            frameImages: evaluated.map((v) => String(v ?? '')),
          }
          continue
        }
      }
      const itemMatch = /^items\[(\d+)\](?:\.(name|backImage))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const cfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
        const prevItems = Array.isArray(cfg.items) ? (cfg.items as unknown[]).map((v) => String(v)) : []
        const prevImages = Array.isArray(cfg.frameImages) ? (cfg.frameImages as unknown[]).map((v) => String(v ?? '')) : []
        while (prevItems.length <= index) {
          prevItems.push(`page${prevItems.length + 1}`)
          prevImages.push('')
        }
        if (field === 'backImage') {
          prevImages[index] = String(evaluated ?? '')
        } else {
          const nextName = String(evaluated ?? '').trim()
          if (nextName) prevItems[index] = nextName
        }
        draft.widgetConfig = { ...cfg, items: prevItems, frameImages: prevImages }
        continue
      }
    }
    if (node.type === 'tab-box' && (binding.property === 'items' || binding.property === 'widgetConfig.items')) {
      const rawItems = Array.isArray(evaluated)
        ? evaluated
        : evaluated && typeof evaluated === 'object' && Array.isArray((evaluated as { items?: unknown }).items)
          ? (evaluated as { items: unknown[] }).items
          : null
      if (rawItems) {
        draft = { ...(draft ?? next) }
        const items = rawItems
          .map((item) => {
            if (typeof item === 'string') return item.trim()
            if (item && typeof item === 'object') {
              const rec = item as { label?: unknown; displayName?: unknown; title?: unknown; name?: unknown }
              return String(rec.label ?? rec.displayName ?? rec.title ?? rec.name ?? '').trim()
            }
            return String(item ?? '').trim()
          })
          .filter(Boolean)
        draft.widgetConfig = { ...(draft.widgetConfig ?? {}), items }
        if (
          evaluated &&
          typeof evaluated === 'object' &&
          !Array.isArray(evaluated) &&
          typeof (evaluated as { selectedOption?: unknown }).selectedOption === 'string'
        ) {
          draft.selectedOption = (evaluated as { selectedOption: string }).selectedOption
        }
        continue
      }
    }
    if (node.type === 'tab-box' && binding.property === 'selectedOption') {
      draft = { ...(draft ?? next), selectedOption: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
      continue
    }
    if (node.type === 'category-nav') {
      const prop = binding.property
      if (
        prop === 'items' ||
        prop === 'dataModel' ||
        prop === 'categoryData' ||
        prop === 'widgetConfig.items' ||
        prop === 'widgetConfig.dataModel' ||
        prop === 'widgetConfig.categoryData'
      ) {
        const model = parseCategoryPayload(evaluated)
        if (model) {
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            categoryData: model.data,
            items: model.items,
          }
          if (model.selectedOption !== undefined) draft.selectedOption = model.selectedOption
          continue
        }
      }
      if (prop === 'selectedOption') {
        draft = {
          ...(draft ?? next),
          selectedOption: Array.isArray(evaluated)
            ? evaluated.map(String).join(',')
            : evaluated === null || evaluated === undefined
              ? ''
              : String(evaluated),
        }
        continue
      }
      const itemMatch =
        /^(?:categoryData|dataModel|items)\[(\d+)\](?:\.(displayName|name|label|tag|icon|childVisible|disabled|labelStyle|iconStyle))?$/.exec(
          prop,
        )
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const cfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
        const prevNodes = normalizeCategoryData(
          Array.isArray(cfg.categoryData) ? cfg.categoryData : cfg.items,
          [],
        )
        while (prevNodes.length <= index) {
          prevNodes.push({
            id: `cat_${prevNodes.length}`,
            displayName: `data${prevNodes.length + 1}`,
          })
        }
        const current = prevNodes[index]!
        if (!field) {
          const normalized = normalizeCategoryData([evaluated], [])
          if (normalized.length > 0) prevNodes[index] = { ...normalized[0]!, id: current.id, parentId: current.parentId }
        } else if (field === 'displayName' || field === 'name' || field === 'label') {
          current.displayName = String(evaluated ?? '').trim() || current.displayName
        } else if (field === 'childVisible' || field === 'disabled') {
          current[field] =
            typeof evaluated === 'boolean'
              ? evaluated
              : !['false', '0', 'no', 'off', ''].includes(String(evaluated ?? '').trim().toLowerCase())
        } else if (field === 'labelStyle' || field === 'iconStyle') {
          let value: unknown = evaluated
          if (typeof value === 'string') {
            try {
              value = JSON.parse(value)
            } catch {
              value = undefined
            }
          }
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            current[field] = value as Record<string, unknown>
          }
        } else {
          current[field] = evaluated === null || evaluated === undefined ? undefined : String(evaluated)
        }
        draft.widgetConfig = {
          ...cfg,
          categoryData: prevNodes,
          items: categoryDataToItems(prevNodes),
        }
        continue
      }
    }
    if (node.type === 'side-menu') {
      const prop = binding.property
      if (
        prop === 'items' ||
        prop === 'dataModel' ||
        prop === 'sideMenuData' ||
        prop === 'widgetConfig.items' ||
        prop === 'widgetConfig.dataModel' ||
        prop === 'widgetConfig.sideMenuData'
      ) {
        const model = parseSideMenuPayload(evaluated)
        if (model) {
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            sideMenuData: model.data,
            items: model.items,
          }
          if (model.selectedOption !== undefined) draft.selectedOption = model.selectedOption
          continue
        }
      }
      if (prop === 'selectedOption') {
        draft = {
          ...(draft ?? next),
          selectedOption: evaluated === null || evaluated === undefined ? '' : String(evaluated),
        }
        continue
      }
      const itemMatch =
        /^(?:sideMenuData|dataModel|items)\[(\d+)\](?:\.(displayName|name|label|tag|toolTip|icon|iconBlend|visible|disabled|expand|lazy|rowBackground|rowBackgroundImage|renderType|badges))?$/.exec(
          prop,
        )
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const cfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
        const prevNodes = normalizeSideMenuData(
          Array.isArray(cfg.sideMenuData) ? cfg.sideMenuData : cfg.items,
          [],
        )
        while (prevNodes.length <= index) {
          prevNodes.push({
            id: `sm_${prevNodes.length}`,
            displayName: `data${prevNodes.length + 1}`,
          })
        }
        const current = prevNodes[index]!
        const oldLabel = current.displayName
        if (!field) {
          const normalized = normalizeSideMenuData([evaluated], [])
          if (normalized.length > 0) prevNodes[index] = { ...normalized[0]!, id: current.id, parentId: current.parentId }
        } else if (field === 'displayName' || field === 'name' || field === 'label') {
          current.displayName = String(evaluated ?? '').trim() || current.displayName
        } else if (field === 'visible' || field === 'disabled' || field === 'expand' || field === 'lazy') {
          const raw = evaluated
          current[field] =
            typeof raw === 'boolean'
              ? raw
              : !['false', '0', 'no', 'off', ''].includes(String(raw ?? '').trim().toLowerCase())
        } else if (field === 'badges') {
          if (Array.isArray(evaluated)) current.badges = evaluated as any[]
        } else if (field === 'renderType') {
          const rt = String(evaluated ?? '').trim()
          current.renderType = rt === 'separator' || rt === 'title' ? rt : ''
        } else {
          current[field] = evaluated === null || evaluated === undefined ? undefined : String(evaluated)
        }
        draft.widgetConfig = {
          ...cfg,
          sideMenuData: prevNodes,
          items: sideMenuDataToItems(prevNodes),
        }
        if (draft.selectedOption === oldLabel && current.displayName !== oldLabel) {
          draft.selectedOption = current.displayName
        }
        continue
      }
    }
    if (node.type === 'top-menu') {
      const prop = binding.property
      if (
        prop === 'topMenuData' ||
        prop === 'dataModel' ||
        prop === 'items' ||
        prop === 'widgetConfig.topMenuData' ||
        prop === 'widgetConfig.dataModel' ||
        prop === 'widgetConfig.items'
      ) {
        const model = parseTopMenuPayload(evaluated)
        if (model) {
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            topMenuData: model.data,
            items: model.items,
          }
          if (model.selectedOption !== undefined) draft.selectedOption = model.selectedOption
          continue
        }
      }
      if (prop === 'selectedOption') {
        draft = {
          ...(draft ?? next),
          selectedOption: evaluated === null || evaluated === undefined ? '' : String(evaluated),
        }
        continue
      }
      const cfg = (draft?.widgetConfig as Record<string, unknown> | undefined) ?? (next.widgetConfig as Record<string, unknown> | undefined) ?? {}
      const currentData = normalizeTopMenuData(cfg.topMenuData ?? cfg.items, [])
      const treeSteps = parseTopMenuTreePath(prop)
      if (treeSteps) {
        let fieldKey: string | undefined
        const last = treeSteps[treeSteps.length - 1]
        if (last && last.key && treeSteps.length >= 2) {
          // Field extraction is handled inside setTopMenuPath for non-index leaves.
          fieldKey = undefined
        }
        const updated = setTopMenuPath(currentData, treeSteps, fieldKey, evaluated)
        draft = { ...(draft ?? next) }
        draft.widgetConfig = {
          ...cfg,
          topMenuData: updated,
          items: topMenuDataToFlatLabels(updated),
        }
        continue
      }
      const legacyMatch = /^items\[(\d+)\](?:\.(displayName|name|label|tag|icon|visible|disabled|sceneURL|permission))?$/.exec(prop)
      if (legacyMatch) {
        const flatIndex = Number(legacyMatch[1])
        const field = legacyMatch[2]
        // Walk depth-first to the matching flat node and update via indexed path.
        // depth-first token path builder
        let counter = 0
        const findPath = (list: TopMenuDataNode[], path: Array<{ index?: number; key?: string }>): Array<{ index?: number; key?: string }> | null => {
          for (let i = 0; i < list.length; i++) {
            const currentPath = [...path, { index: i }]
            if (counter === flatIndex) return currentPath
            counter++
            const kids = list[i]?.children
            if (kids && kids.length > 0) {
              const kidPath = findPath(kids, [...currentPath, { key: 'children' }])
              if (kidPath) return kidPath
            }
          }
          return null
        }
        const path = findPath(currentData, [])
        if (path) {
          const updated = setTopMenuPath(currentData, path, field, evaluated)
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...cfg,
            topMenuData: updated,
            items: topMenuDataToFlatLabels(updated),
          }
          if (!field && draft.selectedOption && typeof evaluated === 'object' && evaluated) {
            const rec = evaluated as Record<string, unknown>
            const maybe = String(rec.displayName ?? rec.name ?? rec.label ?? '').trim()
            if (maybe) draft.selectedOption = maybe
          }
          continue
        }
      }
    }
    if (node.type === 'rotate-panel') {
      const prop = binding.property
      if (
        prop === 'items' ||
        prop === 'dataModel' ||
        prop === 'widgetConfig.items' ||
        prop === 'widgetConfig.dataModel'
      ) {
        const normalizeItem = normalizeRotatePanelItemValue
        let raw: unknown[] | null = null
        let selected: string | undefined
        if (Array.isArray(evaluated)) {
          raw = evaluated
        } else if (evaluated && typeof evaluated === 'object') {
          const obj = evaluated as Record<string, unknown>
          if (Array.isArray(obj.items)) raw = obj.items
          else if (Array.isArray(obj.dataModel)) raw = obj.dataModel
          if (typeof obj.selectedOption === 'string') selected = obj.selectedOption
          else if (typeof obj.selected === 'string') selected = obj.selected
          else if (obj.selected && typeof obj.selected === 'object') {
            const sel = obj.selected as Record<string, unknown>
            selected = String(sel.displayName ?? sel.label ?? sel.name ?? sel.title ?? '').trim() || undefined
          }
        }
        if (raw) {
          const items = raw.map(normalizeItem).filter(Boolean)
          draft = { ...(draft ?? next) }
          draft.widgetConfig = { ...(draft.widgetConfig ?? {}), items }
          if (selected !== undefined) draft.selectedOption = selected
          continue
        }
      }
      if (prop === 'selectedOption') {
        draft = {
          ...(draft ?? next),
          selectedOption: evaluated === null || evaluated === undefined ? '' : String(evaluated),
        }
        continue
      }
      const itemMatch = /^items\[(\d+)\](?:\.(displayName|name|label|offsetAngle|angle|icon|disabled))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const cfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
        const prevItems = Array.isArray(cfg.items) ? (cfg.items as unknown[]).map((v) => String(v ?? '')) : []
        while (prevItems.length <= index) {
          prevItems.push(`面板 ${prevItems.length + 1}`)
        }
        const rawCurrent = prevItems[index] ?? ''
        let currentLabel = rawCurrent
        let currentAngle = 0
        let currentObj: Record<string, unknown> | null = null
        if (rawCurrent.trim().startsWith('{')) {
          try {
            const parsed = JSON.parse(rawCurrent) as Record<string, unknown>
            currentObj = parsed
            currentLabel = String(parsed.displayName ?? parsed.label ?? parsed.name ?? parsed.title ?? rawCurrent)
            const angle = Number(parsed.offsetAngle ?? parsed.angle ?? 0)
            currentAngle = Number.isFinite(angle) ? angle : 0
          } catch {
            // keep raw string fallback
          }
        } else {
          const sep = rawCurrent.indexOf('|')
          if (sep >= 0) {
            currentLabel = rawCurrent.slice(0, sep)
            const angle = Number(rawCurrent.slice(sep + 1))
            currentAngle = Number.isFinite(angle) ? angle : 0
          }
        }
        const serializeRotateItem = () => {
          if (currentObj) {
            return JSON.stringify({ ...currentObj, displayName: currentLabel, offsetAngle: currentAngle })
          }
          return currentAngle !== 0 ? `${currentLabel}|${currentAngle}` : currentLabel
        }
        const oldLabel = currentLabel
        if (!field) {
          const normalized = normalizeRotatePanelItemValue(evaluated)
          if (normalized) prevItems[index] = normalized
        } else if (field === 'displayName' || field === 'name' || field === 'label') {
          currentLabel = String(evaluated ?? '').trim() || currentLabel
          prevItems[index] = serializeRotateItem()
        } else if (field === 'offsetAngle' || field === 'angle') {
          const angle = Number(evaluated)
          currentAngle = Number.isFinite(angle) ? angle : currentAngle
          prevItems[index] = serializeRotateItem()
        } else {
          currentObj = { ...(currentObj ?? { displayName: currentLabel, offsetAngle: currentAngle }) }
          currentObj[field] = field === 'disabled' ? Boolean(evaluated) : evaluated
          prevItems[index] = serializeRotateItem()
        }
        draft.widgetConfig = { ...cfg, items: prevItems }
        if (draft.selectedOption === oldLabel && currentLabel !== oldLabel) {
          draft.selectedOption = currentLabel
        }
        continue
      }
    }
    if (node.type === 'transfer-box') {
      const prop = binding.property
      const isSource = prop === 'source' || prop === 'sourceData' || prop === 'items' || prop === 'widgetConfig.items'
      const isTarget = prop === 'target' || prop === 'targetData' || prop === 'states' || prop === 'widgetConfig.states'
      if (isSource || isTarget) {
        const raw = Array.isArray(evaluated)
          ? evaluated
          : evaluated && typeof evaluated === 'object'
            ? (isSource
                ? (evaluated as { source?: unknown; sourceData?: unknown; items?: unknown }).source ??
                  (evaluated as { sourceData?: unknown }).sourceData ??
                  (evaluated as { items?: unknown }).items
                : (evaluated as { target?: unknown; targetData?: unknown; states?: unknown }).target ??
                  (evaluated as { targetData?: unknown }).targetData ??
                  (evaluated as { states?: unknown }).states)
            : null
        if (Array.isArray(raw)) {
          const list = raw
            .map((item) => {
              if (typeof item === 'string') return item.trim()
              if (item && typeof item === 'object') {
                const rec = item as { label?: unknown; name?: unknown; title?: unknown; displayName?: unknown }
                return String(rec.label ?? rec.displayName ?? rec.title ?? rec.name ?? '').trim()
              }
              return String(item ?? '').trim()
            })
            .filter(Boolean)
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            ...(isSource ? { items: list } : { states: list }),
          }
          continue
        }
      }
    }
    if (node.type === 'checkbox-button') {
      const prop = binding.property.trim()
      const baseCfg = (draft?.widgetConfig as Record<string, unknown> | undefined) ?? (next.widgetConfig as Record<string, unknown> | undefined) ?? {}
      const resolvedCfg = resolveCheckboxGroupConfig(baseCfg)
      const fallbackSelected = typeof draft?.selectedOption === 'string' ? draft.selectedOption : node.selectedOption ?? ''
      const currentData = normalizeCheckboxGroupData(
        baseCfg.checkboxGroupData ?? baseCfg.dropdownData ?? next.dropdownData ?? next.options,
        [],
      )
      const isModelPath = /^(?:widgetConfig\.)?(?:checkboxGroupData|dataModel|datas|items|options|dropdownData)$/.test(prop)
      if (isModelPath) {
        const model = parseCheckboxButtonPayload(evaluated, currentData)
        if (model) {
          const selectedRaw = model.selectedOption !== undefined ? model.selectedOption : fallbackSelected
          const patched = checkboxButtonSelectionPatch(
            { widgetConfig: baseCfg as Node2D['widgetConfig'], selectedOption: fallbackSelected },
            model.data,
            selectedRaw,
          )
          draft = { ...(draft ?? next), selectedOption: patched.selectedOption, widgetConfig: patched.widgetConfig }
        }
        continue
      }
      if (
        prop === 'selectedOption' ||
        prop === 'widgetConfig.selectedOption' ||
        prop === 'value' ||
        prop === 'widgetConfig.value' ||
        prop === 'widgetConfig.checkboxGroupConfig.value'
      ) {
        const selectedRaw = Array.isArray(evaluated)
          ? evaluated.map((v) => String(v)).join(',')
          : evaluated === null || evaluated === undefined
            ? ''
            : String(evaluated)
        const patched = checkboxButtonSelectionPatch(
          { widgetConfig: baseCfg as Node2D['widgetConfig'], selectedOption: fallbackSelected },
          currentData,
          selectedRaw,
        )
        draft = { ...(draft ?? next), selectedOption: patched.selectedOption, widgetConfig: patched.widgetConfig }
        continue
      }
      const itemMatch =
        /^(?:widgetConfig\.)?(?:checkboxGroupData|dataModel|datas|items|options|dropdownData)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const fieldPath = (itemMatch[2] ?? '').trim()
        const data = currentData.map((item) => ({ ...item }))
        while (data.length <= index) {
          const n = data.length + 1
          data.push({
            name: `option_${n}`,
            displayName: `选项${n}`,
            tag: `option_${n}`,
            toolTip: '',
            checked: false,
            disabled: false,
            visible: true,
          })
        }
        const previous = data[index]!
        let updated: CheckboxGroupOption = { ...previous }
        let selectedRaw = fallbackSelected
        const selectedTokens = selectedRaw.split(',').map((v) => v.trim()).filter(Boolean)
        const wasSelected = selectedTokens.some((token) =>
          [previous.name, previous.displayName, previous.tag, previous.label, previous.value]
            .filter((v): v is string => typeof v === 'string')
            .includes(token),
        )
        let selectionTouched = false
        if (!fieldPath) {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const obj = evaluated as Record<string, unknown>
            const hasDisplay = ['displayName', 'label', 'title'].some((key) => obj[key] !== undefined)
            const displayRaw = obj.displayName ?? obj.label ?? obj.title
            if (hasDisplay) {
              const nextLabel = displayRaw === null || displayRaw === undefined ? '' : String(displayRaw)
              updated.displayName = nextLabel
              if (updated.name === previous.displayName || !updated.name) updated.name = nextLabel
            }
            if (obj.name !== undefined || obj.value !== undefined) {
              const nameRaw = obj.name ?? obj.value
              updated.name = nameRaw === null || nameRaw === undefined ? '' : String(nameRaw)
              if (!updated.tag || updated.tag === previous.name) updated.tag = updated.name
            }
            if (obj.tag !== undefined) updated.tag = obj.tag === null ? '' : String(obj.tag)
            if (obj.checked !== undefined || obj.selected !== undefined) {
              updated.checked = parseBooleanBindingValue(obj.checked ?? obj.selected)
              selectionTouched = true
            }
          } else {
            const nextLabel = evaluated === null || evaluated === undefined ? '' : String(evaluated)
            updated.displayName = nextLabel
            if (updated.name === previous.displayName || !updated.name) updated.name = nextLabel
          }
        } else if (fieldPath === 'displayName' || fieldPath === 'label' || fieldPath === 'title') {
          const nextLabel = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          updated.displayName = nextLabel
          if (updated.name === previous.displayName || !updated.name) updated.name = nextLabel
        } else if (fieldPath === 'name' || fieldPath === 'value') {
          updated.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          if (!updated.tag || updated.tag === previous.name) updated.tag = updated.name
        } else if (fieldPath === 'tag') {
          updated.tag = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (fieldPath === 'checked' || fieldPath === 'selected') {
          updated.checked = parseBooleanBindingValue(evaluated)
          selectionTouched = true
        }
        if (selectionTouched) {
          const checked = Boolean(updated.checked)
          if (resolvedCfg.multiple) {
            if (checked) {
              if (!wasSelected) selectedTokens.push(updated.name || updated.displayName)
            } else {
              const filtered = selectedTokens.filter((token) => {
                if ([previous.name, previous.displayName, previous.tag].includes(token)) return false
                return token !== updated.name
              })
              selectedRaw = filtered.join(',')
            }
          } else if (checked) {
            selectedRaw = updated.name || updated.displayName
          } else if (resolvedCfg.cancelableWhenSingle) {
            selectedRaw = ''
          }
        } else if (wasSelected && (fieldPath === 'name' || fieldPath === 'value' || fieldPath === 'displayName' || fieldPath === 'label')) {
          const nextToken = updated.name || updated.displayName
          selectedRaw = selectedTokens
            .map((token) =>
              token === previous.name || token === previous.displayName || token === previous.tag
                ? nextToken
                : token,
            )
            .join(',')
        }
        const nextData = data.map((item, i) => (i === index ? updated : item))
        const patched = checkboxButtonSelectionPatch(
          { widgetConfig: baseCfg as Node2D['widgetConfig'], selectedOption: selectedRaw },
          nextData,
          selectedRaw,
        )
        draft = { ...(draft ?? next), selectedOption: patched.selectedOption, widgetConfig: patched.widgetConfig }
        continue
      }
    }
    if (node.type === 'button-group') {
      const prop = binding.property.trim()
      const baseCfg =
        (draft.widgetConfig as Record<string, unknown> | undefined) ??
        (next.widgetConfig as Record<string, unknown> | undefined) ??
        {}
      const resolvedCfg = resolveButtonGroupConfig(baseCfg)
      const valueMode = Boolean(resolvedCfg.valueMode)
      const currentData = normalizeButtonGroupData(baseCfg.buttonGroupData ?? next.options, [])
      const isModelPath = /^(?:widgetConfig\.)?(?:buttonGroupData|dataModel|items|options)$/.test(prop)
      if (isModelPath) {
        const model = parseButtonGroupPayload(evaluated, currentData)
        if (model) {
          const fallbackSelected =
            typeof draft.selectedOption === 'string'
              ? draft.selectedOption
              : typeof next.selectedOption === 'string'
                ? next.selectedOption
                : node.selectedOption ?? ''
          const selectedRaw = model.selectedOption !== undefined ? model.selectedOption : fallbackSelected
          const keys = resolveButtonGroupSelectedKeys(selectedRaw, model.data, valueMode)
          const selectedText = keys.join(',')
          const data = syncButtonGroupSelection(
            model.data.map((item) => ({
              ...item,
              checked: keys.some((token) => buttonGroupItemMatches(item, token, valueMode)),
            })),
            selectedText,
            valueMode,
          )
          draft = { ...(draft ?? next) }
          if (model.selectedOption !== undefined) draft.selectedOption = model.selectedOption
          draft.widgetConfig = {
            ...baseCfg,
            buttonGroupData: data,
            options: buttonGroupDataToOptions(data),
          } as Node2D['widgetConfig']
        }
        continue
      }
      if (prop === 'selectedOption' || prop === 'widgetConfig.selectedOption' || prop === 'value' || prop === 'widgetConfig.value') {
        const selectedRaw = Array.isArray(evaluated)
          ? evaluated.map((v) => String(v)).join(',')
          : evaluated === null || evaluated === undefined
            ? ''
            : String(evaluated)
        const keys = resolveButtonGroupSelectedKeys(selectedRaw, currentData, valueMode)
        const selectedText = keys.join(',')
        const data = syncButtonGroupSelection(
          currentData.map((item) => ({
            ...item,
            checked: keys.some((token) => buttonGroupItemMatches(item, token, valueMode)),
          })),
          selectedText,
          valueMode,
        )
        draft = { ...(draft ?? next), selectedOption: selectedRaw }
        draft.widgetConfig = {
          ...baseCfg,
          buttonGroupData: data,
          options: buttonGroupDataToOptions(data),
        } as Node2D['widgetConfig']
        continue
      }
      const itemMatch =
        /^(?:widgetConfig\.)?(?:buttonGroupData|dataModel|items|options)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const fieldPath = (itemMatch[2] ?? '').trim()
        const data = currentData.map((item) => ({ ...item }))
        while (data.length <= index) {
          const n = data.length + 1
          data.push({
            id: `bg_${n}`,
            name: `按钮${n}`,
            displayName: `按钮${n}`,
            checked: false,
          })
        }
        const previous = data[index]!
        let updated: ButtonGroupDataNode = { ...previous }
        const explicitSelected =
          typeof draft.selectedOption === 'string'
            ? draft.selectedOption
            : typeof next.selectedOption === 'string'
              ? next.selectedOption
              : node.selectedOption
        const oldSelectedRaw =
          explicitSelected !== undefined
            ? explicitSelected
            : resolveButtonGroupSelectedKeys(undefined, currentData, valueMode).join(',')
        const selectedRaw = oldSelectedRaw
        let selectionTouched = false
        if (!fieldPath) {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const parsed = parseButtonGroupPayload([evaluated], [previous])?.data[0]
            if (parsed) {
              updated = { ...parsed, id: previous.id }
              if ((evaluated as Record<string, unknown>).checked !== undefined) selectionTouched = true
            }
          } else {
            const nextLabel = evaluated === null || evaluated === undefined ? '' : String(evaluated)
            updated.displayName = nextLabel
          }
        } else if (BUTTON_GROUP_BINDING_STYLE_KEYS.has(fieldPath.split('.')[0] ?? '')) {
          updated = previous
        } else if (fieldPath === 'checked' || fieldPath === 'selected') {
          updated.checked = parseBooleanBindingValue(evaluated)
          selectionTouched = true
        } else if (fieldPath === 'visible' || fieldPath === 'disabled') {
          updated[fieldPath] = parseBooleanBindingValue(evaluated)
        } else if (fieldPath === 'displayName' || fieldPath === 'label' || fieldPath === 'title') {
          updated.displayName = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (fieldPath === 'name') {
          updated.name = evaluated === null || evaluated === undefined ? '' : String(evaluated)
        } else if (fieldPath === 'value') {
          updated.value = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          if (valueMode && updated.checked) selectionTouched = true
        } else if (['icon', 'toolTip', 'background', 'backgroundImage'].includes(fieldPath)) {
          updated[fieldPath] = evaluated === null || evaluated === undefined ? undefined : String(evaluated)
        } else {
          const pathParts = fieldPath.split('.').filter(Boolean)
          updated = setButtonGroupNestedValue(updated, pathParts, evaluated) as ButtonGroupDataNode
        }
        let nextSelected = selectedRaw
        if (selectionTouched) {
          const oldKeys = resolveButtonGroupSelectedKeys(selectedRaw, currentData, valueMode)
          const key = buttonGroupItemKey(updated, valueMode)
          const wasSelected = oldKeys.some((token) => buttonGroupItemMatches(previous, token, valueMode))
          const checked = Boolean(updated.checked ?? parseBooleanBindingValue(evaluated))
          const multiple = Boolean(resolvedCfg.multiple)
          let keys: string[]
          if (multiple) {
            keys = checked
              ? wasSelected
                ? oldKeys
                : [...oldKeys, key]
              : oldKeys.filter((token) => !buttonGroupItemMatches(previous, token, valueMode))
          } else {
            keys = checked ? [key] : oldKeys.filter((token) => !buttonGroupItemMatches(previous, token, valueMode))
          }
          nextSelected = keys.join(',')
          for (let i = 0; i < data.length; i++) {
            const item = i === index ? updated : data[i]!
            const itemKey = buttonGroupItemKey(item, valueMode)
            const itemChecked = keys.some((token) => buttonGroupItemMatches(item, token, valueMode))
            data[i] = { ...item, checked: itemChecked }
            if (itemKey === key) data[i] = { ...data[i]!, checked }
          }
          if (checked && multiple && !wasSelected) {
            data[index] = { ...updated, checked: true }
          }
        } else {
          data[index] = updated
        }
        const finalData = syncButtonGroupSelection(data, nextSelected, valueMode)
        draft = { ...(draft ?? next) }
        if (selectionTouched) draft.selectedOption = nextSelected
        draft.widgetConfig = {
          ...baseCfg,
          buttonGroupData: finalData,
          options: buttonGroupDataToOptions(finalData),
        } as Node2D['widgetConfig']
        continue
      }
    }
    if (node.type === 'select') {
      const prop = binding.property.trim()
      const baseNode = draft ?? next
      const currentData = normalizeSelectData(
        (baseNode.dropdownData ?? node.dropdownData ?? baseNode.options ?? node.options) as unknown,
        [],
      )
      if (/^(?:widgetConfig\.)?(?:dropdownData|options|dataModel|items)$/.test(prop)) {
        const model = parseSelectPayload(evaluated)
        if (model) {
          const existing = normalizeSelectData(baseNode.dropdownData ?? node.dropdownData ?? baseNode.options ?? node.options, [])
          const nextData = mergeSelectOptionIcons(model.data, existing)
          draft = { ...(draft ?? next) }
          if (model.selectedOption !== undefined) draft.selectedOption = model.selectedOption
          draft.dropdownData = nextData
          draft.options = selectDataToOptions(nextData)
        }
        continue
      }
      if (prop === 'selectedOption' || prop === 'widgetConfig.selectedOption' || prop === 'value' || prop === 'widgetConfig.value') {
        draft = { ...(draft ?? next) }
        draft.selectedOption = Array.isArray(evaluated)
          ? evaluated.map((v) => String(v)).join(',')
          : evaluated === null || evaluated === undefined
            ? ''
            : String(evaluated)
        continue
      }
      const itemMatch = /^(?:widgetConfig\.)?(?:dropdownData|options)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const fieldPath = (itemMatch[2] ?? '').trim()
        const data = currentData.map((item) => ({ ...item }))
        while (data.length <= index) {
          const n = data.length + 1
          data.push({ value: `选项${n}`, label: `选项${n}`, icon: '' })
        }
        const prev = data[index]!
        let nextOption: SelectOption = { ...prev }
        if (!fieldPath) {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const parsed = normalizeSelectData([evaluated], [])[0]
            if (parsed) nextOption = { ...prev, ...parsed }
          } else {
            const nextLabel = evaluated === null || evaluated === undefined ? '' : String(evaluated)
            nextOption = { ...prev, label: nextLabel, ...(prev.value === prev.label ? { value: nextLabel } : {}) }
          }
        } else if (fieldPath === 'label' || fieldPath === 'name' || fieldPath === 'title') {
          const nextLabel = evaluated === null || evaluated === undefined ? '' : String(evaluated)
          nextOption = { ...prev, label: nextLabel, ...(prev.value === prev.label ? { value: nextLabel } : {}) }
        } else if (fieldPath === 'value' || fieldPath === 'id') {
          nextOption = { ...prev, value: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
        }
        const nextData = data.map((item, i) => (i === index ? nextOption : item))
        const draftSelected =
          typeof draft.selectedOption === 'string'
            ? draft.selectedOption
            : typeof next.selectedOption === 'string'
              ? next.selectedOption
              : node.selectedOption ?? ''
        const wasSelected =
          selectItemMatchesValue(prev, draftSelected) || draftSelected === prev.value || draftSelected === prev.label
        draft = { ...(draft ?? next) }
        draft.dropdownData = nextData
        draft.options = selectDataToOptions(nextData)
        if (wasSelected && nextOption.value !== prev.value) draft.selectedOption = nextOption.value
        else if (wasSelected && draftSelected === prev.label && nextOption.value === prev.value && prev.value === prev.label) {
          draft.selectedOption = nextOption.value
        }
        continue
      }
    }
    if (node.type === 'multi-select' || node.type === 'tpl-select' || node.type === 'tpl-multi-select') {
      const prop = binding.property
      const normalizeOptions = node.type === 'tpl-select' ? normalizeTemplateSelectOptions : node.type === 'tpl-multi-select' ? normalizeTemplateMultiSelectOptions : normalizeMultiSelectOptions
      const draftNode = draft ?? { ...next }
      if (!draft) {
        draft = draftNode
        mutated = true
      }
      if (prop === 'options' || prop === 'dropdownData' || prop === 'widgetConfig.options' || prop === 'widgetConfig.dropdownData') {
        const raw = evaluated
        let selected: string | undefined
        const staticOptions = normalizeOptions(draft.dropdownData ?? draft.options ?? node.dropdownData ?? node.options)
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          const obj = raw as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown }
          const list = obj.options ?? obj.dropdownData
          if (list !== undefined) {
            const opts = mergeSelectLikeBoundOptions(list, normalizeOptions, staticOptions)
            if (opts.length > 0) {
              draft.dropdownData = opts
              draft.options = opts.map((o) => o.label)
              if (typeof obj.selectedOption === 'string') draft.selectedOption = obj.selectedOption
            }
            continue
          }
        }
        const opts = mergeSelectLikeBoundOptions(raw, normalizeOptions, staticOptions)
        if (opts.length > 0) {
          draft.dropdownData = opts
          draft.options = opts.map((o) => o.label)
          if (selected !== undefined) draft.selectedOption = selected
        }
        continue
      }
      if (prop === 'selectedOption' || prop === 'widgetConfig.selectedOption' || prop === 'value' || prop === 'widgetConfig.value') {
        if (Array.isArray(evaluated)) draft.selectedOption = evaluated.map(String).join(',')
        else draft.selectedOption = evaluated === undefined || evaluated === null ? '' : String(evaluated)
        continue
      }
      const optionMatch = /^(?:dropdownData|options)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (optionMatch) {
        const index = Number(optionMatch[1])
        const fieldPath = optionMatch[2] ?? ''
        const current = normalizeOptions(
          draft.dropdownData ?? node.dropdownData ?? draft.options ?? node.options,
        )
        while (current.length <= index) {
          const n = current.length + 1
          current.push({ label: `选项 ${n}`, value: `option_${n}` })
        }
        const prev = { ...current[index]! }
        const nextOpt = { ...prev }
        let payload: unknown = evaluated
        if (!fieldPath && typeof payload === 'string') {
          const trimmed = payload.trim()
          if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            try {
              payload = JSON.parse(trimmed) as unknown
            } catch {
              // treat as label string
            }
          }
        }
        if (!fieldPath) {
          if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
            const obj = payload as Record<string, unknown>
            const labelRaw = obj.label ?? obj.name ?? obj.title
            const valueRaw = obj.value ?? obj.id
            if (labelRaw !== undefined) nextOpt.label = labelRaw === null ? '' : String(labelRaw)
            if (valueRaw !== undefined) nextOpt.value = valueRaw === null ? '' : String(valueRaw)
          } else {
            const text = payload === undefined || payload === null ? '' : String(payload)
            nextOpt.label = text
            if (prev.value === prev.label || !prev.value) nextOpt.value = text
          }
        } else {
          const field = fieldPath.split('.').pop() ?? fieldPath
          const text = payload === undefined || payload === null ? '' : String(payload)
          if (field === 'label' || field === 'name' || field === 'title') nextOpt.label = text
          else if (field === 'value' || field === 'id') nextOpt.value = text
        }
        const nextOpts = current.map((o, i) => (i === index ? nextOpt : o))
        draft.dropdownData = nextOpts
        draft.options = nextOpts.map((o) => o.label)
        const rawSelected = typeof draft.selectedOption === 'string' ? draft.selectedOption : typeof node.selectedOption === 'string' ? node.selectedOption : ''
        const selectedTokens = rawSelected.split(',').map((t: string) => t.trim()).filter(Boolean)
        if (selectedTokens.some((token) => token === prev.value || token === prev.label)) {
          draft.selectedOption = selectedTokens
            .map((token) => (token === prev.value || token === prev.label ? nextOpt.value || nextOpt.label : token))
            .join(',')
        }
        continue
      }
    }
    if (node.type === 'area-select' && (binding.property === 'options' || binding.property === 'dropdownData')) {
      const baseNode = (draft ?? next) as Node2D
      const patched = applyAreaBoundPayload(baseNode, evaluated)
      draft = { ...(draft ?? next), dropdownData: patched.dropdownData ?? [], options: patched.options ?? [], ...(patched.selectedOption !== undefined ? { selectedOption: patched.selectedOption } : {}) }
      continue
    }
    if (node.type === 'area-select') {
      const optionMatch = /^(?:options|dropdownData)\[(\d+)\](?:\.(.+))?$/.exec(binding.property)
      if (optionMatch) {
        const index = Number(optionMatch[1])
        const fieldPath = optionMatch[2] ?? 'value'
        const current = normalizeAreaOptions(draft.dropdownData ?? node.dropdownData ?? draft.options ?? node.options ?? [])
        while (current.length <= index) {
          const n = current.length + 1
          current.push({ label: `分区${n}`, value: `area_${n}` })
        }
        const prev = current[index]!
        const nextOpt = { ...prev }
        if (optionMatch[2] && !['label', 'value', 'icon'].includes(optionMatch[2])) continue
        let optionPayload = evaluated
        if (!optionMatch[2] && typeof optionPayload === 'string') {
          const trimmedOption = optionPayload.trim()
          if (trimmedOption.startsWith('{') && trimmedOption.endsWith('}')) {
            try {
              optionPayload = JSON.parse(trimmedOption)
            } catch {
              // fall through to scalar handling
            }
          }
        }
        if (!optionMatch[2] && optionPayload && typeof optionPayload === 'object' && !Array.isArray(optionPayload)) {
          const obj = optionPayload as Record<string, unknown>
          const labelRaw = obj.label ?? obj.name ?? obj.title
          const valueRaw = obj.value ?? obj.id ?? labelRaw
          if (labelRaw !== undefined) nextOpt.label = String(labelRaw ?? '')
          if (valueRaw !== undefined) nextOpt.value = String(valueRaw ?? '')
          if (obj.icon !== undefined) nextOpt.icon = obj.icon === null || obj.icon === '' ? undefined : String(obj.icon)
        } else if (fieldPath === 'label') {
          nextOpt.label = evaluated === undefined || evaluated === null ? '' : String(evaluated)
        } else if (fieldPath === 'icon') {
          const icon = evaluated === undefined || evaluated === null ? '' : String(evaluated).trim()
          if (icon) nextOpt.icon = icon
          else delete nextOpt.icon
        } else {
          nextOpt.value = evaluated === undefined || evaluated === null ? '' : String(evaluated)
        }
        const nextOpts = current.map((o, i) => (i === index ? nextOpt : o))
        draft.dropdownData = nextOpts
        draft.options = nextOpts.map((o) => o.label)
        if (draft.selectedOption === prev.value && nextOpt.value !== prev.value) {
          draft.selectedOption = nextOpt.value
        }
        continue
      }
    }
    if (node.type === 'area-select' && binding.property === 'selectedOption') {
      draft.selectedOption = evaluated === undefined || evaluated === null ? '' : String(evaluated)
      continue
    }
    if (node.type === 'area-select' && binding.property === 'value') {
      draft.selectedOption = evaluated === undefined || evaluated === null ? '' : String(evaluated)
      continue
    }
    if (node.type === 'area-select') continue
    if (node.type === 'multi-slider') {
      const prop = binding.property.trim()
      if (prop === 'multiSliderData' || prop === 'widgetConfig.multiSliderData' || prop === 'items' || prop === 'dataModel') {
        const baseNode = draft ?? next
        const wc = (baseNode.widgetConfig ?? {}) as Record<string, unknown>
        const list = mergeMultiSliderBindingData(evaluated, resolveMultiSliderData(wc, baseNode.value))
        if (list.length > 0 || (Array.isArray(evaluated) && evaluated.length === 0)) {
          draft = { ...baseNode, widgetConfig: { ...wc, multiSliderData: list } as Node2D['widgetConfig'] }
        }
        continue
      }
      const multiMatch = /^(?:widgetConfig\.)?multiSliderData\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (multiMatch) {
        const idx = Number(multiMatch[1])
        const field = multiMatch[2]
        const baseNode = draft ?? next
        const wc = (baseNode.widgetConfig ?? {}) as Record<string, unknown>
        const baseList = resolveMultiSliderData(wc, baseNode.value)
        const list = baseList.map((item) => ({ ...item }))
        while (list.length <= idx) list.push({ value: 0 })
        const prev = { ...list[idx]! }
        if (!field) {
          let rawValue: unknown = evaluated
          if (typeof rawValue === 'string' && rawValue.trim().startsWith('{')) {
            try { rawValue = JSON.parse(rawValue) as unknown } catch { /* ignore */ }
          }
          const merged = mergeMultiSliderBindingData([rawValue], [prev])[0]
          if (merged) list[idx] = merged
        } else {
          const key = field.split('.').pop() ?? field
          if (key === 'value') {
            const n = Number(evaluated)
            if (Number.isFinite(n)) list[idx] = { ...prev, value: n }
          } else if (key === 'displayName' || key === 'name') {
            list[idx] = { ...prev, [key]: evaluated === undefined || evaluated === null ? '' : String(evaluated) }
          }
        }
        draft = { ...baseNode, widgetConfig: { ...wc, multiSliderData: list } as Node2D['widgetConfig'] }
        continue
      }
    }
    {
      const prop = binding.property.trim()
      const itemCfgMatch = /^(listConfig|treeConfig|iconGroupConfig)\.itemProps\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (itemCfgMatch) {
        const cfgKey = itemCfgMatch[1]!
        const idx = Number(itemCfgMatch[2])
        const field = itemCfgMatch[3]
        const baseNode = draft ?? next
        const wc = ((baseNode.widgetConfig ?? {}) as Record<string, any>)
        const cfg = { ...((wc[cfgKey] as Record<string, any>) ?? {}) }
        const list = Array.isArray(cfg.itemProps) ? [...cfg.itemProps] : []
        while (list.length <= idx) list.push({})
        const prev = { ...(list[idx] ?? {}) }
        const isDataListItemProp = node.type === 'data-list' && cfgKey === 'listConfig'
        const isTreeDataItemProp = node.type === 'data-tree' && cfgKey === 'treeConfig'
        const isIconGroupItemProp = node.type === 'icon-group' && cfgKey === 'iconGroupConfig'
        const listDataFieldKeys = isDataListItemProp
          ? new Set(['id', 'displayName', 'name', 'tag', 'toolTip', 'value'])
          : isIconGroupItemProp ? ICON_GROUP_ITEM_BINDING_DATA_KEYS : TREE_ITEM_BINDING_DATA_KEYS
        const isWhitelistedItemProp = isDataListItemProp || isTreeDataItemProp || isIconGroupItemProp
        if (isWhitelistedItemProp && field && !listDataFieldKeys.has(field.split('.').pop() ?? field)) continue
        if (!field) {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const rec = evaluated as Record<string, unknown>
            if (isWhitelistedItemProp) {
              for (const key of listDataFieldKeys) {
                if (rec[key] === undefined) continue
                prev[key] = key === 'value' ? rec[key] : rec[key] === null ? '' : String(rec[key])
              }
            } else {
              Object.assign(prev, rec)
            }
          } else {
            prev.displayName = evaluated === undefined || evaluated === null ? '' : String(evaluated)
          }
        } else {
          const key = field.split('.').pop() ?? field
          if (isWhitelistedItemProp) {
            if (key === 'level') prev[key] = Math.max(0, Math.floor(Number(evaluated) || 0))
            else prev[key] = key === 'value' ? evaluated : evaluated === undefined || evaluated === null ? '' : String(evaluated)
          } else if (key === 'visible' || key === 'disabled' || key === 'expand' || key === 'selected') prev[key] = parseBooleanBindingValue(evaluated)
          else prev[key] = evaluated === undefined || evaluated === null ? undefined : String(evaluated)
        }
        list[idx] = prev
        cfg.itemProps = list
        draft = { ...baseNode, widgetConfig: { ...wc, [cfgKey]: cfg } as Node2D['widgetConfig'] }
        continue
      }
      const tableCfgMatch: RegExpExecArray | null =
        node.type === 'tree-table'
          ? null
          : /^(tableConfig|treeTableConfig)\.(rows|columns)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (tableCfgMatch) {
        const cfgKey = tableCfgMatch[1]!
        const which = tableCfgMatch[2]!
        const idx = Number(tableCfgMatch[3])
        const field: string | undefined = tableCfgMatch[4]
        const baseNode = draft ?? next
        const wc = ((baseNode.widgetConfig ?? {}) as Record<string, any>)
        const cfg = { ...((wc[cfgKey] as Record<string, any>) ?? {}) }
        const list = Array.isArray(cfg[which]) ? [...cfg[which]] : []
        while (list.length <= idx) list.push(which === 'rows' ? { cells: [] } : {})
        const prev = { ...(list[idx] ?? {}) }
        if (which === 'columns') {
          if (!applyTableColumnBindingEntry(prev, evaluated, field)) continue
        } else if (!field) {
          applyTableRowBindingEntry(prev, evaluated)
        } else {
          if (!isTableRowFieldBindingAllowed(field)) continue
          const key = field.split('.').pop() ?? field
          if (key === 'cells' && Array.isArray(evaluated)) prev.cells = evaluated.map(String)
          else if (key === 'cells' && typeof evaluated === 'string') prev.cells = evaluated.split(',').map((v) => v.trim())
          else prev[key] = evaluated === undefined || evaluated === null ? undefined : evaluated
        }
        list[idx] = prev
        cfg[which] = list
        draft = { ...baseNode, widgetConfig: { ...wc, [cfgKey]: cfg } as Node2D['widgetConfig'] }
        continue
      }
    }
    if (node.type === 'pagination') {
      const prop = binding.property.trim()
      if (paginationCanonicalField(prop)) {
        const baseNode = (draft ?? next) as Node2D
        const patched = applyPaginationBoundPayload(baseNode, evaluated, prop)
        if (patched !== baseNode) draft = patched
        continue
      }
    }
    if (node.type === 'data-list') {
      const prop = binding.property.trim()
      if (prop === 'selectedOption' || prop === 'value') {
        const selectedText = Array.isArray(evaluated)
          ? evaluated.map((v) => String(v ?? '').trim()).filter(Boolean).join(',')
          : String(evaluated ?? '')
        draft = { ...(draft ?? next), selectedOption: selectedText }
        continue
      }
      if (prop === 'items' || prop === 'dataModel' || prop === 'widgetConfig.items') {
        const model = parseListBindingPayload(evaluated)
        if (model && model.items !== undefined) {
          const baseNode = (draft ?? next) as Node2D
          const wc = ((baseNode.widgetConfig ?? {}) as Record<string, unknown>)
          const tempNode = { ...baseNode, widgetConfig: wc } as Node2D
          const staticItems = getListItems(tempNode, false, 'zh-CN')
          const normalized = mergeListBindingItems(model.items, staticItems, 'zh-CN')
          const stored = listItemsToStorage(normalized)
          const rawCfg = wc.listConfig && typeof wc.listConfig === 'object' && !Array.isArray(wc.listConfig)
            ? { ...(wc.listConfig as Record<string, unknown>) }
            : {}
          draft = {
            ...baseNode,
            ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
            widgetConfig: {
              ...wc,
              items: stored.items,
              listConfig: { ...rawCfg, itemProps: stored.itemProps },
            } as Node2D['widgetConfig'],
          }
        }
        continue
      }
      const match = /^(?:widgetConfig\.)?items\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (match) {
        const idx = Number(match[1])
        const field = match[2]
        const wc = ((draft ?? next).widgetConfig ?? {}) as Record<string, unknown>
        const tempNode = { ...(draft ?? next), widgetConfig: wc } as Node2D
        const items = [...getListItems(tempNode, false, 'zh-CN')]
        while (items.length <= idx) {
          const n = items.length + 1
          const label = `条目${n}`
          items.push(normalizeListItem(label, label))
        }
        const current = items[idx]!
        let nextItem = { ...current }
        if (!field) {
          const merged = mergeListBindingItems(
            [evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated) ? evaluated : evaluated],
            [current],
            'zh-CN',
          )[0]
          if (merged) nextItem = merged
        } else if (field === 'value') {
          nextItem = { ...current, value: evaluated }
        } else if (field === 'id' || field === 'displayName' || field === 'name' || field === 'tag' || field === 'toolTip') {
          nextItem = { ...current, [field]: evaluated === undefined || evaluated === null ? '' : String(evaluated) } as typeof current
        } else {
          continue
        }
        items[idx] = nextItem
        const stored = listItemsToStorage(items)
        const rawCfg = wc.listConfig && typeof wc.listConfig === 'object' && !Array.isArray(wc.listConfig)
          ? { ...(wc.listConfig as Record<string, unknown>) }
          : {}
        draft = {
          ...(draft ?? next),
          widgetConfig: {
            ...wc,
            items: stored.items,
            listConfig: { ...rawCfg, itemProps: stored.itemProps },
          } as Node2D['widgetConfig'],
        }
        continue
      }
    }
    if (node.type === 'data-tree') {
      const prop = binding.property.trim()
      if (prop === 'selectedOption' || prop === 'value') {
        const selectedText = Array.isArray(evaluated)
          ? evaluated.map((v) => String(v ?? '').trim()).filter(Boolean).join(',')
          : String(evaluated ?? '')
        draft = { ...(draft ?? next), selectedOption: selectedText }
        continue
      }
      if (prop === 'items' || prop === 'dataModel' || prop === 'widgetConfig.items') {
        const model = parseTreeBindingPayload(evaluated)
        if (model && model.items !== undefined) {
          const baseNode = (draft ?? next) as Node2D
          const staticItems = getTreeItems(baseNode, 'zh-CN')
          const normalized = mergeTreeBindingItems(model.items, staticItems, 'zh-CN')
          const stored = treeItemsToStorage(normalized)
          const wc = (baseNode.widgetConfig ?? {}) as Record<string, unknown>
          const rawCfg = wc.treeConfig && typeof wc.treeConfig === 'object' && !Array.isArray(wc.treeConfig)
            ? { ...(wc.treeConfig as Record<string, unknown>) }
            : {}
          draft = {
            ...baseNode,
            ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
            widgetConfig: {
              ...wc,
              items: stored.items,
              treeConfig: { ...rawCfg, itemProps: stored.itemProps },
            } as Node2D['widgetConfig'],
          }
        }
        continue
      }
      const match = /^(?:widgetConfig\.)?items\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (match) {
        const idx = Number(match[1])
        const field = match[2]
        const wc = ((draft ?? next).widgetConfig ?? {}) as Record<string, unknown>
        const tempNode = { ...(draft ?? next), widgetConfig: wc } as Node2D
        const items = [...getTreeItems(tempNode, 'zh-CN')]
        while (items.length <= idx) {
          const n = items.length + 1
          const label = `节点${n}`
          items.push({ ...normalizeListItem(label, label), level: 0, parent: undefined, loading: false })
        }
        const current = items[idx]!
        let nextItem = { ...current }
        if (!field) {
          const mergedSubtree = mergeTreeBindingItems([evaluated], [current], 'zh-CN')
          const rec = evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)
            ? evaluated as Record<string, unknown>
            : null
          if (rec && Array.isArray(rec.children) && mergedSubtree.length > 0) {
            const baseLevel = Math.max(0, Number(current.level) || 0)
            const rootParent = current.parent
            const adjusted = mergedSubtree.map((node, nodeIdx) => ({
              ...node,
              level: baseLevel + (Number(node.level) || 0),
              ...(nodeIdx === 0 && rootParent ? { parent: rootParent } : {}),
            }))
            const descendantIndices = getTreeItemDescendants(items, idx)
            const nextItems = [
              ...items.slice(0, idx),
              ...adjusted,
              ...items.slice(idx + 1 + descendantIndices.length),
            ]
            const storedSubtree = treeItemsToStorage(nextItems)
            const rawSubtreeCfg = wc.treeConfig && typeof wc.treeConfig === 'object' && !Array.isArray(wc.treeConfig)
              ? { ...(wc.treeConfig as Record<string, unknown>) }
              : {}
            draft = {
              ...(draft ?? next),
              widgetConfig: {
                ...wc,
                items: storedSubtree.items,
                treeConfig: { ...rawSubtreeCfg, itemProps: storedSubtree.itemProps },
              } as Node2D['widgetConfig'],
            }
            continue
          }
          if (mergedSubtree[0]) nextItem = mergedSubtree[0]
        } else if (TREE_ITEM_BINDING_DATA_KEYS.has(field)) {
          if (field === 'value') nextItem = { ...current, value: evaluated }
          else if (field === 'level') nextItem = { ...current, level: Math.max(0, Math.floor(Number(evaluated) || 0)) }
          else if (field === 'label' || field === 'title') {
            const text = evaluated === undefined || evaluated === null ? '' : String(evaluated)
            nextItem = { ...current, displayName: text, ...(current.name === current.displayName ? { name: text } : {}), ...(current.tag === current.name ? { tag: text } : {}) }
          } else {
            nextItem = { ...current, [field]: evaluated === undefined || evaluated === null ? '' : String(evaluated) }
          }
        } else {
          continue
        }
        items[idx] = nextItem as typeof current
        const stored = treeItemsToStorage(items)
        const rawCfg = wc.treeConfig && typeof wc.treeConfig === 'object' && !Array.isArray(wc.treeConfig)
          ? { ...(wc.treeConfig as Record<string, unknown>) }
          : {}
        draft = {
          ...(draft ?? next),
          widgetConfig: {
            ...wc,
            items: stored.items,
            treeConfig: { ...rawCfg, itemProps: stored.itemProps },
          } as Node2D['widgetConfig'],
        }
        continue
      }
    }
    if (node.type === 'icon-group') {
      const prop = binding.property.trim()
      if (prop === 'items' || prop === 'dataModel' || prop === 'widgetConfig.items') {
        const model = parseIconGroupBindingPayload(evaluated)
        if (model && model.items !== undefined) {
          const baseNode = (draft ?? next) as Node2D
          const wc = ((baseNode.widgetConfig ?? {}) as Record<string, unknown>)
          const rawCfg = wc.iconGroupConfig && typeof wc.iconGroupConfig === 'object' && !Array.isArray(wc.iconGroupConfig)
            ? { ...(wc.iconGroupConfig as Record<string, unknown>) }
            : {}
          const merged = mergeIconGroupBindingItems(model.items, getIconGroupItemData(baseNode))
          draft = {
            ...baseNode,
            ...(model.selectedOption !== undefined ? { selectedOption: model.selectedOption } : {}),
            widgetConfig: {
              ...wc,
              items: merged.items,
              iconGroupConfig: { ...rawCfg, itemProps: merged.itemProps },
            } as Node2D['widgetConfig'],
          }
        }
        continue
      }
      if (prop === 'iconGroupConfig.itemProps' || prop === 'widgetConfig.iconGroupConfig.itemProps') {
        if (Array.isArray(evaluated)) {
          const baseNode = (draft ?? next) as Node2D
          const wc = ((baseNode.widgetConfig ?? {}) as Record<string, unknown>)
          const rawCfg = wc.iconGroupConfig && typeof wc.iconGroupConfig === 'object' && !Array.isArray(wc.iconGroupConfig)
            ? { ...(wc.iconGroupConfig as Record<string, unknown>) }
            : {}
          const merged = mergeIconGroupBindingItems(evaluated, getIconGroupItemData(baseNode))
          draft = {
            ...baseNode,
            widgetConfig: {
              ...wc,
              items: merged.items,
              iconGroupConfig: { ...rawCfg, itemProps: merged.itemProps },
            } as Node2D['widgetConfig'],
          }
        }
        continue
      }
      const match = /^(?:widgetConfig\.)?items\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (match) {
        const idx = Number(match[1])
        const field = match[2]
        const baseNode = (draft ?? next) as Node2D
        const wc = ((baseNode.widgetConfig ?? {}) as Record<string, unknown>)
        const rawCfg = wc.iconGroupConfig && typeof wc.iconGroupConfig === 'object' && !Array.isArray(wc.iconGroupConfig)
          ? { ...(wc.iconGroupConfig as Record<string, unknown>) }
          : {}
        const rawItems = Array.isArray(wc.items) ? [...wc.items] : getIconGroupItemData(baseNode).map((entry) => entry.name)
        while (rawItems.length <= idx) rawItems.push(`icon${rawItems.length + 1}`)
        const staticItems = getIconGroupItemData(baseNode)
        const rawProps = Array.isArray(rawCfg.itemProps) ? [...(rawCfg.itemProps as Record<string, unknown>[])] : []
        while (rawProps.length <= idx) rawProps.push({})
        if (!field) {
          const current = staticItems[idx]
          const template = staticItems[0]
          const fallbackItem = {
            index: idx,
            key: `icon${idx + 1}:${idx}`,
            name: `icon${idx + 1}`,
            displayName: `icon${idx + 1}`,
            tag: '',
            icon: '',
            visible: true,
            disabled: false,
            selected: false,
            selectable: true,
            draggable: false,
            droppable: false,
            prop: template
              ? {
                  iconStyle: template.prop?.iconStyle,
                  hoverStyle: template.prop?.hoverStyle,
                  selectStyle: template.prop?.selectStyle,
                  disabledStyle: template.prop?.disabledStyle,
                }
              : {},
            iconStyle: {},
            hoverStyle: {},
            selectStyle: {},
            disabledStyle: {},
          } as unknown as ReturnType<typeof getIconGroupItemData>[number]
          const merged = mergeIconGroupBindingItems([evaluated], [current ?? fallbackItem])
          if (merged.items[0] !== undefined) rawItems[idx] = merged.items[0]
          rawProps[idx] = merged.itemProps[0] ?? rawProps[idx] ?? {}
        } else if (ICON_GROUP_ITEM_BINDING_DATA_KEYS.has(field)) {
          const current = staticItems[idx]
          const propRecord: Record<string, unknown> = { ...(rawProps[idx] ?? {}) }
          if (current) {
            if (propRecord.displayName === undefined && current.displayName && current.displayName !== current.name) propRecord.displayName = current.displayName
            if (propRecord.tag === undefined && current.tag) propRecord.tag = current.tag
            if (propRecord.icon === undefined && current.icon) propRecord.icon = current.icon
          }
          if (field === 'name') {
            rawItems[idx] = evaluated === undefined || evaluated === null ? '' : String(evaluated)
          } else if (field === 'displayName' || field === 'label' || field === 'title') {
            propRecord.displayName = evaluated === undefined || evaluated === null ? '' : String(evaluated)
          } else if (field === 'value') {
            propRecord.value = evaluated
          } else {
            propRecord[field] = evaluated === undefined || evaluated === null ? '' : String(evaluated)
          }
          rawProps[idx] = propRecord
        } else {
          continue
        }
        draft = {
          ...baseNode,
          widgetConfig: {
            ...wc,
            items: rawItems,
            iconGroupConfig: { ...rawCfg, itemProps: rawProps },
          } as Node2D['widgetConfig'],
        }
        continue
      }
    }
    if (node.type === 'tree-table') {
      const prop = binding.property.trim()
      const baseNode = draft ?? next
      const wc = ((baseNode.widgetConfig ?? {}) as Record<string, any>)
      const cfg = { ...((wc.treeTableConfig as Record<string, any>) ?? {}) }
      const rawNode = { ...baseNode, widgetConfig: { ...wc, treeTableConfig: cfg } } as Node2D
      const resolvedCfg = resolveTableConfig({ ...wc, treeTableConfig: cfg }, true)
      const currentColumns = normalizeTreeTableColumns(rawNode, resolvedCfg, 'zh-CN')
      const columnPropMatch = /^(?:treeTableConfig\.|widgetConfig\.)?(?:columnModel|columns|tableColumns)((?:\[\d+\](?:\.children\[\d+\])*))(?:\\.(.+))?$/.exec(prop)
      if (columnPropMatch) {
        const pathText = columnPropMatch[1] ?? ''
        const path = Array.from(pathText.matchAll(/\[(\d+)\]/g)).map((m) => Number(m[1]))
        const field = columnPropMatch[2]
        const existingCols = Array.isArray(cfg.columns) ? cfg.columns as unknown[] : []
        const nested = existingCols.some((entry) => entry && typeof entry === 'object' && Array.isArray((entry as any).children) && (entry as any).children.length > 0)
        const tree: any[] = existingCols.length > 0 && nested
          ? JSON.parse(JSON.stringify(existingCols))
          : buildNestedTableColumns(currentColumns.length ? currentColumns : [])
        const getAt = (nodes: any[], indices: number[]): any => indices.reduce((list: any[] | null, idx, depth) => {
          if (!Array.isArray(list)) return null
          while (list.length <= idx) {
            const n = list.length + 1
            list.push({ name: `col_${n}`, displayName: `列${n}` })
          }
          if (depth === indices.length - 1) return list[idx]
          const node = list[idx]
          if (!node || typeof node !== 'object') return null
          if (!Array.isArray(node.children)) node.children = []
          return node.children
        }, nodes)
        const target = getAt(tree, path)
        if (target && typeof target === 'object') {
          if (!applyTableColumnBindingEntry(target as Record<string, unknown>, evaluated, field)) continue
        }
        cfg.columns = tree
        const legacyCols = flattenTableColumns(tree).map((c: any) => c.group ? `${c.group}/${c.displayName ?? c.name ?? ''}` : String(c.displayName ?? c.name ?? ''))
        draft = { ...baseNode, tableColumns: legacyCols, widgetConfig: { ...wc, treeTableConfig: cfg } as Node2D['widgetConfig'] }
        continue
      }
      if (prop === 'tableColumns' || prop === 'columns' || prop === 'columnModel' || prop === 'treeTableConfig.columns' || prop === 'treeTableConfig.columnModel' || prop === 'treeTableConfig.tableColumns' || prop === 'widgetConfig.columnModel' || prop === 'widgetConfig.tableColumns') {
        let rawCols: unknown[] | null = null
        if (Array.isArray(evaluated)) rawCols = evaluated
        else if (evaluated && typeof evaluated === 'object') {
          const rec = evaluated as Record<string, unknown>
          if (Array.isArray(rec.columns)) rawCols = rec.columns
          else if (Array.isArray(rec.columnModel)) rawCols = rec.columnModel
          else if (Array.isArray(rec.data)) rawCols = rec.data
        }
        if (rawCols) {
          const staticCols = Array.isArray(cfg.columns) && cfg.columns.length > 0 ? cfg.columns as unknown[] : currentColumns
          const mergedCols = mergeTableBindingColumns(rawCols, staticCols)
          const cfgWithCols = { ...resolvedCfg, columns: mergedCols as any } as any
          const normalized = normalizeTreeTableColumns({ ...rawNode, widgetConfig: { ...wc, treeTableConfig: { ...cfg, columns: mergedCols } } as Node2D['widgetConfig'] }, cfgWithCols, 'zh-CN')
          cfg.columns = buildNestedTableColumns(normalized)
          const legacyCols = normalized.map((c: any) => c.group ? `${c.group}/${c.displayName}` : String(c.displayName))
          draft = { ...baseNode, tableColumns: legacyCols, widgetConfig: { ...wc, treeTableConfig: cfg } as Node2D['widgetConfig'] }
        }
        continue
      }
      if (prop === 'rows' || prop === 'dataModel' || prop === 'treeTableConfig.rows' || prop === 'treeTableConfig.dataModel' || prop === 'widgetConfig.dataModel') {
        let rawRows: unknown[] | null = null
        if (Array.isArray(evaluated)) rawRows = evaluated
        else if (evaluated && typeof evaluated === 'object') {
          const rec = evaluated as Record<string, unknown>
          if (Array.isArray(rec.rows)) rawRows = rec.rows
          else if (Array.isArray(rec.dataModel)) rawRows = rec.dataModel
          else if (Array.isArray(rec.data)) rawRows = rec.data
        }
        if (rawRows) {
          const layout = resolveTreeTableLayout(rawNode, { locale: 'zh-CN' })
          cfg.rows = mergeTableBindingRows(rawRows, currentColumns, layout.rows, 'zh-CN', true)
          draft = { ...baseNode, widgetConfig: { ...wc, treeTableConfig: cfg } as Node2D['widgetConfig'] }
        }
        continue
      }
      const rowPropMatch = /^(?:treeTableConfig\.|widgetConfig\.)?(?:dataModel|rows)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (rowPropMatch) {
        const idx = Number(rowPropMatch[1])
        const fieldPath = rowPropMatch[2] ?? ''
        const list = Array.isArray(cfg.rows) ? cfg.rows.map((r: any) => ({ ...(r ?? {}) })) : []
        while (list.length <= idx) list.push({ cells: [] })
        let target: Record<string, any> = list[idx]
        if (fieldPath && !isTableRowFieldBindingAllowed(fieldPath)) continue
        if (fieldPath) {
          const segments = fieldPath.split('.').filter(Boolean)
          let cursor: any = target
          for (let i = 0; i < segments.length; i += 1) {
            const seg = segments[i]!
            const isLast = i === segments.length - 1
            const arrMatch = /^([a-zA-Z_$][\w$]*)\[(\d+)\]$/.exec(seg)
            if (arrMatch) {
              const key = arrMatch[1]!
              const arrIdx = Number(arrMatch[2])
              const nextSeg = segments[i + 1]
              const wantsArray = nextSeg === undefined && key === 'cells'
              if (!Array.isArray(cursor[key])) cursor[key] = wantsArray ? [] : key === 'cells' ? [] : []
              while (cursor[key].length <= arrIdx) cursor[key].push(key === 'children' ? { cells: [] } : '')
              if (isLast) {
                if (key === 'cells') cursor[key][arrIdx] = evaluated === undefined || evaluated === null ? '' : String(evaluated)
                else if (key === 'children') {
                  if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) cursor[key][arrIdx] = evaluated
                  else cursor[key][arrIdx] = { displayName: String(evaluated ?? ''), cells: [String(evaluated ?? '')] }
                } else cursor[key][arrIdx] = evaluated
              } else {
                if (!cursor[key][arrIdx] || typeof cursor[key][arrIdx] !== 'object') cursor[key][arrIdx] = key === 'children' ? { cells: [] } : {}
                cursor = cursor[key][arrIdx]
              }
            } else if (isLast) {
              if (['visible', 'disabled', 'expand', 'lazy', 'checked'].includes(seg)) cursor[seg] = parseBooleanBindingValue(evaluated)
              else if (seg === 'level') cursor[seg] = Math.max(0, Math.floor(Number(evaluated) || 0))
              else if (seg === 'cells' || seg === 'children') cursor[seg] = evaluated
              else cursor[seg] = evaluated === undefined || evaluated === null ? undefined : evaluated
            } else {
              if (!cursor[seg] || typeof cursor[seg] !== 'object') cursor[seg] = {}
              cursor = cursor[seg]
            }
          }
        } else {
          applyTableRowBindingEntry(target, evaluated)
        }
        list[idx] = target
        cfg.rows = list
        draft = { ...baseNode, widgetConfig: { ...wc, treeTableConfig: cfg } as Node2D['widgetConfig'] }
        continue
      }
      if (prop === 'selectedOption' || prop === 'value') {
        const nextSelected = Array.isArray(evaluated)
          ? evaluated.map((v) => String(v ?? '').trim()).filter(Boolean).join(',')
          : String(evaluated ?? '')
        draft = { ...baseNode, selectedOption: nextSelected }
        continue
      }
    }
    if (node.type === 'table') {
      const prop = binding.property.trim()
      const baseNode = draft ?? next
      const wc = ((baseNode.widgetConfig ?? {}) as Record<string, any>)
      const cfg = { ...((wc.tableConfig as Record<string, any>) ?? {}) }
      const rawNode = { ...baseNode, widgetConfig: { ...wc, tableConfig: cfg } } as Node2D
      const resolvedCfg = resolveTableConfig({ ...wc, tableConfig: cfg }, false)
      const currentColumns = normalizeTreeTableColumns(rawNode, resolvedCfg, 'zh-CN')
      if (prop === 'tableColumns' || prop === 'columns' || prop === 'columnModel' || prop === 'tableConfig.columns' || prop === 'tableConfig.columnModel' || prop === 'tableConfig.tableColumns' || prop === 'widgetConfig.columnModel' || prop === 'widgetConfig.tableColumns') {
        let rawCols: unknown[] | null = null
        if (Array.isArray(evaluated)) rawCols = evaluated
        else if (evaluated && typeof evaluated === 'object') {
          const rec = evaluated as Record<string, unknown>
          if (Array.isArray(rec.columns)) rawCols = rec.columns
          else if (Array.isArray(rec.columnModel)) rawCols = rec.columnModel
          else if (Array.isArray(rec.data)) rawCols = rec.data
        }
        if (rawCols) {
          const staticCols = Array.isArray(cfg.columns) && cfg.columns.length > 0 ? cfg.columns as unknown[] : currentColumns
          const mergedCols = mergeTableBindingColumns(rawCols, staticCols)
          const tempNode = { ...rawNode, widgetConfig: { ...wc, tableConfig: { ...cfg, columns: mergedCols } } as Node2D['widgetConfig'] }
          const normalized = normalizeTreeTableColumns(tempNode, { ...resolvedCfg, columns: mergedCols as any } as any, 'zh-CN')
          cfg.columns = buildNestedTableColumns(normalized)
          const legacyCols = normalized.map((c) => c.group ? `${c.group}/${c.displayName}` : String(c.displayName))
          draft = { ...baseNode, tableColumns: legacyCols, widgetConfig: { ...wc, tableConfig: cfg } as Node2D['widgetConfig'] }
        }
        continue
      }
      if (prop === 'rows' || prop === 'dataModel' || prop === 'tableConfig.rows' || prop === 'tableConfig.dataModel' || prop === 'widgetConfig.dataModel') {
        let rawRows: unknown[] | null = null
        if (Array.isArray(evaluated)) rawRows = evaluated
        else if (evaluated && typeof evaluated === 'object') {
          const rec = evaluated as Record<string, unknown>
          if (Array.isArray(rec.rows)) rawRows = rec.rows
          else if (Array.isArray(rec.dataModel)) rawRows = rec.dataModel
          else if (Array.isArray(rec.data)) rawRows = rec.data
        }
        if (rawRows) {
          const layout = resolveTreeTableLayout(toTableCompatNode(rawNode, 'zh-CN'), { locale: 'zh-CN' })
          cfg.rows = mergeTableBindingRows(rawRows, currentColumns, layout.rows, 'zh-CN', false)
          draft = { ...baseNode, widgetConfig: { ...wc, tableConfig: cfg } as Node2D['widgetConfig'] }
        }
        continue
      }
      const columnPropMatch = /^(?:tableConfig\.|widgetConfig\.)?(?:columnModel|columns|tableColumns)((?:\[\d+\](?:\.children\[\d+\])*))(?:\.(.+))?$/.exec(prop)
      if (columnPropMatch) {
        const pathText = columnPropMatch[1] ?? ''
        const path = Array.from(pathText.matchAll(/\[(\d+)\]/g)).map((m) => Number(m[1]))
        const field = columnPropMatch[2]
        const existingCols = Array.isArray(cfg.columns) ? cfg.columns as unknown[] : []
        const nested = existingCols.some((entry) => entry && typeof entry === 'object' && Array.isArray((entry as any).children) && (entry as any).children.length > 0)
        const tree: any[] = existingCols.length > 0 && nested
          ? JSON.parse(JSON.stringify(existingCols))
          : buildNestedTableColumns(currentColumns.length ? currentColumns : [])
        const getAt = (nodes: any[], indices: number[]): any => indices.reduce((list: any[] | null, idx, depth) => {
          if (!Array.isArray(list)) return null
          while (list.length <= idx) {
            const n = list.length + 1
            list.push({ name: `col_${n}`, displayName: `列${n}` })
          }
          if (depth === indices.length - 1) return list[idx]
          const node = list[idx]
          if (!node || typeof node !== 'object') return null
          if (!Array.isArray(node.children)) node.children = []
          return node.children
        }, nodes)
        const target = getAt(tree, path)
        if (target && typeof target === 'object') {
          if (!applyTableColumnBindingEntry(target as Record<string, unknown>, evaluated, field)) continue
        }
        cfg.columns = tree
        const legacyCols = flattenTableColumns(tree).map((c: any) => c.group ? `${c.group}/${c.displayName ?? c.name ?? ''}` : String(c.displayName ?? c.name ?? ''))
        draft = { ...baseNode, tableColumns: legacyCols, widgetConfig: { ...wc, tableConfig: cfg } as Node2D['widgetConfig'] }
        continue
      }
      const rowPropMatch = /^(?:tableConfig\.|widgetConfig\.)?(?:rows|dataModel)\[(\d+)\](?:\.(.+))?$/.exec(prop)
      if (rowPropMatch) {
        const idx = Number(rowPropMatch[1])
        const fieldPath = rowPropMatch[2] ?? ''
        const list = Array.isArray(cfg.rows) ? cfg.rows.map((r: any) => ({ ...(r ?? {}) })) : []
        while (list.length <= idx) list.push({ cells: currentColumns.map(() => '') })
        const target = { ...(list[idx] ?? {}) }
        if (fieldPath && !isTableRowFieldBindingAllowed(fieldPath)) continue
        if (!fieldPath) {
          applyTableRowBindingEntry(target, evaluated)
          if (!Array.isArray(target.cells) || target.cells.length === 0) target.cells = currentColumns.map(() => '')
          else if (target.cells.length < currentColumns.length) {
            target.cells = currentColumns.map((_, ci) => target.cells?.[ci] ?? '')
          }
        } else {
          const segments = fieldPath.split('.').filter(Boolean)
          let cursor: any = target
          for (let i = 0; i < segments.length; i += 1) {
            const seg = segments[i]!
            const isLast = i === segments.length - 1
            const cellMatch = /^cells\[(\d+)\]$/.exec(seg)
            if (cellMatch) {
              const ci = Number(cellMatch[1])
              if (!Array.isArray(cursor.cells)) cursor.cells = []
              while (cursor.cells.length <= ci) cursor.cells.push('')
              if (isLast) cursor.cells[ci] = evaluated === undefined || evaluated === null ? '' : String(evaluated)
              continue
            }
            if (isLast) {
              if (['visible', 'disabled'].includes(seg)) cursor[seg] = parseBooleanBindingValue(evaluated)
              else if (seg === 'cells' && Array.isArray(evaluated)) cursor[seg] = evaluated.map(String)
              else cursor[seg] = evaluated
            } else {
              if (!cursor[seg] || typeof cursor[seg] !== 'object') cursor[seg] = {}
              cursor = cursor[seg]
            }
          }
        }
        list[idx] = target
        cfg.rows = list
        draft = { ...baseNode, widgetConfig: { ...wc, tableConfig: cfg } as Node2D['widgetConfig'] }
        continue
      }
      if (prop === 'selectedOption' || prop === 'value') {
        const nextSelected = Array.isArray(evaluated)
          ? evaluated.map((v) => String(v ?? '').trim()).filter(Boolean).join(',')
          : String(evaluated ?? '')
        draft = { ...baseNode, selectedOption: nextSelected }
        continue
      }
    }
    if (node.type === 'form-box') {
      const prop = binding.property.trim().replace(/^widgetConfig\./, '').replace(/^formBoxConfig\./, '')
      if (prop === 'value') {
        const baseNode = draft ?? next
        const wc = ((baseNode.widgetConfig ?? {}) as Record<string, unknown>)
        const rawCfg = wc.formBoxConfig && typeof wc.formBoxConfig === 'object' && !Array.isArray(wc.formBoxConfig)
          ? { ...(wc.formBoxConfig as Record<string, unknown>) }
          : {}
        const nextValue = evaluated === undefined || evaluated === null ? '' : typeof evaluated === 'string' ? evaluated : JSON.stringify(evaluated)
        draft = {
          ...baseNode,
          widgetConfig: { ...wc, formBoxConfig: { ...rawCfg, value: nextValue } } as Node2D['widgetConfig'],
        }
        continue
      }
    }
    if (node.type === 'form-input') {
      const prop = binding.property.trim().replace(/^widgetConfig\./, '').replace(/^formInputConfig\./, '')
      if (prop === 'value') {
        const baseNode = draft ?? next
        const wc = ((baseNode.widgetConfig ?? {}) as Record<string, unknown>)
        const rawCfg = wc.formInputConfig && typeof wc.formInputConfig === 'object' && !Array.isArray(wc.formInputConfig)
          ? { ...(wc.formInputConfig as Record<string, unknown>) }
          : {}
        const nextValue = evaluated === undefined || evaluated === null ? '' : typeof evaluated === 'string' ? evaluated : String(evaluated)
        draft = {
          ...baseNode,
          widgetConfig: { ...wc, formInputConfig: { ...rawCfg, value: nextValue } } as Node2D['widgetConfig'],
        }
        continue
      }
    }
    if (node.type === 'slider' || node.type === 'arc-slider' || node.type === 'range-slider' || node.type === 'multi-slider' || node.type === 'arc-range-slider') {
      const prop = binding.property.trim()
      const n = Number(evaluated)
      if (!Number.isFinite(n)) continue
      if (prop === 'rangeMin' || prop === 'widgetConfig.rangeMin' || prop === 'start') {
        const prev = (draft ?? next).widgetConfig ?? {}
        draft = { ...(draft ?? next), widgetConfig: { ...prev, rangeMin: n } as Node2D['widgetConfig'] }
        continue
      }
      if (prop === 'rangeMax' || prop === 'widgetConfig.rangeMax' || prop === 'end') {
        const prev = (draft ?? next).widgetConfig ?? {}
        draft = { ...(draft ?? next), widgetConfig: { ...prev, rangeMax: n } as Node2D['widgetConfig'] }
        continue
      }
      const target =
        prop === 'min' || prop === 'minValue' || prop === 'valueMin'
          ? 'minValue'
          : prop === 'max' || prop === 'maxValue' || prop === 'valueMax'
            ? 'maxValue'
            : prop === 'value' || prop === 'current'
              ? 'value'
              : ''
      if (target) {
        draft = { ...(draft ?? next) }
        draft[target] = n
        continue
      }
    }
    if (binding.property.startsWith('widgetConfig.')) {
      const subKey = binding.property.slice('widgetConfig.'.length)
      if (/Style|Color|Background|Border|Padding|Gap|Offset|Width|Height|Font|Shadow|Corner|Radius|Opacity|Cursor|Theme|Visible|Selectable/.test(subKey) || ['fill', 'stroke', 'strokeWidth', 'cornerRadius', 'fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'textColor', 'textAlign', 'lineHeight', 'disabled', 'visible', 'selectable', 'cursor', 'opacity'].includes(subKey)) continue
      const prevCfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
      const value =
        node.type === 'collapse-panel' && subKey === 'dataModel'
          ? mergeCollapseBindingData(evaluated, node.type === 'collapse-panel' ? ((node.widgetConfig?.dataModel as any) ?? (node.widgetConfig?.items as any) ?? []) : [])
          : subKey === 'activeWeather'
            ? (normalizeWeatherKey(evaluated) ?? evaluated)
            : evaluated
      draft.widgetConfig = { ...prevCfg, [subKey]: value }
    } else if (binding.property.startsWith('chartConfig.')) {
      const subKey = binding.property.slice('chartConfig.'.length)
      const prevCfg = (draft.chartConfig as Record<string, unknown> | undefined) ?? {}
      draft.chartConfig = { ...prevCfg, [subKey]: evaluated }
    } else {
      const isDateValue: boolean = binding.property === 'value' && node.type === 'date-picker'
      const isColorValue: boolean = binding.property === 'value' && node.type === 'color-picker'
      const isTextValue: boolean =
        binding.property === 'value' &&
        (node.type === 'text' ||
          node.type === 'text-box' ||
          node.type === 'textarea' ||
          node.type === 'input' ||
          node.type === 'input-password' ||
          isDateValue)
      const targetKey = isColorValue ? 'stroke' : isTextValue ? 'text' : binding.property
      if (!isTextValue && !isColorValue && (/Style|Color|Background|Border|Padding|Gap|Offset|Width|Height|Font|Shadow|Corner|Radius|Opacity|Cursor|Theme|Visible|Selectable/.test(targetKey) || ['fill', 'stroke', 'strokeWidth', 'cornerRadius', 'fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'lineHeight', 'disabled', 'visible', 'selectable', 'cursor', 'opacity'].includes(targetKey))) continue
      const textRaw = isTextValue && evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)
        ? (evaluated as Record<string, unknown>).value ?? (evaluated as Record<string, unknown>).text ?? (evaluated as Record<string, unknown>).label
        : evaluated
      const coerced = isTextValue
        ? textRaw === null || textRaw === undefined
          ? undefined
          : typeof textRaw === 'string'
            ? textRaw
            : String(textRaw)
        : isColorValue || targetKey === 'state'
          ? evaluated === null || evaluated === undefined
            ? undefined
            : typeof evaluated === 'string'
              ? evaluated
              : String(evaluated)
          : coerceNodeProperty(targetKey, evaluated)
      if (coerced !== undefined) {
        if (node.type === 'collapse-panel' && (targetKey === 'dataModel' || targetKey === 'items')) {
          const prevCfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
          draft.widgetConfig = {
            ...prevCfg,
            dataModel: mergeCollapseBindingData(evaluated, node.type === 'collapse-panel' ? ((node.widgetConfig?.dataModel as any) ?? (node.widgetConfig?.items as any) ?? []) : []),
          }
        } else {
          draft[targetKey] = coerced
        }
      }
    }
  }

  return mutated && draft ? (draft as unknown as Node2D) : next
}

/**
 * 解析 2D 节点上的属性绑定（`node.bindings` 与 `node.chartData.sourceMode === 'property'`），
 * 返回用于画布实时渲染的派生节点数组（不修改原始存储节点）。
 */
function normalizeRotatePanelItemValue(value: unknown): string {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>
    const label = String(rec.displayName ?? rec.label ?? rec.name ?? rec.title ?? '').trim()
    if (!label) return ''
    const angleRaw = rec.offsetAngle ?? rec.angle
    const angle = Number(angleRaw)
    const hasExtra = ['disabled', 'offsetAngle', 'angle'].some(
      (key) => rec[key] !== undefined && rec[key] !== '',
    )
    if (hasExtra) {
      const next: Record<string, unknown> = { displayName: label }
      if (rec.disabled !== undefined) next.disabled = Boolean(rec.disabled)
      if (angleRaw !== undefined && Number.isFinite(angle)) next.offsetAngle = angle
      return JSON.stringify(next)
    }
    return angleRaw !== undefined && Number.isFinite(angle) ? `${label}|${angle}` : label
  }
  return String(value ?? '').trim()
}

const BOUND_STYLE_OBJECT_KEYS = new Set([
  'itemStyle', 'labelStyle', 'lineStyle', 'areaStyle', 'barStyle', 'scatterStyle', 'histogramStyle',
  'candlestickStyle', 'boxplotStyle', 'waterfallStyle', 'rangeBarStyle', 'hoverStyle', 'selectStyle',
  'activeStyle', 'disabledStyle', 'borderStyle', 'backgroundStyle', 'iconStyle', 'valueLabelStyle',
  'innerLabelStyle', 'outerLabelStyle', 'labelLineStyle', 'closeIconStyle', 'badgeStyle',
  'dropDownIconStyle', 'splitLineStyle', 'bottomLineStyle', 'headerStyle', 'rowStyle', 'cellStyle',
  'titleStyle', 'contentStyle', 'style', 'axisLabel', 'axisTick', 'axisLine', 'splitLine', 'unitLabelStyle',
  'groupStyle', 'pointerStyle', 'toolTipOption', 'legendStyle', 'emptyStyle', 'dataFilteringStyle',
  'visualMap', 'focusStyle', 'loadingStyle', 'transition', 'categoryStyles',
])
const BOUND_STYLE_KEYS = new Set([
  ...BOUND_STYLE_OBJECT_KEYS,
  'color', 'colors', 'background', 'backgroundImage', 'icon', 'iconWidth', 'iconHeight', 'borderColor',
  'gradient', 'palette', 'themeClass',
])
const BOUND_ITEM_IDENTITY_KEYS = ['id', 'tag', 'name', 'displayName', 'label', 'title', 'key']

function isBoundRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}
function cloneBoundValue<T>(v: T): T {
  if (Array.isArray(v)) return v.map((item) => cloneBoundValue(item)) as T
  if (isBoundRecord(v)) {
    const out: Record<string, unknown> = {}
    for (const [k, val] of Object.entries(v)) out[k] = cloneBoundValue(val)
    return out as T
  }
  return v
}
function mergeBoundSeriesArrays(existing: unknown[], incoming: unknown[]): unknown[] {
  const existingList = existing.filter(isBoundRecord)
  const template = existingList[0]
  const used = new Set<number>()
  return incoming.map((raw, idx) => {
    if (!isBoundRecord(raw)) return raw
    let matchIdx = -1
    for (const key of BOUND_ITEM_IDENTITY_KEYS) {
      const value = raw[key]
      if (value === undefined || value === null || value === '') continue
      const found = existingList.findIndex((item, i) => !used.has(i) && String(item[key] ?? '') === String(value))
      if (found >= 0) { matchIdx = found; break }
    }
    if (matchIdx < 0 && idx < existingList.length && !used.has(idx) && existingList[idx]) matchIdx = idx
    if (matchIdx >= 0) {
      used.add(matchIdx)
      return mergeBoundObject(existingList[matchIdx]!, raw, true)
    }
    const next: Record<string, unknown> = { ...raw }
    if (template) {
      for (const [key, value] of Object.entries(template)) {
        if (['name', 'displayName', 'tag', 'data', 'id', 'children'].includes(key)) continue
        if (!(key in next)) next[key] = cloneBoundValue(value)
      }
      for (const key of BOUND_STYLE_OBJECT_KEYS) {
        if (!(key in next) && template[key] !== undefined) next[key] = cloneBoundValue(template[key])
      }
    }
    return next
  })
}
function mergeBoundItemArrays(existing: unknown[], incoming: unknown[]): unknown[] {
  const existingRecords = existing.filter(isBoundRecord)
  const template = existingRecords[0]
  const used = new Set<number>()
  return incoming.map((raw, idx) => {
    if (!isBoundRecord(raw)) return raw
    let matchIdx = -1
    for (const key of BOUND_ITEM_IDENTITY_KEYS) {
      const value = raw[key]
      if (value === undefined || value === null || value === '') continue
      const found = existing.findIndex((item, i) => !used.has(i) && isBoundRecord(item) && String(item[key] ?? '') === String(value))
      if (found >= 0) { matchIdx = found; break }
    }
    if (matchIdx < 0 && idx < existing.length && !used.has(idx) && isBoundRecord(existing[idx])) matchIdx = idx
    if (matchIdx >= 0) {
      used.add(matchIdx)
      return mergeBoundObject(existing[matchIdx] as Record<string, unknown>, raw, true)
    }
    const next: Record<string, unknown> = { ...raw }
    if (template) {
      for (const key of BOUND_STYLE_OBJECT_KEYS) {
        if (!(key in next) && template[key] !== undefined) next[key] = cloneBoundValue(template[key])
      }
    }
    return next
  })
}
function mergeBoundObject(existing: Record<string, unknown>, incoming: Record<string, unknown>, itemLevel: boolean): Record<string, unknown> {
  const result: Record<string, unknown> = { ...incoming }
  for (const [key, oldValue] of Object.entries(existing)) {
    if (key in result) {
      const newValue = result[key]
      if (key === 'series' && Array.isArray(oldValue) && Array.isArray(newValue)) {
        result[key] = mergeBoundSeriesArrays(oldValue, newValue)
      } else if (Array.isArray(oldValue) && Array.isArray(newValue)) {
        result[key] = mergeBoundItemArrays(oldValue, newValue)
      } else if (isBoundRecord(oldValue) && isBoundRecord(newValue)) {
        result[key] = mergeBoundObject(oldValue, newValue, itemLevel)
      }
    } else if ((itemLevel && key !== 'children') || BOUND_STYLE_KEYS.has(key)) {
      result[key] = cloneBoundValue(oldValue)
    }
  }
  return result
}
function preserveBoundNodeStyles(original: Node2D, next: Node2D): Node2D {
  if (original === next) return next
  return mergeBoundObject(original as unknown as Record<string, unknown>, next as unknown as Record<string, unknown>, false) as unknown as Node2D
}

export function resolveNodes2DBindings(
  nodes: Node2D[],
  sceneProperties: CustomProperty[] = [],
  datasetData: Record<string, unknown> = {},
): Node2D[] {
  const hasAnyBinding = nodes.some(
    (n) =>
      (n.bindings?.length ?? 0) > 0 ||
      (n.chartData?.sourceMode === 'property' && Boolean(n.chartData.boundAttr)) ||
      (n.chartData?.sourceMode === 'datasource' && Boolean(n.chartData.bindingSlot)) ||
      (n.type === 'resource-instance' && Boolean(n.chartData?.bindingSlot)),
  )
  if (!hasAnyBinding) return nodes

  const baseAttrMap: Record<string, unknown> = {}
  for (const prop of sceneProperties) {
    baseAttrMap[prop.key] = prop.value
  }

  // 收集按 parentId 分组的实例自定义属性（用于已拖入场景的编组/图标实例）
  const parentAttrMaps = new Map<string, Record<string, unknown>>()
  for (const node of nodes) {
    if (node.customProperties?.length) {
      const targetKey = node.parentId ?? node.id
      const map = parentAttrMaps.get(targetKey) ?? {}
      for (const prop of node.customProperties) {
        map[prop.key] = prop.value
      }
      parentAttrMaps.set(targetKey, map)
    }
  }

  return nodes.map((node) => {
    const parentMap = node.parentId ? parentAttrMaps.get(node.parentId) : undefined
    const hasNodeProps = (node.customProperties?.length ?? 0) > 0
    if (!parentMap && !hasNodeProps) {
      return preserveBoundNodeStyles(node, applyNodeBindings(node, baseAttrMap, datasetData))
    }
    const merged: Record<string, unknown> = { ...baseAttrMap, ...(parentMap ?? {}) }
    for (const prop of node.customProperties ?? []) {
      merged[prop.key] = prop.value
    }
    return preserveBoundNodeStyles(node, applyNodeBindings(node, merged, datasetData))
  })
}
