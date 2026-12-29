import type {
  Camera3DSpec,
  CameraBookmark,
  Environment3DSpec,
  KeyframeTrack,
  Node3D,
  NodeEventTrigger,
  SceneLayer,
  Transform3D,
  Vec3,
} from '@twin-studio/schema'

export type TransformToolMode = 'translate' | 'rotate' | 'scale'
export type TransformSpace = 'world' | 'local'

export interface PerfStats3D {
  fps: number
  drawCalls: number
  triangles: number
}

export interface Viewport3DCaptureOptions {
  width?: number
  height?: number
}

export type Viewport3DCaptureFn = (options?: Viewport3DCaptureOptions) => string

export interface Viewport3DProps {
  nodes: Node3D[]
  camera: Camera3DSpec
  environment: Environment3DSpec
  mode: 'edit' | 'preview'
  selectedId: string | null
  selectedIds?: string[]
  layers?: SceneLayer[]
  animations?: KeyframeTrack[]
  animationPlaying?: boolean
  animationTime?: number
  transformMode: TransformToolMode
  transformSpace: TransformSpace
  snapEnabled: boolean
  roamActive?: boolean
  firstPerson?: boolean
  roamPath?: Vec3[]
  activeBookmark?: CameraBookmark | null
  measureActive?: boolean
  measurePoints?: Vec3[]
  onMeasurePoint?: (pt: Vec3) => void
  /**
   * 3D 组件放入模式：传入模板节点后进入放入模式（鼠标位置显示半透明预览，
   * 点击场景创建，按住拖动按组件类型调整尺寸或专属参数）。
   */
  placementTemplate?: Node3D | null
  /** 放入完成回调，参数为已在场景中定位并应用拖动调整的最终节点 */
  onPlace3D?: (node: Node3D) => void
  /** 取消放入模式（右键或 Esc） */
  onCancelPlace3D?: () => void
  /** 选中路径组件后拖动控制点调整路径点（局部坐标） */
  onPathPointsChange?: (id: string, points: Vec3[]) => void
  onSelect: (id: string | null, multi?: boolean) => void
  onTransformChange: (id: string, transform: Transform3D) => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger) => void
  onCaptureReady?: (capture: Viewport3DCaptureFn) => void
  onCameraQueryReady?: (query: () => { position: Vec3; target: Vec3 }) => void
  onExportGlbReady?: (exportGlb: () => Promise<Blob>) => void
  onPerfStats?: (stats: PerfStats3D) => void
}

export interface EngineCallbacks {
  onSelect: (id: string | null, multi?: boolean) => void
  onTransformChange: (id: string, transform: Transform3D) => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger) => void
  onMeasurePoint?: (pt: Vec3) => void
  onPerfStats?: (stats: PerfStats3D) => void
  onCaptureReady?: (fn: Viewport3DCaptureFn) => void
  onCameraQueryReady?: (fn: () => { position: Vec3; target: Vec3 }) => void
  onExportGlbReady?: (fn: () => Promise<Blob>) => void
}
