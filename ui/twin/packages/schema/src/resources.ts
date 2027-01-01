import { z } from 'zod'

import { customPropertySchema, node2dSchema, node3dSchema, nodeAnimationSchema } from './scene'

export const resourceLibraryKindSchema = z.enum([
  'symbol',
  'panel',
  'model',
  'composite-model',
  'special',
  'component',
  'image',
  'file',
  'plugin',
  'theme',
])

export type ResourceLibraryKind = z.infer<typeof resourceLibraryKindSchema>

export const resourceStateSchema = z.object({
  id: z.string(),
  /** 状态唯一标识（对标 CDP stateEnum.value），用于与节点的 state 属性匹配 */
  value: z.string().optional(),
  name: z.string(),
  description: z.string().optional(),
})

export type ResourceState = z.infer<typeof resourceStateSchema>

export const pluginSpecSchema = z.object({
  pluginType: z.enum(['datasource', 'project', 'scene', 'scene-event', 'snippet', 'custom']).default('snippet'),
  namespace: z.string().default('customPlugin'),
  funcName: z.string().default('run'),
  params: z.array(z.object({ name: z.string(), description: z.string().default('') })).default([]),
  code: z.string().default('export function run(ctx) {\n  return ctx\n}\n'),
})

export type PluginSpec = z.infer<typeof pluginSpecSchema>

export const themePaletteItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  group: z.string().default('主色系'),
  sourceColor: z.string().default('#38bdf8'),
  targetColor: z.string().default('#0ea5e9'),
})

export const themeSpecSchema = z.object({
  palette: z.array(themePaletteItemSchema).default([]),
  tokens: z
    .object({
      canvasBg: z.string().default('#0b1220'),
      surface: z.string().default('#0f172a'),
      primary: z.string().default('#38bdf8'),
      accent: z.string().default('#34d399'),
      text: z.string().default('#e2e8f0'),
      border: z.string().default('#1e293b'),
    })
    .default({
      canvasBg: '#0b1220',
      surface: '#0f172a',
      primary: '#38bdf8',
      accent: '#34d399',
      text: '#e2e8f0',
      border: '#1e293b',
    }),
})

export type ThemeSpec = z.infer<typeof themeSpecSchema>

export const iconCanvasSchema = z.object({
  backgroundColor: z.string().default('#0b1220'),
  opacity: z.number().min(0).max(1).default(1),
  visible: z.boolean().default(true),
  pixelPerfect: z.boolean().default(true),
  fitSize: z.boolean().default(false),
  scrollable: z.boolean().default(false),
  interactive: z.boolean().default(false),
  disableSelectedBorder: z.boolean().default(false),
  dynamicSize: z.boolean().default(false),
  boundExtend: z.number().min(0).default(0),
  anchorX: z.number().min(0).max(1).default(0.5),
  anchorY: z.number().min(0).max(1).default(0.5),
  attachPoints: z.array(z.object({ x: z.number(), y: z.number() })).default([]),
  blendMode: z.enum(['multiply', 'override', 'override_rgb', 'override_a']).default('multiply'),
  attachStyle: z.enum(['close', 'strict']).default('close'),
  clip: z.boolean().default(false),
  clipFunc: z.string().optional(),
  /** 由图标画布「转成裁切」绑定的组件 ID，裁切路径跟随该组件实时几何 */
  clipNodeId: z.string().optional(),
  cacheRule: z.boolean().default(false),
  cacheRuleFunc: z.string().optional(),
  textureCache: z.boolean().default(false),
  showGrid: z.boolean().default(false),
  gridSize: z.number().min(1).default(40),
  gridThickLinesEvery: z.number().min(1).default(10),
  gridLightColor: z.string().default('rgba(190, 190, 190, 0.3)'),
  gridThickColor: z.string().default('rgb(192, 192, 192, 0.6)'),
  gridAngle: z.number().default(90),
  gridRotation: z.number().default(0),
  alignmentGuideEnabled: z.boolean().default(true),
  alignmentGuideColor: z.string().default('red'),
  xAlignmentGuides: z.array(z.number()).default([]),
  yAlignmentGuides: z.array(z.number()).default([]),
})

export type IconCanvasSpec = z.infer<typeof iconCanvasSchema>

export const DEFAULT_ICON_CANVAS: IconCanvasSpec = iconCanvasSchema.parse({})

function iconCanvasValuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => iconCanvasValuesEqual(item, b[index]))
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const aRecord = a as Record<string, unknown>
    const bRecord = b as Record<string, unknown>
    const aKeys = Object.keys(aRecord)
    const bKeys = Object.keys(bRecord)
    return (
      aKeys.length === bKeys.length &&
      aKeys.every((key) => Object.prototype.hasOwnProperty.call(bRecord, key) && iconCanvasValuesEqual(aRecord[key], bRecord[key]))
    )
  }
  return false
}

/** 读取图标画布配置时合并默认值，用于编辑器显示与渲染。 */
export function resolveIconCanvasConfig(stored?: Partial<IconCanvasSpec> | null): IconCanvasSpec {
  return { ...DEFAULT_ICON_CANVAS, ...(stored ?? {}) }
}

