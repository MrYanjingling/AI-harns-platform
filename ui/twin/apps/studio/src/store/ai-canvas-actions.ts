import {
  animationEasingSchema,
  canvas2dConfigSchema,
  customPropertySchema,
  customPropertyTypeSchema,
  getDefaultResourceStateValue,
  getResourceStateValue,
  iconCanvasSchema,
  node2dSchema,
  node2dTypeSchema,
  nodeAnimationSchema,
  nodeAnimationTypeSchema,
  resourceStateSchema,
  type Canvas2DConfig,
  type CustomPropertyType,
  type Node2D,
  type ResourceAsset,
} from '@twin-studio/schema'

import type { AIAsset } from '@/api/ai-api'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

export type CanvasAIAction = Record<string, unknown> & { op: string }

export interface ApplyCanvasActionsResult {
  applied: number
  errors: string[]
  warnings: string[]
}

const VALID_NODE_TYPES = new Set<string>(node2dTypeSchema.options)
const VALID_PROP_TYPES = new Set<string>(customPropertyTypeSchema.options)
const VALID_ANIM_TYPES = new Set<string>(nodeAnimationTypeSchema.options)
const VALID_ANIM_EASINGS = new Set<string>(animationEasingSchema.options)
const NODE_FIELDS = new Set<string>(Object.keys(node2dSchema.shape))
const CANVAS_FIELDS = new Set<string>(Object.keys(canvas2dConfigSchema.shape))
let actionSeq = 0

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function nextId(prefix: string): string {
  actionSeq += 1
  return `${prefix}-${Date.now().toString(36)}-${actionSeq.toString(36)}`
}

function mapChartType(raw: unknown): string {
  const value = String(raw ?? '').trim().toLowerCase()
  if (!value) return 'chart-bar'
  if (value.startsWith('chart-')) return value
  if (value === 'bar' || value === 'column') return 'chart-bar'
  if (value === 'line') return 'chart-line'
  if (value === 'area') return 'chart-area'
  if (value === 'pie') return 'chart-pie'
  if (value === 'ring' || value === 'donut') return 'chart-ring'
  if (value === 'radar') return 'chart-radar'
  if (value === 'gauge') return 'gauge'
  if (value === 'progress') return 'progress'
  return `chart-${value}`
}

function convertIconSpecObjectToActions(spec: Record<string, unknown>): CanvasAIAction[] {
  const out: CanvasAIAction[] = []
  const assetObj = isRecord(spec.asset) ? spec.asset : spec
  if (
    typeof assetObj.name === 'string' ||
    typeof assetObj.width === 'number' ||
    typeof assetObj.height === 'number' ||
    isRecord(assetObj.iconCanvas)
  ) {
    out.push({
      op: 'setIconAsset',
      ...(typeof assetObj.name === 'string' ? { name: assetObj.name } : {}),
      ...(typeof assetObj.category === 'string' ? { category: assetObj.category } : {}),
      ...(typeof assetObj.description === 'string' ? { description: assetObj.description } : {}),
      ...(typeof assetObj.width === 'number' ? { width: assetObj.width } : {}),
      ...(typeof assetObj.height === 'number' ? { height: assetObj.height } : {}),
      ...(typeof assetObj.defaultStateId === 'string' ? { defaultStateId: assetObj.defaultStateId } : {}),
      ...(isRecord(assetObj.iconCanvas) ? { iconCanvas: assetObj.iconCanvas } : {}),
    })
  }
  const states = Array.isArray(spec.states) ? spec.states : Array.isArray(assetObj.states) ? assetObj.states : null
  if (states) {
    out.push({
      op: 'setIconStates',
      mode: 'replace',
      states,
      ...(typeof assetObj.defaultStateId === 'string' ? { defaultStateId: assetObj.defaultStateId } : {}),
    })
  }
  const dataBindings = Array.isArray(spec.dataBindings)
    ? spec.dataBindings
    : Array.isArray(assetObj.dataBindings)
      ? assetObj.dataBindings
      : null
  if (dataBindings) {
    out.push({ op: 'setIconDataBindings', mode: 'replace', dataBindings })
  }
  const nodes = Array.isArray(spec.nodes2d)
    ? spec.nodes2d
    : Array.isArray(spec.nodes)
      ? spec.nodes
      : Array.isArray(assetObj.nodes2d)
        ? assetObj.nodes2d
        : null
  if (nodes) {
    out.push({ op: 'addNodes', clearExisting: true, nodes })
  }
  const animBindings = Array.isArray(spec.animBindings)
    ? spec.animBindings
    : Array.isArray(spec.animations)
      ? spec.animations
      : Array.isArray(assetObj.animBindings)
        ? assetObj.animBindings
        : null
  if (animBindings) {
    out.push({ op: 'setIconAnimations', mode: 'replace', animBindings })
  }
  return out
}

export function normalizeAIActions(raw: unknown): { actions: CanvasAIAction[]; errors: string[] } {
  if (isRecord(raw)) {
    if (Array.isArray(raw.actions)) {
      return normalizeAIActions(raw.actions)
    }
    const converted = convertIconSpecObjectToActions(raw)
    if (converted.length > 0) {
      return { actions: converted, errors: [] }
    }
  }
  if (!Array.isArray(raw)) {
    if (raw === undefined || raw === null) return { actions: [], errors: [] }
    return { actions: [], errors: ['actions 必须是数组'] }
  }
  const actions: CanvasAIAction[] = []
  const errors: string[] = []
  for (let index = 0; index < raw.length; index += 1) {
    const item = raw[index]
    if (!isRecord(item) || typeof item.op !== 'string') {
      errors.push(`第 ${index + 1} 个 action 缺少 op`)
      continue
    }
    const op = item.op.trim()
    if (op === 'addChartComponent') {
      const props = isRecord(item.props) ? item.props : {}
      const node = isRecord(item.node) ? item.node : {}
      actions.push({
        ...item,
        op: 'addNode',
        node: {
          ...props,
          ...node,
          type: mapChartType(item.chartType ?? item.chart_type ?? node.type),
          name: item.name ?? node.name ?? item.title,
          title: item.title,
          x: item.x ?? node.x,
          y: item.y ?? node.y,
          width: item.width ?? node.width,
          height: item.height ?? node.height,
          ...(item.style && isRecord(item.style) ? { style: item.style } : {}),
          ...(item.data ? { data: item.data } : {}),
        },
      })
      continue
    }
    if (op === 'addWidgetComponent') {
      const props = isRecord(item.props) ? item.props : {}
      const node = isRecord(item.node) ? item.node : {}
      actions.push({
        ...item,
        op: 'addNode',
        node: {
          ...props,
          ...node,
          type: String(item.widgetType ?? item.widget_type ?? node.type ?? 'text'),
          name: item.name ?? node.name,
          x: item.x ?? node.x,
          y: item.y ?? node.y,
          width: item.width ?? node.width,
          height: item.height ?? node.height,
        },
      })
      continue
    }
    actions.push({ ...item, op })
  }
  return { actions, errors }
}

