import type { BindingSlot, CustomProperty, Node2D } from '@twin-studio/schema'
import { normalizeAreaOptions } from './areaSelectStyle'
import {
  normalizeSelectData,
  parseSelectPayload,
  selectDataToOptions,
  selectItemMatchesValue,
  type SelectOption,
} from './selectStyle'
import { normalizeMultiSelectOptions } from './multiSelectStyle'
import { normalizeTemplateSelectOptions } from './templateSelectStyle'
import {
  buttonGroupDataToOptions,
  buttonGroupItemKey,
  buttonGroupItemMatches,
  normalizeButtonGroupData,
  parseButtonGroupPayload,
  resolveButtonGroupConfig,
  resolveButtonGroupSelectedKeys,
  type ButtonGroupDataNode,
} from './buttonGroupStyle'
import { normalizeCollapseDataModel } from './collapseStyle'
import { categoryDataToItems, normalizeCategoryData, type CategoryDataNode } from './categoryStyle'
import { normalizeSideMenuData, sideMenuDataToItems, type SideMenuDataNode } from './sideMenuStyle'
import { cloneTopMenuData, normalizeTopMenuData, parseTopMenuTreePath, topMenuDataToFlatLabels, type TopMenuDataNode } from './topMenuData'
import { normalizeWeatherKey } from './weatherStyle'
import { normalizeCompassAngle } from './compassStyle'
import { normalizeTimelineData, parseTimelinePayload, serializeTimelineItem, timelineItemsToStrings, type TimelineItem } from './timelineStyle'
import { legendDataToItems, normalizeLegendData, type LegendDataNode } from './legendData'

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
  'shadowBlur',
  'shadowOffsetX',
  'shadowOffsetY',
  'anchorX',
  'anchorY',
  'scaleX',
  'scaleY',
  'flowSpeed',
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
  'isClickDisabled',
  'checked',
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

