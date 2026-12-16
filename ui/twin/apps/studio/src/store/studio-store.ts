import { computeBoolean2D, type Align2DType, type BooleanOp2D, type Layout2DType } from '@twin-studio/engine-2d'
import {
  createBlankScene,
  createDefaultMaterial,
  createFactoryDemoScene,
  createGisDemoScene,
  createParkDemoScene,
  DEFAULT_CANVAS2D_CONFIG,
  sceneDocumentSchema,
  type Camera3DSpec,
  type CameraBookmark,
  type Canvas2DConfig,
  type CustomSymbolSpec,
  type Device3DKind,
  type Environment3DSpec,
  type KeyframeTrack,
  type LightKind,
  type Node2D,
  type Node3D,
  type Node3DType,
  type NodeEventTrigger,
  type PbrMaterialSpec,
  type ReportSpec,
  type ResourceAsset,
  type SceneDocument,
  type SceneLayer,
  type Transform3D,
  type Vec3,
} from '@twin-studio/schema'
import { temporal } from 'zundo'
import { create } from 'zustand'

import type { TransformSpace, TransformToolMode } from '@twin-studio/engine-3d'

export interface StudioState {
  document: SceneDocument
  studioMode: 'edit' | 'preview'
  selectedId: string | null
  selectedIds: string[]
  transformMode: TransformToolMode
  transformSpace: TransformSpace
  snapEnabled: boolean
  roamActive: boolean
  measureActive: boolean
  measurePoints: Vec3[]
  activeBookmark: CameraBookmark | null
  nodeMaterialOpen: boolean
  animationOpen: boolean
  animationPlaying: boolean
  animationTime: number
  toastMessage: string | null
  copiedStyle: { fill?: string; stroke?: string; material?: PbrMaterialSpec } | null
  copiedNodeId: string | null
  copiedNodes2d: Node2D[]
  lastSavedAt: string | null

  setStudioMode: (mode: 'edit' | 'preview') => void
  setSceneMode: (mode: '3d' | '2d' | 'report') => void
  setSelectedId: (id: string | null, multi?: boolean) => void
  setSelectedIds: (ids: string[]) => void
  groupSelected: () => void
  ungroupSelected: () => void
  copySelectedNode: () => void
  pasteCopiedNode: (at?: { x: number; y: number }) => void
  focusSelectedNode: () => void
  setTransformMode: (mode: TransformToolMode) => void
  setTransformSpace: (space: TransformSpace) => void
  toggleSnap: () => void
  toggleRoam: () => void
  addRoamPoint: (pt: Vec3) => void
  clearRoamPath: () => void
  toggleMeasure: () => void
  addMeasurePoint: (pt: Vec3) => void
  clearMeasure: () => void
  flyToBookmark: (bm: CameraBookmark) => void
  addBookmark: (name: string, position: Vec3, target: Vec3) => void
  deleteBookmark: (id: string) => void
  setNodeMaterialOpen: (open: boolean) => void
  setAnimationOpen: (open: boolean) => void
  toggleAnimationPlaying: () => void
  setAnimationTime: (t: number) => void
  showToast: (msg: string | null) => void
  saveDraftNow: (silent?: boolean) => void

  addLayer: (name: string, options?: { color?: string; visible?: boolean; locked?: boolean }) => void
  updateLayer: (id: string, patch: Partial<SceneLayer>) => void
  deleteLayer: (id: string) => void

  addAnimationTrack: (nodeId: string) => void
  updateAnimationTrack: (id: string, patch: Partial<KeyframeTrack>) => void
  deleteAnimationTrack: (id: string) => void

  convertSelectedToSymbol: (name: string) => void
  addCustomSymbolInstance: (customSymbolId: string, pos?: { x: number; y: number }) => void

  triggerNodeEvents: (nodeId: string, trigger: NodeEventTrigger) => void

  loadPreset: (preset: 'park' | 'factory' | 'gis' | 'blank3d' | 'blank2d') => void
  importDocument: (raw: unknown) => { ok: boolean; error?: string }
  replaceDocument: (doc: SceneDocument) => void
  instantiateResourceAsset: (asset: ResourceAsset, pos?: { x: number; y: number }) => void

  addPrimitive3D: (type: Node3DType, lightKind?: LightKind) => void
  addDevice3D: (kind: Device3DKind, label: string) => void
  addNode3D: (node: Node3D) => void
  addNodes3D: (nodes: Node3D[]) => void
  updateNode3D: (id: string, patch: Partial<Node3D>) => void
  updateNodeTransform: (id: string, transform: Transform3D) => void
  updateNodeMaterial: (id: string, patch: Partial<PbrMaterialSpec>) => void
  duplicateNode3D: (id: string) => void
  deleteNode3D: (id: string) => void

  addNode2D: (type: Node2D['type'], symbolId?: Node2D['symbolId'], pos?: { x: number; y: number }) => void
  drawing2DType: Node2D['type'] | null
  setDrawing2DType: (type: Node2D['type'] | null) => void
  addDrawnNode2D: (type: Node2D['type'], points: Array<[number, number]>) => void
  addEdgeConnection2D: (connection: {
    type?: 'edge' | 'cross-line'
    sourceId: string
    targetId: string
    sourceAnchorX: number
    sourceAnchorY: number
    sourceOffsetX?: number
    sourceOffsetY?: number
    targetAnchorX: number
    targetAnchorY: number
    targetOffsetX?: number
    targetOffsetY?: number
  }) => void
  addVectorIcon2D: (iconId: string, label: string, pos?: { x: number; y: number }) => void
  addImage2D: (
    name: string,
    url: string,
    blobKey?: string,
    size?: { width: number; height: number },
    pos?: { x: number; y: number },
  ) => void
  updateNode2D: (id: string, patch: Partial<Node2D>) => void
  deleteNode2D: (id: string) => void
  applyBoolean2D: (op: BooleanOp2D) => void
  alignNodes2D: (op: Align2DType) => void
  autoLayout2D: (kind: Layout2DType) => void
  connectSelected2D: () => void
  reorderNode2D: (id: string, dir: 'front' | 'back') => void
  copyStyle: (id: string) => void
  pasteStyle: (id: string) => void
  updateReport: (spec: ReportSpec) => void

  updateEnvironment3D: (patch: Partial<Environment3DSpec>) => void
  updateCanvas2D: (patch: Partial<Canvas2DConfig>) => void
  updateCamera3D: (patch: Partial<Camera3DSpec>) => void
}

const NODE_LABEL: Record<Node3DType, string> = {
  group: '组合节点',
  box: '六面体',
  sphere: '球体',
  cylinder: '圆柱体',
  cone: '圆锥体',
  torus: '圆环体',
  plane: '平面',
  capsule: '胶囊体',
  wall: '建筑墙体',
  floor: '建筑地板',
  pipe: '3D 管道',
  billboard: '3D 信息牌',
  clipbox: '3D 裁切体',
  light: '灯光',
  model: '外部模型',
  'cad-extrude': 'CAD 拉伸体',
  'bim-storey': 'BIM 楼层',
  'csg-mesh': '3D 布尔体',
  water: '动态水面',
  particle: '粒子特效',
  vegetation: '实例化植被',
  'video-panel': '视频融合面板',
  text3d: '3D 立体文字',
  splat: '3D 高斯泼溅',
  'gis-earth': 'GIS 地球',
  'gis-geojson': 'GeoJSON 建筑',
  'gis-3dtiles': '3D Tiles 倾斜摄影',
  'gis-flyline': 'GIS 飞线',
  'gis-flood': 'GIS 淹没分析',
  heatmap3d: '3D 空间热力图',
  chart3d: '3D 立体图表',
  cloner: '3D 克隆阵列',
  'trail-path': '3D 轨迹流光',
  webview3d: 'WebView3D 空间网页',
  lightning: '闪电特效',
  dissolve: '消融特效',
  flag: '旗帜飘动',
  floating: '水面漂浮',
  cloud: '体积云',
  'lod-node': 'LOD 多细节节点',
  device3d: '预制设备',
  'video-wall': '多画面视频墙',
  'orbit-track': '空间轨道环',
  hotspot3d: '3D 脉冲热区',
  audio3d: '3D 空间声源',
}

const NODE_LOCALE_KEY = 'harns-twin-locale'

type LocalizedDefaultName = { zh: string; en: string }
const LOCALIZED_DEFAULT_NAMES: Partial<Record<Node2D['type'], LocalizedDefaultName>> = {
  text: { zh: '文本组件', en: 'Text Component' },
  pipe2d: { zh: '管线组件', en: 'Pipeline Component' },
  edge: { zh: '连线组件', en: 'Edge Component' },
  'cross-line': { zh: '跨越线组件', en: 'Cross Line Component' },
  'bus-line': { zh: '母线组件', en: 'Bus Line Component' },
  arrow: { zh: '单向箭头组件', en: 'Arrow Component' },
  'double-arrow': { zh: '双向箭头组件', en: 'Double Arrow Component' },
  irregular: { zh: '不规则图形组件', en: 'Irregular Shape Component' },
  rect: { zh: '矩形组件', en: 'Rectangle Component' },
  'round-rect': { zh: '圆角矩形组件', en: 'Rounded Rectangle Component' },
  circle: { zh: '圆形组件', en: 'Circle Component' },
  ellipse: { zh: '椭圆形组件', en: 'Ellipse Component' },
  star: { zh: '五角星组件', en: 'Star Component' },
  'n-star': { zh: '多角形组件', en: 'N-Star Component' },
  pentagram: { zh: '星形组件', en: 'Pentagram Component' },
  triangle: { zh: '三角形组件', en: 'Triangle Component' },
  'right-triangle': { zh: '直角三角形组件', en: 'Right Triangle Component' },
  hexagon: { zh: '六边形组件', en: 'Hexagon Component' },
  pentagon: { zh: '五边形组件', en: 'Pentagon Component' },
  diamond: { zh: '菱形组件', en: 'Diamond Component' },
  parallelogram: { zh: '平行四边形组件', en: 'Parallelogram Component' },
  trapezoid: { zh: '梯形组件', en: 'Trapezoid Component' },
  polygon: { zh: '多边形组件', en: 'Polygon Component' },
  arc: { zh: '弧形组件', en: 'Arc Component' },
}

