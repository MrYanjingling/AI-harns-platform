import {
  DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE,
  DEFAULT_COLLAPSE_BODY_STYLE,
  DEFAULT_COLLAPSE_BORDER_STYLE,
  DEFAULT_COLLAPSE_DATA_MODEL,
  DEFAULT_COLLAPSE_DISABLED_STYLE,
  DEFAULT_COLLAPSE_EXPAND_ICON_STYLE,
  DEFAULT_COLLAPSE_HEAD_STYLE,
  DEFAULT_COLLAPSE_HOVER_STYLE,
  DEFAULT_COLLAPSE_LABEL_STYLE,
  DEFAULT_COLLAPSE_LOADING_STYLE,
  DEFAULT_COLLAPSE_PALETTE_ICON_STYLE,
  DEFAULT_COLLAPSE_SCROLLBAR_STYLE,
  DEFAULT_COLLAPSE_SELECT_STYLE,
  DEFAULT_COLLAPSE_TRACK_STYLE,
  DEFAULT_INPUT_CLEAR_ICON,
  DEFAULT_INPUT_STEPPER_ICON,
  DEFAULT_PASSWORD_INVISIBLE_ICON,
  DEFAULT_PASSWORD_VISIBLE_ICON,
  DEFAULT_MULTI_SELECT_DROPDOWN_ICON_STYLE,
  DEFAULT_SELECT_DROPDOWN_PROPERTIES,
  DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES,
  DEFAULT_MULTI_SELECT_ITEM_STYLE,
  DEFAULT_MULTI_SELECT_OPTIONS,
  DEFAULT_MULTI_SELECT_TRANSITION,
  DEFAULT_TEMPLATE_MULTI_SELECT_DROPDOWN_PROPERTIES,
  DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE,
  DEFAULT_TEMPLATE_MULTI_SELECT_OPTIONS,
  DEFAULT_TEMPLATE_MULTI_SELECT_OUTER_SCROLLBAR,
  DEFAULT_TEMPLATE_MULTI_SELECT_TRANSITION,
  DEFAULT_TEMPLATE_SELECT_CLEAR_ICON,
  DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON_STYLE,
  DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES,
  DEFAULT_TEMPLATE_SELECT_OPTIONS,
  DEFAULT_TEMPLATE_SELECT_TRANSITION,
  DEFAULT_TEXTAREA_CLEAR_ICON,
  VBOX_DEFAULT_AUTO_SCROLL_STYLE,
  DEFAULT_TAB_BOX_ITEM_STYLE,
  DEFAULT_TAB_BOX_LABEL_STYLE,
  DEFAULT_TAB_BOX_ICON_STYLE,
  DEFAULT_TAB_BOX_CLOSE_ICON_STYLE,
  DEFAULT_TAB_BOX_BADGE_STYLE,
  DEFAULT_TAB_BOX_SPLIT_LINE_STYLE,
  DEFAULT_TAB_BOX_BOTTOM_LINE_STYLE,
  DEFAULT_TAB_BOX_HOVER_STYLE,
  DEFAULT_TAB_BOX_SELECT_STYLE,
  DEFAULT_TAB_BOX_DISABLED_STYLE,
  DEFAULT_TAB_BOX_SCROLLBAR_STYLE,
  DEFAULT_TIMELINE_ITEMS,
  DEFAULT_CHECKBOX_GROUP_CONFIG,
  buttonGroupDataToOptions,
  checkboxGroupDataToOptions,
  createDefaultCheckboxGroupData,
  normalizeCheckboxGroupData,
  registerComponentEventRuntimeHook,
  resolveCheckboxGroupConfig,
  runNodeComponentEvent,
  syncCheckboxGroupSelection,
  computeBoolean2D,
  categoryDataToItems,
  createDefaultButtonGroupConfig,
  createDefaultButtonGroupData,
  createDefaultColorPickerConfig,
  createDefaultListConfig,
  createDefaultListItems,
  createDefaultTreeTableColumns,
  createDefaultTreeTableRows,
  createDefaultMultiSliderData,
  resolveMultiSliderData,
  createDefaultTableConfig,
  createDefaultFormBoxConfig,
  createDefaultFormInputConfig,
  createDefaultGaugeConfig,
  createDefaultPieConfig,
  createDefaultPie3DConfig,
  createDefaultRoseConfig,
  createDefaultTreeMapConfig,
  TREE_MAP_DEFAULT_ITEMS,
  createDefaultSunburstConfig,
  SUNBURST_DEFAULT_ITEMS,
  CIRCLE_PACK_DEFAULT_ITEMS,
  resolveCirclePackConfig,
  ROSE_DEFAULT_ITEMS,
  createDefaultRingConfig,
  RING_DEFAULT_ITEMS,
  createDefaultRadarConfig,
  RADAR_DEFAULT_SERIES,
  createDefaultTidyTreeConfig,
  TIDY_TREE_DEFAULT_ITEMS,
  createDefaultLineChartConfig,
  LINE_CHART_DEFAULT_CATEGORIES,
  LINE_CHART_DEFAULT_SERIES,
  createDefaultAreaChartConfig,
  AREA_CHART_DEFAULT_CATEGORIES,
  AREA_CHART_DEFAULT_SERIES,
  createDefaultDotChartConfig,
  DOT_CHART_DEFAULT_CATEGORIES,
  DOT_CHART_DEFAULT_SERIES,
  createDefaultBubbleChartConfig,
  BUBBLE_CHART_DEFAULT_CATEGORIES,
  BUBBLE_CHART_DEFAULT_SERIES,
  STACKED_AREA_CHART_DEFAULT_CATEGORIES,
  STACKED_AREA_CHART_DEFAULT_SERIES,
  BAR_CHART_DEFAULT_CATEGORIES,
  BAR_CHART_DEFAULT_SERIES,
  STACKED_COLUMN_CHART_DEFAULT_CATEGORIES,
  STACKED_COLUMN_CHART_DEFAULT_SERIES,
  HBAR_CHART_DEFAULT_CATEGORIES,
  HBAR_CHART_DEFAULT_SERIES,
  STACKED_HBAR_CHART_DEFAULT_CATEGORIES,
  STACKED_HBAR_CHART_DEFAULT_SERIES,
  PERCENT_HBAR_CHART_DEFAULT_CATEGORIES,
  PERCENT_HBAR_CHART_DEFAULT_SERIES,
  HISTOGRAM_CHART_DEFAULT_CATEGORIES,
  HISTOGRAM_CHART_DEFAULT_SERIES,
  CANDLESTICK_CHART_DEFAULT_CATEGORIES,
  CANDLESTICK_CHART_DEFAULT_SERIES,
  BUTTERFLY_CHART_DEFAULT_CATEGORIES,
  RANK_CHART_DEFAULT_ITEMS,
  SANKEY_CHART_DEFAULT_NODES,
  BUTTERFLY_CHART_DEFAULT_SERIES,
  BOXPLOT_CHART_DEFAULT_CATEGORIES,
  BOXPLOT_CHART_DEFAULT_SERIES,
  createDefaultProgressConfig,
  createDefaultAxisChartConfig,
  createDefaultWordCloudConfig,
  createDefaultFunnelConfig,
  FUNNEL_DEFAULT_ITEMS,
  createDefaultChordConfig,
  CHORD_DEFAULT_NODES,
  WORD_CLOUD_DEFAULT_ITEMS,
  DEFAULT_LIQUID_BACKGROUND,
  cloneLiquidBorderStyle,
  cloneLiquidWaves,
  normalizeLiquidLabelStyle,
  normalizeLiquidTransition,
  createDefaultIconGroupConfig,
  createDefaultIconGroupItems,
  createDefaultPaginationConfig,
  createDefaultDatePickerConfig,
  createDefaultSliderConfig,
  createDefaultSelectConfig,
  createDefaultSelectData,
  createDefaultCategoryConfig,
  createDefaultCategoryData,
  createDefaultSideMenuConfig,
  createDefaultTopMenuData,
  createDefaultSideMenuData,
  getWidgetDef,
  normalizeButtonGroupData,
  normalizeCategoryData,
  normalizeSelectData,
  normalizeSideMenuData,
  normalizeTopMenuData,
  serializeTimelineItem,
  resolveButtonGroupConfig,
  resolveCategoryConfig,
  resolveColorPickerConfig,
  resolveDatePickerConfig,
  resolveSliderConfig,
  resolveSelectConfig,
  resolveSideMenuConfig,
  selectDataToOptions,
  sideMenuDataToItems,
  topMenuDataToFlatLabels,
  normalizeVBoxAutoScrollStyle,
  normalizeVBoxSpacing,
  type Align2DType,
  type BooleanOp2D,
  type Layout2DType,
} from '@twin-studio/engine-2d'
import {
  createBlankScene,
  createDefaultMaterial,
  getDefaultResourceStateValue,
  createFactoryDemoScene,
  createGisDemoScene,
  createParkDemoScene,
  DEFAULT_CANVAS2D_CONFIG,
  sceneDocumentSchema,
  type Camera3DSpec,
  type CameraBookmark,
  type Canvas2DConfig,
  type Canvas2DSceneEventKey,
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
  type SceneConnection,
  type SceneLayer,
  type Transform3D,
  type Vec3,
} from '@twin-studio/schema'
import { temporal } from 'zundo'
import { create } from 'zustand'

import {
  collectNode2DAnimations,
  makeRuntimeAnimKey,
  resolveNodes2DBindings,
  type PreviewingNodeAnimation,
  type RuntimeNodeAnimPlayState,
  type RuntimePanel2DState,
} from '@twin-studio/engine-2d'
import type { TransformSpace, TransformToolMode } from '@twin-studio/engine-3d'

import { testDatasetById } from '@/api/dataset-api'
import { datasetStreamManager } from '@/api/dataset-stream'
import {
  Canvas2DPreviewSession,
  createScadaRuntime,
  createView2DProxy,
  createNode2DDataProxy,
  detectNode2DValueChange,
  executeCanvas2DDrawingEvent,
  executeCanvas2DNodeTrigger,
  executeCanvas2DSceneEvent,
  extractQueryPayloadRecord,
  type RuntimeDialogState,
  type StudioRuntimeHost,
} from '@/store/canvas2d-event-runtime'
import { adjustNodeColors, type HslAdjustment } from '@/utils/colorAdjust'
import { getNodeSegments } from '@/utils/node2d-edit'
import { useResourceStore } from '@/store/resource-store'
import { useSceneListStore } from '@/store/scene-list-store'

interface RuntimeConfirmRequest {
  title: string
  message: string
  resolve: (confirmed: boolean) => void
}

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
  copiedStyle: { fill?: string; stroke?: string; material?: PbrMaterialSpec; node2d?: Partial<Node2D> } | null
  copiedNodeId: string | null
  copiedNodes2d: Node2D[]
  maskText: boolean
  aloneShowIds: string[] | null
  frozenOtherIds: string[] | null
  lastSavedAt: string | null
  runtimeVariables: Record<string, unknown>
  runtimeQueries: Record<string, unknown>
  runtimeDialog: RuntimeDialogState | null
  runtimePanels2D: RuntimePanel2DState[]
  runtimeConfirm: RuntimeConfirmRequest | null
  sceneHistoryStack: SceneDocument[]
  activeLayerId: string
  previewingNodeAnim: PreviewingNodeAnimation | null
  runtimeNodeAnims: Record<string, RuntimeNodeAnimPlayState>
  previewStartedAtMs: number
  datasetRuntimeData: Record<string, unknown>
  optimisticNodePatches: Record<string, Partial<Node2D>>
  knownDatasetNameMap: Record<string, string>

  setStudioMode: (mode: 'edit' | 'preview') => void
  openRuntimePanel2D: (panel: RuntimePanel2DState) => void
  closeRuntimePanel2D: (panelId?: string, autoCloseOnly?: boolean) => void
  setDatasetRuntimeEntry: (datasetId: string, data: unknown) => void
  clearDatasetRuntimeData: () => void
  registerKnownDatasets: (items: Array<{ id: string; name?: string }>) => void
  rollbackNodeControlValue: (nodeId: string, eventObj: Record<string, unknown>) => void
  setPreviewingNodeAnim: (target: { nodeId: string; animId: string } | null) => void
  controlRuntimeNodeAnimation: (opts: {
    nodeIdOrTag: string
    animNameOrId?: string
    status: 'play' | 'pause' | 'stop' | 'backward' | 'speed'
    speed?: number
    seekToEnd?: boolean
    seriesId?: string
  }) => void
  controlRuntimeSeriesAnimation: (opts: {
    seriesId: string
    status: 'play' | 'pause' | 'stop' | 'backward' | 'speed'
    speed?: number
    seekToEnd?: boolean
  }) => void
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

  setActiveLayerId: (id: string) => void
  addLayer: (
    name: string,
    options?: {
      color?: string
      visible?: boolean
      locked?: boolean
      selectable?: boolean
      movable?: boolean
      editable?: boolean
    },
  ) => void
  updateLayer: (id: string, patch: Partial<SceneLayer>) => void
  deleteLayer: (id: string) => void
  addSceneConnection: (input?: Partial<SceneConnection>) => SceneConnection
  updateSceneConnection: (id: string, patch: Partial<SceneConnection>) => void
  deleteSceneConnection: (id: string) => void

  addAnimationTrack: (nodeId: string) => void
  updateAnimationTrack: (id: string, patch: Partial<KeyframeTrack>) => void
  deleteAnimationTrack: (id: string) => void

  convertSelectedToSymbol: (name: string) => void
  addCustomSymbolInstance: (customSymbolId: string, pos?: { x: number; y: number }) => void

  triggerNodeEvents: (nodeId: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
  triggerCanvas2DEvent: (eventKey: Canvas2DSceneEventKey, eventData?: Record<string, unknown>) => void
  triggerDrawingEvent: (nodeId: string, eventData: Record<string, unknown>) => void
  closeRuntimeDialog: () => void
  requestRuntimeConfirm: (title: string, message: string) => Promise<boolean>
  resolveRuntimeConfirm: (confirmed: boolean) => void

  loadPreset: (preset: 'park' | 'factory' | 'gis' | 'blank3d' | 'blank2d') => void
  importDocument: (raw: unknown) => { ok: boolean; error?: string }
  replaceDocument: (doc: SceneDocument) => void
  instantiateResourceAsset: (asset: ResourceAsset, pos?: { x: number; y: number }) => void

  addPrimitive3D: (type: Node3DType, lightKind?: LightKind) => void
  addDevice3D: (kind: Device3DKind, label: string) => void
  /** 3D 组件放入模式：点击组件库后进入，待用户在场景中点击并拖动调整后创建 */
  placement3D: Placement3DRequest | null
  beginPlace3D: (spec: Placement3DSpec) => void
  cancelPlace3D: () => void
  addPlacedNode3D: (node: Node3D) => void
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
  reorderNode2D: (id: string, dir: 'front' | 'back' | 'up' | 'down') => void
  copyStyle: (id: string) => void
  pasteStyle: (id: string) => void
  toggleTextMask: () => void
  splitSelectedSegments2D: () => void
  adjustNodesColors2D: (ids: string[], adjustment: HslAdjustment) => void
  toggleAloneShow: (ids?: string[]) => void
  toggleFreezeOthers: (ids?: string[]) => void
  invertSelection: () => void
  extractVariable: () => void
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
  polyline: '连线',
  'shape-polygon': '不规则图形',
  rect: '矩形',
  'rounded-rect': '圆角矩形',
  star: '五角星',
  triangle: '三角形',
  'right-triangle': '直角三角形',
  parallelogram: '平行四边形',
  trapezoid: '梯形',
  'point-cloud': '点云',
  'gif-panel': 'GIF',
  'frame-seq': '序列帧',
  'sprite-sheet': '雪碧图',
  'video-fusion': '视频融合',
  'camera-projection': '监控投影',
  'projection-model': '投影模型',
  'video-projection': '视频投影',
  'zone-region': '分区',
  'flow-light': '流光',
  mirror: '镜面',
  'text-panel': '文本框',
  carousel: '轮播图',
  'space-orbit': '太空轨道',
  'geo-wall': '几何墙面',
  window: '窗户',
  door: '门',
  stairs: '楼梯',
  roof: '屋顶',
  road: '公路',
  fence: '电子围栏',
}

const VEC3_ORIGIN: [number, number, number] = [0, 0, 0]