/**
 * 兜底从大模型自然语言回复中的 ```json ... ``` 代码块提取 actions 并剥离原始大段代码块
 */
export function extractActionsFromReplyText(reply: string): {
  cleanReply: string
  actions: CanvasAIAction[]
} {
  const trimmed = reply.trim()
  if (!trimmed) return { cleanReply: '', actions: [] }
  const fenceRegex = /```(?:json|JSON)?\s*([\s\S]*?)\s*```/g
  const matches = Array.from(trimmed.matchAll(fenceRegex))
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const m = matches[i]
    if (!m || !m[1]) continue
    try {
      const parsed = JSON.parse(m[1]) as unknown
      const normalized = normalizeAIActions(parsed)
      if (normalized.actions.length > 0) {
        const innerReply =
          isRecord(parsed) && typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim()
            : ''
        const start = m.index ?? 0
        const end = start + m[0].length
        const outside = `${trimmed.slice(0, start).trim()}\n${trimmed.slice(end).trim()}`.trim()
        return {
          cleanReply: innerReply || outside || '已生成配置数据，点击下方「应用到画布」即可渲染到当前画布。',
          actions: normalized.actions,
        }
      }
    } catch {
      // ignore non-JSON code block
    }
  }
  return { cleanReply: reply, actions: [] }
}

/**
 * 将 actions 整理为面向对话框数据框展示的结构化 JSON（图标/面板生成态自动聚合为 asset/states/dataBindings/animBindings/nodes2d）
 */
export function formatAIActionsPreviewJSON(
  actions: CanvasAIAction[],
  editorKind: 'icon' | 'panel' | 'scene',
): unknown {
  if (editorKind === 'icon' || editorKind === 'panel') {
    const iconOps = new Set([
      'setIconAsset',
      'setIconCanvas',
      'setIconStates',
      'setIconDataBindings',
      'setIconAnimations',
      'addNodes',
      'addNode',
    ])
    if (actions.length > 0 && actions.every((a) => iconOps.has(a.op))) {
      const preview: Record<string, unknown> = {}
      const nodes: unknown[] = []
      for (const action of actions) {
        if (action.op === 'setIconAsset') {
          const { op: _op, ...rest } = action
          preview.asset = { ...(isRecord(preview.asset) ? preview.asset : {}), ...rest }
        } else if (action.op === 'setIconCanvas') {
          preview.iconCanvas = action.patch ?? action
        } else if (action.op === 'setIconStates') {
          preview.states = action.states ?? []
          if (action.defaultStateId) preview.defaultStateId = action.defaultStateId
        } else if (action.op === 'setIconDataBindings') {
          preview.dataBindings = action.dataBindings ?? []
        } else if (action.op === 'setIconAnimations') {
          preview.animBindings = action.animBindings ?? action.animations ?? []
        } else if (action.op === 'addNodes' && Array.isArray(action.nodes)) {
          nodes.push(...action.nodes)
        } else if (action.op === 'addNode') {
          nodes.push(action.node ?? action)
        }
      }
      if (nodes.length > 0) preview.nodes2d = nodes
      if (Object.keys(preview).length > 0) return preview
    }
  }
  return actions
}

export function summarizeAIAction(action: CanvasAIAction): string {
  const node = isRecord(action.node) ? action.node : undefined
  const label = (value: unknown, fallback: string) => {
    const text = String(value ?? '').trim()
    return text || fallback
  }
  switch (action.op) {
    case 'addNode':
      return `添加组件 ${label(node?.type, 'unknown')}「${label(node?.name, '未命名')}」`
    case 'addNodes': {
      const nodes = Array.isArray(action.nodes) ? action.nodes : []
      const names = nodes
        .filter(isRecord)
        .map((n) => String(n.name ?? n.type ?? '').trim())
        .filter(Boolean)
        .slice(0, 4)
      const suffix = names.length > 0 ? `（${names.join('、')}${nodes.length > 4 ? ' 等' : ''}）` : ''
      return `绘制 ${nodes.length} 个图元组件${suffix}`
    }
    case 'updateNode':
      return `修改组件 ${label(action.nodeId ?? action.name, '目标节点')}`
    case 'deleteNode':
      return `删除组件 ${label(action.nodeId ?? action.name, '目标节点')}`
    case 'addBinding':
      return `为 ${label(action.nodeId, '目标节点')} 添加数据绑定`
    case 'setEventAction':
      return `为 ${label(action.nodeId, '目标节点')} 配置 ${label(action.trigger, '交互')} 事件`
    case 'addLayer':
      return `新增图层「${label(action.name, '未命名')}」`
    case 'setCanvasConfig':
      return '修改画布配置'
    case 'addImage':
      return `插入图片「${label(action.name, '图片')}」`
    case 'addSvg':
      return `插入 SVG「${label(action.name, 'SVG')}」`
    case 'insertResource':
      return `插入资源「${label(action.name ?? action.resourceName, 'resource')}」`
    case 'setIconAsset': {
      const size =
        typeof action.width === 'number' && typeof action.height === 'number'
          ? `（${action.width}×${action.height}）`
          : ''
      const name = typeof action.name === 'string' && action.name.trim() ? `「${action.name.trim()}」` : ''
      return `设置图标资产${name}${size}`
    }
    case 'setIconCanvas':
      return '修改图标画布配置'
    case 'setIconStates': {
      const states = Array.isArray(action.states) ? action.states : []
      const names = states
        .filter(isRecord)
        .map((s) => String(s.name ?? s.value ?? s.id ?? '').trim())
        .filter(Boolean)
      return `配置图标状态（${names.length > 0 ? names.join(' / ') : `${states.length} 个`}）`
    }
    case 'setIconDataBindings': {
      const props = Array.isArray(action.dataBindings) ? action.dataBindings : []
      const keys = props
        .filter(isRecord)
        .map((p) => String(p.label || p.key || '').trim())
        .filter(Boolean)
      return `配置数据属性（${keys.length > 0 ? keys.join('、') : `${props.length} 个`}）`
    }
    case 'setIconAnimations': {
      const anims = Array.isArray(action.animBindings)
        ? action.animBindings
        : Array.isArray(action.animations)
          ? action.animations
          : []
      const names = anims
        .filter(isRecord)
        .map((a) => String(a.name ?? a.type ?? '').trim())
        .filter(Boolean)
      return `配置内置动画（${names.length > 0 ? names.join('、') : `${anims.length} 个`}）`
    }
    default:
      return `${action.op}`
  }
}

