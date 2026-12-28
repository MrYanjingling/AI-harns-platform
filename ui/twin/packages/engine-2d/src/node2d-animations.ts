import type {
  CustomProperty,
  Node2D,
  NodeAnimation,
  NodeAnimationConditionRow,
  NodeAnimationFrame,
  ResourceAsset,
} from '@twin-studio/schema'

export interface RuntimeNodeAnimPlayState {
  nodeId: string
  animId: string
  animName: string
  status: 'playing' | 'paused' | 'stopped'
  /** 当前播放段起点时间戳（performance.now()） */
  startedAtMs: number
  /** 已累计的动画毫秒进度（已乘倍速，用于暂停/恢复/调速） */
  accumulatedMs: number
  /** 播放倍速（默认 1） */
  speed: number
  /** 是否倒放 */
  backward: boolean
  /** 停止时是否保留在最后一帧 */
  seekToEnd?: boolean
  /** 系列群控标识 */
  seriesId?: string
}

export interface PreviewingNodeAnimation {
  nodeId: string
  animId: string
  startedAtMs: number
}

export interface ResolvedNodeAnimEntry {
  anim: NodeAnimation
  elapsedMs: number
  backward?: boolean
  forceEndFrame?: boolean
}

export const PATH_CANDIDATE_NODE_2D_TYPES = new Set<string>([
  'line',
  'polyline',
  'pipe',
  'pipe2d',
  'pipe-elbow',
  'pipe-tee',
  'bus-line',
  'edge',
  'cross-line',
  'irregular',
  'polygon',
  'arrow',
  'double-arrow',
  'two-way-arrow',
])

export function makeRuntimeAnimKey(nodeId: string, animId: string): string {
  return `${nodeId}::${animId}`
}

/**
 * 合并 2D 图标/面板资源定义属性与实例覆盖值（资产定义顺序/类型为准，实例保留覆盖值）
 */
export function getResourceInstanceEffectiveProperties(
  node: Node2D,
  resourceAssets: ResourceAsset[] = [],
): CustomProperty[] {
  const instanceProps = node.customProperties ?? []
  if (node.type !== 'resource-instance' || !node.resourceAssetId) return instanceProps
  const asset = resourceAssets.find((a) => a.id === node.resourceAssetId)
  const defs = asset?.dataBindings ?? []
  if (defs.length === 0) return instanceProps
  const instMap = new Map(instanceProps.map((prop) => [prop.key, prop]))
  const merged = defs.map((def) => {
    const inst = instMap.get(def.key)
    return inst ? { ...def, value: inst.value } : def
  })
  const defKeys = new Set(defs.map((def) => def.key))
  return [...merged, ...instanceProps.filter((prop) => !defKeys.has(prop.key))]
}

/**
 * 汇总 2D 节点上的全部动画（含画布节点级 animations 与 2D 图标资源自带的顶层 animBindings）
 * 图标/面板资源自带动画以资源库当前定义为准，实例仅保留自身新增的独立动画。
 */
export function collectNode2DAnimations(
  node: Node2D,
  resourceAssets: ResourceAsset[] = [],
  includeChildScopedBindings = false,
): NodeAnimation[] {
  const own = node.animations ?? []
  if (node.type !== 'resource-instance' || !node.resourceAssetId) {
    return own
  }
  const asset = resourceAssets.find((a) => a.id === node.resourceAssetId)
  const assetBindings = asset?.animBindings ?? []
  void includeChildScopedBindings
  const assetIds = new Set(assetBindings.map((a) => a.id))
  const assetNames = new Set(assetBindings.map((a) => a.name.trim()).filter(Boolean))
  const ownSpecific = own.filter(
    (a) => !assetIds.has(a.id) && !(a.name && assetNames.has(a.name.trim())),
  )
  return [...assetBindings, ...ownSpecific]
}

/**
 * 判断 2D 组件是否支持旋转动画（对齐 CDP 渲染边界：依附端点的连线与嵌入视图不参与节点旋转）
 */
export function canNode2DRotate(node: Node2D): boolean {
  if (node.type === 'edge2d' || node.type === 'embed-view') return false
  if ((node.type === 'edge' || node.type === 'cross-line') && Boolean(node.sourceId && node.targetId)) {
    return false
  }
  return true
}

export function getNodeAnimationCycleMs(anim: NodeAnimation): number {
  if (anim.type === 'custom') {
    if (anim.frames && anim.frames.length > 0) {
      return anim.frames.reduce((sum, f) => sum + Math.max(50, f.durationMs), 0)
    }
    if (anim.customFrames && anim.customFrames.length > 0) {
      const totalFrames = Math.max(1, anim.totalFrames ?? 200)
      if (anim.durationMs && anim.durationMs !== 1000 && anim.durationMs !== 1200) {
        return Math.max(100, anim.durationMs)
      }
      return Math.max(200, Math.round((totalFrames / 60) * 1000))
    }
  }
  const dur = Math.max(50, anim.durationMs || 1000)
  const interval =
    anim.type === 'blink' || anim.type === 'blend' || anim.type === 'throb' || anim.type === 'heartbeat'
      ? Math.max(0, anim.intervalMs ?? 0)
      : 0
  return dur + interval
}

export function applyAnimEasing(t: number, easing?: string): number {
  const c = Math.max(0, Math.min(1, t))
  if (!easing || easing === 'linear') return c
  if (easing === 'easeIn') return c * c
  if (easing === 'easeOut') return 1 - (1 - c) * (1 - c)
  if (easing === 'easeInOut') return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2
  if (easing === 'Quart.easeIn') return c * c * c * c
  if (easing === 'Quart.easeOut') return 1 - Math.pow(1 - c, 4)
  return c
}

export function parseCssRgba(color: string | undefined): [number, number, number, number] | null {
  if (!color) return null
  const trimmed = color.trim()
  if (!trimmed || trimmed === 'transparent' || trimmed === 'none') return null
  if (trimmed.startsWith('#')) {
    const clean = trimmed.slice(1)
    if (clean.length === 3) {
      const r = parseInt(clean[0]! + clean[0]!, 16)
      const g = parseInt(clean[1]! + clean[1]!, 16)
      const b = parseInt(clean[2]! + clean[2]!, 16)
      if ([r, g, b].some(Number.isNaN)) return null
      return [r, g, b, 1]
    }
    if (clean.length === 6 || clean.length === 8) {
      const r = parseInt(clean.slice(0, 2), 16)
      const g = parseInt(clean.slice(2, 4), 16)
      const b = parseInt(clean.slice(4, 6), 16)
      const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1
      if ([r, g, b, a].some(Number.isNaN)) return null
      return [r, g, b, a]
    }
    return null
  }
  const match = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i)
  if (match) {
    const r = Number(match[1])
    const g = Number(match[2])
    const b = Number(match[3])
    const a = match[4] !== undefined ? Number(match[4]) : 1
    if ([r, g, b, a].some(Number.isNaN)) return null
    return [r, g, b, Math.max(0, Math.min(1, a))]
  }
  return null
}

