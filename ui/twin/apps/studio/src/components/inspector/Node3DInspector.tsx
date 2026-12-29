import { useEffect, useState, type ReactNode } from 'react'

import { GradientColorPicker } from '@twin-studio/engine-2d'
import { createDefaultMaterial } from '@twin-studio/schema'

import { NumberInput } from '@/components/NumberInput'
import { CollapsibleInspectorGroup, compactSelectClass } from '@/components/inspector/common'
import { useI18n } from '@/providers/I18nProvider'

import type {
  Device3DKind,
  Environment3DSpec,
  Node3D,
  Node3DType,
  PbrMaterialSpec,
  SceneLayer,
  Transform3D,
  Vec3,
} from '@twin-studio/schema'

const INPUT_CLASS =
  'h-7 w-full rounded border border-slate-700 bg-slate-950 px-2 text-[11px] text-slate-100 outline-none focus:border-sky-500'

const MATERIAL_TYPES: ReadonlySet<Node3DType> = new Set<Node3DType>([
  'box',
  'sphere',
  'cylinder',
  'cone',
  'torus',
  'capsule',
  'plane',
  'wall',
  'floor',
  'pipe',
  'cad-extrude',
  'bim-storey',
  'csg-mesh',
  'text3d',
  'flag',
  'floating',
  'dissolve',
  'lightning',
  'lod-node',
  'shape-polygon',
  'rect',
  'rounded-rect',
  'star',
  'triangle',
  'right-triangle',
  'parallelogram',
  'trapezoid',
  'point-cloud',
  'video-fusion',
  'geo-wall',
  'window',
  'door',
  'stairs',
  'roof',
])

const SHAPE_DIMENSION_FIELDS: Partial<
  Record<Node3DType, Array<{ key: 'width' | 'height' | 'depth' | 'radius' | 'tube' | 'extrudeDepth'; zh: string; en: string; step?: number }>>
> = {
  box: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '深度', en: 'Depth' },
  ],
  wall: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '厚度', en: 'Thickness' },
  ],
  floor: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '深度', en: 'Depth' },
  ],
  plane: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '深度', en: 'Depth' },
  ],
  sphere: [{ key: 'radius', zh: '半径', en: 'Radius' }],
  cylinder: [
    { key: 'radius', zh: '半径', en: 'Radius' },
    { key: 'height', zh: '高度', en: 'Height' },
  ],
  cone: [
    { key: 'radius', zh: '半径', en: 'Radius' },
    { key: 'height', zh: '高度', en: 'Height' },
  ],
  capsule: [
    { key: 'radius', zh: '半径', en: 'Radius' },
    { key: 'height', zh: '高度', en: 'Height' },
  ],
  torus: [
    { key: 'radius', zh: '主半径', en: 'Radius' },
    { key: 'tube', zh: '管径', en: 'Tube' },
  ],
  pipe: [{ key: 'radius', zh: '管径', en: 'Radius' }],
  'cad-extrude': [{ key: 'extrudeDepth', zh: '拉伸深度', en: 'Extrude Depth' }],
  'bim-storey': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '层高', en: 'Height' },
    { key: 'depth', zh: '深度', en: 'Depth' },
  ],
  clipbox: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '深度', en: 'Depth' },
  ],
  'video-panel': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
  ],
  rect: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  'rounded-rect': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  star: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  triangle: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  'right-triangle': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  parallelogram: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  trapezoid: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  'shape-polygon': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '高度', en: 'Height' },
  ],
  'point-cloud': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '深度', en: 'Depth' },
  ],
  'video-fusion': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
  ],
  'zone-region': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'depth', zh: '长度', en: 'Length' },
  ],
  mirror: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
  ],
  'geo-wall': [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '厚度', en: 'Thickness' },
  ],
  window: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '框厚', en: 'Frame Depth' },
  ],
  door: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '门厚', en: 'Door Thickness' },
  ],
  stairs: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '梯段长', en: 'Run Length' },
  ],
  roof: [
    { key: 'width', zh: '宽度', en: 'Width' },
    { key: 'height', zh: '高度', en: 'Height' },
    { key: 'depth', zh: '深度', en: 'Depth' },
  ],
  road: [{ key: 'width', zh: '路面宽度', en: 'Road Width' }],
  fence: [{ key: 'height', zh: '围栏高度', en: 'Fence Height' }],
}

const NODE_TYPE_LABELS: Record<Node3DType, [string, string]> = {
  group: ['组合节点', 'Group'],
  box: ['六面体', 'Box'],
  sphere: ['球体', 'Sphere'],
  cylinder: ['圆柱体', 'Cylinder'],
  cone: ['圆锥体', 'Cone'],
  torus: ['圆环体', 'Torus'],
  plane: ['平面', 'Plane'],
  capsule: ['胶囊体', 'Capsule'],
  wall: ['墙体', 'Wall'],
  floor: ['地面', 'Floor'],
  pipe: ['管道', 'Pipe'],
  billboard: ['公告牌', 'Billboard'],
  clipbox: ['剖切盒', 'Clip Box'],
  light: ['灯光', 'Light'],
  model: ['外部模型', 'Model'],
  'cad-extrude': ['CAD 拉伸', 'CAD Extrude'],
  'bim-storey': ['BIM 楼层', 'BIM Storey'],
  'csg-mesh': ['CSG 布尔体', 'CSG Mesh'],
  water: ['水面', 'Water'],
  particle: ['粒子特效', 'Particles'],
  vegetation: ['植被', 'Vegetation'],
  'video-panel': ['视频面板', 'Video Panel'],
  text3d: ['3D 文字', 'Text 3D'],
  splat: ['高斯泼溅', 'Gaussian Splat'],
  'gis-earth': ['GIS 地球', 'GIS Earth'],
  'gis-geojson': ['GIS 建筑群', 'GIS GeoJSON'],
  'gis-3dtiles': ['GIS 3D Tiles', 'GIS 3D Tiles'],
  'gis-flyline': ['GIS 飞线', 'GIS Flyline'],
  'gis-flood': ['GIS 淹没面', 'GIS Flood'],
  heatmap3d: ['3D 热力图', 'Heatmap 3D'],
  chart3d: ['3D 图表', 'Chart 3D'],
  cloner: ['克隆阵列', 'Cloner'],
  'trail-path': ['轨迹路径', 'Trail Path'],
  webview3d: ['3D 网页面板', 'WebView 3D'],
  lightning: ['闪电', 'Lightning'],
  dissolve: ['溶解特效', 'Dissolve'],
  flag: ['旗帜', 'Flag'],
  floating: ['浮动体', 'Floating'],
  cloud: ['云朵', 'Cloud'],
  'lod-node': ['LOD 节点', 'LOD Node'],
  device3d: ['3D 预制设备', 'Device 3D'],
  'video-wall': ['视频墙', 'Video Wall'],
  'orbit-track': ['轨道环绕', 'Orbit Track'],
  hotspot3d: ['3D 热点', 'Hotspot 3D'],
  audio3d: ['3D 音频源', 'Audio 3D'],
  polyline: ['连线', 'Polyline'],
  'shape-polygon': ['不规则图形', 'Polygon'],
  rect: ['矩形', 'Rectangle'],
  'rounded-rect': ['圆角矩形', 'Rounded Rect'],
  star: ['五角星', 'Star'],
  triangle: ['三角形', 'Triangle'],
  'right-triangle': ['直角三角形', 'Right Triangle'],
  parallelogram: ['平行四边形', 'Parallelogram'],
  trapezoid: ['梯形', 'Trapezoid'],
  'point-cloud': ['点云', 'Point Cloud'],
  'gif-panel': ['GIF', 'GIF'],
  'frame-seq': ['序列帧', 'Frame Sequence'],
  'sprite-sheet': ['雪碧图', 'Sprite Sheet'],
  'video-fusion': ['视频融合', 'Video Fusion'],
  'camera-projection': ['监控投影', 'Camera Projection'],
  'projection-model': ['投影模型', 'Projection Model'],
  'video-projection': ['视频投影', 'Video Projection'],
  'zone-region': ['分区', 'Zone Region'],
  'flow-light': ['流光', 'Flow Light'],
  mirror: ['镜面', 'Mirror'],
  'text-panel': ['文本框', 'Text Panel'],
  carousel: ['轮播图', 'Carousel'],
  'space-orbit': ['太空轨道', 'Space Orbit'],
  'geo-wall': ['几何墙面', 'Geometric Wall'],
  window: ['窗户', 'Window'],
  door: ['门', 'Door'],
  stairs: ['楼梯', 'Stairs'],
  roof: ['屋顶', 'Roof'],
  road: ['公路', 'Road'],
  fence: ['电子围栏', 'Electric Fence'],
}