function filterNodePatch(raw: Record<string, unknown>): Partial<Node2D> {
  const patch: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (key === 'id' || key === 'style' || key === 'data' || key === 'title') continue
    if (NODE_FIELDS.has(key)) patch[key] = value
  }
  return patch as Partial<Node2D>
}

function findNode(key: unknown): Node2D | undefined {
  const value = String(key ?? '').trim()
  if (!value) return undefined
  const nodes = useStudioStore.getState().document.nodes2d
  return nodes.find((node) => {
    if (node.id === value || node.name === value) return true
    const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
    return typeof wc.tag === 'string' && wc.tag === value
  })
}

function captureNewNodeId(beforeIds: Set<string>): string | undefined {
  const state = useStudioStore.getState()
  if (
    state.selectedId &&
    state.document.nodes2d.some((node) => node.id === state.selectedId) &&
    !beforeIds.has(state.selectedId)
  ) {
    return state.selectedId
  }
  return state.document.nodes2d.find((node) => !beforeIds.has(node.id))?.id
}

function resolveAsset(assets: AIAsset[], ref: Record<string, unknown>): AIAsset | undefined {
  const fileId = String(ref.fileId ?? ref.assetId ?? ref.id ?? '').trim()
  const url = String(ref.url ?? '').trim()
  const path = String(ref.path ?? '').trim()
  const name = String(ref.name ?? '').trim()
  return (
    assets.find((asset) => fileId && (asset.fileId === fileId || asset.path === fileId)) ||
    assets.find((asset) => url && (asset.url === url || asset.path === url)) ||
    assets.find((asset) => path && (asset.path === path || asset.url === path)) ||
    assets.find((asset) => name && asset.name === name)
  )
}