export function lerpCssColor(fromColor: string, toColor: string, t: number): string {
  const c = Math.max(0, Math.min(1, t))
  const ra = parseCssRgba(fromColor)
  const rb = parseCssRgba(toColor)
  if (!ra && !rb) return c < 0.5 ? fromColor : toColor
  const a = ra ?? (rb ? ([rb[0], rb[1], rb[2], 0] as [number, number, number, number]) : [56, 189, 248, 1])
  const b = rb ?? (ra ? ([ra[0], ra[1], ra[2], 0] as [number, number, number, number]) : [255, 0, 0, 1])
  const r = Math.round(a[0] + (b[0] - a[0]) * c)
  const g = Math.round(a[1] + (b[1] - a[1]) * c)
  const bl = Math.round(a[2] + (b[2] - a[2]) * c)
  const alpha = Number((a[3] + (b[3] - a[3]) * c).toFixed(3))
  return alpha >= 0.999 ? `rgb(${r}, ${g}, ${bl})` : `rgba(${r}, ${g}, ${bl}, ${alpha})`
}

function ensureVisualCenterAnchor(node: Node2D): Node2D {
  if (node.anchorX !== undefined || node.anchorY !== undefined) {
    return node
  }
  const w = Math.max(20, node.width)
  const h = Math.max(20, node.height)
  const sx = node.scaleX ?? 1
  const sy = node.scaleY ?? 1
  const rad = ((node.rotation ?? 0) * Math.PI) / 180
  const dx = w * 0.5 * sx
  const dy = h * 0.5 * sy
  const cx = node.x + dx * Math.cos(rad) - dy * Math.sin(rad)
  const cy = node.y + dx * Math.sin(rad) + dy * Math.cos(rad)
  return {
    ...node,
    x: cx,
    y: cy,
    anchorX: 0.5,
    anchorY: 0.5,
  }
}

function extractPathWorldPoints(pathNode: Node2D, allNodes: Node2D[]): Array<[number, number]> {
  if (pathNode.points && pathNode.points.length >= 2) {
    const ox = pathNode.anchorX !== undefined ? Math.max(20, pathNode.width) * pathNode.anchorX : 0
    const oy = pathNode.anchorY !== undefined ? Math.max(20, pathNode.height) * pathNode.anchorY : 0
    const sx = pathNode.scaleX ?? 1
    const sy = pathNode.scaleY ?? 1
    const rad = ((pathNode.rotation ?? 0) * Math.PI) / 180
    const cos = Math.cos(rad)
    const sin = Math.sin(rad)
    const worldPts: Array<[number, number]> = pathNode.points.map((pt) => {
      const lx = ((pt[0] ?? 0) - ox) * sx
      const ly = ((pt[1] ?? 0) - oy) * sy
      return [pathNode.x + lx * cos - ly * sin, pathNode.y + lx * sin + ly * cos]
    })
    if ((pathNode.type === 'irregular' || pathNode.type === 'polygon') && pathNode.closePath !== false && worldPts.length >= 3) {
      worldPts.push([worldPts[0]![0], worldPts[0]![1]])
    }
    return worldPts
  }

  if ((pathNode.type === 'edge' || pathNode.type === 'cross-line') && pathNode.sourceId && pathNode.targetId) {
    const src = allNodes.find((n) => n.id === pathNode.sourceId)
    const dst = allNodes.find((n) => n.id === pathNode.targetId)
    if (src && dst) {
      const scx = src.x - (src.anchorX ?? 0) * src.width + src.width * (pathNode.edgeSourceAnchorX ?? 0.5)
      const scy = src.y - (src.anchorY ?? 0) * src.height + src.height * (pathNode.edgeSourceAnchorY ?? 0.5)
      const dcx = dst.x - (dst.anchorX ?? 0) * dst.width + dst.width * (pathNode.edgeTargetAnchorX ?? 0.5)
      const dcy = dst.y - (dst.anchorY ?? 0) * dst.height + dst.height * (pathNode.edgeTargetAnchorY ?? 0.5)
      return [
        [scx, scy],
        [dcx, dcy],
      ]
    }
  }

  const w = Math.max(20, pathNode.width)
  const h = Math.max(20, pathNode.height)
  const ox = pathNode.anchorX !== undefined ? w * pathNode.anchorX : 0
  const oy = pathNode.anchorY !== undefined ? h * pathNode.anchorY : 0
  const rad = ((pathNode.rotation ?? 0) * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const toWorld = (lx: number, ly: number): [number, number] => {
    const dx = lx - ox
    const dy = ly - oy
    return [pathNode.x + dx * cos - dy * sin, pathNode.y + dx * sin + dy * cos]
  }
  return [toWorld(0, h / 2), toWorld(w, h / 2)]
}

function sampleWorldPath(
  pts: Array<[number, number]>,
  progress: number,
): { x: number; y: number; tangentDeg: number } | null {
  if (pts.length < 2) return null
  const segLengths: number[] = []
  let totalLen = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1]![0] - pts[i]![0], pts[i + 1]![1] - pts[i]![1])
    segLengths.push(len)
    totalLen += len
  }
  if (totalLen <= 0.001) {
    return { x: pts[0]![0], y: pts[0]![1], tangentDeg: 0 }
  }
  const clamped = Math.max(0, Math.min(1, progress))
  const targetDist = clamped * totalLen
  let acc = 0
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i]!
    if (segLen <= 0) continue
    if (targetDist <= acc + segLen || i === segLengths.length - 1) {
      const localT = Math.max(0, Math.min(1, (targetDist - acc) / segLen))
      const [x1, y1] = pts[i]!
      const [x2, y2] = pts[i + 1]!
      const tangentDeg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
      return {
        x: x1 + (x2 - x1) * localT,
        y: y1 + (y2 - y1) * localT,
        tangentDeg,
      }
    }
    acc += segLen
  }
  const last = pts[pts.length - 1]!
  return { x: last[0], y: last[1], tangentDeg: 0 }
}