const DEVICE_KIND_LABELS: Record<Device3DKind, [string, string]> = {
  'server-rack': ['服务器机柜', 'Server Rack'],
  'precision-ac': ['精密空调', 'Precision AC'],
  'cooling-tower': ['冷却塔', 'Cooling Tower'],
  'transformer-3d': ['干式变压器', 'Transformer'],
  'battery-cab': ['电池储能柜', 'Battery Cabinet'],
  'robot-arm': ['机械臂', 'Robot Arm'],
  'agv-bot': ['AGV 小车', 'AGV Bot'],
  'ptz-camera': ['云台摄像机', 'PTZ Camera'],
  'smart-pole': ['智慧灯杆', 'Smart Pole'],
  'storage-tank': ['储罐', 'Storage Tank'],
  'solar-unit': ['光伏组件', 'Solar Unit'],
  generator: ['柴油发电机', 'Generator'],
}

const DEVICE_KINDS: Device3DKind[] = [
  'server-rack',
  'precision-ac',
  'cooling-tower',
  'transformer-3d',
  'battery-cab',
  'robot-arm',
  'agv-bot',
  'ptz-camera',
  'smart-pole',
  'storage-tank',
  'solar-unit',
  'generator',
]

function formatColorDisplay(value: string): string {
  const trimmed = value.trim()
  if (trimmed.toLowerCase().includes('gradient')) return ''
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    const r = parseInt(trimmed.slice(1, 3), 16)
    const g = parseInt(trimmed.slice(3, 5), 16)
    const b = parseInt(trimmed.slice(5, 7), 16)
    return `rgba(${r}, ${g}, ${b}, 1)`
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = parseInt(trimmed[1]! + trimmed[1]!, 16)
    const g = parseInt(trimmed[2]! + trimmed[2]!, 16)
    const b = parseInt(trimmed[3]! + trimmed[3]!, 16)
    return `rgba(${r}, ${g}, ${b}, 1)`
  }
  return trimmed
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-2">
      <span className="truncate text-[11px] text-slate-400" title={label}>
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
}) {
  return (
    <Field label={label}>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASS}
      />
    </Field>
  )
}

function TextAreaField({
  label,
  value,
  onChange,
  minHeight = 60,
}: {
  label: string
  value: string
  onChange: (next: string) => void
  minHeight?: number
}) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-slate-400" title={label}>
        {label}
      </div>
      <textarea
        value={value}
        style={{ minHeight }}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  )
}

function NumberField({
  label,
  value,
  onChange,
  step = 0.1,
  min,
  max,
  suffix,
}: {
  label: string
  value: number
  onChange: (next: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-1.5">
        <NumberInput
          value={Number(value.toFixed(3))}
          step={step}
          min={min}
          max={max}
          onChange={(e) => {
            const next = Number(e.target.value)
            if (Number.isNaN(next)) return
            let clamped = next
            if (min !== undefined) clamped = Math.max(min, clamped)
            if (max !== undefined) clamped = Math.min(max, clamped)
            onChange(clamped)
          }}
          className={INPUT_CLASS}
        />
        {suffix ? <span className="shrink-0 text-[10px] text-slate-500">{suffix}</span> : null}
      </div>
    </Field>
  )
}

function SliderField({
  label,
  value,
  onChange,
  min,
  max,
  step = 0.01,
  display,
}: {
  label: string
  value: number
  onChange: (next: number) => void
  min: number
  max: number
  step?: number
  display?: (value: number) => string
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span className="truncate" title={label}>
          {label}
        </span>
        <span className="text-slate-300">{display ? display(value) : value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-500"
      />
    </div>
  )
}

function ToggleField({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-sky-500" />
      <span>{label}</span>
    </label>
  )
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <GradientColorPicker
          value={value}
          onChange={onChange}
          className="h-6 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
        <span className="min-w-0 flex-1 truncate text-[10px] text-slate-500" title={formatColorDisplay(value) || value}>
          {formatColorDisplay(value) || value}
        </span>
      </div>
    </Field>
  )
}

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  title,
}: {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (next: T) => void
  title?: string
}) {
  return (
    <Field label={label}>
      <select
        value={value}
        title={title ?? value}
        onChange={(e) => onChange(e.target.value as T)}
        className={compactSelectClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  )
}

function Vec3Field({
  label,
  value,
  onChange,
  step = 0.1,
  displayScale = 1,
  suffix,
}: {
  label: string
  value: Vec3
  onChange: (next: Vec3) => void
  step?: number
  displayScale?: number
  suffix?: string
}) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-slate-400" title={label}>
        {label}
        {suffix ? <span className="ml-1 text-[10px] text-slate-500">{suffix}</span> : null}
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {(['X', 'Y', 'Z'] as const).map((axis, index) => (
          <label key={axis} className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5">
            <span className="text-[10px] font-semibold text-slate-500">{axis}</span>
            <NumberInput
              step={step}
              value={Number(((value[index] ?? 0) * displayScale).toFixed(3))}
              onChange={(e) => {
                const parsed = Number(e.target.value)
                if (Number.isNaN(parsed)) return
                const next: Vec3 = [value[0], value[1], value[2]]
                next[index] = parsed / displayScale
                onChange(next)
              }}
              className="w-full bg-transparent py-1 text-[11px] text-slate-100 outline-none"
            />
          </label>
        ))}
      </div>
    </div>
  )
}

function JsonVecArrayField({
  label,
  value,
  onChange,
  dimensions,
}: {
  label: string
  value: Array<number[]>
  onChange: (next: number[][]) => void
  dimensions: number
}) {
  const [draft, setDraft] = useState(() => JSON.stringify(value))
  useEffect(() => {
    setDraft(JSON.stringify(value))
  }, [value])
  const commit = (raw: string) => {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return
      const valid = parsed.every(
        (item) => Array.isArray(item) && item.length >= dimensions && item.every((n) => typeof n === 'number' && Number.isFinite(n)),
      )
      if (!valid) return
      onChange(parsed as number[][])
    } catch {
      // keep current array when JSON is invalid
    }
  }
  return (
    <TextAreaField
      label={label}
      value={draft}
      minHeight={54}
      onChange={(next) => {
        setDraft(next)
        commit(next)
      }}
    />
  )
}

function SlidesField({
  label,
  value,
  onChange,
}: {
  label: string
  value: Array<{ url: string; title: string }>
  onChange: (next: Array<{ url: string; title: string }>) => void
}) {
  const [draft, setDraft] = useState(() => JSON.stringify(value, null, 2))
  useEffect(() => {
    setDraft(JSON.stringify(value, null, 2))
  }, [value])
  const commit = (raw: string) => {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return
      const valid = parsed.every((item) => {
        if (typeof item !== 'object' || item === null) return false
        const record = item as { url?: unknown; title?: unknown }
        return typeof record.url === 'string' && typeof record.title === 'string'
      })
      if (!valid) return
      onChange(parsed as Array<{ url: string; title: string }>)
    } catch {
      // keep current slides when JSON is invalid
    }
  }
  return (
    <TextAreaField
      label={label}
      value={draft}
      minHeight={90}
      onChange={(next) => {
        setDraft(next)
        commit(next)
      }}
    />
  )
}

function TextureUploadField({
  label,
  url,
  onChange,
  locale,
}: {
  label: string
  url: string | undefined
  onChange: (next: string | undefined) => void
  locale: string
}) {
  const en = locale === 'en-US'
  const uploadText = en ? 'Upload image (PNG / JPG)' : '上传贴图 (PNG / JPG)'
  const boundText = en ? 'Bound (click to replace)' : '已绑定贴图（点击更换）'
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-400">{label}</span>
        {url ? (
          <button type="button" onClick={() => onChange(undefined)} className="text-[10px] text-red-400 hover:underline">
            {en ? 'Clear' : '清除'}
          </button>
        ) : null}
      </div>
      <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-sky-400 hover:border-sky-500">
        {url ? boundText : uploadText}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onChange(URL.createObjectURL(file))
            e.target.value = ''
          }}
        />
      </label>
    </div>
  )
}

export interface Node3DInspectorProps {
  node: Node3D
  nodes: Node3D[]
  layers: SceneLayer[]
  updateNode: (patch: Partial<Node3D>) => void
  updateTransform: (transform: Transform3D) => void
  updateMaterial: (patch: Partial<PbrMaterialSpec>) => void
  onOpenMaterialModal: () => void
}