function dataUrlForSvg(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function addImageNode(action: CanvasAIAction, assets: AIAsset[]): string | undefined {
  const store = useStudioStore.getState()
  const asset = resolveAsset(assets, action)
  const source = String(action.url ?? action.path ?? action.fileId ?? action.assetId ?? '').trim()
  const svgContent =
    action.op === 'addSvg'
      ? String(action.svg ?? action.content ?? asset?.content ?? '').trim()
      : ''
  let url = asset?.url || source
  if (!url && svgContent) url = dataUrlForSvg(svgContent)
  if (!url) throw new Error('缺少图片地址或 SVG 内容')

  const name = String(action.name ?? asset?.name ?? (action.op === 'addSvg' ? 'AI SVG' : 'AI 图片')).trim()
  const width = Math.max(1, Number(action.width ?? 200) || 200)
  const height = Math.max(1, Number(action.height ?? 160) || 160)
  const x = Number(action.x ?? 120)
  const y = Number(action.y ?? 120)

  const before = new Set(store.document.nodes2d.map((node) => node.id))
  store.addNode2D('image')
  const id = captureNewNodeId(before)
  if (!id) throw new Error('创建图片节点失败')
  useStudioStore.getState().updateNode2D(id, {
    name,
    text: name,
    imageUrl: url,
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
    visible: true,
  })
  return id
}

async function insertNodeFromAction(action: CanvasAIAction, assets: AIAsset[]): Promise<string | undefined> {
  const rawNode = isRecord(action.node) ? action.node : action
  const type = String(rawNode.type ?? '').trim()
  if (!type || !VALID_NODE_TYPES.has(type)) {
    throw new Error(`不支持的组件类型: ${type || '(空)'}`)
  }
  const store = useStudioStore.getState()
  const symbolId =
    type === 'symbol' && typeof rawNode.symbolId === 'string'
      ? (rawNode.symbolId as Node2D['symbolId'])
      : undefined
  const before = new Set(store.document.nodes2d.map((node) => node.id))
  store.addNode2D(type as Node2D['type'], symbolId)
  const id = captureNewNodeId(before)
  if (!id) throw new Error(`暂不支持直接添加交互绘制类型: ${type}`)

  const currentNode = useStudioStore.getState().document.nodes2d.find((node) => node.id === id)
  const patch = filterNodePatch(rawNode)
  if (isRecord(rawNode.props)) {
    Object.assign(patch, filterNodePatch(rawNode.props))
  }
  if (isRecord(rawNode.widgetConfig) && currentNode) {
    patch.widgetConfig = {
      ...(currentNode.widgetConfig ?? {}),
      ...(rawNode.widgetConfig as Record<string, unknown>),
    } as Node2D['widgetConfig']
  }
  if (rawNode.title !== undefined && patch.text === undefined) patch.text = String(rawNode.title)
  if (isRecord(rawNode.style) && patch.widgetConfig === undefined) {
    const stylePatch = filterNodePatch(rawNode.style)
    Object.assign(patch, stylePatch)
  }
  if (rawNode.x !== undefined) patch.x = Number(rawNode.x) || 0
  if (rawNode.y !== undefined) patch.y = Number(rawNode.y) || 0
  if (rawNode.width !== undefined) patch.width = Math.max(1, Number(rawNode.width) || 1)
  if (rawNode.height !== undefined) patch.height = Math.max(1, Number(rawNode.height) || 1)
  useStudioStore.getState().updateNode2D(id, patch)
  void assets
  return id
}

function getEditingIconAsset(): ResourceAsset | undefined {
  const store = useResourceStore.getState()
  if (!store.editingAssetId) return undefined
  const asset = store.assets.find((item) => item.id === store.editingAssetId)
  return asset && (asset.kind === 'symbol' || asset.kind === 'panel') ? asset : undefined
}

function requireIconAsset(): ResourceAsset {
  const asset = getEditingIconAsset()
  if (!asset) throw new Error('当前不在图标/面板编辑器')
  return asset
}

function normalizeIconCanvas(asset: ResourceAsset, patch: unknown) {
  if (!isRecord(patch)) return asset.iconCanvas
  const parsed = iconCanvasSchema.safeParse({ ...(asset.iconCanvas ?? {}), ...patch })
  if (!parsed.success) {
    throw new Error(`图标画布配置无效: ${parsed.error.issues[0]?.message ?? '未知错误'}`)
  }
  return parsed.data
}

function normalizePointsInput(rawPoints: unknown): Array<[number, number]> | undefined {
  if (!Array.isArray(rawPoints)) return undefined
  const out: Array<[number, number]> = []
  for (const pt of rawPoints) {
    if (Array.isArray(pt) && pt.length >= 2) {
      const x = Number(pt[0])
      const y = Number(pt[1])
      if (Number.isFinite(x) && Number.isFinite(y)) out.push([x, y])
    } else if (isRecord(pt)) {
      const x = Number(pt.x)
      const y = Number(pt.y)
      if (Number.isFinite(x) && Number.isFinite(y)) out.push([x, y])
    }
  }
  return out.length > 0 ? out : undefined
}

function normalizeIconNodeBindings(rawBindings: unknown): Array<Record<string, unknown>> | undefined {
  if (!Array.isArray(rawBindings)) return undefined
  const out: Array<Record<string, unknown>> = []
  for (const item of rawBindings) {
    if (!isRecord(item)) continue
    const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : nextId('pbind-ai')
    const property = String(item.property ?? item.target ?? 'value').trim() || 'value'
    let sourceType = typeof item.sourceType === 'string' ? item.sourceType.trim() : undefined
    let sourceId = typeof item.sourceId === 'string' ? item.sourceId.trim() : undefined
    if (sourceType === 'property') sourceType = 'attr'
    if ((!sourceType || sourceType === 'attr') && sourceId) {
      sourceType = 'attr'
      sourceId = sourceId
        .split(',')
        .map((token) => {
          const clean = token.trim().replace(/^(?:attr:|a:|attr@)/, '')
          return clean ? `attr@${clean}` : ''
        })
        .filter(Boolean)
        .join(',')
    }
    out.push({
      ...item,
      id,
      property,
      ...(sourceType ? { sourceType } : {}),
      ...(sourceId ? { sourceId } : {}),
    })
  }
  return out
}

function normalizeConditionOperator(op: unknown): '=' | '!=' | '<' | '<=' | '>' | '>=' {
  const raw = String(op ?? '=').trim()
  if (raw === '==' || raw === '===' || raw === '=') return '='
  if (raw === '!=' || raw === '!==' || raw === '<>') return '!='
  if (raw === '<' || raw === '<=' || raw === '>' || raw === '>=') return raw
  return '='
}

function normalizeAnimationEasing(raw: unknown): string {
  const val = String(raw ?? 'linear').trim()
  if (VALID_ANIM_EASINGS.has(val)) return val
  if (val === 'ease-in') return 'easeIn'
  if (val === 'ease-out') return 'easeOut'
  if (val === 'ease-in-out' || val === 'easeBoth') return 'easeInOut'
  return 'linear'
}

function normalizeIconAnimationRecord(
  raw: Record<string, unknown>,
  usedIds: Set<string>,
  knownPropKeys: Set<string>,
  nodeAliasMap: Map<string, string>,
): Record<string, unknown> {
  let id = typeof raw.id === 'string' ? raw.id.trim() : ''
  if (!id || usedIds.has(id)) id = nextId('anim-ai')
  usedIds.add(id)

  let type = String(raw.type ?? 'rotation').trim()
  let rawFrames = Array.isArray(raw.frames) ? raw.frames : undefined
  if (type === 'flow') {
    type = 'custom'
    if (!rawFrames || rawFrames.length === 0) {
      rawFrames = [
        {
          id: nextId('fr-ai'),
          durationMs: Math.max(100, Number(raw.durationMs) || 800),
          easing: 'linear',
          attrs: { flowBeginPercent: 1 },
        },
      ]
    }
  } else if (!VALID_ANIM_TYPES.has(type)) {
    type = 'custom'
  }

  let targetNodeId = typeof raw.targetNodeId === 'string' ? raw.targetNodeId.trim() : undefined
  if (targetNodeId) {
    if (nodeAliasMap.has(targetNodeId)) {
      targetNodeId = nodeAliasMap.get(targetNodeId)
    } else {
      const matched = findNode(targetNodeId)
      if (matched) targetNodeId = matched.id
    }
  }

  let condition: Array<Array<Record<string, unknown>>> | undefined
  if (Array.isArray(raw.condition) && raw.condition.length > 0) {
    const groups = Array.isArray(raw.condition[0])
      ? (raw.condition as unknown[])
      : [raw.condition]
    const normalizedGroups: Array<Array<Record<string, unknown>>> = []
    for (const group of groups) {
      if (!Array.isArray(group)) continue
      const rows: Array<Record<string, unknown>> = []
      for (const row of group) {
        if (!isRecord(row)) continue
        let v1 = row.value1 !== undefined && row.value1 !== null ? String(row.value1).trim() : ''
        if (v1) {
          const bare = v1.replace(/^(?:attr:|a:|attr@)/, '')
          if (v1.startsWith('a:') || v1.startsWith('attr@') || knownPropKeys.has(bare)) {
            v1 = `attr:${bare}`
          }
        }
        const v2 = row.value2 !== undefined && row.value2 !== null ? String(row.value2) : ''
        rows.push({
          value1: v1,
          operator: normalizeConditionOperator(row.operator),
          value2: v2,
        })
      }
      if (rows.length > 0) normalizedGroups.push(rows)
    }
    if (normalizedGroups.length > 0) condition = normalizedGroups
  }

  const frames = rawFrames?.flatMap((item) => {
    if (!isRecord(item)) return []
    const frameId = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : nextId('fr-ai')
    const durationMs = Math.max(50, Number(item.durationMs) || 800)
    const easing = normalizeAnimationEasing(item.easing)
    const attrs: Record<string, string | number | boolean> = {}
    if (isRecord(item.attrs)) {
      for (const [k, v] of Object.entries(item.attrs)) {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          attrs[k] = v
        }
      }
    }
    const properties: Array<{ id: string; attr: string; value: string | number | boolean }> = []
    if (Array.isArray(item.properties)) {
      for (const prop of item.properties) {
        if (!isRecord(prop) || typeof prop.attr !== 'string' || !prop.attr.trim()) continue
        const val =
          typeof prop.value === 'string' || typeof prop.value === 'number' || typeof prop.value === 'boolean'
            ? prop.value
            : Number(prop.value) || 0
        properties.push({
          id: typeof prop.id === 'string' && prop.id.trim() ? prop.id.trim() : nextId('frp-ai'),
          attr: prop.attr.trim(),
          value: val,
        })
        if (!(prop.attr.trim() in attrs)) attrs[prop.attr.trim()] = val
      }
    }
    if (properties.length === 0) {
      for (const [k, v] of Object.entries(attrs)) {
        properties.push({ id: nextId('frp-ai'), attr: k, value: v })
      }
    }
    return [{ id: frameId, durationMs, easing, attrs, properties }]
  })

  const durationMs = Math.max(50, Number(raw.durationMs) || 1000)
  const triggerMode =
    typeof raw.triggerMode === 'string' &&
    ['none', 'auto', 'data', 'manual', 'expression', 'datasource'].includes(raw.triggerMode)
      ? raw.triggerMode
      : condition && condition.length > 0
        ? 'data'
        : 'auto'

  return {
    ...raw,
    id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'AI 动画',
    type,
    enabled: raw.enabled === false ? false : true,
    ...(targetNodeId ? { targetNodeId } : { targetNodeId: undefined }),
    triggerMode,
    durationMs,
    loop: raw.loop === 'once' ? 'once' : 'infinite',
    ...(condition ? { condition } : {}),
    ...(frames ? { frames } : {}),
  }
}

