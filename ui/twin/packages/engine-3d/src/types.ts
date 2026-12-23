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