function component3DPreset(type: Node3DType): Partial<Node3D> | null {
  const pos = (x: number, y: number, z: number): Node3D['transform'] => ({
    position: [x, y, z],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  })
  switch (type) {
    case 'rect':
    case 'rounded-rect':
    case 'star':
    case 'triangle':
    case 'right-triangle':
    case 'parallelogram':
    case 'trapezoid':
    case 'shape-polygon': {
      const colors: Partial<Record<Node3DType, string>> = {
        rect: '#38bdf8',
        'rounded-rect': '#38bdf8',
        star: '#f59e0b',
        triangle: '#22d3ee',
        'right-triangle': '#a78bfa',
        parallelogram: '#f472b6',
        trapezoid: '#34d399',
        'shape-polygon': '#38bdf8',
      }
      return {
        transform: pos(0, 1.2, 0),
        geometry: { width: 2.4, height: 0.6, depth: 2.4, radius: 1, tube: 0.35 },
        shape: { cornerRadius: 0.45, thickness: 0.18 },
        material: createDefaultMaterial({ color: colors[type] ?? '#38bdf8', metalness: 0.35, roughness: 0.4 }),
      }
    }
    case 'polyline':
      return {
        transform: pos(0, 1.2, 0),
        polyline: {
          points: [[-2.4, 1.2, 0], [-0.8, 1.8, 1.2], [0.8, 1.2, -0.6], [2.4, 1.6, 0.4]],
          color: '#38bdf8',
          width: 0.07,
          dashed: false,
          closed: false,
        },
        material: createDefaultMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 0.35 }),
      }
    case 'point-cloud':
      return {
        transform: pos(0, 1.2, 0),
        geometry: { width: 3, height: 2.4, depth: 3, radius: 1, tube: 0.35 },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'gif-panel':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 3.2, height: 2, depth: 0.1, radius: 1, tube: 0.35 },
        media: { url: '', width: 3.2, height: 2, fps: 12, frames: 8, loop: true, autoplay: true, opacity: 1 },
        material: createDefaultMaterial({ color: '#1e293b' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'frame-seq':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 3.2, height: 2, depth: 0.1, radius: 1, tube: 0.35 },
        media: { url: '', width: 3.2, height: 2, fps: 12, frames: 12, loop: true, autoplay: true, opacity: 1 },
        material: createDefaultMaterial({ color: '#1e293b' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'sprite-sheet':
      return {
        transform: pos(0, 1.5, 0),
        spriteSheet: { url: '', cols: 4, rows: 4, frames: 16, fps: 12 },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'video-fusion':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 3.6, height: 2.1, depth: 0.1, radius: 1, tube: 0.35 },
        media: { url: '', width: 3.6, height: 2.1, fps: 12, frames: 8, loop: true, autoplay: true, opacity: 1 },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'camera-projection':
      return {
        transform: pos(0, 2.4, 1),
        projection: { url: '', color: '#38bdf8', range: 8, spread: 0.55, opacity: 0.55, screenWidth: 4, screenHeight: 2.25 },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'projection-model':
      return {
        transform: pos(0, 1, 1),
        projection: { url: '', color: '#38bdf8', range: 6, spread: 0.55, opacity: 0.7, screenWidth: 3, screenHeight: 2 },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'video-projection':
      return {
        transform: pos(0, 1, 1),
        projection: { url: '', color: '#0ea5e9', range: 7, spread: 0.5, opacity: 1, screenWidth: 4.2, screenHeight: 2.35 },
        material: createDefaultMaterial({ color: '#0ea5e9' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'zone-region':
      return {
        transform: pos(0, 0.06, 0),
        geometry: { width: 6, height: 0.1, depth: 4, radius: 1, tube: 0.35 },
        zone: { color: '#38bdf8', opacity: 0.18, dashed: true, label: '分区' },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'flow-light':
      return {
        transform: pos(0, 1, 0),
        flow: {
          color: '#38bdf8',
          width: 0.12,
          speed: 1.2,
          points: [[-4, 0.5, 0], [-1.5, 0.9, 1.6], [1.2, 0.6, -1.2], [4, 1.1, 0.4]],
        },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'mirror':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 3, height: 2.4, depth: 0.1, radius: 1, tube: 0.35 },
        mirror: { color: '#94a3b8' },
        material: createDefaultMaterial({ color: '#94a3b8' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'text-panel':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 3.2, height: 1.4, depth: 0.06, radius: 1, tube: 0.35 },
        textPanel: {
          text: '3D 文本框',
          fontSize: 28,
          color: '#f8fafc',
          backgroundColor: '#0f172a',
          borderColor: '#38bdf8',
          width: 3.2,
          height: 1.4,
        },
        material: createDefaultMaterial({ color: '#0f172a' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'carousel':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 3.6, height: 2.1, depth: 0.1, radius: 1, tube: 0.35 },
        carousel: {
          slides: [
            { url: '', title: '轮播 1 / 3' },
            { url: '', title: '轮播 2 / 3' },
            { url: '', title: '轮播 3 / 3' },
          ],
          intervalMs: 3000,
          width: 3.6,
          height: 2.1,
        },
        material: createDefaultMaterial({ color: '#1e293b' }),
        castShadow: false,
        receiveShadow: false,
      }
    case 'space-orbit':
      return {
        transform: pos(0, 2.2, 0),
        spaceOrbit: { planetCount: 5, radius: 5, speed: 0.6, color: '#38bdf8' },
        material: createDefaultMaterial({ color: '#38bdf8' }),
        castShadow: false,
      }
    case 'geo-wall':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 5, height: 3, depth: 0.3, radius: 1, tube: 0.35 },
        architecture: { style: 'panel', openAngle: 0, glassColor: '#7dd3fc' },
        material: createDefaultMaterial({ color: '#64748b', metalness: 0.4, roughness: 0.55 }),
      }
    case 'window':
      return {
        transform: pos(0, 1.5, 0),
        geometry: { width: 1.8, height: 1.6, depth: 0.16, radius: 1, tube: 0.35 },
        architecture: { style: 'frame', openAngle: 0, glassColor: '#7dd3fc' },
        material: createDefaultMaterial({ color: '#94a3b8', metalness: 0.65, roughness: 0.3 }),
      }
    case 'door':
      return {
        transform: pos(0, VEC3_ORIGIN[1], 0),
        geometry: { width: 1.1, height: 2.2, depth: 0.12, radius: 1, tube: 0.35 },
        architecture: { style: 'panel', openAngle: 0, glassColor: '#7dd3fc' },
        material: createDefaultMaterial({ color: '#b45309', metalness: 0.3, roughness: 0.55 }),
      }
    case 'stairs':
      return {
        transform: pos(0, 0, 0),
        geometry: { width: 1.8, height: 2.4, depth: 3.2, radius: 1, tube: 0.35 },
        architecture: { style: 'panel', openAngle: 0, glassColor: '#7dd3fc' },
        material: createDefaultMaterial({ color: '#64748b', metalness: 0.3, roughness: 0.6 }),
      }
    case 'roof':
      return {
        transform: pos(0, 0, 0),
        geometry: { width: 5, height: 1.6, depth: 4, radius: 1, tube: 0.35 },
        architecture: { style: 'panel', openAngle: 0, glassColor: '#7dd3fc' },
        material: createDefaultMaterial({ color: '#7c3aed', metalness: 0.35, roughness: 0.55 }),
      }
    case 'road':
      return {
        transform: pos(0, 0.04, 0),
        geometry: { width: 4, height: 0.08, depth: 0.1, radius: 1, tube: 0.35 },
        road: { color: '#334155', laneColor: '#f8fafc', width: 4, thickness: 0.08 },
        material: createDefaultMaterial({ color: '#334155', metalness: 0.05, roughness: 0.9 }),
        castShadow: false,
      }
    case 'fence':
      return {
        transform: pos(0, 0, 0),
        geometry: { width: 2.4, height: 1.8, depth: 0.12, radius: 1, tube: 0.35 },
        fence: { color: '#f59e0b', height: 1.8, spacing: 2.4, glow: 0.9 },
        material: createDefaultMaterial({ color: '#f59e0b', metalness: 0.3, roughness: 0.35 }),
      }
    default:
      return null
  }
}

const NODE_LOCALE_KEY = 'harns-twin-locale'

export type Placement3DSpec =
  | { kind: 'primitive'; type: Node3DType; lightKind?: LightKind }
  | { kind: 'device'; deviceKind: Device3DKind; label: string }

export type Placement3DRequest =
  | { kind: 'primitive'; id: string; type: Node3DType; lightKind?: LightKind }
  | { kind: 'device'; id: string; deviceKind: Device3DKind; label: string }

function makePlacementNodeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

/** 根据组件类型生成默认 3D 节点（放入模式模板与直接添加共用）。 */
export function createPrimitive3DNode(
  type: Node3DType,
  lightKind: LightKind = 'point',
  count = 0,
  idOverride?: string,
): Node3D {
  const id = idOverride ?? makePlacementNodeId(type)
  const preset = component3DPreset(type)
  const base: Node3D = {
    id,
    name: `${NODE_LABEL[type]} ${count + 1}`,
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
                                  : type === 'road'
                                    ? {
                                        geometry: { width: 4, height: 0.08, depth: 0.1 },
                                        road: { color: '#334155', laneColor: '#f8fafc', width: 4, thickness: 0.08 },
                                        material: createDefaultMaterial({ color: '#334155', metalness: 0.05, roughness: 0.9 }),
                                        castShadow: false,
                                      }
                                    : type === 'fence'
                                      ? {
                                          geometry: { width: 2.4, height: 1.8, depth: 0.12 },
                                          fence: { color: '#f59e0b', height: 1.8, spacing: 2.4, glow: 0.9 },
                                          material: createDefaultMaterial({ color: '#f59e0b', metalness: 0.3, roughness: 0.35 }),
                                        }
                                      : { geometry: { width: 2, height: 2, depth: 2, radius: 1, tube: 0.35 }, material: createDefaultMaterial() }),
  }
  if (preset) Object.assign(base, preset)
  return base
}

/** 根据设备类型生成 3D 设备节点（放入模式模板与直接添加共用）。 */
export function createDevice3DNode(
  kind: Device3DKind,
  label: string,
  count = 0,
  idOverride?: string,
  gridPosition = true,
): Node3D {
  const id = idOverride ?? makePlacementNodeId('dev3d')
  const position: [number, number, number] = gridPosition
    ? [(count % 4) * 2.5 - 3, 0, Math.floor(count / 4) * 2.5 - 2]
    : [0, 0, 0]
  return {
    id,
    name: `${label} #${count + 1}`,
    type: 'device3d',
    parentId: null,
    visible: true,
    locked: false,
    castShadow: true,
    receiveShadow: true,
    transform: { position, rotation: [0, 0, 0], scale: [1, 1, 1] },
    device3d: { kind, accentColor: '#38bdf8' },
    customProperties: [
      { key: 'status', label: '运行状态', type: 'string', value: '在线', bindable: true },
      { key: 'load', label: '当前负载', type: 'number', value: 68, bindable: true },
    ],
  }
}

/** 生成放入模式的预览/创建模板节点。 */
export function createPlacementTemplate3D(request: Placement3DRequest, count: number): Node3D {
  if (request.kind === 'device') {
    return createDevice3DNode(request.deviceKind, request.label, count, request.id, false)
  }
  return createPrimitive3DNode(request.type, request.lightKind, count, request.id)
}

function getEditingIconState(): string | undefined {
  const rs = useResourceStore.getState()
  if (!rs.editingAssetId) return undefined
  return rs.activeIconState ?? undefined
}

function readImageNaturalSize(
  url: string,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof window.Image === 'undefined') {
      resolve(null)
      return
    }
    const image = new window.Image()
    image.onload = () => {
      const width = image.naturalWidth || image.width
      const height = image.naturalHeight || image.height
      resolve(width > 0 && height > 0 ? { width, height } : null)
    }
    image.onerror = () => resolve(null)
    image.src = url
  })
}

function resolveActiveLayerId(doc: SceneDocument, preferred?: string): string {
  const layers = doc.layers && doc.layers.length > 0 ? doc.layers : [{ id: 'layer-default' }]
  if (preferred && layers.some((layer) => layer.id === preferred)) return preferred
  return layers[0]?.id ?? 'layer-default'
}

type LocalizedDefaultName = { zh: string; en: string }
const LOCALIZED_DEFAULT_NAMES: Partial<Record<Node2D['type'], LocalizedDefaultName>> = {
  text: { zh: '文本组件', en: 'Text Component' },
  pipe2d: { zh: '管线组件', en: 'Pipeline Component' },
  edge: { zh: '连线组件', en: 'Edge Component' },
  'embed-view': { zh: '嵌入视图组件', en: 'Embed View Component' },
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
  'area-select': { zh: '分区下拉组件', en: 'Area Select Component' },
  audio2d: { zh: '音频播报组件', en: 'Audio Broadcast Component' },
  'border-box': { zh: '边框容器组件', en: 'Border Box Component' },
  'box-layout': { zh: '盒布局组件', en: 'Box Layout Component' },
  button: { zh: '动作按钮组件', en: 'Action Button Component' },
  'calendar-box': { zh: '日历面板组件', en: 'Calendar Panel Component' },
  carousel: { zh: '轮播卡片组件', en: 'Carousel Component' },
  'category-nav': { zh: '分类导航组件', en: 'Category Nav Component' },
  'collapse-panel': { zh: '折叠面板组件', en: 'Collapse Panel Component' },
  compass: { zh: '指南针组件', en: 'Compass Component' },
  'count-card': { zh: '数字牌组件', en: 'Count Card Component' },
  'datetime-clock': { zh: '日期时间组件', en: 'Datetime Clock Component' },
  'dialog-box': { zh: '弹框容器组件', en: 'Dialog Box Component' },
  'form-box': { zh: '表单容器组件', en: 'Form Container Component' },
  'form-input': { zh: '文本输入组件', en: 'Text Input Component' },
  progress: { zh: '进度条组件', en: 'Progress Bar Component' },
  gauge: { zh: '仪表图组件', en: 'Gauge Chart Component' },
  'chart-pie': { zh: '饼图组件', en: 'Pie Chart Component' },
  'chart-chord': { zh: '和弦图组件', en: 'Chord Chart Component' },
  'chart-funnel': { zh: '漏斗图组件', en: 'Funnel Chart Component' },
  'chart-wordcloud': { zh: '词云图组件', en: 'Word Cloud Component' },
  'chart-axis': { zh: '坐标轴组件', en: 'Axis Component' },
  'chart-pie3d': { zh: '三维饼图组件', en: '3D Pie Chart Component' },
  'chart-rose': { zh: '玫瑰图组件', en: 'Rose Chart Component' },
  'chart-treemap': { zh: '矩形树图组件', en: 'Treemap Chart Component' },
  'chart-sunburst': { zh: '旭日图组件', en: 'Sunburst Chart Component' },
  'chart-circle-pack': { zh: '圆堆图组件', en: 'Circle Packing Chart Component' },
  'chart-ring': { zh: '环图组件', en: 'Ring Chart Component' },
  'chart-radar': { zh: '雷达图组件', en: 'Radar Chart Component' },
  'chart-tree': { zh: '架构图组件', en: 'Architecture Chart Component' },
  'chart-line': { zh: '折线图组件', en: 'Line Chart Component' },
  'chart-bar': { zh: '柱状图组件', en: 'Bar Chart Component' },
  'chart-stacked-column': { zh: '堆叠柱状图组件', en: 'Stacked Bar Chart Component' },
  'chart-hbar': { zh: '条形图组件', en: 'Horizontal Bar Chart Component' },
  'chart-stacked-hbar': { zh: '堆叠条形图组件', en: 'Stacked Horizontal Bar Chart Component' },
  'chart-percent-hbar': { zh: '百分比条形图组件', en: 'Percentage Horizontal Bar Chart Component' },
  'chart-histogram': { zh: '直方图组件', en: 'Histogram Chart Component' },
  'chart-candlestick': { zh: 'K 线图组件', en: 'Candlestick Chart Component' },
  'chart-boxplot': { zh: '箱线图组件', en: 'Boxplot Chart Component' },
  'chart-butterfly': { zh: '蝴蝶图组件', en: 'Butterfly Chart Component' },
  'chart-rank': { zh: '排行图组件', en: 'Rank Chart Component' },
  'chart-sankey': { zh: '桑基图组件', en: 'Sankey Chart Component' },
  'chart-area': { zh: '面积图组件', en: 'Area Chart Component' },
  'chart-dot': { zh: '点图组件', en: 'Dot Chart Component' },
  'chart-bubble': { zh: '气泡图组件', en: 'Bubble Chart Component' },
  'chart-stacked-area': { zh: '堆叠面积图组件', en: 'Stacked Area Chart Component' },
  liquid: { zh: '水波图组件', en: 'Liquid Chart Component' },
  'fixed-area': { zh: '固定区域组件', en: 'Fixed Area Component' },
  heatmap2d: { zh: '区域热力图组件', en: 'Heatmap Component' },
  flop: { zh: '数字翻牌器组件', en: 'Flop Counter Component' },
  'flow-box': { zh: '流式容器组件', en: 'Flow Box Component' },
  'grid-layout': { zh: '网格布局组件', en: 'Grid Layout Component' },
  'h-box': { zh: '横向布局组件', en: 'H Box Component' },
  hotspot: { zh: '交互热区组件', en: 'Hotspot Component' },
  'html-box': { zh: 'HTML 容器组件', en: 'HTML Box Component' },
  iframe2d: { zh: '内嵌网页组件', en: 'IFrame Component' },
  'image-card': { zh: '图像卡片组件', en: 'Image Card Component' },
  legend: { zh: '自定义图例组件', en: 'Legend Component' },
  'perspective-box': { zh: '透视变形组件', en: 'Perspective Box Component' },
  'roam-panel': { zh: '漫游控制组件', en: 'Roam Panel Component' },
  'rotate-panel': { zh: '旋转面板组件', en: 'Rotate Panel Component' },
  'search-box': { zh: '搜索框组件', en: 'Search Box Component' },
  'side-menu': { zh: '侧边导航组件', en: 'Side Menu Component' },
  'split-box': { zh: '分栏容器组件', en: 'Split Box Component' },
  switch: { zh: '开关按钮组件', en: 'Switch Component' },
  'tab-box': { zh: '标签页容器组件', en: 'Tab Box Component' },
  'text-box': { zh: '文本框组件', en: 'Text Box Component' },
  'timeline-box': { zh: '时间轴', en: 'Timeline' },
  'toggle-button': { zh: '切换按钮组件', en: 'Toggle Button Component' },
  'top-menu': { zh: '顶部导航组件', en: 'Top Menu Component' },
  'transfer-box': { zh: '穿梭框组件', en: 'Transfer Box Component' },
  'v-box': { zh: '纵向布局组件', en: 'V Box Component' },
  'video-wall2d': { zh: '视频墙组件', en: 'Video Wall Component' },
  video2d: { zh: '视频播放组件', en: 'Video Component' },
  'weather-ctrl': { zh: '天气控制组件', en: 'Weather Control Component' },
  'zone-area': { zh: '业务分区框组件', en: 'Zone Area Component' },
  // 数据组件（默认组件名称按当前语言生成本地化名称，禁止使用 type 大写英文兜底）
  input: { zh: '文本输入组件', en: 'Text Input Component' },
  'input-number': { zh: '数字输入组件', en: 'Number Input Component' },
  'input-password': { zh: '密码输入组件', en: 'Password Input Component' },
  textarea: { zh: '多行文本域组件', en: 'Textarea Component' },
  'button-group': { zh: '按钮组组件', en: 'Button Group Component' },
  select: { zh: '单项选择组件', en: 'Select Component' },
  'multi-select': { zh: '多项选择组件', en: 'Multi Select Component' },
  'tpl-select': { zh: '模板单选组件', en: 'Template Select Component' },
  'tpl-multi-select': { zh: '模板多选组件', en: 'Template Multi Select Component' },
  'date-picker': { zh: '日期选择组件', en: 'Date Picker Component' },
  'color-picker': { zh: '颜色选择组件', en: 'Color Picker Component' },
  'checkbox-button': { zh: '复选按钮组件', en: 'Checkbox Button Component' },
  slider: { zh: '拉条滑块组件', en: 'Slider Component' },
  'range-slider': { zh: '范围拉条组件', en: 'Range Slider Component' },
  'multi-slider': { zh: '多滑块组件', en: 'Multi Slider Component' },
  'arc-slider': { zh: '弧形拉条组件', en: 'Arc Slider Component' },
  'arc-range-slider': { zh: '弧形范围条组件', en: 'Arc Range Slider Component' },
  'data-list': { zh: '数据列表组件', en: 'Data List Component' },
  'data-tree': { zh: '树形列表组件', en: 'Data Tree Component' },
  table: { zh: '数据表格组件', en: 'Data Table Component' },
  'tree-table': { zh: '树型表格组件', en: 'Tree Table Component' },
  pagination: { zh: '分页组件', en: 'Pagination Component' },
  'icon-group': { zh: '图标组组件', en: 'Icon Group Component' },
}

const FUNCTION_WIDGET_TYPE_SET = new Set<string>([
  'embed-view',
  'iframe2d',
  'html-box',
  'dialog-box',
  'legend',
  'compass',
  'button',
  'toggle-button',
  'switch',
  'search-box',
  'roam-panel',
  'area-select',
  'image-card',
  'audio2d',
  'video2d',
  'datetime-clock',
  'count-card',
  'zone-area',
  'hotspot',
  'fixed-area',
  'heatmap2d',
  'weather-ctrl',
  'grid-layout',
  'h-box',
  'v-box',
  'box-layout',
  'collapse-panel',
  'tab-box',
  'flow-box',
  'split-box',
  'border-box',
  'text-box',
  'transfer-box',
  'carousel',
  'rotate-panel',
  'top-menu',
  'side-menu',
  'category-nav',
  'calendar-box',
  'timeline-box',
  'flop',
  'perspective-box',
])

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

const DEFAULT_SEARCH_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%23606266' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"
const LEGACY_SEARCH_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='6.2' fill='none' stroke='%23a8abb2' stroke-width='1.3'/%3E%3Cpath d='M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2' stroke='%23a8abb2' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E"
const DEFAULT_AREA_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%2363a4ff' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"

function normalizeCheckboxButtonNodeConfig(node: Node2D): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const currentLocale =
    typeof window !== 'undefined' && window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US'
      ? 'en-US'
      : 'zh-CN'
  const normalizedConfig = resolveCheckboxGroupConfig(wc)
  const normalizedData = normalizeCheckboxGroupData(
    wc.checkboxGroupData ?? wc.dropdownData ?? node.options,
    createDefaultCheckboxGroupData(currentLocale),
  )
  const selectedTokens = String(node.selectedOption ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
  const syncedData = syncCheckboxGroupSelection(normalizedData, selectedTokens)
  const effectiveValue = selectedTokens.filter((token) =>
    syncedData.some((item) =>
      [item.name, item.displayName, item.tag, item.label, item.value]
        .filter((v): v is string => typeof v === 'string')
        .includes(token),
    ),
  )
  const nextConfig = { ...normalizedConfig, value: effectiveValue }
  const options = checkboxGroupDataToOptions(syncedData)
  if (
    JSON.stringify(wc.checkboxGroupConfig) === JSON.stringify(nextConfig) &&
    JSON.stringify(wc.checkboxGroupData) === JSON.stringify(syncedData) &&
    JSON.stringify(node.options) === JSON.stringify(options)
  ) {
    return node
  }
  return {
    ...node,
    options,
    widgetConfig: {
      ...wc,
      checkboxGroupData: syncedData,
      checkboxGroupConfig: nextConfig,
    } as unknown as Node2D['widgetConfig'],
  }
}

function normalizeFunctionWidgetConfig(node: Node2D): Node2D {
  const wc = node.widgetConfig
  if (!wc) {
    if (node.type === 'search-box') {
      return {
        ...node,
        fill: node.fill === undefined || node.fill === '#1e293b' ? '#ffffff' : node.fill,
        widgetConfig: {
          clearBtnIcon: DEFAULT_SEARCH_CLEAR_ICON,
          clearBtnShowWhenHover: false,
          placeholderColor: '#a8abb2',
          searchPaddingLeft: 8,
          searchPaddingRight: 0,
          searchPaddingTop: 0,
          searchPaddingBottom: 0,
        },
      }
    }
    return node
  }
  const next: Record<string, unknown> = { ...wc }
  let changed = false
  let nodeUnitPatch: string | undefined
  const fill = (key: string, value: unknown) => {
    if (value !== undefined && next[key] === undefined) {
      next[key] = value
      changed = true
    }
  }
  const legacyAlign = typeof next.boxAlign === 'string' ? next.boxAlign : undefined
  const legacyVAlign = typeof next.boxVAlign === 'string' ? next.boxVAlign : undefined
  switch (node.type) {
    case 'checkbox-button': {
      const currentLocale =
        typeof window !== 'undefined' && window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US'
          ? 'en-US'
          : 'zh-CN'
      const normalizedConfig = resolveCheckboxGroupConfig(next)
      if (JSON.stringify(normalizedConfig) !== JSON.stringify(next.checkboxGroupConfig)) {
        next.checkboxGroupConfig = normalizedConfig
        changed = true
      }
      const normalizedData = normalizeCheckboxGroupData(
        next.checkboxGroupData ?? next.dropdownData ?? next.options,
        createDefaultCheckboxGroupData(currentLocale),
      )
      if (JSON.stringify(normalizedData) !== JSON.stringify(next.checkboxGroupData)) {
        next.checkboxGroupData = normalizedData
        changed = true
      }
      const options = checkboxGroupDataToOptions(normalizedData)
      if (JSON.stringify(options) !== JSON.stringify(next.options)) {
        next.options = options
        changed = true
      }
      const selectedTokens = String(next.selectedOption ?? '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
      const syncedData = syncCheckboxGroupSelection(normalizedData, selectedTokens)
      if (JSON.stringify(syncedData) !== JSON.stringify(next.checkboxGroupData)) {
        next.checkboxGroupData = syncedData
        changed = true
      }
      const effectiveValue = selectedTokens.filter((token) =>
        syncedData.some((item) =>
          [item.name, item.displayName, item.tag, item.label, item.value]
            .filter((v): v is string => typeof v === 'string')
            .includes(token),
        ),
      )
      if (JSON.stringify(normalizedConfig.value) !== JSON.stringify(effectiveValue)) {
        next.checkboxGroupConfig = { ...normalizedConfig, value: effectiveValue }
        changed = true
      }
      break
    }
    case 'search-box': {
      if (next.clearBtnIcon === undefined || next.clearBtnIcon === LEGACY_SEARCH_CLEAR_ICON) {
        next.clearBtnIcon = DEFAULT_SEARCH_CLEAR_ICON
        changed = true
      }
      if (next.clearBtnShowWhenHover === true && next.clearBtnIcon === DEFAULT_SEARCH_CLEAR_ICON) {
        next.clearBtnShowWhenHover = false
        changed = true
      }
      fill('placeholderColor', '#a8abb2')
      fill('clearBtnShowWhenHover', false)
      fill('areaSelectEvent', 'change')
      break
    }
    case 'count-card': {
      if (node.unit === undefined && typeof next.suffixText === 'string' && next.suffixText) {
        nodeUnitPatch = next.suffixText
        changed = true
      }
      if (next.decimal === undefined && next.decimals !== undefined) {
        next.decimal = next.decimals
        changed = true
      }
      fill('decimal', 0)
      fill('countMode', false)
      fill('valueUnitGap', 0)
      fill('zeroText', '')
      fill('useThousandSep', true)
      fill('separatorGap', 0)
      fill('separatorChar', ',')
      fill('countTransitionEnabled', true)
      fill('countTransitionDuration', 500)
      fill('countTransitionFrames', 0)
      fill('countTransitionEasing', 'easeOut')
      fill('vAlign', 'middle')
      fill('unitAlign', 'right')
      fill('unitVAlign', 'middle')
      break
    }
    case 'video2d': {
      const legacyResolution = next.videoResolution
      if (legacyResolution === 'auto') {
        next.videoResolution = ''
        changed = true
      } else if (legacyResolution === '1920x1080') {
        next.videoResolution = '-2:1080'
        changed = true
      } else if (legacyResolution === '1280x720') {
        next.videoResolution = '-2:720'
        changed = true
      } else if (legacyResolution === '640x360' || legacyResolution === '3840x2160' || legacyResolution === '2560x1440') {
        next.videoResolution = '-2:480'
        changed = true
      }
      fill('videoServiceNode', 'default')
      fill('videoCopyCodec', true)
      fill('useTransform', true)
      fill('videoPlay', true)
      fill('autoPlay', true)
      fill('hasAudio', true)
      fill('isLive', true)
      fill('debugMode', true)
      fill('muted', true)
      fill('maxReconnCount', 0)
      break
    }
    case 'input': {
      fill('placeholderColor', 'rgba(255,255,255,0.5)')
      fill('inputPaddingTop', 0)
      fill('inputPaddingRight', 0)
      fill('inputPaddingBottom', 0)
      fill('inputPaddingLeft', 8)
      fill('inputTransitionEnabled', false)
      fill('inputTransitionDuration', 500)
      fill('inputTransitionFrames', 0)
      fill('inputTransitionEasing', 'linear')
      fill('inputTextOverflow', 'ellipsis')
      fill('inputFormatter', '')
      fill('inputGetFormatterCode', '')
      fill('inputBorderSimpleMode', false)
      fill('inputPopoverTrigger', 'hover')
      fill('inputPopoverImage', '')
      fill('inputPopoverPlacement', 'top')
      fill('inputPopoverDistance', 6)
      fill('inputPopoverWidth', 0)
      fill('inputPopoverHeight', 0)
      fill('inputPopoverHideLater', true)
      fill('popoverText', '')
      fill('popoverBgColor', '#1e293b')
      fill('popoverTextColor', '#e2e8f0')
      fill('popoverBorderColor', '#38bdf8')
      fill('borderCapStyle', 'butt')
      fill('borderJoinStyle', 'round')
      fill('borderDashOffset', 0)
      fill('prefixIconWidth', 16)
      fill('prefixIconHeight', 16)
      fill('prefixIconLeftGap', 0)
      fill('prefixIconRightGap', 0)
      fill('clearable', true)
      fill('clearBtnIcon', DEFAULT_INPUT_CLEAR_ICON)
      fill('clearBtnWidth', 16)
      fill('clearBtnHeight', 16)
      fill('clearBtnRightGap', 12)
      fill('clearBtnCursor', 'pointer')
      fill('clearBtnShowWhenHover', true)
      fill('hoverCursor', 'text')
      fill('disabledCursor', 'not-allowed')
      fill('warning', false)
      fill('enterEndable', true)
      fill('escCancelable', true)
      fill('selectTextOnFocus', true)
      fill('instantChange', true)
      fill('maxLength', 100)
      fill('keepEditing', false)
      fill('textShadowBlur', 6)
      fill('textShadowOffsetX', 3)
      fill('textShadowOffsetY', 3)
      break
    }
    case 'input-number': {
      fill('placeholderColor', 'rgba(255,255,255,0.5)')
      fill('inputPaddingTop', 0)
      fill('inputPaddingRight', 0)
      fill('inputPaddingBottom', 0)
      fill('inputPaddingLeft', 8)
      fill('inputTransitionEnabled', false)
      fill('inputTransitionDuration', 500)
      fill('inputTransitionFrames', 0)
      fill('inputTransitionEasing', 'linear')
      fill('inputTextOverflow', 'ellipsis')
      fill('inputFormatter', '')
      fill('inputGetFormatterCode', '')
      fill('inputBorderSimpleMode', false)
      fill('inputPopoverTrigger', 'hover')
      fill('inputPopoverImage', '')
      fill('inputPopoverPlacement', 'top')
      fill('inputPopoverDistance', 6)
      fill('inputPopoverWidth', 0)
      fill('inputPopoverHeight', 0)
      fill('inputPopoverHideLater', true)
      fill('popoverText', '')
      fill('popoverBgColor', '#1e293b')
      fill('popoverTextColor', '#e2e8f0')
      fill('popoverBorderColor', '#38bdf8')
      fill('borderCapStyle', 'butt')
      fill('borderJoinStyle', 'round')
      fill('borderDashOffset', 0)
      fill('prefixIconWidth', 16)
      fill('prefixIconHeight', 16)
      fill('prefixIconLeftGap', 0)
      fill('prefixIconRightGap', 0)
      fill('clearable', true)
      fill('clearBtnIcon', DEFAULT_INPUT_CLEAR_ICON)
      fill('clearBtnWidth', 16)
      fill('clearBtnHeight', 16)
      fill('clearBtnRightGap', 6)
      fill('clearBtnCursor', 'pointer')
      fill('clearBtnShowWhenHover', true)
      fill('hoverCursor', 'text')
      fill('disabledCursor', 'not-allowed')
      fill('warning', false)
      fill('enterEndable', true)
      fill('escCancelable', true)
      fill('selectTextOnFocus', true)
      fill('instantChange', true)
      fill('maxLength', 100)
      fill('keepEditing', false)
      fill('textShadowBlur', 6)
      fill('textShadowOffsetX', 3)
      fill('textShadowOffsetY', 3)
      fill('step', 1)
      fill('decimals', 0)
      fill('showStepper', true)
      fill('stepperIcon', DEFAULT_INPUT_STEPPER_ICON)
      fill('stepperWidth', 12)
      fill('stepperHeight', 12)
      fill('stepperGap', 0)
      fill('stepperRightGap', 10)
      fill('stepperColor', '#5bb5f9')
      fill('stepperActiveColor', '#4C94CB')
      fill('stepperDisabledColor', 'rgba(120,128,136,0.6)')
      fill('stepperCursor', 'pointer')
      break
    }
    case 'tpl-select': {
      fill('dropdownTemplate', 'darkBlue')
      fill('transition', JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_TRANSITION)))
      fill('inputPaddingTop', 0)
      fill('inputPaddingRight', 0)
      fill('inputPaddingBottom', 0)
      fill('inputPaddingLeft', 8)
      fill('inputPopoverTrigger', 'hover')
      fill('inputPopoverImage', '')
      fill('inputPopoverPlacement', 'top')
      fill('inputPopoverDistance', 6)
      fill('inputPopoverWidth', 0)
      fill('inputPopoverHeight', 0)
      fill('inputPopoverHideLater', true)
      fill('popoverText', '')
      fill('popoverBgColor', '#1e293b')
      fill('popoverTextColor', '#e2e8f0')
      fill('popoverBorderColor', '#38bdf8')
      fill('borderCapStyle', 'butt')
      fill('borderJoinStyle', 'round')
      fill('borderDashOffset', 0)
      fill('inputBorderSimpleMode', false)
      fill('hoverBorderColor', 'rgba(91,181,249,0.6)')
      fill('hoverCursor', 'text')
      fill('focusBorderColor', 'rgba(91,181,249,0.6)')
      fill('focusBgColor', 'rgba(99,164,255,0.20)')
      fill('warnBorderColor', 'rgb(255,120,80)')
      fill('warnBgColor', 'rgba(255,190,184,0.08)')
      fill('disabledBorderColor', 'rgba(120,128,136,0.2)')
      fill('disabledBgColor', 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)')
      fill('disabledTextColor', 'rgba(120,128,136,0.6)')
      fill('disabledDropdownIconColor', 'rgba(145,175,255,0.30)')
      fill('disabledCursor', 'not-allowed')
      fill('prefixFontFamily', 'sans-serif, Arial')
      fill('prefixFontSize', 12)
      fill('prefixFontWeight', 'normal')
      fill('prefixFontStyle', 'normal')
      fill('prefixColor', 'rgb(0,0,0)')
      fill('prefixTextLeftGap', 6)
      fill('prefixTextRightGap', 6)
      fill('prefixTextBgColor', 'rgb(247,247,247)')
      fill('inputPrefixIcon', '')
      fill('prefixIconWidth', 12)
      fill('prefixIconHeight', 12)
      fill('prefixIconLeftGap', 6)
      fill('prefixIconRightGap', 6)
      fill('clearable', true)
      fill('clearBtnIcon', DEFAULT_TEMPLATE_SELECT_CLEAR_ICON)
      fill('clearBtnWidth', 16)
      fill('clearBtnHeight', 16)
      fill('clearBtnRightGap', 12)
      fill('clearBtnCursor', 'pointer')
      fill('clearBtnShowWhenHover', true)
      fill('clearBtnColor', '#5bb5f9')
      fill('warning', false)
      fill('invalidValueVisible', false)
      fill('readonly', false)
      fill('enterEndable', true)
      fill('escCancelable', true)
      fill('selectTextOnFocus', false)
      if (next.dropdownIconStyle === undefined) {
        next.dropdownIconStyle = JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON_STYLE))
        changed = true
      }
      if (next.dropdownProperties === undefined) {
        next.dropdownProperties = JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES))
        changed = true
      }
      break
    }
    case 'tpl-multi-select': {
      fill('dropdownTemplate', 'darkBlue')
      fill('placeholder', '请选择…')
      fill('placeholderColor', 'rgba(255,255,255,0.4)')
      fill('inputPaddingTop', 4)
      fill('inputPaddingRight', 0)
      fill('inputPaddingBottom', 4)
      fill('inputPaddingLeft', 8)
      fill('inputPopoverTrigger', 'hover')
      fill('inputPopoverImage', '')
      fill('inputPopoverPlacement', 'top')
      fill('inputPopoverDistance', 6)
      fill('inputPopoverWidth', 0)
      fill('inputPopoverHeight', 0)
      fill('inputPopoverHideLater', true)
      fill('popoverText', '')
      fill('popoverBgColor', '#1e293b')
      fill('popoverTextColor', '#e2e8f0')
      fill('popoverBorderColor', '#38bdf8')
      fill('borderCapStyle', 'butt')
      fill('borderJoinStyle', 'round')
      fill('borderDashOffset', 0)
      fill('inputBorderSimpleMode', false)
      fill('hoverBorderColor', 'rgba(91,181,249,0.6)')
      fill('hoverCursor', 'pointer')
      fill('focusBorderColor', 'rgba(91,181,249,0.6)')
      fill('focusBgColor', 'rgba(99,164,255,0.20)')
      fill('warnBorderColor', 'rgb(255,120,80)')
      fill('warnBgColor', 'rgba(255,190,184,0.08)')
      fill('disabledBorderColor', 'rgba(120,128,136,0.2)')
      fill('disabledBgColor', 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)')
      fill('disabledTextColor', 'rgba(120,128,136,0.6)')
      fill('disabledItemBackground', 'linear-gradient(180deg, rgb(184,79,79) 0%, rgb(140,36,36) 100%)')
      fill('disabledDropdownIconColor', 'rgba(145,175,255,0.30)')
      fill('disabledCursor', 'not-allowed')
      fill('prefixFontFamily', 'sans-serif, Arial')
      fill('prefixFontSize', 12)
      fill('prefixFontWeight', 'normal')
      fill('prefixFontStyle', 'normal')
      fill('prefixColor', 'rgb(0,0,0)')
      fill('prefixTextLeftGap', 6)
      fill('prefixTextRightGap', 6)
      fill('prefixTextBgColor', 'rgb(247,247,247)')
      fill('inputPrefixIcon', '')
      fill('prefixIconWidth', 12)
      fill('prefixIconHeight', 12)
      fill('prefixIconLeftGap', 6)
      fill('prefixIconRightGap', 6)
      fill('clearable', true)
      fill('clearBtnIcon', DEFAULT_TEMPLATE_SELECT_CLEAR_ICON)
      fill('clearBtnWidth', 16)
      fill('clearBtnHeight', 16)
      fill('clearBtnRightGap', 12)
      fill('clearBtnCursor', 'pointer')
      fill('clearBtnShowWhenHover', true)
      fill('clearBtnColor', '#5bb5f9')
      fill('warning', false)
      fill('invalidValueVisible', false)
      fill('readonly', false)
      fill('searchable', false)
      fill('syncSize', false)
      fill('enterEndable', true)
      fill('escCancelable', true)
      fill('selectTextOnFocus', false)
      fill('scrollable', true)
      fill('pannable', true)
      fill('scrollbarColor', DEFAULT_TEMPLATE_MULTI_SELECT_OUTER_SCROLLBAR.scrollbarColor)
      fill('scrollbarWidth', DEFAULT_TEMPLATE_MULTI_SELECT_OUTER_SCROLLBAR.scrollbarWidth)
      fill('scrollbarGap', 0)
      fill('scrollbarWidthAbsolute', false)
      fill('scrollbarInteractiveSize', 5)
      fill('scrollSpeed', 1)
      fill('autoHideScrollbar', false)
      fill('momentumScroll', true)
      fill('stopPropagation', false)
      fill('scrollbarTrackColor', 'transparent')
      fill('scrollbarTrackCornerRadius', 0)
      fill('scrollbarTrackExtendSize', 0)
      if (next.dropdownIconStyle === undefined) {
        next.dropdownIconStyle = JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON_STYLE))
        changed = true
      }
      if (next.itemStyle === undefined) {
        next.itemStyle = JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE))
        changed = true
      }
      if (next.dropdownProperties === undefined) {
        next.dropdownProperties = JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_MULTI_SELECT_DROPDOWN_PROPERTIES))
        changed = true
      }
      if (next.transition === undefined) {
        next.transition = JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_MULTI_SELECT_TRANSITION))
        changed = true
      }
      break
    }
    case 'multi-select': {
      fill('inputPaddingTop', 5)
      fill('inputPaddingRight', 0)
      fill('inputPaddingBottom', 5)
      fill('inputPaddingLeft', 8)
      fill('inputPopoverTrigger', 'hover')
      fill('inputPopoverImage', '')
      fill('inputPopoverPlacement', 'top')
      fill('inputPopoverDistance', 6)
      fill('inputPopoverWidth', 0)
      fill('inputPopoverHeight', 0)
      fill('inputPopoverHideLater', true)
      fill('popoverText', '')
      fill('popoverBgColor', '#1e293b')
      fill('popoverTextColor', '#e2e8f0')
      fill('popoverBorderColor', '#38bdf8')
      fill('borderCapStyle', 'butt')
      fill('borderJoinStyle', 'round')
      fill('borderDashOffset', 0)
      fill('inputBorderSimpleMode', false)
      fill('hoverBorderColor', 'rgba(91,181,249,0.6)')
      fill('hoverCursor', 'pointer')
      fill('focusBorderColor', 'rgba(91,181,249,0.6)')
      fill('focusBgColor', 'rgba(99,164,255,0.20)')
      fill('warnBorderColor', 'rgb(255,120,80)')
      fill('warnBgColor', 'rgba(255,190,184,0.08)')
      fill('disabledBorderColor', 'rgba(120,128,136,0.2)')
      fill('disabledBgColor', 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)')
      fill('disabledTextColor', 'rgba(120,128,136,0.6)')
      fill('disabledItemBackground', 'linear-gradient(180deg, rgb(184,79,79) 0%, rgb(140,36,36) 100%)')
      fill('disabledDropdownIconColor', 'rgba(145,175,255,0.30)')
      fill('disabledCursor', 'not-allowed')
      fill('scrollable', true)
      fill('pannable', true)
      fill('scrollbarColor', 'rgba(255,255,255,0.1)')
      fill('scrollbarWidth', 4)
      fill('scrollbarGap', 0)
      fill('scrollbarWidthAbsolute', false)
      fill('scrollbarInteractiveSize', 6)
      fill('scrollSpeed', 1)
      fill('autoHideScrollbar', false)
      fill('momentumScroll', true)
      fill('stopPropagation', false)
      fill('scrollbarTrackColor', 'transparent')
      fill('scrollbarTrackCornerRadius', 0)
      fill('scrollbarTrackExtendSize', 0)
      fill('prefixFontFamily', 'sans-serif, Arial')
      fill('prefixFontSize', 12)
      fill('prefixFontWeight', 'normal')
      fill('prefixFontStyle', 'normal')
      fill('prefixColor', 'rgb(0,0,0)')
      fill('prefixTextLeftGap', 6)
      fill('prefixTextRightGap', 6)
      fill('prefixTextBgColor', 'rgb(247,247,247)')
      fill('inputPrefixIcon', '')
      fill('prefixIconWidth', 12)
      fill('prefixIconHeight', 12)
      fill('prefixIconLeftGap', 6)
      fill('prefixIconRightGap', 6)
      fill('warning', false)
      fill('invalidValueVisible', false)
      fill('enterEndable', true)
      fill('escCancelable', true)
      fill('syncSize', false)
      fill('transition', JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_TRANSITION)))
      if (next.itemStyle === undefined) {
        next.itemStyle = JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_ITEM_STYLE))
        changed = true
      }
      if (next.dropdownIconStyle === undefined) {
        next.dropdownIconStyle = JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_DROPDOWN_ICON_STYLE))
        changed = true
      }
      if (next.dropdownProperties === undefined) {
        next.dropdownProperties = JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES))
        changed = true
      }
      break
    }
    case 'textarea': {
      if (next.lineHeight !== undefined) {
        const lh = Number(next.lineHeight)
        if (Number.isFinite(lh) && lh > 0 && lh < 4) {
          next.lineHeight = lh * (node.fontSize || 14)
          changed = true
        }
      }
      fill('placeholderColor', 'rgba(255,255,255,0.5)')
      fill('inputPaddingTop', 8)
      fill('inputPaddingRight', 8)
      fill('inputPaddingBottom', 8)
      fill('inputPaddingLeft', 8)
      fill('lineHeight', 24)
      fill('lastLine', true)
      fill('borderCapStyle', 'butt')
      fill('borderJoinStyle', 'round')
      fill('borderDashOffset', 0)
      fill('inputBorderSimpleMode', false)
      fill('inputPopoverTrigger', 'hover')
      fill('inputPopoverImage', '')
      fill('inputPopoverPlacement', 'top')
      fill('inputPopoverDistance', 6)
      fill('inputPopoverWidth', 0)
      fill('inputPopoverHeight', 0)
      fill('inputPopoverHideLater', true)
      fill('popoverText', '')
      fill('popoverBgColor', '#1e293b')
      fill('popoverTextColor', '#e2e8f0')
      fill('popoverBorderColor', '#38bdf8')
      fill('hoverBorderColor', 'rgba(91,181,249,0.6)')
      fill('focusBorderColor', 'rgba(91,181,249,0.6)')
      fill('focusBgColor', 'rgba(99,164,255,0.20)')
      fill('warnBorderColor', 'rgb(255,120,80)')
      fill('warnBgColor', 'rgba(255,190,184,0.08)')
      fill('disabledBorderColor', 'rgba(120,128,136,0.2)')
      fill('disabledBgColor', 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)')
      fill('disabledTextColor', 'rgba(120,128,136,0.6)')
      fill('clearable', true)
      fill('clearBtnIcon', DEFAULT_TEXTAREA_CLEAR_ICON)
      fill('clearBtnWidth', 16)
      fill('clearBtnHeight', 16)
      fill('clearBtnRightGap', 6)
      fill('clearBtnCursor', 'pointer')
      fill('clearBtnShowWhenHover', true)
      fill('clearBtnColor', '#5bb5f9')
      fill('hoverCursor', 'text')
      fill('disabledCursor', 'not-allowed')
      fill('warning', false)
      fill('readonly', false)
      fill('escCancelable', true)
      fill('selectTextOnFocus', true)
      fill('instantChange', false)
      fill('keepEditing', false)
      fill('scrollable', true)
      fill('pannable', true)
      fill('scrollbarColor', 'rgba(23,139,255,0.60)')
      fill('scrollbarWidth', 4)
      fill('scrollbarGap', 0)
      fill('scrollbarWidthAbsolute', false)
      fill('scrollbarInteractiveSize', 6)
      fill('scrollSpeed', 1)
      fill('autoHideScrollbar', false)
      fill('momentumScroll', true)
      fill('stopPropagation', false)
      fill('scrollbarTrackColor', 'transparent')
      fill('scrollbarTrackCornerRadius', 0)
      fill('scrollbarTrackExtendSize', 0)
      break
    }
    case 'input-password': {
      if (next.passwordToggleTogglable === undefined && next.showPasswordToggle !== undefined) {
        next.passwordToggleTogglable = Boolean(next.showPasswordToggle)
        changed = true
      }
      if (next.passwordToggleWidth === undefined && next.passwordToggleSize !== undefined) {
        next.passwordToggleWidth = next.passwordToggleSize
        changed = true
      }
      if (next.passwordToggleHeight === undefined && next.passwordToggleSize !== undefined) {
        next.passwordToggleHeight = next.passwordToggleSize
        changed = true
      }
      fill('placeholderColor', 'rgba(255,255,255,0.5)')
      fill('inputPaddingTop', 0)
      fill('inputPaddingRight', 0)
      fill('inputPaddingBottom', 0)
      fill('inputPaddingLeft', 8)
      fill('inputTransitionEnabled', false)
      fill('inputTransitionDuration', 500)
      fill('inputTransitionFrames', 0)
      fill('inputTransitionEasing', 'linear')
      fill('inputTextOverflow', 'ellipsis')
      fill('inputFormatter', '')
      fill('inputGetFormatterCode', '')
      fill('inputBorderSimpleMode', false)
      fill('inputPopoverTrigger', 'hover')
      fill('inputPopoverImage', '')
      fill('inputPopoverPlacement', 'top')
      fill('inputPopoverDistance', 6)
      fill('inputPopoverWidth', 0)
      fill('inputPopoverHeight', 0)
      fill('inputPopoverHideLater', true)
      fill('popoverText', '')
      fill('popoverBgColor', '#1e293b')
      fill('popoverTextColor', '#e2e8f0')
      fill('popoverBorderColor', '#38bdf8')
      fill('borderCapStyle', 'butt')
      fill('borderJoinStyle', 'round')
      fill('borderDashOffset', 0)
      fill('hoverBorderColor', 'rgba(91,181,249,0.6)')
      fill('focusBorderColor', 'rgba(91,181,249,0.6)')
      fill('focusBgColor', 'rgba(99,164,255,0.20)')
      fill('warnBorderColor', 'rgb(255,120,80)')
      fill('warnBgColor', 'rgba(255,190,184,0.08)')
      fill('disabledBorderColor', 'rgba(120,128,136,0.2)')
      fill('disabledBgColor', 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)')
      fill('disabledTextColor', 'rgba(120,128,136,0.6)')
      fill('prefixFontFamily', 'sans-serif, Arial')
      fill('prefixFontSize', 12)
      fill('prefixFontWeight', 'normal')
      fill('prefixFontStyle', 'normal')
      fill('prefixColor', 'rgb(0,0,0)')
      fill('prefixTextLeftGap', 6)
      fill('prefixTextRightGap', 6)
      fill('prefixTextBgColor', 'rgb(247,247,247)')
      fill('inputPrefixIcon', '')
      fill('prefixIconWidth', 12)
      fill('prefixIconHeight', 12)
      fill('prefixIconLeftGap', 6)
      fill('prefixIconRightGap', 6)
      fill('clearable', true)
      fill('clearBtnIcon', DEFAULT_INPUT_CLEAR_ICON)
      fill('clearBtnWidth', 16)
      fill('clearBtnHeight', 16)
      fill('clearBtnRightGap', 6)
      fill('clearBtnCursor', 'pointer')
      fill('clearBtnShowWhenHover', true)
      fill('hoverCursor', 'text')
      fill('disabledCursor', 'not-allowed')
      fill('warning', false)
      fill('enterEndable', true)
      fill('escCancelable', true)
      fill('selectTextOnFocus', true)
      fill('instantChange', false)
      fill('keepEditing', false)
      fill('textShadowBlur', 6)
      fill('textShadowOffsetX', 3)
      fill('textShadowOffsetY', 3)
      fill('passwordVisible', false)
      fill('passwordToggleTogglable', true)
      fill('passwordVisibleIcon', DEFAULT_PASSWORD_VISIBLE_ICON)
      fill('passwordInvisibleIcon', DEFAULT_PASSWORD_INVISIBLE_ICON)
      fill('passwordToggleWidth', 12)
      fill('passwordToggleHeight', 12)
      fill('passwordToggleRightGap', 12)
      fill('passwordToggleCursor', 'pointer')
      break
    }
    case 'video-wall2d': {
      const legacyResolution = next.videoResolution
      if (legacyResolution === 'auto') {
        next.videoResolution = ''
        changed = true
      } else if (legacyResolution === '1920x1080') {
        next.videoResolution = '-2:1080'
        changed = true
      } else if (legacyResolution === '1280x720') {
        next.videoResolution = '-2:720'
        changed = true
      } else if (legacyResolution === '640x360' || legacyResolution === '3840x2160' || legacyResolution === '2560x1440') {
        next.videoResolution = '-2:480'
        changed = true
      }
      if (next.videoSpecsRow === undefined) {
        next.videoSpecsRow = typeof next.videoRows === 'number' ? Math.max(1, Math.min(4, Math.round(next.videoRows))) : 2
        changed = true
      }
      if (next.videoSpecsColumn === undefined) {
        next.videoSpecsColumn = typeof next.videoCols === 'number' ? Math.max(1, Math.min(4, Math.round(next.videoCols))) : 2
        changed = true
      }
      fill('videoServiceNode', 'default')
      fill('videoCopyCodec', true)
      fill('useTransform', true)
      fill('videoPlay', true)
      fill('autoPlay', true)
      fill('hasAudio', true)
      fill('isLive', true)
      fill('debugMode', true)
      fill('muted', true)
      fill('maxReconnCount', 0)
      break
    }
    case 'area-select': {
      const oldAreaIcon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%23606266' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"
      if (next.clearBtnIcon === undefined || next.clearBtnIcon === LEGACY_SEARCH_CLEAR_ICON || next.clearBtnIcon === DEFAULT_SEARCH_CLEAR_ICON || next.clearBtnIcon === oldAreaIcon) {
        next.clearBtnIcon = DEFAULT_AREA_CLEAR_ICON
        changed = true
        if (next.clearBtnWidth === undefined || next.clearBtnWidth === 16) {
          next.clearBtnWidth = 12
          changed = true
        }
        if (next.clearBtnHeight === undefined || next.clearBtnHeight === 16) {
          next.clearBtnHeight = 12
          changed = true
        }
        if (next.clearBtnColor === undefined || next.clearBtnColor === '#a8abb2') {
          next.clearBtnColor = '#63a4ff'
          changed = true
        }
      }
      if (next.clearBtnShowWhenHover === undefined) {
        next.clearBtnShowWhenHover = false
        changed = true
      }
      fill('placeholderColor', '#a8abb2')
      fill('areaPaddingTop', 0)
      fill('areaPaddingRight', 0)
      fill('areaPaddingBottom', 0)
      fill('areaPaddingLeft', 10)
      fill('dropdownIconColor', '#63a4ff')
      fill('dropdownIconWidth', 12)
      fill('dropdownIconHeight', 12)
      fill('dropdownIconRightGap', 8)
      if (next.dropdownProperties === undefined) {
        next.dropdownProperties = JSON.parse(JSON.stringify(DEFAULT_SELECT_DROPDOWN_PROPERTIES))
        changed = true
      }
      break
    }
    case 'h-box': {
      fill('layoutWidthFull', false)
      fill('layoutHeightFull', false)
      fill(
        'layoutAlign',
        legacyAlign === 'center' ? 'center' : legacyAlign === 'right' ? 'right' : 'left',
      )
      fill(
        'layoutVAlign',
        legacyVAlign === 'middle' ? 'middle' : legacyVAlign === 'bottom' ? 'bottom' : 'top',
      )
      if (next.layoutMargin === undefined) {
        next.layoutMargin = [0, 0, 0, 0]
        changed = true
      } else {
        const normalized = normalizeVBoxSpacing(next.layoutMargin)
        if (JSON.stringify(normalized) !== JSON.stringify(next.layoutMargin)) {
          next.layoutMargin = normalized
          changed = true
        }
      }
      if (next.padding === undefined) {
        next.padding = normalizeVBoxSpacing(next.gridPadding ?? 0)
        changed = true
      } else {
        const normalized = normalizeVBoxSpacing(next.padding)
        if (JSON.stringify(normalized) !== JSON.stringify(next.padding)) {
          next.padding = normalized
          changed = true
        }
      }
      fill('pannable', next.scrollable ?? false)
      fill('scrollbarColor', '#0097f7')
      fill('scrollbarGap', 0)
      fill('scrollbarWidth', 5)
      fill('scrollbarWidthAbsolute', false)
      fill('scrollbarInteractiveSize', 6)
      fill('autoHideScrollbar', false)
      fill('scrollSpeed', 1)
      if (next.autoScrollStyle === undefined) {
        next.autoScrollStyle = { ...VBOX_DEFAULT_AUTO_SCROLL_STYLE }
        changed = true
      } else {
        const normalized = normalizeVBoxAutoScrollStyle(next.autoScrollStyle)
        if (JSON.stringify(normalized) !== JSON.stringify(next.autoScrollStyle)) {
          next.autoScrollStyle = normalized
          changed = true
        }
      }
      break
    }
    case 'v-box': {
      fill('layoutWidthFull', false)
      fill('layoutHeightFull', false)
      fill(
        'layoutAlign',
        legacyAlign === 'center'
          ? 'center'
          : legacyAlign === 'right'
            ? 'right'
            : legacyAlign
              ? 'left'
              : 'left',
      )
      fill(
        'layoutVAlign',
        legacyVAlign === 'middle'
          ? 'middle'
          : legacyVAlign === 'bottom'
            ? 'bottom'
            : legacyVAlign
              ? 'top'
              : 'top',
      )
      if (next.layoutMargin === undefined) {
        next.layoutMargin = [0, 0, 0, 0]
        changed = true
      } else {
        const normalized = normalizeVBoxSpacing(next.layoutMargin)
        if (JSON.stringify(normalized) !== JSON.stringify(next.layoutMargin)) {
          next.layoutMargin = normalized
          changed = true
        }
      }
      if (next.padding === undefined) {
        next.padding = normalizeVBoxSpacing(next.gridPadding ?? 0)
        changed = true
      } else {
        const normalized = normalizeVBoxSpacing(next.padding)
        if (JSON.stringify(normalized) !== JSON.stringify(next.padding)) {
          next.padding = normalized
          changed = true
        }
      }
      fill('pannable', next.scrollable ?? false)
      fill('scrollbarColor', '#0097f7')
      fill('scrollbarGap', 0)
      fill('scrollbarWidth', 5)
      fill('scrollbarWidthAbsolute', false)
      fill('scrollbarInteractiveSize', 6)
      fill('autoHideScrollbar', false)
      fill('scrollSpeed', 1)
      if (next.autoScrollStyle === undefined) {
        next.autoScrollStyle = { ...VBOX_DEFAULT_AUTO_SCROLL_STYLE }
        changed = true
      } else {
        const normalized = normalizeVBoxAutoScrollStyle(next.autoScrollStyle)
        if (JSON.stringify(normalized) !== JSON.stringify(next.autoScrollStyle)) {
          next.autoScrollStyle = normalized
          changed = true
        }
      }
      break
    }
    case 'flow-box': {
      fill('layoutFlowDirection', 'left-top')
      const flowInlineAlign =
        legacyAlign === 'center'
          ? 'center'
          : legacyAlign === 'right'
            ? 'right'
            : legacyAlign
              ? 'left'
              : 'left'
      const flowInlineVAlign =
        legacyVAlign === 'middle'
          ? 'middle'
          : legacyVAlign === 'bottom'
            ? 'bottom'
            : legacyVAlign
              ? 'top'
              : 'top'
      const flowOuterAlign =
        legacyAlign === 'center'
          ? 'center'
          : legacyAlign === 'right'
            ? 'right'
            : legacyAlign
              ? 'left'
              : 'left'
      const flowOuterVAlign =
        legacyVAlign === 'middle'
          ? 'middle'
          : legacyVAlign === 'bottom'
            ? 'bottom'
            : legacyVAlign
              ? 'top'
              : 'top'
      fill('layoutFlowInlineAlign', flowInlineAlign)
      fill('layoutFlowInlineVAlign', flowInlineVAlign)
      fill('layoutFlowAlign', flowOuterAlign)
      fill('layoutFlowVAlign', flowOuterVAlign)
      if (next.layoutFlowHGap === undefined) {
        next.layoutFlowHGap = Number.isFinite(Number(next.gap)) ? Number(next.gap) : 5
        changed = true
      }
      if (next.layoutFlowVGap === undefined) {
        next.layoutFlowVGap = Number.isFinite(Number(next.vGap)) ? Number(next.vGap) : 5
        changed = true
      }
      fill('layoutFlowPack', false)
      if (next.layoutPadding === undefined) {
        next.layoutPadding = normalizeVBoxSpacing(next.gridPadding ?? 0)
        changed = true
      } else {
        const normalized = normalizeVBoxSpacing(next.layoutPadding)
        if (JSON.stringify(normalized) !== JSON.stringify(next.layoutPadding)) {
          next.layoutPadding = normalized
          changed = true
        }
      }
      fill('pannable', next.scrollable ?? false)
      fill('scrollbarColor', '#0097f7')
      if (next.trackStyle === undefined) {
        next.trackStyle = { color: '', cornerRadius: [0, 0, 0, 0], extendSize: 0 }
        changed = true
      } else {
        const rawTrack = next.trackStyle && typeof next.trackStyle === 'object' ? (next.trackStyle as Record<string, unknown>) : {}
        const normalizedTrack = {
          ...rawTrack,
          color: typeof rawTrack.color === 'string' ? rawTrack.color : '',
          cornerRadius: normalizeVBoxSpacing(rawTrack.cornerRadius ?? [0, 0, 0, 0]),
          extendSize: Math.max(0, Number.isFinite(Number(rawTrack.extendSize)) ? Number(rawTrack.extendSize) : 0),
        }
        if (JSON.stringify(normalizedTrack) !== JSON.stringify(next.trackStyle)) {
          next.trackStyle = normalizedTrack
          changed = true
        }
      }
      fill('scrollbarGap', 0)
      fill('scrollbarWidth', 5)
      fill('scrollbarWidthAbsolute', false)
      fill('scrollbarInteractiveSize', 6)
      fill('autoHideScrollbar', false)
      fill('scrollSpeed', 1)
      if (next.padding === undefined) {
        next.padding = normalizeVBoxSpacing(0)
        changed = true
      } else {
        const normalized = normalizeVBoxSpacing(next.padding)
        if (JSON.stringify(normalized) !== JSON.stringify(next.padding)) {
          next.padding = normalized
          changed = true
        }
      }
      break
    }
    case 'split-box':
      fill('layoutVertical', next.splitOrientation === 'vertical')
      fill('layoutPosition', typeof next.splitPosition === 'number' ? next.splitPosition / 100 : undefined)
      fill('layoutSplitterVisible', next.splitterVisible)
      fill('layoutSplitterSize', next.splitterSize)
      fill('splitterColor', next.splitLineColor)
      fill('regionEmptyBackground', next.regionEmptyBg)
      fill('iconVisible', next.splitterIconVisible)
      fill('iconWidth', next.splitterIconW)
      fill('iconHeight', next.splitterIconH)
      break
    case 'border-box':
      fill('layoutLeftVisible', next.borderLeftVisible)
      fill('layoutLeftWidth', next.borderLeftWidth)
      fill('layoutRightVisible', next.borderRightVisible)
      fill('layoutRightWidth', next.borderRightWidth)
      fill('layoutTopVisible', next.borderTopVisible)
      fill('layoutTopHeight', next.borderTopHeight)
      fill('layoutBottomVisible', next.borderBottomVisible)
      fill('layoutBottomHeight', next.borderBottomHeight)
      fill('layoutSplitterVisible', next.splitterVisible)
      fill('layoutSplitterSize', next.splitterSize)
      fill('splitterColor', next.splitLineColor)
      fill('regionEmptyBackground', next.regionEmptyBg)
      fill('icon', next.splitterIcon)
      fill('iconVisible', next.splitterIconVisible)
      fill('iconWidth', next.splitterIconW)
      fill('iconHeight', next.splitterIconH)
      fill('layoutLeftVisible', true)
      fill('layoutLeftWidth', 150)
      fill('layoutRightVisible', true)
      fill('layoutRightWidth', 150)
      fill('layoutTopVisible', true)
      fill('layoutTopHeight', 150)
      fill('layoutBottomVisible', true)
      fill('layoutBottomHeight', 150)
      fill('layoutSplitterVisible', [true, true, true, true])
      fill('splitterResizable', [true, true, true, true])
      fill('layoutSplitterSize', [8, 8, 8, 8])
      fill('splitterColor', [
        'rgb(43,156,242)',
        'rgb(43,156,242)',
        'rgb(43,156,242)',
        'rgb(43,156,242)',
      ])
      fill('regionEmptyBackground', 'rgba(43,156,242,0.2)')
      fill('icon', 'drawing.triangleTransparent')
      fill('iconVisible', [true, true, true, true])
      fill('iconWidth', [8, 8, 8, 8])
      fill('iconHeight', [8, 8, 8, 8])
      break
    case 'collapse-panel':
      fill('expandAnimationTime', next.expandAnimTime)
      break
    case 'tab-box':
      fill('tabBackgroundCornerRadius', next.tabCornerRadius)
      fill('tabLeftGap', next.inputPadding)
      fill('tabRightGap', next.inputPadding)
      fill('autoSlideTimeGap', next.autoSlideGap)
      break
    case 'text-box':
      if (next.textOverflow === undefined && next.wordWrap === false) {
        next.textOverflow = 'ellipsis'
        changed = true
      }
      break
    case 'transfer-box':
      fill('inputVisible', next.searchable)
      fill('bodyBackground', next.inactiveColor)
      fill('transferButtonColor', next.focusBgColor)
      fill('bodyTextColor', next.textColor)
      fill('bodyFontSize', next.fontSize)
      break
    case 'carousel': {
      fill('paginationVisible', next.firstAndLastVisible)
      fill('navigationVisible', next.showLinkLine)
      fill('autoSlideTimeGap', next.autoSlideGap)
      fill('carouselItemBackground', next.inactiveColor)
      if (next.carouselItemBackground === '#1e293b') {
        next.carouselItemBackground = 'rgba(201,219,255,0.05)'
        changed = true
      }
      if (next.carouselHoverNavBg === 'rgba(84,204,255,0.66)') {
        next.carouselHoverNavBg =
          'linear-gradient(228deg, rgba(84,204,255,0.66) 0%, rgba(66,98,255,0.66) 100%)'
        changed = true
      }
      if (next.carouselActiveNavBg === 'rgb(84,204,255)') {
        next.carouselActiveNavBg = 'linear-gradient(228deg, rgb(84,204,255) 0%, rgb(66,98,255) 100%)'
        changed = true
      }
      fill('padding', 30)
      fill('loop', false)
      fill('freeMode', false)
      fill('draggable', true)
      fill('vertical', false)
      fill('fadeOut', false)
      fill('fadeOutMaskColor', 'rgba(255,255,255,0.5)')
      fill('unLoopOverRange', 0)
      fill('gap', 100)
      fill('effectType', 'slide')
      fill('effectScaleMin', 0.7)
      fill('effectEqualScale', false)
      fill('effectOffsetMax', 70)
      fill('effectRotateMax', 90)
      fill('carouselItemWidth', 400)
      fill('carouselItemHeight', 300)
      fill('carouselItemBackground', 'rgba(201,219,255,0.05)')
      fill('carouselItemBackImage', '')
      fill('carouselItemOpacity', 1)
      fill('carouselItemDraw', '')
      fill('labelVisible', true)
      fill('carouselLabelOffsetX', 0)
      fill('carouselLabelOffsetY', 0)
      fill('carouselItemStyles', [])
      fill('carouselItemLabelStyles', [])
      fill('paginationVisible', false)
      fill('paginationOffset', 15)
      fill('paginationIsIcon', true)
      fill('paginationIcon', '')
      fill('paginationIconWidth', 8)
      fill('paginationIconHeight', 8)
      fill('paginationIconGap', 15)
      fill('paginationIconCornerRadius', 6)
      fill('paginationIconColor', 'rgba(184,203,255,0.22)')
      const legacyFontSize = typeof next.paginationCurrentFontSize === 'number' ? next.paginationCurrentFontSize : 20
      fill('paginationCurrentFontSize', legacyFontSize)
      fill('paginationCurrentPageLabelFont', `${legacyFontSize}px sans-serif, Arial`)
      fill('paginationTotalPageLabelFont', `${legacyFontSize}px sans-serif, Arial`)
      fill('paginationSplitLabelFont', `${legacyFontSize}px sans-serif, Arial`)
      fill('paginationCurrentColor', 'rgb(0,186,255)')
      fill('paginationTotalColor', 'rgb(0,186,255)')
      fill('paginationSplitColor', 'rgb(0,186,255)')
      fill('navigationVisible', true)
      fill('navigationAutoHide', false)
      fill('navigationIconBackground', '')
      fill('navigationIconBackCornerRadius', 16)
      fill('navigationIconWidth', 32)
      fill('navigationIconHeight', 32)
      fill('navigationIconOffset', 5)
      fill('navigationDefaultIconWidth', 16)
      fill('navigationDefaultIconHeight', 16)
      fill('navigationDefaultIconColor', 'rgb(101,129,163)')
      fill('navigationPreIcon', '')
      fill('navigationNextIcon', '')
      fill('carouselHoverCursor', 'pointer')
      fill('carouselHoverNavBg', 'linear-gradient(228deg, rgba(84,204,255,0.66) 0%, rgba(66,98,255,0.66) 100%)')
      fill('carouselHoverNavPreIcon', '')
      fill('carouselHoverNavNextIcon', '')
      fill('carouselHoverNavColor', 'rgba(196,218,255,0.82)')
      fill('carouselActiveNavBg', 'linear-gradient(228deg, rgb(84,204,255) 0%, rgb(66,98,255) 100%)')
      fill('carouselActiveNavPreIcon', '')
      fill('carouselActiveNavNextIcon', '')
      fill('carouselActiveNavColor', 'rgb(255,255,255)')
      fill('carouselSelectPagOpacity', 1)
      fill('carouselSelectPagWidth', 12)
      fill('carouselSelectPagHeight', 12)
      fill('carouselSelectPagIcon', '')
      fill('carouselSelectPagColor', 'rgb(64,159,255)')
      fill('carouselDisabledCursor', 'not-allowed')
      fill('carouselDisabledNavBg', '')
      fill('carouselDisabledNavPreIcon', '')
      fill('carouselDisabledNavNextIcon', '')
      fill('carouselDisabledNavColor', 'rgb(84,85,99)')
      fill('autoSlide', false)
      fill('autoSlideTimeGap', 2000)
      fill('slideTime', 360)
      fill('toolTipEnabled', false)
      fill('toolTipFormatter', '')
      fill('getToolTipFormatter', '')
      fill('toolTipImage', '')
      fill('getToolTipSize', '')
      fill('getToolTipAttr', '')
      fill('carouselEventHandler', '')
      fill('items', ['page1', 'page2', 'page3'])
      fill('frameImages', [])
      break
    }
    case 'rotate-panel':
      fill('autoRotate', next.autoSlide)
      fill('selectFrontStayTime', next.autoSlideGap)
      fill('iconBackground', next.focusBgColor)
      fill('iconTextColor', next.focusTextColor)
      fill('iconFontSize', next.fontSize)
      break
    case 'top-menu': {
      const normalizedData = normalizeTopMenuData(next.topMenuData ?? next.items, createDefaultTopMenuData())
      if (JSON.stringify(normalizedData) !== JSON.stringify(next.topMenuData)) {
        next.topMenuData = normalizedData
        changed = true
      }
      const items = topMenuDataToFlatLabels(normalizedData)
      if (JSON.stringify(items) !== JSON.stringify(next.items)) {
        next.items = items
        changed = true
      }
      break
    }
    case 'side-menu': {
      const normalizedConfig = resolveSideMenuConfig(next)
      if (JSON.stringify(normalizedConfig) !== JSON.stringify(next.sideMenuConfig)) {
        next.sideMenuConfig = normalizedConfig
        changed = true
      }
      const normalizedData = normalizeSideMenuData(next.sideMenuData ?? next.items, createDefaultSideMenuData())
      if (JSON.stringify(normalizedData) !== JSON.stringify(next.sideMenuData)) {
        next.sideMenuData = normalizedData
        changed = true
      }
      const items = sideMenuDataToItems(normalizedData)
      if (JSON.stringify(items) !== JSON.stringify(next.items)) {
        next.items = items
        changed = true
      }
      break
    }
    case 'select': {
      const normalizedConfig = resolveSelectConfig(next)
      if (JSON.stringify(normalizedConfig) !== JSON.stringify(next.selectConfig)) {
        next.selectConfig = normalizedConfig
        changed = true
      }
      const normalizedData = normalizeSelectData(next.dropdownData ?? next.options, createDefaultSelectData())
      if (JSON.stringify(normalizedData) !== JSON.stringify(next.dropdownData)) {
        next.dropdownData = normalizedData
        changed = true
      }
      const options = selectDataToOptions(normalizedData)
      if (JSON.stringify(options) !== JSON.stringify(next.options)) {
        next.options = options
        changed = true
      }
      break
    }
    case 'button-group': {
      const normalizedConfig = resolveButtonGroupConfig(next)
      if (JSON.stringify(normalizedConfig) !== JSON.stringify(next.buttonGroupConfig)) {
        next.buttonGroupConfig = normalizedConfig
        changed = true
      }
      const normalizedData = normalizeButtonGroupData(next.buttonGroupData ?? next.options, createDefaultButtonGroupData())
      if (JSON.stringify(normalizedData) !== JSON.stringify(next.buttonGroupData)) {
        next.buttonGroupData = normalizedData
        changed = true
      }
      const options = buttonGroupDataToOptions(normalizedData)
      if (JSON.stringify(options) !== JSON.stringify(next.options)) {
        next.options = options
        changed = true
      }
      break
    }
    case 'category-nav': {
      const normalizedConfig = resolveCategoryConfig(next)
      if (JSON.stringify(normalizedConfig) !== JSON.stringify(next.categoryConfig)) {
        next.categoryConfig = normalizedConfig
        changed = true
      }
      const normalizedData = normalizeCategoryData(next.categoryData ?? next.items, createDefaultCategoryData())
      if (JSON.stringify(normalizedData) !== JSON.stringify(next.categoryData)) {
        next.categoryData = normalizedData
        changed = true
      }
      const items = categoryDataToItems(normalizedData)
      if (JSON.stringify(items) !== JSON.stringify(next.items)) {
        next.items = items
        changed = true
      }
      break
    }
    case 'timeline-box': {
      const rawItems = next.items ?? next.dataModel
      if (!Array.isArray(rawItems) || rawItems.length === 0) {
        next.items = DEFAULT_TIMELINE_ITEMS.map(serializeTimelineItem)
        changed = true
      }
      break
    }
    case 'flop':
      if (next.content === undefined && typeof next.text === 'string') {
        next.content = next.text
        changed = true
      }
      break
    case 'calendar-box': {
      fill('calendarLanguage', 'zh')
      fill('calendarHeadVisible', next.firstAndLastVisible)
      fill('headBackground', next.inactiveColor)
      fill('weekLabelColor', next.inactiveTextColor)
      fill('selectDateCellBackground', next.focusBgColor)
      fill('selectDateLabelColor', next.focusTextColor)
      fill('dateLabelColor', next.textColor)
      fill('dateLabelFontSize', next.fontSize)
      if (next.dates === undefined) {
        const ym = typeof next.calendarYearMonth === 'string' ? next.calendarYearMonth.match(/^(\d{4})[-/](\d{1,2})$/) : null
        const y = ym ? Number(ym[1]) : new Date().getFullYear()
        const m = ym ? Number(ym[2]) : new Date().getMonth() + 1
        const d = typeof next.calendarSelectedDay === 'number' ? next.calendarSelectedDay : new Date().getDate()
        next.dates = [`${y}-${String(m).padStart(2, '0')}-${String(Math.max(1, Math.min(31, d))).padStart(2, '0')}`]
        changed = true
      }
      break
    }
    case 'perspective-box':
      fill('editEnable', true)
      fill('editPointSize', 12)
      break
    case 'audio2d':
      if (typeof next.volume === 'number' && next.volume > 1) {
        next.volume = next.volume / 100
        changed = true
      }
      break
    default:
      break
  }
  if (!changed) return node
  return {
    ...node,
    ...(nodeUnitPatch !== undefined ? { unit: nodeUnitPatch } : {}),
    widgetConfig: next as Node2D['widgetConfig'],
  }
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
    if (n.type === 'checkbox-button') {
      const normalized = normalizeCheckboxButtonNodeConfig(n)
      if (normalized !== n) changed = true
      return normalized
    }
    if (n.type === 'slider' || n.type === 'range-slider' || n.type === 'multi-slider' || n.type === 'arc-slider' || n.type === 'arc-range-slider') {
      const wc = (n.widgetConfig ?? {}) as Record<string, any>
      const resolved = resolveSliderConfig(wc)
      const isLegacy = !wc.sliderConfig
      const needsMultiData = n.type === 'multi-slider' && !Array.isArray(wc.multiSliderData)
      if (isLegacy || needsMultiData || JSON.stringify(wc.sliderConfig) !== JSON.stringify(resolved)) {
        changed = true
        return {
          ...n,
          ...(isLegacy && n.minValue === undefined && n.maxValue === undefined ? { minValue: 0, maxValue: 100 } : {}),
          widgetConfig: {
            ...wc,
            sliderConfig: resolved as unknown as Record<string, unknown>,
            ...(needsMultiData ? { multiSliderData: resolveMultiSliderData(wc, n.value) as unknown as Record<string, unknown>[] } : {}),
          },
        }
      }
      return n
    }
    if (n.type === 'color-picker') {
      const wc = (n.widgetConfig ?? {}) as Record<string, any>
      const resolved = resolveColorPickerConfig(wc)
      const template = (['darkBlue', 'darkGreen', 'lightBlue', 'lightGreen'].includes(String(wc.dropdownTemplate ?? resolved.dropdownTemplate))
        ? String(wc.dropdownTemplate ?? resolved.dropdownTemplate)
        : 'darkBlue') as 'darkBlue' | 'darkGreen' | 'lightBlue' | 'lightGreen'
      const currentConfig = wc.colorPickerConfig
      const needsConfig = !currentConfig || JSON.stringify(currentConfig) !== JSON.stringify(resolved)
      const needsTemplate = wc.dropdownTemplate !== template
      if (needsConfig || needsTemplate) {
        changed = true
        return {
          ...n,
          widgetConfig: {
            ...wc,
            dropdownTemplate: template,
            colorPickerConfig: resolved as unknown as Record<string, unknown>,
          },
        }
      }
      return n
    }
    if (n.type === 'date-picker') {
      const wc = (n.widgetConfig ?? {}) as Record<string, any>
      const resolved = resolveDatePickerConfig(wc)
      const template = (['darkBlue', 'darkGreen', 'lightBlue', 'lightGreen'].includes(String(wc.dropdownTemplate ?? resolved.dropdownTemplate))
        ? String(wc.dropdownTemplate ?? resolved.dropdownTemplate)
        : 'darkBlue') as 'darkBlue' | 'darkGreen' | 'lightBlue' | 'lightGreen'
      const currentConfig = wc.datePickerConfig
      const needsConfig = !currentConfig || JSON.stringify(currentConfig) !== JSON.stringify(resolved)
      const needsTemplate = wc.dropdownTemplate !== template
      if (needsConfig || needsTemplate) {
        changed = true
        return {
          ...n,
          widgetConfig: {
            ...wc,
            dropdownTemplate: template,
            datePickerConfig: resolved as unknown as Record<string, unknown>,
          },
        }
      }
      return n
    }
    if (FUNCTION_WIDGET_TYPE_SET.has(n.type)) {
      let nextNode = n
      if (nextNode.fill === '#1e293b') {
        nextNode = { ...nextNode, fill: '#ffffff' }
        changed = true
      }
      if (nextNode.type === 'collapse-panel' && nextNode.fill === '#ffffff') {
        nextNode = { ...nextNode, fill: 'transparent' }
        changed = true
      }
      if (nextNode.type === 'border-box' && nextNode.fill === '#ffffff') {
        nextNode = { ...nextNode, fill: 'transparent' }
        changed = true
      }
      if (nextNode.type === 'carousel' && nextNode.fill === '#ffffff') {
        nextNode = { ...nextNode, fill: 'transparent' }
        changed = true
      }
      if (nextNode.type === 'flow-box' && nextNode.fill === '#ffffff') {
        nextNode = { ...nextNode, fill: 'rgba(181,208,255,0.15)' }
        changed = true
      }
      const normalizedConfig = normalizeFunctionWidgetConfig(nextNode)
      if (normalizedConfig !== nextNode) {
        nextNode = normalizedConfig
        changed = true
      }
      if (nextNode.type === 'image-card' && !nextNode.stretch) {
        const legacyFit = nextNode.widgetConfig?.objectFit
        nextNode = {
          ...nextNode,
          stretch: legacyFit === 'fill' ? 'fill' : 'uniform',
        }
        changed = true
      }
      if (
        nextNode.stroke === '#38bdf8' &&
        nextNode.strokeWidth === 2 &&
        nextNode.type !== 'compass'
      ) {
        nextNode = { ...nextNode, stroke: '#ffffff', strokeWidth: 0, cornerRadius: 0 }
        changed = true
      }
      return nextNode
    }
    if (
      ['rect', 'round-rect', 'circle', 'ellipse', 'star', 'pentagram', 'n-star', 'triangle', 'right-triangle', 'hexagon', 'pentagon', 'diamond', 'parallelogram', 'trapezoid', 'polygon', 'arc'].includes(n.type)
    ) {
      const patch: Partial<Node2D> = {}
      if (n.fill === '#1e293b') patch.fill = '#ffffff'
      if (n.stroke === '#38bdf8' && n.strokeWidth === 2) {
        patch.stroke = '#ffffff'
        patch.strokeWidth = 0
        patch.cornerRadius = 0
      }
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
const DEFAULT_BUSINESS_LAYER: SceneLayer = {
  id: 'layer-default',
  name: '默认业务层',
  visible: true,
  locked: false,
  selectable: true,
  movable: true,
  editable: true,
  color: '#38bdf8',
}

function normalizeSceneLayers(doc: SceneDocument): SceneDocument {
  const baseLayers = doc.layers && doc.layers.length > 0 ? doc.layers : [{ ...DEFAULT_BUSINESS_LAYER }]
  const layers = baseLayers.map((layer) => ({
    ...DEFAULT_BUSINESS_LAYER,
    ...layer,
    visible: layer.visible !== false,
    locked: Boolean(layer.locked),
    selectable: layer.selectable !== false,
    movable: layer.movable !== false,
    editable: layer.editable !== false,
  }))
  const defaultLayerId = layers[0]?.id ?? DEFAULT_BUSINESS_LAYER.id
  const normalizeNodes = <T extends { layerId?: string }>(nodes: T[]): T[] =>
    nodes.map((n) => (n.layerId ? n : { ...n, layerId: defaultLayerId }))
  const nodes2d = normalizeNodes(doc.nodes2d).map((node) =>
    node.type === 'image' &&
    (!node.fill || node.fill.trim().toLowerCase() === '#ffffff')
      ? { ...node, fill: 'transparent' }
      : node,
  )
  return {
    ...doc,
    ...(doc.mode === '2d'
      ? { canvas2d: { ...DEFAULT_CANVAS2D_CONFIG, ...(doc.canvas2d ?? {}) } }
      : {}),
    layers,
    nodes2d,
    nodes3d: normalizeNodes(doc.nodes3d),
  }
}

const previewSession = new Canvas2DPreviewSession()
let suppressValueChangeEmit = false
type DeletedIconNodeTemplate = {
  assetId: string
  type: Node2D['type']
  bindings?: Node2D['bindings']
}
let lastDeletedIconNodeTemplate: DeletedIconNodeTemplate | null = null

function resolveConnectionOrDatasetIds(state: StudioState, rawKey: string): string[] {
  const trimmed = (rawKey || '').trim()
  const connections = state.document.connections ?? []
  if (!trimmed) {
    const def = connections.find((c) => c.isDefault && c.datasetId)
    if (def?.datasetId) return [def.datasetId]
    if (connections.length === 1 && connections[0]?.datasetId) return [connections[0].datasetId]
    return []
  }
  const matched = connections
    .filter((c) => c.id === trimmed || c.name === trimmed || c.datasetId === trimmed)
    .map((c) => (c.datasetId || '').trim())
    .filter(Boolean)
  if (matched.length > 0) return Array.from(new Set(matched))
  const mappedId = state.knownDatasetNameMap[trimmed]
  return [mappedId || trimmed]
}

function nodeReferencesDataset(node: Node2D, datasetId: string): boolean {
  for (const b of node.bindings ?? []) {
    if (b.sourceType !== 'dataset' || !b.datasetConfig) continue
    if (b.datasetConfig.items.some((it) => it.datasetId === datasetId)) return true
  }
  if (node.chartData?.sourceMode === 'datasource' && node.chartData.bindingSlot?.datasetConfig) {
    if (node.chartData.bindingSlot.datasetConfig.items.some((it) => it.datasetId === datasetId)) {
      return true
    }
  }
  return false
}

function nodeHasAnyDatasetBinding(node: Node2D): boolean {
  for (const b of node.bindings ?? []) {
    if (b.sourceType === 'dataset' && (b.datasetConfig?.items?.length ?? 0) > 0) return true
  }
  if (
    node.chartData?.sourceMode === 'datasource' &&
    (node.chartData.bindingSlot?.datasetConfig?.items?.length ?? 0) > 0
  ) {
    return true
  }
  return false
}

function buildMergedPreviewDatasetData(state: StudioState): Record<string, unknown> {
  return {
    ...state.datasetRuntimeData,
    ...state.runtimeQueries,
    ...state.runtimeVariables,
    variables: state.runtimeVariables,
    queries: state.runtimeQueries,
  }
}

function resolveEffectivePreviewNode(node: Node2D, state: StudioState): Node2D {
  const bound = resolveNodes2DBindings([node], [], buildMergedPreviewDatasetData(state))[0] ?? node
  const optimistic = state.optimisticNodePatches[node.id]
  return optimistic ? { ...bound, ...optimistic } : bound
}

export function buildStudioRuntimeHost(
  get: () => StudioState,
  set: (partial: Partial<StudioState> | ((state: StudioState) => Partial<StudioState>)) => void,
): StudioRuntimeHost {
  return {
    getDocument: () => get().document,
    getStudioMode: () => get().studioMode,
    getSelectedIds: () => get().selectedIds,
    setSelectedIds: (ids) => get().setSelectedIds(ids),
    updateNode2D: (id, patch) => get().updateNode2D(id, patch),
    updateCanvas2D: (patch) => get().updateCanvas2D(patch as Partial<Canvas2DConfig>),
    updateLayer: (id, patch) => get().updateLayer(id, patch),
    replaceDocumentInCurrentMode: (doc) =>
      set({
        document: normalizeSceneLayers(doc),
        selectedId: null,
        selectedIds: [],
      }),
    setAnimationPlaying: (playing) => set({ animationPlaying: playing }),
    getAnimationPlaying: () => get().animationPlaying,
    showToast: (msg) => set({ toastMessage: msg }),
    getVariables: () => get().runtimeVariables,
    setVariableValue: (key, value) =>
      set((s) => ({
        runtimeVariables: { ...s.runtimeVariables, [key]: value },
      })),
    getQueriesCache: () => get().runtimeQueries,
    setQueryCacheValue: (key, value) =>
      set((s) => ({
        runtimeQueries: { ...s.runtimeQueries, [key]: value },
      })),
    openRuntimeDialog: (dialog) => set({ runtimeDialog: { ...dialog, open: true } }),
    closeRuntimeDialog: () => set({ runtimeDialog: null }),
    getRuntimePanels2D: () => get().runtimePanels2D,
    openRuntimePanel2D: (panel) => get().openRuntimePanel2D(panel),
    closeRuntimePanel2D: (panelId, autoCloseOnly) => get().closeRuntimePanel2D(panelId, autoCloseOnly),
    getDatasetRuntimeData: () => get().datasetRuntimeData,
    resolvePanelQueryData: async (queryOrDatasetKey) => {
      const key = queryOrDatasetKey.trim()
      if (!key) return null
      const state = get()
      const mappedIds = resolveConnectionOrDatasetIds(state, key)
      const dsId = mappedIds[0] || key
      if (state.datasetRuntimeData[dsId] !== undefined) {
        return extractQueryPayloadRecord(state.datasetRuntimeData[dsId])
      }
      if (state.runtimeQueries[key] !== undefined) {
        return extractQueryPayloadRecord(state.runtimeQueries[key])
      }
      if (/^(https?:\/\/|\/)/.test(key) && typeof fetch === 'function') {
        try {
          const urlObj = new URL(key, typeof window !== 'undefined' ? window.location.origin : 'http://localhost')
          const resp = await fetch(urlObj.toString())
          const json = (await resp.json()) as unknown
          const payload =
            json && typeof json === 'object' && 'data' in (json as Record<string, unknown>)
              ? (json as Record<string, unknown>).data
              : json
          set((s) => ({ runtimeQueries: { ...s.runtimeQueries, [key]: payload } }))
          return extractQueryPayloadRecord(payload)
        } catch {
          return null
        }
      }
      try {
        const res = await testDatasetById(dsId)
        if (res?.ok && res.data !== undefined) {
          get().setDatasetRuntimeEntry(dsId, res.data)
          return extractQueryPayloadRecord(res.data)
        }
      } catch {
        // ignore offline/test env errors
      }
      return null
    },
    requestConfirm: (title, message) => get().requestRuntimeConfirm(title, message),
    pushSceneHistory: (doc) =>
      set((s) => ({
        sceneHistoryStack: [...s.sceneHistoryStack.slice(-19), structuredClone(doc)],
      })),
    popSceneHistory: () => {
      const stack = get().sceneHistoryStack
      if (stack.length === 0) return undefined
      const last = stack[stack.length - 1]
      set({ sceneHistoryStack: stack.slice(0, -1) })
      return last
    },
    getResourceAssets: () => useResourceStore.getState().assets,
    getRuntimeNodeAnims: () => get().runtimeNodeAnims,
    controlRuntimeNodeAnimation: (opts) => get().controlRuntimeNodeAnimation(opts),
    controlRuntimeSeriesAnimation: (opts) => get().controlRuntimeSeriesAnimation(opts),
    connectDatasetStream: (connectionNameOrDatasetId) => {
      const ids = resolveConnectionOrDatasetIds(get(), connectionNameOrDatasetId)
      let ok = false
      for (const id of ids) {
        if (datasetStreamManager.connect(id)) ok = true
      }
      return ok
    },
    disconnectDatasetStream: (connectionNameOrDatasetId) => {
      const ids = resolveConnectionOrDatasetIds(get(), connectionNameOrDatasetId)
      let ok = false
      for (const id of ids) {
        if (datasetStreamManager.disconnect(id)) ok = true
      }
      return ok
    },
    sendConnectionMessage: async (connectionNameOrDatasetId, params) => {
      const ids = resolveConnectionOrDatasetIds(get(), connectionNameOrDatasetId)
      const targetId = ids[0] || connectionNameOrDatasetId.trim()
      if (!targetId) throw new Error('未找到可发送消息的连接')
      await datasetStreamManager.sendMessage(targetId, params)
    },
    controlGatewayDataset: async (datasetIdOrName, actions) => {
      const ids = resolveConnectionOrDatasetIds(get(), datasetIdOrName)
      const targetId = ids[0] || datasetIdOrName.trim()
      return datasetStreamManager.sendControl(targetId, actions)
    },
    rollbackNodeControlValue: (nodeId, eventObj) => {
      get().rollbackNodeControlValue(nodeId, eventObj)
    },
    schedulePreviewTimeout: (fn, delayMs) => {
      previewSession.registerTimeout(fn, delayMs)
    },
    resolveTargetScene: (sceneIdOrName) => {
      const trimmed = sceneIdOrName.trim()
      if (!trimmed) return undefined
      const { sceneDetails } = useSceneListStore.getState()
      for (const scene of Object.values(sceneDetails)) {
        if (scene.id === trimmed || scene.name === trimmed) return scene
      }
      return undefined
    },
    restartPreviewSession: () => {
      if (get().studioMode === 'preview') {
        previewSession.start(buildStudioRuntimeHost(get, set))
      }
    },
  }
}

function loadInitialDocument(): SceneDocument {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (raw) {
      const parsed = sceneDocumentSchema.safeParse(JSON.parse(raw))
      if (parsed.success) {
        const doc = normalizeSceneLayers(parsed.data)
        const normalizedNodes = normalizeLegacyDefaultNodeNames(doc.nodes2d)
        return normalizedNodes === doc.nodes2d ? doc : { ...doc, nodes2d: normalizedNodes }
      }
    }
  } catch {
    // fallback to default park demo
  }
  return normalizeSceneLayers(createParkDemoScene())
}