function createLocalizedNodeDefaultName(type: Node2D['type'], nodes: Node2D[]): string {
  let locale = 'zh-CN'
  try {
    if (window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US') locale = 'en-US'
  } catch {
    // ignore storage errors
  }
  const entry = LOCALIZED_DEFAULT_NAMES[type]
  if (!entry) return ''
  const base = locale === 'en-US' ? entry.en : entry.zh
  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^${escaped}\\s*(\\d+)$`)
  let max = 0
  for (const n of nodes) {
    if (n.type !== type) continue
    const m = pattern.exec(n.name)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return locale === 'en-US' ? `${base} ${max + 1}` : `${base}${max + 1}`
}

function normalizeLegacyDefaultNodeNames(nodes: Node2D[]): Node2D[] {
  let locale = 'zh-CN'
  try {
    if (window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US') locale = 'en-US'
  } catch {
    // ignore storage errors
  }
  let changed = false
  const next = nodes.map((n) => {
    if (
      ['rect', 'round-rect', 'circle', 'ellipse', 'star', 'pentagram', 'n-star', 'triangle', 'right-triangle', 'hexagon', 'pentagon', 'diamond', 'parallelogram', 'trapezoid', 'polygon', 'arc'].includes(n.type)
    ) {
      const patch: Partial<Node2D> = {}
      if (n.fill === '#1e293b') patch.fill = '#ffffff'
      if (n.clipPercentage === undefined) patch.clipPercentage = 1
      if (n.clipDirection === undefined) patch.clipDirection = 'none'
      if (n.type === 'circle' && n.shapeCircle === undefined) patch.shapeCircle = true
      if (n.type === 'ellipse' && n.shapeCircle === undefined) patch.shapeCircle = false
      if (n.type === 'arc') {
        if (n.arcCircle === undefined) patch.arcCircle = true
        if (n.closePath === undefined && n.arcClose !== undefined) patch.closePath = n.arcClose
        else if (n.closePath === undefined) patch.closePath = true
      }
      if (Object.keys(patch).length > 0) {
        changed = true
        return { ...n, ...patch }
      }
      return n
    }
    if (n.type === 'irregular') {
      if (n.closePath === undefined || n.clipPercentage === undefined) {
        changed = true
        return {
          ...n,
          closePath: n.closePath ?? true,
          clipPercentage: n.clipPercentage ?? 1,
          clipDirection: n.clipDirection ?? ('none' as const),
        }
      }
      return n
    }
    if (n.type === 'arrow' || n.type === 'double-arrow') {
      if (!n.arrowStyle) {
        changed = true
        const legacy = n.widgetConfig?.toArrowStyle ?? n.widgetConfig?.fromArrowStyle ?? 'solid'
        return { ...n, arrowStyle: legacy }
      }
      return n
    }
    if (n.type === 'edge' || n.type === 'cross-line') {
      if (n.edgeStyle === 'straight') {
        changed = true
        return { ...n, edgeStyle: n.type === 'cross-line' ? ('cross' as const) : ('points' as const) }
      }
      if (n.edgeStyle === 'ortho') {
        changed = true
        return { ...n, edgeStyle: 'ortho2' as const }
      }
      return n
    }
    const mapped = LOCALIZED_DEFAULT_NAMES[n.type]
    if (mapped && n.type !== 'text' && n.type !== 'pipe2d') {
      const oldPattern = new RegExp(`^${n.type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').toUpperCase()}\\s*(\\d+)$`)
      const legacy = oldPattern.exec(n.name.trim())
      if (legacy) {
        changed = true
        const base = locale === 'en-US' ? mapped.en : mapped.zh
        return { ...n, name: locale === 'en-US' ? `${base} ${legacy[1]}` : `${base}${legacy[1]}` }
      }
      return n
    }
    if (n.type !== 'text' && n.type !== 'pipe2d') return n
    const m =
      n.type === 'text'
        ? /^(?:TEXT|text)\s*(\d+)$/.exec(n.name.trim())
        : /^(?:PIPE2D|pipe2d|PIPELINE|pipeline)\s*(\d+)$/.exec(n.name.trim())
    if (!m) return n
    changed = true
    const base =
      n.type === 'text'
        ? locale === 'en-US'
          ? 'Text Component'
          : '文本组件'
        : locale === 'en-US'
          ? 'Pipeline Component'
          : '管线组件'
    const num = m[1]
    return { ...n, name: locale === 'en-US' ? `${base} ${num}` : `${base}${num}` }
  })
  return changed ? next : nodes
}

const DRAFT_STORAGE_KEY = 'twin-studio:draft:v1'

function loadInitialDocument(): SceneDocument {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (raw) {
      const parsed = sceneDocumentSchema.safeParse(JSON.parse(raw))
      if (parsed.success) {
        const doc = parsed.data
        const normalizedNodes = normalizeLegacyDefaultNodeNames(doc.nodes2d)
        return normalizedNodes === doc.nodes2d ? doc : { ...doc, nodes2d: normalizedNodes }
      }
    }
  } catch {
    // fallback to default park demo
  }
  return createParkDemoScene()
}

