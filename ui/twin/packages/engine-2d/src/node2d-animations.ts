import type {
  CustomProperty,
  Node2D,
  NodeAnimation,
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
 * 汇总 2D 节点上的全部动画（含画布节点级 animations 与 2D 图标资源自带的顶层 animBindings）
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
  if (!asset || !asset.animBindings || asset.animBindings.length === 0) {
    return own
  }
  const childIds = new Set(asset.nodes2d.map((c) => c.id))
  const existingIds = new Set(own.map((a) => a.id))
  const existingNames = new Set(own.map((a) => a.name.trim()).filter(Boolean))
  const inherited: NodeAnimation[] = []
  for (const binding of asset.animBindings) {
    if (existingIds.has(binding.id)) continue
    if (binding.name && existingNames.has(binding.name.trim())) continue
    const targetsInternalChild = Boolean(
      binding.targetNodeId && binding.targetNodeId !== node.id && childIds.has(binding.targetNodeId),
    )
    if (targetsInternalChild && !includeChildScopedBindings) continue
    inherited.push(
      targetsInternalChild
        ? binding
        : {
            ...binding,
            targetNodeId: undefined,
          },
    )
  }
  return inherited.length > 0 ? [...own, ...inherited] : own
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
  const a = ra ?? [56, 189, 248, 1]
  const b = rb ?? [255, 0, 0, 1]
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

export function evaluateNodeAnimationCondition(
  node: Node2D,
  anim: NodeAnimation,
  sceneProperties: CustomProperty[] = [],
  datasetData: Record<string, unknown> = {},
): boolean {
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
      const fn = new Function(
        'props',
        'node',
        'datasets',
        `with (props) { return Boolean(${anim.expression}); }`,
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
  /** 为 true 时仅匹配 targetNodeId === node.id 的子图元级动画（用于图标内部子图元） */
  strictTargetMatch?: boolean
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
    strictTargetMatch = false,
  } = options

  const result: ResolvedNodeAnimEntry[] = []

  // 1. 图标设计器画布级传入的 activeAnimations 兼容
  for (const anim of activeAnimations) {
    if (strictTargetMatch) {
      if (anim.targetNodeId !== node.id) continue
    } else if (anim.targetNodeId && anim.targetNodeId !== node.id) {
      continue
    }
    result.push({ anim, elapsedMs: globalElapsedMs })
  }

  const candidates = strictTargetMatch ? [] : collectNode2DAnimations(node, resourceAssets)
  if (candidates.length === 0) return result

  // 2. 编辑态：仅当用户在右侧「动画」面板点击了该节点某条动画的「预览」时播放
  if (mode === 'edit') {
    if (previewingAnim && previewingAnim.nodeId === node.id) {
      const hit = candidates.find((a) => a.id === previewingAnim.animId)
      if (hit) {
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
    if (anim.targetNodeId && anim.targetNodeId !== node.id) continue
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
    } else if (anim.triggerMode === 'datasource' || anim.triggerMode === 'expression') {
      if (evaluateNodeAnimationCondition(node, anim, sceneProperties, datasetData)) {
        const cycleMs = getNodeAnimationCycleMs(anim)
        if (anim.loop === 'once' && globalElapsedMs >= cycleMs) continue
        result.push({ anim, elapsedMs: globalElapsedMs })
      }
    }
    // triggerMode === 'manual'（「无」）：默认静止待命，等待交互事件「动画控制」或 rt / _anims 脚本触发
  }

  return result
}

/**
 * 将解析后的动画条目应用到单个 2D 组件节点，返回当前帧用于渲染的派生节点对象
 */
export function applyResolvedAnimationsToNode2D(
  node: Node2D,
  entries: ResolvedNodeAnimEntry[],
  allNodes: Node2D[] = [],
): Node2D {
  if (entries.length === 0) return node
  let out: Node2D = { ...node, pixelPerfect: false }

  for (const entry of entries) {
    const { anim, elapsedMs, backward = false, forceEndFrame = false } = entry
    if (anim.targetNodeId && anim.targetNodeId !== node.id) continue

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
        for (const frame of anim.frames) {
          const dur = Math.max(50, frame.durationMs)
          const targetRot = frame.attrs.rotation !== undefined ? Number(frame.attrs.rotation) : prevRot
          const targetOpacity = frame.attrs.opacity !== undefined ? Number(frame.attrs.opacity) : prevOpacity
          const targetScale = frame.attrs.scale !== undefined ? Number(frame.attrs.scale) : prevScale
          if (cycle <= acc + dur) {
            const p = applyAnimEasing((cycle - acc) / dur, frame.easing)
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
            break
          }
          acc += dur
          prevRot = targetRot
          prevOpacity = targetOpacity
          prevScale = targetScale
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
      if (!canNode2DRotate(out)) continue
      out = ensureVisualCenterAnchor(out)
      const isCounter = anim.direction === 'anticlockwise' || anim.direction === 'counterclockwise'
      const start = anim.startValue ?? 0
      const end = anim.endValue ?? (isCounter ? -360 : 360)
      const t = applyAnimEasing(anim.retrace ? (rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2) : rawT, anim.easing)
      out = { ...out, rotation: out.rotation + start + (end - start) * t }
    } else if (anim.type === 'blink') {
      // 闪烁：往返平滑插值透明度（1 -> 0.15 -> 1）
      const pingPong = rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2
      const t = applyAnimEasing(pingPong, anim.easing)
      const baseOpacity = out.opacity ?? 1
      const start = anim.startValue ?? baseOpacity
      const end = anim.endValue ?? Math.max(0.08, baseOpacity * 0.15)
      out = { ...out, opacity: Math.max(0, Math.min(1, start + (end - start) * t)) }
    } else if (anim.type === 'blend') {
      // 染色：在组件原色与目标染色 blendColor 之间往返插值
      const pingPong = rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2
      const t = applyAnimEasing(pingPong, anim.easing)
      const baseColor = anim.startColor ?? out.blendColor ?? out.fill ?? '#38bdf8'
      const targetColor = anim.blendColor ?? anim.endColor ?? '#ff0000'
      const blended = lerpCssColor(baseColor, targetColor, t)
      out = {
        ...out,
        blendColor: blended,
        fill: blended,
      }
    } else if (anim.type === 'heartbeat' || anim.type === 'scale') {
      out = ensureVisualCenterAnchor(out)
      const start = anim.startValue ?? 1
      const end = anim.endValue ?? 1.2
      const factor =
        anim.type === 'heartbeat'
          ? start + (end - start) * Math.sin(rawT * Math.PI)
          : start + (end - start) * applyAnimEasing(anim.retrace ? (rawT < 0.5 ? rawT * 2 : (1 - rawT) * 2) : rawT, anim.easing)
      out = {
        ...out,
        scaleX: (out.scaleX ?? 1) * factor,
        scaleY: (out.scaleY ?? 1) * factor,
      }
    } else if (anim.type === 'throb' || anim.type === 'position') {
      // 跳动：往返正弦加减速偏移（direction='v' 纵向向上跳动，'h' 横向跳动）
      const wave = anim.type === 'throb' ? Math.sin(rawT * Math.PI) : applyAnimEasing(rawT, anim.easing)
      const dist = anim.distance ?? 20
      const isHorizontal = anim.direction === 'h' || anim.direction === 'horizontal'
      const ox = anim.offsetX !== undefined ? anim.offsetX : anim.type === 'throb' ? (isHorizontal ? dist : 0) : 0
      const oy = anim.offsetY !== undefined ? anim.offsetY : anim.type === 'throb' ? (isHorizontal ? 0 : -dist) : 0
      out = {
        ...out,
        x: out.x + ox * wave,
        y: out.y + oy * wave,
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
      if (!pathNode) continue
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

  if (activeAnimations.length > 0) return true

  if (mode === 'edit') {
    if (!previewingAnim) return false
    const hitNode = nodes.find((n) => n.id === previewingAnim.nodeId && n.visible)
    if (!hitNode) return false
    return collectNode2DAnimations(hitNode, resourceAssets, true).some((a) => a.id === previewingAnim.animId)
  }

  if (runtimeAnimStates) {
    for (const st of Object.values(runtimeAnimStates)) {
      if (st.status === 'playing' || st.status === 'paused' || (st.status === 'stopped' && st.seekToEnd)) {
        return true
      }
    }
  }

  for (const node of nodes) {
    if (!node.visible) continue
    const anims = collectNode2DAnimations(node, resourceAssets, true)
    for (const anim of anims) {
      if (anim.enabled === false) continue
      if (anim.triggerMode === 'auto') return true
      if (
        (anim.triggerMode === 'datasource' || anim.triggerMode === 'expression') &&
        evaluateNodeAnimationCondition(node, anim, sceneProperties, datasetData)
      ) {
        return true
      }
    }
  }

  return false
}
