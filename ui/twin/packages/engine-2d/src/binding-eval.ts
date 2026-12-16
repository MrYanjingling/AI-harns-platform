import type { BindingSlot, CustomProperty, Node2D } from '@twin-studio/schema'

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

function coerceNodeProperty(key: string, val: unknown): unknown {
  if (val === undefined || val === null) return undefined
  if (key === 'text') {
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
  } else if (hasDataSourceModelBinding && (node.type === 'text' || node.type === 'text-box')) {
    const slot = node.chartData!.bindingSlot!
    if (slot.sourceType === 'dataset' || slot.datasetConfig) {
      const evaluated = evaluateDatasetBinding(slot, datasetData, node)
      if (evaluated !== undefined && evaluated !== null) {
        next = {
          ...next,
          text: typeof evaluated === 'string' ? evaluated : String(evaluated),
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

    if (binding.property.startsWith('widgetConfig.')) {
      const subKey = binding.property.slice('widgetConfig.'.length)
      const prevCfg = (draft.widgetConfig as Record<string, unknown> | undefined) ?? {}
      draft.widgetConfig = { ...prevCfg, [subKey]: evaluated }
    } else if (binding.property.startsWith('chartConfig.')) {
      const subKey = binding.property.slice('chartConfig.'.length)
      const prevCfg = (draft.chartConfig as Record<string, unknown> | undefined) ?? {}
      draft.chartConfig = { ...prevCfg, [subKey]: evaluated }
    } else {
      const isTextValue = binding.property === 'value' && (node.type === 'text' || node.type === 'text-box')
      const targetKey = isTextValue ? 'text' : binding.property
      const coerced = isTextValue
        ? evaluated === null || evaluated === undefined
          ? undefined
          : typeof evaluated === 'string'
            ? evaluated
            : String(evaluated)
        : coerceNodeProperty(targetKey, evaluated)
      if (coerced !== undefined) {
        draft[targetKey] = coerced
      }
    }
  }

  return mutated && draft ? (draft as unknown as Node2D) : next
}

/**
 * 解析 2D 节点上的属性绑定（`node.bindings` 与 `node.chartData.sourceMode === 'property'`），
 * 返回用于画布实时渲染的派生节点数组（不修改原始存储节点）。
 */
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