function applyCustomKeyframeTracks(
  node: Node2D,
  anim: NodeAnimation,
  progressT: number,
): Node2D {
  const customFrames = anim.customFrames
  if (!customFrames || customFrames.length === 0) return node
  const totalFrames = Math.max(1, anim.totalFrames ?? 200)
  const currentFrame = Math.max(0, Math.min(totalFrames, progressT * totalFrames))

  const grouped = new Map<string, Array<{ frame: number; numVal: number; strVal: string; easing: string }>>()
  for (const item of customFrames) {
    if (!item.attr) continue
    const list = grouped.get(item.attr) ?? []
    list.push({
      frame: Math.max(0, Number(item.frame) || 0),
      numVal: Number(item.value),
      strVal: item.value,
      easing: item.easing || 'linear',
    })
    grouped.set(item.attr, list)
  }
  if (grouped.size === 0) return node

  let out = { ...node }
  let nextCustomProps = out.customProperties ? [...out.customProperties] : undefined

  const getBaseNumericValue = (attr: string): number => {
    if (attr === 'x_p') return out.x
    if (attr === 'y_p') return out.y
    if (attr === 'y_r') return out.rotation ?? 0
    if (attr === 'x_size') return out.width
    if (attr === 'y_size') return out.height
    if (attr.startsWith('custom:')) {
      const key = attr.slice('custom:'.length)
      const hit = nextCustomProps?.find((p) => p.key === key)
      return Number(hit?.value) || 0
    }
    return 0
  }

  for (const [attr, rawList] of grouped.entries()) {
    const frames = [...rawList].sort((a, b) => a.frame - b.frame)
    const baseVal = getBaseNumericValue(attr)
    let interpolated = baseVal

    if (currentFrame <= frames[0]!.frame) {
      const first = frames[0]!
      if (first.frame <= 0 || Number.isNaN(first.numVal)) {
        interpolated = Number.isNaN(first.numVal) ? baseVal : first.numVal
      } else {
        const p = applyAnimEasing(currentFrame / first.frame, first.easing)
        interpolated = baseVal + (first.numVal - baseVal) * p
      }
    } else if (currentFrame >= frames[frames.length - 1]!.frame) {
      const last = frames[frames.length - 1]!
      interpolated = Number.isNaN(last.numVal) ? baseVal : last.numVal
    } else {
      for (let i = 0; i < frames.length - 1; i++) {
        const cur = frames[i]!
        const nxt = frames[i + 1]!
        if (currentFrame >= cur.frame && currentFrame <= nxt.frame) {
          const span = Math.max(1e-6, nxt.frame - cur.frame)
          const p = applyAnimEasing((currentFrame - cur.frame) / span, nxt.easing)
          const v0 = Number.isNaN(cur.numVal) ? baseVal : cur.numVal
          const v1 = Number.isNaN(nxt.numVal) ? v0 : nxt.numVal
          interpolated = v0 + (v1 - v0) * p
          break
        }
      }
    }

    if (attr === 'x_p') {
      out.x = interpolated
    } else if (attr === 'y_p') {
      out.y = interpolated
    } else if (attr === 'y_r') {
      if (canNode2DRotate(out)) {
        out = ensureVisualCenterAnchor(out)
        out.rotation = interpolated
      }
    } else if (attr === 'x_size') {
      out.width = Math.max(1, interpolated)
    } else if (attr === 'y_size') {
      out.height = Math.max(1, interpolated)
    } else if (attr.startsWith('custom:')) {
      const key = attr.slice('custom:'.length)
      if (nextCustomProps) {
        nextCustomProps = nextCustomProps.map((p) =>
          p.key === key
            ? {
                ...p,
                value: p.type === 'string' ? String(Math.round(interpolated * 100) / 100) : interpolated,
              }
            : p,
        )
      }
    }
  }

  if (nextCustomProps) {
    out.customProperties = nextCustomProps
  }
  return out
}

export function isDataDrivenNodeAnimation(anim: Pick<NodeAnimation, 'triggerMode'>): boolean {
  return anim.triggerMode === 'data' || anim.triggerMode === 'datasource' || anim.triggerMode === 'expression'
}

export function isAttributeDrivenNodeAnimation(
  anim: Pick<
    NodeAnimation,
    'type' | 'rotationAttr' | 'opacityAttr' | 'scaleAttr' | 'yAttr' | 'blendAttr' | 'frames'
  >,
): boolean {
  if (
    anim.rotationAttr ||
    anim.opacityAttr ||
    anim.scaleAttr ||
    anim.yAttr ||
    anim.blendAttr
  ) {
    return true
  }
  return Boolean(
    anim.type === 'custom' &&
      anim.frames?.some((frame) => (frame.properties ?? []).some((prop) => prop.attr.trim() !== '')),
  )
}

function resolveConditionOperand(
  raw: string | undefined,
  node: Node2D,
  sceneProperties: CustomProperty[],
  datasetData: Record<string, unknown>,
): unknown {
  if (raw === undefined) return undefined
  const token = String(raw).trim()
  if (!token) return undefined
  if (token.startsWith('attr:') || token.startsWith('a:') || token.startsWith('attr@')) {
    const key = token.replace(/^(?:attr:|a:|attr@)/, '')
    const nodeProp = node.customProperties?.find((p) => p.key === key)
    if (nodeProp) return nodeProp.value
    if (key in datasetData) return datasetData[key]
    const sceneProp = sceneProperties.find((p) => p.key === key)
    if (sceneProp) return sceneProp.value
    return undefined
  }
  return raw
}

function compareConditionValues(left: unknown, op: NodeAnimationConditionRow['operator'], right: unknown): boolean {
  const ls = String(left)
  const rs = String(right)
  if (op === '=') return ls === rs
  if (op === '!=') return ls !== rs
  const ln = Number(left)
  const rn = Number(right)
  if (left !== '' && right !== '' && left !== undefined && right !== undefined && !Number.isNaN(ln) && !Number.isNaN(rn)) {
    if (op === '<') return ln < rn
    if (op === '<=') return ln <= rn
    if (op === '>') return ln > rn
    if (op === '>=') return ln >= rn
  }
  if (op === '<') return ls < rs
  if (op === '<=') return ls <= rs
  if (op === '>') return ls > rs
  if (op === '>=') return ls >= rs
  return false
}

function evaluateStructuredCondition(
  node: Node2D,
  anim: NodeAnimation,
  sceneProperties: CustomProperty[],
  datasetData: Record<string, unknown>,
): boolean | null {
  const groups = anim.condition
  if (!groups || groups.length === 0) return null
  let hasAnyRow = false
  for (const group of groups) {
    if (!group || group.length === 0) continue
    let groupMatch = true
    let groupHasRow = false
    for (const row of group) {
      const v1 = row.value1?.trim() ?? ''
      const v2 = row.value2?.trim() ?? ''
      if (!v1 && !v2) continue
      groupHasRow = true
      hasAnyRow = true
      const leftVal = resolveConditionOperand(row.value1, node, sceneProperties, datasetData)
      const rightVal = resolveConditionOperand(row.value2, node, sceneProperties, datasetData)
      if (!compareConditionValues(leftVal, row.operator ?? '=', rightVal)) {
        groupMatch = false
        break
      }
    }
    if (groupHasRow && groupMatch) return true
  }
  return hasAnyRow ? false : null
}

export function evaluateNodeAnimationCondition(
  node: Node2D,
  anim: NodeAnimation,
  sceneProperties: CustomProperty[] = [],
  datasetData: Record<string, unknown> = {},
): boolean {
  const structured = evaluateStructuredCondition(node, anim, sceneProperties, datasetData)

  if ((anim.triggerMode === 'data' || anim.triggerMode === 'datasource') && structured !== null) {
    return structured
  }

  if (anim.triggerMode === 'datasource' && anim.dataSourceId) {
    const propHit =
      node.customProperties?.find((p) => p.key === anim.dataSourceId) ??
      sceneProperties.find((p) => p.key === anim.dataSourceId)
    const leftVal = propHit !== undefined ? propHit.value : datasetData[anim.dataSourceId] ?? node.value
    const rightRaw = anim.compareValue ?? ''
    const op = anim.operator ?? '=='
    const leftNum = Number(leftVal)
    const rightNum = Number(rightRaw)
    const bothNumeric =
      leftVal !== '' &&
      rightRaw !== '' &&
      leftVal !== null &&
      leftVal !== undefined &&
      !Number.isNaN(leftNum) &&
      !Number.isNaN(rightNum)
    if (bothNumeric) {
      if (op === '==') return leftNum === rightNum
      if (op === '!=') return leftNum !== rightNum
      if (op === '>') return leftNum > rightNum
      if (op === '>=') return leftNum >= rightNum
      if (op === '<') return leftNum < rightNum
      if (op === '<=') return leftNum <= rightNum
    }
    const ls = String(leftVal ?? '')
    if (op === '==') return ls === rightRaw
    if (op === '!=') return ls !== rightRaw
    return false
  }

  if (anim.triggerMode === 'expression' && anim.expression?.trim()) {
    try {
      const propsObj: Record<string, unknown> = { value: node.value, text: node.text, checked: node.checked }
      for (const p of sceneProperties) propsObj[p.key] = p.value
      for (const p of node.customProperties ?? []) propsObj[p.key] = p.value
      for (const [key, value] of Object.entries(datasetData)) {
        if (key in propsObj) propsObj[key] = value
      }
      // 兼容 CDP 属性表达式语法（如 a:running == true）
      const normalizedExpression = anim.expression.replace(
        /\ba:([A-Za-z_$][\w$-]*)/g,
        (_, key: string) => `props[${JSON.stringify(key)}]`,
      )
      const fn = new Function(
        'props',
        'node',
        'datasets',
        `with (props) { return Boolean(${normalizedExpression}); }`,
      )
      return Boolean(fn(propsObj, node, datasetData))
    } catch {
      return false
    }
  }

  return false
}