function buildIconNode(
  rawNode: unknown,
  usedIds: Set<string>,
  nodeAliasMap: Map<string, string>,
): Node2D {
  if (!isRecord(rawNode)) throw new Error('节点配置必须是对象')
  const raw: Record<string, unknown> = isRecord(rawNode.props)
    ? { ...rawNode, ...rawNode.props }
    : { ...rawNode }
  const type = String(raw.type ?? '').trim()
  if (!type || !VALID_NODE_TYPES.has(type)) {
    throw new Error(`不支持的组件类型: ${type || '(空)'}`)
  }
  const rawId = typeof raw.id === 'string' ? raw.id.trim() : ''
  const id = rawId && !usedIds.has(rawId) ? rawId : nextId('n2d-ai')
  usedIds.add(id)
  const name = String(raw.name ?? '').trim() || type

  if (raw.state === undefined && typeof raw.stateBind === 'string') {
    raw.state = raw.stateBind
  }
  if (raw.points !== undefined) {
    const pts = normalizePointsInput(raw.points)
    if (pts) raw.points = pts
    else delete raw.points
  }
  if (raw.bindings !== undefined) {
    raw.bindings = normalizeIconNodeBindings(raw.bindings)
  }
  if (Array.isArray(raw.animations)) {
    const animIds = new Set<string>()
    raw.animations = raw.animations
      .filter(isRecord)
      .map((a) => normalizeIconAnimationRecord(a, animIds, new Set(), nodeAliasMap))
  }

  const parsed = node2dSchema.safeParse({ ...raw, id, name, type })
  if (!parsed.success) {
    throw new Error(`节点「${name}」配置无效: ${parsed.error.issues[0]?.message ?? '未知错误'}`)
  }
  const node = parsed.data
  if (!node.layerId) {
    const layerId = useStudioStore.getState().document.layers?.[0]?.id
    if (layerId) node.layerId = layerId
  }
  if (rawId) nodeAliasMap.set(rawId, node.id)
  nodeAliasMap.set(node.name, node.id)
  return node
}

function setIconNodes(assetId: string, nodes: Node2D[], clearedExisting = false) {
  const studio = useStudioStore.getState()
  if (clearedExisting) {
    studio.setSelectedIds([])
  }
  studio.replaceDocument({ ...studio.document, nodes2d: nodes })
  useResourceStore.getState().updateAsset(assetId, { nodes2d: structuredClone(nodes) })
}

function applyIconNodesAction(
  action: CanvasAIAction,
  asset: ResourceAsset,
  nodeAliasMap: Map<string, string>,
): number {
  const current = useStudioStore.getState().document.nodes2d
  if (action.op === 'addNode') {
    const used = new Set(current.map((node) => node.id))
    const node = buildIconNode(isRecord(action.node) ? action.node : action, used, nodeAliasMap)
    setIconNodes(asset.id, [...current, node], false)
    return 1
  }
  const clearExisting = action.clearExisting === true
  const baseNodes = clearExisting ? [] : current
  const used = new Set(baseNodes.map((node) => node.id))
  const rawNodes = Array.isArray(action.nodes) ? action.nodes : []
  const added = rawNodes.map((raw) => buildIconNode(raw, used, nodeAliasMap))
  setIconNodes(asset.id, [...baseNodes, ...added], clearExisting)
  return added.length
}