function evaluateDatasetBinding(
  binding: BindingSlot,
  datasetData: Record<string, unknown>,
  node: Node2D,
): unknown {
  const cfg = binding.datasetConfig
  if (!cfg || cfg.items.length === 0) return undefined
  const values = cfg.items.map((item) =>
    extractDatasetFieldValue(datasetData[item.datasetId], item.fieldKey),
  )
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
      cfg.items.length === 1
        ? datasetData[cfg.items[0]!.datasetId]
        : cfg.items.map((item) => datasetData[item.datasetId])
    return fn({}, datasetData, node, rawResult, ...values)
  } catch {
    return values[0]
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
    return { ...item, icon: match?.icon ?? '' }
  })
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
  if (node.type === 'multi-select' || node.type === 'tpl-select') {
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
    const opts = (node.type === 'tpl-select' ? normalizeTemplateSelectOptions : normalizeMultiSelectOptions)(rawOptions)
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
    if (Array.isArray(parsed)) {
      const opts = normalizeAreaOptions(parsed)
      return { ...node, dropdownData: opts, options: opts.map((o) => o.label) }
    }
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown }
      const raw = obj.options ?? obj.dropdownData
      if (raw !== undefined) {
        const opts = normalizeAreaOptions(raw)
        return {
          ...node,
          dropdownData: opts,
          options: opts.map((o) => o.label),
          ...(typeof obj.selectedOption === 'string' ? { selectedOption: obj.selectedOption } : {}),
        }
      }
    }
    return node
  }
  if (node.type === 'button-group') {
    const model = parseButtonGroupPayload(parsed)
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
      const dataModel = normalizeCollapseDataModel(parsed, [])
      return {
        ...node,
        widgetConfig: { ...(node.widgetConfig ?? {}), dataModel },
      }
    }
    return node
  }
  if (typeof parsed === 'number' && Number.isFinite(parsed)) {
    return { ...node, value: parsed }
  }
  if (typeof parsed === 'boolean') {
    if (node.type === 'toggle-button' || node.type === 'switch') {
      return { ...node, checked: parsed }
    }
    return { ...node, value: parsed ? 1 : 0, text: parsed ? 'true' : 'false' }
  }
  if (typeof parsed === 'string') {
    if (node.type === 'toggle-button' || node.type === 'switch') {
      const lower = parsed.trim().toLowerCase()
      return { ...node, checked: !(lower === 'false' || lower === '0' || lower === '') }
    }
    const num = Number(parsed)
    if (parsed.trim() !== '' && Number.isFinite(num)) {
      return { ...node, value: num }
    }
    return { ...node, text: parsed }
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
    if (Array.isArray(obj.categories) || Array.isArray(obj.series)) {
      next.chartData = {
        ...chartData,
        ...(Array.isArray(obj.categories) ? { categories: obj.categories as string[] } : {}),
        ...(Array.isArray(obj.series) ? { series: obj.series as NonNullable<Node2D['chartData']>['series'] } : {}),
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
  if (!hasSlotBindings && !hasChartDataBinding && !hasDataSourceModelBinding) return node

  let next = node

  if (hasChartDataBinding) {
    next = applyChartDataBinding(next, attrMap)
  } else if (hasDataSourceModelBinding && (node.type === 'multi-select' || node.type === 'tpl-select' || node.type === 'select' || node.type === 'text' || node.type === 'text-box' || node.type === 'textarea' || node.type === 'input-password' || node.type === 'search-box' || node.type === 'area-select' || node.type === 'toggle-button' || node.type === 'switch' || node.type === 'collapse-panel' || node.type === 'transfer-box' || node.type === 'rotate-panel' || node.type === 'carousel' || node.type === 'top-menu' || node.type === 'side-menu' || node.type === 'category-nav' || node.type === 'calendar-box' || node.type === 'timeline-box' || node.type === 'flop' || node.type === 'compass' || node.type === 'button-group')) {
    const slot = node.chartData!.bindingSlot!
    if (slot.sourceType === 'dataset' || slot.datasetConfig) {
      const evaluated = evaluateDatasetBinding(slot, datasetData, node)
      if (evaluated !== undefined && evaluated !== null) {
        if (node.type === 'collapse-panel') {
          next = {
            ...next,
            widgetConfig: {
              ...(next.widgetConfig ?? {}),
              dataModel: normalizeCollapseDataModel(evaluated, []),
            },
          }
        } else if (node.type === 'area-select') {
          if (Array.isArray(evaluated)) {
            const opts = normalizeAreaOptions(evaluated)
            next = { ...next, dropdownData: opts, options: opts.map((o) => o.label) }
          } else if (evaluated && typeof evaluated === 'object') {
            const obj = evaluated as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown }
            const raw = obj.options ?? obj.dropdownData
            if (raw !== undefined) {
              const opts = normalizeAreaOptions(raw)
              next = {
                ...next,
                dropdownData: opts,
                options: opts.map((o) => o.label),
                ...(typeof obj.selectedOption === 'string' ? { selectedOption: obj.selectedOption } : {}),
              }
            }
          }
        } else if (node.type === 'toggle-button' || node.type === 'switch') {
          const checked = coerceNodeProperty('checked', evaluated)
          if (checked !== undefined) {
            next = { ...next, checked: Boolean(checked) }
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
        } else if (node.type === 'button-group') {
          const model = parseButtonGroupPayload(evaluated)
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
        } else if (node.type === 'multi-select' || node.type === 'tpl-select') {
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
          const opts = (node.type === 'tpl-select' ? normalizeTemplateSelectOptions : normalizeMultiSelectOptions)(rawOptions)
          if (opts.length > 0) {
            next = {
              ...next,
              dropdownData: opts,
              options: opts.map((o) => o.label),
              ...(selected !== undefined ? { selectedOption: selected } : {}),
            }
          }
        } else if (node.type === 'text-box' || node.type === 'textarea' || node.type === 'input-password') {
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
        } else if (node.type === 'search-box' && evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
          const obj = evaluated as { value?: unknown; placeholder?: unknown; text?: unknown }
          const patch: Partial<Node2D> = {}
          if ('value' in obj) patch.text = obj.value === null || obj.value === undefined ? '' : String(obj.value)
          else if ('text' in obj && obj.text !== undefined) patch.text = String(obj.text)
          if ('placeholder' in obj) patch.placeholder = obj.placeholder === null || obj.placeholder === undefined ? '' : String(obj.placeholder)
          if (Object.keys(patch).length > 0) next = { ...next, ...patch }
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
      evaluated = evaluateDatasetBinding(binding, datasetData, node)
    } else {
      const attrKeys = parseAttrKeys(binding.sourceId)
      if (attrKeys.length === 0 && !binding.expression?.trim()) continue
      evaluated = evaluateBindingExpression(attrKeys, binding.expression, attrMap, node)
    }
    if (evaluated === undefined) continue

    if (!draft) {
      draft = { ...next }
      mutated = true
    }

    if (node.type === 'legend') {
      const prop = binding.property
      if (
        prop === 'items' ||
        prop === 'widgetConfig.items' ||
        prop === 'legendData' ||
        prop === 'widgetConfig.legendData' ||
        prop === 'dataModel' ||
        prop === 'widgetConfig.dataModel'
      ) {
        const nextLegendData = normalizeLegendData(evaluated, [])
        if (nextLegendData.length > 0) {
          draft = { ...(draft ?? next) }
          draft.widgetConfig = {
            ...(draft.widgetConfig ?? {}),
            legendData: nextLegendData,
            items: legendDataToItems(nextLegendData),
          }
          continue
        }
      }
      if (prop === 'selectedOption' || prop === 'widgetConfig.selectedOption') {
        draft = { ...(draft ?? next), selectedOption: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
        continue
      }
      const itemMatch = /^(?:items|legendData)\[(\d+)\](?:\.(displayName|name|label|title|icon))?$/.exec(prop)
      if (itemMatch) {
        const index = Number(itemMatch[1])
        const field = itemMatch[2]
        draft = { ...(draft ?? next) }
        const cfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
        const current = normalizeLegendData(cfg.legendData ?? cfg.items, [])
        while (current.length <= index) {
          current.push({ displayName: `图例${current.length + 1}` })
        }
        const existing = current[index] ?? { displayName: `图例${index + 1}` }
        if (!field) {
          if (evaluated && typeof evaluated === 'object' && !Array.isArray(evaluated)) {
            const parsed = normalizeLegendData([evaluated], [])[0]
            current[index] = parsed ? { ...existing, ...parsed } : { ...existing, displayName: '' }
          } else {
            current[index] = { ...existing, displayName: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
          }
        } else if (field === 'displayName' || field === 'name' || field === 'label' || field === 'title') {
          current[index] = { ...existing, displayName: evaluated === null || evaluated === undefined ? '' : String(evaluated) }
        } else if (field === 'icon') {
          const nextItem: LegendDataNode = { ...existing }
          const icon = evaluated === null || evaluated === undefined ? '' : String(evaluated).trim()
          if (icon) nextItem.icon = icon
          else delete nextItem.icon
          current[index] = nextItem
        }
        draft.widgetConfig = {
          ...cfg,
          legendData: current,
          items: legendDataToItems(current),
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
        continue
      }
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
        const model = parseButtonGroupPayload(evaluated)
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
            const parsed = normalizeButtonGroupData([evaluated], [])[0]
            if (parsed) {
              updated = { ...previous, ...parsed, id: previous.id }
              if (parsed.checked !== undefined) selectionTouched = true
            }
          } else {
            const nextLabel = evaluated === null || evaluated === undefined ? '' : String(evaluated)
            updated.displayName = nextLabel
          }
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
    if (node.type === 'multi-select' || node.type === 'tpl-select') {
      const prop = binding.property
      const normalizeOptions = node.type === 'tpl-select' ? normalizeTemplateSelectOptions : normalizeMultiSelectOptions
      const draftNode = draft ?? { ...next }
      if (!draft) {
        draft = draftNode
        mutated = true
      }
      if (prop === 'options' || prop === 'dropdownData' || prop === 'widgetConfig.options' || prop === 'widgetConfig.dropdownData') {
        const raw = evaluated
        let selected: string | undefined
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          const obj = raw as { options?: unknown; dropdownData?: unknown; selectedOption?: unknown }
          const list = obj.options ?? obj.dropdownData
          if (list !== undefined) {
            const opts = normalizeOptions(list)
            if (opts.length > 0) {
              draft.dropdownData = opts
              draft.options = opts.map((o) => o.label)
              if (typeof obj.selectedOption === 'string') draft.selectedOption = obj.selectedOption
            }
            continue
          }
        }
        const opts = normalizeOptions(raw)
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
            const valueRaw = obj.value ?? obj.id ?? labelRaw
            if (labelRaw !== undefined) nextOpt.label = labelRaw === null ? '' : String(labelRaw)
            if (valueRaw !== undefined) nextOpt.value = valueRaw === null ? '' : String(valueRaw)
            if (obj.icon !== undefined) nextOpt.icon = obj.icon ? String(obj.icon) : undefined
            if (obj.visible !== undefined) nextOpt.visible = Boolean(obj.visible)
            if (obj.disabled !== undefined) nextOpt.disabled = Boolean(obj.disabled)
            if (obj.background !== undefined) nextOpt.background = obj.background ? String(obj.background) : undefined
            if (obj.labelColor !== undefined) nextOpt.labelColor = obj.labelColor ? String(obj.labelColor) : undefined
            if (obj.toolTip !== undefined) nextOpt.toolTip = obj.toolTip ? String(obj.toolTip) : undefined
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
          else if (field === 'icon') nextOpt.icon = text || undefined
          else if (field === 'visible') nextOpt.visible = Boolean(payload)
          else if (field === 'disabled') nextOpt.disabled = Boolean(payload)
          else if (field === 'background') nextOpt.background = text || undefined
          else if (field === 'labelColor' || field === 'color') nextOpt.labelColor = text || undefined
          else if (field === 'toolTip' || field === 'tooltip') nextOpt.toolTip = text || undefined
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
      const opts = normalizeAreaOptions(evaluated)
      draft.dropdownData = opts
      draft.options = opts.map((o) => o.label)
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
    if (binding.property.startsWith('widgetConfig.')) {
      const subKey = binding.property.slice('widgetConfig.'.length)
      const prevCfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
      const value =
        node.type === 'collapse-panel' && subKey === 'dataModel'
          ? normalizeCollapseDataModel(evaluated, [])
          : subKey === 'activeWeather'
            ? (normalizeWeatherKey(evaluated) ?? evaluated)
            : evaluated
      draft.widgetConfig = { ...prevCfg, [subKey]: value }
    } else if (binding.property.startsWith('chartConfig.')) {
      const subKey = binding.property.slice('chartConfig.'.length)
      const prevCfg = (draft.chartConfig as Record<string, unknown> | undefined) ?? {}
      draft.chartConfig = { ...prevCfg, [subKey]: evaluated }
    } else {
      const isTextValue = binding.property === 'value' && (node.type === 'text' || node.type === 'text-box' || node.type === 'textarea' || node.type === 'input-password' || node.type === 'search-box')
      const targetKey = isTextValue ? 'text' : binding.property
      const coerced = isTextValue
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
            dataModel: normalizeCollapseDataModel(evaluated, []),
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

export function resolveNodes2DBindings(
  nodes: Node2D[],
  sceneProperties: CustomProperty[] = [],
  datasetData: Record<string, unknown> = {},
): Node2D[] {
  const hasAnyBinding = nodes.some(
    (n) =>
      (n.bindings?.length ?? 0) > 0 ||
      (n.chartData?.sourceMode === 'property' && Boolean(n.chartData.boundAttr)) ||
      (n.chartData?.sourceMode === 'datasource' && Boolean(n.chartData.bindingSlot)),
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
      return applyNodeBindings(node, baseAttrMap, datasetData)
    }
    const merged: Record<string, unknown> = { ...baseAttrMap, ...(parentMap ?? {}) }
    for (const prop of node.customProperties ?? []) {
      merged[prop.key] = prop.value
    }
    return applyNodeBindings(node, merged, datasetData)
  })
}