/**
 * 解析当前帧某个 2D 节点上所有需要执行的动画条目及各自的已运行毫秒数
 */
export function resolveActiveNode2DAnimations(options: {
  node: Node2D
  mode: 'edit' | 'preview'
  nowMs: number
  globalElapsedMs: number
  activeAnimations?: NodeAnimation[]
  previewingAnim?: PreviewingNodeAnimation | null
  runtimeAnimStates?: Record<string, RuntimeNodeAnimPlayState>
  resourceAssets?: ResourceAsset[]
  sceneProperties?: CustomProperty[]
  datasetData?: Record<string, unknown>
}): ResolvedNodeAnimEntry[] {
  const {
    node,
    mode,
    nowMs,
    globalElapsedMs,
    activeAnimations = [],
    previewingAnim,
    runtimeAnimStates,
    resourceAssets = [],
    sceneProperties = [],
    datasetData = {},
  } = options

  const result: ResolvedNodeAnimEntry[] = []
  const conditionNode =
    node.type === 'resource-instance'
      ? { ...node, customProperties: getResourceInstanceEffectiveProperties(node, resourceAssets) }
      : node

  // 1. 图标设计器画布级传入的 activeAnimations 兼容
  for (const anim of activeAnimations) {
    if (!hasSymbolAnimationBridge(anim)) continue
    if (
      isDataDrivenNodeAnimation(anim) &&
      !evaluateNodeAnimationCondition(conditionNode, anim, sceneProperties, datasetData)
    ) {
      continue
    }
    result.push({ anim, elapsedMs: globalElapsedMs })
  }

  const candidates = collectNode2DAnimations(node, resourceAssets).filter(
    (anim) => node.type !== 'resource-instance' || hasSymbolAnimationBridge(anim),
  )
  if (candidates.length === 0) return result

  // 2. 编辑态：仅当用户在右侧「动画」面板点击了该节点某条动画的「预览」时播放
  if (mode === 'edit') {
    if (previewingAnim && previewingAnim.nodeId === node.id) {
      const hit = candidates.find((a) => a.id === previewingAnim.animId)
      if (hit) {
        if (
          isDataDrivenNodeAnimation(hit) &&
          !evaluateNodeAnimationCondition(conditionNode, hit, sceneProperties, datasetData)
        ) {
          return result
        }
        const elapsedMs = Math.max(0, nowMs - previewingAnim.startedAtMs)
        const cycleMs = getNodeAnimationCycleMs(hit)
        if (hit.loop === 'infinite' || elapsedMs <= cycleMs) {
          result.push({ anim: hit, elapsedMs })
        }
      }
    }
    return result
  }

  // 3. 预览运行态：结合 runtimeAnimStates（动画控制/脚本启停）与动画自身 triggerMode 判定
  for (const anim of candidates) {
    const byIdKey = makeRuntimeAnimKey(node.id, anim.id)
    const runtimeState =
      runtimeAnimStates?.[byIdKey] ??
      (anim.name
        ? Object.values(runtimeAnimStates ?? {}).find(
            (st) => st.nodeId === node.id && st.animName === anim.name,
          )
        : undefined)

    if (runtimeState) {
      if (runtimeState.status === 'stopped') {
        if (runtimeState.seekToEnd) {
          result.push({
            anim,
            elapsedMs: getNodeAnimationCycleMs(anim),
            backward: runtimeState.backward,
            forceEndFrame: true,
          })
        }
        continue
      }
      const rawElapsed =
        runtimeState.status === 'playing'
          ? runtimeState.accumulatedMs + Math.max(0, nowMs - runtimeState.startedAtMs) * runtimeState.speed
          : runtimeState.accumulatedMs
      const cycleMs = getNodeAnimationCycleMs(anim)
      if (anim.loop === 'once' && runtimeState.status === 'playing' && rawElapsed >= cycleMs) {
        // 单次动画自然播放完毕后自动复位（对齐 CDP loop=1 结束后的 clear 行为）
        continue
      }
      result.push({
        anim,
        elapsedMs: rawElapsed,
        backward: runtimeState.backward,
      })
      continue
    }

    if (anim.enabled === false) continue

    if (anim.triggerMode === 'auto') {
      const cycleMs = getNodeAnimationCycleMs(anim)
      if (anim.loop === 'once' && globalElapsedMs >= cycleMs) continue
      result.push({ anim, elapsedMs: globalElapsedMs })
    } else if (isDataDrivenNodeAnimation(anim)) {
      if (evaluateNodeAnimationCondition(conditionNode, anim, sceneProperties, datasetData)) {
        const cycleMs = getNodeAnimationCycleMs(anim)
        if (anim.loop === 'once' && globalElapsedMs >= cycleMs) continue
        result.push({ anim, elapsedMs: globalElapsedMs })
      }
    }
    // triggerMode === 'none' / 'manual'（「无」）：默认静止待命，等待交互事件「动画控制」或 rt / _anims 脚本触发
  }

  return result
}

type NodeBinding = NonNullable<Node2D['bindings']>[number]

function buildAnimationBaseAttrs(node: Node2D, sceneProperties: CustomProperty[]): Record<string, unknown> {
  const attrs: Record<string, unknown> = {}
  for (const prop of sceneProperties) attrs[prop.key] = prop.value
  for (const prop of node.customProperties ?? []) attrs[prop.key] = prop.value
  return attrs
}

function parseNodeBindingAttrKeys(binding: NodeBinding): string[] {
  if (!binding.sourceId) return []
  return binding.sourceId
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean)
    .map((key) => (key.startsWith('attr@') ? key.slice(5) : key))
}

function nodeHasAnimationBindingForAttr(node: Node2D, attr: string | undefined): boolean {
  const cleanAttr = attr?.trim().replace(/^(?:attr:|a:|attr@)/, '')
  if (!cleanAttr || !node.bindings || node.bindings.length === 0) return false
  return node.bindings.some(
    (binding) =>
      binding.sourceType !== 'dataset' &&
      !binding.datasetConfig &&
      parseNodeBindingAttrKeys(binding).includes(cleanAttr),
  )
}