function applyIconAssetAction(action: CanvasAIAction, asset: ResourceAsset) {
  const patch: Partial<ResourceAsset> = {}
  if (typeof action.name === 'string' && action.name.trim()) patch.name = action.name.trim()
  if (typeof action.category === 'string') patch.category = action.category.trim() || asset.category
  if (Array.isArray(action.tags)) {
    patch.tags = action.tags.filter((tag): tag is string => typeof tag === 'string')
  }
  if (typeof action.description === 'string') patch.description = action.description
  if (typeof action.width === 'number' && action.width >= 20) patch.width = action.width
  if (typeof action.height === 'number' && action.height >= 20) patch.height = action.height
  if (typeof action.defaultStateId === 'string') patch.defaultStateId = action.defaultStateId
  const iconCanvas = normalizeIconCanvas(asset, action.iconCanvas)
  if (iconCanvas) patch.iconCanvas = iconCanvas
  useResourceStore.getState().updateAsset(asset.id, patch)
}

function applyIconCanvasAction(action: CanvasAIAction, asset: ResourceAsset) {
  const patch: Partial<ResourceAsset> = {}
  if (typeof action.width === 'number' && action.width >= 20) patch.width = action.width
  if (typeof action.height === 'number' && action.height >= 20) patch.height = action.height
  const iconCanvas = normalizeIconCanvas(asset, isRecord(action.patch) ? action.patch : action)
  if (iconCanvas) patch.iconCanvas = iconCanvas
  useResourceStore.getState().updateAsset(asset.id, patch)
}

function applyIconStatesAction(action: CanvasAIAction, asset: ResourceAsset) {
  const rawStates = Array.isArray(action.states) ? action.states : []
  const mode = action.mode === 'replace' ? 'replace' : 'merge'
  const existing = mode === 'replace' ? [] : asset.states
  const usedIds = new Set(existing.map((state) => state.id))
  const incoming = rawStates.map((raw) => {
    if (!isRecord(raw)) throw new Error('状态配置必须是对象')
    const rawId = typeof raw.id === 'string' ? raw.id.trim() : ''
    const rawValue = typeof raw.value === 'string' ? raw.value.trim() : ''
    let id = rawId || rawValue
    if (!id || usedIds.has(id)) id = nextId('st-ai')
    usedIds.add(id)
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : rawValue || id
    const value = rawValue || rawId || name
    const parsed = resourceStateSchema.safeParse({ ...raw, id, name, value })
    if (!parsed.success) {
      throw new Error(`状态「${name}」配置无效: ${parsed.error.issues[0]?.message ?? '未知错误'}`)
    }
    return parsed.data
  })
  let states = [...existing]
  if (mode === 'replace') {
    states = incoming
  } else {
    for (const item of incoming) {
      const index = states.findIndex(
        (state) => state.id === item.id || getResourceStateValue(state) === getResourceStateValue(item),
      )
      if (index >= 0) states[index] = { ...states[index], ...item }
      else states.push(item)
    }
  }
  const requestedDefault =
    typeof action.defaultStateId === 'string' && action.defaultStateId.trim()
      ? action.defaultStateId.trim()
      : undefined
  const matchedDefault = requestedDefault
    ? states.find(
        (s) => s.id === requestedDefault || getResourceStateValue(s) === requestedDefault || s.name === requestedDefault,
      )
    : undefined
  const defaultStateId = matchedDefault
    ? matchedDefault.id
    : states.some(
          (state) =>
            state.id === asset.defaultStateId || getResourceStateValue(state) === asset.defaultStateId,
        )
      ? asset.defaultStateId
      : states[0]?.id
  useResourceStore.getState().updateAsset(asset.id, { states, defaultStateId })

  const activeTarget =
    typeof action.activeState === 'string' && action.activeState.trim()
      ? action.activeState.trim()
      : undefined
  if (activeTarget) {
    const resolved = states.find(
      (state) =>
        state.id === activeTarget ||
        state.name === activeTarget ||
        getResourceStateValue(state) === activeTarget,
    )
    useResourceStore
      .getState()
      .setActiveIconState(resolved ? getResourceStateValue(resolved) : activeTarget)
  } else {
    const updatedAsset = getEditingIconAsset()
    if (updatedAsset) {
      useResourceStore
        .getState()
        .setActiveIconState(getDefaultResourceStateValue(updatedAsset) ?? null)
    }
  }
}

function normalizeCustomPropType(raw: unknown, value: unknown): CustomPropertyType {
  const s = String(raw ?? '').trim().toLowerCase()
  if (VALID_PROP_TYPES.has(s)) return s as CustomPropertyType
  if (s === 'bool') return 'boolean'
  if (s === 'float' || s === 'double') return 'number'
  if (s === 'integer') return 'int'
  if (s === 'str' || s === 'text') return 'string'
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') return 'number'
  return 'string'
}

function applyIconDataBindingsAction(action: CanvasAIAction, asset: ResourceAsset) {
  const rawBindings = Array.isArray(action.dataBindings)
    ? action.dataBindings
    : Array.isArray(action.properties)
      ? action.properties
      : []
  const mode = action.mode === 'replace' ? 'replace' : 'merge'
  const incoming = rawBindings.map((raw) => {
    if (!isRecord(raw)) throw new Error('数据属性配置必须是对象')
    const key = String(raw.key ?? raw.name ?? '')
      .trim()
      .replace(/^(?:attr:|a:|attr@)/, '')
    if (!key) throw new Error('数据属性缺少 key')
    const rawVal = raw.value ?? raw.defaultValue
    const type = normalizeCustomPropType(raw.type ?? raw.dataType ?? raw.valueType, rawVal)
    const value =
      typeof rawVal === 'string' || typeof rawVal === 'number' || typeof rawVal === 'boolean'
        ? rawVal
        : type === 'boolean'
          ? false
          : type === 'number' || type === 'int' || type === 'percentage' || type === 'opacity' || type === 'angle'
            ? 0
            : ''
    const label = typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim() : key
    const parsed = customPropertySchema.safeParse({
      ...raw,
      key,
      label,
      type,
      value,
      bindable: raw.bindable === false ? false : true,
    })
    if (!parsed.success) {
      throw new Error(`数据属性「${key}」配置无效: ${parsed.error.issues[0]?.message ?? '未知错误'}`)
    }
    return parsed.data
  })
  let dataBindings = mode === 'replace' ? [] : [...asset.dataBindings]
  if (mode !== 'replace') {
    for (const item of incoming) {
      const index = dataBindings.findIndex((binding) => binding.key === item.key)
      if (index >= 0) dataBindings[index] = { ...dataBindings[index], ...item }
      else dataBindings.push(item)
    }
  } else {
    dataBindings = incoming
  }
  useResourceStore.getState().updateAsset(asset.id, { dataBindings })
}