/** 保存图标画布配置时只保留与默认值不同的字段，空结果返回 undefined。 */
export function diffIconCanvasConfig(stored?: Partial<IconCanvasSpec> | null): IconCanvasSpec | undefined {
  if (!stored) return undefined
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(DEFAULT_ICON_CANVAS) as (keyof IconCanvasSpec)[]) {
    const value = stored[key]
    if (value === undefined) continue
    if (!iconCanvasValuesEqual(value, DEFAULT_ICON_CANVAS[key])) out[key] = value
  }
  return Object.keys(out).length > 0 ? (out as IconCanvasSpec) : undefined
}

export const resourceAssetSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: resourceLibraryKindSchema,
  category: z.string().default('默认分类'),
  canvasMode: z.enum(['2d', '3d']).default('2d'),
  width: z.number().positive().default(160),
  height: z.number().positive().default(120),
  description: z.string().default(''),
  createdAt: z.string().optional(),
  updatedAt: z.string(),
  thumbnailUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  nodes2d: z.array(node2dSchema).default([]),
  nodes3d: z.array(node3dSchema).default([]),
  states: z.array(resourceStateSchema).default([]),
  defaultStateId: z.string().optional(),
  dataBindings: z.array(customPropertySchema).default([]),
  animBindings: z.array(nodeAnimationSchema).default([]),
  iconCanvas: iconCanvasSchema.optional(),
  plugin: pluginSpecSchema.optional(),
  theme: themeSpecSchema.optional(),
})

export type ResourceAsset = z.infer<typeof resourceAssetSchema>

/** 状态标识：优先 state.value，其次名称，最后 id */
export function getResourceStateValue(state: Pick<ResourceState, 'id' | 'name' | 'value'>): string {
  const value = state.value?.trim()
  if (value) return value
  const name = state.name?.trim()
  if (name) return name
  return state.id
}

/** 将节点/实例上的状态引用（id / value / name）归一化为用于渲染匹配的 state 值 */
export function resolveResourceStateValue(
  asset: Pick<ResourceAsset, 'states' | 'defaultStateId'>,
  ref?: string | null,
): string | undefined {
  if (!ref) return undefined
  const state = asset.states.find(
    (item) => item.id === ref || item.name === ref || getResourceStateValue(item) === ref,
  )
  return state ? getResourceStateValue(state) : ref
}

/** 资产默认状态值 */
export function getDefaultResourceStateValue(
  asset: Pick<ResourceAsset, 'states' | 'defaultStateId'>,
): string | undefined {
  if (asset.states.length === 0) return undefined
  const defaultId = asset.defaultStateId
  const defaultState =
    (defaultId ? asset.states.find((item) => item.id === defaultId) : undefined) ??
    (defaultId ? asset.states.find((item) => getResourceStateValue(item) === defaultId) : undefined) ??
    asset.states[0]
  return defaultState ? getResourceStateValue(defaultState) : undefined
}

export interface ResourceLibraryMeta {
  kind: ResourceLibraryKind
  label: string
  shortLabel: string
  defaultMode: '2d' | '3d'
  description: string
  /** 插件库、主题库已实现代码但默认在 UI 中隐藏 */
  hidden?: boolean
}

export const RESOURCE_LIBRARY_META: ResourceLibraryMeta[] = [
  {
    kind: 'symbol',
    label: '图标库',
    shortLabel: '图标',
    defaultMode: '2d',
    description: '2D 矢量图元与工业设备图标，支持多状态、对外数据属性与内置动画',
  },
  {
    kind: 'panel',
    label: '面板库',
    shortLabel: '面板',
    defaultMode: '2d',
    description: '可复用信息卡片与悬浮监控面板，支持绑定设备测点后在 2D/3D 中弹出',
  },
  {
    kind: 'model',
    label: '模型库',
    shortLabel: '模型',
    defaultMode: '3d',
    description: '3D 单体设备与导入模型（GLB/OBJ/FBX），支持材质归一化与数据槽位定义',
  },
  {
    kind: 'composite-model',
    label: '组合模型',
    shortLabel: '组合模型',
    defaultMode: '3d',
    description: '多部件 3D 装配体，支持子部件层级、多状态与内置一键爆炸动画',
  },
  {
    kind: 'special',
    label: '特效库',
    shortLabel: '特效',
    defaultMode: '3d',
    description: '粒子、火焰、水面、消融、闪电、体积云等 3D 特效模板封装',
  },
  {
    kind: 'component',
    label: '组件库',
    shortLabel: '组件',
    defaultMode: '2d',
    description: '将多个 2D/3D 组件与交互编排封装为可复用业务组件块',
  },
  {
    kind: 'image',
    label: '图片库',
    shortLabel: '图片',
    defaultMode: '2d',
    description: '上传和管理场景、设备、材质等业务图片素材',
  },
  {
    kind: 'file',
    label: '文件库',
    shortLabel: '文件',
    defaultMode: '2d',
    description: '上传和管理 PDF、压缩包、3D 模型等通用文件资源',
  },
  {
    kind: 'plugin',
    label: '插件库',
    shortLabel: '插件',
    defaultMode: '2d',
    description: '扩展脚本、数据源适配器与自定义代码段（当前隐藏）',
    hidden: true,
  },
  {
    kind: 'theme',
    label: '主题库',
    shortLabel: '主题',
    defaultMode: '2d',
    description: '全局主题样式 Token 与色卡映射管理（当前隐藏）',
    hidden: true,
  },
]