const SYMBOL_FRAME_BUILTIN_ATTRS = new Set([
  'rotation',
  'opacity',
  'scale',
  'x_p',
  'y_p',
  'y_r',
  'x_size',
  'y_size',
])

function hasSymbolAnimationBridge(anim: NodeAnimation): boolean {
  if (anim.type === 'rotation') return Boolean(anim.rotationAttr?.trim())
  if (anim.type === 'blink') return Boolean(anim.opacityAttr?.trim())
  if (anim.type === 'blend') return Boolean(anim.blendAttr?.trim())
  if (anim.type === 'heartbeat' || anim.type === 'scale') return Boolean(anim.scaleAttr?.trim())
  if (anim.type === 'throb' || anim.type === 'position') return Boolean(anim.yAttr?.trim())
  if (anim.type === 'flow') return true
  if (anim.type === 'path') return Boolean(anim.pathNodeId?.trim())
  if (anim.type !== 'custom' || !anim.frames?.length) return false

  return anim.frames.some((frame) => {
    if (frame.properties?.some((prop) => prop.attr.trim() !== '')) return true
    return Object.keys(frame.attrs ?? {}).some((rawKey) => {
      const key = rawKey.trim().replace(/^(?:attr:|a:|attr@)/, '')
      return key !== '' && !SYMBOL_FRAME_BUILTIN_ATTRS.has(key)
    })
  })
}

function evaluateNodeBindingValue(
  binding: NodeBinding,
  attrMap: Record<string, unknown>,
  node: Node2D,
): unknown {
  const keys = parseNodeBindingAttrKeys(binding)
  const expression = (binding.expression ?? '').trim()
  if (keys.length === 0 && !expression) return undefined
  const values = keys.map((key) => attrMap[key])
  if (!expression || expression === 'return v1;' || expression === 'return v1') return values[0]
  try {
    const dataApi = {
      id: node.id,
      name: node.name,
      a: (key: string) => attrMap[key],
      getAttr: (key: string) => attrMap[key],
    }
    const argNames = ['data', 'view', ...keys.map((_, idx) => `v${idx + 1}`)]
    const fn = new Function(...argNames, expression) as (...args: unknown[]) => unknown
    return fn(dataApi, {}, ...values)
  } catch {
    return undefined
  }
}

function patchAnimatedBindingField(out: Node2D, property: string, value: unknown): Node2D {
  const prop = property.trim()
  if (!prop) return out
  if (prop.startsWith('widgetConfig.')) {
    const subKey = prop.slice('widgetConfig.'.length)
    const prev = (out.widgetConfig ?? {}) as Record<string, unknown>
    return { ...out, widgetConfig: { ...prev, [subKey]: value } as Node2D['widgetConfig'] }
  }
  if (prop.startsWith('chartConfig.')) {
    const subKey = prop.slice('chartConfig.'.length)
    const prev = (out.chartConfig ?? {}) as Record<string, unknown>
    return { ...out, chartConfig: { ...prev, [subKey]: value } as Node2D['chartConfig'] }
  }
  if (prop.startsWith('a:')) {
    const key = prop.slice(2)
    if (!out.customProperties?.some((item) => item.key === key)) return out
    return {
      ...out,
      customProperties: out.customProperties.map((item) =>
        item.key === key ? { ...item, value: value as CustomProperty['value'] } : item,
      ),
    }
  }
  const numeric = Number(value)
  const isFiniteNumber =
    value !== '' && value !== null && value !== undefined && Number.isFinite(numeric)

  if (prop === 'rotation') {
    if (!isFiniteNumber || !canNode2DRotate(out)) return out
    const anchored = ensureVisualCenterAnchor(out)
    return { ...anchored, rotation: numeric }
  }
  if (prop === 'opacity') {
    if (!isFiniteNumber) return out
    return { ...out, opacity: Math.max(0, Math.min(1, numeric)) }
  }
  if (prop === 'scale') {
    if (!isFiniteNumber) return out
    const anchored = ensureVisualCenterAnchor(out)
    return { ...anchored, scaleX: numeric, scaleY: numeric }
  }
  if (prop === 'scaleX' || prop === 'scaleY') {
    if (!isFiniteNumber) return out
    return { ...out, [prop]: numeric }
  }
  if (prop === 'x' || prop === 'y') {
    if (!isFiniteNumber) return out
    return { ...out, [prop]: numeric }
  }
  if (prop === 'width' || prop === 'height') {
    if (!isFiniteNumber) return out
    return { ...out, [prop]: Math.max(1, numeric) }
  }
  if (
    prop === 'strokeWidth' ||
    prop === 'fontSize' ||
    prop === 'cornerRadius' ||
    prop === 'value' ||
    prop === 'flowBeginPercent' ||
    prop === 'flowSpeed' ||
    prop === 'flowLength' ||
    prop === 'flowGap' ||
    prop === 'dashOffset'
  ) {
    if (!isFiniteNumber) return out
    return { ...out, [prop]: numeric }
  }
  if (prop === 'fill' || prop === 'stroke' || prop === 'blendColor' || prop === 'textColor') {
    return { ...out, [prop]: String(value) }
  }
  if (prop === 'text') return { ...out, text: String(value) }
  if (
    prop === 'visible' ||
    prop === 'locked' ||
    prop === 'checked' ||
    prop === 'flowEnabled' ||
    prop === 'dashEnabled'
  ) {
    return { ...out, [prop]: Boolean(value) }
  }
  return out
}

function applyAnimatedAttrsToBoundFields(
  sourceNode: Node2D,
  out: Node2D,
  animatedAttrs: Record<string, unknown>,
  sceneProperties: CustomProperty[],
): Node2D {
  const bindingKeys = Object.keys(animatedAttrs)
  if (bindingKeys.length === 0 || !sourceNode.bindings || sourceNode.bindings.length === 0) return out
  const attrMap = {
    ...buildAnimationBaseAttrs(sourceNode, sceneProperties),
    ...animatedAttrs,
  }
  let next = out
  for (const binding of sourceNode.bindings) {
    if (binding.sourceType === 'dataset' || binding.datasetConfig) continue
    const keys = parseNodeBindingAttrKeys(binding)
    if (!keys.some((key) => bindingKeys.includes(key))) continue
    const value = evaluateNodeBindingValue(binding, attrMap, sourceNode)
    if (value === undefined) continue
    next = patchAnimatedBindingField(next, binding.property, value)
  }
  return next
}

function coerceSymbolPropertyValue(type: CustomProperty['type'], raw: unknown): string | number | boolean {
  if (type === 'boolean') return Boolean(raw)
  if (
    type === 'number' ||
    type === 'int' ||
    type === 'percentage' ||
    type === 'opacity' ||
    type === 'angle'
  ) {
    const n = Number(raw)
    return Number.isFinite(n) ? (type === 'int' ? Math.trunc(n) : n) : 0
  }
  if (type === 'stringArray' || type === 'object') {
    return typeof raw === 'string' ? raw : JSON.stringify(raw)
  }
  return raw === undefined || raw === null ? '' : String(raw)
}