function applyIconAnimationsAction(
  action: CanvasAIAction,
  asset: ResourceAsset,
  nodeAliasMap: Map<string, string>,
) {
  const rawAnimations = Array.isArray(action.animBindings)
    ? action.animBindings
    : Array.isArray(action.animations)
      ? action.animations
      : []
  const mode = action.mode === 'replace' ? 'replace' : 'merge'
  const existing = mode === 'replace' ? [] : asset.animBindings
  const usedIds = new Set(existing.map((animation) => animation.id))
  const knownPropKeys = new Set(asset.dataBindings.map((p) => p.key))

  const incoming = rawAnimations.map((raw) => {
    if (!isRecord(raw)) throw new Error('动画配置必须是对象')
    const normalized = normalizeIconAnimationRecord(raw, usedIds, knownPropKeys, nodeAliasMap)
    const parsed = nodeAnimationSchema.safeParse(normalized)
    if (!parsed.success) {
      throw new Error(
        `动画「${String(raw.name ?? normalized.id)}」配置无效: ${parsed.error.issues[0]?.message ?? '未知错误'}`,
      )
    }
    return parsed.data
  })
  let animBindings = [...existing]
  if (mode === 'replace') {
    animBindings = incoming
  } else {
    for (const item of incoming) {
      const index = animBindings.findIndex(
        (animation) => animation.id === item.id || animation.name === item.name,
      )
      if (index >= 0) animBindings[index] = { ...animBindings[index], ...item }
      else animBindings.push(item)
    }
  }
  useResourceStore.getState().updateAsset(asset.id, { animBindings })
}

function orderActionsForExecution(actions: CanvasAIAction[]): CanvasAIAction[] {
  if (!getEditingIconAsset()) return actions
  const nonAnim: CanvasAIAction[] = []
  const anims: CanvasAIAction[] = []
  for (const action of actions) {
    if (action.op === 'setIconAnimations') anims.push(action)
    else nonAnim.push(action)
  }
  return [...nonAnim, ...anims]
}