export const useStudioStore = create<StudioState>()(
  temporal(
    (set, get) => ({
      document: loadInitialDocument(),
      studioMode: 'edit',
      selectedId: null,
      selectedIds: [],
      placement3D: null,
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
      maskText: false,
      aloneShowIds: null,
      frozenOtherIds: null,
      lastSavedAt: null,
      runtimeVariables: {},
      runtimeQueries: {},
      runtimeDialog: null,
      runtimePanels2D: [],
      runtimeConfirm: null,
      sceneHistoryStack: [],
      activeLayerId: 'layer-default',
      previewingNodeAnim: null,
      runtimeNodeAnims: {},
      previewStartedAtMs: 0,
      datasetRuntimeData: {},
      optimisticNodePatches: {},
      knownDatasetNameMap: {},

      setDatasetRuntimeEntry: (datasetId, data) =>
        set((state) => {
          let nextOptimistic = state.optimisticNodePatches
          if (Object.keys(nextOptimistic).length > 0) {
            const copy = { ...nextOptimistic }
            let changed = false
            for (const n of state.document.nodes2d) {
              if (copy[n.id] && nodeReferencesDataset(n, datasetId)) {
                delete copy[n.id]
                changed = true
              }
            }
            if (changed) nextOptimistic = copy
          }
          return {
            datasetRuntimeData: { ...state.datasetRuntimeData, [datasetId]: data },
            optimisticNodePatches: nextOptimistic,
          }
        }),

      clearDatasetRuntimeData: () =>
        set({
          datasetRuntimeData: {},
          optimisticNodePatches: {},
        }),

      registerKnownDatasets: (items) =>
        set((state) => {
          const nextMap = { ...state.knownDatasetNameMap }
          let changed = false
          for (const it of items) {
            const id = (it.id || '').trim()
            const name = (it.name || '').trim()
            if (id && name && nextMap[name] !== id) {
              nextMap[name] = id
              changed = true
            }
          }
          return changed ? { knownDatasetNameMap: nextMap } : state
        }),

      rollbackNodeControlValue: (nodeId, eventObj) => {
        const state = get()
        const node = state.document.nodes2d.find((n) => n.id === nodeId)
        if (!node) return

        // 移除乐观覆盖态，让绑定组件立即回到上行真实投影值
        if (state.optimisticNodePatches[nodeId]) {
          const nextOpt = { ...state.optimisticNodePatches }
          delete nextOpt[nodeId]
          set({ optimisticNodePatches: nextOpt })
        }

        if (eventObj.oldValue === undefined) return
        const prop = String(eventObj.property ?? '')
        const oldVal = eventObj.oldValue
        const restorePatch: Partial<Node2D> = {}
        if (prop === 'checked' || node.type === 'switch' || node.type === 'toggle-button') {
          restorePatch.checked = Boolean(oldVal)
        } else if (prop === 'selectedOption' || node.type === 'select' || node.type === 'area-select') {
          restorePatch.selectedOption = String(oldVal ?? '')
        } else if (prop === 'text') {
          restorePatch.text = String(oldVal ?? '')
        } else if (prop === 'value') {
          const num = Number(oldVal)
          if (Number.isFinite(num)) restorePatch.value = num
        }

        if (Object.keys(restorePatch).length > 0) {
          suppressValueChangeEmit = true
          try {
            get().updateNode2D(nodeId, restorePatch)
          } finally {
            suppressValueChangeEmit = false
          }
        }
      },

      setPreviewingNodeAnim: (target) => {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        set({
          previewingNodeAnim: target
            ? { nodeId: target.nodeId, animId: target.animId, startedAtMs: now }
            : null,
        })
      },

      controlRuntimeNodeAnimation: ({
        nodeIdOrTag,
        animNameOrId,
        status,
        speed,
        seekToEnd,
        seriesId,
      }) => {
        const keyTrimmed = (nodeIdOrTag || '').trim()
        if (!keyTrimmed) return
        const state = get()
        const hitNode = state.document.nodes2d.find((n) => {
          if (n.id === keyTrimmed || n.name === keyTrimmed) return true
          const tag = (n.widgetConfig as Record<string, unknown> | undefined)?.tag
          return typeof tag === 'string' && tag.trim() === keyTrimmed
        })
        if (!hitNode) return
        const allAnims = collectNode2DAnimations(hitNode, useResourceStore.getState().assets, true)
        const nameKey = animNameOrId?.trim() ?? ''
        const matched = nameKey
          ? allAnims.filter((a) => a.id === nameKey || a.name.trim() === nameKey)
          : allAnims
        if (matched.length === 0) return

        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        const nextMap: Record<string, RuntimeNodeAnimPlayState> = { ...state.runtimeNodeAnims }

        for (const anim of matched) {
          const mapKey = makeRuntimeAnimKey(hitNode.id, anim.id)
          const existing = nextMap[mapKey]
          const autoRunningElapsed =
            !existing && anim.enabled !== false && anim.triggerMode === 'auto' && state.previewStartedAtMs > 0
              ? Math.max(0, now - state.previewStartedAtMs)
              : 0
          const currentElapsed = existing
            ? existing.status === 'playing'
              ? existing.accumulatedMs + Math.max(0, now - existing.startedAtMs) * existing.speed
              : existing.accumulatedMs
            : autoRunningElapsed

          if (status === 'play' || status === 'backward') {
            const isBackward = status === 'backward'
            const resumeFromPause = existing?.status === 'paused' && existing.backward === isBackward
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: 'playing',
              startedAtMs: now,
              accumulatedMs: resumeFromPause ? existing.accumulatedMs : 0,
              speed: existing?.speed ?? 1,
              backward: isBackward,
              seekToEnd: false,
              seriesId: seriesId ?? existing?.seriesId,
            }
          } else if (status === 'pause') {
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: 'paused',
              startedAtMs: now,
              accumulatedMs: currentElapsed,
              speed: existing?.speed ?? 1,
              backward: existing?.backward ?? false,
              seekToEnd: false,
              seriesId: seriesId ?? existing?.seriesId,
            }
          } else if (status === 'stop') {
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: 'stopped',
              startedAtMs: now,
              accumulatedMs: 0,
              speed: existing?.speed ?? 1,
              backward: existing?.backward ?? false,
              seekToEnd: Boolean(seekToEnd),
              seriesId: seriesId ?? existing?.seriesId,
            }
          } else if (status === 'speed') {
            const nextSpeed = Math.max(0.05, speed ?? 1)
            const wasPlaying = existing
              ? existing.status === 'playing'
              : anim.enabled !== false && anim.triggerMode === 'auto'
            nextMap[mapKey] = {
              nodeId: hitNode.id,
              animId: anim.id,
              animName: anim.name,
              status: wasPlaying ? 'playing' : existing?.status ?? 'stopped',
              startedAtMs: now,
              accumulatedMs: currentElapsed,
              speed: nextSpeed,
              backward: existing?.backward ?? false,
              seekToEnd: existing?.seekToEnd,
              seriesId: seriesId ?? existing?.seriesId,
            }
          }
        }

        set({ runtimeNodeAnims: nextMap })
      },

      controlRuntimeSeriesAnimation: ({ seriesId, status, speed, seekToEnd }) => {
        const sid = seriesId.trim()
        if (!sid) return
        const state = get()
        const entries = Object.values(state.runtimeNodeAnims).filter((st) => st.seriesId === sid)
        if (entries.length === 0) return
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        const nextMap: Record<string, RuntimeNodeAnimPlayState> = { ...state.runtimeNodeAnims }
        for (const existing of entries) {
          const mapKey = makeRuntimeAnimKey(existing.nodeId, existing.animId)
          const currentElapsed =
            existing.status === 'playing'
              ? existing.accumulatedMs + Math.max(0, now - existing.startedAtMs) * existing.speed
              : existing.accumulatedMs
          if (status === 'play' || status === 'backward') {
            const isBackward = status === 'backward'
            const resumeFromPause = existing.status === 'paused' && existing.backward === isBackward
            nextMap[mapKey] = {
              ...existing,
              status: 'playing',
              startedAtMs: now,
              accumulatedMs: resumeFromPause ? existing.accumulatedMs : 0,
              backward: isBackward,
              seekToEnd: false,
            }
          } else if (status === 'pause') {
            nextMap[mapKey] = {
              ...existing,
              status: 'paused',
              startedAtMs: now,
              accumulatedMs: currentElapsed,
            }
          } else if (status === 'stop') {
            nextMap[mapKey] = {
              ...existing,
              status: 'stopped',
              startedAtMs: now,
              accumulatedMs: 0,
              seekToEnd: Boolean(seekToEnd),
            }
          } else if (status === 'speed') {
            nextMap[mapKey] = {
              ...existing,
              startedAtMs: now,
              accumulatedMs: currentElapsed,
              speed: Math.max(0.05, speed ?? existing.speed),
            }
          }
        }
        set({ runtimeNodeAnims: nextMap })
      },

      setStudioMode: (studioMode) => {
        const prevMode = get().studioMode
        const host = buildStudioRuntimeHost(get, set)
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        if (studioMode !== 'preview') {
          const pendingConfirm = get().runtimeConfirm
          if (pendingConfirm) pendingConfirm.resolve(false)
        }
        if (prevMode === 'preview' && studioMode !== 'preview') {
          previewSession.stop(host, true)
          datasetStreamManager.stopSession()
        }
        set({
          studioMode,
          placement3D: null,
          selectedId: studioMode === 'preview' || prevMode === 'preview' ? null : get().selectedId,
          selectedIds: studioMode === 'preview' || prevMode === 'preview' ? [] : get().selectedIds,
          measureActive: false,
          previewingNodeAnim: null,
          runtimeNodeAnims: {},
          previewStartedAtMs: studioMode === 'preview' ? now : 0,
          ...(studioMode !== 'preview'
            ? {
                runtimeDialog: null,
                runtimePanels2D: [],
                runtimeConfirm: null,
                datasetRuntimeData: {},
                optimisticNodePatches: {},
              }
            : { runtimePanels2D: [] }),
        })
        if (prevMode !== 'preview' && studioMode === 'preview') {
          previewSession.start(host)
        }
      },

      setSceneMode: (mode) =>
        set((state) => ({
          selectedId: null,
          selectedIds: [],
          placement3D: null,
          roamActive: false,
          measureActive: false,
          document: { ...state.document, mode },
        })),

      setSelectedId: (id, multi = false) => {
        const prevState = get()
        const prevIds =
          prevState.selectedIds.length > 0
            ? prevState.selectedIds
            : prevState.selectedId
              ? [prevState.selectedId]
              : []
        set((state) => {
          const nextPreview =
            state.previewingNodeAnim && state.previewingNodeAnim.nodeId !== id
              ? { previewingNodeAnim: null }
              : {}
          if (!id) return { selectedId: null, selectedIds: [], previewingNodeAnim: null }
          if (!multi) return { selectedId: id, selectedIds: [id], ...nextPreview }
          const exists = state.selectedIds.includes(id)
          const nextIds = exists
            ? state.selectedIds.filter((x) => x !== id)
            : [...state.selectedIds, id]
          return {
            selectedIds: nextIds,
            selectedId: nextIds[nextIds.length - 1] ?? null,
            ...nextPreview,
          }
        })
        const afterState = get()
        if (afterState.studioMode === 'preview') {
          const nextIds =
            afterState.selectedIds.length > 0
              ? afterState.selectedIds
              : afterState.selectedId
                ? [afterState.selectedId]
                : []
          const prevSet = new Set(prevIds)
          const nextSet = new Set(nextIds)
          for (const removedId of prevIds) {
            if (!nextSet.has(removedId)) {
              get().triggerNodeEvents(removedId, 'removeSelect', {
                selected: false,
                selectedIds: nextIds,
              })
            }
          }
          for (const addedId of nextIds) {
            if (!prevSet.has(addedId)) {
              get().triggerNodeEvents(addedId, 'addSelect', {
                selected: true,
                selectedIds: nextIds,
              })
            }
          }
        }
      },

      setSelectedIds: (ids) => {
        const prevState = get()
        const prevIds =
          prevState.selectedIds.length > 0
            ? prevState.selectedIds
            : prevState.selectedId
              ? [prevState.selectedId]
              : []
        const cleanIds = Array.from(new Set(ids.filter(Boolean)))
        set({
          selectedIds: cleanIds,
          selectedId: cleanIds[cleanIds.length - 1] ?? null,
        })
        if (get().studioMode === 'preview') {
          const prevSet = new Set(prevIds)
          const nextSet = new Set(cleanIds)
          for (const removedId of prevIds) {
            if (!nextSet.has(removedId)) {
              get().triggerNodeEvents(removedId, 'removeSelect', {
                selected: false,
                selectedIds: cleanIds,
              })
            }
          }
          for (const addedId of cleanIds) {
            if (!prevSet.has(addedId)) {
              get().triggerNodeEvents(addedId, 'addSelect', {
                selected: true,
                selectedIds: cleanIds,
              })
            }
          }
        }
      },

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
          const resourceState = useResourceStore.getState()
          const isEditingIcon = Boolean(resourceState.editingAssetId)
          const editingIconState = isEditingIcon ? (resourceState.activeIconState ?? undefined) : undefined
          const targetLayerId = resolveActiveLayerId(document, get().activeLayerId)
          const clones: Node2D[] = sources.map((src) => ({
            ...structuredClone(src),
            id: idMap.get(src.id)!,
            name: src.parentId && idMap.has(src.parentId) ? src.name : `${src.name} (副本)`,
            x: src.x + dx,
            y: src.y + dy,
            parentId: src.parentId && idMap.has(src.parentId) ? idMap.get(src.parentId)! : null,
            layerId: targetLayerId,
            ...(isEditingIcon ? { state: editingIconState } : {}),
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

      setActiveLayerId: (id) =>
        set((state) => ({
          activeLayerId: resolveActiveLayerId(state.document, id || undefined),
        })),

      addLayer: (name, options) =>
        set((state) => {
          const layers = state.document.layers ?? [{ ...DEFAULT_BUSINESS_LAYER }]
          const colors = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f472b6']
          const next: SceneLayer = {
            id: `layer-${Date.now().toString(36)}`,
            name: name.trim() || `业务图层 ${layers.length + 1}`,
            visible: options?.visible ?? true,
            locked: options?.locked ?? false,
            selectable: options?.selectable ?? true,
            movable: options?.movable ?? true,
            editable: options?.editable ?? true,
            color: options?.color || colors[layers.length % colors.length]!,
          }
          return {
            document: { ...state.document, layers: [...layers, next] },
            activeLayerId: next.id,
          }
        }),

      updateLayer: (id, patch) =>
        set((state) => {
          const layers = state.document.layers ?? [{ ...DEFAULT_BUSINESS_LAYER }]
          return {
            document: {
              ...state.document,
              layers: layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
            },
          }
        }),

      deleteLayer: (id) =>
        set((state) => {
          const nextLayers = (state.document.layers ?? []).filter((l) => l.id !== id)
          const nextActiveLayerId =
            state.activeLayerId === id
              ? (nextLayers[0]?.id ?? 'layer-default')
              : resolveActiveLayerId({ ...state.document, layers: nextLayers }, state.activeLayerId)
          return {
            document: {
              ...state.document,
              layers: nextLayers,
              nodes3d: state.document.nodes3d.map((n) =>
                n.layerId === id ? { ...n, layerId: nextLayers[0]?.id } : n,
              ),
              nodes2d: state.document.nodes2d.map((n) =>
                n.layerId === id ? { ...n, layerId: nextLayers[0]?.id } : n,
              ),
            },
            activeLayerId: nextActiveLayerId,
          }
        }),

      addSceneConnection: (input) => {
        const existing = get().document.connections ?? []
        const connection: SceneConnection = {
          id: `conn-${Date.now().toString(36)}`,
          name: input?.name?.trim() || `连接 ${existing.length + 1}`,
          datasetId: input?.datasetId,
          manual: input?.manual ?? false,
          isDefault: input?.isDefault ?? false,
          onOpenHandlers: input?.onOpenHandlers ?? [],
          onMessageHandlers: input?.onMessageHandlers ?? [],
          onCloseHandlers: input?.onCloseHandlers ?? [],
        }
        set((state) => ({
          document: {
            ...state.document,
            connections: [...(state.document.connections ?? []), connection],
          },
        }))
        return connection
      },

      updateSceneConnection: (id, patch) =>
        set((state) => ({
          document: {
            ...state.document,
            connections: (state.document.connections ?? []).map((c) =>
              c.id === id ? { ...c, ...patch } : c,
            ),
          },
        })),

      deleteSceneConnection: (id) =>
        set((state) => ({
          document: {
            ...state.document,
            connections: (state.document.connections ?? []).filter((c) => c.id !== id),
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

      closeRuntimeDialog: () => set({ runtimeDialog: null }),

      openRuntimePanel2D: (panel) => {
        if (panel.panelAssetId) {
          const asset = useResourceStore.getState().assets.find((a) => a.id === panel.panelAssetId)
          if (!asset || asset.nodes2d.length === 0) {
            void useResourceStore.getState().loadAssetForDesign(panel.panelAssetId)
          }
        }
        const displacedNodes: RuntimePanel2DState[] = []
        set((state) => {
          const filtered = state.runtimePanels2D.filter((existing) => {
            if (existing.id === panel.id) return false
            if (panel.autoClose && existing.autoClose) {
              displacedNodes.push(existing)
              return false
            }
            return true
          })
          return { runtimePanels2D: [...filtered, panel] }
        })
        for (const old of displacedNodes) {
          if (old.managedNodeId) {
            get().updateNode2D(old.managedNodeId, {
              visible: old.nodeOriginalRect?.visible ?? false,
              ...(old.nodeOriginalRect ? { x: old.nodeOriginalRect.x, y: old.nodeOriginalRect.y } : {}),
            })
          }
        }
      },

      closeRuntimePanel2D: (panelId, autoCloseOnly = false) => {
        const toClose: RuntimePanel2DState[] = []
        set((state) => {
          const remaining = state.runtimePanels2D.filter((p) => {
            const matchId = !panelId || p.id === panelId || p.panelAssetId === panelId || p.managedNodeId === panelId
            const shouldClose = matchId && (!autoCloseOnly || p.autoClose)
            if (shouldClose) {
              toClose.push(p)
              return false
            }
            return true
          })
          return remaining.length === state.runtimePanels2D.length ? state : { runtimePanels2D: remaining }
        })
        for (const item of toClose) {
          if (item.managedNodeId) {
            get().updateNode2D(item.managedNodeId, {
              visible: item.nodeOriginalRect?.visible ?? false,
              ...(item.nodeOriginalRect ? { x: item.nodeOriginalRect.x, y: item.nodeOriginalRect.y } : {}),
            })
          }
        }
      },
      requestRuntimeConfirm: (title, message) => {
        const pending = get().runtimeConfirm
        if (pending) pending.resolve(false)
        return new Promise<boolean>((resolve) => {
          set({
            runtimeConfirm: {
              title: title.trim() || '二次确认',
              message: message.trim() || '确定执行该操作吗？',
              resolve,
            },
          })
        })
      },
      resolveRuntimeConfirm: (confirmed) => {
        const current = get().runtimeConfirm
        if (!current) return
        set({ runtimeConfirm: null })
        current.resolve(confirmed)
      },

      triggerCanvas2DEvent: (eventKey, eventData) => {
        if (get().studioMode !== 'preview') return
        const host = buildStudioRuntimeHost(get, set)
        executeCanvas2DSceneEvent(host, eventKey, eventData)
      },

      triggerDrawingEvent: (nodeId, eventData) => {
        const state = get()
        if (state.studioMode !== 'preview') return
        const node2d = state.document.nodes2d.find((n) => n.id === nodeId)
        if (!node2d) return
        runNodeComponentEvent(node2d, eventData)
      },

      triggerNodeEvents: (nodeId, trigger, eventData) => {
        const state = get()
        if (state.studioMode !== 'preview') return
        const is2D = state.document.mode === '2d'
        const node = is2D
          ? state.document.nodes2d.find((n) => n.id === nodeId)
          : state.document.nodes3d.find((n) => n.id === nodeId)
        if (!node) return

        const host = buildStudioRuntimeHost(get, set)
        const triggerCode = node.eventHandlers?.[trigger]
        const width = 'width' in node ? node.width : 0
        const height = 'height' in node ? node.height : 0
        const viewInfo = is2D
          ? createView2DProxy(host, node as Node2D)
          : { id: node.id, name: node.name, type: node.type, width, height }
        const dataArg = is2D ? createNode2DDataProxy(node as Node2D, host) : node
        const activeEvent: Record<string, unknown> = {
          ...(eventData ?? {}),
          trigger,
          kind:
            (eventData?.kind as string | undefined) ??
            (node.type === 'area-select' && !eventData?.type ? 'change' : trigger),
          type:
            (eventData?.type as string | undefined) ??
            (node.type === 'area-select' && !eventData?.kind ? 'change' : trigger),
          ...('selectedOption' in node && eventData?.selectedOption === undefined && eventData?.value === undefined
            ? { newValue: node.selectedOption, value: node.selectedOption }
            : {}),
        }

        if (triggerCode) {
          try {
            const handler = new Function(
              'event',
              'data',
              'view',
              'point',
              'width',
              'height',
              triggerCode,
            )
            handler(activeEvent, dataArg, viewInfo, undefined, width, height)
          } catch (err) {
            set({ toastMessage: `事件处理异常：${err instanceof Error ? err.message : String(err)}` })
          }
        }

        // 组件子事件或值变化时同步驱动统一组件事件（自动幂等去重，兼容所有组件存储键与 rt 注入）
        const DRAWING_SUB_TRIGGERS = new Set<NodeEventTrigger>([
          'valueChange',
          'init',
          'clickData',
          'doubleClickData',
          'clickCell',
          'clickHead',
          'clickButton',
          'enterData',
          'leaveData',
          'selectionChange',
          'scrollToTop',
          'scrollToBottom',
          'expand',
          'collapse',
        ])
        if (
          is2D &&
          (DRAWING_SUB_TRIGGERS.has(trigger) ||
            node.type === 'area-select' ||
            node.type === 'v-box' ||
            node.type === 'h-box' ||
            node.type === 'flow-box' ||
            node.type === 'collapse-panel')
        ) {
          runNodeComponentEvent(node as Node2D, activeEvent)
        }

        // 执行 2D 节点「交互 → 数据交互（16 种事件）」动作队列 & 画布全局「节点事件」
        if (is2D) {
          executeCanvas2DNodeTrigger(host, node as Node2D, trigger, activeEvent)
        }

        // 兼容 3D 与图标设计器旧版 node.events
        const matched = (node.events ?? []).filter(
          (e) => e.trigger === trigger || (trigger === 'mouseenter' && e.trigger === 'hover'),
        )
        if (matched.length === 0) return
        const rt = is2D ? createScadaRuntime(host) : null
        for (const ev of matched) {
          if (ev.dbCheck) {
            const title = ev.title?.trim() || '二次确认'
            const message = ev.message?.trim() || '确定执行该操作吗？'
            if (!window.confirm(`${title}\n\n${message}`)) continue
          }
          if (ev.action === 'alert') {
            set({ toastMessage: ev.value || `触发事件：${node.name}` })
          } else if (ev.action === 'openDialog') {
            set({ toastMessage: `弹窗：${ev.value || node.name || '信息详情'}` })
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
            const nextStatus =
              ev.value === 'pause' || ev.value === 'stop' ? ev.value : 'play'
            get().controlRuntimeNodeAnimation({
              nodeIdOrTag: ev.targetId || nodeId,
              animNameOrId: ev.animationName,
              status: nextStatus,
            })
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
              fn(rt, viewInfo, dataArg, activeEvent)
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
      toggleRoam: () => set((state) => ({ roamActive: !state.roamActive, placement3D: null })),
      toggleMeasure: () =>
        set((state) => ({
          measureActive: !state.measureActive,
          placement3D: null,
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
          document: normalizeSceneLayers(next),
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
        set({ document: normalizeSceneLayers(parsed.data), selectedId: null })
        return { ok: true }
      },

      replaceDocument: (document) =>
        set({
          document: (() => {
            const layered = normalizeSceneLayers(document)
            const normalizedNodes = normalizeLegacyDefaultNodeNames(layered.nodes2d)
            return normalizedNodes === layered.nodes2d ? layered : { ...layered, nodes2d: normalizedNodes }
          })(),
          selectedId: null,
          selectedIds: [],
          placement3D: null,
          studioMode: 'edit',
          roamActive: false,
          measureActive: false,
          measurePoints: [],
          activeBookmark: null,
        }),

      instantiateResourceAsset: (asset, pos) => {
        const stamp = Date.now().toString(36)
        if (asset.canvasMode === '2d') {
          const width = Math.max(1, asset.width || 160)
          const height = Math.max(1, asset.height || 120)
          const anchorX = asset.iconCanvas?.anchorX ?? 0.5
          const anchorY = asset.iconCanvas?.anchorY ?? 0.5
          const x = pos
            ? Math.round(pos.x - width / 2 + width * anchorX)
            : Math.round(80 + width * anchorX)
          const y = pos
            ? Math.round(pos.y - height / 2 + height * anchorY)
            : Math.round(80 + height * anchorY)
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
            anchorX,
            anchorY,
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
            layerId: resolveActiveLayerId(get().document, get().activeLayerId),
            state: getDefaultResourceStateValue(asset),
            customProperties: asset.dataBindings.length > 0 ? structuredClone(asset.dataBindings) : undefined,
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
        const node = createPrimitive3DNode(type, lightKind, get().document.nodes3d.length)
        set((state) => ({
          selectedId: node.id,
          selectedIds: [node.id],
          document: { ...state.document, mode: '3d', nodes3d: [...state.document.nodes3d, node] },
        }))
      },

      beginPlace3D: (spec) => {
        const id = makePlacementNodeId(spec.kind === 'device' ? 'dev3d' : spec.type)
        const request: Placement3DRequest =
          spec.kind === 'device'
            ? { kind: 'device', id, deviceKind: spec.deviceKind, label: spec.label }
            : { kind: 'primitive', id, type: spec.type, lightKind: spec.lightKind }
        set({
          placement3D: request,
          studioMode: 'edit',
          selectedId: null,
          selectedIds: [],
          measureActive: false,
          measurePoints: [],
          roamActive: false,
        })
      },

      cancelPlace3D: () => set({ placement3D: null }),

      addPlacedNode3D: (node) =>
        set((state) => ({
          placement3D: null,
          selectedId: node.id,
          selectedIds: [node.id],
          document: { ...state.document, mode: '3d', nodes3d: [...state.document.nodes3d, node] },
        })),

      addNode3D: (node) =>
        set((state) => ({
          selectedId: node.id,
          selectedIds: [node.id],
          document: { ...state.document, mode: '3d', nodes3d: [...state.document.nodes3d, node] },
        })),

      addDevice3D: (kind, label) => {
        const node = createDevice3DNode(kind, label, get().document.nodes3d.length)
        set((state) => ({
          selectedId: node.id,
          selectedIds: [node.id],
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
        if (getWidgetDef(type)?.interactiveDraw) {
          set({ drawing2DType: type })
          return
        }
        const id = `n2d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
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
          state: getEditingIconState(),
          layerId: resolveActiveLayerId(get().document, get().activeLayerId),
          parentId: null,
          visible: true,
          locked: false,
          x: 100 + (count % 6) * 45,
          y: 90 + (count % 5) * 45,
          width:
            type === 'multi-select' || type === 'tpl-select'
              ? 300
            : type === 'button-group'
              ? 300
              : type === 'side-menu'
              ? 300
              : type === 'carousel'
                ? 500
              : type === 'transfer-box'
                ? 560
                : type === 'rotate-panel'
                  ? 400
                  : type === 'border-box'
                    ? 500
                    : type === 'panel-header'
                ? 680
                : type === 'top-menu'
                ? 300
                : type === 'category-nav'
                ? 400
                : type === 'input' || type === 'input-number' || type === 'input-password'
                  ? 300
                : type === 'slider' || type === 'range-slider' || type === 'multi-slider'
                  ? 270
                : type === 'arc-slider' || type === 'arc-range-slider'
                  ? 200
                : type === 'data-list' || type === 'data-tree' || type === 'tree-table' || type === 'icon-group'
                  ? 300
                : type === 'table'
                  ? 400
                : type === 'pagination'
                  ? 520
                : type === 'panel-split' || type === 'iframe2d' || type === 'video2d' || type === 'video-wall2d'
                  ? 360
                  : type === 'calendar-box'
                    ? 918
                    : type === 'flop'
                      ? 84
                    : type === 'perspective-box'
                      ? 100
                  : type === 'form-input'
                    ? 300
                  : type === 'form-box'
                    ? 100
                  : type === 'border-flow' || type === 'zone-area' || isLargeBox
                    ? 300
                    : type === 'legend' || type === 'anim-marquee'
                      ? 260
                      : type === 'search-box' || type === 'roam-panel' || type === 'weather-ctrl'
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
                                : type === 'chart-tree'
                                  ? 300
                                : type === 'chart-area' || type === 'chart-stacked-area' || type === 'chart-bar' || type === 'chart-stacked-column' || type === 'chart-hbar' || type === 'chart-stacked-hbar' || type === 'chart-percent-hbar' || type === 'chart-histogram' || type === 'chart-candlestick' || type === 'chart-boxplot' || type === 'chart-butterfly'
                                  ? 380
                                : type === 'chart-sankey'
                                  ? 300
                                : type === 'chart-dot' || type === 'chart-bubble'
                                  ? 340
                                : type === 'chart-treemap'
                                  ? 200
                                : type === 'chart-sunburst'
                                  ? 340
                                : type === 'chart-circle-pack'
                                  ? 300
                                : type === 'chart-rank'
                                  ? 200
                                : type === 'chart-pie' || type === 'chart-pie3d' || type === 'chart-rose' || type === 'chart-radar'
                                  ? 300
                                : type === 'chart-ring'
                                  ? 200
                                : type === 'chart-wordcloud'
                                  ? 200
                                : type === 'chart-funnel'
                                  ? 200
                                : type === 'chart-chord'
                                  ? 300
                                : type === 'chart-axis'
                                  ? 500
                                : isChart
                                  ? 340
                                  : type === 'progress'
                                    ? 200
                                    : type === 'panel'
                                        ? 320
                                        : type === 'liquid'
                                          ? 100
                                        : type === 'gauge'
                                          ? 200
                                          : isWidget
                                            ? 156
                                        : type === 'textarea'
                                          ? 300
                                        : type === 'checkbox-button'
                                          ? 300
                                        : isInputLike
                                          ? 210
                                          : type === 'audio2d'
                                            ? 300
                                          : type === 'rate'
                                            ? 164
                                            : type === 'symbol'
                                              ? 112
                                              : 150,
          height:
            type === 'multi-select'
              ? 84
            : type === 'tpl-select'
              ? 42
            : type === 'button-group'
              ? 42
              : type === 'side-menu'
              ? 320
              : type === 'carousel'
                ? 350
              : type === 'transfer-box'
                ? 240
                : type === 'rotate-panel'
                  ? 250
                  : type === 'border-box'
                    ? 500
                    : type === 'panel-header'
                ? 56
                : type === 'pagination'
                ? 50
                : type === 'data-list' || type === 'data-tree' || type === 'table' || type === 'tree-table'
                  ? 320
                : type === 'icon-group'
                  ? 300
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
                    : type === 'collapse-panel'
                      ? 346
                      : type === 'perspective-box'
                        ? 100
                      : type === 'timeline-box'
                        ? 80
                      : type === 'calendar-box'
                        ? 738
                      : type === 'form-input'
                        ? 42
                      : type === 'form-box'
                        ? 108
                      : type === 'panel-split' || type === 'border-flow' || type === 'iframe2d' || type === 'video2d' || type === 'zone-area' || isLargeBox
                        ? 200
                      : isAnim
                        ? 150
                        : type === 'flop'
                          ? 114
                          : type === 'count-card' || type === 'datetime-clock'
                            ? 76
                            : type === 'chart-radar'
                              ? 300
                              : type === 'chart-tree'
                              ? 300
                              : type === 'chart-line' || type === 'chart-area' || type === 'chart-stacked-area' || type === 'chart-bar' || type === 'chart-stacked-column' || type === 'chart-hbar' || type === 'chart-stacked-hbar' || type === 'chart-percent-hbar' || type === 'chart-histogram' || type === 'chart-candlestick' || type === 'chart-boxplot' || type === 'chart-butterfly'
                              ? 240
                            : type === 'chart-sankey'
                              ? 200
                              : type === 'chart-dot' || type === 'chart-bubble'
                              ? 220
                              : type === 'chart-treemap'
                              ? 200
                              : type === 'chart-sunburst'
                              ? 220
                              : type === 'chart-circle-pack'
                              ? 300
                              : type === 'chart-rank'
                              ? 200
                            : type === 'chart-pie' || type === 'chart-ring' || type === 'chart-pie3d' || type === 'chart-rose' || type === 'chart-wordcloud' || type === 'chart-funnel'
                              ? 200
                            : type === 'chart-chord'
                              ? 300
                            : type === 'chart-axis'
                              ? 500
                            : isChart
                              ? 220
                              : type === 'textarea'
                                ? 130
                                : type === 'panel'
                                  ? 220
                                  : type === 'liquid'
                                    ? 100
                                  : type === 'gauge'
                                    ? 200
                                    : isWidget
                                      ? 156
                                      : type === 'symbol'
                                        ? 108
                                        : type === 'audio2d'
                                          ? 54
                                        : type === 'category-nav'
                                          ? 200
                                        : type === 'top-menu'
                                          ? 26
                                        : type === 'input' || type === 'input-number' || type === 'input-password'
                                          ? 42
                                        : type === 'checkbox-button'
                                          ? 42
                                        : isInputLike || type === 'arrow' || type === 'double-arrow' || type === 'dash-line' || type === 'rate' || type === 'legend' || type === 'search-box'
                                          ? 40
                                          : type === 'progress'
                                            ? 100
                                            : type === 'slider' || type === 'range-slider' || type === 'multi-slider'
                                              ? 50
                                            : type === 'arc-slider' || type === 'arc-range-slider'
                                              ? 200
                                              : 84,
          rotation: 0,
          fill:
            type === 'video-wall2d'
              ? '#020617'
              : type === 'liquid'
                ? DEFAULT_LIQUID_BACKGROUND
              : type === 'image'
                ? 'transparent'
              : type === 'icon-group' || type === 'form-box' || type === 'form-input'
                ? 'transparent'
                : isChart || type === 'progress' || type === 'ring-progress' || type === 'gauge' || type === 'slider' || type === 'range-slider' || type === 'multi-slider' || type === 'arc-slider' || type === 'arc-range-slider'
                ? 'transparent'
                : '#1e293b',
          stroke:
            isChart ||
            isAnim ||
            type === 'color-picker' ||
            type === 'gauge' ||
            type === 'progress' ||
            type === 'ring-progress' ||
            type === 'liquid' ||
            type === 'arc-slider' ||
            type === 'arc-range-slider' ||
            type === 'slider' ||
            type === 'range-slider' ||
            type === 'multi-slider' ||
            type === 'rate' ||
            type === 'symbol' ||
            type === 'icon-svg'
              ? '#38bdf8'
              : '#ffffff',
          strokeWidth: 0,
          opacity: 1,
          cornerRadius: 0,
          text:
            type === 'toggle-button'
              ? 'OFF'
              : type === 'switch'
                ? 'Option'
                : type === 'search-box' || type === 'area-select' || type === 'input' || type === 'input-password' || type === 'textarea' || type === 'multi-select' || type === 'tpl-select' || type === 'video2d' || type === 'video-wall2d' || type === 'image-card'
                  ? ''
                  : type === 'text'
                ? '双击编辑文本'
                : type === 'date-picker'
                ? '2026-11-28'
                : isChart || type === 'progress' || type === 'ring-progress' || type === 'liquid' || type === 'gauge'
                  ? ''
                  : label,
          chartShowLegend: isChart ? true : undefined,
          fontSize: type === 'switch' ? 12 : 14,
          sides: 6,
          value: type === 'pagination' ? 1 : type === 'multi-slider' ? 2 : type === 'flop' || type === 'input-number' || type === 'slider' || type === 'range-slider' || type === 'arc-slider' || type === 'arc-range-slider' ? 0 : type === 'liquid' ? 50 : type === 'progress' ? 80 : type === 'gauge' ? 30 : 72,
          ...(type === 'chart-pie' || type === 'chart-pie3d' ? { chartData: { sourceMode: 'static' as const, pieItems: [1, 2, 3, 4, 5].map((n) => ({ name: String(n), value: 1 })) } } : {}),
          ...(type === 'chart-ring' ? { chartData: { sourceMode: 'static' as const, pieItems: RING_DEFAULT_ITEMS.map((item) => ({ ...item })) } } : {}),
          ...(type === 'chart-radar' ? { chartData: { sourceMode: 'static' as const, radarItems: RADAR_DEFAULT_SERIES.map((item) => ({ ...item, item: [...item.item], value: [...item.value] })) } } : {}),
          ...(type === 'chart-tree' ? { chartData: { sourceMode: 'static' as const, treeItems: JSON.parse(JSON.stringify(TIDY_TREE_DEFAULT_ITEMS)) } } : {}),
          ...(type === 'chart-line' ? { chartData: { sourceMode: 'static' as const, categories: [...LINE_CHART_DEFAULT_CATEGORIES], series: LINE_CHART_DEFAULT_SERIES.map((s) => ({ name: s.name, displayName: s.displayName, type: 'line', data: [...s.data] })) } } : {}),
          ...(type === 'chart-area' ? { chartData: { sourceMode: 'static' as const, categories: [...AREA_CHART_DEFAULT_CATEGORIES], series: AREA_CHART_DEFAULT_SERIES.map((s) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-stacked-area' ? { chartData: { sourceMode: 'static' as const, categories: [...STACKED_AREA_CHART_DEFAULT_CATEGORIES], series: STACKED_AREA_CHART_DEFAULT_SERIES.map((s) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-bar' ? { chartData: { sourceMode: 'static' as const, categories: [...BAR_CHART_DEFAULT_CATEGORIES], series: BAR_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-stacked-column' ? { chartData: { sourceMode: 'static' as const, categories: [...STACKED_COLUMN_CHART_DEFAULT_CATEGORIES], series: STACKED_COLUMN_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-hbar' ? { chartData: { sourceMode: 'static' as const, categories: [...HBAR_CHART_DEFAULT_CATEGORIES], series: HBAR_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-stacked-hbar' ? { chartData: { sourceMode: 'static' as const, categories: [...STACKED_HBAR_CHART_DEFAULT_CATEGORIES], series: STACKED_HBAR_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-percent-hbar' ? { chartData: { sourceMode: 'static' as const, categories: [...PERCENT_HBAR_CHART_DEFAULT_CATEGORIES], series: PERCENT_HBAR_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-histogram' ? { chartData: { sourceMode: 'static' as const, categories: [...HISTOGRAM_CHART_DEFAULT_CATEGORIES], series: HISTOGRAM_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-candlestick' ? { chartData: { sourceMode: 'static' as const, categories: [...CANDLESTICK_CHART_DEFAULT_CATEGORIES], series: CANDLESTICK_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-boxplot' ? { chartData: { sourceMode: 'static' as const, categories: [...BOXPLOT_CHART_DEFAULT_CATEGORIES], series: BOXPLOT_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-butterfly' ? { chartData: { sourceMode: 'static' as const, categories: [...BUTTERFLY_CHART_DEFAULT_CATEGORIES], series: BUTTERFLY_CHART_DEFAULT_SERIES.map((s: any) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-rank' ? { chartData: { sourceMode: 'static' as const, rankItems: JSON.parse(JSON.stringify(RANK_CHART_DEFAULT_ITEMS)) } } : {}),
          ...(type === 'chart-sankey' ? { chartData: { sourceMode: 'static' as const, sankeyNodes: JSON.parse(JSON.stringify(SANKEY_CHART_DEFAULT_NODES)) } } : {}),
          ...(type === 'chart-dot' ? { chartData: { sourceMode: 'static' as const, categories: [...DOT_CHART_DEFAULT_CATEGORIES], series: DOT_CHART_DEFAULT_SERIES.map((s) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-bubble' ? { chartData: { sourceMode: 'static' as const, categories: [...BUBBLE_CHART_DEFAULT_CATEGORIES], series: BUBBLE_CHART_DEFAULT_SERIES.map((s) => JSON.parse(JSON.stringify(s))) } } : {}),
          ...(type === 'chart-rose' ? { chartData: { sourceMode: 'static' as const, pieItems: ROSE_DEFAULT_ITEMS.map((item) => ({ ...item })) } } : {}),
          ...(type === 'chart-treemap' ? { chartData: { sourceMode: 'static' as const, treeMapItems: JSON.parse(JSON.stringify(TREE_MAP_DEFAULT_ITEMS)) } } : {}),
          ...(type === 'chart-sunburst' ? { chartData: { sourceMode: 'static' as const, sunburstItems: JSON.parse(JSON.stringify(SUNBURST_DEFAULT_ITEMS)) } } : {}),
          ...(type === 'chart-wordcloud' ? { chartData: { sourceMode: 'static' as const, wordCloudItems: JSON.parse(JSON.stringify(WORD_CLOUD_DEFAULT_ITEMS)) } } : {}),
          ...(type === 'chart-funnel' ? { chartData: { sourceMode: 'static' as const, funnelItems: JSON.parse(JSON.stringify(FUNNEL_DEFAULT_ITEMS)) } } : {}),
          ...(type === 'chart-chord' ? { chartData: { sourceMode: 'static' as const, chordNodes: JSON.parse(JSON.stringify(CHORD_DEFAULT_NODES)) } } : {}),
          ...(type === 'chart-circle-pack' ? { chartData: { sourceMode: 'static' as const, circlePackItems: JSON.parse(JSON.stringify(CIRCLE_PACK_DEFAULT_ITEMS)) } } : {}),
          ...(type === 'liquid' ? { minValue: 0, maxValue: 100 } : type === 'progress' ? { maxValue: 100 } : type === 'gauge' ? { minValue: 0, maxValue: 100 } : type === 'slider' || type === 'range-slider' || type === 'multi-slider' || type === 'arc-slider' || type === 'arc-range-slider' ? { minValue: -10, maxValue: 10 } : {}),
          checked: type === 'switch' ? false : true,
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
          ...(FUNCTION_WIDGET_TYPE_SET.has(type) ? { fill: '#ffffff' } : {}),
          ...(type === 'rotate-panel' ? { fill: 'transparent', strokeWidth: 0 } : {}),
          ...(type === 'top-menu' ? { fill: 'transparent', strokeWidth: 0, fontFamily: 'Arial', fontWeight: 'normal' as const, fontStyle: 'normal' as const } : {}),
          ...(type === 'calendar-box' ? { fill: 'transparent', strokeWidth: 0 } : {}),
          ...(type === 'timeline-box' ? { fill: 'transparent', strokeWidth: 0 } : {}),
          ...(type === 'flop' ? { fill: 'transparent', strokeWidth: 0 } : {}),
          ...(type === 'perspective-box' ? { fill: 'transparent', strokeWidth: 0 } : {}),
          ...(type === 'text-box'
            ? {
                textColor: '#303133',
                fontFamily: 'Arial',
                fontWeight: 'normal' as const,
                fontStyle: 'normal' as const,
                textAlign: 'left' as const,
                verticalAlign: 'top' as const,
              }
            : {}),
          ...(type === 'h-box' || type === 'v-box'
            ? {
                fill: 'rgb(237,248,255)',
                stroke: 'rgb(99,134,230)',
                strokeWidth: 1,
                cornerRadius: 4,
              }
            : {}),
          ...(type === 'zone-area' ? { fill: '#e6f5ff', stroke: 'rgba(255,255,255,0)', strokeWidth: 2 } : {}),
          ...(type === 'hotspot' ? { fill: '#f56c6c', stroke: 'rgba(245,108,108,0.5)', strokeWidth: 1 } : {}),
          ...(type === 'fixed-area' ? { fill: '#e6f5ff', stroke: '#e4e7ed', strokeWidth: 1 } : {}),
          ...(type === 'heatmap2d' ? { minValue: 0, maxValue: 30 } : {}),
          ...(type === 'count-card' ? { fill: 'transparent' } : {}),
          ...(type === 'collapse-panel' ? { fill: 'transparent' } : {}),
          ...(type === 'flow-box' ? { fill: 'rgba(181,208,255,0.15)' } : {}),
          ...(type === 'border-box' ? { fill: 'transparent' } : {}),
          ...(type === 'category-nav'
            ? {
                fill: 'transparent',
                stroke: '#ffffff',
                strokeWidth: 0,
                cornerRadius: 0,
              }
            : {}),
          ...(type === 'side-menu'
            ? {
                fill: 'transparent',
                stroke: '#ffffff',
                strokeWidth: 0,
                cornerRadius: 0,
              }
            : {}),
          ...(type === 'carousel'
            ? {
                fill: 'transparent',
                textColor: 'rgb(115,255,253)',
                fontSize: 30,
                fontFamily: 'sans-serif, Arial',
              }
            : {}),
          ...(type === 'button' ? { fill: '#0284c7', textColor: '#ffffff' } : {}),
          ...(type === 'image-card' ? { stretch: 'uniform' as const } : {}),
          ...(type === 'audio2d' ? { stroke: '#ffffff', strokeWidth: 0 } : {}),
          ...(type === 'input'
            ? {
                fill: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
                stroke: 'rgba(91,181,249,0.2)',
                strokeWidth: 1,
                cornerRadius: 3,
                textColor: 'rgb(255,255,255)',
                fontFamily: 'arial, sans-serif',
                fontWeight: 'normal' as const,
                fontStyle: 'normal' as const,
                textAlign: 'left' as const,
                fontSize: 14,
              }
            : {}),
          ...(type === 'input-number'
            ? {
                fill: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
                stroke: 'rgba(91,181,249,0.2)',
                strokeWidth: 1,
                cornerRadius: 3,
                textColor: 'rgb(255,255,255)',
                fontFamily: 'arial, sans-serif',
                fontWeight: 'normal' as const,
                fontStyle: 'normal' as const,
                textAlign: 'left' as const,
                fontSize: 14,
              }
            : {}),
          ...(type === 'input-password'
            ? {
                fill: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
                stroke: 'rgba(91,181,249,0.2)',
                strokeWidth: 1,
                cornerRadius: 3,
                textColor: 'rgb(255,255,255)',
                fontFamily: 'arial, sans-serif',
                fontWeight: 'normal' as const,
                fontStyle: 'normal' as const,
                textAlign: 'left' as const,
                fontSize: 14,
              }
            : {}),
          ...(type === 'textarea'
            ? {
                fill: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
                stroke: 'rgba(91,181,249,0.2)',
                strokeWidth: 1,
                cornerRadius: 3,
                textColor: 'rgb(255,255,255)',
                fontFamily: 'arial, sans-serif',
                fontWeight: 'normal' as const,
                fontStyle: 'normal' as const,
                textAlign: 'left' as const,
                fontSize: 14,
              }
            : {}),
          ...(type === 'multi-select'
            ? {
                fill: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
                stroke: 'rgba(91,181,249,0.2)',
                strokeWidth: 1,
                cornerRadius: 3,
                textColor: 'rgb(255,255,255)',
                fontFamily: 'arial, sans-serif',
                fontWeight: 'normal' as const,
                fontStyle: 'normal' as const,
                textAlign: 'left' as const,
                fontSize: 14,
              }
            : {}),
          ...(type === 'tpl-select' || type === 'tpl-multi-select'
            ? {
                fill: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
                stroke: 'rgba(91,181,249,0.2)',
                strokeWidth: 1,
                cornerRadius: 3,
                textColor: 'rgb(255,255,255)',
                fontFamily: 'arial, sans-serif',
                fontWeight: 'normal' as const,
                fontStyle: 'normal' as const,
                textAlign: 'left' as const,
                fontSize: 14,
              }
            : {}),
          ...(type === 'line' || type === 'dash-line' ? { stroke: '#38bdf8', strokeWidth: 2 } : {}),
          ...(type === 'dash-line'
            ? { dashEnabled: true, dashPattern: 'dashed' as const, dashWidth: 2, dashColor: '#38bdf8', dashOffset: 0 }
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
                stroke: '#ffffff',
                strokeWidth: 0,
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
                ...(type === 'round-rect' ? { cornerRadius: 16 } : {}),
                ...(type === 'arc' ? { arcCircle: true, closePath: true, startAngle: 180, endAngle: 360 } : {}),
              }
            : {}),
          symbolId: type === 'symbol' ? (symbolId ?? 'pump') : undefined,
          options:
            type === 'multi-select'
              ? DEFAULT_MULTI_SELECT_OPTIONS.map((o) => o.label)
              : type === 'tpl-multi-select'
                ? DEFAULT_TEMPLATE_MULTI_SELECT_OPTIONS.map((o) => o.label)
              : type === 'tpl-select'
                ? DEFAULT_TEMPLATE_SELECT_OPTIONS.map((o) => o.label)
              : type === 'select'
                ? ['A 栋 · 研发中心', 'B 栋 · 数据中心', '冷站机房']
              : type === 'button-group'
                ? buttonGroupDataToOptions(
                    createDefaultButtonGroupData(
                      typeof window !== 'undefined' && window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US'
                        ? 'en-US'
                        : 'zh-CN',
                    ),
                  )
              : type === 'checkbox-button'
                ? checkboxGroupDataToOptions(
                    createDefaultCheckboxGroupData(
                      typeof window !== 'undefined' && window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US'
                        ? 'en-US'
                        : 'zh-CN',
                    ),
                  )
                : undefined,
          ...(type === 'multi-select'
            ? { dropdownData: DEFAULT_MULTI_SELECT_OPTIONS.map((o) => ({ ...o })) }
            : type === 'tpl-multi-select'
              ? { dropdownData: DEFAULT_TEMPLATE_MULTI_SELECT_OPTIONS.map((o) => ({ ...o })) }
            : type === 'tpl-select'
              ? { dropdownData: DEFAULT_TEMPLATE_SELECT_OPTIONS.map((o) => ({ ...o })) }
            : type === 'select'
              ? { dropdownData: createDefaultSelectData() }
              : {}),
          selectedOption:
            type === 'multi-select' || type === 'tpl-select' || type === 'tpl-multi-select' || type === 'checkbox-button'
              ? ''
            : type === 'select'
              ? 'A 栋 · 研发中心'
              : type === 'button-group'
                ? buttonGroupDataToOptions(
                    createDefaultButtonGroupData(
                      typeof window !== 'undefined' && window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US'
                        ? 'en-US'
                        : 'zh-CN',
                    ),
                  )[0]
                : undefined,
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
            type === 'slider' || type === 'arc-slider'
              ? {
                  sliderConfig: createDefaultSliderConfig() as unknown as Record<string, unknown>,
                }
              : type === 'range-slider' || type === 'arc-range-slider'
                ? {
                    sliderConfig: createDefaultSliderConfig() as unknown as Record<string, unknown>,
                    rangeMin: 0,
                    rangeMax: 5,
                  }
                : type === 'multi-slider'
                  ? {
                      sliderConfig: createDefaultSliderConfig() as unknown as Record<string, unknown>,
                      multiSliderData: createDefaultMultiSliderData() as unknown as Record<string, unknown>[],
                      rangeMin: -1,
                      rangeMax: 7,
                    }
                : type === 'data-list'
                  ? { items: createDefaultListItems('zh-CN', false), listConfig: createDefaultListConfig() as unknown as Record<string, unknown> }
                : type === 'data-tree'
                  ? { treeConfig: createDefaultListConfig(true) as unknown as Record<string, unknown> }
                : type === 'table'
                  ? { tableConfig: createDefaultTableConfig(false) as unknown as Record<string, unknown> }
                : type === 'tree-table'
                  ? {
                      treeTableConfig: {
                        ...createDefaultTableConfig(true),
                        columns: createDefaultTreeTableColumns('zh-CN') as unknown as Record<string, unknown>[],
                        rows: createDefaultTreeTableRows('zh-CN') as unknown as Record<string, unknown>[],
                      } as unknown as Record<string, unknown>,
                    }
                : type === 'chart-pie'
                  ? { pieConfig: createDefaultPieConfig() as unknown as Record<string, unknown> }
                : type === 'chart-pie3d'
                  ? { pie3dConfig: createDefaultPie3DConfig() as unknown as Record<string, unknown> }
                : type === 'chart-rose'
                  ? { roseConfig: createDefaultRoseConfig() as unknown as Record<string, unknown> }
                : type === 'chart-treemap'
                  ? { treeMapConfig: createDefaultTreeMapConfig() as unknown as Record<string, unknown> }
                : type === 'chart-sunburst'
                  ? { sunburstConfig: createDefaultSunburstConfig() as unknown as Record<string, unknown> }
                : type === 'chart-circle-pack'
                  ? { circlePackConfig: resolveCirclePackConfig({}) as unknown as Record<string, unknown> }
                : type === 'chart-ring'
                  ? { ringConfig: createDefaultRingConfig() as unknown as Record<string, unknown> }
                : type === 'chart-radar'
                  ? { radarConfig: createDefaultRadarConfig() as unknown as Record<string, unknown> }
                : type === 'chart-axis'
                  ? { chartAxisConfig: createDefaultAxisChartConfig() as unknown as Record<string, unknown> }
                : type === 'chart-wordcloud'
                  ? { wordCloudConfig: createDefaultWordCloudConfig() as unknown as Record<string, unknown> }
                : type === 'chart-funnel'
                  ? { funnelConfig: createDefaultFunnelConfig() as unknown as Record<string, unknown> }
                : type === 'chart-chord'
                  ? { chordConfig: createDefaultChordConfig() as unknown as Record<string, unknown> }
                : type === 'chart-tree'
                  ? { tidyTreeConfig: createDefaultTidyTreeConfig() as unknown as Record<string, unknown> }
                : type === 'chart-line'
                  ? { lineChartConfig: createDefaultLineChartConfig() as unknown as Record<string, unknown> }
                : type === 'chart-area'
                  ? { areaChartConfig: createDefaultAreaChartConfig() as unknown as Record<string, unknown> }
                : type === 'chart-dot'
                  ? { dotChartConfig: createDefaultDotChartConfig() as unknown as Record<string, unknown> }
                : type === 'chart-bubble'
                  ? { bubbleChartConfig: createDefaultBubbleChartConfig() as unknown as Record<string, unknown> }
                : type === 'progress'
                  ? { progressConfig: createDefaultProgressConfig() as unknown as Record<string, unknown> }
                : type === 'gauge'
                  ? { gaugeConfig: createDefaultGaugeConfig() as unknown as Record<string, unknown> }
                : type === 'form-box'
                  ? { formBoxConfig: createDefaultFormBoxConfig() as unknown as Record<string, unknown> }
                : type === 'form-input'
                  ? { formInputConfig: createDefaultFormInputConfig() as unknown as Record<string, unknown> }
                : type === 'icon-group'
                  ? {
                      items: createDefaultIconGroupItems(),
                      iconGroupConfig: createDefaultIconGroupConfig() as unknown as Record<string, unknown>,
                    }
                : type === 'pagination'
                  ? { paginationConfig: createDefaultPaginationConfig() as unknown as Record<string, unknown> }
              : type === 'color-picker'
              ? {
                  dropdownTemplate: 'darkBlue' as const,
                  colorPickerConfig: createDefaultColorPickerConfig('darkBlue') as unknown as Record<string, unknown>,
                }
              : type === 'date-picker'
              ? {
                  dropdownTemplate: 'darkBlue' as const,
                  datePickerConfig: createDefaultDatePickerConfig('darkBlue') as unknown as Record<string, unknown>,
                }
              : type === 'select'
              ? {
                  selectConfig: createDefaultSelectConfig(),
                }
              : type === 'button-group'
              ? {
                  buttonGroupData: createDefaultButtonGroupData(
                    typeof window !== 'undefined' && window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US'
                      ? 'en-US'
                      : 'zh-CN',
                  ),
                  buttonGroupConfig: createDefaultButtonGroupConfig(),
                }
              : type === 'checkbox-button'
              ? {
                  checkboxGroupData: createDefaultCheckboxGroupData(
                    typeof window !== 'undefined' && window.localStorage.getItem(NODE_LOCALE_KEY) === 'en-US'
                      ? 'en-US'
                      : 'zh-CN',
                  ),
                  checkboxGroupConfig: JSON.parse(JSON.stringify(DEFAULT_CHECKBOX_GROUP_CONFIG)),
                }
              : type === 'toggle-button'
              ? { checkedText: 'ON' }
              : type === 'timeline-box'
                ? { items: DEFAULT_TIMELINE_ITEMS.map(serializeTimelineItem) }
              : type === 'flop'
                ? { content: '0' }
              : type === 'perspective-box'
                ? { editEnable: true, editPointSize: 12 }
              : type === 'switch'
                ? { labelButtonGap: 8 }
                : type === 'video2d'
                  ? {
                      videoServiceNode: 'default',
                      videoResolution: '',
                      videoCopyCodec: true,
                      useTransform: true,
                      videoPlay: true,
                      autoPlay: true,
                      muted: true,
                      hasAudio: true,
                      isLive: true,
                      debugMode: true,
                      maxReconnCount: 0,
                    }
                : type === 'video-wall2d'
                  ? {
                      videoSpecsRow: 2,
                      videoSpecsColumn: 2,
                      videoColumnWidth: 0,
                      videoRowWidth: 0,
                      videoColumnColor: 'rgba(255,0,0)',
                      videoRowColor: 'rgba(255,0,0)',
                      videosURL: [],
                      videosId: [],
                      GBChannel: [],
                      videoServiceNode: 'default',
                      videoResolution: '',
                      videoCopyCodec: true,
                      useTransform: true,
                      videoPlay: true,
                      autoPlay: true,
                      muted: true,
                      hasAudio: true,
                      isLive: true,
                      debugMode: true,
                      maxReconnCount: 0,
                    }
                : type === 'area-select'
                  ? {
                      areaSelectEvent: 'change',
                      placeholderColor: '#a8abb2',
                      areaPaddingTop: 0,
                      areaPaddingRight: 0,
                      areaPaddingBottom: 0,
                      areaPaddingLeft: 10,
                      clearable: true,
                      clearBtnIcon: DEFAULT_AREA_CLEAR_ICON,
                      clearBtnWidth: 12,
                      clearBtnHeight: 12,
                      clearBtnRightGap: 6,
                      clearBtnColor: '#63a4ff',
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: false,
                      dropdownIconColor: '#63a4ff',
                      dropdownIconWidth: 12,
                      dropdownIconHeight: 12,
                      dropdownIconRightGap: 8,
                      dropdownIconCursor: 'pointer',
                      iconLabelGap: 6,
                      dropdownProperties: JSON.parse(JSON.stringify(DEFAULT_SELECT_DROPDOWN_PROPERTIES)),
                    }
                : type === 'input'
                  ? {
                      placeholderColor: 'rgba(255,255,255,0.5)',
                      inputPaddingTop: 0,
                      inputPaddingRight: 0,
                      inputPaddingBottom: 0,
                      inputPaddingLeft: 8,
                      inputTransitionEnabled: false,
                      inputTransitionDuration: 500,
                      inputTransitionFrames: 0,
                      inputTransitionEasing: 'linear',
                      inputTextOverflow: 'ellipsis' as const,
                      inputPopoverTrigger: 'hover',
                      inputPopoverImage: '',
                      inputPopoverPlacement: 'top',
                      inputPopoverDistance: 6,
                      inputPopoverWidth: 0,
                      inputPopoverHeight: 0,
                      inputPopoverHideLater: true,
                      popoverText: '',
                      popoverBgColor: '#1e293b',
                      popoverTextColor: '#e2e8f0',
                      popoverBorderColor: '#38bdf8',
                      borderCapStyle: 'butt',
                      borderJoinStyle: 'round',
                      borderDashOffset: 0,
                      prefixIconWidth: 16,
                      prefixIconHeight: 16,
                      prefixIconLeftGap: 0,
                      prefixIconRightGap: 0,
                      clearable: true,
                      clearBtnIcon: DEFAULT_INPUT_CLEAR_ICON,
                      clearBtnWidth: 16,
                      clearBtnHeight: 16,
                      clearBtnRightGap: 12,
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: true,
                      hoverCursor: 'text',
                      disabledCursor: 'not-allowed',
                      warning: false,
                      enterEndable: true,
                      escCancelable: true,
                      selectTextOnFocus: true,
                      instantChange: true,
                      maxLength: 100,
                      keepEditing: false,
                      textShadowBlur: 6,
                      textShadowOffsetX: 3,
                      textShadowOffsetY: 3,
                    }
                : type === 'input-number'
                  ? {
                      placeholderColor: 'rgba(255,255,255,0.5)',
                      inputPaddingTop: 0,
                      inputPaddingRight: 0,
                      inputPaddingBottom: 0,
                      inputPaddingLeft: 8,
                      inputTransitionEnabled: false,
                      inputTransitionDuration: 500,
                      inputTransitionFrames: 0,
                      inputTransitionEasing: 'linear',
                      inputTextOverflow: 'ellipsis' as const,
                      inputPopoverTrigger: 'hover',
                      inputPopoverImage: '',
                      inputPopoverPlacement: 'top',
                      inputPopoverDistance: 6,
                      inputPopoverWidth: 0,
                      inputPopoverHeight: 0,
                      inputPopoverHideLater: true,
                      popoverText: '',
                      popoverBgColor: '#1e293b',
                      popoverTextColor: '#e2e8f0',
                      popoverBorderColor: '#38bdf8',
                      borderCapStyle: 'butt',
                      borderJoinStyle: 'round',
                      borderDashOffset: 0,
                      prefixIconWidth: 16,
                      prefixIconHeight: 16,
                      prefixIconLeftGap: 0,
                      prefixIconRightGap: 0,
                      clearable: true,
                      clearBtnIcon: DEFAULT_INPUT_CLEAR_ICON,
                      clearBtnWidth: 16,
                      clearBtnHeight: 16,
                      clearBtnRightGap: 6,
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: true,
                      hoverCursor: 'text',
                      disabledCursor: 'not-allowed',
                      warning: false,
                      enterEndable: true,
                      escCancelable: true,
                      selectTextOnFocus: true,
                      instantChange: true,
                      maxLength: 100,
                      keepEditing: false,
                      textShadowBlur: 6,
                      textShadowOffsetX: 3,
                      textShadowOffsetY: 3,
                      step: 1,
                      decimals: 0,
                      showStepper: true,
                      stepperIcon: DEFAULT_INPUT_STEPPER_ICON,
                      stepperWidth: 12,
                      stepperHeight: 12,
                      stepperGap: 0,
                      stepperRightGap: 10,
                      stepperColor: '#5bb5f9',
                      stepperActiveColor: '#4C94CB',
                      stepperDisabledColor: 'rgba(120,128,136,0.6)',
                      stepperCursor: 'pointer',
                    }
                : type === 'tpl-multi-select'
                  ? {
                      dropdownTemplate: 'darkBlue' as const,
                      placeholderColor: 'rgba(255,255,255,0.4)',
                      transition: JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_MULTI_SELECT_TRANSITION)),
                      inputPaddingTop: 4,
                      inputPaddingRight: 0,
                      inputPaddingBottom: 4,
                      inputPaddingLeft: 8,
                      inputPopoverTrigger: 'hover',
                      inputPopoverImage: '',
                      inputPopoverPlacement: 'top',
                      inputPopoverDistance: 6,
                      inputPopoverWidth: 0,
                      inputPopoverHeight: 0,
                      inputPopoverHideLater: true,
                      popoverText: '',
                      popoverBgColor: '#1e293b',
                      popoverTextColor: '#e2e8f0',
                      popoverBorderColor: '#38bdf8',
                      borderCapStyle: 'butt',
                      borderJoinStyle: 'round',
                      borderDashOffset: 0,
                      inputBorderSimpleMode: false,
                      hoverBorderColor: 'rgba(91,181,249,0.6)',
                      hoverCursor: 'pointer',
                      focusBorderColor: 'rgba(91,181,249,0.6)',
                      focusBgColor: 'rgba(99,164,255,0.20)',
                      warnBorderColor: 'rgb(255,120,80)',
                      warnBgColor: 'rgba(255,190,184,0.08)',
                      disabledBorderColor: 'rgba(120,128,136,0.2)',
                      disabledBgColor: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
                      disabledTextColor: 'rgba(120,128,136,0.6)',
                      disabledItemBackground: 'linear-gradient(180deg, rgb(184,79,79) 0%, rgb(140,36,36) 100%)',
                      disabledDropdownIconColor: 'rgba(145,175,255,0.30)',
                      disabledCursor: 'not-allowed',
                      prefixFontFamily: 'sans-serif, Arial',
                      prefixFontSize: 12,
                      prefixFontWeight: 'normal' as const,
                      prefixFontStyle: 'normal' as const,
                      prefixColor: 'rgb(0,0,0)',
                      prefixTextLeftGap: 6,
                      prefixTextRightGap: 6,
                      prefixTextBgColor: 'rgb(247,247,247)',
                      inputPrefixIcon: '',
                      prefixIconWidth: 12,
                      prefixIconHeight: 12,
                      prefixIconLeftGap: 6,
                      prefixIconRightGap: 6,
                      clearable: true,
                      clearBtnIcon: DEFAULT_TEMPLATE_SELECT_CLEAR_ICON,
                      clearBtnWidth: 16,
                      clearBtnHeight: 16,
                      clearBtnRightGap: 12,
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: true,
                      clearBtnColor: '#5bb5f9',
                      warning: false,
                      invalidValueVisible: false,
                      readonly: false,
                      searchable: false,
                      syncSize: false,
                      enterEndable: true,
                      escCancelable: true,
                      selectTextOnFocus: false,
                      scrollable: true,
                      pannable: true,
                      scrollbarColor: 'rgba(91,181,249,0.4)',
                      scrollbarWidth: 5,
                      scrollbarGap: 0,
                      scrollbarWidthAbsolute: false,
                      scrollbarInteractiveSize: 5,
                      scrollSpeed: 1,
                      autoHideScrollbar: false,
                      momentumScroll: true,
                      stopPropagation: false,
                      scrollbarTrackColor: 'transparent',
                      scrollbarTrackCornerRadius: 0,
                      scrollbarTrackExtendSize: 0,
                      dropdownIconStyle: JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON_STYLE)),
                      itemStyle: JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_MULTI_SELECT_ITEM_STYLE)),
                      dropdownProperties: JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_MULTI_SELECT_DROPDOWN_PROPERTIES)),
                    }
                : type === 'tpl-select'
                  ? {
                      dropdownTemplate: 'darkBlue' as const,
                      transition: JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_TRANSITION)),
                      inputPaddingTop: 0,
                      inputPaddingRight: 0,
                      inputPaddingBottom: 0,
                      inputPaddingLeft: 8,
                      inputPopoverTrigger: 'hover',
                      inputPopoverImage: '',
                      inputPopoverPlacement: 'top',
                      inputPopoverDistance: 6,
                      inputPopoverWidth: 0,
                      inputPopoverHeight: 0,
                      inputPopoverHideLater: true,
                      popoverText: '',
                      popoverBgColor: '#1e293b',
                      popoverTextColor: '#e2e8f0',
                      popoverBorderColor: '#38bdf8',
                      borderCapStyle: 'butt',
                      borderJoinStyle: 'round',
                      borderDashOffset: 0,
                      inputBorderSimpleMode: false,
                      hoverBorderColor: 'rgba(91,181,249,0.6)',
                      hoverCursor: 'text',
                      focusBorderColor: 'rgba(91,181,249,0.6)',
                      focusBgColor: 'rgba(99,164,255,0.20)',
                      warnBorderColor: 'rgb(255,120,80)',
                      warnBgColor: 'rgba(255,190,184,0.08)',
                      disabledBorderColor: 'rgba(120,128,136,0.2)',
                      disabledBgColor: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
                      disabledTextColor: 'rgba(120,128,136,0.6)',
                      disabledDropdownIconColor: 'rgba(145,175,255,0.30)',
                      disabledCursor: 'not-allowed',
                      prefixFontFamily: 'sans-serif, Arial',
                      prefixFontSize: 12,
                      prefixFontWeight: 'normal' as const,
                      prefixFontStyle: 'normal' as const,
                      prefixColor: 'rgb(0,0,0)',
                      prefixTextLeftGap: 6,
                      prefixTextRightGap: 6,
                      prefixTextBgColor: 'rgb(247,247,247)',
                      inputPrefixIcon: '',
                      prefixIconWidth: 12,
                      prefixIconHeight: 12,
                      prefixIconLeftGap: 6,
                      prefixIconRightGap: 6,
                      clearable: true,
                      clearBtnIcon: DEFAULT_TEMPLATE_SELECT_CLEAR_ICON,
                      clearBtnWidth: 16,
                      clearBtnHeight: 16,
                      clearBtnRightGap: 12,
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: true,
                      clearBtnColor: '#5bb5f9',
                      warning: false,
                      invalidValueVisible: false,
                      readonly: false,
                      enterEndable: true,
                      escCancelable: true,
                      selectTextOnFocus: false,
                      dropdownIconStyle: JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON_STYLE)),
                      dropdownProperties: JSON.parse(JSON.stringify(DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES)),
                    }
                : type === 'multi-select'
                  ? {
                      inputPaddingTop: 5,
                      inputPaddingRight: 0,
                      inputPaddingBottom: 5,
                      inputPaddingLeft: 8,
                      inputPopoverTrigger: 'hover',
                      inputPopoverImage: '',
                      inputPopoverPlacement: 'top',
                      inputPopoverDistance: 6,
                      inputPopoverWidth: 0,
                      inputPopoverHeight: 0,
                      inputPopoverHideLater: true,
                      popoverText: '',
                      popoverBgColor: '#1e293b',
                      popoverTextColor: '#e2e8f0',
                      popoverBorderColor: '#38bdf8',
                      borderCapStyle: 'butt',
                      borderJoinStyle: 'round',
                      borderDashOffset: 0,
                      inputBorderSimpleMode: false,
                      hoverBorderColor: 'rgba(91,181,249,0.6)',
                      hoverCursor: 'pointer',
                      focusBorderColor: 'rgba(91,181,249,0.6)',
                      focusBgColor: 'rgba(99,164,255,0.20)',
                      warnBorderColor: 'rgb(255,120,80)',
                      warnBgColor: 'rgba(255,190,184,0.08)',
                      disabledBorderColor: 'rgba(120,128,136,0.2)',
                      disabledBgColor: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
                      disabledTextColor: 'rgba(120,128,136,0.6)',
                      disabledItemBackground: 'linear-gradient(180deg, rgb(184,79,79) 0%, rgb(140,36,36) 100%)',
                      disabledDropdownIconColor: 'rgba(145,175,255,0.30)',
                      disabledCursor: 'not-allowed',
                      scrollable: true,
                      pannable: true,
                      scrollbarColor: 'rgba(255,255,255,0.1)',
                      scrollbarWidth: 4,
                      scrollbarGap: 0,
                      scrollbarWidthAbsolute: false,
                      scrollbarInteractiveSize: 6,
                      scrollSpeed: 1,
                      autoHideScrollbar: false,
                      momentumScroll: true,
                      stopPropagation: false,
                      scrollbarTrackColor: 'transparent',
                      scrollbarTrackCornerRadius: 0,
                      scrollbarTrackExtendSize: 0,
                      prefixFontFamily: 'sans-serif, Arial',
                      prefixFontSize: 12,
                      prefixFontWeight: 'normal' as const,
                      prefixFontStyle: 'normal' as const,
                      prefixColor: 'rgb(0,0,0)',
                      prefixTextLeftGap: 6,
                      prefixTextRightGap: 6,
                      prefixTextBgColor: 'rgb(247,247,247)',
                      inputPrefixIcon: '',
                      prefixIconWidth: 12,
                      prefixIconHeight: 12,
                      prefixIconLeftGap: 6,
                      prefixIconRightGap: 6,
                      warning: false,
                      invalidValueVisible: false,
                      enterEndable: true,
                      escCancelable: true,
                      syncSize: false,
                      itemStyle: JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_ITEM_STYLE)),
                      dropdownIconStyle: JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_DROPDOWN_ICON_STYLE)),
                      dropdownProperties: JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES)),
                      transition: JSON.parse(JSON.stringify(DEFAULT_MULTI_SELECT_TRANSITION)),
                    }
                : type === 'textarea'
                  ? {
                      placeholderColor: 'rgba(255,255,255,0.5)',
                      inputPaddingTop: 8,
                      inputPaddingRight: 8,
                      inputPaddingBottom: 8,
                      inputPaddingLeft: 8,
                      lineHeight: 24,
                      lastLine: true,
                      borderCapStyle: 'butt',
                      borderJoinStyle: 'round',
                      borderDashOffset: 0,
                      inputBorderSimpleMode: false,
                      inputPopoverTrigger: 'hover',
                      inputPopoverImage: '',
                      inputPopoverPlacement: 'top',
                      inputPopoverDistance: 6,
                      inputPopoverWidth: 0,
                      inputPopoverHeight: 0,
                      inputPopoverHideLater: true,
                      popoverText: '',
                      popoverBgColor: '#1e293b',
                      popoverTextColor: '#e2e8f0',
                      popoverBorderColor: '#38bdf8',
                      hoverBorderColor: 'rgba(91,181,249,0.6)',
                      focusBorderColor: 'rgba(91,181,249,0.6)',
                      focusBgColor: 'rgba(99,164,255,0.20)',
                      warnBorderColor: 'rgb(255,120,80)',
                      warnBgColor: 'rgba(255,190,184,0.08)',
                      disabledBorderColor: 'rgba(120,128,136,0.2)',
                      disabledBgColor: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
                      disabledTextColor: 'rgba(120,128,136,0.6)',
                      clearable: true,
                      clearBtnIcon: DEFAULT_TEXTAREA_CLEAR_ICON,
                      clearBtnWidth: 16,
                      clearBtnHeight: 16,
                      clearBtnRightGap: 6,
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: true,
                      clearBtnColor: '#5bb5f9',
                      hoverCursor: 'text',
                      disabledCursor: 'not-allowed',
                      warning: false,
                      readonly: false,
                      escCancelable: true,
                      selectTextOnFocus: true,
                      instantChange: false,
                      keepEditing: false,
                      scrollable: true,
                      pannable: true,
                      scrollbarColor: 'rgba(23,139,255,0.60)',
                      scrollbarWidth: 4,
                      scrollbarGap: 0,
                      scrollbarWidthAbsolute: false,
                      scrollbarInteractiveSize: 6,
                      scrollSpeed: 1,
                      autoHideScrollbar: false,
                      momentumScroll: true,
                      stopPropagation: false,
                      scrollbarTrackColor: 'transparent',
                      scrollbarTrackCornerRadius: 0,
                      scrollbarTrackExtendSize: 0,
                    }
                : type === 'input-password'
                  ? {
                      placeholderColor: 'rgba(255,255,255,0.5)',
                      inputPaddingTop: 0,
                      inputPaddingRight: 0,
                      inputPaddingBottom: 0,
                      inputPaddingLeft: 8,
                      inputTransitionEnabled: false,
                      inputTransitionDuration: 500,
                      inputTransitionFrames: 0,
                      inputTransitionEasing: 'linear',
                      inputTextOverflow: 'ellipsis' as const,
                      inputBorderSimpleMode: false,
                      inputPopoverTrigger: 'hover',
                      inputPopoverImage: '',
                      inputPopoverPlacement: 'top',
                      inputPopoverDistance: 6,
                      inputPopoverWidth: 0,
                      inputPopoverHeight: 0,
                      inputPopoverHideLater: true,
                      popoverText: '',
                      popoverBgColor: '#1e293b',
                      popoverTextColor: '#e2e8f0',
                      popoverBorderColor: '#38bdf8',
                      borderCapStyle: 'butt',
                      borderJoinStyle: 'round',
                      borderDashOffset: 0,
                      hoverBorderColor: 'rgba(91,181,249,0.6)',
                      focusBorderColor: 'rgba(91,181,249,0.6)',
                      focusBgColor: 'rgba(99,164,255,0.20)',
                      warnBorderColor: 'rgb(255,120,80)',
                      warnBgColor: 'rgba(255,190,184,0.08)',
                      disabledBorderColor: 'rgba(120,128,136,0.2)',
                      disabledBgColor: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
                      disabledTextColor: 'rgba(120,128,136,0.6)',
                      prefixFontFamily: 'sans-serif, Arial',
                      prefixFontSize: 12,
                      prefixFontWeight: 'normal' as const,
                      prefixFontStyle: 'normal' as const,
                      prefixColor: 'rgb(0,0,0)',
                      prefixTextLeftGap: 6,
                      prefixTextRightGap: 6,
                      prefixTextBgColor: 'rgb(247,247,247)',
                      inputPrefixIcon: '',
                      prefixIconWidth: 12,
                      prefixIconHeight: 12,
                      prefixIconLeftGap: 6,
                      prefixIconRightGap: 6,
                      clearable: true,
                      clearBtnIcon: DEFAULT_INPUT_CLEAR_ICON,
                      clearBtnWidth: 16,
                      clearBtnHeight: 16,
                      clearBtnRightGap: 6,
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: true,
                      hoverCursor: 'text',
                      disabledCursor: 'not-allowed',
                      warning: false,
                      enterEndable: true,
                      escCancelable: true,
                      selectTextOnFocus: true,
                      instantChange: false,
                      keepEditing: false,
                      textShadowBlur: 6,
                      textShadowOffsetX: 3,
                      textShadowOffsetY: 3,
                      passwordVisible: false,
                      passwordToggleTogglable: true,
                      passwordVisibleIcon: DEFAULT_PASSWORD_VISIBLE_ICON,
                      passwordInvisibleIcon: DEFAULT_PASSWORD_INVISIBLE_ICON,
                      passwordToggleWidth: 12,
                      passwordToggleHeight: 12,
                      passwordToggleRightGap: 12,
                      passwordToggleCursor: 'pointer',
                    }
                : type === 'search-box'
                  ? {
                      placeholderColor: '#a8abb2',
                      searchPaddingTop: 0,
                      searchPaddingRight: 0,
                      searchPaddingBottom: 0,
                      searchPaddingLeft: 8,
                      clearable: true,
                      clearBtnIcon: DEFAULT_SEARCH_CLEAR_ICON,
                      clearBtnWidth: 16,
                      clearBtnHeight: 16,
                      clearBtnRightGap: 6,
                      clearBtnCursor: 'pointer',
                      clearBtnShowWhenHover: false,
                      showControls: true,
                      activeColor: '#63a4ff',
                      prefixGap: 6,
                    }
              : type === 'datetime-clock'
                ? { dateFormat: 'YYYY-MM-DD HH:mm:ss', showSeconds: true, timeLanguage: 'zh' as const }
                : type === 'count-card'
                  ? {
                      countMode: false,
                      decimal: 0,
                      useThousandSep: true,
                      separatorGap: 0,
                      separatorChar: ',',
                      valueUnitGap: 0,
                      zeroText: '',
                      countTransitionEnabled: true,
                      countTransitionDuration: 500,
                      countTransitionFrames: 0,
                      countTransitionEasing: 'easeOut' as const,
                      vAlign: 'middle' as const,
                      unitAlign: 'right' as const,
                      unitVAlign: 'middle' as const,
                    }
                  : type === 'zone-area'
                    ? {}
                    : type === 'hotspot'
                      ? {
                          fillOpacity: 0.15,
                        }
                      : type === 'fixed-area'
                        ? {
                            fillOpacity: 0,
                            shapeRepeatStretch: 'fill' as const,
                            shapeRepeatRotation: 0,
                            shapeFillClipPercentage: 1,
                            shapeFillClipDirection: 'top' as const,
                            shapeBorderPattern: [3, 3],
                            shapeDepth: 0,
                          }
                        : type === 'heatmap2d'
                          ? {
                              offsetX: 0,
                              offsetY: 0,
                              heatRadius: 50,
                              heatBlur: 0.85,
                              heatGradient: 'classic' as const,
                            }
                          : type === 'weather-ctrl'
                            ? {
                                activeWeather: 'sunny' as const,
                                activeColor: 'linear-gradient(180deg, rgb(43, 160, 255) 0%, rgb(56, 73, 255) 100%)',
                                iconColor: '#e2e8f0',
                                gap: 6,
                                weatherSunny: true,
                                weatherSnow: true,
                                weatherRain: true,
                                weatherWind: true,
                                weatherThunder: true,
                                weatherSand: true,
                                weatherFog: true,
                                weatherIntervals: [50, 50, 50, 50, 50, 50, 50],
                              }
                            : type === 'grid-layout'
                                ? {
                                    overlay: false,
                                    layoutRowNum: 2,
                                    layoutColumnNum: 3,
                                    layoutHGap: 8,
                                    layoutVGap: 8,
                                    gridVisible: true,
                                    isGridVisibleOnPreview: false,
                                    gridBackground: '#1e293b',
                                    matchBackground: '#0284c7',
                                    layoutPadding: 10,
                                    gridCornerRadius: 6,
                                    padding: 6,
                                  }
                                : type === 'h-box'
                                  ? {
                                      layoutAlign: 'left' as const,
                                      layoutVAlign: 'top' as const,
                                      layoutWidthFull: false,
                                      layoutHeightFull: false,
                                      layoutMargin: [0, 0, 0, 0],
                                      padding: [0, 0, 0, 0],
                                      pannable: false,
                                      scrollbarColor: '#0097f7',
                                      scrollbarGap: 0,
                                      scrollbarWidth: 5,
                                      scrollbarWidthAbsolute: false,
                                      scrollbarInteractiveSize: 6,
                                      autoHideScrollbar: false,
                                      scrollSpeed: 1,
                                      autoScrollStyle: { ...VBOX_DEFAULT_AUTO_SCROLL_STYLE },
                                      gridCols: 2,
                                      gap: 8,
                                    }
                                  : type === 'v-box'
                                    ? {
                                        layoutWidthFull: false,
                                        layoutHeightFull: false,
                                        layoutAlign: 'left' as const,
                                        layoutVAlign: 'top' as const,
                                        layoutMargin: [0, 0, 0, 0],
                                        padding: [0, 0, 0, 0],
                                        pannable: false,
                                        scrollbarColor: '#0097f7',
                                        scrollbarGap: 0,
                                        scrollbarWidth: 5,
                                        scrollbarWidthAbsolute: false,
                                        scrollbarInteractiveSize: 6,
                                        autoHideScrollbar: false,
                                        scrollSpeed: 1,
                                        autoScrollStyle: { ...VBOX_DEFAULT_AUTO_SCROLL_STYLE },
                                      }
                                    : type === 'box-layout'
                                      ? {}
                                      : type === 'collapse-panel'
                                        ? {
                                            dataModel: DEFAULT_COLLAPSE_DATA_MODEL.map((item) => ({ ...item })),
                                            gap: 0,
                                            iconLabelGap: 5,
                                            nestedPanelPadding: [10, 10, 10, 10] as [number, number, number, number],
                                            vertical: true,
                                            accordion: true,
                                            expandByIconOnly: false,
                                            expandAnimationTime: 100,
                                            collapseAnimationTime: 100,
                                            loading: false,
                                            collapsed: false,
                                            loadingStyle: { ...DEFAULT_COLLAPSE_LOADING_STYLE },
                                            headStyle: {
                                              ...DEFAULT_COLLAPSE_HEAD_STYLE,
                                              icons: [],
                                            },
                                            labelStyle: { ...DEFAULT_COLLAPSE_LABEL_STYLE },
                                            expandIconStyle: { ...DEFAULT_COLLAPSE_EXPAND_ICON_STYLE },
                                            bodyStyle: { ...DEFAULT_COLLAPSE_BODY_STYLE },
                                            paletteIconStyle: {
                                              ...DEFAULT_COLLAPSE_PALETTE_ICON_STYLE,
                                              margin: [...DEFAULT_COLLAPSE_PALETTE_ICON_STYLE.margin] as [number, number, number, number],
                                              backgroundCornerRadius: [...DEFAULT_COLLAPSE_PALETTE_ICON_STYLE.backgroundCornerRadius] as [number, number, number, number],
                                            },
                                            borderStyle: {
                                              ...DEFAULT_COLLAPSE_BORDER_STYLE,
                                              pattern: [],
                                              cornerRadius: [...DEFAULT_COLLAPSE_BORDER_STYLE.cornerRadius] as [number, number, number, number],
                                            },
                                            hoverStyle: { ...DEFAULT_COLLAPSE_HOVER_STYLE, icons: [] },
                                            selectStyle: { ...DEFAULT_COLLAPSE_SELECT_STYLE, icons: [] },
                                            disabledStyle: { ...DEFAULT_COLLAPSE_DISABLED_STYLE, icons: [] },
                                            scrollbarStyle: {
                                              ...DEFAULT_COLLAPSE_SCROLLBAR_STYLE,
                                              padding: [...DEFAULT_COLLAPSE_SCROLLBAR_STYLE.padding] as [number, number, number, number],
                                              trackStyle: {
                                                ...DEFAULT_COLLAPSE_TRACK_STYLE,
                                                cornerRadius: [...DEFAULT_COLLAPSE_TRACK_STYLE.cornerRadius] as [number, number, number, number],
                                              },
                                              autoScrollStyle: { ...DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE },
                                            },
                                            paletteMode: false,
                                            paletteDraggable: false,
                                            palettePadding: [0, 0, 0, 0] as [number, number, number, number],
                                            paletteHGap: 10,
                                            paletteVGap: 10,
                                            toolTipEnabled: true,
                                            toolTipFormatter: '',
                                            getToolTipFormatter: '',
                                            toolTipImage: '',
                                            getToolTipSize: '',
                                            getToolTipAttr: '',
                                            isDraggable: '',
                                          }
                                        : type === 'tab-box'
                                          ? {
                                              items: ['Tab1', 'Tab2', 'Tab3'],
                                              layoutPosition: 'top' as const,
                                              gap: 2,
                                              headAndTailOccupyGap: false,
                                              iconLabelGap: 6,
                                              badgeLabelGap: 6,
                                              backgroundCornerRadius: 4,
                                              tabBackgroundCornerRadius: 4,
                                              layoutPadding: 0,
                                              widthAutoDivide: false,
                                              autoClose: true,
                                              itemHeight: 46,
                                              tabLeftGap: 20,
                                              tabRightGap: 20,
                                              tabItemCornerRadius: 2,
                                              inactiveColor: '#f0f2f5',
                                              labelVisible: true,
                                              inactiveTextColor: '#606266',
                                              splitLineWidth: 1,
                                              splitLineHeight: 15,
                                              splitLineColor: 'rgba(145,175,255,0.30)',
                                              bottomLineWidth: 1,
                                              hoverBgColor: '#f5f7fa',
                                              hoverTextColor: '#606266',
                                              focusBgColor: '#5bb5f9',
                                              focusTextColor: '#ffffff',
                                              disabledTextColor: '#c0c4cc',
                                              closeIconVisible: false,
                                              closeIconOnHoverShow: false,
                                              closeIconWidth: 8,
                                              closeIconHeight: 8,
                                              draggable: false,
                                              dragLineWidth: 2,
                                              dragLineColor: '#d40000',
                                              skewAutoFill: false,
                                              isContentSkew: false,
                                              hSkewAngle: 0,
                                              vSkewAngle: 0,
                                              autoSlide: false,
                                              autoSlideTimeGap: 1000,
                                              align: 'left' as const,
                                              vAlign: 'top' as const,
                                              tabBoxItemStyle: { ...DEFAULT_TAB_BOX_ITEM_STYLE },
                                              tabBoxLabelStyle: { ...DEFAULT_TAB_BOX_LABEL_STYLE },
                                              tabBoxIconStyle: { ...DEFAULT_TAB_BOX_ICON_STYLE },
                                              tabBoxCloseIconStyle: { ...DEFAULT_TAB_BOX_CLOSE_ICON_STYLE },
                                              tabBoxBadgeStyle: { ...DEFAULT_TAB_BOX_BADGE_STYLE },
                                              tabBoxSplitLineStyle: { ...DEFAULT_TAB_BOX_SPLIT_LINE_STYLE },
                                              tabBoxBottomLineStyle: { ...DEFAULT_TAB_BOX_BOTTOM_LINE_STYLE },
                                              tabBoxHoverStyle: { ...DEFAULT_TAB_BOX_HOVER_STYLE },
                                              tabBoxSelectStyle: { ...DEFAULT_TAB_BOX_SELECT_STYLE },
                                              tabBoxDisabledStyle: { ...DEFAULT_TAB_BOX_DISABLED_STYLE },
                                              tabBoxScrollbarStyle: { ...DEFAULT_TAB_BOX_SCROLLBAR_STYLE },
                                              tabBoxEventHandler: '',
                                            }
                                                                                  : type === 'flow-box'
                                            ? {
                                                layoutFlowDirection: 'left-top' as const,
                                                layoutFlowInlineAlign: 'left' as const,
                                                layoutFlowInlineVAlign: 'top' as const,
                                                layoutFlowAlign: 'left' as const,
                                                layoutFlowVAlign: 'top' as const,
                                                layoutFlowHGap: 5,
                                                layoutFlowVGap: 5,
                                                layoutFlowPack: false,
                                                layoutPadding: [0, 0, 0, 0] as [number, number, number, number],
                                                padding: [0, 0, 0, 0] as [number, number, number, number],
                                                pannable: false,
                                                scrollbarColor: '#0097f7',
                                                trackStyle: { color: '', cornerRadius: [0, 0, 0, 0] as [number, number, number, number], extendSize: 0 },
                                                scrollbarGap: 0,
                                                scrollbarWidth: 5,
                                                scrollbarWidthAbsolute: false,
                                                scrollbarInteractiveSize: 6,
                                                autoHideScrollbar: false,
                                                scrollSpeed: 1,
                                              }
                                            : type === 'split-box'
                                              ? {
                                                  regionEmptyBackground: 'rgba(43,156,242,0.2)',
                                                  layoutVertical: false,
                                                  layoutPositionType: 'percentage' as const,
                                                  layoutPosition: 0.5,
                                                  attachMinWidth: [0, 0],
                                                  attachMinHeight: [0, 0],
                                                  layoutSplitterVisible: true,
                                                  splitterResizable: true,
                                                  layoutSplitterSize: 8,
                                                  splitterColor: 'rgb(43,156,242)',
                                                  icon: 'drawing.triangleTransparent',
                                                  iconVisible: true,
                                                  iconWidth: 8,
                                                  iconHeight: 8,
                                                  iconGap: 40,
                                                }
                                              : type === 'border-box'
                                                ? {
                                                    regionEmptyBackground: 'rgba(43,156,242,0.2)',
                                                    layoutLeftWidth: 150,
                                                    layoutLeftVisible: true,
                                                    layoutRightWidth: 150,
                                                    layoutRightVisible: true,
                                                    layoutTopHeight: 150,
                                                    layoutTopVisible: true,
                                                    layoutBottomHeight: 150,
                                                    layoutBottomVisible: true,
                                                    layoutSplitterVisible: [true, true, true, true],
                                                    splitterResizable: [true, true, true, true],
                                                    layoutSplitterSize: [8, 8, 8, 8],
                                                    splitterColor: [
                                                      'rgb(43,156,242)',
                                                      'rgb(43,156,242)',
                                                      'rgb(43,156,242)',
                                                      'rgb(43,156,242)',
                                                    ],
                                                    icon: 'drawing.triangleTransparent',
                                                    iconVisible: [true, true, true, true],
                                                    iconWidth: [8, 8, 8, 8],
                                                    iconHeight: [8, 8, 8, 8],
                                                  }
                                                : type === 'text-box'
                                                  ? {
                                                      textOverflow: 'ellipsis' as const,
                                                      fillContent: false,
                                                      wordBreak: false,
                                                      showToolTipWhenEllipsis: true,
                                                      inlineVAlign: 'middle' as const,
                                                      lineHeight: 20,
                                                      textVGap: 0,
                                                      letterGap: 0,
                                                      justify: false,
                                                      textDecoration: 'none' as const,
                                                      textStrokeWidth: 0,
                                                      textStrokeColor: '#000000',
                                                      padding: [0, 0, 0, 0] as [number, number, number, number],
                                                      inputPadding: 0,
                                                      rich: [],
                                                      textBoxBorderStyle: {
                                                        color: '#ffffff',
                                                        width: 0,
                                                        pattern: [] as number[],
                                                        dashOffset: 0,
                                                        cap: 'butt',
                                                        join: 'round',
                                                        cornerRadius: 0,
                                                      },
                                                      textBoxScrollbarStyle: {
                                                        scrollbarColor: '#0097f7',
                                                        scrollbarGap: 0,
                                                        scrollbarWidth: 4,
                                                        scrollbarWidthAbsolute: false,
                                                        scrollbarInteractiveSize: 6,
                                                        scrollSpeed: 1,
                                                        padding: [0, 0, 0, 0],
                                                        trackStyle: { color: '', cornerRadius: 0, extendSize: 0 },
                                                        hoverStyle: { color: '' },
                                                        activeStyle: { color: '' },
                                                        autoScrollStyle: {
                                                          direction: '',
                                                          step: 1,
                                                          pauseWhenHover: true,
                                                          animationType: 'loop',
                                                          walkDistance: 20,
                                                          pauseDuration: 1000,
                                                        },
                                                        scrollable: true,
                                                        pannable: true,
                                                        autoHideScrollbar: false,
                                                        momentumScroll: true,
                                                        stopPropagation: false,
                                                        resetWhenClear: false,
                                                      },
                                                    }
                                                                                                    : type === 'transfer-box'
                                                    ? {
                                                        panelWidth: 250,
                                                        panelGap: 55,
                                                        checkIcon: 'drawing.check',
                                                        uncheckIcon: 'drawing.uncheck',
                                                        halfcheckIcon: 'drawing.halfCheck',
                                                        headHeight: 36,
                                                        headBackground: '#1e293b',
                                                        sourceTitle: 'Source',
                                                        targetTitle: 'Target',
                                                        headTitleFontSize: 14,
                                                        headTitleColor: '#8797ad',
                                                        headCheckIconWidth: 16,
                                                        headCheckIconHeight: 16,
                                                        headCheckIconLeftGap: 16,
                                                        headCheckIconRightGap: 16,
                                                        headSelectedNumColor: '#63a4ff',
                                                        headTotalNumColor: '#63a4ff',
                                                        inputVisible: true,
                                                        inputHeight: 38,
                                                        inputBackground: '#0f172a',
                                                        inputPlaceholderColor: '#64748b',
                                                        inputPadding: 8,
                                                        bodyBackground: '#1e293b',
                                                        bodyDisabledMaskColor: 'rgba(0,0,0,0.5)',
                                                        rowHeight: 36,
                                                        bodyFontSize: 14,
                                                        bodyTextColor: '#cbd5e1',
                                                        bodyCheckIconWidth: 14,
                                                        bodyCheckIconHeight: 14,
                                                        bodyCheckIconLeftGap: 8,
                                                        bodyCheckIconRightGap: 8,
                                                        transferButtonWidth: 40,
                                                        transferButtonHeight: 35,
                                                        transferButtonGap: 27,
                                                        transferButtonCornerRadius: 2,
                                                        transferButtonBorderWidth: 0,
                                                        transferButtonColor: 'rgba(145,175,255,0.30)',
                                                        hoverTransferButtonColor: '#63a4ff',
                                                        disabledTransferButtonColor: '#e84646',
                                                        transferHeadStyle: {
                                                          height: 36,
                                                          background: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(78,156,240,0.3) 12%, rgba(66,136,235,0.2) 88%, rgba(72,149,238,0.3) 100%)',
                                                          checkIconWidth: 14,
                                                          checkIconHeight: 14,
                                                          checkIconLeftGap: 8,
                                                          checkIconRightGap: 8,
                                                          sourceTitle: 'Source',
                                                          targetTitle: 'Target',
                                                          titleFont: '14px arial, sans-serif',
                                                          titleColor: '#ffffff',
                                                          selectedNumFont: '14px sans-serif, Arial',
                                                          selectedNumColor: 'rgba(255,255,255,0.5)',
                                                          totalNumFont: '14px sans-serif, Arial',
                                                          totalNumColor: 'rgba(255,255,255,0.5)',
                                                        },
                                                        transferInputStyle: {
                                                          visible: true,
                                                          height: 32,
                                                          background: 'rgba(39,100,179,0.15)',
                                                          padding: [8, 8, 8, 8] as [number, number, number, number],
                                                          placeholderLabelColor: 'rgba(163,215,255,0.6)',
                                                        },
                                                        transferBodyStyle: {
                                                          rowIcon: '',
                                                          background: 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)',
                                                          disabledMaskColor: 'rgba(0,0,0,0.5)',
                                                          font: '14px arial, sans-serif',
                                                          color: 'rgb(135,151,173)',
                                                          rowHeight: 36,
                                                          rowBackgroundPattern: [] as string[],
                                                          rowClipRadius: 0,
                                                          checkIconWidth: 14,
                                                          checkIconHeight: 14,
                                                          checkIconLeftGap: 8,
                                                          checkIconRightGap: 8,
                                                        },
                                                        transferEmptyStyle: {
                                                          offsetX: 0,
                                                          offsetY: 0,
                                                          label: '',
                                                          labelFont: '14px arial, sans-serif',
                                                          labelColor: '#64748b',
                                                          image: 'drawing.emptyList',
                                                          width: 130,
                                                          height: 135,
                                                        },
                                                        transferButtonStyle: {
                                                          leftTransferButton: '',
                                                          rightTransferButton: '',
                                                          color: '#5bb5f9',
                                                          gap: 27,
                                                          width: 40,
                                                          height: 35,
                                                          cornerRadius: 2,
                                                          borderWidth: 0,
                                                        },
                                                        transferHoverStyle: { cursor: 'pointer', transferButtonColor: '#7BC3FA' },
                                                        transferDisabledStyle: { cursor: 'not-allowed', transferButtonColor: 'rgba(120,128,136,0.2)' },
                                                        transferScrollbarStyle: {
                                                          scrollable: true,
                                                          pannable: true,
                                                          scrollbarColor: '#0097f7',
                                                          scrollbarGap: 0,
                                                          scrollbarWidth: 4,
                                                          scrollbarWidthAbsolute: false,
                                                          scrollbarInteractiveSize: 6,
                                                          scrollSpeed: 1,
                                                          autoHideScrollbar: false,
                                                          momentumScroll: true,
                                                          stopPropagation: false,
                                                          resetWhenClear: false,
                                                          padding: [0, 0, 0, 0] as [number, number, number, number],
                                                          trackStyle: { color: '', cornerRadius: 0, extendSize: 0 },
                                                          hoverStyle: { color: '' },
                                                          activeStyle: { color: '' },
                                                          autoScrollStyle: {
                                                            direction: '',
                                                            step: 1,
                                                            pauseWhenHover: true,
                                                            animationType: 'loop',
                                                            walkDistance: 20,
                                                            pauseDuration: 1000,
                                                          },
                                                        },
                                                        transferEventHandler: '',
                                                      }
                                                    : type === 'top-menu'
                                                      ? {
                                                          topMenuData: createDefaultTopMenuData(),
                                                          items: topMenuDataToFlatLabels(createDefaultTopMenuData()),
                                                        }
                                                    : type === 'category-nav'
                                                      ? {
                                                          categoryData: createDefaultCategoryData(),
                                                          categoryConfig: createDefaultCategoryConfig(),
                                                          items: categoryDataToItems(createDefaultCategoryData()),
                                                        }
                                                      : type === 'side-menu'
                                                        ? {
                                                            sideMenuData: createDefaultSideMenuData(),
                                                          sideMenuConfig: createDefaultSideMenuConfig(),
                                                          items: sideMenuDataToItems(createDefaultSideMenuData()),
                                                        }
                                                      : type === 'carousel'
                                                        ? {
                                                          padding: 30,
                                                          loop: false,
                                                          freeMode: false,
                                                          draggable: true,
                                                          vertical: false,
                                                          fadeOut: false,
                                                          fadeOutMaskColor: 'rgba(255,255,255,0.5)',
                                                          unLoopOverRange: 0,
                                                          gap: 100,
                                                          blurColor: '',
                                                          effectType: 'slide' as const,
                                                          effectScaleMin: 0.7,
                                                          effectEqualScale: false,
                                                          effectOffsetMax: 70,
                                                          effectRotateMax: 90,
                                                          carouselItemWidth: 400,
                                                          carouselItemHeight: 300,
                                                          carouselItemBackImage: '',
                                                          carouselItemBackground: 'rgba(201,219,255,0.05)',
                                                          carouselItemOpacity: 1,
                                                          carouselItemDraw: '',
                                                          labelVisible: true,
                                                          carouselLabelOffsetX: 0,
                                                          carouselLabelOffsetY: 0,
                                                          carouselItemStyles: [],
                                                          carouselItemLabelStyles: [],
                                                          paginationVisible: false,
                                                          paginationOffset: 15,
                                                          paginationIsIcon: true,
                                                          paginationIcon: '',
                                                          paginationIconWidth: 8,
                                                          paginationIconHeight: 8,
                                                          paginationIconGap: 15,
                                                          paginationIconCornerRadius: 6,
                                                          paginationIconColor: 'rgba(184,203,255,0.22)',
                                                          paginationCurrentFontSize: 20,
                                                          paginationCurrentPageLabelFont: '20px sans-serif, Arial',
                                                          paginationCurrentColor: 'rgb(0,186,255)',
                                                          paginationTotalPageLabelFont: '20px sans-serif, Arial',
                                                          paginationTotalColor: 'rgb(0,186,255)',
                                                          paginationSplitLabelFont: '20px sans-serif, Arial',
                                                          paginationSplitColor: 'rgb(0,186,255)',
                                                          carouselSelectPagOpacity: 1,
                                                          carouselSelectPagWidth: 12,
                                                          carouselSelectPagHeight: 12,
                                                          carouselSelectPagIcon: '',
                                                          carouselSelectPagColor: 'rgb(64,159,255)',
                                                          navigationVisible: true,
                                                          navigationAutoHide: false,
                                                          navigationIconBackground: '',
                                                          navigationIconBackCornerRadius: 16,
                                                          navigationIconWidth: 32,
                                                          navigationIconHeight: 32,
                                                          navigationIconOffset: 5,
                                                          navigationDefaultIconWidth: 16,
                                                          navigationDefaultIconHeight: 16,
                                                          navigationDefaultIconColor: 'rgb(101,129,163)',
                                                          navigationPreIcon: '',
                                                          navigationNextIcon: '',
                                                          carouselHoverCursor: 'pointer',
                                                          carouselHoverNavBg:
                                                            'linear-gradient(228deg, rgba(84,204,255,0.66) 0%, rgba(66,98,255,0.66) 100%)',
                                                          carouselHoverNavPreIcon: '',
                                                          carouselHoverNavNextIcon: '',
                                                          carouselHoverNavColor: 'rgba(196,218,255,0.82)',
                                                          carouselActiveNavBg:
                                                            'linear-gradient(228deg, rgb(84,204,255) 0%, rgb(66,98,255) 100%)',
                                                          carouselActiveNavPreIcon: '',
                                                          carouselActiveNavNextIcon: '',
                                                          carouselActiveNavColor: 'rgb(255,255,255)',
                                                          carouselDisabledCursor: 'not-allowed',
                                                          carouselDisabledNavBg: '',
                                                          carouselDisabledNavPreIcon: '',
                                                          carouselDisabledNavNextIcon: '',
                                                          carouselDisabledNavColor: 'rgb(84,85,99)',
                                                          autoSlide: false,
                                                          autoSlideTimeGap: 2000,
                                                          slideTime: 360,
                                                          toolTipEnabled: false,
                                                          toolTipFormatter: '',
                                                          getToolTipFormatter: '',
                                                          toolTipImage: '',
                                                          getToolTipSize: '',
                                                          getToolTipAttr: '',
                                                          carouselEventHandler: '',
                                                          items: ['page1', 'page2', 'page3'],
                                                          frameImages: [],
                                                        }
                                                      : undefined,
          ...(type === 'liquid'
            ? {
                stroke: '#ffffff',
                chartConfig: {
                  liquidShape: 'circle' as const,
                  liquidReverse: false,
                  liquidWaves: cloneLiquidWaves(),
                  liquidBorderStyle: cloneLiquidBorderStyle(),
                  liquidLabelStyle: normalizeLiquidLabelStyle(undefined),
                  liquidTransition: normalizeLiquidTransition(undefined),
                },
              }
            : {}),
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
              : type === 'line'
                ? '连线'
                : type === 'dash-line'
                  ? '虚线'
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
          state: getEditingIconState(),
          layerId: resolveActiveLayerId(get().document, get().activeLayerId),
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
                  ? '#e4e7ed'
                  : type === 'bus-line'
                    ? '#000000'
                  : type === 'line' || type === 'dash-line'
                    ? '#38bdf8'
                    : '#ffffff',
          cursor: type === 'hotspot' ? 'pointer' : undefined,
          strokeWidth: type === 'bus-line' ? 4 : type === 'line' || type === 'dash-line' ? 2 : type === 'fixed-area' ? 1 : 0,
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
          ...(type === 'dash-line'
            ? {
                dashEnabled: true,
                dashPattern: 'dashed' as const,
                dashWidth: 2,
                dashColor: '#38bdf8',
                dashOffset: 0,
              }
            : {}),
          ...(type === 'fixed-area'
            ? {
                widgetConfig: {
                  fillOpacity: 0,
                  shapeRepeatStretch: 'fill' as const,
                  shapeRepeatRotation: 0,
                  shapeFillClipPercentage: 1,
                  shapeFillClipDirection: 'top' as const,
                  shapeBorderPattern: [3, 3],
                  shapeDepth: 0,
                },
              }
            : {}),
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
          state: getEditingIconState(),
          layerId: resolveActiveLayerId(get().document, get().activeLayerId),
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
          cornerRadius: 0,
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
        const fallbackW = size?.width && size.width > 0 ? size.width : 160
        const fallbackH = size?.height && size.height > 0 ? size.height : 160
        const createNode = (rawW: number, rawH: number) => {
          const count = get().document.nodes2d.length
          const w = Math.max(1, Math.round(rawW))
          const h = Math.max(1, Math.round(rawH))
          const editingAssetId = useResourceStore.getState().editingAssetId
          const inheritedBindings =
            editingAssetId &&
            lastDeletedIconNodeTemplate &&
            lastDeletedIconNodeTemplate.assetId === editingAssetId &&
            lastDeletedIconNodeTemplate.type === 'image'
              ? structuredClone(lastDeletedIconNodeTemplate.bindings)
              : undefined
          if (editingAssetId && inheritedBindings !== undefined) {
            lastDeletedIconNodeTemplate = null
          }
          const node: Node2D = {
            id,
            name: name.trim() || '图片',
            type: 'image',
            state: getEditingIconState(),
            layerId: resolveActiveLayerId(get().document, get().activeLayerId),
            parentId: null,
            visible: true,
            locked: false,
            x: pos ? Math.round(pos.x - w / 2) : 110 + (count % 6) * 36,
            y: pos ? Math.round(pos.y - h / 2) : 95 + (count % 5) * 36,
            width: w,
            height: h,
            rotation: 0,
            fill: 'transparent',
            stroke: '#38bdf8',
            strokeWidth: 0,
            opacity: 1,
            cornerRadius: 0,
            text: name.trim() || '图片',
            fontSize: 12,
            sides: 6,
            value: 0,
            checked: true,
            dashFlow: false,
            imageUrl: url,
            iconName: blobKey ? `idb:${blobKey}` : undefined,
            ...(inheritedBindings && inheritedBindings.length > 0
              ? { bindings: inheritedBindings }
              : {}),
          }
          set((state) => ({
            selectedId: id,
            selectedIds: [id],
            document: { ...state.document, mode: '2d', nodes2d: [...state.document.nodes2d, node] },
          }))
        }
        if (!url) {
          createNode(fallbackW, fallbackH)
          return
        }
        void readImageNaturalSize(url).then((naturalSize) => {
          createNode(naturalSize?.width ?? fallbackW, naturalSize?.height ?? fallbackH)
        })
      },

      updateNode2D: (id, patch) => {
        const prevState = get()
        const prevNode = prevState.document.nodes2d.find((n) => n.id === id)
        const effectivePrevNode =
          prevState.studioMode === 'preview' && prevNode
            ? resolveEffectivePreviewNode(prevNode, prevState)
            : prevNode
        const valueDiff =
          prevState.studioMode === 'preview' && !suppressValueChangeEmit && effectivePrevNode
            ? detectNode2DValueChange(effectivePrevNode, patch)
            : null

        set((state) => {
          let optimisticUpdate: Partial<Pick<StudioState, 'optimisticNodePatches'>> = {}
          if (
            state.studioMode === 'preview' &&
            !suppressValueChangeEmit &&
            valueDiff &&
            prevNode &&
            nodeHasAnyDatasetBinding(prevNode)
          ) {
            const optPatch: Partial<Node2D> = { ...(state.optimisticNodePatches[id] ?? {}) }
            if (patch.checked !== undefined) optPatch.checked = patch.checked
            if (patch.value !== undefined) optPatch.value = patch.value
            if (patch.selectedOption !== undefined) optPatch.selectedOption = patch.selectedOption
            if (patch.text !== undefined) optPatch.text = patch.text
            if (Object.keys(optPatch).length > 0) {
              optimisticUpdate = {
                optimisticNodePatches: {
                  ...state.optimisticNodePatches,
                  [id]: optPatch,
                },
              }
            }
          }

          const nodes = state.document.nodes2d
          const target = nodes.find((n) => n.id === id)
          if (!target || target.type !== 'group2d') {
            let nextPatch = patch
            if (
              target &&
              Array.isArray(target.points) &&
              !patch.points &&
              (patch.width !== undefined || patch.height !== undefined) &&
              (target.type === 'bus-line' || target.type === 'pipe2d' || target.type === 'irregular')
            ) {
              const oldW = Math.max(1, target.width)
              const oldH = Math.max(1, target.height)
              const newW = patch.width ?? oldW
              const newH = patch.height ?? oldH
              const sx = newW / oldW
              const sy = newH / oldH
              if (Number.isFinite(sx) && Number.isFinite(sy) && (sx !== 1 || sy !== 1)) {
                nextPatch = {
                  ...patch,
                  points: target.points.map(([px, py]) => [
                    Math.round(px * sx * 100) / 100,
                    Math.round(py * sy * 100) / 100,
                  ]),
                }
              }
            }
            return {
              ...optimisticUpdate,
              document: {
                ...state.document,
                nodes2d: nodes.map((n) => (n.id === id ? { ...n, ...nextPatch } : n)),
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
                if (patch.layerId !== undefined) next.layerId = patch.layerId
                if (patch.visible !== undefined) next.visible = patch.visible
                if (patch.locked !== undefined) next.locked = patch.locked
                return next
              }),
            },
          }
        })

        if (valueDiff && prevNode) {
          suppressValueChangeEmit = true
          try {
            get().triggerNodeEvents(id, 'valueChange', {
              kind: 'change',
              type: 'change',
              property: valueDiff.property,
              oldValue: valueDiff.oldValue,
              newValue: valueDiff.newValue,
              value: valueDiff.newValue,
            })
          } finally {
            suppressValueChangeEmit = false
          }
        }
      },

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
          const editingAssetId = useResourceStore.getState().editingAssetId
          const removedTarget = nodes.find((node) => node.id === id)
          if (editingAssetId && removedTarget?.type === 'image' && removedTarget.bindings?.length) {
            lastDeletedIconNodeTemplate = {
              assetId: editingAssetId,
              type: removedTarget.type,
              bindings: structuredClone(removedTarget.bindings),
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
          stroke: '#ffffff',
          strokeWidth: 0,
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
          const nodes = state.document.nodes2d
          const index = nodes.findIndex((n) => n.id === id)
          if (index < 0) return state
          const target = nodes[index]!
          if (dir === 'front') {
            return {
              document: { ...state.document, nodes2d: [...nodes.filter((n) => n.id !== id), target] },
            }
          }
          if (dir === 'back') {
            return {
              document: { ...state.document, nodes2d: [target, ...nodes.filter((n) => n.id !== id)] },
            }
          }
          const swapIndex = dir === 'up' ? Math.min(nodes.length - 1, index + 1) : Math.max(0, index - 1)
          if (swapIndex === index) return state
          const next = [...nodes]
          ;[next[index], next[swapIndex]] = [next[swapIndex]!, next[index]!]
          return { document: { ...state.document, nodes2d: next } }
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
          const styleKeys: Array<keyof Node2D> = [
            'fill', 'stroke', 'strokeWidth', 'opacity', 'cornerRadius',
            'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'textAlign', 'textColor',
            'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'imageUrl',
            'lineHeight', 'letterSpacing', 'borderDashPattern',
          ]
          const node2d: Partial<Node2D> = {}
          for (const key of styleKeys) {
            const value = n[key]
            if (value !== undefined) (node2d as Record<string, unknown>)[key] = structuredClone(value)
          }
          return {
            copiedStyle: { fill: n.fill, stroke: n.stroke, node2d },
            toastMessage: `已复制「${n.name}」的样式`,
          }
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
          if (state.document.mode === '2d' && (style.fill || style.stroke || style.node2d)) {
            return {
              toastMessage: '已粘贴 2D 样式',
              document: {
                ...state.document,
                nodes2d: state.document.nodes2d.map((n) =>
                  n.id === id
                    ? {
                        ...n,
                        ...(style.node2d ? structuredClone(style.node2d) : {}),
                        ...(style.fill !== undefined ? { fill: style.fill } : {}),
                        ...(style.stroke !== undefined ? { stroke: style.stroke } : {}),
                      }
                    : n,
                ),
              },
            }
          }
          return state
        }),

      toggleTextMask: () =>
        set((state) => ({
          maskText: !state.maskText,
          toastMessage: state.maskText ? '已恢复文本显示' : '已开启文本脱敏',
        })),

      splitSelectedSegments2D: () =>
        set((state) => {
          const ids = state.selectedIds.length > 0 ? state.selectedIds : state.selectedId ? [state.selectedId] : []
          if (ids.length === 0) return state
          const stamp = Date.now().toString(36)
          const piecesBySource = new Map<string, Node2D[]>()
          const nextSelected: string[] = []
          for (const id of ids) {
            const node = state.document.nodes2d.find((n) => n.id === id)
            if (!node) continue
            const segments = getNodeSegments(node)
            if (segments.length < 2) continue
            const simpleTransform =
              (node.rotation ?? 0) === 0 &&
              (node.scaleX ?? 1) === 1 &&
              (node.scaleY ?? 1) === 1 &&
              node.anchorX === undefined &&
              node.anchorY === undefined
            const pieces = segments.map(([a, b], idx) => {
              const piece = structuredClone(node)
              piece.id = `${node.id}-seg-${stamp}-${idx}`
              piece.name = `${node.name} 线段 ${idx + 1}`
              piece.parentId = node.parentId ?? null
              if (simpleTransform) {
                const minX = Math.min(a[0], b[0])
                const minY = Math.min(a[1], b[1])
                const maxX = Math.max(a[0], b[0])
                const maxY = Math.max(a[1], b[1])
                piece.x = node.x + minX
                piece.y = node.y + minY
                piece.width = Math.max(8, Math.round(maxX - minX))
                piece.height = Math.max(8, Math.round(maxY - minY))
                piece.points = [
                  [a[0] - minX, a[1] - minY],
                  [b[0] - minX, b[1] - minY],
                ]
              } else {
                piece.points = [a, b]
              }
              if (node.type === 'irregular') {
                piece.closePath = false
                if (piece.arcClose !== undefined) piece.arcClose = false
              }
              nextSelected.push(piece.id)
              return piece
            })
            piecesBySource.set(node.id, pieces)
          }
          if (piecesBySource.size === 0) return { toastMessage: '所选组件没有可拆解的线段' }
          const nodes2d = state.document.nodes2d.flatMap((node) => piecesBySource.get(node.id) ?? [node])
          return {
            document: { ...state.document, nodes2d },
            selectedIds: nextSelected,
            selectedId: nextSelected[nextSelected.length - 1] ?? null,
            toastMessage: `已拆解为 ${nextSelected.length} 条线段`,
          }
        }),

      adjustNodesColors2D: (ids, adjustment) =>
        set((state) => {
          if (ids.length === 0) return state
          if (adjustment.hue === 0 && adjustment.saturation === 0 && adjustment.lightness === 0) {
            return { toastMessage: '未调整颜色参数' }
          }
          let changed = false
          const idSet = new Set(ids)
          const nodes2d = state.document.nodes2d.map((node) => {
            if (!idSet.has(node.id)) return node
            const next = adjustNodeColors(node as unknown as Record<string, unknown>, adjustment) as unknown as Node2D
            if (next !== node) {
              changed = true
              return next
            }
            return node
          })
          if (!changed) return { toastMessage: '所选组件没有可调整的颜色属性' }
          return {
            document: { ...state.document, nodes2d },
            toastMessage: '已应用色相/饱和度',
          }
        }),

      toggleAloneShow: (ids) =>
        set((state) => {
          if (state.aloneShowIds) return { aloneShowIds: null, toastMessage: '已恢复全部显示' }
          const picked = ids && ids.length > 0
            ? ids
            : state.selectedIds.length > 0
              ? state.selectedIds
              : state.selectedId
                ? [state.selectedId]
                : []
          if (picked.length === 0) return state
          return { aloneShowIds: [...picked], toastMessage: '已独立显示选中组件' }
        }),

      toggleFreezeOthers: (ids) =>
        set((state) => {
          if (state.frozenOtherIds) return { frozenOtherIds: null, toastMessage: '已解冻其他组件' }
          const picked = ids && ids.length > 0
            ? ids
            : state.selectedIds.length > 0
              ? state.selectedIds
              : state.selectedId
                ? [state.selectedId]
                : []
          if (picked.length === 0) return state
          return { frozenOtherIds: [...picked], toastMessage: '已冻结其他组件' }
        }),

      invertSelection: () =>
        set((state) => {
          const current = new Set(state.selectedIds.length > 0 ? state.selectedIds : state.selectedId ? [state.selectedId] : [])
          const allIds = state.document.nodes2d
            .filter((n) => n.visible && n.selectable !== false && n.type !== 'edge2d')
            .map((n) => n.id)
          const nextIds = allIds.filter((id) => !current.has(id))
          return {
            selectedIds: nextIds,
            selectedId: nextIds[nextIds.length - 1] ?? null,
            toastMessage: `已反选 ${nextIds.length} 个组件`,
          }
        }),

      extractVariable: () =>
        set((state) => {
          const ids = state.selectedIds.length > 0 ? state.selectedIds : state.selectedId ? [state.selectedId] : []
          const target = state.document.nodes2d.find((n) => ids.includes(n.id))
          if (!target) return state
          const text = (target.text ?? target.name ?? '').trim()
          const numeric = text !== '' && Number.isFinite(Number(text))
          const keyBase = text || target.name || 'value'
          const slug = keyBase
            .toLowerCase()
            .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, '_')
            .replace(/^_+|_+$/g, '') || 'value'
          const existing = target.customProperties ?? []
          let key = slug
          let n = 1
          while (existing.some((p) => p.key === key)) {
            n += 1
            key = `${slug}_${n}`
          }
          const prop: NonNullable<Node2D['customProperties']>[number] = {
            key,
            label: key,
            type: numeric ? 'number' : 'string',
            value: numeric ? Number(text) : text,
            bindable: true,
            accessType: 'output',
          }
          return {
            toastMessage: `已从「${target.name}」提取变量 a:${key}`,
            document: {
              ...state.document,
              nodes2d: state.document.nodes2d.map((node) =>
                node.id === target.id
                  ? { ...node, customProperties: [...existing, prop] }
                  : node,
              ),
            },
          }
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

// 注册全局 2D 组件事件运行时钩子，让 engine-2d 任意组件调用 runNodeComponentEvent 时自动获得完整 ScadaRuntime (rt)
registerComponentEventRuntimeHook((node, eventPayload, code, fallbackView) => {
  const host = buildStudioRuntimeHost(useStudioStore.getState, useStudioStore.setState)
  executeCanvas2DDrawingEvent(host, node, eventPayload, code, fallbackView)
})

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