function applyAnimatedAttrsToSymbolProperties(
  out: Node2D,
  animatedAttrs: Record<string, unknown>,
  sceneProperties: CustomProperty[],
): Node2D {
  const propDefs = new Map(sceneProperties.map((p) => [p.key, p]))
  const nextProps = out.customProperties ? [...out.customProperties] : []
  for (const [key, value] of Object.entries(animatedAttrs)) {
    const idx = nextProps.findIndex((p) => p.key === key)
    const def = idx >= 0 ? nextProps[idx] : propDefs.get(key)
    const type: CustomProperty['type'] =
      def?.type ?? (typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : 'string')
    const coerced = coerceSymbolPropertyValue(type, value)
    if (idx >= 0) {
      nextProps[idx] = { ...nextProps[idx]!, value: coerced }
    } else {
      nextProps.push({
        key,
        label: def?.label ?? key,
        type,
        value: coerced,
        bindable: def?.bindable ?? true,
        ...(def?.accessType ? { accessType: def.accessType } : {}),
        ...(def?.group ? { group: def.group } : {}),
      })
    }
  }
  return { ...out, customProperties: nextProps }
}

/**
 * 将解析后的动画条目应用到单个 2D 组件节点，返回当前帧用于渲染的派生节点对象
 */
export function applyResolvedAnimationsToNode2D(
  node: Node2D,
  entries: ResolvedNodeAnimEntry[],
  allNodes: Node2D[] = [],
  sceneProperties: CustomProperty[] = [],
  symbolMode?: 'props' | 'bindings',
): Node2D {
  if (entries.length === 0) return node
  let out: Node2D = { ...node, pixelPerfect: false }
  const baseAttrs = buildAnimationBaseAttrs(node, sceneProperties)
  const animatedAttrs: Record<string, unknown> = {}

  for (const entry of entries) {
    const { anim, elapsedMs, backward = false, forceEndFrame = false } = entry
    if (symbolMode && !hasSymbolAnimationBridge(anim)) continue

    // 1. 自定义关键帧动画（同时兼容画布 customFrames 与图标设计器 frames）
    if (anim.type === 'custom') {
      if (anim.customFrames && anim.customFrames.length > 0) {
        const cycleMs = getNodeAnimationCycleMs(anim)
        let rawT = forceEndFrame
          ? 1
          : anim.loop === 'infinite'
            ? (elapsedMs % cycleMs) / cycleMs
            : Math.min(1, elapsedMs / cycleMs)
        if (backward) rawT = 1 - rawT
        if (anim.retrace) rawT = rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2
        out = applyCustomKeyframeTracks(out, anim, rawT)
        continue
      }
      if (anim.frames && anim.frames.length > 0) {
        const total = anim.frames.reduce((sum, f) => sum + Math.max(50, f.durationMs), 0)
        let cycle = forceEndFrame
          ? total
          : anim.loop === 'infinite'
            ? elapsedMs % total
            : Math.min(elapsedMs, total)
        if (backward) cycle = total - cycle
        let acc = 0
        let prevRot = out.rotation
        let prevOpacity = out.opacity
        let prevScale = out.scaleX ?? 1
        const customPrev = new Map<string, number>()
        const readInitialAttr = (key: string): number => {
          if (customPrev.has(key)) return customPrev.get(key)!
          if (key === 'x_p') return out.x
          if (key === 'y_p') return out.y
          if (key === 'y_r' || key === 'rotation') return out.rotation ?? 0
          if (key === 'x_size') return out.width
          if (key === 'y_size') return out.height
          if (key === 'opacity') return out.opacity ?? 1
          if (key === 'scale') return out.scaleX ?? 1
          if (baseAttrs[key] !== undefined && baseAttrs[key] !== '') {
            const baseNum = Number(baseAttrs[key])
            if (Number.isFinite(baseNum)) {
              customPrev.set(key, baseNum)
              return baseNum
            }
          }
          const prop = out.customProperties?.find((p) => p.key === key)
          const propNum = prop !== undefined ? Number(prop.value) : NaN
          const direct = (out as unknown as Record<string, unknown>)[key]
          const initial = !Number.isNaN(propNum)
            ? propNum
            : typeof direct === 'number' && Number.isFinite(direct)
              ? direct
              : 0
          customPrev.set(key, initial)
          return initial
        }
        const collectFrameAttrs = (frame: NodeAnimationFrame) => {
          const entries = new Map<string, number>()
          const add = (rawKey: string, rawValue: unknown) => {
            const key = rawKey.trim().replace(/^(?:attr:|a:|attr@)/, '')
            if (!key) return
            const num = Number(rawValue)
            if (Number.isFinite(num)) entries.set(key, num)
          }
          if (frame.properties) {
            for (const prop of frame.properties) add(prop.attr, prop.value)
          }
          for (const [key, value] of Object.entries(frame.attrs ?? {})) {
            if (!entries.has(key)) add(key, value)
          }
          return entries
        }
        for (const frame of anim.frames) {
          const dur = Math.max(50, frame.durationMs)
          const entries = collectFrameAttrs(frame)
          const propertyAttrKeys = (frame.properties ?? [])
            .map((prop) => prop.attr.trim().replace(/^(?:attr:|a:|attr@)/, ''))
            .filter(Boolean)
          const frameAttrKeys =
            propertyAttrKeys.length > 0
              ? propertyAttrKeys
              : Object.keys(frame.attrs ?? {})
                  .map((key) => key.trim().replace(/^(?:attr:|a:|attr@)/, ''))
                  .filter((key) => key !== '' && !SYMBOL_FRAME_BUILTIN_ATTRS.has(key))
          const attrDrivenFrame = frameAttrKeys.length > 0
          const attrDrivenForNode =
            attrDrivenFrame &&
            (symbolMode === 'props' ||
              frameAttrKeys.some((key) => nodeHasAnimationBindingForAttr(node, key)))
          const targetRot = entries.has('rotation') ? entries.get('rotation')! : prevRot
          const targetOpacity = entries.has('opacity') ? entries.get('opacity')! : prevOpacity
          const targetScale = entries.has('scale') ? entries.get('scale')! : prevScale
          const baseCustom = new Map<string, number>()
          for (const key of entries.keys()) {
            baseCustom.set(key, readInitialAttr(key))
          }
          if (symbolMode === 'bindings' && (!attrDrivenForNode || !attrDrivenFrame)) {
            acc += dur
            prevRot = targetRot
            prevOpacity = targetOpacity
            prevScale = targetScale
            continue
          }
          if (cycle <= acc + dur) {
            const p = applyAnimEasing((cycle - acc) / dur, frame.easing)
            if (!attrDrivenForNode) {
              if (targetRot !== prevRot && canNode2DRotate(out)) {
                out = ensureVisualCenterAnchor(out)
              }
              if (targetScale !== prevScale) {
                out = ensureVisualCenterAnchor(out)
              }
              out = {
                ...out,
                rotation: canNode2DRotate(out) ? prevRot + (targetRot - prevRot) * p : out.rotation,
                opacity: Math.max(0, Math.min(1, prevOpacity + (targetOpacity - prevOpacity) * p)),
                scaleX: prevScale + (targetScale - prevScale) * p,
                scaleY: prevScale + (targetScale - prevScale) * p,
              }
            }
            for (const [key, target] of entries) {
              const prev = attrDrivenForNode
                ? baseCustom.get(key) ?? 0
                : key === 'rotation'
                  ? prevRot
                  : key === 'opacity'
                    ? prevOpacity
                    : key === 'scale'
                      ? prevScale
                      : baseCustom.get(key) ?? 0
              const value = prev + (target - prev) * p
              if (attrDrivenForNode) animatedAttrs[key] = value
              if (attrDrivenForNode) continue
              if (key === 'rotation' || key === 'opacity' || key === 'scale') continue
              const mapped =
                key === 'x_p'
                  ? 'x'
                  : key === 'y_p'
                    ? 'y'
                    : key === 'y_r'
                      ? 'rotation'
                      : key === 'x_size'
                        ? 'width'
                        : key === 'y_size'
                          ? 'height'
                          : key
              const hasCustomProp = out.customProperties?.some((prop) => prop.key === key) ?? false
              if (hasCustomProp) {
                out = {
                  ...out,
                  customProperties: out.customProperties!.map((prop) =>
                    prop.key === key
                      ? {
                          ...prop,
                          value:
                            prop.type === 'string'
                              ? String(Math.round(value * 100) / 100)
                              : prop.type === 'color' || prop.type === 'enum'
                                ? prop.value
                                : value,
                        }
                      : prop,
                  ),
                }
              } else if (mapped === 'rotation') {
                if (canNode2DRotate(out)) {
                  out = ensureVisualCenterAnchor(out)
                  out = { ...out, rotation: value }
                }
              } else if (mapped in out && typeof (out as unknown as Record<string, unknown>)[mapped] === 'number') {
                out = { ...out, [mapped]: value } as Node2D
              } else {
                const customProperties = [...(out.customProperties ?? []), { key, label: key, type: 'number' as const, value, bindable: true }]
                out = { ...out, customProperties }
              }
            }
            break
          }
          acc += dur
          prevRot = targetRot
          prevOpacity = targetOpacity
          prevScale = targetScale
          for (const [key, target] of entries) {
            customPrev.set(key, target)
          }
        }
        continue
      }
    }

    const dur = Math.max(50, anim.durationMs || 1000)
    const hasInterval =
      anim.type === 'blink' ||
      anim.type === 'blend' ||
      anim.type === 'throb' ||
      anim.type === 'heartbeat'
    const interval = hasInterval ? Math.max(0, anim.intervalMs ?? 0) : 0
    const cycleMs = dur + interval

    let inCycleMs: number
    if (forceEndFrame) {
      inCycleMs = dur
    } else if (anim.loop === 'infinite') {
      inCycleMs = elapsedMs % cycleMs
    } else {
      inCycleMs = Math.min(cycleMs, elapsedMs)
    }

    // 处于间隔休息段时保持原始态
    if (hasInterval && interval > 0 && inCycleMs > dur && !forceEndFrame) {
      continue
    }

    let rawT = Math.max(0, Math.min(1, inCycleMs / dur))
    if (backward) rawT = 1 - rawT

    if (anim.type === 'rotation') {
      const isCounter = anim.direction === 'anticlockwise' || anim.direction === 'counterclockwise'
      const start = anim.startValue ?? 0
      const end = anim.endValue ?? (isCounter ? -360 : 360)
      const t = applyAnimEasing(anim.retrace ? (rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2) : rawT, anim.easing)
      const rotationBridge =
        Boolean(anim.rotationAttr) &&
        (symbolMode === 'props' || nodeHasAnimationBindingForAttr(node, anim.rotationAttr!))
      if (rotationBridge) {
        const baseRotationRaw = Number(baseAttrs[anim.rotationAttr!])
        const baseRotation =
          baseAttrs[anim.rotationAttr!] !== undefined && Number.isFinite(baseRotationRaw)
            ? baseRotationRaw
            : 0
        animatedAttrs[anim.rotationAttr!] = baseRotation + (end - start) * t
      } else if (symbolMode === 'bindings') {
        continue
      } else {
        if (!canNode2DRotate(out)) continue
        out = ensureVisualCenterAnchor(out)
        out = { ...out, rotation: out.rotation + start + (end - start) * t }
      }
    } else if (anim.type === 'blink') {
      // 闪烁：透明度往返插值（默认当前透明度 -> 0 -> 当前透明度；可由 startValue/endValue 覆盖）
      const pingPong = rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2
      const t = applyAnimEasing(pingPong, anim.easing)
      const baseOpacity = out.opacity ?? 1
      const start = anim.startValue ?? baseOpacity
      const end = anim.endValue ?? 0
      const blinkBridge =
        Boolean(anim.opacityAttr) &&
        (symbolMode === 'props' || nodeHasAnimationBindingForAttr(node, anim.opacityAttr!))
      if (blinkBridge) {
        const baseAttrRaw = Number(baseAttrs[anim.opacityAttr!])
        const attrStart =
          anim.startValue ??
          (baseAttrs[anim.opacityAttr!] !== undefined && Number.isFinite(baseAttrRaw)
            ? baseAttrRaw
            : start)
        const attrEnd = anim.endValue ?? 0
        animatedAttrs[anim.opacityAttr!] = Math.max(0, Math.min(1, attrStart + (attrEnd - attrStart) * t))
      } else if (symbolMode === 'bindings') {
        continue
      } else {
        const opacity = Math.max(0, Math.min(1, start + (end - start) * t))
        out = { ...out, opacity }
      }
    } else if (anim.type === 'blend') {
      // 染色：在组件原色与目标染色 blendColor 之间往返插值
      const pingPong = rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2
      const t = applyAnimEasing(pingPong, anim.easing)
      const baseColor =
        anim.startColor ??
        out.blendColor ??
        (node.type === 'resource-instance' ? 'transparent' : out.fill) ??
        '#38bdf8'
      const targetColor = anim.blendColor ?? anim.endColor ?? '#ff0000'
      const blendBridge =
        Boolean(anim.blendAttr) &&
        (symbolMode === 'props' || nodeHasAnimationBindingForAttr(node, anim.blendAttr!))
      if (blendBridge) {
        const attrBaseRaw =
          typeof baseAttrs[anim.blendAttr!] === 'string'
            ? String(baseAttrs[anim.blendAttr!])
            : anim.startColor ?? '#ffffff'
        animatedAttrs[anim.blendAttr!] = lerpCssColor(attrBaseRaw, targetColor, t)
      } else if (symbolMode === 'bindings') {
        continue
      } else {
        const blended = lerpCssColor(baseColor, targetColor, t)
        out = {
          ...out,
          blendColor: blended,
          fill: blended,
        }
      }
    } else if (anim.type === 'heartbeat' || anim.type === 'scale') {
      const start = anim.startValue ?? 1
      const end = anim.endValue ?? 1.2
      const pulse =
        anim.type === 'heartbeat'
          ? Math.sin(rawT * Math.PI)
          : applyAnimEasing(anim.retrace ? (rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2) : rawT, anim.easing)
      const scaleBridge =
        Boolean(anim.scaleAttr) &&
        (symbolMode === 'props' || nodeHasAnimationBindingForAttr(node, anim.scaleAttr!))
      if (scaleBridge) {
        const baseScaleRaw = Number(baseAttrs[anim.scaleAttr!])
        const baseScale =
          baseAttrs[anim.scaleAttr!] !== undefined && Number.isFinite(baseScaleRaw) ? baseScaleRaw : 1
        animatedAttrs[anim.scaleAttr!] = baseScale + (end - start) * pulse
      } else if (symbolMode === 'bindings') {
        continue
      } else {
        out = ensureVisualCenterAnchor(out)
        const factor = start + (end - start) * pulse
        out = {
          ...out,
          scaleX: (out.scaleX ?? 1) * factor,
          scaleY: (out.scaleY ?? 1) * factor,
        }
      }
    } else if (anim.type === 'throb' || anim.type === 'position') {
      // 跳动：往返正弦加减速偏移（direction='v' 纵向向上跳动，'h' 横向跳动）
      const wave = anim.type === 'throb' ? Math.sin(rawT * Math.PI) : applyAnimEasing(rawT, anim.easing)
      const dist = anim.distance ?? 20
      const isHorizontal = anim.direction === 'h' || anim.direction === 'horizontal'
      const yBridge =
        Boolean(anim.yAttr) &&
        (symbolMode === 'props' || nodeHasAnimationBindingForAttr(node, anim.yAttr!))
      if (yBridge) {
        const baseYRaw = Number(baseAttrs[anim.yAttr!])
        const baseY =
          baseAttrs[anim.yAttr!] !== undefined && Number.isFinite(baseYRaw) ? baseYRaw : 0
        animatedAttrs[anim.yAttr!] = baseY + (isHorizontal ? dist : -dist) * wave
      } else if (symbolMode === 'bindings') {
        continue
      } else {
        const ox = anim.offsetX !== undefined ? anim.offsetX : anim.type === 'throb' ? (isHorizontal ? dist : 0) : 0
        const oy = anim.offsetY !== undefined ? anim.offsetY : anim.type === 'throb' ? (isHorizontal ? 0 : -dist) : 0
        out = {
          ...out,
          x: out.x + ox * wave,
          y: out.y + oy * wave,
        }
      }
    } else if (anim.type === 'flow') {
      const speed = Math.max(1, anim.flowSpeed ?? 100)
      const sign = anim.direction === 'reverse' ? 1 : -1
      const effectiveSign = backward ? -sign : sign
      out = {
        ...out,
        dashEnabled: true,
        dashPattern: out.dashPattern && out.dashPattern !== 'solid' ? out.dashPattern : 'dashed',
        dashOffset: (out.dashOffset ?? 0) + effectiveSign * (elapsedMs / 1000) * speed,
      }
    } else if (anim.type === 'path') {
      const pathNode = anim.pathNodeId ? allNodes.find((n) => n.id === anim.pathNodeId) : undefined
      if (!pathNode || pathNode.id === node.id) continue
      const pts = extractPathWorldPoints(pathNode, allNodes)
      let pathProgress = anim.direction === 'reverse' ? 1 - rawT : rawT
      if (anim.retrace) {
        pathProgress = pathProgress < 0.5 ? pathProgress * 2 : (1 - pathProgress) * 2
      }
      const sampled = sampleWorldPath(pts, applyAnimEasing(pathProgress, anim.easing))
      if (!sampled) continue
      out = ensureVisualCenterAnchor(out)
      const ax = out.anchorX ?? 0.5
      const ay = out.anchorY ?? 0.5
      const w = Math.max(20, out.width)
      const h = Math.max(20, out.height)
      // 将节点中心对齐到采样路径点（当用户显式改了锚点时保持围绕锚点对齐路径）
      const nextX = sampled.x + (ax - 0.5) * w
      const nextY = sampled.y + (ay - 0.5) * h
      let nextRot = out.rotation
      const lookAt = anim.lookAt ?? 'top'
      if (lookAt !== 'none' && canNode2DRotate(out)) {
        const headingDeg = anim.direction === 'reverse' ? sampled.tangentDeg + 180 : sampled.tangentDeg
        const offsetDeg =
          lookAt === 'right'
            ? 0
            : lookAt === 'bottom'
              ? -90
              : lookAt === 'left'
                ? 180
                : 90 // 'top'
        nextRot = headingDeg + offsetDeg
      }
      out = {
        ...out,
        x: nextX,
        y: nextY,
        rotation: nextRot,
      }
    }
  }

  if (Object.keys(animatedAttrs).length > 0) {
    out =
      symbolMode === 'props'
        ? applyAnimatedAttrsToSymbolProperties(out, animatedAttrs, sceneProperties)
        : applyAnimatedAttrsToBoundFields(node, out, animatedAttrs, sceneProperties)
  }
  return out
}