export async function applyCanvasAIActions(
  actions: CanvasAIAction[],
  assets: AIAsset[] = [],
): Promise<ApplyCanvasActionsResult> {
  let applied = 0
  const errors: string[] = []
  const warnings: string[] = []
  const nodeAliasMap = new Map<string, string>()
  const orderedActions = orderActionsForExecution(actions)

  for (const action of orderedActions) {
    try {
      switch (action.op) {
        case 'addNode': {
          const iconAsset = getEditingIconAsset()
          if (iconAsset) {
            applied += applyIconNodesAction(action, iconAsset, nodeAliasMap)
          } else {
            await insertNodeFromAction(action, assets)
            applied += 1
          }
          break
        }
        case 'addNodes': {
          const iconAsset = getEditingIconAsset()
          if (iconAsset) {
            applied += applyIconNodesAction(action, iconAsset, nodeAliasMap)
            break
          }
          const nodes = Array.isArray(action.nodes) ? action.nodes : []
          for (const node of nodes) {
            if (!isRecord(node)) {
              warnings.push('批量添加操作中跳过无效节点')
              continue
            }
            try {
              await insertNodeFromAction({ ...action, op: 'addNode', node }, assets)
              applied += 1
            } catch (error) {
              errors.push(error instanceof Error ? error.message : String(error))
            }
          }
          break
        }
        case 'updateNode': {
          const targetKey = action.nodeId ?? action.name ?? action.target
          const mappedKey =
            typeof targetKey === 'string' && nodeAliasMap.has(targetKey)
              ? nodeAliasMap.get(targetKey)
              : targetKey
          const node = findNode(mappedKey)
          if (!node) throw new Error(`未找到节点: ${String(targetKey ?? '')}`)
          const rawPatch = isRecord(action.patch) ? action.patch : isRecord(action.node) ? action.node : {}
          const patch = filterNodePatch(rawPatch)
          if (rawPatch.points !== undefined) {
            const pts = normalizePointsInput(rawPatch.points)
            if (pts) patch.points = pts
          }
          if (rawPatch.bindings !== undefined && getEditingIconAsset()) {
            patch.bindings = normalizeIconNodeBindings(rawPatch.bindings) as Node2D['bindings']
          }
          if (isRecord(rawPatch.widgetConfig)) {
            patch.widgetConfig = {
              ...(node.widgetConfig ?? {}),
              ...(rawPatch.widgetConfig as Record<string, unknown>),
            } as Node2D['widgetConfig']
          }
          if (typeof patch.type === 'string' && !VALID_NODE_TYPES.has(patch.type)) {
            delete patch.type
            warnings.push(`跳过不支持的组件类型: ${String(rawPatch.type)}`)
          }
          useStudioStore.getState().updateNode2D(node.id, patch)
          applied += 1
          break
        }
        case 'deleteNode': {
          const node = findNode(action.nodeId ?? action.name ?? action.target)
          if (!node) throw new Error(`未找到节点: ${String(action.nodeId ?? action.name ?? '')}`)
          useStudioStore.getState().deleteNode2D(node.id)
          applied += 1
          break
        }
        case 'addBinding': {
          const targetKey = action.nodeId ?? action.name ?? action.target
          const mappedKey =
            typeof targetKey === 'string' && nodeAliasMap.has(targetKey)
              ? nodeAliasMap.get(targetKey)
              : targetKey
          const node = findNode(mappedKey)
          if (!node) throw new Error(`未找到节点: ${String(targetKey ?? '')}`)
          const rawBinding = isRecord(action.binding) ? action.binding : action
          const bindingId = String(rawBinding.id ?? nextId('bind-ai'))
          let binding: Record<string, unknown> = {
            ...rawBinding,
            id: bindingId,
            property: rawBinding.property ?? action.property ?? 'value',
            sourceType: rawBinding.sourceType ?? action.sourceType ?? (getEditingIconAsset() ? 'attr' : 'dataset'),
          }
          delete binding.op
          delete binding.nodeId
          if (getEditingIconAsset()) {
            const normalizedList = normalizeIconNodeBindings([binding])
            if (normalizedList && normalizedList[0]) binding = normalizedList[0]
          }
          const current = node.bindings ?? []
          const next = current.some((item) => item.id === bindingId)
            ? current.map((item) => (item.id === bindingId ? { ...item, ...binding } : item))
            : [...current, binding]
          useStudioStore.getState().updateNode2D(node.id, { bindings: next as Node2D['bindings'] })
          applied += 1
          break
        }
        case 'setEventAction': {
          const node = findNode(action.nodeId ?? action.name ?? action.target)
          if (!node) throw new Error(`未找到节点: ${String(action.nodeId ?? action.name ?? '')}`)
          const trigger = String(action.trigger ?? action.event ?? 'click').trim() || 'click'
          const rawAction = isRecord(action.action) ? action.action : action
          const eventAction = {
            ...rawAction,
            id: String(rawAction.id ?? nextId('act-ai')),
            label: String(rawAction.label ?? rawAction.type ?? 'AI 动作'),
            type: String(rawAction.type ?? 'customEvent'),
            params: isRecord(rawAction.params) ? rawAction.params : {},
          }
          const current = node.interactiveActions ?? {}
          const list = current[trigger] ?? []
          const next = list.some((item) => item.id === eventAction.id)
            ? list.map((item) => (item.id === eventAction.id ? { ...item, ...eventAction } : item))
            : [...list, eventAction]
          useStudioStore.getState().updateNode2D(node.id, {
            interactiveActions: {
              ...current,
              [trigger]: next as NonNullable<Node2D['interactiveActions']>[string],
            },
          })
          applied += 1
          break
        }
        case 'addLayer': {
          const name = String(action.name ?? 'AI 图层').trim() || 'AI 图层'
          const opts = isRecord(action.options) ? action.options : {}
          const options = isRecord(action.layer) ? action.layer : opts
          useStudioStore.getState().addLayer(name, {
            color:
              typeof action.color === 'string'
                ? action.color
                : typeof options.color === 'string'
                  ? options.color
                  : undefined,
            visible: typeof options.visible === 'boolean' ? options.visible : undefined,
            locked: typeof options.locked === 'boolean' ? options.locked : undefined,
          })
          applied += 1
          break
        }
        case 'setCanvasConfig': {
          const rawPatch = isRecord(action.patch) ? action.patch : action
          const patch: Record<string, unknown> = {}
          for (const [key, value] of Object.entries(rawPatch)) {
            if (CANVAS_FIELDS.has(key)) patch[key] = value
          }
          useStudioStore.getState().updateCanvas2D(patch as Partial<Canvas2DConfig>)
          applied += 1
          break
        }
        case 'addImage':
        case 'addSvg': {
          addImageNode(action, assets)
          applied += 1
          break
        }
        case 'setIconAsset': {
          applyIconAssetAction(action, requireIconAsset())
          applied += 1
          break
        }
        case 'setIconCanvas': {
          applyIconCanvasAction(action, requireIconAsset())
          applied += 1
          break
        }
        case 'setIconStates': {
          applyIconStatesAction(action, requireIconAsset())
          applied += 1
          break
        }
        case 'setIconDataBindings': {
          applyIconDataBindingsAction(action, requireIconAsset())
          applied += 1
          break
        }
        case 'setIconAnimations': {
          applyIconAnimationsAction(action, requireIconAsset(), nodeAliasMap)
          applied += 1
          break
        }
        case 'insertResource': {
          const resourceRef = isRecord(action.resource) ? action.resource : action
          const assetId = String(
            resourceRef.assetId ?? resourceRef.id ?? action.assetId ?? action.id ?? '',
          ).trim()
          const assetName = String(
            resourceRef.name ?? action.resourceName ?? action.name ?? '',
          ).trim()
          const resourceStore = useResourceStore.getState()
          let asset = resourceStore.assets.find(
            (item) => (assetId && item.id === assetId) || (assetName && item.name === assetName),
          )
          if (!asset && assetId) {
            asset = (await resourceStore.loadAssetForDesign(assetId)) ?? undefined
          }
          if (!asset) throw new Error(`未找到资源: ${assetId || assetName}`)
          const x = Number(action.x ?? resourceRef.x ?? 120)
          const y = Number(action.y ?? resourceRef.y ?? 120)
          const before = new Set(useStudioStore.getState().document.nodes2d.map((node) => node.id))
          useStudioStore.getState().instantiateResourceAsset(asset, { x, y })
          const id = captureNewNodeId(before)
          if (id) {
            const patch: Partial<Node2D> = {}
            if (action.name || resourceRef.name) patch.name = String(action.name ?? resourceRef.name)
            if (action.x !== undefined || resourceRef.x !== undefined) {
              patch.x = Number(action.x ?? resourceRef.x) || 0
            }
            if (action.y !== undefined || resourceRef.y !== undefined) {
              patch.y = Number(action.y ?? resourceRef.y) || 0
            }
            if (action.width !== undefined || resourceRef.width !== undefined) {
              patch.width = Math.max(1, Number(action.width ?? resourceRef.width) || 1)
            }
            if (action.height !== undefined || resourceRef.height !== undefined) {
              patch.height = Math.max(1, Number(action.height ?? resourceRef.height) || 1)
            }
            if (Object.keys(patch).length > 0) useStudioStore.getState().updateNode2D(id, patch)
          }
          applied += 1
          break
        }
        default:
          errors.push(`不支持的 action: ${action.op}`)
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error))
    }
  }
  const iconAsset = getEditingIconAsset()
  if (iconAsset) {
    const nodes = useStudioStore.getState().document.nodes2d
    useResourceStore.getState().updateAsset(iconAsset.id, { nodes2d: structuredClone(nodes) })
  }
  return { applied, errors, warnings }
}