export const useStudioStore = create<StudioState>()(
  temporal(
    (set, get) => ({
      document: loadInitialDocument(),
      studioMode: 'edit',
      selectedId: null,
      selectedIds: [],
      drawing2DType: null,
      transformMode: 'translate',
      transformSpace: 'world',
      snapEnabled: false,
      roamActive: false,
      measureActive: false,
      measurePoints: [],
      activeBookmark: null,
      nodeMaterialOpen: false,
      animationOpen: false,
      animationPlaying: false,
      animationTime: 0,
      toastMessage: null,
      copiedStyle: null,
      copiedNodeId: null,
      copiedNodes2d: [],
      lastSavedAt: null,

      setStudioMode: (studioMode) =>
        set({
          studioMode,
          selectedId: studioMode === 'preview' ? null : get().selectedId,
          selectedIds: studioMode === 'preview' ? [] : get().selectedIds,
          measureActive: false,
        }),

      setSceneMode: (mode) =>
        set((state) => ({
          selectedId: null,
          selectedIds: [],
          roamActive: false,
          measureActive: false,
          document: { ...state.document, mode },
        })),

      setSelectedId: (id, multi = false) =>
        set((state) => {
          if (!id) return { selectedId: null, selectedIds: [] }
          if (!multi) return { selectedId: id, selectedIds: [id] }
          const exists = state.selectedIds.includes(id)
          const nextIds = exists
            ? state.selectedIds.filter((x) => x !== id)
            : [...state.selectedIds, id]
          return {
            selectedIds: nextIds,
            selectedId: nextIds[nextIds.length - 1] ?? null,
          }
        }),

      setSelectedIds: (ids) =>
        set({
          selectedIds: ids,
          selectedId: ids[ids.length - 1] ?? null,
        }),

      copySelectedNode: () => {
        const { selectedId, selectedIds, document } = get()
        const ids = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []
        if (ids.length === 0) return
        if (document.mode === '2d') {
          const allIds = new Set<string>(ids)
          let changed = true
          while (changed) {
            changed = false
            for (const n of document.nodes2d) {
              if (n.parentId && allIds.has(n.parentId) && !allIds.has(n.id)) {
                allIds.add(n.id)
                changed = true
              }
            }
          }
          const picked = document.nodes2d.filter((n) => allIds.has(n.id)).map((n) => structuredClone(n))
          if (picked.length === 0) return
          set({
            copiedNodeId: picked[0]!.id,
            copiedNodes2d: picked,
            toastMessage:
              ids.length > 1
                ? `已复制 ${ids.length} 个节点 (Ctrl+V 粘贴)`
                : '已复制选中节点 (Ctrl+V 粘贴)',
          })
          return
        }
        set({ copiedNodeId: ids[0]!, toastMessage: '已复制选中节点 (Ctrl+V 粘贴)' })
      },

      pasteCopiedNode: (at) => {
        const { copiedNodeId, copiedNodes2d, document } = get()
        if (document.mode === '3d') {
          if (!copiedNodeId) return
          get().duplicateNode3D(copiedNodeId)
          set({ toastMessage: '已粘贴 3D 节点副本' })
          return
        }
        if (document.mode === '2d') {
          const sources =
            copiedNodes2d.length > 0
              ? copiedNodes2d
              : copiedNodeId
                ? document.nodes2d.filter((n) => n.id === copiedNodeId)
                : []
          if (sources.length === 0) return
          const minX = Math.min(...sources.map((n) => n.x))
          const minY = Math.min(...sources.map((n) => n.y))
          const dx = at ? Math.round(at.x - minX) : 24
          const dy = at ? Math.round(at.y - minY) : 24
          const stamp = Date.now().toString(36)
          const idMap = new Map<string, string>()
          sources.forEach((src, idx) => idMap.set(src.id, `n2d-${stamp}-${idx}`))
          const clones: Node2D[] = sources.map((src) => ({
            ...structuredClone(src),
            id: idMap.get(src.id)!,
            name: src.parentId && idMap.has(src.parentId) ? src.name : `${src.name} (副本)`,
            x: src.x + dx,
            y: src.y + dy,
            parentId: src.parentId && idMap.has(src.parentId) ? idMap.get(src.parentId)! : null,
          }))
          const topClones = clones.filter((c) => !c.parentId)
          const selectIds = (topClones.length > 0 ? topClones : clones).map((c) => c.id)
          set((state) => ({
            selectedId: selectIds[0] ?? null,
            selectedIds: selectIds,
            toastMessage: selectIds.length > 1 ? `已粘贴 ${selectIds.length} 个节点副本` : '已粘贴 2D 节点副本',
            document: { ...state.document, nodes2d: [...state.document.nodes2d, ...clones] },
          }))
        }
      },

      focusSelectedNode: () => {
        const { selectedId, document } = get()
        if (!selectedId || document.mode !== '3d') return
        const node = document.nodes3d.find((n) => n.id === selectedId)
        if (!node) return
        const [x, y, z] = node.transform.position
        set({
          activeBookmark: {
            id: `focus-${Date.now()}`,
            name: `聚焦 ${node.name}`,
            position: [x + 8, y + 6, z + 8],
            target: [x, y, z],
          },
          toastMessage: `已聚焦至「${node.name}」`,
        })
      },

      addRoamPoint: (pt) =>
        set((state) => ({
          toastMessage: `已记录漫游路径点 #${state.document.roamPath.length + 1}`,
          document: { ...state.document, roamPath: [...state.document.roamPath, pt] },
        })),

      clearRoamPath: () =>
        set((state) => ({
          roamActive: false,
          toastMessage: '已清空漫游路径',
          document: { ...state.document, roamPath: [] },
        })),

      addBookmark: (name, position, target) =>
        set((state) => {
          const bm: CameraBookmark = {
            id: `bm-${Date.now().toString(36)}`,
            name: name.trim() || `视角 ${state.document.cameraBookmarks.length + 1}`,
            position,
            target,
          }
          return {
            toastMessage: `已保存视角书签「${bm.name}」`,
            document: { ...state.document, cameraBookmarks: [...state.document.cameraBookmarks, bm] },
          }
        }),

      deleteBookmark: (id) =>
        set((state) => ({
          document: {
            ...state.document,
            cameraBookmarks: state.document.cameraBookmarks.filter((b) => b.id !== id),
          },
        })),

      groupSelected: () =>
        set((state) => {
          const ids = state.selectedIds
          if (ids.length < 2) return state
          if (state.document.mode === '3d') {
            const groupId = `group-${Date.now().toString(36)}`
            const groupNode: Node3D = {
              id: groupId,
              name: `组合节点 (${ids.length})`,
              type: 'group',
              parentId: null,
              visible: true,
              locked: false,
              castShadow: false,
              receiveShadow: false,
              transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
            }
            return {
              selectedId: groupId,
              selectedIds: [groupId],
              document: {
                ...state.document,
                nodes3d: [
                  ...state.document.nodes3d.map((n) => (ids.includes(n.id) ? { ...n, parentId: groupId } : n)),
                  groupNode,
                ],
              },
            }
          }
          if (state.document.mode === '2d') {
            const targets = state.document.nodes2d.filter((n) => ids.includes(n.id))
            if (targets.length < 2) return state
            const minX = Math.min(...targets.map((n) => n.x))
            const minY = Math.min(...targets.map((n) => n.y))
            const maxX = Math.max(...targets.map((n) => n.x + n.width))
            const maxY = Math.max(...targets.map((n) => n.y + n.height))
            const groupId = `grp2d-${Date.now().toString(36)}`
            const groupNode: Node2D = {
              id: groupId,
              name: `2D 组合 (${targets.length})`,
              type: 'group2d',
              parentId: null,
              visible: true,
              locked: false,
              x: minX - 8,
              y: minY - 8,
              width: maxX - minX + 16,
              height: maxY - minY + 16,
              rotation: 0,
              fill: 'rgba(56,189,248,0.06)',
              stroke: '#38bdf8',
              strokeWidth: 1,
              opacity: 1,
              cornerRadius: 8,
              fontSize: 12,
              sides: 6,
              value: 0,
              checked: false,
              dashFlow: false,
            }
            return {
              selectedId: groupId,
              selectedIds: [groupId],
              document: {
                ...state.document,
                nodes2d: [
                  groupNode,
                  ...state.document.nodes2d.map((n) => (ids.includes(n.id) ? { ...n, parentId: groupId } : n)),
                ],
              },
            }
          }
          return state
        }),

      ungroupSelected: () =>
        set((state) => {
          const id = state.selectedId
          if (!id) return state
          if (state.document.mode === '3d') {
            const target = state.document.nodes3d.find((n) => n.id === id && n.type === 'group')
            if (!target) return state
            return {
              selectedId: null,
              selectedIds: [],
              document: {
                ...state.document,
                nodes3d: state.document.nodes3d
                  .filter((n) => n.id !== id)
                  .map((n) => (n.parentId === id ? { ...n, parentId: target.parentId } : n)),
              },
            }
          }
          if (state.document.mode === '2d') {
            const target = state.document.nodes2d.find((n) => n.id === id && n.type === 'group2d')
            if (!target) return state
            return {
              selectedId: null,
              selectedIds: [],
              document: {
                ...state.document,
                nodes2d: state.document.nodes2d
                  .filter((n) => n.id !== id)
                  .map((n) => (n.parentId === id ? { ...n, parentId: null } : n)),
              },
            }
          }
          return state
        }),

      setAnimationOpen: (animationOpen) => set({ animationOpen }),
      toggleAnimationPlaying: () => set((s) => ({ animationPlaying: !s.animationPlaying })),
      setAnimationTime: (animationTime) => set({ animationTime }),
      showToast: (toastMessage) => set({ toastMessage }),
      saveDraftNow: (silent = false) => {
        try {
          window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(get().document))
          const now = new Date().toLocaleTimeString()
          set({ lastSavedAt: now, ...(silent ? {} : { toastMessage: `场景「${get().document.name}」已保存 (${now})` }) })
        } catch {
          if (!silent) set({ toastMessage: '本地保存失败（存储空间不足）' })
        }
      },

      addLayer: (name, options) =>
        set((state) => {
          const layers = state.document.layers ?? [
            { id: 'layer-default', name: '默认业务层', visible: true, locked: false, color: '#38bdf8' },
          ]
          const colors = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f472b6']
          const next: SceneLayer = {
            id: `layer-${Date.now().toString(36)}`,
            name: name.trim() || `业务图层 ${layers.length + 1}`,
            visible: options?.visible ?? true,
            locked: options?.locked ?? false,
            color: options?.color || colors[layers.length % colors.length]!,
          }
          return { document: { ...state.document, layers: [...layers, next] } }
        }),

      updateLayer: (id, patch) =>
        set((state) => {
          const layers = state.document.layers ?? [
            { id: 'layer-default', name: '默认业务层', visible: true, locked: false, color: '#38bdf8' },
          ]
          return {
            document: {
              ...state.document,
              layers: layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
            },
          }
        }),

      deleteLayer: (id) =>
        set((state) => ({
          document: {
            ...state.document,
            layers: (state.document.layers ?? []).filter((l) => l.id !== id),
            nodes3d: state.document.nodes3d.map((n) => (n.layerId === id ? { ...n, layerId: undefined } : n)),
            nodes2d: state.document.nodes2d.map((n) => (n.layerId === id ? { ...n, layerId: undefined } : n)),
          },
        })),

      addAnimationTrack: (nodeId) =>
        set((state) => {
          const node = state.document.nodes3d.find((n) => n.id === nodeId)
          if (!node) return state
          const track: KeyframeTrack = {
            id: `anim-${Date.now().toString(36)}`,
            name: `${node.name} · 旋转动画`,
            nodeId,
            property: 'rotationY',
            from: 0,
            to: 6.28,
            duration: 4,
            loop: true,
          }
          return {
            animationOpen: true,
            document: {
              ...state.document,
              animations: [...(state.document.animations ?? []), track],
            },
          }
        }),

      updateAnimationTrack: (id, patch) =>
        set((state) => ({
          document: {
            ...state.document,
            animations: (state.document.animations ?? []).map((t) => (t.id === id ? { ...t, ...patch } : t)),
          },
        })),

      deleteAnimationTrack: (id) =>
        set((state) => ({
          document: {
            ...state.document,
            animations: (state.document.animations ?? []).filter((t) => t.id !== id),
          },
        })),

      convertSelectedToSymbol: (name) =>
        set((state) => {
          const ids = state.selectedIds.length > 0 ? state.selectedIds : state.selectedId ? [state.selectedId] : []
          const picked = state.document.nodes2d.filter((n) => ids.includes(n.id))
          if (picked.length === 0) return state
          const minX = Math.min(...picked.map((n) => n.x))
          const minY = Math.min(...picked.map((n) => n.y))
          const maxX = Math.max(...picked.map((n) => n.x + n.width))
          const maxY = Math.max(...picked.map((n) => n.y + n.height))
          const normalized = picked.map((n) => ({ ...structuredClone(n), x: n.x - minX, y: n.y - minY }))
          const customProps = picked.flatMap((n) => n.customProperties ?? [])
          const sym: CustomSymbolSpec = {
            id: `csym-${Date.now().toString(36)}`,
            name: name.trim() || `自定义图标 ${(state.document.customSymbols?.length ?? 0) + 1}`,
            width: Math.max(40, maxX - minX),
            height: Math.max(40, maxY - minY),
            shapes: normalized,
            customProperties:
              customProps.length > 0
                ? customProps
                : [{ key: 'status', label: '运行状态', type: 'string', value: '正常', bindable: true }],
          }
          return {
            toastMessage: `已生成可复用图标「${sym.name}」（含 ${sym.customProperties.length} 个数据属性），可在组件库拖出复用`,
            document: {
              ...state.document,
              customSymbols: [...(state.document.customSymbols ?? []), sym],
            },
          }
        }),

      addCustomSymbolInstance: (customSymbolId, pos) =>
        set((state) => {
          const sym = (state.document.customSymbols ?? []).find((s) => s.id === customSymbolId)
          if (!sym) return state
          const id = `csym-inst-${Date.now().toString(36)}`
          const count = state.document.nodes2d.length
          const node: Node2D = {
            id,
            name: sym.name,
            type: 'symbol',
            parentId: null,
            visible: true,
            locked: false,
            x: pos ? Math.round(pos.x - sym.width / 2) : 120 + (count % 5) * 40,
            y: pos ? Math.round(pos.y - sym.height / 2) : 100 + (count % 5) * 40,
            width: sym.width,
            height: sym.height,
            rotation: 0,
            fill: '#1e293b',
            stroke: '#38bdf8',
            strokeWidth: 2,
            opacity: 1,
            cornerRadius: 8,
            text: sym.name,
            fontSize: 13,
            sides: 6,
            value: 0,
            checked: true,
            dashFlow: false,
            customSymbolId: sym.id,
            customProperties: structuredClone(sym.customProperties),
          }
          return {
            selectedId: id,
            selectedIds: [id],
            document: { ...state.document, mode: '2d', nodes2d: [...state.document.nodes2d, node] },
          }
        }),

      triggerNodeEvents: (nodeId, trigger) => {
        const state = get()
        const node =
          state.document.mode === '3d'
            ? state.document.nodes3d.find((n) => n.id === nodeId)
            : state.document.nodes2d.find((n) => n.id === nodeId)
        const handlerCode = node?.eventHandlers?.[trigger]
        if (handlerCode) {
          try {
            const handler = new Function(
              'event',
              'data',
              'view',
              'point',
              'width',
              'height',
              handlerCode,
            )
            handler(
              { trigger },
              node,
              null,
              undefined,
              node && 'width' in node ? node.width : 0,
              node && 'height' in node ? node.height : 0,
            )
          } catch (err) {
            set({ toastMessage: `事件处理异常：${err instanceof Error ? err.message : String(err)}` })
          }
        }
        const matched = (node?.events ?? []).filter(
          (e) => e.trigger === trigger || (trigger === 'mouseenter' && e.trigger === 'hover'),
        )
        if (matched.length === 0) return
        for (const ev of matched) {
          if (ev.dbCheck) {
            const title = ev.title?.trim() || '二次确认'
            const message = ev.message?.trim() || '确定执行该操作吗？'
            if (!window.confirm(`${title}\n\n${message}`)) continue
          }
          if (ev.action === 'alert') {
            set({ toastMessage: ev.value || `触发事件：${node?.name}` })
          } else if (ev.action === 'openDialog') {
            set({ toastMessage: `弹窗：${ev.value || node?.name || '信息详情'}` })
          } else if (ev.action === 'openLink' && ev.value) {
            window.open(ev.value, '_blank', 'noopener,noreferrer')
          } else if (ev.action === 'toggleExplode') {
            const cur = get().document.environment3d.explodeFactor ?? 0
            const scope = ev.explodeScope ?? 0.75
            get().updateEnvironment3D({ explodeFactor: cur > 0.1 ? 0 : scope })
          } else if (ev.action === 'floorAnim') {
            const cur = get().document.environment3d.floorExpand
            const gap = ev.floorGap ?? 0.8
            get().updateEnvironment3D({ floorExpand: cur > 0.1 ? 0 : gap })
          } else if (ev.action === 'toggleRoam') {
            get().toggleRoam()
          } else if (ev.action === 'playAnimation') {
            set((s) => ({ animationPlaying: !s.animationPlaying }))
          } else if (ev.action === 'playNodeAnimation') {
            set({ toastMessage: `触发节点动画：${ev.animationName || node?.name}` })
          } else if (ev.action === 'toggleLayer' && ev.targetId) {
            const layer = (get().document.layers ?? []).find((l) => l.id === ev.targetId)
            if (layer) get().updateLayer(layer.id, { visible: !layer.visible })
          } else if (ev.action === 'toggleVisible' && ev.targetId) {
            const n3 = get().document.nodes3d.find((n) => n.id === ev.targetId)
            if (n3) get().updateNode3D(n3.id, { visible: !n3.visible })
            const n2 = get().document.nodes2d.find((n) => n.id === ev.targetId)
            if (n2) get().updateNode2D(n2.id, { visible: !n2.visible })
          } else if (ev.action === 'setProperty' && ev.propertyName) {
            const targetId = ev.targetId || nodeId
            const n2 = get().document.nodes2d.find((n) => n.id === targetId)
            if (n2) {
              const prop = ev.propertyName
              if (prop === 'text' || prop === 'fill' || prop === 'stroke') {
                get().updateNode2D(n2.id, { [prop]: ev.value ?? '' })
              } else if (prop === 'value' || prop === 'opacity') {
                get().updateNode2D(n2.id, { [prop]: Number(ev.value ?? 0) })
              }
            }
          } else if (ev.action === 'focusNode') {
            const target = get().document.nodes3d.find((n) => n.id === (ev.targetId || nodeId))
            if (target) {
              const [x, y, z] = target.transform.position
              get().flyToBookmark({
                id: `focus-${target.id}`,
                name: `聚焦 ${target.name}`,
                position: [x + 8, y + 6, z + 8],
                target: [x, y, z],
              })
            }
          } else if (ev.action === 'flyTo') {
            const bm = get().document.cameraBookmarks.find((b) => b.id === ev.targetId) ?? get().document.cameraBookmarks[0]
            if (bm) get().flyToBookmark(bm)
          } else if (ev.action === 'script' && ev.value) {
            try {
              const fn = new Function('node', 'doc', 'notify', ev.value)
              fn(node, get().document, (msg: string) => set({ toastMessage: String(msg) }))
            } catch (err) {
              set({ toastMessage: `脚本执行异常：${err instanceof Error ? err.message : String(err)}` })
            }
          }
          if (ev.actionFunction) {
            try {
              const fn = new Function('rt', 'view', 'data', 'event', ev.actionFunction)
              fn(null, null, node, { trigger })
            } catch (err) {
              set({
                toastMessage: `动作函数执行异常：${err instanceof Error ? err.message : String(err)}`,
              })
            }
          }
        }
      },
      setTransformMode: (transformMode) => set({ transformMode }),
      setTransformSpace: (transformSpace) => set({ transformSpace }),
      toggleSnap: () => set((state) => ({ snapEnabled: !state.snapEnabled })),
      toggleRoam: () => set((state) => ({ roamActive: !state.roamActive })),
      toggleMeasure: () =>
        set((state) => ({
          measureActive: !state.measureActive,
          measurePoints: state.measureActive ? [] : state.measurePoints,
          selectedId: null,
        })),
      addMeasurePoint: (pt) => set((state) => ({ measurePoints: [...state.measurePoints, pt] })),
      clearMeasure: () => set({ measurePoints: [] }),
      flyToBookmark: (bm) => set({ activeBookmark: { ...bm }, roamActive: false }),
      setNodeMaterialOpen: (nodeMaterialOpen) => set({ nodeMaterialOpen }),

      loadPreset: (preset) => {
        const next =
          preset === 'park'
            ? createParkDemoScene()
            : preset === 'factory'
              ? createFactoryDemoScene()
              : preset === 'gis'
                ? createGisDemoScene()
                : preset === 'blank2d'
                  ? createBlankScene('2d')
                  : createBlankScene('3d')
        set({
          document: next,
          selectedId: null,
          studioMode: 'edit',
          roamActive: false,
          measureActive: false,
          measurePoints: [],
          activeBookmark: null,
        })
      },

      importDocument: (raw) => {
        const parsed = sceneDocumentSchema.safeParse(raw)
        if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? '场景 JSON 格式错误' }
        }
        set({ document: parsed.data, selectedId: null })
        return { ok: true }
      },

      replaceDocument: (document) =>
        set({
          document: (() => {
            const normalizedNodes = normalizeLegacyDefaultNodeNames(document.nodes2d)
            return normalizedNodes === document.nodes2d ? document : { ...document, nodes2d: normalizedNodes }
          })(),
          selectedId: null,
          selectedIds: [],
          studioMode: 'edit',
          roamActive: false,
          measureActive: false,
          measurePoints: [],
          activeBookmark: null,
        }),

      instantiateResourceAsset: (asset, pos) => {
        const stamp = Date.now().toString(36)
        if (asset.canvasMode === '2d') {
          let width = Math.max(24, Math.round(asset.width || 160))
          let height = Math.max(24, Math.round(asset.height || 120))
          if (asset.nodes2d.length > 0) {
            const minX = Math.min(...asset.nodes2d.map((n) => n.x))
            const minY = Math.min(...asset.nodes2d.map((n) => n.y))
            const maxX = Math.max(...asset.nodes2d.map((n) => n.x + Math.max(1, n.width)))
            const maxY = Math.max(...asset.nodes2d.map((n) => n.y + Math.max(1, n.height)))
            width = Math.max(24, Math.round(maxX - minX))
            height = Math.max(24, Math.round(maxY - minY))
          }
          const x = pos ? Math.round(pos.x - width / 2) : 80
          const y = pos ? Math.round(pos.y - height / 2) : 80
          const inst: Node2D = {
            id: `inst2d-${stamp}`,
            name: asset.name,
            type: 'resource-instance',
            parentId: null,
            visible: true,
            locked: false,
            x,
            y,
            width,
            height,
            rotation: 0,
            fill: 'transparent',
            stroke: '#38bdf8',
            strokeWidth: 0,
            opacity: 1,
            cornerRadius: 0,
            fontSize: 13,
            sides: 6,
            value: 0,
            checked: false,
            dashFlow: false,
            resourceAssetId: asset.id,
            resourceKind: asset.kind,
            state: asset.defaultStateId ?? asset.states[0]?.value ?? asset.states[0]?.id,
            customProperties: asset.dataBindings.length > 0 ? structuredClone(asset.dataBindings) : undefined,
            animations: asset.animBindings.length > 0 ? structuredClone(asset.animBindings) : undefined,
          }
          set((state) => ({
            selectedId: inst.id,
            selectedIds: [inst.id],
            toastMessage: `已插入资源「${asset.name}」`,
            document: {
              ...state.document,
              mode: '2d',
              nodes2d: [...state.document.nodes2d, inst],
            },
          }))
          return
        }

        const sourceNodes = asset.nodes3d.filter((n) => n.type !== 'light')
        if (sourceNodes.length === 0) return
        const groupId = sourceNodes.length > 1 ? `inst3d-grp-${stamp}` : null
        const cloned3d: Node3D[] = sourceNodes.map((n, idx) => ({
          ...structuredClone(n),
          id: `inst3d-${stamp}-${idx}`,
          parentId: groupId ?? null,
          ...(idx === 0 && !groupId
            ? { resourceAssetId: asset.id, resourceKind: asset.kind }
            : {}),
          customProperties:
            idx === 0 && asset.dataBindings.length > 0
              ? [...(n.customProperties ?? []), ...structuredClone(asset.dataBindings)]
              : n.customProperties,
          animations:
            idx === 0 && asset.animBindings.length > 0
              ? [...(n.animations ?? []), ...structuredClone(asset.animBindings)]
              : n.animations,
        }))
        const groupNode: Node3D | null = groupId
          ? {
              id: groupId,
              name: asset.name,
              type: 'group',
              parentId: null,
              visible: true,
              locked: false,
              castShadow: false,
              receiveShadow: false,
              transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
              resourceAssetId: asset.id,
              resourceKind: asset.kind,
              customProperties: structuredClone(asset.dataBindings),
              animations: structuredClone(asset.animBindings),
            }
          : null
        const primaryId = groupNode ? groupNode.id : cloned3d[0]!.id
        set((state) => ({
          selectedId: primaryId,
          selectedIds: [primaryId],
          toastMessage: `已插入 3D 资源「${asset.name}」`,
          document: {
            ...state.document,
            mode: '3d',
            nodes3d: [...state.document.nodes3d, ...(groupNode ? [groupNode] : []), ...cloned3d],
          },
        }))
      },

      addPrimitive3D: (type, lightKind = 'point') => {
        const id = `${type}-${Date.now().toString(36)}`
        const base: Node3D = {
          id,
          name: `${NODE_LABEL[type]} ${get().document.nodes3d.length + 1}`,
          type,
          parentId: null,
          visible: true,
          locked: false,
          castShadow: !['billboard', 'clipbox', 'water', 'particle', 'gis-flyline', 'gis-flood'].includes(type),
          receiveShadow: !['light', 'billboard', 'clipbox', 'particle', 'gis-flyline'].includes(type),
          transform: {
            position: [0, type === 'floor' || type === 'plane' || type === 'water' ? 0.08 : type === 'light' ? 6 : 1.5, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
          },
          ...(type === 'light'
            ? {
                light: {
                  kind: lightKind,
                  color: '#ffffff',
                  groundColor: '#1e293b',
                  intensity: lightKind === 'point' ? 4 : 2,
                  distance: 35,
                  angle: 0.6,
                },
              }
            : type === 'splat'
              ? {
                  splat: { url: '', alphaTest: 0.1 },
                }
              : type === 'billboard' || type === 'video-panel'
                ? {
                    billboard: {
                      title: NODE_LABEL[type],
                      subtitle: type === 'video-panel' ? 'HLS 监控视频贴图' : '等待数据绑定',
                      accentColor: '#38bdf8',
                    },
                  }
              : type === 'clipbox'
                ? { geometry: { width: 6, height: 4, depth: 6 }, clipbox: { mode: 'inner', enabled: true } }
                : type === 'csg-mesh'
                  ? {
                      material: createDefaultMaterial({ color: '#6366f1', metalness: 0.5, roughness: 0.25 }),
                      csg: { operation: 'subtract', shapeA: 'box', shapeB: 'sphere', offsetB: [0.6, 0.4, 0.6] },
                    }
                  : type === 'water'
                    ? { geometry: { width: 8, depth: 6 }, water: { color: '#0284c7', waveSpeed: 1.3, waveHeight: 0.15 } }
                    : type === 'particle'
                      ? { particle: { kind: 'fire', count: 120, color: '#f97316', speed: 1.5 } }
                      : type === 'vegetation'
                        ? { vegetation: { kind: 'tree', count: 10, spread: 6 } }
                        : type === 'gis-flyline'
                          ? { gis: { from: [-8, 0.5, 6], to: [6, 3, -5], floodLevel: 0, maxFloodLevel: 5, color: '#38bdf8', tileLayer: 'none' } }
                          : type === 'gis-flood'
                            ? { geometry: { width: 20, depth: 20 }, gis: { floodLevel: 1.2, maxFloodLevel: 5, color: '#0284c7', tileLayer: 'none' } }
                            : type === 'gis-geojson'
                              ? { gis: { floodLevel: 0, maxFloodLevel: 5, color: '#38bdf8', tileLayer: 'dark', centerLat: 31.2304, centerLon: 121.4737, zoom: 15 } }
                            : type === 'gis-3dtiles'
                              ? { gis: { floodLevel: 0, maxFloodLevel: 5, color: '#38bdf8', centerLat: 31.2304, centerLon: 121.4737, zoom: 16, tilesetUrl: '' } }
                              : type === 'heatmap3d'
                                ? { geometry: { width: 10, depth: 8 }, heatmap3d: { intensity: 1.2, heightScale: 1.6 } }
                                : type === 'chart3d'
                                  ? { chart3d: { kind: 'bar', values: [42, 78, 56, 92, 64, 85], labels: ['1#', '2#', '3#', '4#', '5#', '6#'], color: '#38bdf8' } }
                                  : type === 'cloner'
                                    ? { cloner: { shape: 'cabinet', rows: 3, cols: 5, spacingX: 1.8, spacingZ: 2.4, color: '#334155' } }
                                    : type === 'trail-path'
                                      ? { geometry: { points: [[-6, 0.3, -4], [-2, 0.3, 3], [3, 0.3, -2], [6, 0.3, 4]] }, material: createDefaultMaterial({ color: '#22d3ee' }) }
                                      : type === 'webview3d'
                                        ? { webview: { url: '', width: 480, height: 300 } }
                                        : type === 'dissolve'
                                          ? { dissolve: { progress: 0.35, edgeColor: '#f97316' }, material: createDefaultMaterial({ color: '#38bdf8' }) }
                                          : type === 'text3d'
                                            ? { geometry: { text: '智慧园区 3D' }, material: createDefaultMaterial({ color: '#38bdf8' }) }
                            : type === 'wall'
                              ? { geometry: { width: 6, height: 3.2, depth: 0.3 }, material: createDefaultMaterial({ color: '#475569', roughness: 0.8 }) }
                              : type === 'floor'
                                ? { geometry: { width: 10, height: 0.2, depth: 10 }, material: createDefaultMaterial({ color: '#1e293b', roughness: 0.85 }) }
                                : type === 'pipe'
                                  ? {
                                      geometry: { radius: 0.2, points: [[-3, 0.5, 0], [0, 0.5, 0], [0, 0.5, 3]] },
                                      material: createDefaultMaterial({ color: '#06b6d4', emissive: '#0891b2', emissiveIntensity: 0.5, metalness: 0.65, roughness: 0.25 }),
                                    }
                                  : type === 'group'
                                    ? {}
                                    : { geometry: { width: 2, height: 2, depth: 2, radius: 1, tube: 0.35 }, material: createDefaultMaterial() }),
        }
        set((state) => ({
          selectedId: id,
          document: { ...state.document, mode: '3d', nodes3d: [...state.document.nodes3d, base] },
        }))
      },

      addNode3D: (node) =>
        set((state) => ({
          selectedId: node.id,
          selectedIds: [node.id],
          document: { ...state.document, mode: '3d', nodes3d: [...state.document.nodes3d, node] },
        })),

      addDevice3D: (kind, label) => {
        const id = `dev3d-${Date.now().toString(36)}`
        const count = get().document.nodes3d.length
        const node: Node3D = {
          id,
          name: `${label} #${count + 1}`,
          type: 'device3d',
          parentId: null,
          visible: true,
          locked: false,
          castShadow: true,
          receiveShadow: true,
          transform: { position: [(count % 4) * 2.5 - 3, 0, Math.floor(count / 4) * 2.5 - 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
          device3d: { kind, accentColor: '#38bdf8' },
          customProperties: [
            { key: 'status', label: '运行状态', type: 'string', value: '在线', bindable: true },
            { key: 'load', label: '当前负载', type: 'number', value: 68, bindable: true },
          ],
        }
        set((state) => ({
          selectedId: id,
          selectedIds: [id],
          document: { ...state.document, mode: '3d', nodes3d: [...state.document.nodes3d, node] },
        }))
      },

      addNodes3D: (nodes) =>
        set((state) => ({
          selectedId: nodes[0]?.id ?? state.selectedId,
          document: { ...state.document, mode: '3d', nodes3d: [...state.document.nodes3d, ...nodes] },
        })),

      updateNode3D: (id, patch) =>
        set((state) => ({
          document: {
            ...state.document,
            nodes3d: state.document.nodes3d.map((node) => (node.id === id ? { ...node, ...patch } : node)),
          },
        })),

      updateNodeTransform: (id, transform) =>
        set((state) => ({
          document: {
            ...state.document,
            nodes3d: state.document.nodes3d.map((node) => (node.id === id ? { ...node, transform } : node)),
          },
        })),

      updateNodeMaterial: (id, patch) =>
        set((state) => ({
          document: {
            ...state.document,
            nodes3d: state.document.nodes3d.map((node) =>
              node.id === id
                ? { ...node, material: { ...createDefaultMaterial(), ...node.material, ...patch } }
                : node,
            ),
          },
        })),

      duplicateNode3D: (id) => {
        const source = get().document.nodes3d.find((n) => n.id === id)
        if (!source) return
        const clone: Node3D = {
          ...structuredClone(source),
          id: `${source.type}-${Date.now().toString(36)}`,
          name: `${source.name} (副本)`,
          transform: {
            ...source.transform,
            position: [source.transform.position[0] + 1.5, source.transform.position[1], source.transform.position[2] + 1.5],
          },
        }
        set((state) => ({
          selectedId: clone.id,
          document: { ...state.document, nodes3d: [...state.document.nodes3d, clone] },
        }))
      },

      deleteNode3D: (id) =>
        set((state) => ({
          selectedId: state.selectedId === id ? null : state.selectedId,
          document: {
            ...state.document,
            nodes3d: state.document.nodes3d.filter((n) => n.id !== id && n.parentId !== id),
          },
        })),

      addNode2D: (type, symbolId, pos) => {
        const id = `n2d-${Date.now().toString(36)}`
        const count = get().document.nodes2d.length
        const isChart = type.startsWith('chart-')
        const isAnim = type.startsWith('anim-')
        const isWidget = ['gauge', 'ring-progress', 'liquid', 'arc-slider', 'arc-range-slider'].includes(type)
        const isInputLike = [
          'switch',
          'button',
          'toggle-button',
          'input',
          'input-number',
          'input-password',
          'input-email',
          'input-url',
          'input-percent',
          'select',
          'multi-select',
          'tpl-select',
          'tpl-multi-select',
          'cascader',
          'list-select',
          'area-select',
          'date-picker',
          'date-range',
          'datetime-picker',
          'datetime-range',
          'year-picker',
          'month-picker',
          'time-picker',
          'time-range',
          'color-picker',
          'button-group',
          'switch-group',
          'icon-group',
          'file-upload',
          'anim-marquee',
          'roam-panel',
          'weather-ctrl',
        ].includes(type)
        const isLargeBox = [
          'dialog-box',
          'embed-view',
          'html-box',
          'grid-layout',
          'flow-box',
          'split-box',
          'border-box',
          'collapse-panel',
          'tab-box',
          'transfer-box',
          'calendar-box',
          'timeline-box',
          'dynamic-panel',
          'heatmap2d',
          'video-wall2d',
          'form-box',
          'data-list',
          'data-tree',
          'tree-table',
          'drop-upload',
        ].includes(type)
        const symbolNames: Record<NonNullable<Node2D['symbolId']>, string> = {
          pump: '循环液泵',
          valve: '电控阀门',
          fan: '轴流风机',
          motor: '变频电机',
          tank: '压力储罐',
          transformer: '干式变电',
          sensor: '环境探头',
          cooler: '循环冷塔',
          hvac: '精密空调',
          cabinet: '高压配电柜',
          ups: '不间断电源',
          pv: '光伏发电板',
          charger: '直流充电桩',
          camera: '安防云台机',
          gate: '通道闸机',
          hydrant: '消防水栓',
        }
        const isPanelTpl = type.startsWith('panel-')
        const label =
          LOCALIZED_DEFAULT_NAMES[type]
            ? createLocalizedNodeDefaultName(type, get().document.nodes2d)
            : type === 'symbol' && symbolId
            ? symbolNames[symbolId]
            : type === 'panel-kpi'
              ? '实时总负荷'
              : type === 'panel-status'
                ? '1# 制冷机组'
                : type === 'panel-alarm'
                  ? '实时告警动态'
                  : type === 'panel-header'
                    ? '智慧园区孪生总览'
                    : type === 'panel-split'
                      ? '双区监控容器'
                      : `${type.toUpperCase()} ${count + 1}`
        const node: Node2D = {
          id,
          name: label,
          type,
          parentId: null,
          visible: true,
          locked: false,
          x: 100 + (count % 6) * 45,
          y: 90 + (count % 5) * 45,
          width:
            type === 'panel-header'
              ? 680
              : type === 'top-menu' || type === 'category-nav'
                ? 380
                : type === 'panel-split' || type === 'iframe2d' || type === 'video2d' || type === 'video-wall2d'
                  ? 360
                  : type === 'border-flow' || type === 'carousel' || type === 'zone-area' || isLargeBox
                    ? 300
                    : type === 'legend' || type === 'frosted-glass' || type === 'anim-marquee'
                      ? 260
                      : type === 'flop' || type === 'search-box' || type === 'roam-panel' || type === 'weather-ctrl' || type === 'pagination'
                        ? 260
                        : type === 'h-box' || type === 'v-box' || type === 'box-layout'
                          ? 300
                          : type === 'bus-line' || type === 'cross-line'
                            ? 200
                        : isAnim
                          ? 220
                          : type === 'count-card' || type === 'datetime-clock'
                            ? 180
                            : type === 'compass'
                              ? 120
                              : isPanelTpl
                                ? 250
                                : isChart
                                  ? 340
                                  : type === 'progress'
                                    ? 240
                                    : type === 'table'
                                      ? 280
                                      : type === 'panel'
                                        ? 320
                                        : type === 'gauge'
                                          ? 180
                                          : isWidget
                                            ? 156
                                        : type === 'radio-group' || type === 'checkbox-group' || type === 'textarea' || isInputLike
                                          ? 210
                                          : type === 'rate' || type === 'audio2d'
                                            ? 164
                                            : type === 'symbol'
                                              ? 112
                                              : 150,
          height:
            type === 'panel-header'
              ? 56
              : type === 'pagination'
                ? 40
                : type === 'bus-line' || type === 'cross-line'
                  ? 28
                  : type === 'h-box' || type === 'v-box' || type === 'box-layout'
                    ? 180
                    : type === 'panel-kpi'
                ? 106
                : type === 'panel-status'
                  ? 96
                  : type === 'panel-alarm' || type === 'compass'
                    ? 120
                    : type === 'panel-split' || type === 'border-flow' || type === 'iframe2d' || type === 'video2d' || type === 'zone-area' || isLargeBox
                      ? 200
                      : type === 'carousel' || type === 'frosted-glass' || type === 'side-menu' || isAnim
                        ? 150
                        : type === 'flop'
                          ? 92
                          : type === 'count-card' || type === 'datetime-clock'
                            ? 76
                            : isChart
                              ? 220
                              : type === 'table' || type === 'textarea'
                                ? 100
                                : type === 'panel'
                                  ? 220
                                  : type === 'gauge'
                                    ? 168
                                    : isWidget
                                      ? 156
                                      : type === 'symbol'
                                        ? 108
                                        : isInputLike || type === 'top-menu' || type === 'category-nav' || type === 'arrow' || type === 'double-arrow' || type === 'dash-line' || type === 'rate' || type === 'radio-group' || type === 'checkbox-group' || type === 'legend' || type === 'search-box' || type === 'audio2d'
                                          ? 40
                                          : type === 'progress'
                                            ? 32
                                            : type === 'slider' || type === 'range-slider' || type === 'multi-slider'
                                              ? 54
                                              : 84,
          rotation: 0,
          fill: isChart || type === 'progress' || type === 'ring-progress' || type === 'liquid' || type === 'gauge' ? 'transparent' : '#1e293b',
          stroke: '#38bdf8',
          strokeWidth: 2,
          opacity: 1,
          cornerRadius: type === 'round-rect' ? 16 : type === 'rect' ? 0 : 8,
          text:
            type === 'text'
              ? '双击编辑文本'
              : type === 'date-picker'
                ? '2026-11-28'
                : isChart || type === 'progress' || type === 'ring-progress' || type === 'liquid' || type === 'gauge'
                  ? ''
                  : label,
          chartShowLegend: isChart ? true : undefined,
          fontSize: 14,
          sides: 6,
          value: 72,
          checked: true,
          dashFlow: true,
          ...(type === 'pipe2d'
            ? {
                stroke: '#979797',
                strokeWidth: 1,
                capStyle: 'butt' as const,
                joinStyle: 'round' as const,
                dashEnabled: false,
                dashPattern: 'dashed' as const,
                dashWidth: 1,
                dashColor: '#ffffff',
                dashOffset: 0,
                borderPattern: 'solid' as const,
                borderWidthAbsolute: false,
                border3d: false,
                border3dColor: '#ffffff',
                edgeWidth: 0,
                edgeColor: '#0b1220',
                flowEnabled: false,
                flowGradient: true,
                flowStep: 5,
                flowSpeed: 1,
                flowBeginPercent: 0,
                flowGradientColor: '#38bdf8',
                flowGradientEdgeColor: '#0ea5e9',
                flowGap: 12,
                flowLength: 24,
                flowPrecision: 1,
                noteEnabled: false,
                noteText: '',
                noteFontSize: 12,
                noteColor: '#cbd5e1',
              }
            : {}),
          ...(type === 'edge' || type === 'cross-line'
            ? {
                width: type === 'cross-line' ? 200 : 220,
                height: type === 'cross-line' ? 28 : 40,
                stroke: '#38bdf8',
                strokeWidth: 2,
                capStyle: 'butt' as const,
                joinStyle: 'round' as const,
                borderPattern: 'solid' as const,
                dashEnabled: false,
                dashPattern: 'dashed' as const,
                dashWidth: 1,
                dashColor: '#ffffff',
                dashOffset: 0,
                border3d: false,
                border3dColor: '#ffffff',
                dash3d: false,
                dash3dColor: '#070A1C',
                edgeWidth: 0,
                edgeColor: '#0b1220',
                edgeGap: 0,
                edgeOrtho: 0.5,
                edgeStyle: (type === 'cross-line' ? 'cross' : 'points') as 'cross' | 'points',
                cornerRadius: 0,
                edgeSourceAnchorX: 0,
                edgeSourceAnchorY: 0.5,
                edgeSourceOffsetX: 0,
                edgeSourceOffsetY: 0,
                edgeSourceArrowShow: false,
                edgeSourceArrowStyle: 'concave' as const,
                edgeSourceArrowScale: 1,
                edgeTargetAnchorX: 1,
                edgeTargetAnchorY: 0.5,
                edgeTargetOffsetX: 0,
                edgeTargetOffsetY: 0,
                edgeTargetArrowShow: false,
                edgeTargetArrowStyle: 'concave' as const,
                edgeTargetArrowScale: 1,
                flowEnabled: false,
                flowGradient: true,
                flowStep: 5,
                flowSpeed: 1,
                flowBeginPercent: 0,
                flowGradientColor: '#38bdf8',
                flowGradientEdgeColor: '#0ea5e9',
                flowGap: 12,
                flowLength: 24,
                flowPrecision: 1,
              }
            : {}),
          ...(type === 'bus-line'
            ? {
                stroke: '#000000',
                strokeWidth: 4,
                capStyle: 'round' as const,
                joinStyle: 'round' as const,
              }
            : {}),
          ...(type === 'arrow' || type === 'double-arrow'
            ? {
                stroke: '#5bb5f9',
                arrowStyle: 'solid' as const,
              }
            : {}),
          ...(type === 'irregular'
            ? {
                fill: '#9c9c9c',
                stroke: '#9c9c9c',
                strokeWidth: 1,
                closePath: true,
                clipPercentage: 1,
                clipDirection: 'none' as const,
              }
            : {}),
          ...(['rect', 'round-rect', 'circle', 'ellipse', 'star', 'pentagram', 'n-star', 'triangle', 'right-triangle', 'hexagon', 'pentagon', 'diamond', 'parallelogram', 'trapezoid', 'polygon', 'arc'].includes(type)
            ? {
                fill: '#ffffff',
                clipPercentage: 1,
                clipDirection: 'none' as const,
                ...(type === 'circle' ? { shapeCircle: true } : {}),
                ...(type === 'ellipse' ? { shapeCircle: false } : {}),
                ...(type === 'arc' ? { arcCircle: true, closePath: true, startAngle: 180, endAngle: 360 } : {}),
              }
            : {}),
          symbolId: type === 'symbol' ? (symbolId ?? 'pump') : undefined,
          options:
            type === 'select' || type === 'multi-select'
              ? ['A 栋 · 研发中心', 'B 栋 · 数据中心', '冷站机房']
              : undefined,
          selectedOption: type === 'select' ? 'A 栋 · 研发中心' : undefined,
          points:
            type === 'line' || type === 'pipe2d'
              ? [
                  [120, 220],
                  [340, 220],
                ]
              : type === 'irregular'
                ? [
                    [20, 75],
                    [55, 12],
                    [125, 22],
                    [145, 70],
                    [92, 92],
                    [45, 84],
                  ]
                : undefined,
          widgetConfig:
            type === 'dynamic-panel'
              ? { activeState: '默认态', states: ['默认态', '运行态', '告警态'] }
              : undefined,
          mediaUrl:
            type === 'html-box'
              ? `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  html, body { margin: 0; padding: 12px; width: 100%; height: 100%; box-sizing: border-box; background: #0f172a; color: #e2e8f0; font-family: system-ui, sans-serif; }
  h3 { margin: 0 0 6px; font-size: 14px; color: #38bdf8; }
  p { margin: 0; font-size: 12px; color: #94a3b8; }
</style>
</head>
<body>
  <h3>HTML 容器</h3>
  <p>在右侧「内容」中编写自定义 HTML / CSS / JS。</p>
</body>
</html>`
              : undefined,
        }
        if (pos) {
          if (type === 'line' || type === 'pipe2d') {
            node.x = 0
            node.y = 0
            node.points = [
              [Math.round(pos.x - 100), Math.round(pos.y)],
              [Math.round(pos.x + 100), Math.round(pos.y)],
            ]
          } else {
            node.x = Math.round(pos.x - node.width / 2)
            node.y = Math.round(pos.y - node.height / 2)
          }
        }
        set((state) => ({
          selectedId: id,
          selectedIds: [id],
          document: { ...state.document, mode: '2d', nodes2d: [...state.document.nodes2d, node] },
        }))
      },

      setDrawing2DType: (type) => set({ drawing2DType: type }),

      addDrawnNode2D: (type, rawPoints) => {
        if (rawPoints.length < (type === 'irregular' || type === 'heatmap2d' || type === 'hotspot' || type === 'fixed-area' ? 3 : 2)) {
          set({ drawing2DType: null })
          return
        }
        const xs = rawPoints.map(([px]) => px)
        const ys = rawPoints.map(([, py]) => py)
        const pad = 10
        const minX = Math.round(Math.min(...xs) - pad)
        const minY = Math.round(Math.min(...ys) - pad)
        const maxX = Math.round(Math.max(...xs) + pad)
        const maxY = Math.round(Math.max(...ys) + pad)
        const width = Math.max(24, maxX - minX)
        const height = Math.max(24, maxY - minY)
        const localPoints: Array<[number, number]> = rawPoints.map(([px, py]) => [
          Math.round(px - minX),
          Math.round(py - minY),
        ])
        const id = `n2d-${Date.now().toString(36)}`
        const count = get().document.nodes2d.length
        const label =
          type === 'bus-line'
            ? '母线'
            : type === 'cross-line'
              ? '跨越线'
              : type === 'heatmap2d'
                ? '区域热力图'
                : type === 'hotspot'
                  ? '交互热区'
                  : type === 'fixed-area'
                    ? '固定区域'
                    : type === 'irregular'
                      ? '不规则图形'
                      : type
        const drawnName =
          type === 'pipe2d'
            ? createLocalizedNodeDefaultName(type, get().document.nodes2d)
            : `${label} ${count + 1}`
        const node: Node2D = {
          id,
          name: drawnName,
          type,
          parentId: null,
          visible: true,
          locked: false,
          x: minX,
          y: minY,
          width,
          height,
          rotation: 0,
          opacity: 1,
          fill:
            type === 'heatmap2d'
              ? 'rgba(11,18,32,0.55)'
              : type === 'hotspot'
                ? '#f56c6c'
                : type === 'fixed-area'
                  ? '#e6f5ff'
                  : type === 'irregular'
                    ? '#9c9c9c'
                    : 'transparent',
          stroke:
            type === 'heatmap2d'
              ? '#f97316'
              : type === 'hotspot'
                ? '#f56c6c'
                : type === 'fixed-area'
                  ? '#94a3b8'
                  : type === 'bus-line'
                    ? '#000000'
                    : type === 'irregular'
                      ? '#9c9c9c'
                      : '#38bdf8',
          cursor: type === 'hotspot' ? 'pointer' : undefined,
          strokeWidth: type === 'bus-line' ? 4 : type === 'irregular' ? 1 : 2,
          closePath: type === 'irregular' ? true : undefined,
          clipPercentage: type === 'irregular' ? 1 : undefined,
          clipDirection: type === 'irregular' ? ('none' as const) : undefined,
          capStyle: type === 'bus-line' ? 'round' : undefined,
          cornerRadius: 0,
          sides: 6,
          fontSize: 13,
          value: 0,
          minValue: 0,
          maxValue: type === 'heatmap2d' ? 30 : 100,
          checked: false,
          dashFlow: false,
          points: localPoints,
          ...(type === 'pipe2d'
            ? {
                stroke: '#979797',
                strokeWidth: 1,
                capStyle: 'butt' as const,
                joinStyle: 'round' as const,
                borderPattern: 'solid' as const,
                borderWidthAbsolute: false,
                border3d: false,
                border3dColor: '#ffffff',
                edgeWidth: 0,
                edgeColor: '#0b1220',
                dashEnabled: false,
                dashPattern: 'dashed' as const,
                dashWidth: 1,
                dashColor: '#ffffff',
                dashOffset: 0,
                flowEnabled: false,
                flowGradient: true,
                flowStep: 5,
                flowSpeed: 1,
                flowBeginPercent: 0,
                flowGradientColor: '#38bdf8',
                flowGradientEdgeColor: '#0ea5e9',
                flowGap: 12,
                flowLength: 24,
                flowPrecision: 1,
              }
            : {}),
        }
        set((state) => ({
          selectedId: id,
          selectedIds: [id],
          drawing2DType: null,
          document: { ...state.document, mode: '2d', nodes2d: [...state.document.nodes2d, node] },
        }))
      },

      addEdgeConnection2D: (connection) => {
        const nodes = get().document.nodes2d
        const edgeType: 'edge' | 'cross-line' = connection.type === 'cross-line' ? 'cross-line' : 'edge'
        const src = nodes.find((n) => n.id === connection.sourceId)
        const dst = nodes.find((n) => n.id === connection.targetId)
        if (!src || !dst) {
          set({ drawing2DType: null })
          return
        }
        const id = `n2d-${Date.now().toString(36)}`
        const minX = Math.min(src.x, dst.x)
        const minY = Math.min(src.y, dst.y)
        const width = Math.max(1, Math.abs(dst.x - src.x))
        const height = Math.max(1, Math.abs(dst.y - src.y))
        const node: Node2D = {
          id,
          name: createLocalizedNodeDefaultName(edgeType, nodes),
          type: edgeType,
          parentId: null,
          visible: true,
          locked: false,
          x: minX,
          y: minY,
          width,
          height,
          rotation: 0,
          fill: 'transparent',
          stroke: '#38bdf8',
          strokeWidth: 2,
          opacity: 1,
          cornerRadius: 0,
          fontSize: 13,
          sides: 6,
          value: 0,
          checked: false,
          dashFlow: false,
          sourceId: connection.sourceId,
          targetId: connection.targetId,
          edgeSourceAnchorX: connection.sourceAnchorX,
          edgeSourceAnchorY: connection.sourceAnchorY,
          edgeSourceOffsetX: connection.sourceOffsetX ?? 0,
          edgeSourceOffsetY: connection.sourceOffsetY ?? 0,
          edgeSourceArrowShow: false,
          edgeSourceArrowStyle: 'concave',
          edgeSourceArrowScale: 1,
          edgeTargetAnchorX: connection.targetAnchorX,
          edgeTargetAnchorY: connection.targetAnchorY,
          edgeTargetOffsetX: connection.targetOffsetX ?? 0,
          edgeTargetOffsetY: connection.targetOffsetY ?? 0,
          edgeTargetArrowShow: false,
          edgeTargetArrowStyle: 'concave',
          edgeTargetArrowScale: 1,
          capStyle: 'butt',
          joinStyle: 'round',
          borderPattern: 'solid',
          dashEnabled: false,
          dashPattern: 'dashed',
          dashWidth: 1,
          dashColor: '#ffffff',
          dashOffset: 0,
          border3d: false,
          border3dColor: '#ffffff',
          dash3d: false,
          dash3dColor: '#070A1C',
          edgeWidth: 0,
          edgeColor: '#0b1220',
          edgeGap: 0,
          edgeOrtho: 0.5,
          edgeStyle: edgeType === 'cross-line' ? 'cross' : 'points',
          flowEnabled: false,
          flowGradient: true,
          flowStep: 5,
          flowSpeed: 1,
          flowBeginPercent: 0,
          flowGradientColor: '#38bdf8',
          flowGradientEdgeColor: '#0ea5e9',
          flowGap: 12,
          flowLength: 24,
          flowPrecision: 1,
        }
        set((state) => ({
          selectedId: id,
          selectedIds: [id],
          drawing2DType: null,
          document: { ...state.document, mode: '2d', nodes2d: [...state.document.nodes2d, node] },
        }))
      },

      addVectorIcon2D: (iconId, label, pos) => {
        const id = `ico2d-${Date.now().toString(36)}`
        const count = get().document.nodes2d.length
        const node: Node2D = {
          id,
          name: label,
          type: 'icon-svg',
          parentId: null,
          visible: true,
          locked: false,
          x: pos ? Math.round(pos.x - 42) : 110 + (count % 6) * 45,
          y: pos ? Math.round(pos.y - 42) : 95 + (count % 5) * 45,
          width: 84,
          height: 84,
          rotation: 0,
          fill: '#0f172a',
          stroke: '#38bdf8',
          strokeWidth: 2,
          opacity: 1,
          cornerRadius: 8,
          text: label,
          fontSize: 11,
          sides: 6,
          value: 0,
          checked: true,
          dashFlow: false,
          iconName: iconId,
          customProperties: [{ key: 'state', label: '状态', type: 'string', value: '正常', bindable: true }],
        }
        set((state) => ({
          selectedId: id,
          selectedIds: [id],
          document: { ...state.document, mode: '2d', nodes2d: [...state.document.nodes2d, node] },
        }))
      },

      addImage2D: (name, url, blobKey, size, pos) => {
        const id = `img2d-${Date.now().toString(36)}`
        const count = get().document.nodes2d.length
        const rawW = size?.width ?? 160
        const rawH = size?.height ?? 160
        const maxSide = Math.max(rawW, rawH, 1)
        const scale = maxSide > 200 ? 200 / maxSide : 1
        const w = Math.max(24, Math.round(rawW * scale))
        const h = Math.max(24, Math.round(rawH * scale))
        const node: Node2D = {
          id,
          name: name.trim() || '图片',
          type: 'image',
          parentId: null,
          visible: true,
          locked: false,
          x: pos ? Math.round(pos.x - w / 2) : 110 + (count % 6) * 36,
          y: pos ? Math.round(pos.y - h / 2) : 95 + (count % 5) * 36,
          width: w,
          height: h,
          rotation: 0,
          fill: '#0f172a',
          stroke: '#38bdf8',
          strokeWidth: 1,
          opacity: 1,
          cornerRadius: 6,
          text: name.trim() || '图片',
          fontSize: 12,
          sides: 6,
          value: 0,
          checked: true,
          dashFlow: false,
          imageUrl: url,
          iconName: blobKey ? `idb:${blobKey}` : undefined,
        }
        set((state) => ({
          selectedId: id,
          selectedIds: [id],
          document: { ...state.document, mode: '2d', nodes2d: [...state.document.nodes2d, node] },
        }))
      },

      updateNode2D: (id, patch) =>
        set((state) => {
          const nodes = state.document.nodes2d
          const target = nodes.find((n) => n.id === id)
          if (!target || target.type !== 'group2d') {
            return {
              document: {
                ...state.document,
                nodes2d: nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
              },
            }
          }
          // 递归收集组合的所有子节点，平移/缩放/显隐/锁定同步生效
          const descIds = new Set<string>()
          let added = true
          while (added) {
            added = false
            for (const n of nodes) {
              if (n.parentId && (n.parentId === id || descIds.has(n.parentId)) && !descIds.has(n.id)) {
                descIds.add(n.id)
                added = true
              }
            }
          }
          const oldX = target.x
          const oldY = target.y
          const oldW = Math.max(1, target.width)
          const oldH = Math.max(1, target.height)
          const newX = patch.x ?? oldX
          const newY = patch.y ?? oldY
          const newW = patch.width ?? oldW
          const newH = patch.height ?? oldH
          const dx = newX - oldX
          const dy = newY - oldY
          const sx = newW / oldW
          const sy = newH / oldH
          const hasGeomChange = dx !== 0 || dy !== 0 || sx !== 1 || sy !== 1

          return {
            document: {
              ...state.document,
              nodes2d: nodes.map((n) => {
                if (n.id === id) return { ...n, ...patch }
                if (!descIds.has(n.id)) return n
                const next: Node2D = { ...n }
                if (hasGeomChange) {
                  next.x = Math.round((newX + (n.x - oldX) * sx) * 100) / 100
                  next.y = Math.round((newY + (n.y - oldY) * sy) * 100) / 100
                  if (sx !== 1) next.width = Math.max(4, Math.round(n.width * sx * 100) / 100)
                  if (sy !== 1) next.height = Math.max(4, Math.round(n.height * sy * 100) / 100)
                  if (n.points && n.points.length > 0) {
                    next.points = n.points.map(([px, py]) => [
                      Math.round((newX + (px - oldX) * sx) * 100) / 100,
                      Math.round((newY + (py - oldY) * sy) * 100) / 100,
                    ])
                  }
                }
                if (patch.visible !== undefined) next.visible = patch.visible
                if (patch.locked !== undefined) next.locked = patch.locked
                return next
              }),
            },
          }
        }),

      deleteNode2D: (id) =>
        set((state) => {
          const nodes = state.document.nodes2d
          const removeIds = new Set<string>([id])
          let added = true
          while (added) {
            added = false
            for (const n of nodes) {
              if (n.parentId && removeIds.has(n.parentId) && !removeIds.has(n.id)) {
                removeIds.add(n.id)
                added = true
              }
            }
          }
          return {
            selectedId: state.selectedId && removeIds.has(state.selectedId) ? null : state.selectedId,
            selectedIds: state.selectedIds.filter((sid) => !removeIds.has(sid)),
            document: { ...state.document, nodes2d: nodes.filter((n) => !removeIds.has(n.id)) },
          }
        }),

      applyBoolean2D: (op) => {
        const shapes = get().document.nodes2d.filter((n) => ['rect', 'circle', 'ellipse'].includes(n.type))
        const [a, b] = shapes.slice(-2)
        if (!a || !b) return
        const svgPath = computeBoolean2D(a, b, op)
        if (!svgPath) return
        const id = `bool2d-${Date.now().toString(36)}`
        const node: Node2D = {
          id,
          name: `矢量布尔 (${op})`,
          type: 'boolean-path',
          parentId: null,
          visible: true,
          locked: false,
          x: 0,
          y: 0,
          width: 200,
          height: 150,
          rotation: 0,
          fill: '#0ea5e9',
          stroke: '#e0f2fe',
          strokeWidth: 2,
          opacity: 0.9,
          cornerRadius: 0,
          fontSize: 14,
          sides: 6,
          value: 0,
          checked: false,
          dashFlow: false,
          svgPath,
        }
        set((state) => ({
          selectedId: id,
          document: { ...state.document, nodes2d: [...state.document.nodes2d, node] },
        }))
      },

      alignNodes2D: (op) =>
        set((state) => {
          const list = state.document.nodes2d
          if (state.selectedIds.length < 1) return state
          const selectedSet = new Set(state.selectedIds)
          const byId = new Map(list.map((n) => [n.id, n]))
          // 若某个节点的祖先也已被选中，则只以祖先作为对齐单元，避免重复平移子节点
          const hasSelectedAncestor = (n: Node2D): boolean => {
            let pid = n.parentId
            while (pid) {
              if (selectedSet.has(pid)) return true
              pid = byId.get(pid)?.parentId ?? null
            }
            return false
          }
          const movable = list.filter(
            (n) =>
              selectedSet.has(n.id) &&
              !hasSelectedAncestor(n) &&
              !n.locked &&
              n.type !== 'pipe2d' &&
              n.type !== 'line' &&
              n.type !== 'edge2d',
          )
          if (movable.length < 1) return state
          if ((op === 'distributeH' || op === 'distributeV') && movable.length < 3) return state

          if (movable.length === 1 && op !== 'distributeH' && op !== 'distributeV') {
            const only = movable[0]!
            const canvasW = state.document.canvas2d?.width ?? 1920
            const canvasH = state.document.canvas2d?.height ?? 1080
            let targetX = only.x
            let targetY = only.y
            if (op === 'left') targetX = 0
            else if (op === 'center') targetX = Math.round((canvasW - only.width) / 2)
            else if (op === 'right') targetX = Math.round(canvasW - only.width)
            else if (op === 'top') targetY = 0
            else if (op === 'middle') targetY = Math.round((canvasH - only.height) / 2)
            else if (op === 'bottom') targetY = Math.round(canvasH - only.height)
            const dx = targetX - only.x
            const dy = targetY - only.y
            if (dx === 0 && dy === 0) return state
            const descendants = new Set<string>()
            if (only.type === 'group2d') {
              const queue = [only.id]
              while (queue.length > 0) {
                const cur = queue.shift()!
                for (const item of list) {
                  if (item.parentId === cur && !descendants.has(item.id)) {
                    descendants.add(item.id)
                    queue.push(item.id)
                  }
                }
              }
            }
            return {
              document: {
                ...state.document,
                nodes2d: list.map((n) =>
                  n.id === only.id || descendants.has(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n,
                ),
              },
            }
          }
          if (movable.length < 2) return state

          const minX = Math.min(...movable.map((n) => n.x))
          const maxRight = Math.max(...movable.map((n) => n.x + n.width))
          const midX = (minX + maxRight) / 2
          const minY = Math.min(...movable.map((n) => n.y))
          const maxBottom = Math.max(...movable.map((n) => n.y + n.height))
          const midY = (minY + maxBottom) / 2

          const deltaMap = new Map<string, { dx: number; dy: number }>()
          if (op === 'distributeH') {
            const sortedX = [...movable].sort((a, b) => a.x - b.x)
            const first = sortedX[0]!
            const last = sortedX[sortedX.length - 1]!
            const totalW = sortedX.reduce((s, n) => s + n.width, 0)
            const gap = (last.x + last.width - first.x - totalW) / (sortedX.length - 1)
            let cursorX = first.x
            sortedX.forEach((n) => {
              const targetX = Math.round(cursorX)
              deltaMap.set(n.id, { dx: targetX - n.x, dy: 0 })
              cursorX += n.width + gap
            })
          } else if (op === 'distributeV') {
            const sortedY = [...movable].sort((a, b) => a.y - b.y)
            const first = sortedY[0]!
            const last = sortedY[sortedY.length - 1]!
            const totalH = sortedY.reduce((s, n) => s + n.height, 0)
            const gap = (last.y + last.height - first.y - totalH) / (sortedY.length - 1)
            let cursorY = first.y
            sortedY.forEach((n) => {
              const targetY = Math.round(cursorY)
              deltaMap.set(n.id, { dx: 0, dy: targetY - n.y })
              cursorY += n.height + gap
            })
          } else {
            movable.forEach((n) => {
              let targetX = n.x
              let targetY = n.y
              if (op === 'left') targetX = minX
              else if (op === 'center') targetX = Math.round(midX - n.width / 2)
              else if (op === 'right') targetX = Math.round(maxRight - n.width)
              else if (op === 'top') targetY = minY
              else if (op === 'middle') targetY = Math.round(midY - n.height / 2)
              else if (op === 'bottom') targetY = Math.round(maxBottom - n.height)
              deltaMap.set(n.id, { dx: targetX - n.x, dy: targetY - n.y })
            })
          }

          // 若对齐对象包含组合 (group2d)，递归将其所有后代节点同步平移
          const collectDescendants = (rootId: string): string[] => {
            const result: string[] = []
            const queue = [rootId]
            while (queue.length > 0) {
              const cur = queue.shift()!
              for (const item of list) {
                if (item.parentId === cur) {
                  result.push(item.id)
                  queue.push(item.id)
                }
              }
            }
            return result
          }
          for (const n of movable) {
            const d = deltaMap.get(n.id)
            if (!d || (d.dx === 0 && d.dy === 0)) continue
            if (n.type === 'group2d') {
              for (const cid of collectDescendants(n.id)) {
                deltaMap.set(cid, d)
              }
            }
          }

          return {
            document: {
              ...state.document,
              nodes2d: list.map((n) => {
                const d = deltaMap.get(n.id)
                return d && (d.dx !== 0 || d.dy !== 0) ? { ...n, x: n.x + d.dx, y: n.y + d.dy } : n
              }),
            },
          }
        }),

      updateReport: (report) =>
        set((state) => ({
          document: { ...state.document, report },
        })),

      autoLayout2D: (kind) =>
        set((state) => {
          const list = state.document.nodes2d
          const movable = list.filter((n) => !n.locked && n.type !== 'edge2d' && n.type !== 'pipe2d' && n.type !== 'line')
          if (movable.length < 2) return state
          const posMap = new Map<string, { x: number; y: number }>()
          if (kind === 'grid') {
            const cols = Math.ceil(Math.sqrt(movable.length))
            movable.forEach((n, idx) => {
              posMap.set(n.id, { x: 80 + (idx % cols) * 240, y: 70 + Math.floor(idx / cols) * 180 })
            })
          } else if (kind === 'circle') {
            const cx = 420
            const cy = 280
            const r = Math.max(150, movable.length * 32)
            movable.forEach((n, idx) => {
              const a = (idx / movable.length) * Math.PI * 2 - Math.PI / 2
              posMap.set(n.id, { x: Math.round(cx + Math.cos(a) * r - n.width / 2), y: Math.round(cy + Math.sin(a) * r - n.height / 2) })
            })
          } else {
            // 力导向斥力布局迭代
            const pts = movable.map((n, i) => ({
              id: n.id,
              x: n.x || 150 + i * 80,
              y: n.y || 150 + (i % 3) * 80,
            }))
            for (let iter = 0; iter < 30; iter++) {
              for (let i = 0; i < pts.length; i++) {
                let fx = (420 - pts[i]!.x) * 0.03
                let fy = (260 - pts[i]!.y) * 0.03
                for (let j = 0; j < pts.length; j++) {
                  if (i === j) continue
                  const dx = pts[i]!.x - pts[j]!.x
                  const dy = pts[i]!.y - pts[j]!.y
                  const dist = Math.max(40, Math.hypot(dx, dy))
                  const rep = 42000 / (dist * dist)
                  fx += (dx / dist) * rep
                  fy += (dy / dist) * rep
                }
                pts[i]!.x = Math.max(40, Math.min(920, pts[i]!.x + fx * 0.15))
                pts[i]!.y = Math.max(40, Math.min(540, pts[i]!.y + fy * 0.15))
              }
            }
            pts.forEach((p) => posMap.set(p.id, { x: Math.round(p.x), y: Math.round(p.y) }))
          }
          return {
            toastMessage: `已执行 2D ${kind === 'grid' ? '网格' : kind === 'circle' ? '环形' : '力导向'}自动布局`,
            document: {
              ...state.document,
              nodes2d: list.map((n) => (posMap.has(n.id) ? { ...n, ...posMap.get(n.id) } : n)),
            },
          }
        }),

      connectSelected2D: () =>
        set((state) => {
          const candidates =
            state.selectedIds.length >= 2
              ? state.document.nodes2d.filter((n) => state.selectedIds.includes(n.id) && n.type !== 'edge2d')
              : state.document.nodes2d.filter((n) => n.type !== 'edge2d' && n.type !== 'pipe2d' && n.type !== 'line').slice(-2)
          const [src, dst] = candidates
          if (!src || !dst) return state
          const edge: Node2D = {
            id: `edge2d-${Date.now().toString(36)}`,
            name: `连线 ${src.name} → ${dst.name}`,
            type: 'edge2d',
            parentId: null,
            visible: true,
            locked: false,
            x: src.x,
            y: src.y,
            width: 100,
            height: 20,
            rotation: 0,
            fill: 'transparent',
            stroke: '#38bdf8',
            strokeWidth: 2.5,
            opacity: 1,
            cornerRadius: 0,
            fontSize: 12,
            sides: 6,
            value: 0,
            checked: false,
            dashFlow: true,
            sourceId: src.id,
            targetId: dst.id,
            edgeStyle: 'ortho',
          }
          return {
            selectedId: edge.id,
            selectedIds: [edge.id],
            document: { ...state.document, nodes2d: [...state.document.nodes2d, edge] },
          }
        }),

      reorderNode2D: (id, dir) =>
        set((state) => {
          const target = state.document.nodes2d.find((n) => n.id === id)
          if (!target) return state
          const rest = state.document.nodes2d.filter((n) => n.id !== id)
          return {
            document: {
              ...state.document,
              nodes2d: dir === 'front' ? [...rest, target] : [target, ...rest],
            },
          }
        }),

      copyStyle: (id) =>
        set((state) => {
          if (state.document.mode === '3d') {
            const n = state.document.nodes3d.find((x) => x.id === id)
            if (!n?.material) return state
            return { copiedStyle: { material: structuredClone(n.material) }, toastMessage: `已复制「${n.name}」的 PBR 材质样式` }
          }
          const n = state.document.nodes2d.find((x) => x.id === id)
          if (!n) return state
          return { copiedStyle: { fill: n.fill, stroke: n.stroke }, toastMessage: `已复制「${n.name}」的配色样式` }
        }),

      pasteStyle: (id) =>
        set((state) => {
          const style = state.copiedStyle
          if (!style) return state
          if (state.document.mode === '3d' && style.material) {
            return {
              toastMessage: '已粘贴 PBR 材质样式',
              document: {
                ...state.document,
                nodes3d: state.document.nodes3d.map((n) =>
                  n.id === id ? { ...n, material: structuredClone(style.material) } : n,
                ),
              },
            }
          }
          if (state.document.mode === '2d' && (style.fill || style.stroke)) {
            return {
              toastMessage: '已粘贴 2D 配色样式',
              document: {
                ...state.document,
                nodes2d: state.document.nodes2d.map((n) =>
                  n.id === id ? { ...n, fill: style.fill ?? n.fill, stroke: style.stroke ?? n.stroke } : n,
                ),
              },
            }
          }
          return state
        }),

      updateEnvironment3D: (patch) =>
        set((state) => ({
          document: {
            ...state.document,
            environment3d: { ...state.document.environment3d, ...patch },
          },
        })),

      updateCanvas2D: (patch) =>
        set((state) => ({
          document: {
            ...state.document,
            canvas2d: { ...DEFAULT_CANVAS2D_CONFIG, ...(state.document.canvas2d ?? {}), ...patch },
          },
        })),

      updateCamera3D: (patch) =>
        set((state) => ({
          document: {
            ...state.document,
            camera3d: { ...state.document.camera3d, ...patch },
          },
        })),
    }),
    {
      limit: 50,
      partialize: (state) => ({ document: state.document }),
    },
  ),
)

// 自动保存草稿到 localStorage（500ms 防抖）
let saveTimer: number | undefined
useStudioStore.subscribe((state, prev) => {
  if (state.document === prev.document) return
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(state.document))
      useStudioStore.setState({ lastSavedAt: new Date().toLocaleTimeString() })
    } catch {
      // ignore storage quota errors
    }
  }, 500)
})