/**
 * 判断当前画布是否存在任何需要启动 requestAnimationFrame 帧循环的 2D 节点动画
 */
export function hasAnyRunningNode2DAnimations(options: {
  nodes: Node2D[]
  mode: 'edit' | 'preview'
  activeAnimations?: NodeAnimation[]
  previewingAnim?: PreviewingNodeAnimation | null
  runtimeAnimStates?: Record<string, RuntimeNodeAnimPlayState>
  resourceAssets?: ResourceAsset[]
  sceneProperties?: CustomProperty[]
  datasetData?: Record<string, unknown>
}): boolean {
  const {
    nodes,
    mode,
    activeAnimations = [],
    previewingAnim,
    runtimeAnimStates,
    resourceAssets = [],
    sceneProperties = [],
    datasetData = {},
  } = options

  if (activeAnimations.some(hasSymbolAnimationBridge)) return true

  if (mode === 'edit') {
    if (!previewingAnim) return false
    const hitNode = nodes.find((n) => n.id === previewingAnim.nodeId && n.visible)
    if (!hitNode) return false
    const conditionNode =
      hitNode.type === 'resource-instance'
        ? { ...hitNode, customProperties: getResourceInstanceEffectiveProperties(hitNode, resourceAssets) }
        : hitNode
    return collectNode2DAnimations(hitNode, resourceAssets, true).some(
      (a) =>
        (hitNode.type !== 'resource-instance' || hasSymbolAnimationBridge(a)) &&
        a.id === previewingAnim.animId &&
        (!isDataDrivenNodeAnimation(a) ||
          evaluateNodeAnimationCondition(conditionNode, a, sceneProperties, datasetData)),
    )
  }

  if (runtimeAnimStates) {
    for (const st of Object.values(runtimeAnimStates)) {
      if (st.status !== 'playing' && st.status !== 'paused' && !(st.status === 'stopped' && st.seekToEnd)) {
        continue
      }
      const node = nodes.find((item) => item.visible && item.id === st.nodeId)
      if (!node) continue
      const anim = collectNode2DAnimations(node, resourceAssets).find(
        (item) => item.id === st.animId || (st.animName && item.name === st.animName),
      )
      if (!anim || (node.type === 'resource-instance' && !hasSymbolAnimationBridge(anim))) continue
      return true
    }
  }

  for (const node of nodes) {
    if (!node.visible) continue
    const conditionNode =
      node.type === 'resource-instance'
        ? { ...node, customProperties: getResourceInstanceEffectiveProperties(node, resourceAssets) }
        : node
    const anims = collectNode2DAnimations(node, resourceAssets, true)
    for (const anim of anims) {
      if (node.type === 'resource-instance' && !hasSymbolAnimationBridge(anim)) continue
      if (anim.enabled === false) continue
      if (anim.triggerMode === 'auto') return true
      if (
        isDataDrivenNodeAnimation(anim) &&
        evaluateNodeAnimationCondition(conditionNode, anim, sceneProperties, datasetData)
      ) {
        return true
      }
    }
  }

  return false
}