export function Node3DInspector({
  node,
  nodes,
  layers,
  updateNode,
  updateTransform,
  updateMaterial,
  onOpenMaterialModal,
}: Node3DInspectorProps) {
  const { locale } = useI18n()
  const en = locale === 'en-US'
  const T = (zh: string, enText: string) => (en ? enText : zh)
  const typeLabel = NODE_TYPE_LABELS[node.type]
  const geometry = node.geometry ?? {}
  const material = node.material ?? createDefaultMaterial()
  const parentOptions = nodes.filter((n) => n.id !== node.id)

  const patchGeometry = (patch: Partial<NonNullable<Node3D['geometry']>>) => {
    updateNode({ geometry: { ...node.geometry, ...patch } })
  }

  const renderShapeDimensions = () => {
    const fields = SHAPE_DIMENSION_FIELDS[node.type]
    if (!fields) return null
    return (
      <CollapsibleInspectorGroup title={T('几何尺寸', 'Dimensions')}>
        {fields.map((field) => (
          <NumberField
            key={field.key}
            label={en ? field.en : field.zh}
            value={geometry[field.key] ?? 2}
            step={field.step ?? 0.1}
            min={0.01}
            onChange={(next) => patchGeometry({ [field.key]: next })}
          />
        ))}
        {node.type === 'pipe' ? (
          <JsonVecArrayField
            label={T('路径点 (JSON)', 'Path Points (JSON)')}
            value={(geometry.points ?? [[-4, 0, 0], [4, 1, 2]]) as number[][]}
            dimensions={3}
            onChange={(points) => patchGeometry({ points: points as Vec3[] })}
          />
        ) : null}
        {node.type === 'cad-extrude' ? (
          <JsonVecArrayField
            label={T('轮廓点 (JSON)', 'Contour Points (JSON)')}
            value={(geometry.contour ?? [[-1.5, -1], [1.5, -1], [1.5, 1], [-1.5, 1]]) as number[][]}
            dimensions={2}
            onChange={(contour) => patchGeometry({ contour: contour as Array<[number, number]> })}
          />
        ) : null}
      </CollapsibleInspectorGroup>
    )
  }

  const renderMaterial = () => {
    if (!MATERIAL_TYPES.has(node.type)) return null
    return (
      <CollapsibleInspectorGroup
        title={T('PBR 材质', 'PBR Material')}
        badge={node.material ? undefined : T('默认', 'Default')}
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onOpenMaterialModal}
            className="rounded bg-sky-600/20 px-2 py-0.5 text-[11px] text-sky-300 hover:bg-sky-600/30"
          >
            {T('节点材质编辑器', 'Node Material Editor')}
          </button>
        </div>
        <ColorField
          label={T('基础颜色', 'Base Color')}
          value={material.color}
          onChange={(color) => updateMaterial({ color })}
        />
        <TextureUploadField
          label={T('漫反射贴图', 'Albedo Texture')}
          url={material.mapUrl}
          locale={locale}
          onChange={(mapUrl) => updateMaterial({ mapUrl })}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <NumberField
            label={T('UV-X', 'UV-X')}
            value={material.uvRepeat[0]}
            min={0.01}
            step={0.1}
            onChange={(v) => updateMaterial({ uvRepeat: [v, material.uvRepeat[1]] })}
          />
          <NumberField
            label={T('UV-Y', 'UV-Y')}
            value={material.uvRepeat[1]}
            min={0.01}
            step={0.1}
            onChange={(v) => updateMaterial({ uvRepeat: [material.uvRepeat[0], v] })}
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <NumberField
            label={T('UV 偏移 X', 'UV Offset X')}
            value={material.uvOffset[0]}
            step={0.05}
            onChange={(v) => updateMaterial({ uvOffset: [v, material.uvOffset[1]] })}
          />
          <NumberField
            label={T('UV 偏移 Y', 'UV Offset Y')}
            value={material.uvOffset[1]}
            step={0.05}
            onChange={(v) => updateMaterial({ uvOffset: [material.uvOffset[0], v] })}
          />
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <TextureUploadField
            label={T('法线贴图', 'Normal Map')}
            url={material.normalMapUrl}
            locale={locale}
            onChange={(normalMapUrl) => updateMaterial({ normalMapUrl })}
          />
          <TextureUploadField
            label={T('粗糙度贴图', 'Roughness Map')}
            url={material.roughnessMapUrl}
            locale={locale}
            onChange={(roughnessMapUrl) => updateMaterial({ roughnessMapUrl })}
          />
          <TextureUploadField
            label={T('AO 贴图', 'AO Map')}
            url={material.aoMapUrl}
            locale={locale}
            onChange={(aoMapUrl) => updateMaterial({ aoMapUrl })}
          />
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <ToggleField
            label={T('双面渲染', 'Double Sided')}
            checked={material.doubleSided}
            onChange={(doubleSided) => updateMaterial({ doubleSided })}
          />
          <ToggleField
            label={T('线框', 'Wireframe')}
            checked={material.wireframe}
            onChange={(wireframe) => updateMaterial({ wireframe })}
          />
          <ToggleField
            label={T('矩形透明', 'Transparent')}
            checked={material.transparent}
            onChange={(transparent) => updateMaterial({ transparent })}
          />
        </div>
        <SliderField
          label={T('金属度', 'Metalness')}
          value={material.metalness}
          min={0}
          max={1}
          onChange={(metalness) => updateMaterial({ metalness })}
        />
        <SliderField
          label={T('粗糙度', 'Roughness')}
          value={material.roughness}
          min={0}
          max={1}
          onChange={(roughness) => updateMaterial({ roughness })}
        />
        <ColorField
          label={T('自发光颜色', 'Emissive Color')}
          value={material.emissive}
          onChange={(emissive) => updateMaterial({ emissive })}
        />
        <SliderField
          label={T('自发光强度', 'Emissive Intensity')}
          value={material.emissiveIntensity}
          min={0}
          max={5}
          step={0.1}
          onChange={(emissiveIntensity) => updateMaterial({ emissiveIntensity })}
        />
        <SliderField
          label={T('不透明度', 'Opacity')}
          value={material.opacity}
          min={0.05}
          max={1}
          step={0.05}
          onChange={(opacity) => updateMaterial({ opacity, transparent: opacity < 1 || material.transparent })}
        />
        <SliderField
          label={T('透明裁剪阈值', 'Alpha Test')}
          value={material.alphaTest}
          min={0}
          max={1}
          step={0.01}
          onChange={(alphaTest) => updateMaterial({ alphaTest })}
        />
      </CollapsibleInspectorGroup>
    )
  }

  const renderTypeSpecific = () => {
    switch (node.type) {
      case 'light': {
        const light = node.light ?? {
          kind: 'point' as const,
          color: '#ffffff',
          groundColor: '#1e293b',
          intensity: 2,
          distance: 40,
          angle: 0.6,
        }
        return (
          <CollapsibleInspectorGroup title={T('灯光参数', 'Light Settings')}>
            <SelectField
              label={T('灯光类型', 'Light Type')}
              value={light.kind}
              options={[
                { value: 'point', label: T('点光源', 'Point') },
                { value: 'directional', label: T('平行光', 'Directional') },
                { value: 'spot', label: T('聚光灯', 'Spot') },
                { value: 'hemisphere', label: T('半球光', 'Hemisphere') },
                { value: 'ambient', label: T('环境光', 'Ambient') },
              ]}
              onChange={(kind) => updateNode({ light: { ...light, kind } })}
            />
            <ColorField
              label={T('灯光颜色', 'Color')}
              value={light.color}
              onChange={(color) => updateNode({ light: { ...light, color } })}
            />
            {light.kind === 'hemisphere' ? (
              <ColorField
                label={T('地面颜色', 'Ground Color')}
                value={light.groundColor}
                onChange={(groundColor) => updateNode({ light: { ...light, groundColor } })}
              />
            ) : null}
            <SliderField
              label={T('光照强度', 'Intensity')}
              value={light.intensity}
              min={0}
              max={20}
              step={0.1}
              onChange={(intensity) => updateNode({ light: { ...light, intensity } })}
            />
            {light.kind === 'point' || light.kind === 'spot' ? (
              <NumberField
                label={T('照射距离', 'Distance')}
                value={light.distance}
                min={0}
                step={1}
                suffix="m"
                onChange={(distance) => updateNode({ light: { ...light, distance } })}
              />
            ) : null}
            {light.kind === 'spot' ? (
              <SliderField
                label={T('扩散角度', 'Angle')}
                value={light.angle}
                min={0.05}
                max={1.57}
                step={0.01}
                display={(v) => `${(v * 57.3).toFixed(0)}°`}
                onChange={(angle) => updateNode({ light: { ...light, angle } })}
              />
            ) : null}
          </CollapsibleInspectorGroup>
        )
      }
      case 'billboard': {
        const billboard = node.billboard ?? { title: node.name, subtitle: '运行正常', accentColor: '#38bdf8' }
        return (
          <CollapsibleInspectorGroup title={T('公告牌内容', 'Billboard Content')}>
            <TextField
              label={T('标题', 'Title')}
              value={billboard.title}
              onChange={(title) => updateNode({ billboard: { ...billboard, title } })}
            />
            <TextField
              label={T('副标题', 'Subtitle')}
              value={billboard.subtitle}
              onChange={(subtitle) => updateNode({ billboard: { ...billboard, subtitle } })}
            />
            <ColorField
              label={T('强调色', 'Accent Color')}
              value={billboard.accentColor}
              onChange={(accentColor) => updateNode({ billboard: { ...billboard, accentColor } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'clipbox': {
        const clipbox = node.clipbox ?? { mode: 'inner' as const, enabled: true }
        return (
          <CollapsibleInspectorGroup title={T('剖切设置', 'Clipping Settings')}>
            <SelectField
              label={T('剖切模式', 'Clip Mode')}
              value={clipbox.mode}
              options={[
                { value: 'inner', label: T('保留盒内', 'Keep Inside') },
                { value: 'outer', label: T('保留盒外', 'Keep Outside') },
              ]}
              onChange={(mode) => updateNode({ clipbox: { ...clipbox, mode } })}
            />
            <ToggleField
              label={T('启用剖切', 'Enable Clipping')}
              checked={clipbox.enabled}
              onChange={(enabled) => updateNode({ clipbox: { ...clipbox, enabled } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'cad-extrude': {
        const cad = node.cad ?? { layer: 'wall' as const, elevation: 0 }
        return (
          <CollapsibleInspectorGroup title={T('CAD 参数', 'CAD Settings')}>
            <SelectField
              label={T('构件图层', 'Layer')}
              value={cad.layer}
              options={[
                { value: 'wall', label: T('墙体', 'Wall') },
                { value: 'column', label: T('柱', 'Column') },
                { value: 'door', label: T('门', 'Door') },
                { value: 'window', label: T('窗', 'Window') },
                { value: 'floor', label: T('楼板', 'Floor') },
                { value: 'other', label: T('其他', 'Other') },
              ]}
              onChange={(layer) => updateNode({ cad: { ...cad, layer } })}
            />
            <NumberField
              label={T('标高', 'Elevation')}
              value={cad.elevation}
              onChange={(elevation) => updateNode({ cad: { ...cad, elevation } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'bim-storey': {
        const bim = node.bim ?? { storeyIndex: 0, ifcType: 'IfcBuildingStorey' }
        return (
          <CollapsibleInspectorGroup title={T('BIM 属性', 'BIM Properties')}>
            <SelectField
              label={T('IFC 类型', 'IFC Type')}
              value={bim.ifcType}
              options={[
                { value: 'IfcBuildingStorey', label: 'IfcBuildingStorey' },
                { value: 'IfcWall', label: 'IfcWall' },
                { value: 'IfcSlab', label: 'IfcSlab' },
                { value: 'IfcColumn', label: 'IfcColumn' },
              ]}
              onChange={(ifcType) => updateNode({ bim: { ...bim, ifcType } })}
            />
            <NumberField
              label={T('楼层序号', 'Storey Index')}
              value={bim.storeyIndex}
              step={1}
              min={0}
              onChange={(storeyIndex) => updateNode({ bim: { ...bim, storeyIndex: Math.round(storeyIndex) } })}
            />
            {Object.entries(bim.properties ?? {}).length > 0 ? (
              <div className="space-y-1 rounded border border-slate-800 bg-slate-950 p-2 text-[11px]">
                {Object.entries(bim.properties ?? {}).map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-2">
                    <span className="truncate text-slate-500" title={key}>
                      {key}
                    </span>
                    <span className="truncate text-slate-300" title={value}>
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </CollapsibleInspectorGroup>
        )
      }
      case 'csg-mesh': {
        const csg = node.csg ?? { operation: 'subtract' as const, shapeA: 'box' as const, shapeB: 'sphere' as const, offsetB: [0.6, 0.4, 0.6] as Vec3 }
        return (
          <CollapsibleInspectorGroup title={T('CSG 布尔运算', 'CSG Boolean')}>
            <SelectField
              label={T('运算类型', 'Operation')}
              value={csg.operation}
              options={[
                { value: 'subtract', label: T('差集（挖孔）', 'Subtract') },
                { value: 'union', label: T('并集（合并）', 'Union') },
                { value: 'intersect', label: T('交集（相交）', 'Intersect') },
              ]}
              onChange={(operation) => updateNode({ csg: { ...csg, operation } })}
            />
            <SelectField
              label={T('形体 A', 'Shape A')}
              value={csg.shapeA}
              options={[
                { value: 'box', label: T('立方体', 'Box') },
                { value: 'sphere', label: T('球体', 'Sphere') },
                { value: 'cylinder', label: T('圆柱体', 'Cylinder') },
              ]}
              onChange={(shapeA) => updateNode({ csg: { ...csg, shapeA } })}
            />
            <SelectField
              label={T('形体 B', 'Shape B')}
              value={csg.shapeB}
              options={[
                { value: 'box', label: T('立方体', 'Box') },
                { value: 'sphere', label: T('球体', 'Sphere') },
                { value: 'cylinder', label: T('圆柱体', 'Cylinder') },
              ]}
              onChange={(shapeB) => updateNode({ csg: { ...csg, shapeB } })}
            />
            <Vec3Field
              label={T('形体 B 偏移', 'Shape B Offset')}
              value={csg.offsetB}
              onChange={(offsetB) => updateNode({ csg: { ...csg, offsetB } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'shape-polygon':
      case 'rect':
      case 'rounded-rect':
      case 'star':
      case 'triangle':
      case 'right-triangle':
      case 'parallelogram':
      case 'trapezoid': {
        const shape = node.shape ?? { cornerRadius: 0.45, thickness: 0.18 }
        return (
          <CollapsibleInspectorGroup title={T('形状参数', 'Shape Settings')}>
            {node.type === 'rounded-rect' ? (
              <SliderField
                label={T('圆角半径', 'Corner Radius')}
                value={shape.cornerRadius}
                min={0}
                max={2}
                step={0.01}
                onChange={(cornerRadius) => updateNode({ shape: { ...shape, cornerRadius } })}
              />
            ) : null}
            {node.type === 'shape-polygon' ? (
              <JsonVecArrayField
                label={T('轮廓点 (JSON)', 'Contour Points (JSON)')}
                value={(shape.points ?? [[-1.2, -0.8], [-0.3, -1.1], [1.1, -0.5], [0.9, 0.8], [-0.4, 1.1], [-1.1, 0.4]]) as number[][]}
                dimensions={2}
                onChange={(points) => updateNode({ shape: { ...shape, points: points as Array<[number, number]> } })}
              />
            ) : null}
            <SliderField
              label={T('厚度', 'Thickness')}
              value={shape.thickness}
              min={0.01}
              max={1}
              step={0.01}
              onChange={(thickness) => updateNode({ shape: { ...shape, thickness } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'polyline': {
        const polyline = node.polyline ?? {
          points: [[-2.4, 1.2, 0], [-0.8, 1.8, 1.2], [0.8, 1.2, -0.6], [2.4, 1.6, 0.4]] as Vec3[],
          color: '#38bdf8',
          width: 0.07,
          dashed: false,
          closed: false,
        }
        return (
          <CollapsibleInspectorGroup title={T('连线参数', 'Polyline Settings')}>
            <JsonVecArrayField
              label={T('路径点 (JSON)', 'Path Points (JSON)')}
              value={polyline.points as number[][]}
              dimensions={3}
              onChange={(points) => updateNode({ polyline: { ...polyline, points: points as Vec3[] } })}
            />
            <ColorField
              label={T('连线颜色', 'Line Color')}
              value={polyline.color}
              onChange={(color) => updateNode({ polyline: { ...polyline, color } })}
            />
            <NumberField
              label={T('线宽', 'Line Width')}
              value={polyline.width}
              min={0.01}
              max={1}
              step={0.01}
              onChange={(width) => updateNode({ polyline: { ...polyline, width } })}
            />
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <ToggleField
                label={T('虚线', 'Dashed')}
                checked={polyline.dashed}
                onChange={(dashed) => updateNode({ polyline: { ...polyline, dashed } })}
              />
              <ToggleField
                label={T('闭合', 'Closed')}
                checked={polyline.closed}
                onChange={(closed) => updateNode({ polyline: { ...polyline, closed } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      case 'gif-panel':
      case 'frame-seq': {
        const media = node.media ?? {
          url: '',
          width: 3.2,
          height: 2,
          fps: 12,
          frames: 8,
          loop: true,
          autoplay: true,
          opacity: 1,
        }
        const isGif = node.type === 'gif-panel'
        return (
          <CollapsibleInspectorGroup title={isGif ? T('GIF 参数', 'GIF Settings') : T('序列帧参数', 'Frame Sequence Settings')}>
            <TextField
              label={isGif ? T('GIF 地址', 'GIF URL') : T('帧地址（逗号或换行分隔）', 'Frame URLs (comma or newline)')}
              value={media.url}
              placeholder="https://..."
              onChange={(url) => updateNode({ media: { ...media, url } })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('宽度', 'Width')}
                value={media.width}
                min={0.2}
                step={0.1}
                onChange={(width) => updateNode({ media: { ...media, width } })}
              />
              <NumberField
                label={T('高度', 'Height')}
                value={media.height}
                min={0.2}
                step={0.1}
                onChange={(height) => updateNode({ media: { ...media, height } })}
              />
            </div>
            <SliderField
              label={T('帧率 (FPS)', 'FPS')}
              value={media.fps}
              min={1}
              max={60}
              step={1}
              display={(v) => `${Math.round(v)} fps`}
              onChange={(fps) => updateNode({ media: { ...media, fps: Math.round(fps) } })}
            />
            <NumberField
              label={T('帧数量', 'Frame Count')}
              value={media.frames}
              min={1}
              max={64}
              step={1}
              onChange={(frames) => updateNode({ media: { ...media, frames: Math.min(64, Math.max(1, Math.round(frames))) } })}
            />
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <ToggleField
                label={T('循环播放', 'Loop')}
                checked={media.loop}
                onChange={(loop) => updateNode({ media: { ...media, loop } })}
              />
              <ToggleField
                label={T('自动播放', 'Autoplay')}
                checked={media.autoplay}
                onChange={(autoplay) => updateNode({ media: { ...media, autoplay } })}
              />
            </div>
            <SliderField
              label={T('不透明度', 'Opacity')}
              value={media.opacity}
              min={0}
              max={1}
              step={0.01}
              onChange={(opacity) => updateNode({ media: { ...media, opacity } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'sprite-sheet': {
        const spriteSheet = node.spriteSheet ?? { url: '', cols: 4, rows: 4, frames: 16, fps: 12 }
        return (
          <CollapsibleInspectorGroup title={T('雪碧图参数', 'Sprite Sheet Settings')}>
            <TextField
              label={T('贴图地址', 'Sheet URL')}
              value={spriteSheet.url}
              placeholder="https://.../sheet.png"
              onChange={(url) => updateNode({ spriteSheet: { ...spriteSheet, url } })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('列数', 'Columns')}
                value={spriteSheet.cols}
                min={1}
                max={16}
                step={1}
                onChange={(cols) => updateNode({ spriteSheet: { ...spriteSheet, cols: Math.min(16, Math.max(1, Math.round(cols))) } })}
              />
              <NumberField
                label={T('行数', 'Rows')}
                value={spriteSheet.rows}
                min={1}
                max={16}
                step={1}
                onChange={(rows) => updateNode({ spriteSheet: { ...spriteSheet, rows: Math.min(16, Math.max(1, Math.round(rows))) } })}
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('帧数量', 'Frame Count')}
                value={spriteSheet.frames}
                min={1}
                max={256}
                step={1}
                onChange={(frames) => updateNode({ spriteSheet: { ...spriteSheet, frames: Math.min(256, Math.max(1, Math.round(frames))) } })}
              />
              <NumberField
                label={T('帧率 (FPS)', 'FPS')}
                value={spriteSheet.fps}
                min={1}
                max={60}
                step={1}
                onChange={(fps) => updateNode({ spriteSheet: { ...spriteSheet, fps: Math.min(60, Math.max(1, fps)) } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      case 'video-fusion': {
        const media = node.media ?? { url: '', width: 3.6, height: 2.1, fps: 12, frames: 8, loop: true, autoplay: true, opacity: 1 }
        return (
          <CollapsibleInspectorGroup title={T('视频融合参数', 'Video Fusion Settings')}>
            <SliderField
              label={T('帧率 (FPS)', 'FPS')}
              value={media.fps}
              min={1}
              max={60}
              step={1}
              display={(v) => `${Math.round(v)} fps`}
              onChange={(fps) => updateNode({ media: { ...media, fps: Math.round(fps) } })}
            />
            <SliderField
              label={T('不透明度', 'Opacity')}
              value={media.opacity}
              min={0}
              max={1}
              step={0.01}
              onChange={(opacity) => updateNode({ media: { ...media, opacity } })}
            />
            <ToggleField
              label={T('自动播放', 'Autoplay')}
              checked={media.autoplay}
              onChange={(autoplay) => updateNode({ media: { ...media, autoplay } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'camera-projection':
      case 'projection-model':
      case 'video-projection': {
        const projection = node.projection ?? {
          url: '',
          color: '#38bdf8',
          range: 8,
          spread: 0.55,
          opacity: 0.55,
          screenWidth: 4,
          screenHeight: 2.25,
        }
        const title =
          node.type === 'camera-projection'
            ? T('监控投影参数', 'Camera Projection Settings')
            : node.type === 'projection-model'
              ? T('投影模型参数', 'Projection Model Settings')
              : T('视频投影参数', 'Video Projection Settings')
        return (
          <CollapsibleInspectorGroup title={title}>
            <TextField
              label={T('投影内容地址', 'Content URL')}
              value={projection.url}
              placeholder="https://..."
              onChange={(url) => updateNode({ projection: { ...projection, url } })}
            />
            <ColorField
              label={T('投影颜色', 'Color')}
              value={projection.color}
              onChange={(color) => updateNode({ projection: { ...projection, color } })}
            />
            <NumberField
              label={T('投射距离', 'Range')}
              value={projection.range}
              min={1}
              max={30}
              step={0.1}
              suffix="m"
              onChange={(range) => updateNode({ projection: { ...projection, range } })}
            />
            <SliderField
              label={T('扩散角度', 'Spread')}
              value={projection.spread}
              min={0.05}
              max={1.5}
              step={0.01}
              onChange={(spread) => updateNode({ projection: { ...projection, spread } })}
            />
            <SliderField
              label={T('不透明度', 'Opacity')}
              value={projection.opacity}
              min={0}
              max={1}
              step={0.01}
              onChange={(opacity) => updateNode({ projection: { ...projection, opacity } })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('画面宽度', 'Screen Width')}
                value={projection.screenWidth}
                min={0.2}
                step={0.1}
                onChange={(screenWidth) => updateNode({ projection: { ...projection, screenWidth } })}
              />
              <NumberField
                label={T('画面高度', 'Screen Height')}
                value={projection.screenHeight}
                min={0.2}
                step={0.1}
                onChange={(screenHeight) => updateNode({ projection: { ...projection, screenHeight } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      case 'zone-region': {
        const zone = node.zone ?? { color: '#38bdf8', opacity: 0.18, dashed: true, label: '分区' }
        return (
          <CollapsibleInspectorGroup title={T('分区参数', 'Zone Settings')}>
            <ColorField
              label={T('分区颜色', 'Zone Color')}
              value={zone.color}
              onChange={(color) => updateNode({ zone: { ...zone, color } })}
            />
            <SliderField
              label={T('填充不透明度', 'Fill Opacity')}
              value={zone.opacity}
              min={0}
              max={1}
              step={0.01}
              onChange={(opacity) => updateNode({ zone: { ...zone, opacity } })}
            />
            <ToggleField
              label={T('虚线边框', 'Dashed Border')}
              checked={zone.dashed}
              onChange={(dashed) => updateNode({ zone: { ...zone, dashed } })}
            />
            <TextField
              label={T('分区标签', 'Zone Label')}
              value={zone.label}
              onChange={(label) => updateNode({ zone: { ...zone, label } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'flow-light': {
        const flow = node.flow ?? {
          color: '#38bdf8',
          width: 0.12,
          speed: 1.2,
          points: [[-4, 0.5, 0], [-1.5, 0.9, 1.6], [1.2, 0.6, -1.2], [4, 1.1, 0.4]] as Vec3[],
        }
        return (
          <CollapsibleInspectorGroup title={T('流光参数', 'Flow Light Settings')}>
            <ColorField
              label={T('流光颜色', 'Color')}
              value={flow.color}
              onChange={(color) => updateNode({ flow: { ...flow, color } })}
            />
            <NumberField
              label={T('光带宽度', 'Width')}
              value={flow.width}
              min={0.02}
              max={1}
              step={0.01}
              onChange={(width) => updateNode({ flow: { ...flow, width } })}
            />
            <SliderField
              label={T('流动速度', 'Speed')}
              value={flow.speed}
              min={0.1}
              max={5}
              step={0.05}
              onChange={(speed) => updateNode({ flow: { ...flow, speed } })}
            />
            <JsonVecArrayField
              label={T('光带路径 (JSON)', 'Path Points (JSON)')}
              value={(flow.points ?? [[-4, 0.5, 0], [-1.5, 0.9, 1.6], [1.2, 0.6, -1.2], [4, 1.1, 0.4]]) as number[][]}
              dimensions={3}
              onChange={(points) => updateNode({ flow: { ...flow, points: points as Vec3[] } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'mirror': {
        const mirror = node.mirror ?? { color: '#94a3b8' }
        return (
          <CollapsibleInspectorGroup title={T('镜面参数', 'Mirror Settings')}>
            <ColorField
              label={T('镜面颜色', 'Mirror Color')}
              value={mirror.color}
              onChange={(color) => updateNode({ mirror: { ...mirror, color } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'text-panel': {
        const textPanel = node.textPanel ?? {
          text: '3D 文本框',
          fontSize: 28,
          color: '#f8fafc',
          backgroundColor: '#0f172a',
          borderColor: '#38bdf8',
          width: 3.2,
          height: 1.4,
        }
        return (
          <CollapsibleInspectorGroup title={T('文本框参数', 'Text Panel Settings')}>
            <TextAreaField
              label={T('文本内容', 'Text')}
              value={textPanel.text}
              onChange={(text) => updateNode({ textPanel: { ...textPanel, text } })}
            />
            <SliderField
              label={T('字号', 'Font Size')}
              value={textPanel.fontSize}
              min={8}
              max={96}
              step={1}
              display={(v) => `${Math.round(v)} px`}
              onChange={(fontSize) => updateNode({ textPanel: { ...textPanel, fontSize: Math.round(fontSize) } })}
            />
            <ColorField
              label={T('文字颜色', 'Text Color')}
              value={textPanel.color}
              onChange={(color) => updateNode({ textPanel: { ...textPanel, color } })}
            />
            <ColorField
              label={T('背景', 'Background')}
              value={textPanel.backgroundColor}
              onChange={(backgroundColor) => updateNode({ textPanel: { ...textPanel, backgroundColor } })}
            />
            <ColorField
              label={T('边框颜色', 'Border Color')}
              value={textPanel.borderColor}
              onChange={(borderColor) => updateNode({ textPanel: { ...textPanel, borderColor } })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('宽度', 'Width')}
                value={textPanel.width}
                min={0.3}
                step={0.1}
                onChange={(width) => updateNode({ textPanel: { ...textPanel, width } })}
              />
              <NumberField
                label={T('高度', 'Height')}
                value={textPanel.height}
                min={0.2}
                step={0.1}
                onChange={(height) => updateNode({ textPanel: { ...textPanel, height } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      case 'carousel': {
        const carousel = node.carousel ?? {
          slides: [] as Array<{ url: string; title: string }>,
          intervalMs: 3000,
          width: 3.6,
          height: 2.1,
        }
        return (
          <CollapsibleInspectorGroup title={T('轮播图参数', 'Carousel Settings')}>
            <SlidesField
              label={T('幻灯片 (JSON)', 'Slides (JSON)')}
              value={carousel.slides}
              onChange={(slides) => updateNode({ carousel: { ...carousel, slides } })}
            />
            <NumberField
              label={T('切换间隔 (ms)', 'Interval (ms)')}
              value={carousel.intervalMs}
              min={500}
              max={20000}
              step={100}
              onChange={(intervalMs) => updateNode({ carousel: { ...carousel, intervalMs: Math.round(intervalMs) } })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('宽度', 'Width')}
                value={carousel.width}
                min={0.3}
                step={0.1}
                onChange={(width) => updateNode({ carousel: { ...carousel, width } })}
              />
              <NumberField
                label={T('高度', 'Height')}
                value={carousel.height}
                min={0.2}
                step={0.1}
                onChange={(height) => updateNode({ carousel: { ...carousel, height } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      case 'space-orbit': {
        const spaceOrbit = node.spaceOrbit ?? { planetCount: 5, radius: 5, speed: 0.6, color: '#38bdf8' }
        return (
          <CollapsibleInspectorGroup title={T('太空轨道参数', 'Space Orbit Settings')}>
            <NumberField
              label={T('行星数量', 'Planet Count')}
              value={spaceOrbit.planetCount}
              min={1}
              max={8}
              step={1}
              onChange={(planetCount) => updateNode({ spaceOrbit: { ...spaceOrbit, planetCount: Math.min(8, Math.max(1, Math.round(planetCount))) } })}
            />
            <NumberField
              label={T('轨道半径', 'Orbit Radius')}
              value={spaceOrbit.radius}
              min={1}
              step={0.5}
              onChange={(radius) => updateNode({ spaceOrbit: { ...spaceOrbit, radius } })}
            />
            <SliderField
              label={T('公转速度', 'Orbit Speed')}
              value={spaceOrbit.speed}
              min={0.05}
              max={3}
              step={0.05}
              onChange={(speed) => updateNode({ spaceOrbit: { ...spaceOrbit, speed } })}
            />
            <ColorField
              label={T('轨道颜色', 'Orbit Color')}
              value={spaceOrbit.color}
              onChange={(color) => updateNode({ spaceOrbit: { ...spaceOrbit, color } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'geo-wall':
      case 'window':
      case 'door':
      case 'stairs':
      case 'roof': {
        const architecture = node.architecture ?? { style: 'panel' as const, openAngle: 0, glassColor: '#7dd3fc' }
        return (
          <CollapsibleInspectorGroup title={T('建筑构件参数', 'Architecture Settings')}>
            <SelectField
              label={T('外观样式', 'Style')}
              value={architecture.style}
              options={[
                { value: 'panel', label: T('面板', 'Panel') },
                { value: 'glass', label: T('玻璃', 'Glass') },
                { value: 'frame', label: T('框架', 'Frame') },
              ]}
              onChange={(style) => updateNode({ architecture: { ...architecture, style } })}
            />
            <SliderField
              label={
                node.type === 'stairs'
                  ? T('阶梯延伸', 'Step Extend')
                  : node.type === 'roof'
                    ? T('屋顶坡度', 'Roof Pitch')
                    : T('开启角度', 'Open Angle')
              }
              value={architecture.openAngle}
              min={0}
              max={120}
              step={1}
              display={(v) => `${Math.round(v)}°`}
              onChange={(openAngle) => updateNode({ architecture: { ...architecture, openAngle } })}
            />
            {architecture.style === 'glass' || node.type === 'window' ? (
              <ColorField
                label={T('玻璃颜色', 'Glass Color')}
                value={architecture.glassColor}
                onChange={(glassColor) => updateNode({ architecture: { ...architecture, glassColor } })}
              />
            ) : null}
          </CollapsibleInspectorGroup>
        )
      }
      case 'water':
      case 'gis-flood': {
        if (node.type === 'gis-flood') {
          const gis = node.gis ?? { floodLevel: 1.5, maxFloodLevel: 5, color: '#38bdf8' }
          return (
            <CollapsibleInspectorGroup title={T('淹没面参数', 'Flood Settings')}>
              <NumberField
                label={T('当前水位', 'Flood Level')}
                value={gis.floodLevel}
                min={0}
                max={gis.maxFloodLevel}
                step={0.1}
                suffix="m"
                onChange={(floodLevel) => updateNode({ gis: { ...gis, floodLevel } })}
              />
              <NumberField
                label={T('最高水位', 'Max Flood Level')}
                value={gis.maxFloodLevel}
                min={0.1}
                step={0.1}
                suffix="m"
                onChange={(maxFloodLevel) => updateNode({ gis: { ...gis, maxFloodLevel } })}
              />
              <ColorField
                label={T('水体颜色', 'Water Color')}
                value={gis.color}
                onChange={(color) => updateNode({ gis: { ...gis, color } })}
              />
            </CollapsibleInspectorGroup>
          )
        }
        const water = node.water ?? { color: '#0284c7', waveSpeed: 1.2, waveHeight: 0.15 }
        return (
          <CollapsibleInspectorGroup title={T('水面参数', 'Water Settings')}>
            <ColorField
              label={T('水体颜色', 'Water Color')}
              value={water.color}
              onChange={(color) => updateNode({ water: { ...water, color } })}
            />
            <SliderField
              label={T('波浪速度', 'Wave Speed')}
              value={water.waveSpeed}
              min={0}
              max={5}
              step={0.1}
              onChange={(waveSpeed) => updateNode({ water: { ...water, waveSpeed } })}
            />
            <SliderField
              label={T('波浪高度', 'Wave Height')}
              value={water.waveHeight}
              min={0}
              max={1}
              step={0.01}
              onChange={(waveHeight) => updateNode({ water: { ...water, waveHeight } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'particle': {
        const particle = node.particle ?? { kind: 'fire' as const, count: 120, color: '#f97316', speed: 1.5 }
        return (
          <CollapsibleInspectorGroup title={T('粒子参数', 'Particle Settings')}>
            <SelectField
              label={T('粒子类型', 'Particle Type')}
              value={particle.kind}
              options={[
                { value: 'fire', label: T('火焰', 'Fire') },
                { value: 'smoke', label: T('烟雾', 'Smoke') },
                { value: 'spark', label: T('火花', 'Spark') },
              ]}
              onChange={(kind) => updateNode({ particle: { ...particle, kind } })}
            />
            <ColorField
              label={T('粒子颜色', 'Color')}
              value={particle.color}
              onChange={(color) => updateNode({ particle: { ...particle, color } })}
            />
            <NumberField
              label={T('粒子数量', 'Count')}
              value={particle.count}
              min={10}
              max={600}
              step={10}
              onChange={(count) => updateNode({ particle: { ...particle, count: Math.round(count) } })}
            />
            <SliderField
              label={T('喷射速度', 'Speed')}
              value={particle.speed}
              min={0.1}
              max={5}
              step={0.1}
              onChange={(speed) => updateNode({ particle: { ...particle, speed } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'vegetation': {
        const vegetation = node.vegetation ?? { kind: 'tree' as const, count: 12, spread: 10 }
        return (
          <CollapsibleInspectorGroup title={T('植被参数', 'Vegetation Settings')}>
            <SelectField
              label={T('植被类型', 'Kind')}
              value={vegetation.kind}
              options={[
                { value: 'tree', label: T('乔木', 'Tree') },
                { value: 'bush', label: T('灌木', 'Bush') },
              ]}
              onChange={(kind) => updateNode({ vegetation: { ...vegetation, kind } })}
            />
            <NumberField
              label={T('数量', 'Count')}
              value={vegetation.count}
              min={1}
              max={200}
              step={1}
              onChange={(count) => updateNode({ vegetation: { ...vegetation, count: Math.round(count) } })}
            />
            <NumberField
              label={T('分布范围', 'Spread')}
              value={vegetation.spread}
              min={1}
              step={0.5}
              onChange={(spread) => updateNode({ vegetation: { ...vegetation, spread } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'model': {
        const model = node.model ?? { url: '', format: 'glb' as const }
        return (
          <CollapsibleInspectorGroup title={T('模型资源', 'Model Resource')}>
            <SelectField
              label={T('模型格式', 'Format')}
              value={model.format}
              options={[
                { value: 'glb', label: 'GLB' },
                { value: 'gltf', label: 'glTF' },
                { value: 'obj', label: 'OBJ' },
                { value: 'fbx', label: 'FBX' },
                { value: 'ply', label: 'PLY' },
              ]}
              onChange={(format) => updateNode({ model: { ...model, format } })}
            />
            <TextField
              label={T('资源地址', 'URL')}
              value={model.url}
              placeholder="https://... / model.glb"
              onChange={(url) => updateNode({ model: { ...model, url } })}
            />
            <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-sky-400 hover:border-sky-500">
              {model.fileName ? T(`已选择：${model.fileName}`, `Selected: ${model.fileName}`) : T('上传模型文件', 'Upload Model File')}
              <input
                type="file"
                accept=".glb,.gltf,.obj,.fbx,.ply"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const ext = file.name.split('.').pop()?.toLowerCase()
                  const format: NonNullable<Node3D['model']>['format'] =
                    ext === 'gltf' || ext === 'obj' || ext === 'fbx' || ext === 'ply' ? ext : 'glb'
                  updateNode({ model: { url: URL.createObjectURL(file), format, fileName: file.name } })
                  e.target.value = ''
                }}
              />
            </label>
          </CollapsibleInspectorGroup>
        )
      }
      case 'video-panel': {
        const video = node.video ?? { url: '', autoplay: true, muted: true }
        return (
          <CollapsibleInspectorGroup title={T('视频参数', 'Video Settings')}>
            <TextField
              label={T('视频地址', 'Video URL')}
              value={video.url}
              placeholder="https://.../video.mp4"
              onChange={(url) => updateNode({ video: { ...video, url } })}
            />
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <ToggleField
                label={T('自动播放', 'Autoplay')}
                checked={video.autoplay}
                onChange={(autoplay) => updateNode({ video: { ...video, autoplay } })}
              />
              <ToggleField
                label={T('静音', 'Muted')}
                checked={video.muted}
                onChange={(muted) => updateNode({ video: { ...video, muted } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      case 'splat': {
        const splat = node.splat ?? { url: '', alphaTest: 0.1 }
        return (
          <CollapsibleInspectorGroup title={T('高斯泼溅 (3DGS)', 'Gaussian Splat (3DGS)')}>
            <TextField
              label={T('模型地址 (.splat)', 'Splat URL (.splat)')}
              value={splat.url}
              placeholder="https://.../scene.splat"
              onChange={(url) => updateNode({ splat: { ...splat, url } })}
            />
            <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-sky-400 hover:border-sky-500">
              {T('加载 .splat 文件', 'Load .splat File')}
              <input
                type="file"
                accept=".splat"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) updateNode({ splat: { ...splat, url: URL.createObjectURL(file) } })
                  e.target.value = ''
                }}
              />
            </label>
            <SliderField
              label={T('透明裁剪阈值', 'Alpha Test')}
              value={splat.alphaTest}
              min={0}
              max={1}
              step={0.01}
              onChange={(alphaTest) => updateNode({ splat: { ...splat, alphaTest } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'gis-earth':
      case 'gis-geojson':
      case 'gis-3dtiles':
      case 'gis-flyline': {
        const gis = node.gis ?? { floodLevel: 1.5, maxFloodLevel: 5, color: '#38bdf8' }
        return (
          <CollapsibleInspectorGroup title={T('GIS 参数', 'GIS Settings')}>
            <ColorField
              label={T('主题颜色', 'Theme Color')}
              value={gis.color}
              onChange={(color) => updateNode({ gis: { ...gis, color } })}
            />
            {node.type === 'gis-flyline' ? (
              <>
                <Vec3Field
                  label={T('起点', 'From')}
                  value={gis.from ?? [-6, 1, 0]}
                  onChange={(from) => updateNode({ gis: { ...gis, from } })}
                />
                <Vec3Field
                  label={T('终点', 'To')}
                  value={gis.to ?? [6, 4, 2]}
                  onChange={(to) => updateNode({ gis: { ...gis, to } })}
                />
              </>
            ) : null}
            {node.type === 'gis-3dtiles' ? (
              <TextField
                label={T('Tileset URL', 'Tileset URL')}
                value={gis.tilesetUrl ?? ''}
                placeholder="https://.../tileset.json"
                onChange={(tilesetUrl) => updateNode({ gis: { ...gis, tilesetUrl: tilesetUrl || undefined } })}
              />
            ) : null}
            {node.type === 'gis-earth' ? (
              <>
                <NumberField
                  label={T('中心纬度', 'Center Lat')}
                  value={gis.centerLat ?? 31.2304}
                  step={0.001}
                  onChange={(centerLat) => updateNode({ gis: { ...gis, centerLat } })}
                />
                <NumberField
                  label={T('中心经度', 'Center Lon')}
                  value={gis.centerLon ?? 121.4737}
                  step={0.001}
                  onChange={(centerLon) => updateNode({ gis: { ...gis, centerLon } })}
                />
                <NumberField
                  label={T('缩放级别', 'Zoom Level')}
                  value={gis.zoom ?? 12}
                  min={10}
                  max={18}
                  step={1}
                  onChange={(zoom) => updateNode({ gis: { ...gis, zoom: Math.round(zoom) } })}
                />
                <SelectField
                  label={T('底图图层', 'Tile Layer')}
                  value={gis.tileLayer ?? 'dark'}
                  options={[
                    { value: 'dark', label: T('深色底图', 'Dark') },
                    { value: 'osm', label: 'OSM' },
                    { value: 'none', label: T('无底图', 'None') },
                  ]}
                  onChange={(tileLayer) => updateNode({ gis: { ...gis, tileLayer } })}
                />
              </>
            ) : null}
          </CollapsibleInspectorGroup>
        )
      }
      case 'heatmap3d': {
        const heatmap = node.heatmap3d ?? { intensity: 1.2, heightScale: 1.6 }
        return (
          <CollapsibleInspectorGroup title={T('热力图参数', 'Heatmap Settings')}>
            <SliderField
              label={T('热力强度', 'Intensity')}
              value={heatmap.intensity}
              min={0.1}
              max={3}
              step={0.05}
              onChange={(intensity) => updateNode({ heatmap3d: { ...heatmap, intensity } })}
            />
            <SliderField
              label={T('高度缩放', 'Height Scale')}
              value={heatmap.heightScale}
              min={0}
              max={5}
              step={0.05}
              onChange={(heightScale) => updateNode({ heatmap3d: { ...heatmap, heightScale } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'chart3d': {
        const chart = node.chart3d ?? {
          kind: 'bar' as const,
          values: [42, 78, 56, 92, 64, 85],
          labels: ['1#', '2#', '3#', '4#', '5#', '6#'],
          color: '#38bdf8',
        }
        return (
          <CollapsibleInspectorGroup title={T('图表参数', 'Chart Settings')}>
            <SelectField
              label={T('图表类型', 'Chart Type')}
              value={chart.kind}
              options={[
                { value: 'bar', label: T('柱状图', 'Bar') },
                { value: 'bubble', label: T('气泡图', 'Bubble') },
              ]}
              onChange={(kind) => updateNode({ chart3d: { ...chart, kind } })}
            />
            <ColorField
              label={T('主题颜色', 'Color')}
              value={chart.color}
              onChange={(color) => updateNode({ chart3d: { ...chart, color } })}
            />
            <TextField
              label={T('数值（逗号分隔）', 'Values (comma)')}
              value={chart.values.join(', ')}
              onChange={(raw) => {
                const values = raw
                  .split(',')
                  .map((part) => Number(part.trim()))
                  .filter((num) => Number.isFinite(num))
                if (values.length > 0) updateNode({ chart3d: { ...chart, values } })
              }}
            />
            <TextField
              label={T('标签（逗号分隔）', 'Labels (comma)')}
              value={chart.labels.join(', ')}
              onChange={(raw) =>
                updateNode({
                  chart3d: {
                    ...chart,
                    labels: raw
                      .split(',')
                      .map((part) => part.trim())
                      .filter((part) => part.length > 0),
                  },
                })
              }
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'cloner': {
        const cloner = node.cloner ?? {
          shape: 'cabinet' as const,
          rows: 3,
          cols: 5,
          spacingX: 1.8,
          spacingZ: 2.4,
          color: '#334155',
        }
        return (
          <CollapsibleInspectorGroup title={T('克隆参数', 'Cloner Settings')}>
            <SelectField
              label={T('克隆形状', 'Shape')}
              value={cloner.shape}
              options={[
                { value: 'cabinet', label: T('机柜', 'Cabinet') },
                { value: 'solar', label: T('光伏板', 'Solar') },
                { value: 'box', label: T('箱体', 'Box') },
                { value: 'cylinder', label: T('圆柱', 'Cylinder') },
              ]}
              onChange={(shape) => updateNode({ cloner: { ...cloner, shape } })}
            />
            <ColorField
              label={T('主体颜色', 'Color')}
              value={cloner.color}
              onChange={(color) => updateNode({ cloner: { ...cloner, color } })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('行数', 'Rows')}
                value={cloner.rows}
                min={1}
                max={12}
                step={1}
                onChange={(rows) => updateNode({ cloner: { ...cloner, rows: Math.round(rows) } })}
              />
              <NumberField
                label={T('列数', 'Cols')}
                value={cloner.cols}
                min={1}
                max={12}
                step={1}
                onChange={(cols) => updateNode({ cloner: { ...cloner, cols: Math.round(cols) } })}
              />
            </div>
            <NumberField
              label={T('列间距 X', 'Spacing X')}
              value={cloner.spacingX}
              min={0.1}
              step={0.1}
              onChange={(spacingX) => updateNode({ cloner: { ...cloner, spacingX } })}
            />
            <NumberField
              label={T('行间距 Z', 'Spacing Z')}
              value={cloner.spacingZ}
              min={0.1}
              step={0.1}
              onChange={(spacingZ) => updateNode({ cloner: { ...cloner, spacingZ } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'webview3d': {
        const webview = node.webview ?? { url: '', width: 480, height: 300 }
        return (
          <CollapsibleInspectorGroup title={T('网页面板参数', 'WebView Settings')}>
            <TextField
              label={T('网页地址', 'URL')}
              value={webview.url}
              placeholder="https://..."
              onChange={(url) => updateNode({ webview: { ...webview, url } })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField
                label={T('宽度 (px)', 'Width (px)')}
                value={webview.width}
                min={64}
                step={10}
                onChange={(width) => updateNode({ webview: { ...webview, width } })}
              />
              <NumberField
                label={T('高度 (px)', 'Height (px)')}
                value={webview.height}
                min={64}
                step={10}
                onChange={(height) => updateNode({ webview: { ...webview, height } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        )
      }
      case 'dissolve': {
        const dissolve = node.dissolve ?? { progress: 0.35, edgeColor: '#f97316' }
        return (
          <CollapsibleInspectorGroup title={T('溶解参数', 'Dissolve Settings')}>
            <SliderField
              label={T('溶解进度', 'Progress')}
              value={dissolve.progress}
              min={0}
              max={1}
              step={0.01}
              onChange={(progress) => updateNode({ dissolve: { ...dissolve, progress } })}
            />
            <ColorField
              label={T('边缘颜色', 'Edge Color')}
              value={dissolve.edgeColor}
              onChange={(edgeColor) => updateNode({ dissolve: { ...dissolve, edgeColor } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'device3d': {
        const device = node.device3d ?? { kind: 'server-rack' as const, accentColor: '#38bdf8' }
        return (
          <CollapsibleInspectorGroup title={T('预制设备参数', 'Device Settings')}>
            <SelectField
              label={T('设备类型', 'Device Type')}
              value={device.kind}
              options={DEVICE_KINDS.map((kind) => {
                const labels = DEVICE_KIND_LABELS[kind]
                return { value: kind, label: en ? labels[1] : labels[0] }
              })}
              onChange={(kind) => updateNode({ device3d: { ...device, kind } })}
            />
            <ColorField
              label={T('强调色', 'Accent Color')}
              value={device.accentColor}
              onChange={(accentColor) => updateNode({ device3d: { ...device, accentColor } })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'text3d': {
        const text = geometry.text ?? node.name
        return (
          <CollapsibleInspectorGroup title={T('文字参数', 'Text Settings')}>
            <TextField
              label={T('文字内容', 'Text')}
              value={text}
              onChange={(next) => patchGeometry({ text: next })}
            />
          </CollapsibleInspectorGroup>
        )
      }
      case 'trail-path':
      case 'hotspot3d':
      case 'audio3d':
      case 'orbit-track':
      case 'lightning':
      case 'flag':
      case 'floating':
      case 'lod-node':
      case 'video-wall':
      case 'cloud':
      case 'group':
        return null
      default:
        return null
    }
  }

  return (
    <div className="space-y-3">
      <CollapsibleInspectorGroup title={T('基础信息', 'Basic Info')}>
        <Field label={T('节点名称', 'Name')}>
          <input
            value={node.name}
            onChange={(e) => updateNode({ name: e.target.value })}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label={T('节点类型', 'Type')}>
          <div className="flex h-7 items-center truncate rounded border border-slate-800 bg-slate-900/60 px-2 text-[11px] text-slate-300" title={en ? typeLabel[1] : typeLabel[0]}>
            {en ? typeLabel[1] : typeLabel[0]}
          </div>
        </Field>
        <Field label={T('父级节点', 'Parent')}>
          <select
            value={node.parentId ?? ''}
            onChange={(e) => updateNode({ parentId: e.target.value || null })}
            className={compactSelectClass}
          >
            <option value="">{T('场景根节点', 'Scene Root')}</option>
            {parentOptions.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={T('业务图层', 'Layer')}>
          <select
            value={node.layerId && layers.some((l) => l.id === node.layerId) ? node.layerId : (layers[0]?.id ?? 'layer-default')}
            onChange={(e) => updateNode({ layerId: e.target.value || undefined })}
            className={compactSelectClass}
          >
            {(layers.length > 0 ? layers : [{ id: 'layer-default', name: T('默认业务层', 'Default Business Layer'), visible: true, locked: false, color: '#38bdf8' }]).map((layer) => (
              <option key={layer.id} value={layer.id}>
                {layer.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <ToggleField label={T('可见', 'Visible')} checked={node.visible} onChange={(visible) => updateNode({ visible })} />
          <ToggleField label={T('锁定', 'Locked')} checked={node.locked} onChange={(locked) => updateNode({ locked })} />
          <ToggleField
            label={T('投射阴影', 'Cast Shadow')}
            checked={node.castShadow}
            onChange={(castShadow) => updateNode({ castShadow })}
          />
          <ToggleField
            label={T('接收阴影', 'Receive Shadow')}
            checked={node.receiveShadow}
            onChange={(receiveShadow) => updateNode({ receiveShadow })}
          />
        </div>
      </CollapsibleInspectorGroup>

      <CollapsibleInspectorGroup title={T('空间变换', 'Transform')}>
        <Vec3Field
          label={T('位置', 'Position')}
          suffix="m"
          value={node.transform.position}
          onChange={(position) => updateTransform({ ...node.transform, position })}
        />
        <Vec3Field
          label={T('旋转', 'Rotation')}
          suffix="°"
          step={1}
          displayScale={180 / Math.PI}
          value={node.transform.rotation}
          onChange={(rotation) => updateTransform({ ...node.transform, rotation })}
        />
        <Vec3Field
          label={T('缩放', 'Scale')}
          value={node.transform.scale}
          step={0.05}
          onChange={(scale) => updateTransform({ ...node.transform, scale })}
        />
      </CollapsibleInspectorGroup>

      {renderShapeDimensions()}
      {renderTypeSpecific()}
      {renderMaterial()}
    </div>
  )
}

/** Type-checking helper to ensure the enum list stays exhaustive with the localized labels map. */
export const NODE3D_TYPE_OPTIONS: Array<{ value: Node3DType; label: string; labelEn: string }> = (
  Object.keys(NODE_TYPE_LABELS) as Node3DType[]
).map((type) => ({
  value: type,
  label: NODE_TYPE_LABELS[type][0],
  labelEn: NODE_TYPE_LABELS[type][1],
}))

export type Scene3DEnvironmentPatch = Partial<Environment3DSpec>
