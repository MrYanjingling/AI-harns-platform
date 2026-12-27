import { z } from 'zod'

export const vec2Schema = z.tuple([z.number(), z.number()])
export const vec3Schema = z.tuple([z.number(), z.number(), z.number()])

export type Vec2 = z.infer<typeof vec2Schema>
export type Vec3 = z.infer<typeof vec3Schema>

export const transform3dSchema = z.object({
  position: vec3Schema.default([0, 0, 0]),
  rotation: vec3Schema.default([0, 0, 0]),
  scale: vec3Schema.default([1, 1, 1]),
})

export type Transform3D = z.infer<typeof transform3dSchema>

export const pbrMaterialSchema = z.object({
  color: z.string().default('#3b82f6'),
  metalness: z.number().min(0).max(1).default(0.15),
  roughness: z.number().min(0).max(1).default(0.55),
  emissive: z.string().default('#000000'),
  emissiveIntensity: z.number().min(0).max(10).default(0),
  opacity: z.number().min(0).max(1).default(1),
  transparent: z.boolean().default(false),
  wireframe: z.boolean().default(false),
  doubleSided: z.boolean().default(false),
  alphaTest: z.number().min(0).max(1).default(0),
  mapUrl: z.string().optional(),
  normalMapUrl: z.string().optional(),
  roughnessMapUrl: z.string().optional(),
  aoMapUrl: z.string().optional(),
  uvRepeat: vec2Schema.default([1, 1]),
  uvOffset: vec2Schema.default([0, 0]),
})

export type PbrMaterialSpec = z.infer<typeof pbrMaterialSchema>

export const node3dTypeSchema = z.enum([
  'group',
  'box',
  'sphere',
  'cylinder',
  'cone',
  'torus',
  'plane',
  'capsule',
  'wall',
  'floor',
  'pipe',
  'billboard',
  'clipbox',
  'light',
  'model',
  // Phase 4: CAD / BIM / CSG
  'cad-extrude',
  'bim-storey',
  'csg-mesh',
  // Phase 5: Effects / Media / 3DGS
  'water',
  'particle',
  'vegetation',
  'video-panel',
  'text3d',
  'splat',
  // Phase 6: GIS
  'gis-earth',
  'gis-geojson',
  'gis-3dtiles',
  'gis-flyline',
  'gis-flood',
  // Phase 7: 高频数字孪生 & 特种特效 & LOD
  'heatmap3d',
  'chart3d',
  'cloner',
  'trail-path',
  'webview3d',
  'lightning',
  'dissolve',
  'flag',
  'floating',
  'cloud',
  'lod-node',
  // 原创 3D 预制设备模型与功能组件
  'device3d',
  'video-wall',
  'orbit-track',
  'hotspot3d',
  'audio3d',
  // 扩展 3D 组件库（基本组件 / 功能组件 / 模型组件）
  'polyline',
  'shape-polygon',
  'rect',
  'rounded-rect',
  'star',
  'triangle',
  'right-triangle',
  'parallelogram',
  'trapezoid',
  'point-cloud',
  'gif-panel',
  'frame-seq',
  'sprite-sheet',
  'video-fusion',
  'camera-projection',
  'projection-model',
  'video-projection',
  'zone-region',
  'flow-light',
  'mirror',
  'text-panel',
  'carousel',
  'space-orbit',
  'geo-wall',
  'window',
  'door',
  'stairs',
  'roof',
])

export type Node3DType = z.infer<typeof node3dTypeSchema>

export const lightKindSchema = z.enum(['directional', 'point', 'spot', 'hemisphere', 'ambient'])
export type LightKind = z.infer<typeof lightKindSchema>

/** 数组型数据集单条过滤条件（1:1 对标 CDP datasetFilterFunc） */
export const datasetFilterConditionSchema = z.object({
  property: z.string(),
  condition: z.enum(['equal', 'noEqual', 'lighter', 'greater']).default('equal'),
  valueType: z.enum(['string', 'number', 'boolean']).default('string'),
  value: z.string().default(''),
})
export type DatasetFilterCondition = z.infer<typeof datasetFilterConditionSchema>

/** 数据集绑定单条字段映射（对齐 CDP datas 结构：datasetId + fieldKey + 可选物模型设备 + 数组行过滤条件） */
export const datasetBindingItemSchema = z.object({
  variate: z.string(),
  datasourceType: z.string().optional(),
  datasourceId: z.string().optional(),
  datasourceName: z.string().optional(),
  datasetId: z.string(),
  datasetName: z.string().default(''),
  /** Harns IoT 物模型数据集下选中的设备 ID / Key / 名称（如 chiller_01、__all__ 或 {{currentDevice}}） */
  deviceId: z.string().optional(),
  deviceKey: z.string().optional(),
  deviceName: z.string().optional(),
  fieldKey: z.string(),
  fieldName: z.string().default(''),
  valueType: z.string().default('string'),
  /** 判断方式：0=满足所有条件(AND)，1=满足任一条件(OR) */
  judgeType: z.union([z.literal(0), z.literal(1)]).optional(),
  /** 数组型数据集过滤条件列表 */
  filterProperty: z.array(datasetFilterConditionSchema).optional(),
  filterExpr: z.string().optional(),
})
export type DatasetBindingItem = z.infer<typeof datasetBindingItemSchema>

/** 点位绑定单条映射 */
export const dataPointBindingItemSchema = z.object({
  variate: z.string(),
  datasetId: z.string().optional(),
  deviceName: z.string().optional(),
  pointName: z.string().default(''),
  pointTag: z.string(),
  valueType: z.string().optional(),
})
export type DataPointBindingItem = z.infer<typeof dataPointBindingItemSchema>

/** 设备属性/点位绑定单条映射 */
export const deviceBindingItemSchema = z.object({
  variate: z.string(),
  deviceId: z.string(),
  deviceName: z.string().default(''),
  kind: z.enum(['point', 'property']).default('point'),
  propCode: z.string(),
  propName: z.string().default(''),
  valueType: z.string().optional(),
})
export type DeviceBindingItem = z.infer<typeof deviceBindingItemSchema>

/** 数据绑定槽位（支持资源设计态内部属性绑定 attr@xxx 与 场景态数据源绑定 dataset/dataPoint/device/code/i18n） */
export const bindingSlotSchema = z.object({
  id: z.string(),
  property: z.string(),
  /** 'property'（资源设计态内部属性）| 'dataset' | 'dataPoint' | 'device' | 'code' | 'i18n' | 旧兼容值 */
  sourceType: z.string().optional(),
  sourceId: z.string().optional(),
  expression: z.string().optional(),
  /** 绑定摘要展示文本（如 "数据集: 设备运行数据.temperature"） */
  displayLabel: z.string().optional(),
  /** 数据集绑定配置 */
  datasetConfig: z
    .object({
      items: z.array(datasetBindingItemSchema).default([]),
      transformEnabled: z.boolean().optional(),
      transformFunc: z.string().optional(),
      processorId: z.string().optional(),
    })
    .optional(),
  /** 点位绑定配置 */
  dataPointConfig: z
    .object({
      mode: z.enum(['tag', 'device', 'category']).default('tag'),
      onlyPointTag: z.boolean().optional(),
      pointTagText: z.string().optional(),
      datasetId: z.string().optional(),
      updateNodeInfo: z.boolean().optional(),
      items: z.array(dataPointBindingItemSchema).default([]),
      transformEnabled: z.boolean().optional(),
      transformFunc: z.string().optional(),
      processorId: z.string().optional(),
    })
    .optional(),
  /** 设备绑定配置 */
  deviceConfig: z
    .object({
      items: z.array(deviceBindingItemSchema).default([]),
      transformEnabled: z.boolean().optional(),
      transformFunc: z.string().optional(),
      processorId: z.string().optional(),
    })
    .optional(),
  /** 数据脚本绑定配置 */
  codeConfig: z
    .object({
      script: z.string().default(''),
    })
    .optional(),
  /** 国际化绑定配置 */
  i18nConfig: z
    .object({
      key: z.string().default(''),
      defaultValue: z.string().optional(),
      value: z.string().optional(),
    })
    .optional(),
})

export type BindingSlot = z.infer<typeof bindingSlotSchema>

/** 自定义数据属性（对标 HT/CDP dataBindings）：支持丰富值类型、访问类型、分组与枚举项 */
export const customPropertyTypeSchema = z.enum([
  'string',
  'number',
  'int',
  'boolean',
  'color',
  'percentage',
  'opacity',
  'angle',
  'enum',
  'stringArray',
  'object',
])

export type CustomPropertyType = z.infer<typeof customPropertyTypeSchema>

export const customPropertySchema = z.object({
  key: z.string(),
  label: z.string().default(''),
  type: customPropertyTypeSchema.default('string'),
  value: z.union([z.string(), z.number(), z.boolean()]).default(''),
  bindable: z.boolean().default(true),
  accessType: z.enum(['input', 'output', 'inout']).optional(),
  group: z.string().optional(),
  description: z.string().optional(),
  enumOptions: z.array(z.string()).optional(),
})

export type CustomProperty = z.infer<typeof customPropertySchema>

/** 节点交互触发事件类型（2D 全部 16 种交互事件 + 组件子事件 + 3D 通用） */
export const nodeEventTriggerSchema = z.enum([
  'click',
  'dblclick',
  'contextmenu',
  'mouseenter',
  'mouseleave',
  'hover',
  'mousedown',
  'mouseup',
  'mousemove',
  'beginDrag',
  'drag',
  'endDrag',
  'scroll',
  'addSelect',
  'removeSelect',
  'valueChange',
  'init',
  'clickData',
  'doubleClickData',
  'enterData',
  'leaveData',
  'selectionChange',
  'clear',
  'scrollToTop',
  'scrollToBottom',
  'expand',
  'collapse',
  'clickCell',
  'clickHead',
  'clickButton',
])

export type NodeEventTrigger = z.infer<typeof nodeEventTriggerSchema>

export type Canvas2DSceneEventKey = 'enter' | 'leave' | 'bgClick' | 'bgDbClick' | 'keyboard'

/** 底层触发名 -> 2D 节点「数据交互」面板 16 个配置键（node.interactiveActions） */
export const NODE_EVENT_TRIGGER_TO_INTERACTIVE_KEY: Partial<Record<NodeEventTrigger, string>> = {
  click: 'onClick',
  dblclick: 'onDoubleClick',
  mouseenter: 'onEnter',
  mouseleave: 'onLeave',
  mouseup: 'onUp',
  mousedown: 'onDown',
  addSelect: 'onAddSelect',
  removeSelect: 'onRemovedSelect',
  valueChange: 'onValueChange',
  contextmenu: 'onContextMenu',
  mousemove: 'onMove',
  hover: 'onHover',
  beginDrag: 'onBeginDrag',
  endDrag: 'onEndDrag',
  drag: 'onDrag',
  scroll: 'onScroll',
}

/** 底层触发名 -> 2D 画布全局「节点事件」配置键（canvas2d.nodeEventActions / nodeEvents） */
export const NODE_EVENT_TRIGGER_TO_DISPLAY_NODE_KEY: Partial<Record<NodeEventTrigger, string>> = {
  click: 'clickData',
  clickData: 'clickData',
  dblclick: 'doubleClickData',
  doubleClickData: 'doubleClickData',
  mouseenter: 'enterData',
  enterData: 'enterData',
  mouseleave: 'leaveData',
  leaveData: 'leaveData',
  addSelect: 'dataSelect',
  removeSelect: 'dataRemoveSelect',
  valueChange: 'dataPropertyChange',
}

/** 节点交互动作类型（2D 通用动作 + 3D 专属叠加动作） */
export const nodeEventActionSchema = z.enum([
  // 2D & 通用动作
  'alert',
  'toggleVisible',
  'setProperty',
  'toggleLayer',
  'openLink',
  'openDialog',
  'playNodeAnimation',
  'playAnimation',
  'script',
  // 3D 专属叠加动作
  'flyTo',
  'focusNode',
  'toggleExplode',
  'floorAnim',
  'toggleRoam',
])

export type NodeEventAction = z.infer<typeof nodeEventActionSchema>

/** 节点交互事件编排 */
export const nodeEventSchema = z.object({
  id: z.string(),
  trigger: nodeEventTriggerSchema.default('click'),
  action: nodeEventActionSchema.default('alert'),
  targetId: z.string().optional(),
  value: z.string().optional(),
  propertyName: z.string().optional(),
  animationName: z.string().optional(),
  delayMs: z.number().min(0).optional(),
  conditionExpression: z.string().optional(),
  floorGap: z.number().min(0).max(10).optional(),
  explodeScope: z.number().min(0.2).max(5).optional(),
  dbCheck: z.boolean().optional(),
  title: z.string().optional(),
  message: z.string().optional(),
  actionFunction: z.string().optional(),
})

export type NodeEvent = z.infer<typeof nodeEventSchema>

/** 节点级动画绑定（支持 2D/3D 预设动画、自定义动画帧、3D 爆炸动画及表达式/数据源触发条件） */
export const nodeAnimationTypeSchema = z.enum([
  'blink',
  'blend',
  'throb',
  'heartbeat',
  'rotation',
  'scale',
  'position',
  'flow',
  'path',
  'uv',
  'explode',
  'custom',
])

export type NodeAnimationType = z.infer<typeof nodeAnimationTypeSchema>

export const animationEasingSchema = z.enum(['linear', 'easeIn', 'easeOut', 'easeInOut', 'Quart.easeIn', 'Quart.easeOut'])
export type AnimationEasing = z.infer<typeof animationEasingSchema>

export const nodeAnimationFramePropertySchema = z.object({
  id: z.string().optional(),
  attr: z.string().default(''),
  value: z.union([z.string(), z.number(), z.boolean()]).default(0),
})

export type NodeAnimationFrameProperty = z.infer<typeof nodeAnimationFramePropertySchema>

export const nodeAnimationFrameSchema = z.object({
  id: z.string(),
  durationMs: z.number().positive().default(1000),
  easing: animationEasingSchema.default('linear'),
  attrs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
  properties: z.array(nodeAnimationFramePropertySchema).optional(),
})

export type NodeAnimationFrame = z.infer<typeof nodeAnimationFrameSchema>

export const nodeAnimationConditionRowSchema = z.object({
  value1: z.string().optional(),
  operator: z.enum(['=', '!=', '<', '<=', '>', '>=']).default('='),
  value2: z.string().optional(),
})

export type NodeAnimationConditionRow = z.infer<typeof nodeAnimationConditionRowSchema>

export const nodeAnimationSchema = z.object({
  id: z.string(),
  name: z.string().default('未命名动画'),
  type: nodeAnimationTypeSchema.default('rotation'),
  enabled: z.boolean().optional(),
  targetNodeId: z.string().optional(),
  triggerMode: z.enum(['none', 'auto', 'data', 'manual', 'expression', 'datasource']).default('auto'),
  condition: z.array(z.array(nodeAnimationConditionRowSchema)).optional(),
  rotationAttr: z.string().optional(),
  opacityAttr: z.string().optional(),
  scaleAttr: z.string().optional(),
  yAttr: z.string().optional(),
  blendAttr: z.string().optional(),
  expression: z.string().optional(),
  dataSourceId: z.string().optional(),
  operator: z.enum(['==', '!=', '>', '>=', '<', '<=']).optional(),
  compareValue: z.string().optional(),
  durationMs: z.number().positive().default(1200),
  intervalMs: z.number().min(0).optional(),
  easing: animationEasingSchema.optional(),
  loop: z.enum(['once', 'infinite']).default('infinite'),
  retrace: z.boolean().default(false),
  startValue: z.number().optional(),
  endValue: z.number().optional(),
  startColor: z.string().optional(),
  endColor: z.string().optional(),
  blendColor: z.string().optional(),
  direction: z.string().optional(),
  distance: z.number().optional(),
  offsetX: z.number().optional(),
  offsetY: z.number().optional(),
  flowSpeed: z.number().optional(),
  pathNodeId: z.string().optional(),
  lookAt: z.enum(['none', 'top', 'bottom', 'right', 'left']).optional(),
  totalFrames: z.number().min(1).optional(),
  frames: z.array(nodeAnimationFrameSchema).optional(),
  customFrames: z
    .array(
      z.object({
        frame: z.number().min(0),
        attr: z.string(),
        value: z.string(),
        easing: z.string().default('linear'),
      }),
    )
    .optional(),
  explodeScope: z.number().min(0.5).max(5).optional(),
  explodeState: z.enum(['expand', 'collapse']).optional(),
})

export type NodeAnimation = z.infer<typeof nodeAnimationSchema>

/** 业务图层（对标 HT layer / businessLayer） */
export const layerSchema = z.object({
  id: z.string(),
  name: z.string(),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
  selectable: z.boolean().default(true),
  movable: z.boolean().default(true),
  editable: z.boolean().default(true),
  color: z.string().default('#38bdf8'),
})

export type SceneLayer = z.infer<typeof layerSchema>

export const connectionActionTypeSchema = z.enum([
  'runScript',
  'showMessage',
  'fireEvent',
  'updateProperty',
])
export type ConnectionActionType = z.infer<typeof connectionActionTypeSchema>

/** 连接处理动作（对标 CDP lowcode connection handler action） */
export const sceneConnectionActionSchema = z.object({
  id: z.string().default(''),
  type: connectionActionTypeSchema.default('runScript'),
  condition: z.string().default(''),
  script: z.string().default(''),
  title: z.string().default(''),
  content: z.string().default(''),
  icon: z.string().default(''),
  closeKind: z.string().default('auto'),
  delay: z.number().optional(),
  notifierName: z.string().default(''),
  dataFrom: z.string().default('custom'),
  notifierParams: z.string().default(''),
  property: z.string().default(''),
  value: z.string().default(''),
})
export type SceneConnectionAction = z.infer<typeof sceneConnectionActionSchema>

/** 场景数据连接（对标 CDP lowcode connection） */
export const sceneConnectionSchema = z.object({
  id: z.string(),
  name: z.string().default(''),
  datasetId: z.string().optional(),
  manual: z.boolean().default(false),
  isDefault: z.boolean().default(false),
  onOpenHandlers: z.array(sceneConnectionActionSchema).optional(),
  onMessageHandlers: z.array(sceneConnectionActionSchema).optional(),
  onCloseHandlers: z.array(sceneConnectionActionSchema).optional(),
})

export type SceneConnection = z.infer<typeof sceneConnectionSchema>

/** 关键帧动画轨道（对标 HT 动画编辑器） */
export const keyframeTrackSchema = z.object({
  id: z.string(),
  name: z.string(),
  nodeId: z.string(),
  property: z.enum(['positionY', 'rotationY', 'scale']).default('rotationY'),
  from: z.number().default(0),
  to: z.number().default(6.28),
  duration: z.number().positive().default(4),
  loop: z.boolean().default(true),
})

export type KeyframeTrack = z.infer<typeof keyframeTrackSchema>

export const device3dKindSchema = z.enum([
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
])

export type Device3DKind = z.infer<typeof device3dKindSchema>

const shape3dConfigSchema = z.object({
  cornerRadius: z.number().min(0).max(5).default(0.45),
  thickness: z.number().min(0.01).max(2).default(0.14),
  points: z.array(vec2Schema).optional(),
})

const polyline3dConfigSchema = z.object({
  points: z.array(vec3Schema).default([
    [-2.4, 1.2, 0],
    [-0.8, 1.8, 1.2],
    [0.8, 1.2, -0.6],
    [2.4, 1.6, 0.4],
  ]),
  color: z.string().default('#38bdf8'),
  width: z.number().min(0.01).max(1).default(0.07),
  dashed: z.boolean().default(false),
  closed: z.boolean().default(false),
})

const media3dConfigSchema = z.object({
  url: z.string().default(''),
  width: z.number().positive().default(3.2),
  height: z.number().positive().default(2),
  fps: z.number().min(1).max(60).default(12),
  frames: z.number().int().min(1).max(64).default(8),
  loop: z.boolean().default(true),
  autoplay: z.boolean().default(true),
  opacity: z.number().min(0).max(1).default(1),
})

const spriteSheet3dConfigSchema = z.object({
  url: z.string().default(''),
  cols: z.number().int().min(1).max(16).default(4),
  rows: z.number().int().min(1).max(16).default(4),
  frames: z.number().int().min(1).max(256).default(16),
  fps: z.number().min(1).max(60).default(12),
})

const projection3dConfigSchema = z.object({
  url: z.string().default(''),
  color: z.string().default('#38bdf8'),
  range: z.number().min(1).max(30).default(8),
  spread: z.number().min(0.05).max(1.5).default(0.55),
  opacity: z.number().min(0).max(1).default(0.55),
  screenWidth: z.number().positive().default(4),
  screenHeight: z.number().positive().default(2.25),
})

const zone3dConfigSchema = z.object({
  color: z.string().default('#38bdf8'),
  opacity: z.number().min(0).max(1).default(0.18),
  dashed: z.boolean().default(true),
  label: z.string().default(''),
})

const flow3dConfigSchema = z.object({
  color: z.string().default('#38bdf8'),
  width: z.number().min(0.02).max(1).default(0.12),
  speed: z.number().min(0.1).max(5).default(1.2),
  points: z.array(vec3Schema).optional(),
})

const mirror3dConfigSchema = z.object({
  color: z.string().default('#94a3b8'),
})

const textPanel3dConfigSchema = z.object({
  text: z.string().default('3D 文本框'),
  fontSize: z.number().int().min(8).max(96).default(28),
  color: z.string().default('#f8fafc'),
  backgroundColor: z.string().default('#0f172a'),
  borderColor: z.string().default('#38bdf8'),
  width: z.number().positive().default(3.2),
  height: z.number().positive().default(1.4),
})

const carousel3dConfigSchema = z.object({
  slides: z
    .array(
      z.object({
        url: z.string().default(''),
        title: z.string().default(''),
      }),
    )
    .default([]),
  intervalMs: z.number().int().min(500).max(20000).default(3000),
  width: z.number().positive().default(3.6),
  height: z.number().positive().default(2.1),
})

const spaceOrbit3dConfigSchema = z.object({
  planetCount: z.number().int().min(1).max(8).default(5),
  radius: z.number().positive().default(5),
  speed: z.number().min(0.05).max(3).default(0.6),
  color: z.string().default('#38bdf8'),
})

const architecture3dConfigSchema = z.object({
  style: z.enum(['panel', 'glass', 'frame']).default('panel'),
  openAngle: z.number().min(0).max(120).default(0),
  glassColor: z.string().default('#7dd3fc'),
})

export const node3dSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: node3dTypeSchema,
  parentId: z.string().nullable().default(null),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
  castShadow: z.boolean().default(true),
  receiveShadow: z.boolean().default(true),
  transform: transform3dSchema.default({
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  }),
  material: pbrMaterialSchema.optional(),
  geometry: z
    .object({
      width: z.number().positive().optional(),
      height: z.number().positive().optional(),
      depth: z.number().positive().optional(),
      radius: z.number().positive().optional(),
      tube: z.number().positive().optional(),
      points: z.array(vec3Schema).optional(),
      contour: z.array(vec2Schema).optional(),
      extrudeDepth: z.number().positive().optional(),
      text: z.string().optional(),
    })
    .optional(),
  light: z
    .object({
      kind: lightKindSchema.default('point'),
      color: z.string().default('#ffffff'),
      groundColor: z.string().default('#1e293b'),
      intensity: z.number().min(0).max(50).default(2),
      distance: z.number().min(0).default(40),
      angle: z.number().min(0.05).max(1.57).default(0.6),
    })
    .optional(),
  billboard: z
    .object({
      title: z.string().default('设备测点'),
      subtitle: z.string().default('运行正常'),
      accentColor: z.string().default('#38bdf8'),
    })
    .optional(),
  model: z
    .object({
      url: z.string(),
      format: z.enum(['gltf', 'glb', 'obj', 'fbx', 'ply']).default('glb'),
      fileName: z.string().optional(),
    })
    .optional(),
  clipbox: z
    .object({
      mode: z.enum(['inner', 'outer']).default('inner'),
      enabled: z.boolean().default(true),
    })
    .optional(),
  cad: z
    .object({
      layer: z.enum(['wall', 'column', 'door', 'window', 'floor', 'other']).default('wall'),
      elevation: z.number().default(0),
    })
    .optional(),
  bim: z
    .object({
      storeyIndex: z.number().default(0),
      ifcType: z.string().default('IfcBuildingStorey'),
      properties: z.record(z.string(), z.string()).optional(),
    })
    .optional(),
  csg: z
    .object({
      operation: z.enum(['union', 'subtract', 'intersect']).default('subtract'),
      shapeA: z.enum(['box', 'sphere', 'cylinder']).default('box'),
      shapeB: z.enum(['box', 'sphere', 'cylinder']).default('sphere'),
      offsetB: vec3Schema.default([0.6, 0.4, 0.6]),
    })
    .optional(),
  water: z
    .object({
      color: z.string().default('#0284c7'),
      waveSpeed: z.number().default(1.2),
      waveHeight: z.number().default(0.15),
    })
    .optional(),
  particle: z
    .object({
      kind: z.enum(['fire', 'smoke', 'spark']).default('fire'),
      count: z.number().int().min(10).max(600).default(120),
      color: z.string().default('#f97316'),
      speed: z.number().default(1.5),
    })
    .optional(),
  vegetation: z
    .object({
      kind: z.enum(['tree', 'bush']).default('tree'),
      count: z.number().int().min(1).max(200).default(12),
      spread: z.number().default(10),
    })
    .optional(),
  gis: z
    .object({
      from: vec3Schema.optional(),
      to: vec3Schema.optional(),
      floodLevel: z.number().default(1.5),
      maxFloodLevel: z.number().default(5),
      color: z.string().default('#38bdf8'),
      centerLat: z.number().optional(),
      centerLon: z.number().optional(),
      zoom: z.number().int().min(10).max(18).optional(),
      tileLayer: z.enum(['dark', 'osm', 'none']).optional(),
      tilesetUrl: z.string().optional(),
    })
    .optional(),
  splat: z
    .object({
      url: z.string().default(''),
      alphaTest: z.number().min(0).max(1).default(0.1),
    })
    .optional(),
  video: z
    .object({
      url: z.string().default(''),
      autoplay: z.boolean().default(true),
      muted: z.boolean().default(true),
    })
    .optional(),
  heatmap3d: z
    .object({
      intensity: z.number().min(0.1).max(3).default(1.2),
      heightScale: z.number().min(0).max(5).default(1.6),
    })
    .optional(),
  chart3d: z
    .object({
      kind: z.enum(['bar', 'bubble']).default('bar'),
      values: z.array(z.number()).default([42, 78, 56, 92, 64, 85]),
      labels: z.array(z.string()).default(['1#', '2#', '3#', '4#', '5#', '6#']),
      color: z.string().default('#38bdf8'),
    })
    .optional(),
  cloner: z
    .object({
      shape: z.enum(['cabinet', 'solar', 'box', 'cylinder']).default('cabinet'),
      rows: z.number().int().min(1).max(12).default(3),
      cols: z.number().int().min(1).max(12).default(5),
      spacingX: z.number().positive().default(1.8),
      spacingZ: z.number().positive().default(2.4),
      color: z.string().default('#334155'),
    })
    .optional(),
  webview: z
    .object({
      url: z.string().default(''),
      width: z.number().positive().default(480),
      height: z.number().positive().default(300),
    })
    .optional(),
  dissolve: z
    .object({
      progress: z.number().min(0).max(1).default(0.35),
      edgeColor: z.string().default('#f97316'),
    })
    .optional(),
  device3d: z
    .object({
      kind: device3dKindSchema.default('server-rack'),
      accentColor: z.string().default('#38bdf8'),
    })
    .optional(),
  shape: shape3dConfigSchema.optional(),
  polyline: polyline3dConfigSchema.optional(),
  media: media3dConfigSchema.optional(),
  spriteSheet: spriteSheet3dConfigSchema.optional(),
  projection: projection3dConfigSchema.optional(),
  zone: zone3dConfigSchema.optional(),
  flow: flow3dConfigSchema.optional(),
  mirror: mirror3dConfigSchema.optional(),
  textPanel: textPanel3dConfigSchema.optional(),
  carousel: carousel3dConfigSchema.optional(),
  spaceOrbit: spaceOrbit3dConfigSchema.optional(),
  architecture: architecture3dConfigSchema.optional(),
  layerId: z.string().optional(),
  /** 关联的资源库资产 ID（模型/组合模型/图标/面板等，场景中自动继承该资产定义的 dataBindings 属性） */
  resourceAssetId: z.string().optional(),
  resourceKind: z.string().optional(),
  customProperties: z.array(customPropertySchema).optional(),
  events: z.array(nodeEventSchema).optional(),
  eventHandlers: z.record(z.string(), z.string()).optional(),
  animations: z.array(nodeAnimationSchema).optional(),
  bindings: z.array(bindingSlotSchema).optional(),
  userData: z.record(z.string(), z.unknown()).optional(),
})

export type Node3D = z.infer<typeof node3dSchema>

export const node2dTypeSchema = z.enum([
  'rect',
  'circle',
  'ellipse',
  'polygon',
  'triangle',
  'right-triangle',
  'parallelogram',
  'trapezoid',
  'pentagon',
  'hexagon',
  'star',
  'pentagram',
  'round-rect',
  'irregular',
  'diamond',
  'arc',
  'arrow',
  'double-arrow',
  'dash-line',
  'line',
  'pipe2d',
  'edge',
  'edge2d',
  'text',
  'image',
  'group2d',
  'boolean-path',
  // 工业与图表/表单控件（对标 comp.*）
  'gauge',
  'progress',
  'ring-progress',
  'liquid',
  'chart-line',
  'chart-area',
  'chart-bar',
  'chart-pie',
  'chart-rose',
  'chart-radar',
  'chart-scatter',
  'chart-butterfly',
  'chart-funnel',
  'chart-candlestick',
  // 扩展 ECharts 图表 (21 类，共 32 ECharts + 4 仪表 = 36 图表组件)
  'chart-ring',
  'chart-pie3d',
  'chart-stacked-area',
  'chart-dot',
  'chart-bubble',
  'chart-stacked-column',
  'chart-hbar',
  'chart-stacked-hbar',
  'chart-percent-hbar',
  'chart-histogram',
  'chart-boxplot',
  'chart-treemap',
  'chart-tree',
  'chart-circle-pack',
  'chart-rank',
  'chart-axis',
  'chart-wordcloud',
  'chart-chord',
  'chart-sankey',
  'chart-sunburst',
  'flop',
  'border-flow',
  'carousel',
  'rate',
  'checkbox-button',
  'textarea',
  'icon-svg',
  'switch',
  'button',
  'input',
  'select',
  'date-picker',
  'color-picker',
  'slider',
  'symbol',
  'table',
  'panel',
  'panel-kpi',
  'panel-status',
  'panel-alarm',
  'panel-header',
  'panel-split',
  // 2D 功能组件 (完整 43+ 体系)
  'compass',
  'count-card',
  'legend',
  'hotspot',
  'search-box',
  'iframe2d',
  'video2d',
  'audio2d',
  'zone-area',
  'embed-view',
  'html-box',
  'dialog-box',
  'toggle-button',
  'roam-panel',
  'area-select',
  'datetime-clock',
  'fixed-area',
  'heatmap2d',
  'weather-ctrl',
  'grid-layout',
  'collapse-panel',
  'tab-box',
  'flow-box',
  'split-box',
  'border-box',
  'text-box',
  'transfer-box',
  'rotate-panel',
  'top-menu',
  'side-menu',
  'category-nav',
  'calendar-box',
  'timeline-box',
  'perspective-box',
  'video-wall2d',
  'image-card',
  // 2D 数据组件 (完整 24 体系)
  'input-number',
  'input-password',
  'button-group',
  'multi-select',
  'tpl-select',
  'tpl-multi-select',
  'range-slider',
  'multi-slider',
  'arc-slider',
  'arc-range-slider',
  'data-list',
  'data-tree',
  'tree-table',
  'icon-group',
  // 2D 动画组件 (完整 14 体系，含 border-flow)
  'anim-gif',
  'anim-frames',
  'anim-sprite',
  'anim-common',
  'anim-path',
  'anim-marquee',
  'anim-stars',
  'anim-fire',
  'anim-lightning',
  'anim-confetti',
  'anim-bubble',
  'anim-smoke',
  'anim-flame',
  // 2D 表单组件 (完整 30 体系)
  'form-box',
  'form-input',
  'input-email',
  'input-url',
  'input-percent',
  'date-range',
  'datetime-picker',
  'datetime-range',
  'year-picker',
  'month-picker',
  'time-picker',
  'time-range',
  'cascader',
  'list-select',
  'switch-group',
  'file-upload',
  'drop-upload',
  // 补齐 CDP 2D 场景完整组件（多角形/母线/跨越线/横向纵向盒布局/分页/百分比柱状图）
  'n-star',
  'bus-line',
  'cross-line',
  'h-box',
  'v-box',
  'box-layout',
  'pagination',
  'chart-percent-column',
  // 资源库整体实例（图标/面板/组件原子引用，不可拆分拖动内部子图元）
  'resource-instance',
])
export type Node2DType = z.infer<typeof node2dTypeSchema>

export const canvas2dEventActionTypeSchema = z.enum([
  // 2D 全部 23 种动作类型
  'customEvent',
  'execScript',
  'switchPage',
  'openDialog',
  'openLink',
  'updateProjectConfig',
  'switchPageDevice',
  'dataControl',
  'layerControl',
  'videoControl',
  'audioControl',
  'animControl',
  'seriesAnimControl',
  'issuingControl',
  'actionControl',
  'graphControl',
  'flowControl',
  'queryControl',
  'variableControl',
  'notifierFire',
  'multiScreenEventFire',
  'showMessage',
  'showPanel2d',
  // 历史兼容别名（加载旧场景时不报错）
  'nodeControl',
  'apiCall',
  'fireEvent',
])
export type Canvas2DEventActionType = z.infer<typeof canvas2dEventActionTypeSchema>

export const canvas2dEventActionSchema = z.object({
  id: z.string(),
  type: canvas2dEventActionTypeSchema.default('customEvent'),
  label: z.string().default(''),
  // 触发条件（节点事件）与键盘绑定（键盘事件）
  conditionType: z.enum(['none', 'custom']).optional(),
  conditionFunc: z.string().optional(),
  keybinding: z.string().optional(),
  // 二次确认（dbCheck）
  dbCheck: z.boolean().optional(),
  dbCheckTitle: z.string().optional(),
  dbCheckMessage: z.string().optional(),
  // 常用字段
  targetNodeId: z.string().optional(),
  targetSceneId: z.string().optional(),
  url: z.string().optional(),
  message: z.string().optional(),
  eventName: z.string().optional(),
  propertyKey: z.string().optional(),
  propertyValue: z.string().optional(),
  visibleAction: z.enum(['show', 'hide', 'toggle']).optional(),
  script: z.string().optional(),
  // 各动作类型扩展参数（弹窗尺寸、动画类型、BI 过滤、多屏目标、消息类型等）
  params: z.record(z.string(), z.unknown()).optional(),
})
export type Canvas2DEventAction = z.infer<typeof canvas2dEventActionSchema>


export type CollapseDataNodeType = {
  displayName?: string
  expand?: boolean
  visible?: boolean
  disabled?: boolean
  icon?: string
  blendColor?: string
  body?: string
  children?: CollapseDataNodeType[]
}

export const collapseDataNodeSchema: z.ZodType<CollapseDataNodeType> = z.lazy(() =>
  z
    .object({
      displayName: z.string().optional(),
      expand: z.boolean().optional(),
      visible: z.boolean().optional(),
      disabled: z.boolean().optional(),
      icon: z.string().optional(),
      blendColor: z.string().optional(),
      body: z.string().optional(),
      children: z.array(collapseDataNodeSchema).optional(),
    })
    .passthrough(),
)

export const collapseIconItemSchema = z
  .object({
    icon: z.string().optional(),
    name: z.string().optional(),
    position: z.enum(['onLabelLeft', 'onLabelRight', 'onFoldIconLeft', 'onFoldIconRight']).optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
  })
  .passthrough()

export const collapseHeadStyleSchema = z
  .object({
    background: z.string().optional(),
    backgroundImage: z.string().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    widthFull: z.boolean().optional(),
    icons: z.array(collapseIconItemSchema).optional(),
    draw: z.string().optional(),
    bottomLineWidth: z.number().optional(),
    bottomLineColor: z.string().optional(),
  })
  .passthrough()

export const collapseLabelStyleSchema = z
  .object({
    visible: z.boolean().optional(),
    color: z.string().optional(),
    font: z.string().optional(),
    align: z.enum(['left', 'center', 'right']).optional(),
    vAlign: z.enum(['top', 'middle', 'bottom']).optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
    lineHeight: z.number().optional(),
    backgroundImage: z.string().optional(),
    backgroundImageOffsetX: z.number().optional(),
    backgroundImageOffsetY: z.number().optional(),
    backgroundImagePadding: z.union([z.number(), z.array(z.number())]).optional(),
    icon: z.string().optional(),
    iconWidth: z.number().min(0).max(4000).optional(),
    iconHeight: z.number().min(0).max(4000).optional(),
    draw: z.string().optional(),
    shadowColor: z.string().optional(),
    shadowBlur: z.number().min(0).max(4000).optional(),
    shadowOffsetX: z.number().optional(),
    shadowOffsetY: z.number().optional(),
  })
  .passthrough()

export const collapseExpandIconStyleSchema = z
  .object({
    expandIcon: z.string().optional(),
    collapseIcon: z.string().optional(),
    expandIconBlendColor: z.string().optional(),
    collapseIconBlendColor: z.string().optional(),
    expandIconTips: z.string().optional(),
    collapseIconTips: z.string().optional(),
    expandRotation: z.number().optional(),
    collapseRotation: z.number().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
    position: z.enum(['left', 'center', 'right']).optional(),
  })
  .passthrough()

export const collapseBodyStyleSchema = z
  .object({
    background: z.string().optional(),
    height: z.number().optional(),
    getHeight: z.string().optional(),
    draw: z.string().optional(),
    icon: z.string().optional(),
    iconWidth: z.number().optional(),
    iconHeight: z.number().optional(),
    iconWidthFull: z.boolean().optional(),
    iconHeightFull: z.boolean().optional(),
    iconAlign: z.enum(['left', 'center', 'right']).optional(),
    iconVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
  })
  .passthrough()

export const collapsePaletteIconStyleSchema = z
  .object({
    icon: z.string().optional(),
    background: z.string().optional(),
    blendColor: z.string().optional(),
    blendMode: z.enum(['multiply', 'override', 'override_rgb', 'override_a']).optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    margin: z.union([z.number(), z.array(z.number())]).optional(),
    backgroundCornerRadius: z.union([z.number(), z.array(z.number())]).optional(),
  })
  .passthrough()

export const collapseBorderStyleSchema = z
  .object({
    color: z.string().optional(),
    width: z.number().optional(),
    pattern: z.array(z.number()).optional(),
    dashOffset: z.number().optional(),
    cap: z.enum(['butt', 'round', 'square']).optional(),
    join: z.enum(['miter', 'round', 'bevel']).optional(),
    cornerRadius: z.union([z.number(), z.array(z.number())]).optional(),
  })
  .passthrough()

export const collapseStateStyleSchema = z
  .object({
    background: z.string().optional(),
    backgroundImage: z.string().optional(),
    labelColor: z.string().optional(),
    labelFont: z.string().optional(),
    expandIconBlendColor: z.string().optional(),
    collapseIconBlendColor: z.string().optional(),
    bottomLineColor: z.string().optional(),
    icons: z.array(collapseIconItemSchema).optional(),
    paletteIcon: z.string().optional(),
    paletteIconBlendColor: z.string().optional(),
    paletteIconBackground: z.string().optional(),
    triggerEvent: z.boolean().optional(),
    icon: z.string().optional(),
    width: z.number().min(0).max(4000).optional(),
    height: z.number().min(0).max(4000).optional(),
    contentLabelFont: z.string().optional(),
    contentLabelColor: z.string().optional(),
    timeLabelFont: z.string().optional(),
    timeLabelColor: z.string().optional(),
  })
  .passthrough()

export const collapseTrackStyleSchema = z
  .object({
    color: z.string().optional(),
    cornerRadius: z.union([z.number(), z.array(z.number())]).optional(),
    extendSize: z.number().optional(),
  })
  .passthrough()

export const collapseAutoScrollStyleSchema = z
  .object({
    direction: z.enum(['', 'h', 'v']).optional(),
    step: z.number().optional(),
    pauseWhenHover: z.boolean().optional(),
    animationType: z.enum(['loop', 'pingpong', 'walk-stop']).optional(),
    walkDistance: z.number().optional(),
    pauseDuration: z.number().optional(),
  })
  .passthrough()

export const collapseScrollbarStyleSchema = z
  .object({
    scrollbarColor: z.string().optional(),
    scrollbarGap: z.number().optional(),
    scrollbarWidth: z.number().optional(),
    scrollbarWidthAbsolute: z.boolean().optional(),
    scrollbarInteractiveSize: z.number().optional(),
    scrollSpeed: z.number().optional(),
    padding: z.union([z.number(), z.array(z.number())]).optional(),
    trackStyle: collapseTrackStyleSchema.optional(),
    autoScrollStyle: collapseAutoScrollStyleSchema.optional(),
    scrollable: z.boolean().optional(),
    pannable: z.boolean().optional(),
    autoHideScrollbar: z.boolean().optional(),
    momentumScroll: z.boolean().optional(),
    stopPropagation: z.boolean().optional(),
  })
  .passthrough()

export interface LoadingStyleConfig {
  image: string
  background: string
  width: number
  height: number
  offsetX: number
  offsetY: number
}

export const loadingStyleSchema = z
  .object({
    image: z.string().optional(),
    background: z.string().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
  })
  .passthrough()

export const collapseLoadingStyleSchema = loadingStyleSchema

export const timelineLabelStyleSchema = z
  .object({
    align: z.enum(['left', 'center', 'right']).optional(),
    vAlign: z.enum(['top', 'middle', 'bottom']).optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional(),
    font: z.string().optional(),
    color: z.string().optional(),
    lineHeight: z.number().optional(),
    backgroundImage: z.string().optional(),
    backgroundImageOffsetX: z.number().optional(),
    backgroundImageOffsetY: z.number().optional(),
    backgroundImagePadding: z.union([z.number(), z.array(z.number())]).optional(),
    icon: z.string().optional(),
    iconWidth: z.number().min(0).max(4000).optional(),
    iconHeight: z.number().min(0).max(4000).optional(),
    draw: z.string().optional(),
  })
  .passthrough()

export const timelineTimeLabelStyleSchema = timelineLabelStyleSchema
  .extend({
    formatter: z.string().optional(),
  })
  .passthrough()

export const timelineIconStyleSchema = z
  .object({
    icon: z.string().optional(),
    width: z.number().min(0).max(4000).optional(),
    height: z.number().min(0).max(4000).optional(),
    draw: z.string().optional(),
  })
  .passthrough()

export const timelineConnectLineStyleSchema = z
  .object({
    color: z.string().optional(),
    width: z.number().min(0).max(4000).optional(),
    pattern: z.array(z.number()).optional(),
  })
  .passthrough()

export const timelineTimeLineStyleSchema = z
  .object({
    position: z.enum(['hTop', 'hMiddle', 'hBottom', 'vLeft', 'vCenter', 'vRight']).optional(),
    width: z.number().min(0).max(4000).optional(),
    color: z.string().optional(),
    pattern: z.array(z.number()).optional(),
    roundLinecap: z.boolean().optional(),
  })
  .passthrough()

export const timelineProgressLineStyleSchema = z
  .object({
    width: z.number().min(0).max(4000).optional(),
    color: z.string().optional(),
    pattern: z.array(z.number()).optional(),
    roundLinecap: z.boolean().optional(),
  })
  .passthrough()

export const timelineSelectStyleSchema = z
  .object({
    icon: z.string().optional(),
    width: z.number().min(0).max(4000).optional(),
    height: z.number().min(0).max(4000).optional(),
    contentLabelFont: z.string().optional(),
    contentLabelColor: z.string().optional(),
    timeLabelFont: z.string().optional(),
    timeLabelColor: z.string().optional(),
  })
  .passthrough()

export const timelineScrollbarStyleSchema = z
  .object({
    scrollbarColor: z.string().optional(),
    scrollbarGap: z.number().optional(),
    scrollbarWidth: z.number().optional(),
    scrollbarWidthAbsolute: z.boolean().optional(),
    scrollbarInteractiveSize: z.number().optional(),
    scrollSpeed: z.number().optional(),
    padding: z.union([z.number(), z.array(z.number())]).optional(),
    trackStyle: z
      .object({
        color: z.string().optional(),
        cornerRadius: z.union([z.number(), z.array(z.number())]).optional(),
        extendSize: z.number().optional(),
      })
      .passthrough()
      .optional(),
    autoScrollStyle: collapseAutoScrollStyleSchema.optional(),
    scrollable: z.boolean().optional(),
    pannable: z.boolean().optional(),
    autoHideScrollbar: z.boolean().optional(),
    momentumScroll: z.boolean().optional(),
    stopPropagation: z.boolean().optional(),
  })
  .passthrough()

export const flopBackStyleSchema = z
  .object({
    color: z.string().optional(),
    image: z.string().optional(),
    borderWidth: z.number().min(0).max(4000).optional(),
    borderColor: z.string().optional(),
    cornerRadius: z.union([z.number().min(0).max(4000), z.array(z.number().min(0).max(4000))]).optional(),
    shadowColor: z.string().optional(),
    shadowBlur: z.number().min(0).max(4000).optional(),
    shadowOffsetX: z.number().optional(),
    shadowOffsetY: z.number().optional(),
  })
  .passthrough()

export const flopSplitLineStyleSchema = z
  .object({
    color: z.string().optional(),
    width: z.number().min(0).max(4000).optional(),
  })
  .passthrough()

export const flopSeparatorStyleSchema = z
  .object({
    visible: z.boolean().optional(),
    digitalMode: z.boolean().optional(),
    width: z.number().min(0).max(4000).optional(),
    gap: z.union([z.number(), z.array(z.number())]).optional(),
    separator: z.string().optional(),
    color: z.string().optional(),
    font: z.string().optional(),
  })
  .passthrough()

export const flopTransitionSchema = z
  .object({
    enabled: z.boolean().optional(),
    duration: z.number().min(0).max(60000).optional(),
    frames: z.number().min(0).max(3600).optional(),
    easing: z.string().optional(),
  })
  .passthrough()

export const node2dSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: node2dTypeSchema,
  parentId: z.string().nullable().default(null),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
  x: z.number().default(0),
  y: z.number().default(0),
  width: z.number().default(140),
  height: z.number().default(84),
  rotation: z.number().default(0),
  fill: z.string().default('#1e293b'),
  stroke: z.string().default('#ffffff'),
  strokeWidth: z.number().default(0),
  opacity: z.number().min(0).max(1).default(1),
  cornerRadius: z.number().default(0),
  arcClose: z.boolean().optional(),
  closePath: z.boolean().optional(),
  shapeCircle: z.boolean().optional(),
  arcCircle: z.boolean().optional(),
  startAngle: z.number().optional(),
  endAngle: z.number().optional(),
  starRatio: z.number().min(0.05).max(0.95).optional(),
  selectable: z.boolean().optional(),
  movable: z.boolean().optional(),
  editable: z.boolean().optional(),
  pixelPerfect: z.boolean().optional(),
  interactive: z.boolean().optional(),
  gray: z.boolean().optional(),
  anchorX: z.number().min(0).max(1).optional(),
  anchorY: z.number().min(0).max(1).optional(),
  scaleX: z.number().optional(),
  scaleY: z.number().optional(),
  clipPercentage: z.number().min(0).max(1).optional(),
  clipDirection: z.enum(['none', 'left', 'right', 'top', 'bottom']).optional(),
  cursor: z.string().optional(),
  prefix: z.string().optional(),
  state: z.string().optional(),
  imageStretch: z.enum(['fill', 'uniform', 'center']).optional(),
  /** CDP shape.repeat.image 图案叠加（基础图形共享） */
  shapeRepeatImage: z.string().optional(),
  shapeRepeatStretch: z.enum(['none', 'fill', 'uniform', 'centerUniform']).optional(),
  shapeRepeatRotation: z.number().optional(),
  bodyColor: z.string().optional(),
  arrowStyle: z
    .enum(['solid', 'concave', 'empty', 'line', 'circle', 'diamond', 'double', 'double2', 'doubleLine', 'doubleLine2'])
    .optional(),
  borderPattern: z.enum(['solid', 'dashed', 'dotted']).optional(),
  capStyle: z.enum(['butt', 'round', 'square']).optional(),
  joinStyle: z.enum(['miter', 'round', 'bevel']).optional(),
  dashEnabled: z.boolean().optional(),
  dashPattern: z.enum(['solid', 'dashed', 'dotted']).optional(),
  dashWidth: z.number().min(0).optional(),
  dashColor: z.string().optional(),
  dash3d: z.boolean().optional(),
  dash3dColor: z.string().optional(),
  dashOffset: z.number().optional(),
  // 管线（CDP comp.base.line）扩展属性
  pipelinePreset: z.number().int().min(1).max(27).optional(),
  edgeGap: z.number().min(0).optional(),
  edgeOrtho: z.number().min(0).max(1).optional(),
  edgeSourceAnchorX: z.number().optional(),
  edgeSourceAnchorY: z.number().optional(),
  edgeSourceOffsetX: z.number().optional(),
  edgeSourceOffsetY: z.number().optional(),
  edgeSourceArrowShow: z.boolean().optional(),
  edgeSourceArrowStyle: z
    .enum(['solid', 'concave', 'empty', 'line', 'circle', 'diamond', 'double', 'double2', 'doubleLine', 'doubleLine2'])
    .optional(),
  edgeSourceArrowScale: z.number().min(0.1).optional(),
  edgeTargetAnchorX: z.number().optional(),
  edgeTargetAnchorY: z.number().optional(),
  edgeTargetOffsetX: z.number().optional(),
  edgeTargetOffsetY: z.number().optional(),
  edgeTargetArrowShow: z.boolean().optional(),
  edgeTargetArrowStyle: z
    .enum(['solid', 'concave', 'empty', 'line', 'circle', 'diamond', 'double', 'double2', 'doubleLine', 'doubleLine2'])
    .optional(),
  edgeTargetArrowScale: z.number().min(0.1).optional(),
  borderWidthAbsolute: z.boolean().optional(),
  borderDashPattern: z.array(z.number()).optional(),
  dashCustomPattern: z.array(z.number()).optional(),
  border3d: z.boolean().optional(),
  border3dColor: z.string().optional(),
  edgeWidth: z.number().min(0).optional(),
  edgeColor: z.string().optional(),
  flowEnabled: z.boolean().optional(),
  flowGradient: z.boolean().optional(),
  flowStep: z.number().optional(),
  flowSpeed: z.number().optional(),
  flowBeginPercent: z.number().min(0).max(1).optional(),
  flowGradientColor: z.string().optional(),
  flowGradientEdgeColor: z.string().optional(),
  flowGap: z.number().min(0).optional(),
  flowLength: z.number().min(1).optional(),
  flowPrecision: z.number().min(0).optional(),
  stretch: z.enum(['fill', 'uniform', 'centerUniform']).optional(),
  hostNodeId: z.string().optional(),
  attachNodeId: z.string().optional(),
  layoutH: z.enum(['left', 'right', 'leftright', 'center', 'scale']).optional(),
  layoutV: z.enum(['top', 'bottom', 'topbottom', 'center', 'scale']).optional(),
  blendColor: z.string().optional(),
  isClickDisabled: z.boolean().optional(),
  noteEnabled: z.boolean().optional(),
  noteText: z.string().optional(),
  noteFontSize: z.number().min(6).optional(),
  noteColor: z.string().optional(),
  noteFontFamily: z.string().optional(),
  noteFontWeight: z.enum(['normal', 'bold']).optional(),
  noteFontStyle: z.enum(['normal', 'italic']).optional(),
  noteScale: z.number().optional(),
  noteBackground: z.string().optional(),
  notePosition: z
    .enum(['topRight', 'top', 'topLeft', 'right', 'center', 'left', 'bottomRight', 'bottom', 'bottomLeft'])
    .optional(),
  // 通用文本标签（CDP label）
  labelText: z.string().optional(),
  labelFontFamily: z.string().optional(),
  labelFontSize: z.number().min(6).optional(),
  labelFontWeight: z.enum(['normal', 'bold']).optional(),
  labelFontStyle: z.enum(['normal', 'italic']).optional(),
  labelColor: z.string().optional(),
  labelScale: z.number().optional(),
  labelBackground: z.string().optional(),
  labelPosition: z.enum(['top', 'bottom', 'left', 'right', 'center']).optional(),
  labelOffsetX: z.number().optional(),
  labelOffsetY: z.number().optional(),
  labelRotation: z.number().optional(),
  // 通用选中样式（CDP selected）
  selectWidth: z.number().min(0).optional(),
  selectColor: z.string().optional(),
  selectPadding: z.number().min(0).optional(),
  selectType: z.enum(['shadow', 'rect', 'circle', 'oval', 'roundRect']).optional(),
  selectKeepShadow: z.boolean().optional(),
  selectShadowBlur: z.number().min(0).optional(),
  selectShadowOffsetX: z.number().optional(),
  selectShadowOffsetY: z.number().optional(),
  shadowEnabled: z.boolean().optional(),
  shadowInset: z.boolean().optional(),
  shadowColor: z.string().optional(),
  shadowBlur: z.number().min(0).optional(),
  shadowOffsetX: z.number().optional(),
  shadowOffsetY: z.number().optional(),
  text: z.string().optional(),
  textBackground: z.string().optional(),
  letterSpacing: z.number().optional(),
  textBorderColor: z.string().optional(),
  textBorderWidth: z.number().min(0).optional(),
  textFrameColor: z.string().optional(),
  textFrameWidth: z.number().min(0).optional(),
  textDecoration: z.enum(['none', 'overline', 'underline', 'line-through']).optional(),
  fontSize: z.number().default(14),
  textColor: z.string().optional(),
  fontWeight: z.enum(['normal', 'bold']).optional(),
  fontStyle: z.enum(['normal', 'italic']).optional(),
  fontFamily: z.string().optional(),
  textAlign: z.enum(['left', 'center', 'right']).optional(),
  verticalAlign: z.enum(['top', 'middle', 'bottom']).optional(),
  lineHeight: z.number().min(1).max(3).optional(),
  placeholder: z.string().optional(),
  unit: z.string().optional(),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  chartSmooth: z.boolean().optional(),
  chartShowLegend: z.boolean().optional(),
  chartShowGrid: z.boolean().optional(),
  chartConfig: z
    .object({
      legendPosition: z.enum(['top', 'bottom', 'left', 'right']).optional(),
      showLabel: z.boolean().optional(),
      lineWidth: z.number().min(1).max(12).optional(),
      showSymbol: z.boolean().optional(),
      symbolSize: z.number().min(2).max(24).optional(),
      symbolType: z.enum(['circle', 'rect', 'triangle', 'diamond']).optional(),
      areaOpacity: z.number().min(0).max(1).optional(),
      barWidth: z.number().min(4).max(60).optional(),
      barRadius: z.number().min(0).max(24).optional(),
      showBarBackground: z.boolean().optional(),
      innerRadius: z.number().min(0).max(85).optional(),
      outerRadius: z.number().min(20).max(95).optional(),
      startAngle: z.number().min(-360).max(720).optional(),
      endAngle: z.number().min(-360).max(720).optional(),
      padAngle: z.number().min(0).max(15).optional(),
      roseType: z.enum(['radius', 'area']).optional(),
      radarShape: z.enum(['polygon', 'circle']).optional(),
      splitNumber: z.number().int().min(2).max(12).optional(),
      funnelSort: z.enum(['descending', 'ascending', 'none']).optional(),
      funnelAlign: z.enum(['center', 'left', 'right']).optional(),
      funnelGap: z.number().min(0).max(16).optional(),
      upColor: z.string().optional(),
      downColor: z.string().optional(),
      lowColor: z.string().optional(),
      highColor: z.string().optional(),
      orient: z.enum(['LR', 'TB', 'RL', 'BT']).optional(),
      treemapBreadcrumb: z.boolean().optional(),
      treemapGap: z.number().min(0).max(12).optional(),
      treeLayout: z.enum(['orthogonal', 'radial']).optional(),
      treeEdgeShape: z.enum(['curve', 'polyline']).optional(),
      xAxisName: z.string().optional(),
      yAxisName: z.string().optional(),
      waveAmplitude: z.number().min(1).max(20).optional(),
      pieDepth: z.number().min(2).max(40).optional(),
      labelPosition: z.enum(['inside', 'outside', 'top', 'right', 'center']).optional(),
      gaugePointerColor: z.string().optional(),
      gaugeTrackColor: z.string().optional(),
      progressType: z.enum(['line', 'circle', 'dashboard']).optional(),
      showValueLabel: z.boolean().optional(),
      valueFormatter: z.string().optional(),
      mapRegion: z.enum(['china', 'world', 'park']).optional(),
      rankTopN: z.number().int().min(3).max(20).optional(),
      barGap: z.number().min(0).max(60).optional(),
      bubbleMinSize: z.number().min(4).max(30).optional(),
      bubbleMaxSize: z.number().min(16).max(80).optional(),
      showSplitLine: z.boolean().optional(),
      tooltipEnabled: z.boolean().optional(),
      titleAlign: z.enum(['left', 'center', 'right']).optional(),
      titleFontSize: z.number().min(10).max(28).optional(),
      legendColor: z.string().optional(),
      showXAxis: z.boolean().optional(),
      showYAxis: z.boolean().optional(),
      axisColor: z.string().optional(),
      axisFontSize: z.number().min(8).max(18).optional(),
      splitLineColor: z.string().optional(),
      splitLineType: z.enum(['dashed', 'solid', 'dotted']).optional(),
      labelColor: z.string().optional(),
      labelFontSize: z.number().min(8).max(22).optional(),
      labelLineLength: z.number().min(4).max(30).optional(),
      ringCenterTitle: z.string().optional(),
      liquidShape: z.enum(['circle', 'rect', 'roundRect', 'diamond']).optional(),
      liquidReverse: z.boolean().optional(),
      liquidWaveLength: z.number().min(12).max(160).optional(),
      liquidBackWaveColor: z.string().optional(),
      liquidWaves: z
        .array(
          z.object({
            color: z.string(),
            length: z.number().positive(),
            height: z.number().positive(),
            speed: z.number(),
            opacity: z.number().min(0).max(1).optional(),
          }),
        )
        .optional(),
      liquidBgColor: z.string().optional(),
      liquidBorderColor: z.string().optional(),
      liquidPrecision: z.number().int().min(0).max(4).optional(),
      showLiquidBorder: z.boolean().optional(),
      liquidBorderWidth: z.number().min(0).max(10).optional(),
      /** 水波图边框样式（1:1 对标 CDP liquid borderStyle） */
      liquidBorderStyle: z
        .object({
          width: z.number().min(0).optional(),
          color: z.string().optional(),
          pattern: z.array(z.number().nonnegative()).optional(),
          cap: z.enum(['butt', 'round', 'square']).optional(),
        })
        .optional(),
      /** 水波图文本样式（1:1 对标 CDP liquid labelStyle） */
      liquidLabelStyle: z
        .object({
          visible: z.boolean().optional(),
          color: z.string().optional(),
          font: z.string().optional(),
          align: z.enum(['auto', 'left', 'center', 'right']).optional(),
          vAlign: z.enum(['auto', 'top', 'middle', 'bottom']).optional(),
          offsetX: z.number().optional(),
          offsetY: z.number().optional(),
          rotate: z.number().optional(),
          lineHeight: z.number().min(0).optional(),
          overflow: z.enum(['clip', 'ellipsis', 'break', 'breakWord']).optional(),
          ellipsis: z.string().optional(),
          precision: z.number().int().min(0).max(4).optional(),
          formatter: z.string().optional(),
          getFormatter: z.string().optional(),
          rich: z.array(z.any()).optional(),
          padding: z.union([z.number(), z.array(z.number())]).optional(),
          width: z.number().min(0).optional(),
          height: z.number().min(0).optional(),
          background: z.string().optional(),
          draw: z.string().optional(),
          borderColor: z.string().optional(),
          borderWidth: z.number().min(0).optional(),
          borderPattern: z.array(z.number().nonnegative()).optional(),
          borderDashOffset: z.number().optional(),
          cornerRadius: z.union([z.number().min(0), z.array(z.number().min(0))]).optional(),
          shadowColor: z.string().optional(),
          shadowBlur: z.number().min(0).optional(),
          shadowOffsetX: z.number().optional(),
          shadowOffsetY: z.number().optional(),
        })
        .optional(),
      /** 水波图过渡动画（1:1 对标 CDP common.transition） */
      liquidTransition: z
        .object({
          enabled: z.boolean().optional(),
          duration: z.number().min(0).optional(),
          frames: z.number().min(0).optional(),
          easing: z.string().optional(),
        })
        .optional(),
      gaugeShowPointer: z.boolean().optional(),
      gaugeShowTicks: z.boolean().optional(),
      gaugeTickCount: z.number().int().min(5).max(40).optional(),
      gaugeClockwise: z.boolean().optional(),
      gaugeValueLineVisible: z.boolean().optional(),
      gaugeValueLineRadius: z.number().min(30).max(100).optional(),
      gaugeValueLineWidth: z.number().min(2).max(28).optional(),
      gaugeValueLineCap: z.enum(['butt', 'round', 'square']).optional(),
      gaugeValueLineColor: z.string().optional(),
      gaugePointerStyle: z.enum(['taper', 'needle', 'triangle', 'arrow']).optional(),
      gaugePointerLength: z.number().min(10).max(100).optional(),
      gaugePointerWidth: z.number().min(2).max(24).optional(),
      gaugePointerOffsetX: z.number().min(-100).max(100).optional(),
      gaugePointerOffsetY: z.number().min(-100).max(100).optional(),
      gaugeFitValueColor: z.boolean().optional(),
      gaugeShowReadout: z.boolean().optional(),
      gaugeLines: z
        .array(
          z.object({
            radius: z.number().min(20).max(110),
            width: z.number().min(1).max(32),
            color: z.string(),
            cap: z.enum(['butt', 'round', 'square']).optional(),
            fitValueColor: z.boolean().optional(),
            splitSegments: z
              .array(
                z.object({
                  to: z.number(),
                  color: z.string(),
                }),
              )
              .optional(),
          }),
        )
        .optional(),
      gaugeSplitSegments: z
        .array(
          z.object({
            to: z.number(),
            color: z.string(),
          }),
        )
        .optional(),
      gaugeTicks: z
        .array(
          z.object({
            position: z.enum(['inside', 'outside']),
            radius: z.number().min(30).max(110),
            interval: z.number().positive(),
            length: z.number().min(2).max(24),
            width: z.number().min(0.5).max(6),
            color: z.string(),
          }),
        )
        .optional(),
      gaugeIconTicks: z
        .array(
          z.object({
            icon: z.enum(['circle', 'diamond', 'triangle', 'rect', 'star']),
            color: z.string(),
            radius: z.number().min(20).max(115),
            interval: z.number().positive(),
            size: z.number().min(2).max(24),
            autoRotate: z.boolean().optional(),
          }),
        )
        .optional(),
      gaugeLabels: z
        .array(
          z.object({
            radius: z.number().min(20).max(115),
            interval: z.number().positive(),
            color: z.string(),
            fontSize: z.number().min(8).max(24),
            formatter: z.string().optional(),
          }),
        )
        .optional(),
      gaugeShowScaleLabels: z.boolean().optional(),
      gaugeLabelRadius: z.number().min(30).max(115).optional(),
      gaugeLabelInterval: z.number().positive().optional(),
      gaugeLabelFormatter: z.string().optional(),
      // Multi-axis lists (1:1 CDP xAxisList[] / yAxisList[])
      xAxisList: z
        .array(
          z.object({
            name: z.string().optional(),
            type: z.enum(['category', 'value', 'time', 'log']).optional(),
            position: z.enum(['bottom', 'top']).optional(),
            visible: z.boolean().optional(),
            min: z.number().optional(),
            max: z.number().optional(),
            splitNumber: z.number().int().min(2).max(20).optional(),
            reverse: z.boolean().optional(),
            offset: z.number().min(0).max(120).optional(),
            boundaryGap: z.boolean().optional(),
            showAxisLine: z.boolean().optional(),
            axisLineColor: z.string().optional(),
            showAxisTick: z.boolean().optional(),
            labelColor: z.string().optional(),
            labelFontSize: z.number().min(8).max(18).optional(),
            labelRotate: z.number().min(-90).max(90).optional(),
            labelFormatter: z.string().optional(),
            showSplitLine: z.boolean().optional(),
            splitLineType: z.enum(['dashed', 'solid', 'dotted']).optional(),
            splitLineColor: z.string().optional(),
          }),
        )
        .optional(),
      yAxisList: z
        .array(
          z.object({
            name: z.string().optional(),
            type: z.enum(['value', 'category', 'time', 'log']).optional(),
            position: z.enum(['left', 'right']).optional(),
            visible: z.boolean().optional(),
            min: z.number().optional(),
            max: z.number().optional(),
            splitNumber: z.number().int().min(2).max(20).optional(),
            reverse: z.boolean().optional(),
            offset: z.number().min(0).max(120).optional(),
            alignTicks: z.boolean().optional(),
            showAxisLine: z.boolean().optional(),
            axisLineColor: z.string().optional(),
            showAxisTick: z.boolean().optional(),
            labelColor: z.string().optional(),
            labelFontSize: z.number().min(8).max(18).optional(),
            labelRotate: z.number().min(-90).max(90).optional(),
            labelFormatter: z.string().optional(),
            showSplitLine: z.boolean().optional(),
            splitLineType: z.enum(['dashed', 'solid', 'dotted']).optional(),
            splitLineColor: z.string().optional(),
          }),
        )
        .optional(),
      // Multi-series & multi-slice palette (1:1 CDP colors[], decoupled from dataModel)
      colors: z.array(z.string()).optional(),
      // Pie / Ring / Pie3D / Rose (1:1 CDP pie & pie3d)
      centerX: z.number().min(10).max(90).optional(),
      centerY: z.number().min(10).max(90).optional(),
      pieClockwise: z.boolean().optional(),
      pieTotalAngle: z.number().min(60).max(360).optional(),
      pieMinAngle: z.number().min(0).max(30).optional(),
      pieShowZero: z.boolean().optional(),
      pieBorderColor: z.string().optional(),
      pieBorderWidth: z.number().min(0).max(8).optional(),
      pieBorderRadius: z.number().min(0).max(20).optional(),
      pieShowRing: z.boolean().optional(),
      pieRingBgColor: z.string().optional(),
      pieInnerLabelVisible: z.boolean().optional(),
      pieInnerLabelColor: z.string().optional(),
      pieInnerLabelFormatter: z.string().optional(),
      pieOuterLabelFormatter: z.string().optional(),
      pieAvoidLabelOverlap: z.boolean().optional(),
      pieLabelLineColor: z.string().optional(),
      pie3dScale: z.number().min(0.35).max(1).optional(),
      pie3dOffset: z.number().min(0).max(24).optional(),
      pie3dBottomVisible: z.boolean().optional(),
      // Ring (1:1 CDP concentric multi-ring chart)
      ringMaxValue: z.number().positive().optional(),
      ringLevelGap: z.number().min(0).max(50).optional(),
      ringSortType: z.enum(['none', 'ascending', 'descending']).optional(),
      ringRoundCap: z.boolean().optional(),
      ringValueLabelVisible: z.boolean().optional(),
      // Radar / Line / Area / Scatter / Bubble (1:1 CDP radar & chart)
      radarNameGap: z.number().min(2).max(30).optional(),
      radarShowAxisName: z.boolean().optional(),
      radarAxisNameColor: z.string().optional(),
      radarShowSplitArea: z.boolean().optional(),
      radarSplitAreaColor: z.string().optional(),
      radarAxisLineColor: z.string().optional(),
      radarClockwise: z.boolean().optional(),
      lineType: z.enum(['solid', 'dashed', 'dotted']).optional(),
      lineStep: z.enum(['none', 'start', 'middle', 'end']).optional(),
      xAxisLabelRotate: z.number().min(-90).max(90).optional(),
      tooltipTrigger: z.enum(['axis', 'item']).optional(),
      axisPointerType: z.enum(['line', 'shadow', 'cross', 'none']).optional(),
      gridPaddingTop: z.number().min(4).max(80).optional(),
      gridPaddingRight: z.number().min(4).max(80).optional(),
      gridPaddingBottom: z.number().min(4).max(80).optional(),
      gridPaddingLeft: z.number().min(8).max(100).optional(),
      // Bar / PercentBar / Butterfly (1:1 CDP chart, percentageBar, butterflyChart)
      barBackgroundColor: z.string().optional(),
      barBorderColor: z.string().optional(),
      barBorderWidth: z.number().min(0).max(6).optional(),
      percentBarGap: z.number().min(0).max(12).optional(),
      butterflyLeftTitle: z.string().optional(),
      butterflyRightTitle: z.string().optional(),
      // Candlestick / Boxplot / CirclePack / Map / Rank
      candleShowMA: z.boolean().optional(),
      boxBorderWidth: z.number().min(1).max(6).optional(),
      boxShowOutliers: z.boolean().optional(),
      circlePackGap: z.number().min(0).max(20).optional(),
      circlePackBorderColor: z.string().optional(),
      circlePackBorderWidth: z.number().min(0).max(6).optional(),
      circlePackColorsByLevel: z.boolean().optional(),
      mapBorderColor: z.string().optional(),
      mapBorderWidth: z.number().min(0.5).max(6).optional(),
      mapShowLines: z.boolean().optional(),
      mapPointSize: z.number().min(4).max(24).optional(),
      rankIgnoreZero: z.boolean().optional(),
      rankShowIndex: z.boolean().optional(),
      rankUnit: z.string().optional(),
      rankNumColor: z.string().optional(),
      progressValueMode: z.enum(['percent', 'value']).optional(),
      progressLabelPos: z.enum(['right', 'left', 'top', 'bottom', 'inside']).optional(),
      successValue: z.number().min(0).max(10000).optional(),
      successColor: z.string().optional(),
      roundLinecap: z.boolean().optional(),
      progressVertical: z.boolean().optional(),
      progressEndShape: z.enum(['default', 'shear', 'diamond']).optional(),
      progressEndShapeWidth: z.number().min(2).max(40).optional(),
      progressGapToBack: z.number().min(0).max(12).optional(),
      progressStripe: z.boolean().optional(),
      progressStripeWidth: z.number().min(2).max(30).optional(),
      progressStripeGap: z.number().min(1).max(24).optional(),
      progressStripeBack: z.boolean().optional(),
      backLineWidth: z.number().min(4).max(40).optional(),
      backLineCornerRadius: z.number().min(0).max(20).optional(),
      ringClockwise: z.boolean().optional(),
      ringRadius: z.number().min(20).max(100).optional(),
      stripeGapAngle: z.number().min(1).max(30).optional(),
      dashboardOpenAngle: z.number().min(20).max(240).optional(),
      dashboardOpenDirection: z.enum(['bottom', 'top', 'left', 'right']).optional(),
      showPercentSign: z.boolean().optional(),
    })
    .optional(),
  /** 图表与数据组件数据绑定配置（1:1 对标 CDP chartDBDialog / pieDBDialog / radarDBDialog / mapDBDialog） */
  chartData: z
    .object({
      sourceMode: z.enum(['static', 'property', 'datasource']).default('static'),
      /** 绑定的图标自定义属性键（对应 CDP attr@xxx） */
      boundAttr: z.string().optional(),
      /** 外部数据源槽位键（预留，暂不对接真实 IoT 协议） */
      dataSourceKey: z.string().optional(),
      /** 场景态完整数据源绑定配置（dataset / dataPoint / device / code / i18n） */
      bindingSlot: bindingSlotSchema.optional(),
      /** 自动刷新周期（毫秒，0 表示不自动刷新） */
      refreshIntervalMs: z.number().min(0).optional(),
      /** 字段映射（类目/维度字段、数值字段、系列字段） */
      xField: z.string().optional(),
      yField: z.string().optional(),
      seriesField: z.string().optional(),
      /** 数据过滤/转换表达式（可选） */
      transformExpr: z.string().optional(),
      /** 类目轴标签（折线/面积/柱状/条形/直方/排行/蝴蝶图） */
      categories: z.array(z.string()).optional(),
      /** 类目数据项样式（如柱样式） */
      categoryStyles: z.array(z.record(z.string(), z.unknown())).optional(),
      /** 多系列数值（折线/面积/柱状/条形/蝴蝶图） */
      series: z
        .array(
          z.object({
            name: z.string(),
            displayName: z.string().optional(),
            tag: z.string().optional(),
            type: z.enum(['line', 'area', 'bar', 'scatter', 'percentageBar', 'histogram', 'candlestick', 'boxplot', 'rangeBar']).optional(),
            visible: z.boolean().optional(),
            legendVisible: z.boolean().optional(),
            unit: z.string().optional(),
            barWidth: z.number().optional(),
            smooth: z.number().min(0).max(1).optional(),
            step: z.enum(['start', 'middle', 'end']).optional(),
            connectNulls: z.boolean().optional(),
            clip: z.boolean().optional(),
            sampling: z.enum(['', 'lttb', 'avg', 'max', 'min']).optional(),
            samplingThreshold: z.number().optional(),
            usePiecewise: z.boolean().optional(),
            barOffset: z.number().optional(),
            accessType: z.enum(['a', 's', 'p']).optional(),
            dataMode: z.string().optional(),
            lineStyle: z.record(z.string(), z.unknown()).optional(),
            areaStyle: z.record(z.string(), z.unknown()).optional(),
            itemStyle: z.record(z.string(), z.unknown()).optional(),
            barStyle: z.record(z.string(), z.unknown()).optional(),
            scatterStyle: z.record(z.string(), z.unknown()).optional(),
            histogramStyle: z.record(z.string(), z.unknown()).optional(),
            candlestickStyle: z.record(z.string(), z.unknown()).optional(),
            boxplotStyle: z.record(z.string(), z.unknown()).optional(),
            waterfallStyle: z.record(z.string(), z.unknown()).optional(),
            rangeBarStyle: z.record(z.string(), z.unknown()).optional(),
            labelStyle: z.record(z.string(), z.unknown()).optional(),
            markLines: z.array(z.record(z.string(), z.unknown())).optional(),
            markAreas: z.array(z.record(z.string(), z.unknown())).optional(),
            getValue: z.string().optional(),
            bottomPainter: z.string().optional(),
            topPainter: z.string().optional(),
            icon: z.string().optional(),
            iconWidth: z.number().optional(),
            iconHeight: z.number().optional(),
            color: z.string().optional(),
            seriesType: z
              .enum(['line', 'area', 'bar', 'scatter', 'percentBar', 'histogram', 'candlestick', 'boxplot', 'rangeBar'])
              .optional(),
            stack: z.string().optional(),
            yAxisIndex: z.number().int().min(0).optional(),
            xAxisIndex: z.number().int().min(0).optional(),
            style: z
              .object({
                smooth: z.boolean().optional(),
                lineWidth: z.number().min(1).max(12).optional(),
                lineType: z.enum(['solid', 'dashed', 'dotted']).optional(),
                showSymbol: z.boolean().optional(),
                symbolType: z.enum(['circle', 'rect', 'triangle', 'diamond']).optional(),
                symbolSize: z.number().min(2).max(24).optional(),
                areaOpacity: z.number().min(0).max(1).optional(),
                barWidth: z.number().min(4).max(60).optional(),
                barRadius: z.number().min(0).max(24).optional(),
                showBarBackground: z.boolean().optional(),
                barBorderWidth: z.number().min(0).max(6).optional(),
                upColor: z.string().optional(),
                downColor: z.string().optional(),
                boxBorderWidth: z.number().min(1).max(6).optional(),
                showLabel: z.boolean().optional(),
              })
              .optional(),
            data: z.array(z.union([z.number().nullable(), z.array(z.number().nullable())])),
          }),
        )
        .optional(),
      /** 名称-数值项（饼图/环图/三维饼图/玫瑰图/漏斗图/排行图） */
      pieItems: z
        .array(
          z.object({
            name: z.string(),
            value: z.number(),
            color: z.string().optional(),
            offset: z.number().optional(),
            visible: z.boolean().optional(),
            selectable: z.boolean().optional(),
            maxValue: z.number().positive().optional(),
            borderColor: z.string().optional(),
            tag: z.string().optional(),
            icon: z.string().optional(),
            iconWidth: z.number().optional(),
            iconHeight: z.number().optional(),
            itemStyle: z.record(z.string(), z.unknown()).optional(),
            labelStyle: z.record(z.string(), z.unknown()).optional(),
            innerLabelStyle: z.record(z.string(), z.unknown()).optional(),
            outerLabelStyle: z.record(z.string(), z.unknown()).optional(),
            labelLineStyle: z.record(z.string(), z.unknown()).optional(),
            valueLabelStyle: z.record(z.string(), z.unknown()).optional(),
            hoverStyle: z.record(z.string(), z.unknown()).optional(),
            selectStyle: z.record(z.string(), z.unknown()).optional(),
          }),
        )
        .optional(),
      /** 词云图专属数据模型（CDP ht.drawing.wordCloud dataModel） */
      wordCloudItems: z
        .array(
          z.object({
            displayName: z.string().optional(),
            name: z.string().optional(),
            tag: z.string().optional(),
            toolTip: z.string().optional(),
            weight: z.number().optional(),
            font: z.string().optional(),
            color: z.string().optional(),
            visible: z.boolean().optional(),
          }).passthrough(),
        )
        .optional(),
      /** 和弦图专属节点数据模型（CDP ht.drawing.chord dataModel） */
      chordNodes: z
        .array(
          z.object({
            displayName: z.string().optional(),
            name: z.string().optional(),
            tag: z.string().optional(),
            value: z.number().optional(),
            itemStyle: z.record(z.string(), z.unknown()).optional(),
            labelStyle: z.record(z.string(), z.unknown()).optional(),
            hoverStyle: z.record(z.string(), z.unknown()).optional(),
          }).passthrough(),
        )
        .optional(),
      /** 和弦图专属连线数据模型（CDP ht.drawing.chord links） */
      chordLinks: z
        .array(
          z.object({
            name: z.string().optional(),
            source: z.string(),
            target: z.string(),
            value: z.number(),
            disabled: z.boolean().optional(),
            lineStyle: z.record(z.string(), z.unknown()).optional(),
            labelStyle: z.record(z.string(), z.unknown()).optional(),
            hoverStyle: z.record(z.string(), z.unknown()).optional(),
            selectStyle: z.record(z.string(), z.unknown()).optional(),
          }).passthrough(),
        )
        .optional(),
      /** 漏斗图专属数据模型（CDP ht.drawing.funnel dataModel） */
      funnelItems: z
        .array(
          z.object({
            displayName: z.string().optional(),
            name: z.string().optional(),
            tag: z.string().optional(),
            value: z.number().optional(),
            icon: z.string().optional(),
            iconWidth: z.number().optional(),
            iconHeight: z.number().optional(),
            legendVisible: z.boolean().optional(),
          }).passthrough(),
        )
        .optional(),
      /** 架构图（CDP tidyTree）层级数据模型 */
      treeItems: z.array(z.record(z.string(), z.unknown())).optional(),
      /** line chart CDP categories/series model */
      /** 矩形树图层级数据项 */
      treeMapItems: z
        .array(
          z.object({
            name: z.string(),
            displayName: z.string().optional(),
            tag: z.string().optional(),
            visible: z.boolean().optional(),
            value: z.number().optional(),
            background: z.string().optional(),
            backgroundImage: z.string().optional(),
            cornerRadius: z.union([z.number(), z.array(z.number())]).optional(),
            children: z.array(z.record(z.string(), z.unknown())).optional(),
          }),
        )
        .optional(),
      /** 旭日图层级数据模型（CDP ht.drawing.sunburst dataModel） */
      sunburstItems: z
        .array(
          z.object({
            name: z.string(),
            displayName: z.string().optional(),
            tag: z.string().optional(),
            visible: z.boolean().optional(),
            value: z.number().optional(),
            color: z.string().optional(),
            itemStyle: z.record(z.string(), z.unknown()).optional(),
            labelStyle: z.record(z.string(), z.unknown()).optional(),
            hoverStyle: z.record(z.string(), z.unknown()).optional(),
            children: z.array(z.record(z.string(), z.unknown())).optional(),
          }),
        )
        .optional(),
      /** 桑基图节点模型（CDP ht.drawing.sankey dataModel） */
      sankeyNodes: z
        .array(z.object({ name: z.string(), displayName: z.string().optional(), depth: z.number().optional(), visible: z.boolean().optional(), itemStyle: z.record(z.string(), z.unknown()).optional(), labelStyle: z.record(z.string(), z.unknown()).optional() }))
        .optional(),
      /** 桑基图连线模型（CDP ht.drawing.sankey links） */
      sankeyLinks: z
        .array(z.object({ name: z.string().optional(), source: z.string(), target: z.string(), value: z.number(), disabled: z.boolean().optional(), visible: z.boolean().optional(), lineStyle: z.record(z.string(), z.unknown()).optional(), labelStyle: z.record(z.string(), z.unknown()).optional(), hoverStyle: z.record(z.string(), z.unknown()).optional(), selectStyle: z.record(z.string(), z.unknown()).optional() }))
        .optional(),
      /** 排行图快照数据模型（CDP ht.drawing.rank dataModel） */
      rankItems: z
        .array(
          z.object({
            name: z.string(),
            dataSource: z.array(z.object({
              key: z.string(),
              label: z.string(),
              num: z.number(),
              increaseTime: z.number().optional(),
              sortTime: z.number().optional(),
            })),
          }),
        )
        .optional(),
      /** 圆堆图专属层级数据模型（CDP ht.drawing.circlePacking dataModel） */
      circlePackItems: z
        .array(
          z.object({
            name: z.string(),
            displayName: z.string().optional(),
            tag: z.string().optional(),
            visible: z.boolean().optional(),
            value: z.number().optional(),
            color: z.string().optional(),
            borderColor: z.string().optional(),
            itemStyle: z.record(z.string(), z.unknown()).optional(),
            labelStyle: z.record(z.string(), z.unknown()).optional(),
            children: z.array(z.record(z.string(), z.unknown())).optional(),
          }),
        )
        .optional(),
      /** 雷达图系列数据模型（CDP radar dataModel，兼容旧版维度项） */
      radarItems: z
        .array(
          z.object({
            name: z.string(),
            tag: z.string().optional(),
            visible: z.boolean().optional(),
            item: z.array(z.unknown()).optional(),
            max: z.number().optional(),
            value: z.union([z.array(z.number()), z.number()]),
            lineStyle: z.record(z.string(), z.unknown()).optional(),
            symbolStyle: z.record(z.string(), z.unknown()).optional(),
            areaStyle: z.record(z.string(), z.unknown()).optional(),
            labelStyle: z.record(z.string(), z.unknown()).optional(),
            hoverStyle: z.record(z.string(), z.unknown()).optional(),
            icon: z.string().optional(),
            iconWidth: z.number().optional(),
            iconHeight: z.number().optional(),
            legendVisible: z.boolean().optional(),
          }),
        )
        .optional(),
      /** 点图 / 气泡图数据点 */
      scatterPoints: z
        .array(
          z.object({
            x: z.number(),
            y: z.number(),
            size: z.number().optional(),
            label: z.string().optional(),
          }),
        )
        .optional(),
      /** K 线图 OHLC 行 */
      ohlcRows: z
        .array(
          z.object({
            label: z.string(),
            open: z.number(),
            close: z.number(),
            low: z.number(),
            high: z.number(),
          }),
        )
        .optional(),
      /** 箱线图五数概括行 */
      boxplotRows: z
        .array(
          z.object({
            label: z.string(),
            values: z.array(z.number()).min(5).max(6),
          }),
        )
        .optional(),
      /** 地图坐标点 */
      mapPoints: z
        .array(
          z.object({
            name: z.string(),
            x: z.number(),
            y: z.number(),
            value: z.number().optional(),
          }),
        )
        .optional(),
    })
    .optional(),
  widgetConfig: z
    .object({
      tag: z.string().optional(),
      dateFormat: z.string().optional(),
      format: z.string().optional(),
      showSeconds: z.boolean().optional(),
      timeLanguage: z.enum(['zh', 'en', 'custom']).optional(),
      clockSunday: z.string().optional(),
      clockMonday: z.string().optional(),
      clockTuesday: z.string().optional(),
      clockWednesday: z.string().optional(),
      clockThursday: z.string().optional(),
      clockFriday: z.string().optional(),
      clockSaturday: z.string().optional(),
      clockFormatterCode: z.string().optional(),
      clockOffsetX: z.number().optional(),
      clockOffsetY: z.number().optional(),
      clockLineHeight: z.number().min(0).max(160).optional(),
      textShadowColor: z.string().optional(),
      textShadowBlur: z.number().min(0).max(64).optional(),
      textShadowOffsetX: z.number().min(-32).max(32).optional(),
      textShadowOffsetY: z.number().min(-32).max(32).optional(),
      prefixText: z.string().optional(),
      suffixText: z.string().optional(),
      decimals: z.number().int().min(0).max(6).optional(),
      decimal: z.number().int().min(0).max(20).optional(),
      useThousandSep: z.boolean().optional(),
      separatorGap: z.number().int().min(0).max(64).optional(),
      separatorChar: z.string().optional(),
      countLabelWidth: z.number().min(0).max(400).optional(),
      countLabelLineHeight: z.number().min(0).max(200).optional(),
      unitFontFamily: z.string().optional(),
      unitFontWeight: z.enum(['normal', 'bold']).optional(),
      unitFontStyle: z.enum(['normal', 'italic']).optional(),
      unitLabelWidth: z.number().min(0).max(400).optional(),
      unitAlign: z.enum(['left', 'center', 'right']).optional(),
      unitVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      unitOffsetX: z.number().min(-200).max(200).optional(),
      unitOffsetY: z.number().min(-200).max(200).optional(),
      unitShadowColor: z.string().optional(),
      unitShadowBlur: z.number().min(0).max(24).optional(),
      unitShadowOffsetX: z.number().min(-16).max(16).optional(),
      unitShadowOffsetY: z.number().min(-16).max(16).optional(),
      checkedText: z.string().optional(),
      uncheckedText: z.string().optional(),
      activeColor: z.string().optional(),
      inactiveColor: z.string().optional(),
      labelButtonGap: z.number().min(0).max(200).optional(),
      switchLabelOnButtonLeft: z.boolean().optional(),
      switchLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      switchLabelStrokeWidth: z.number().min(0).max(32).optional(),
      switchLabelStrokeColor: z.string().optional(),
      switchLabelShadowColor: z.string().optional(),
      switchLabelShadowBlur: z.number().min(0).max(100).optional(),
      switchLabelShadowOffsetX: z.number().min(-64).max(64).optional(),
      switchLabelShadowOffsetY: z.number().min(-64).max(64).optional(),
      switchBackWidth: z.number().min(1).max(4000).optional(),
      switchBackHeight: z.number().min(1).max(4000).optional(),
      switchBackCornerRadius: z.number().min(0).max(2000).optional(),
      switchBackBorderWidth: z.number().min(0).max(64).optional(),
      switchBackShadowBlur: z.number().min(0).max(200).optional(),
      switchBackShadowOffsetX: z.number().min(-200).max(200).optional(),
      switchBackShadowOffsetY: z.number().min(-200).max(200).optional(),
      switchBackActiveColor: z.string().optional(),
      switchBackActiveIcon: z.string().optional(),
      switchBackActiveBorderColor: z.string().optional(),
      switchBackActiveShadowColor: z.string().optional(),
      switchBackInactiveColor: z.string().optional(),
      switchBackInactiveIcon: z.string().optional(),
      switchBackInactiveBorderColor: z.string().optional(),
      switchBackInactiveShadowColor: z.string().optional(),
      switchSlidePadding: z.number().min(0).max(200).optional(),
      switchSlideWidth: z.number().min(1).max(4000).optional(),
      switchSlideHeight: z.number().min(1).max(4000).optional(),
      switchSlideCornerRadius: z.number().min(0).max(2000).optional(),
      switchSlideBorderWidth: z.number().min(0).max(64).optional(),
      switchSlideShadowBlur: z.number().min(0).max(200).optional(),
      switchSlideShadowOffsetX: z.number().min(-200).max(200).optional(),
      switchSlideShadowOffsetY: z.number().min(-200).max(200).optional(),
      switchSlideOnText: z.string().optional(),
      switchSlideOffText: z.string().optional(),
      switchSlideTextColor: z.string().optional(),
      switchSlideTextFontFamily: z.string().optional(),
      switchSlideTextFontSize: z.number().min(6).max(64).optional(),
      switchSlideTextBold: z.boolean().optional(),
      switchSlideTextItalic: z.boolean().optional(),
      switchSlideActiveColor: z.string().optional(),
      switchSlideActiveIcon: z.string().optional(),
      switchSlideActiveBorderColor: z.string().optional(),
      switchSlideActiveShadowColor: z.string().optional(),
      switchSlideInactiveColor: z.string().optional(),
      switchSlideInactiveIcon: z.string().optional(),
      switchSlideInactiveBorderColor: z.string().optional(),
      switchSlideInactiveShadowColor: z.string().optional(),
      switchDisabledTriggerEvent: z.boolean().optional(),
      switchDisabledCursor: z.string().optional(),
      switchDisabledLabelColor: z.string().optional(),
      switchDisabledBackColor: z.string().optional(),
      switchDisabledBackIcon: z.string().optional(),
      switchDisabledBackBorderColor: z.string().optional(),
      switchDisabledBackShadowColor: z.string().optional(),
      switchDisabledSlideColor: z.string().optional(),
      switchDisabledSlideIcon: z.string().optional(),
      switchDisabledSlideBorderColor: z.string().optional(),
      switchDisabledSlideShadowColor: z.string().optional(),
      collapsed: z.boolean().optional(),
      activeState: z.string().optional(),
      states: z.array(z.string()).optional(),
      step: z.number().positive().optional(),
      rangeMin: z.number().optional(),
      rangeMax: z.number().optional(),
      showTicks: z.boolean().optional(),
      startAngle: z.number().min(-360).max(720).optional(),
      endAngle: z.number().min(-360).max(720).optional(),
      pageSize: z.number().int().min(1).max(200).optional(),
      total: z.number().int().min(0).optional(),
      currentPage: z.number().int().min(1).optional(),
      showTotal: z.boolean().optional(),
      /** 箭头 / 双向箭头配置（参照 CDP edge.line.* 规范） */
      fromArrowShow: z.boolean().optional(),
      toArrowShow: z.boolean().optional(),
      fromArrowStyle: z
        .enum([
          'solid',
          'concave',
          'empty',
          'line',
          'circle',
          'diamond',
          'double',
          'double2',
          'doubleLine',
          'doubleLine2',
        ])
        .optional(),
      toArrowStyle: z
        .enum([
          'solid',
          'concave',
          'empty',
          'line',
          'circle',
          'diamond',
          'double',
          'double2',
          'doubleLine',
          'doubleLine2',
        ])
        .optional(),
      fromArrowSize: z.number().min(4).max(48).optional(),
      toArrowSize: z.number().min(4).max(48).optional(),
      /** 视频墙配置（参照 CDP comp.feature.videoWall） */
      videoSpecsRow: z.number().int().min(1).max(4).optional(),
      videoSpecsColumn: z.number().int().min(1).max(4).optional(),
      videoColumnWidth: z.number().min(0).max(8).optional(),
      videoRowWidth: z.number().min(0).max(8).optional(),
      videoColumnColor: z.string().optional(),
      videoRowColor: z.string().optional(),
      videosURL: z.array(z.string()).optional(),
      videosId: z.array(z.string()).optional(),
      GBChannel: z.array(z.string()).optional(),
      /** 媒体与嵌入组件配置（参照 CDP video / videoWall / audio / iframe / html / embed-view） */
      videoRows: z.number().int().min(1).max(6).optional(),
      videoCols: z.number().int().min(1).max(6).optional(),
      colLineWidth: z.number().min(0).max(8).optional(),
      colLineColor: z.string().optional(),
      videoSourceMode: z.enum(['url', 'device']).optional(),
      videoChannels: z
        .array(
          z.object({
            url: z.string().optional(),
            deviceId: z.string().optional(),
            channelId: z.string().optional(),
            label: z.string().optional(),
          }),
        )
        .optional(),
      videoDeviceId: z.string().optional(),
      videoChannelId: z.string().optional(),
      maxReconnCount: z.number().int().min(0).max(100).optional(),
      transformLayout: z.enum(['grid', 'focus-left', 'focus-top']).optional(),
      muted: z.boolean().optional(),
      hasAudio: z.boolean().optional(),
      isLive: z.boolean().optional(),
      debugMode: z.boolean().optional(),
      showControls: z.boolean().optional(),
      playCount: z.number().int().min(0).max(999).optional(),
      videoBackendUrl: z.string().optional(),
      videoServiceNode: z.string().optional(),
      videoCopyCodec: z.boolean().optional(),
      videoResolution: z.string().optional(),
      useTransform: z.boolean().optional(),
      videoPlay: z.boolean().optional(),
      volume: z.number().min(0).max(100).optional(),
      playbackRate: z.number().min(0.5).max(2).optional(),
      currentTime: z.number().min(0).optional(),
      preload: z.enum(['none', 'metadata', 'auto']).optional(),
      scrollable: z.boolean().optional(),
      iframeSandbox: z.string().optional(),
      iframeAttrs: z.array(z.object({ key: z.string(), value: z.string() })).optional(),
      iframeLoadedCode: z.string().optional(),
      embedFitView: z.boolean().optional(),
      embedInteractive: z.boolean().optional(),
      embedSceneId: z.string().optional(),
      embedSceneName: z.string().optional(),
      embedSceneMode: z.enum(['2d', '3d']).optional(),
      beforeCanvas: z.boolean().optional(),
      antiOcclusion: z.boolean().optional(),
      viewLoading: z.boolean().optional(),
      viewLoadedCode: z.string().optional(),
      /** 指南针（CDP comp.feature.compass）与弹框（CDP dialog.*）配置 */
      devicePixelRatio: z.number().min(0.5).max(4).optional(),
      deflection: z.number().min(-360).max(360).optional(),
      angle: z.number().min(-360).max(360).optional(),
      dialogMessage: z.string().optional(),
      dialogTitleBg: z.string().optional(),
      dialogTitleVisible: z.boolean().optional(),
      dialogClosable: z.boolean().optional(),
      dialogFooterVisible: z.boolean().optional(),
      dialogCancelText: z.string().optional(),
      dialogConfirmText: z.string().optional(),
      dialogModal: z.boolean().optional(),
      dialogResizable: z.boolean().optional(),
      dialogMovable: z.boolean().optional(),
      dialogMatchBg: z.string().optional(),
      dialogMaximizable: z.boolean().optional(),
      dialogHeadHeight: z.number().optional(),
      dialogHeadIconGap: z.number().optional(),
      dialogHeadLeftPadding: z.number().optional(),
      dialogHeadRightPadding: z.number().optional(),
      dialogCloseIcon: z.string().optional(),
      dialogCloseIconWidth: z.number().optional(),
      dialogCloseIconHeight: z.number().optional(),
      dialogMaxIcon: z.string().optional(),
      dialogMinIcon: z.string().optional(),
      dialogMaxIconWidth: z.number().optional(),
      dialogMaxIconHeight: z.number().optional(),
      dialogTitleColor: z.string().optional(),
      dialogTitleFontFamily: z.string().optional(),
      dialogTitleFontSize: z.number().optional(),
      dialogTitleFontWeight: z.enum(['normal', 'bold']).optional(),
      dialogTitleFontStyle: z.enum(['normal', 'italic']).optional(),
      dialogHeadBorderWidth: z.number().optional(),
      dialogHeadBorderColor: z.string().optional(),
      dialogBodyPaddingTop: z.number().optional(),
      dialogBodyPaddingRight: z.number().optional(),
      dialogBodyPaddingBottom: z.number().optional(),
      dialogBodyPaddingLeft: z.number().optional(),
      dialogFooterHeight: z.number().optional(),
      dialogFooterButtonGap: z.number().optional(),
      dialogFooterRightPadding: z.number().optional(),
      dialogButtonWidth: z.number().optional(),
      dialogButtonHeight: z.number().optional(),
      dialogButtonRadius: z.number().optional(),
      dialogButtonBorderWidth: z.number().optional(),
      dialogFooterBorderWidth: z.number().optional(),
      dialogFooterBorderColor: z.string().optional(),
      dialogCancelIcon: z.string().optional(),
      dialogCancelBg: z.string().optional(),
      dialogCancelTextColor: z.string().optional(),
      dialogCancelFontSize: z.number().optional(),
      dialogCancelBorderColor: z.string().optional(),
      dialogCancelHoverBg: z.string().optional(),
      dialogCancelActiveBg: z.string().optional(),
      dialogConfirmIcon: z.string().optional(),
      dialogConfirmBg: z.string().optional(),
      dialogConfirmTextColor: z.string().optional(),
      dialogConfirmFontSize: z.number().optional(),
      dialogConfirmBorderColor: z.string().optional(),
      dialogConfirmHoverBg: z.string().optional(),
      dialogConfirmActiveBg: z.string().optional(),
      dialogLoading: z.boolean().optional(),
      dialogLoadingImage: z.string().optional(),
      dialogLoadingBackground: z.string().optional(),
      dialogLoadingWidth: z.number().optional(),
      dialogLoadingHeight: z.number().optional(),
      dialogLoadingOffsetX: z.number().optional(),
      dialogLoadingOffsetY: z.number().optional(),
      dialogOkCode: z.string().optional(),
      dialogCancelCode: z.string().optional(),
      dialogCloseCode: z.string().optional(),
      /** 区域热力图（CDP comp.feature.heatmap）配置 */
      areaWidth: z.number().min(10).max(4000).optional(),
      areaHeight: z.number().min(10).max(4000).optional(),
      offsetX: z.number().optional(),
      offsetY: z.number().optional(),
      heatRadius: z.number().min(5).max(300).optional(),
      heatBlur: z.number().min(0).max(1).optional(),
      heatGradient: z.enum(['classic', 'warm', 'cool', 'purple']).optional(),
      heatGradientStops: z.string().optional(),
      /** 天气控制（CDP comp.feature.weather）配置 */
      activeWeather: z.enum(['sunny', 'snow', 'rain', 'wind', 'thunder', 'sand', 'fog']).optional(),
      weatherIntervals: z.array(z.number().min(10).max(10000)).optional(),
      weatherSunny: z.boolean().optional(),
      weatherSnow: z.boolean().optional(),
      weatherRain: z.boolean().optional(),
      weatherWind: z.boolean().optional(),
      weatherThunder: z.boolean().optional(),
      weatherSand: z.boolean().optional(),
      weatherFog: z.boolean().optional(),
      /** 图像卡片标题位置 */
      imageCaptionPos: z.enum(['none', 'bottom', 'top']).optional(),
      /** 分区/热区背景填充透明度（0~1） */
      fillOpacity: z.number().min(0).max(1).optional(),
      /** CDP shape.repeat.image 图案叠加 / shape.fill.clip.* / shape.depth 配置 */
      shapeRepeatImage: z.string().optional(),
      shapeRepeatStretch: z.enum(['none', 'fill', 'uniform', 'centerUniform']).optional(),
      shapeRepeatRotation: z.number().optional(),
      shapeFillClipPercentage: z.number().min(0).max(1).optional(),
      shapeFillClipDirection: z.enum(['top', 'bottom', 'left', 'right']).optional(),
      shapeBorderPattern: z.array(z.number()).optional(),
      shapeDepth: z.number().optional(),
      /** CDP shape.dash 虚线配置 */
      shapeDash: z.boolean().optional(),
      shapeDashWidth: z.number().min(0).max(12).optional(),
      shapeDashColor: z.string().optional(),
      shapeDashPattern: z.array(z.number()).optional(),
      /** 网格布局（CDP BF drawingGridInspector）配置 */
      overlay: z.boolean().optional(),
      layoutRowNum: z.number().int().min(1).max(24).optional(),
      layoutColumnNum: z.number().int().min(1).max(24).optional(),
      layoutHGap: z.number().min(0).max(160).optional(),
      layoutVGap: z.number().min(0).max(160).optional(),
      isGridVisibleOnPreview: z.boolean().optional(),
      gridBackground: z.string().optional(),
      matchBackground: z.string().optional(),
      layoutPadding: z.union([z.number().min(0).max(400), z.array(z.number())]).optional(),
      padding: z.union([z.number().min(0).max(160), z.array(z.number())]).optional(),
      gridOverlay: z.boolean().optional(),
      gridRows: z.number().int().min(1).max(12).optional(),
      gridCols: z.number().int().min(1).max(12).optional(),
      gridVisible: z.boolean().optional(),
      gridPreviewVisible: z.boolean().optional(),
      gridCellBg: z.string().optional(),
      gridMatchBg: z.string().optional(),
      gridPadding: z.number().min(0).max(64).optional(),
      gridCornerRadius: z.number().min(0).max(32).optional(),
      gridDataPadding: z.number().min(0).max(48).optional(),
      /** 盒式布局（HBox / VBox / Box / Flow）对齐方式 */
      boxAlign: z.enum(['left', 'center', 'right', 'space-between']).optional(),
      boxVAlign: z.enum(['top', 'middle', 'bottom', 'stretch']).optional(),
      layoutAlign: z.enum(['left', 'center', 'right', 'left-fixed', 'center-fixed', 'right-fixed']).optional(),
      layoutVAlign: z.enum(['top', 'middle', 'bottom', 'top-fixed', 'middle-fixed', 'bottom-fixed']).optional(),
      layoutWidthFull: z.boolean().optional(),
      layoutHeightFull: z.boolean().optional(),
      showJumper: z.boolean().optional(),
      iconGap: z.number().min(0).max(48).optional(),
      iconColumns: z.number().int().min(1).max(12).optional(),
      frameInterval: z.number().int().min(10).max(5000).optional(),
      spriteHNum: z.number().int().min(1).max(32).optional(),
      spriteVNum: z.number().int().min(1).max(32).optional(),
      frameCount: z.number().int().min(1).max(120).optional(),
      frameImages: z.array(z.string()).optional(),
      loop: z.boolean().optional(),
      autoPlay: z.boolean().optional(),
      direction: z.enum(['left', 'right', 'up', 'down', 'cw', 'ccw']).optional(),
      particleCount: z.number().int().min(4).max(200).optional(),
      particleSize: z.number().min(1).max(32).optional(),
      particleColor: z.string().optional(),
      glowColor: z.string().optional(),
      flowWidth: z.number().min(1).max(24).optional(),
      items: z.array(z.any()).optional(),
      striped: z.boolean().optional(),
      bordered: z.boolean().optional(),
      showHeader: z.boolean().optional(),
      showCheckbox: z.boolean().optional(),
      legendLayout: z.enum(['horizontal', 'vertical']).optional(),
      buttonVariant: z.enum(['primary', 'outline', 'ghost', 'danger']).optional(),
      maxLength: z.number().int().min(1).max(2000).optional(),
      rows: z.number().int().min(1).max(20).optional(),
      showPasswordToggle: z.boolean().optional(),
      showAlpha: z.boolean().optional(),
      animPreset: z.enum(['pulse', 'bounce', 'shake', 'spin', 'float', 'fade', 'heartbeat', 'swing']).optional(),
      animMode: z.enum(['self', 'target']).optional(),
      animTargetNodeId: z.string().optional(),
      animProperty: z.enum(['rotation', 'opacity', 'scale', 'x', 'y', 'fill', 'stroke', 'value']).optional(),
      animDurationMs: z.number().min(100).max(60000).optional(),
      animDelayMs: z.number().min(0).max(10000).optional(),
      animFromValue: z.number().optional(),
      animToValue: z.number().optional(),
      animFromColor: z.string().optional(),
      animToColor: z.string().optional(),
      animLoopCount: z.number().int().min(0).max(999).optional(),
      pathShape: z.enum(['rect', 'circle', 'wave', 'line', 'figure8']).optional(),
      animShape: z.enum(['star', 'fan', 'gear', 'square', 'circle', 'ring', 'arrow']).optional(),
      animAmplitude: z.number().min(0.2).max(3).optional(),
      animEasing: z.enum(['linear', 'easeInOut', 'easeOut', 'bounce']).optional(),
      objectFit: z.enum(['contain', 'cover', 'fill']).optional(),
      showTrack: z.boolean().optional(),
      windForce: z.number().min(-1).max(1).optional(),
      boltCount: z.number().int().min(1).max(4).optional(),
      starPoints: z.number().int().min(4).max(8).optional(),
      showCornerBrackets: z.boolean().optional(),
      roamState: z.enum(['play', 'pause', 'stop']).optional(),
      // 1:1 CDP Input / InputNumber / InputPassword full style & state groups
      placeholderColor: z.string().optional(),
      readonly: z.boolean().optional(),
      warning: z.boolean().optional(),
      keepEditing: z.boolean().optional(),
      instantChange: z.boolean().optional(),
      selectTextOnFocus: z.boolean().optional(),
      enterEndable: z.boolean().optional(),
      escCancelable: z.boolean().optional(),
      inputPadding: z.number().min(0).max(32).optional(),
      inputPaddingTop: z.number().min(0).max(64).optional(),
      inputPaddingRight: z.number().min(0).max(64).optional(),
      inputPaddingBottom: z.number().min(0).max(64).optional(),
      inputPaddingLeft: z.number().min(0).max(64).optional(),
      inputTransitionEnabled: z.boolean().optional(),
      inputTransitionDuration: z.number().min(0).max(60000).optional(),
      inputTransitionFrames: z.number().min(0).max(60000).optional(),
      inputTransitionEasing: z.string().optional(),
      inputTextOverflow: z.enum(['clip', 'ellipsis']).optional(),
      inputFormatter: z.string().optional(),
      inputGetFormatterCode: z.string().optional(),
      inputBorderSimpleMode: z.boolean().optional(),
      inputPrefixIcon: z.string().optional(),
      inputHandleEventCode: z.string().optional(),
      inputPopoverTrigger: z.enum(['', 'hover', 'focus', 'click']).optional(),
      inputPopoverImage: z.string().optional(),
      inputPopoverPlacement: z.string().optional(),
      inputPopoverDistance: z.number().min(0).max(400).optional(),
      inputPopoverWidth: z.number().min(0).max(2000).optional(),
      inputPopoverHeight: z.number().min(0).max(2000).optional(),
      inputPopoverHideLater: z.boolean().optional(),
      borderType: z.enum(['solid', 'dashed', 'dotted']).optional(),
      // Clear button (clearButtonStyle)
      clearable: z.boolean().optional(),
      clearBtnColor: z.string().optional(),
      clearBtnSize: z.number().min(8).max(24).optional(),
      clearBtnGap: z.number().min(0).max(24).optional(),
      // Hover style (hoverStyle)
      hoverBgColor: z.string().optional(),
      hoverBorderColor: z.string().optional(),
      hoverTextColor: z.string().optional(),
      hoverCursor: z.enum(['text', 'pointer', 'default', 'not-allowed']).optional(),
      // Focus / Select style (selectStyle)
      focusBgColor: z.string().optional(),
      focusBorderColor: z.string().optional(),
      focusTextColor: z.string().optional(),
      // Warning style (warnStyle)
      warnBgColor: z.string().optional(),
      warnBorderColor: z.string().optional(),
      warnTextColor: z.string().optional(),
      // Disabled style (disabledStyle)
      disabledBgColor: z.string().optional(),
      disabledBorderColor: z.string().optional(),
      disabledTextColor: z.string().optional(),
      // Popover tooltip style (popoverStyle)
      popoverEnabled: z.boolean().optional(),
      popoverText: z.string().optional(),
      popoverPosition: z.enum(['top', 'bottom', 'left', 'right']).optional(),
      popoverBgColor: z.string().optional(),
      popoverTextColor: z.string().optional(),
      popoverBorderColor: z.string().optional(),
      // Prefix style (prefixStyle)
      prefixColor: z.string().optional(),
      prefixFontSize: z.number().min(8).max(24).optional(),
      prefixGap: z.number().min(0).max(24).optional(),
      prefixIconWidth: z.number().min(0).max(64).optional(),
      prefixIconHeight: z.number().min(0).max(64).optional(),
      prefixIconLeftGap: z.number().min(0).max(48).optional(),
      prefixIconRightGap: z.number().min(0).max(48).optional(),
      prefixFontFamily: z.string().optional(),
      prefixFontWeight: z.enum(['normal', 'bold']).optional(),
      prefixFontStyle: z.enum(['normal', 'italic']).optional(),
      prefixTextLeftGap: z.number().min(0).max(48).optional(),
      prefixTextRightGap: z.number().min(0).max(48).optional(),
      prefixTextBgColor: z.string().optional(),
      searchBgImage: z.string().optional(),
      searchPaddingTop: z.number().min(0).max(160).optional(),
      searchPaddingRight: z.number().min(0).max(160).optional(),
      searchPaddingBottom: z.number().min(0).max(160).optional(),
      searchPaddingLeft: z.number().min(0).max(160).optional(),
      searchTransitionEnabled: z.boolean().optional(),
      searchTransitionDuration: z.number().min(0).max(10000).optional(),
      searchTransitionFrames: z.number().min(0).max(10000).optional(),
      searchTransitionEasing: z.string().optional(),
      searchTextOverflow: z.enum(['clip', 'ellipsis']).optional(),
      searchFormatter: z.string().optional(),
      searchGetFormatterCode: z.string().optional(),
      searchBorderPattern: z.string().optional(),
      searchBorderSimpleMode: z.boolean().optional(),
      clearBtnIcon: z.string().optional(),
      clearBtnWidth: z.number().min(4).max(64).optional(),
      clearBtnHeight: z.number().min(4).max(64).optional(),
      clearBtnRightGap: z.number().min(0).max(64).optional(),
      clearBtnCursor: z.string().optional(),
      clearBtnShowWhenHover: z.boolean().optional(),
      warnBgImage: z.string().optional(),
      focusBgImage: z.string().optional(),
      searchHandleEventCode: z.string().optional(),
      searchKeep: z.boolean().optional(),
      areaPaddingTop: z.number().min(0).max(160).optional(),
      areaPaddingRight: z.number().min(0).max(160).optional(),
      areaPaddingBottom: z.number().min(0).max(160).optional(),
      areaPaddingLeft: z.number().min(0).max(160).optional(),
      areaTransitionEnabled: z.boolean().optional(),
      areaTransitionDuration: z.number().min(0).max(10000).optional(),
      areaTransitionFrames: z.number().min(0).max(10000).optional(),
      areaTransitionEasing: z.string().optional(),
      areaTextOverflow: z.enum(['clip', 'ellipsis']).optional(),
      areaFormatter: z.string().optional(),
      areaSelectEvent: z.string().optional(),
      areaGetFormatterCode: z.string().optional(),
      areaBorderPattern: z.string().optional(),
      areaBorderSimpleMode: z.boolean().optional(),
      dropdownIcon: z.string().optional(),
      dropdownIconWidth: z.number().min(4).max(64).optional(),
      dropdownIconHeight: z.number().min(4).max(64).optional(),
      dropdownIconRightGap: z.number().min(0).max(64).optional(),
      dropdownIconCursor: z.string().optional(),
      selectIconWidth: z.number().min(0).max(64).optional(),
      selectIconHeight: z.number().min(0).max(64).optional(),
      selectIconOffsetX: z.number().min(-32).max(32).optional(),
      selectIconOffsetY: z.number().min(-32).max(32).optional(),
      warnCursor: z.string().optional(),
      clearBtnBgImage: z.string().optional(),
      areaDropdownBgColor: z.string().optional(),
      areaDropdownBorderColor: z.string().optional(),
      areaDropdownBorderWidth: z.number().min(0).max(32).optional(),
      areaDropdownCornerRadius: z.number().min(0).max(64).optional(),
      areaDropdownShadowColor: z.string().optional(),
      areaDropdownShadowBlur: z.number().min(0).max(100).optional(),
      areaDropdownShadowOffsetX: z.number().min(-64).max(64).optional(),
      areaDropdownShadowOffsetY: z.number().min(-64).max(64).optional(),
      areaDropdownRowHeight: z.number().min(16).max(120).optional(),
      areaDropdownRowPaddingLeft: z.number().min(0).max(64).optional(),
      areaDropdownRowPaddingRight: z.number().min(0).max(64).optional(),
      areaDropdownTextColor: z.string().optional(),
      areaDropdownFontFamily: z.string().optional(),
      areaDropdownFontSize: z.number().min(8).max(48).optional(),
      areaDropdownFontWeight: z.enum(['normal', 'bold']).optional(),
      areaDropdownFontStyle: z.enum(['normal', 'italic']).optional(),
      areaDropdownTextBold: z.boolean().optional(),
      areaDropdownTextItalic: z.boolean().optional(),
      areaDropdownHoverBgColor: z.string().optional(),
      areaDropdownHoverTextColor: z.string().optional(),
      areaDropdownSelectBgColor: z.string().optional(),
      areaDropdownSelectTextColor: z.string().optional(),
      areaDropdownDisabledTextColor: z.string().optional(),
      areaDropdownIconSize: z.number().min(4).max(48).optional(),
      areaDropdownEmptyText: z.string().optional(),
      areaDropdownSearchPlaceholder: z.string().optional(),
      areaPopoverTrigger: z.enum(['', 'hover', 'focus', 'click']).optional(),
      areaPopoverPlacement: z.string().optional(),
      areaPopoverImage: z.string().optional(),
      areaPopoverDistance: z.number().min(0).max(200).optional(),
      areaPopoverWidth: z.number().min(8).max(1000).optional(),
      areaPopoverHeight: z.number().min(8).max(1000).optional(),
      areaPopoverHideLater: z.boolean().optional(),
      // InputNumber stepper button (buttonStyle)
      showStepper: z.boolean().optional(),
      stepperIcon: z.string().optional(),
      stepperWidth: z.number().min(8).max(64).optional(),
      stepperHeight: z.number().min(8).max(64).optional(),
      stepperGap: z.number().min(0).max(64).optional(),
      stepperRightGap: z.number().min(0).max(64).optional(),
      stepperColor: z.string().optional(),
      stepperActiveColor: z.string().optional(),
      stepperDisabledColor: z.string().optional(),
      stepperCursor: z.string().optional(),
      // InputPassword visibility toggle (visibilityToggleStyle)
      passwordVisible: z.boolean().optional(),
      passwordToggleTogglable: z.boolean().optional(),
      passwordVisibleIcon: z.string().optional(),
      passwordInvisibleIcon: z.string().optional(),
      passwordToggleWidth: z.number().min(4).max(64).optional(),
      passwordToggleHeight: z.number().min(4).max(64).optional(),
      passwordToggleRightGap: z.number().min(0).max(64).optional(),
      passwordToggleCursor: z.string().optional(),
      passwordToggleColor: z.string().optional(),
      passwordToggleSize: z.number().min(10).max(24).optional(),
      // Remaining 18 Data Widgets (1:1 CDP textarea / buttonGroup / select / date / color / checkGroup / sliders / list / tree / table / pagination / iconGroup)
      wordWrap: z.boolean().optional(),
      lineHeight: z.number().min(0.5).max(200).optional(),
      lastLine: z.boolean().optional(),
      momentumScroll: z.boolean().optional(),
      stopPropagation: z.boolean().optional(),
      scrollbarTrackCornerRadius: z.number().min(0).max(128).optional(),
      scrollbarTrackExtendSize: z.number().min(0).max(400).optional(),
      vertical: z.boolean().optional(),
      gap: z.number().min(0).max(400).optional(),
      vGap: z.number().min(0).max(400).optional(),
      nowrap: z.boolean().optional(),
      checkMode: z.boolean().optional(),
      multiple: z.boolean().optional(),
      cancelableWhenSingle: z.boolean().optional(),
      triggerByIcon: z.boolean().optional(),
      searchable: z.boolean().optional(),
      invalidValueVisible: z.boolean().optional(),
      syncSize: z.boolean().optional(),
      disabledItemBackground: z.string().optional(),
      disabledDropdownIconColor: z.string().optional(),
      dropdownIconStyle: z.record(z.string(), z.unknown()).optional(),
      tagBgColor: z.string().optional(),
      tagTextColor: z.string().optional(),
      pickerType: z.enum(['date', 'dateRange', 'datetime', 'datetimeRange', 'year', 'yearRange', 'month', 'yearMonth', 'week', 'quarter', 'halfYear', 'time', 'timeRange']).optional(),
      fullMode: z.boolean().optional(),
      colorIconSize: z.number().min(10).max(36).optional(),
      iconLabelGap: z.number().min(0).max(24).optional(),
      reverse: z.boolean().optional(),
      trackDraggable: z.boolean().optional(),
      minRange: z.number().min(0).max(1000).optional(),
      trackSize: z.number().min(2).max(20).optional(),
      thumbSize: z.number().min(8).max(32).optional(),
      thumbColor: z.string().optional(),
      thumbBorderColor: z.string().optional(),
      thumbBorderWidth: z.number().min(0).max(6).optional(),
      disabledThumbColor: z.string().optional(),
      trackShadowBlur: z.number().min(0).max(32).optional(),
      trackShadowOffsetX: z.number().min(-16).max(16).optional(),
      trackShadowOffsetY: z.number().min(-16).max(16).optional(),
      thumbShadowBlur: z.number().min(0).max(40).optional(),
      thumbShadowOffsetX: z.number().min(-16).max(16).optional(),
      thumbShadowOffsetY: z.number().min(-16).max(16).optional(),
      toolTipEnabled: z.boolean().optional(),
      toolTip: z.string().optional(),
      toolTipFormatterCode: z.string().optional(),
      toolTipSizeCode: z.string().optional(),
      toolTipAttrCode: z.string().optional(),
      toggleClickCode: z.string().optional(),
      selectBorderColor: z.string().optional(),
      selectTextColor: z.string().optional(),
      selectIconColor: z.string().optional(),
      selectHoverBgColor: z.string().optional(),
      selectHoverBorderColor: z.string().optional(),
      selectHoverTextColor: z.string().optional(),
      selectHoverIconColor: z.string().optional(),
      selectActiveBgColor: z.string().optional(),
      selectActiveBorderColor: z.string().optional(),
      selectActiveTextColor: z.string().optional(),
      selectActiveIconColor: z.string().optional(),
      hoverIconColor: z.string().optional(),
      focusIconColor: z.string().optional(),
      iconOffsetX: z.number().optional(),
      iconOffsetY: z.number().optional(),
      toggleLabelOffsetX: z.number().optional(),
      toggleLabelOffsetY: z.number().optional(),
      toggleLabelLineHeight: z.number().optional(),
      toggleLabelVGap: z.number().optional(),
      toggleLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      toggleLabelLetterSpacing: z.number().optional(),
      toggleLabelStrokeWidth: z.number().optional(),
      toggleLabelStrokeColor: z.string().optional(),
      toggleLabelShadowColor: z.string().optional(),
      toggleLabelShadowBlur: z.number().optional(),
      toggleLabelShadowOffsetX: z.number().optional(),
      toggleLabelShadowOffsetY: z.number().optional(),
      toggleLabelVisible: z.boolean().optional(),
      borderDashOffset: z.number().optional(),
      borderCapStyle: z.enum(['butt', 'round', 'square']).optional(),
      borderJoinStyle: z.enum(['miter', 'round', 'bevel']).optional(),
      hoverBgImage: z.string().optional(),
      hoverIconImage: z.string().optional(),
      hoverLabelShadowColor: z.string().optional(),
      hoverLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      hoverScale: z.number().min(0.1).max(4).optional(),
      activeBgImage: z.string().optional(),
      activeIconImage: z.string().optional(),
      activeLabelShadowColor: z.string().optional(),
      activeLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      activeScale: z.number().min(0.1).max(4).optional(),
      selectBgImage: z.string().optional(),
      selectIconImage: z.string().optional(),
      selectLabelShadowColor: z.string().optional(),
      selectLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      selectFontSize: z.number().min(8).max(48).optional(),
      selectScale: z.number().min(0.1).max(4).optional(),
      selectHoverBgImage: z.string().optional(),
      selectHoverIconImage: z.string().optional(),
      selectHoverLabelShadowColor: z.string().optional(),
      selectHoverLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      selectHoverFontSize: z.number().min(8).max(48).optional(),
      selectHoverScale: z.number().min(0.1).max(4).optional(),
      selectActiveBgImage: z.string().optional(),
      selectActiveIconImage: z.string().optional(),
      selectActiveLabelShadowColor: z.string().optional(),
      selectActiveLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      selectActiveFontSize: z.number().min(8).max(48).optional(),
      selectActiveScale: z.number().min(0.1).max(4).optional(),
      disabledBgImage: z.string().optional(),
      disabledIconImage: z.string().optional(),
      disabledLabelShadowColor: z.string().optional(),
      disabledLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      disabledFontSize: z.number().min(8).max(48).optional(),
      disabledScale: z.number().min(0.1).max(4).optional(),
      rowHeight: z.number().min(8).max(400).optional(),
      treeIndent: z.number().min(8).max(48).optional(),
      showLinkLine: z.boolean().optional(),
      sortable: z.boolean().optional(),
      itemWidth: z.number().min(4).max(400).optional(),
      itemHeight: z.number().min(4).max(400).optional(),
      firstAndLastVisible: z.boolean().optional(),
      hideOnSinglePage: z.boolean().optional(),
      // Feature Widgets (12) & Animation Widgets (14) 1:1 CDP extensions
      visibleToggleEnabled: z.boolean().optional(),
      inactiveTextColor: z.string().optional(),
      countMode: z.union([z.boolean(), z.enum(['scroll', 'direct'])]).optional(),
      minIntBit: z.number().int().min(0).max(12).optional(),
      valueUnitGap: z.number().min(0).max(64).optional(),
      zeroText: z.string().optional(),
      countTransitionEnabled: z.boolean().optional(),
      countTransitionDuration: z.number().min(0).max(60000).optional(),
      countTransitionFrames: z.number().int().min(0).max(60000).optional(),
      countTransitionEasing: z
        .enum([
          '',
          'easeIn',
          'easeOut',
          'easeBoth',
          'easeInStrong',
          'easeOutStrong',
          'easeBothStrong',
          'elasticIn',
          'elasticOut',
          'elasticBoth',
          'backIn',
          'backOut',
          'backBoth',
          'bounceIn',
          'bounceOut',
          'bounceBoth',
        ])
        .optional(),
      unitColor: z.string().optional(),
      unitFontSize: z.number().min(8).max(72).optional(),
      timeMode: z.boolean().optional(),
      splitLineColor: z.string().optional(),
      bottomLineWidth: z.number().min(0).max(8).optional(),
      tabCornerRadius: z.number().min(0).max(24).optional(),
      // Split / Border layout container 1:1 CDP (drawingBorderInspector / drawingSplit)
      regionEmptyBg: z.string().optional(),
      splitOrientation: z.enum(['horizontal', 'vertical']).optional(),
      splitPosition: z.number().min(10).max(90).optional(),
      splitterVisible: z.boolean().optional(),
      splitterResizable: z.union([z.boolean(), z.array(z.boolean())]).optional(),
      splitterSize: z.number().min(1).max(20).optional(),
      splitterIconVisible: z.boolean().optional(),
      splitterIconW: z.number().min(4).max(24).optional(),
      splitterIconH: z.number().min(4).max(24).optional(),
      borderLeftVisible: z.boolean().optional(),
      borderLeftWidth: z.number().min(20).max(240).optional(),
      borderRightVisible: z.boolean().optional(),
      borderRightWidth: z.number().min(20).max(240).optional(),
      borderTopVisible: z.boolean().optional(),
      borderTopHeight: z.number().min(20).max(200).optional(),
      borderBottomVisible: z.boolean().optional(),
      borderBottomHeight: z.number().min(20).max(200).optional(),
      // Navigation menu 1:1 CDP (drawingMenuInspector triggerInterval)
      triggerInterval: z.number().min(0).max(5000).optional(),
      // Calendar & Perspective 1:1 CDP
      calendarYearMonth: z.string().optional(),
      calendarSelectedDay: z.number().int().min(1).max(31).optional(),
      weekStartMonday: z.boolean().optional(),
      skewX: z.number().min(-45).max(45).optional(),
      skewY: z.number().min(-45).max(45).optional(),
      perspectiveDepth: z.number().min(0).max(60).optional(),
      perspectiveDir: z.enum(['top', 'bottom', 'left', 'right']).optional(),
      // Template Select / Multi-Select 1:1 CDP (drawing.themeTemplate)
      dropdownTemplate: z.enum(['darkBlue', 'darkGreen', 'lightBlue', 'lightGreen']).optional(),
      accordion: z.boolean().optional(),
      expandByIconOnly: z.boolean().optional(),
      expandAnimTime: z.number().int().min(0).max(2000).optional(),
      paletteMode: z.boolean().optional(),
      autoSlide: z.boolean().optional(),
      autoSlideGap: z.number().int().min(500).max(30000).optional(),
      timeLabelColor: z.string().optional(),
      connectLineColor: z.string().optional(),
      wordBreak: z.boolean().optional(),
      textOverflow: z.enum(['clip', 'ellipsis', 'break', 'breakWord', 'scroll', 'hidden', 'scale', 'fitSize']).optional(),
      buttonShape: z.enum(['rect', 'circle']).optional(),
      iconPosition: z.enum(['left', 'right', 'top', 'bottom']).optional(),
      iconSize: z.number().min(8).max(40).optional(),
      iconColor: z.string().optional(),
      showDropdownIcon: z.boolean().optional(),
      dropdownIconColor: z.string().optional(),
      vAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      legendIconShape: z.enum(['circle', 'rect', 'roundRect', 'line']).optional(),
      legendBoxDirection: z.string().optional(),
      legendAutoSize: z.boolean().optional(),
      legendSize: z.number().optional(),
      legendPaddingTop: z.number().optional(),
      legendPaddingRight: z.number().optional(),
      legendPaddingBottom: z.number().optional(),
      legendPaddingLeft: z.number().optional(),
      legendThemeClass: z.string().optional(),
      legendLabelLineHeight: z.number().optional(),
      legendLabelOverflow: z.string().optional(),
      legendLabelEllipsis: z.string().optional(),
      legendLabelPadding: z.number().optional(),
      legendLabelWidth: z.number().optional(),
      legendLabelHeight: z.number().optional(),
      legendLabelBackground: z.string().optional(),
      legendLabelBorderColor: z.string().optional(),
      legendLabelBorderWidth: z.number().optional(),
      legendLabelBorderPattern: z.enum(['solid', 'dashed', 'dotted']).optional(),
      legendLabelBorderDashOffset: z.number().optional(),
      legendLabelCornerRadius: z.number().optional(),
      legendLabelFormatter: z.string().optional(),
      legendItemPadding: z.number().optional(),
      legendItemBackground: z.string().optional(),
      legendItemBackgroundImage: z.string().optional(),
      legendIconPosition: z.enum(['left', 'right', 'top', 'bottom']).optional(),
      legendIconWidth: z.number().optional(),
      legendIconHeight: z.number().optional(),
      legendIconOffsetX: z.number().optional(),
      legendIconOffsetY: z.number().optional(),
      legendIconCornerRadius: z.number().optional(),
      legendIconBlend: z.boolean().optional(),
      legendHoverTextColor: z.string().optional(),
      legendHoverBackground: z.string().optional(),
      legendHoverBorderColor: z.string().optional(),
      legendInvisibleTextColor: z.string().optional(),
      legendInvisibleIconColor: z.string().optional(),
      legendToolTipImage: z.string().optional(),
      legendToolTipFormatter: z.string().optional(),
      legendToolTipFormatterCode: z.string().optional(),
      legendToolTipSizeCode: z.string().optional(),
      legendToolTipAttrCode: z.string().optional(),
      legendItemSizeCode: z.string().optional(),
      legendHandleCode: z.string().optional(),
      legendLabelGetFormatterCode: z.string().optional(),
      legendIcon: z.string().optional(),
      legendScrollbarColor: z.string().optional(),
      legendScrollbarGap: z.number().optional(),
      legendScrollbarWidth: z.number().optional(),
      legendScrollbarWidthAbsolute: z.boolean().optional(),
      legendScrollbarInteractiveSize: z.number().optional(),
      legendScrollSpeed: z.number().optional(),
      legendScrollPadding: z.number().optional(),
      legendScrollable: z.boolean().optional(),
      legendPannable: z.boolean().optional(),
      legendAutoHideScrollbar: z.boolean().optional(),
      legendMomentumScroll: z.boolean().optional(),
      legendStopPropagation: z.boolean().optional(),
      legendScrollTrackColor: z.string().optional(),
      legendScrollTrackCornerRadius: z.number().optional(),
      legendScrollTrackExtendSize: z.number().optional(),
      thumbInactiveColor: z.string().optional(),
      slidePadding: z.number().min(0).max(16).optional(),
      slideRadius: z.number().min(0).max(32).optional(),
      nextLoopReverse: z.boolean().optional(),
      spriteReverse: z.boolean().optional(),
      marqueeConnect: z.boolean().optional(),
      marqueeConnectGap: z.number().min(0).max(200).optional(),
      textOverflowScroll: z.boolean().optional(),
      // List / Tree / Table / TreeTable full style & behavior extensions
      rowPadding: z.number().min(0).max(32).optional(),
      rowClipRadius: z.number().min(0).max(20).optional(),
      rowBackgroundByLevel: z.boolean().optional(),
      clearWhenHitBlank: z.boolean().optional(),
      oddRowBgColor: z.string().optional(),
      evenRowBgColor: z.string().optional(),
      rowLineColor: z.string().optional(),
      rowLineWidth: z.number().min(0).max(6).optional(),
      rowLineType: z.enum(['solid', 'dashed', 'dotted']).optional(),
      checkIconSize: z.number().min(10).max(24).optional(),
      checkBorderColor: z.string().optional(),
      showBadge: z.boolean().optional(),
      badgeBgColor: z.string().optional(),
      badgeTextColor: z.string().optional(),
      emptyText: z.string().optional(),
      emptyTextColor: z.string().optional(),
      showScrollbar: z.boolean().optional(),
      scrollbarWidth: z.number().min(0).max(64).optional(),
      scrollbarColor: z.string().optional(),
      scrollbarTrackColor: z.string().optional(),
      // Tree & TreeTable specific
      expandIconColor: z.string().optional(),
      expandIconSize: z.number().min(8).max(24).optional(),
      linkLineColor: z.string().optional(),
      linkLineWidth: z.number().min(0.5).max(4).optional(),
      linkLineType: z.enum(['dashed', 'solid', 'dotted']).optional(),
      // Table & TreeTable specific
      headOrientation: z.enum(['top', 'left']).optional(),
      showFilterRow: z.boolean().optional(),
      headRowHeight: z.number().min(20).max(80).optional(),
      headTextColor: z.string().optional(),
      headFontSize: z.number().min(10).max(28).optional(),
      headFontWeight: z.enum(['normal', 'bold']).optional(),
      headTextAlign: z.enum(['left', 'center', 'right']).optional(),
      bodyBgColor: z.string().optional(),
      rowTextLineHeight: z.number().min(1).max(3).optional(),
      cellPadding: z.number().min(0).max(24).optional(),
      sortUnique: z.boolean().optional(),
      columnMovable: z.boolean().optional(),
      columnResizable: z.boolean().optional(),
      columnHoverable: z.boolean().optional(),
      showColumnLine: z.boolean().optional(),
      columnLineColor: z.string().optional(),
      columnLineWidth: z.number().min(0).max(6).optional(),
      sortActiveColor: z.string().optional(),
      sortInactiveColor: z.string().optional(),
      filterIconColor: z.string().optional(),
      fixedShadowColor: z.string().optional(),
      fixedShadowBlur: z.number().min(0).max(24).optional(),
      // Batch 3 CDP function widgets (vBox / box / collapse / tabBox / flow / split / border / textBox / transfer / carousel)
      layoutMargin: z.array(z.number()).optional(),
      autoScrollStyle: z
        .object({
          direction: z.enum(['', 'h', 'v']).optional(),
          step: z.number().min(0).max(1000).optional(),
          pauseWhenHover: z.boolean().optional(),
          animationType: z.enum(['loop', 'pingpong', 'walk-stop']).optional(),
          walkDistance: z.number().min(1).max(4000).optional(),
          pauseDuration: z.number().min(0).max(60000).optional(),
        })
        .optional(),
      hoverStyle: collapseStateStyleSchema
        .merge(
          z.object({
            color: z.string().optional(),
            width: z.number().min(1).max(64).optional(),
          }),
        )
        .passthrough()
        .optional(),
      activeStyle: z
        .object({
          color: z.string().optional(),
          width: z.number().min(1).max(64).optional(),
        })
        .optional(),
      pannable: z.boolean().optional(),
      scrollbarGap: z.number().min(0).max(64).optional(),
      scrollbarWidthAbsolute: z.boolean().optional(),
      scrollbarInteractiveSize: z.number().min(0).max(64).optional(),
      autoHideScrollbar: z.boolean().optional(),
      scrollSpeed: z.number().min(0).max(20).optional(),
      // collapse
      nestedPanelPadding: z.union([z.number().min(0).max(64), z.array(z.number())]).optional(),
      expandAnimationTime: z.number().min(0).max(4000).optional(),
      collapseAnimationTime: z.number().min(0).max(4000).optional(),
      loading: z.boolean().optional(),
      loadingImage: z.string().optional(),
      loadingBackground: z.string().optional(),
      loadingWidth: z.number().min(8).max(512).optional(),
      loadingHeight: z.number().min(8).max(512).optional(),
      headWidth: z.number().min(0).max(4000).optional(),
      headWidthFull: z.boolean().optional(),
      headBottomLineWidth: z.number().min(0).max(12).optional(),
      headLabelVisible: z.boolean().optional(),
      headTextVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      headLabelOffsetX: z.number().optional(),
      headLabelOffsetY: z.number().optional(),
      expandIcon: z.string().optional(),
      expandIconPosition: z.enum(['left', 'center', 'right']).optional(),
      collapseIconColor: z.string().optional(),
      expandIconWidth: z.number().min(4).max(64).optional(),
      expandIconHeight: z.number().min(4).max(64).optional(),
      expandIconOffsetX: z.number().optional(),
      expandIconOffsetY: z.number().optional(),
      expandRotation: z.number().optional(),
      collapseRotation: z.number().optional(),
      bodyHeight: z.number().min(0).max(4000).optional(),
      bodyIconWidth: z.number().min(4).max(64).optional(),
      bodyIconHeight: z.number().min(4).max(64).optional(),
      bodyIconAlign: z.enum(['left', 'center', 'right']).optional(),
      bodyIconVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      paletteDraggable: z.boolean().optional(),
      palettePadding: z.union([z.number().min(0).max(64), z.array(z.number())]).optional(),
      paletteHGap: z.number().min(0).max(128).optional(),
      paletteVGap: z.number().min(0).max(128).optional(),
      paletteIconWidth: z.number().min(4).max(128).optional(),
      paletteIconHeight: z.number().min(4).max(128).optional(),
      activeTextColor: z.string().optional(),
      activeFontSize: z.number().min(8).max(48).optional(),
      hoverFontSize: z.number().min(8).max(48).optional(),
      disabledIconColor: z.string().optional(),
      toolTipFormatter: z.string().optional(),
      toolTipImage: z.string().optional(),
      getToolTipFormatter: z.string().optional(),
      getToolTipSize: z.string().optional(),
      getToolTipAttr: z.string().optional(),
      isDraggable: z.string().optional(),
      dataModel: z.array(collapseDataNodeSchema).optional(),
      headStyle: collapseHeadStyleSchema.optional(),
      labelStyle: collapseLabelStyleSchema.optional(),
      expandIconStyle: collapseExpandIconStyleSchema.optional(),
      bodyStyle: collapseBodyStyleSchema.optional(),
      paletteIconStyle: collapsePaletteIconStyleSchema.optional(),
      selectStyle: collapseStateStyleSchema.optional(),
      disabledStyle: collapseStateStyleSchema.optional(),
      borderStyle: collapseBorderStyleSchema.optional(),
      scrollbarStyle: collapseScrollbarStyleSchema.optional(),
      loadingStyle: collapseLoadingStyleSchema.optional(),
      // tabBox
      layoutPosition: z.union([z.number().min(0).max(10000), z.enum(['top', 'bottom', 'left', 'right', 'left-vertical', 'right-vertical'])]).optional(),
      headAndTailOccupyGap: z.boolean().optional(),
      badgeLabelGap: z.number().min(0).max(64).optional(),
      backgroundCornerRadius: z.number().min(0).max(64).optional(),
      tabBackgroundCornerRadius: z.number().min(0).max(64).optional(),
      widthAutoDivide: z.boolean().optional(),
      autoClose: z.boolean().optional(),
      draggable: z.boolean().optional(),
      dragLineWidth: z.number().min(0).max(24).optional(),
      dragLineColor: z.string().optional(),
      skewAutoFill: z.boolean().optional(),
      isContentSkew: z.boolean().optional(),
      hSkewAngle: z.number().min(-89).max(89).optional(),
      vSkewAngle: z.number().min(-89).max(89).optional(),
      tabLeftGap: z.number().min(0).max(128).optional(),
      tabRightGap: z.number().min(0).max(128).optional(),
      tabItemCornerRadius: z.number().min(0).max(64).optional(),
      tabIconWidth: z.number().min(4).max(64).optional(),
      tabIconHeight: z.number().min(4).max(64).optional(),
      closeIconVisible: z.boolean().optional(),
      closeIconOnHoverShow: z.boolean().optional(),
      closeIconWidth: z.number().min(4).max(64).optional(),
      closeIconHeight: z.number().min(4).max(64).optional(),
      badgeWidth: z.number().min(4).max(64).optional(),
      badgeHeight: z.number().min(4).max(64).optional(),
      splitLineWidth: z.number().min(0).max(24).optional(),
      splitLineHeight: z.number().min(0).max(64).optional(),
      autoSlideTimeGap: z.number().int().min(100).max(60000).optional(),
      popupByDOM: z.boolean().optional(),
      tabBoxBackgrounds: z.array(z.any()).optional(),
      tabBoxItemStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxLabelStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxIconStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxCloseIconStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxBadgeStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxDropDownIconStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxSplitLineStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxBottomLineStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxHoverStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxSelectStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxDisabledStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxSwitchPageButtonStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxScrollbarStyle: z.record(z.string(), z.unknown()).optional(),
      tabBoxEventHandler: z.string().optional(),
      tabBoxVisibleFunc: z.string().optional(),
      tabBoxToolTipEnabled: z.boolean().optional(),
      tabBoxToolTipFormatter: z.string().optional(),
      tabBoxGetToolTipFormatter: z.string().optional(),
      tabBoxToolTipImage: z.string().optional(),
      tabBoxGetToolTipSize: z.string().optional(),
      tabBoxGetToolTipAttr: z.string().optional(),
      tabBoxDropdownProperties: z.any().optional(),
      // flow
      layoutFlowDirection: z
        .enum([
          'left-top',
          'left-bottom',
          'right-top',
          'right-bottom',
          'top-left',
          'top-right',
          'bottom-left',
          'bottom-right',
        ])
        .optional(),
      layoutFlowInlineAlign: z.enum(['left', 'center', 'right']).optional(),
      layoutFlowInlineVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      layoutFlowAlign: z.enum(['left', 'center', 'right']).optional(),
      layoutFlowVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      layoutFlowHGap: z.number().min(0).max(400).optional(),
      layoutFlowVGap: z.number().min(0).max(400).optional(),
      layoutFlowPack: z.boolean().optional(),
      /** Flow 容器（CDP ht.drawing.flow）滚动条轨道样式 */
      trackStyle: z
        .object({
          color: z.string().optional(),
          cornerRadius: z.union([z.number(), z.array(z.number())]).optional(),
          extendSize: z.number().min(0).max(400).optional(),
        })
        .passthrough()
        .optional(),
      // split / border
      layoutVertical: z.boolean().optional(),
      layoutPositionType: z.enum(['percentage', 'absoluteFirst', 'absoluteSecond']).optional(),
      attachMinWidth: z.array(z.number()).optional(),
      attachMinHeight: z.array(z.number()).optional(),
      layoutSplitterVisible: z.union([z.boolean(), z.array(z.boolean())]).optional(),
      layoutSplitterSize: z.union([z.number(), z.array(z.number())]).optional(),
      splitterColor: z.union([z.string(), z.array(z.string())]).optional(),
      icon: z.string().optional(),
      iconVisible: z.union([z.boolean(), z.array(z.boolean())]).optional(),
      iconWidth: z.union([z.number(), z.array(z.number())]).optional(),
      iconHeight: z.union([z.number(), z.array(z.number())]).optional(),
      regionEmptyBackground: z.string().optional(),
      layoutLeftVisible: z.boolean().optional(),
      layoutLeftWidth: z.number().min(0).max(4000).optional(),
      layoutRightVisible: z.boolean().optional(),
      layoutRightWidth: z.number().min(0).max(4000).optional(),
      layoutTopVisible: z.boolean().optional(),
      layoutTopHeight: z.number().min(0).max(4000).optional(),
      layoutBottomVisible: z.boolean().optional(),
      layoutBottomHeight: z.number().min(0).max(4000).optional(),
      // textBox
      maxWidth: z.number().min(0).max(4000).optional(),
      justify: z.boolean().optional(),
      inlineVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      textDecoration: z.enum(['none', 'overline', 'strikethrough', 'underline']).optional(),
      textVGap: z.number().min(-100).max(200).optional(),
      letterGap: z.number().min(-20).max(64).optional(),
      textStrokeWidth: z.number().min(0).max(32).optional(),
      textStrokeColor: z.string().optional(),
      fillContent: z.boolean().optional(),
      showToolTipWhenEllipsis: z.boolean().optional(),
      rich: z.array(z.any()).optional(),
      textBoxBorderStyle: z.record(z.string(), z.unknown()).optional(),
      textBoxScrollbarStyle: z.record(z.string(), z.unknown()).optional(),
      // transfer
      panelWidth: z.number().min(20).max(4000).optional(),
      panelGap: z.number().min(0).max(400).optional(),
      checkIcon: z.string().optional(),
      uncheckIcon: z.string().optional(),
      halfcheckIcon: z.string().optional(),
      headHeight: z.number().min(16).max(160).optional(),
      headBackground: z.string().optional(),
      headCheckIconWidth: z.number().min(4).max(48).optional(),
      headCheckIconHeight: z.number().min(4).max(48).optional(),
      headCheckIconLeftGap: z.number().min(0).max(64).optional(),
      headCheckIconRightGap: z.number().min(0).max(64).optional(),
      sourceTitle: z.string().optional(),
      targetTitle: z.string().optional(),
      headTitleFontSize: z.number().min(8).max(48).optional(),
      headTitleColor: z.string().optional(),
      headSelectedNumColor: z.string().optional(),
      headTotalNumColor: z.string().optional(),
      inputVisible: z.boolean().optional(),
      inputHeight: z.number().min(16).max(160).optional(),
      inputBackground: z.string().optional(),
      inputPlaceholderColor: z.string().optional(),
      bodyBackground: z.string().optional(),
      bodyDisabledMaskColor: z.string().optional(),
      bodyFontSize: z.number().min(8).max(48).optional(),
      bodyTextColor: z.string().optional(),
      bodyCheckIconWidth: z.number().min(4).max(48).optional(),
      bodyCheckIconHeight: z.number().min(4).max(48).optional(),
      bodyCheckIconLeftGap: z.number().min(0).max(64).optional(),
      bodyCheckIconRightGap: z.number().min(0).max(64).optional(),
      transferButtonWidth: z.number().min(8).max(160).optional(),
      transferButtonHeight: z.number().min(8).max(160).optional(),
      transferButtonGap: z.number().min(0).max(200).optional(),
      transferButtonCornerRadius: z.number().min(0).max(64).optional(),
      transferButtonBorderWidth: z.number().min(0).max(16).optional(),
      transferButtonColor: z.string().optional(),
      hoverTransferButtonColor: z.string().optional(),
      disabledTransferButtonColor: z.string().optional(),
      transferHeadStyle: z.record(z.string(), z.unknown()).optional(),
      transferInputStyle: z.record(z.string(), z.unknown()).optional(),
      transferBodyStyle: z.record(z.string(), z.unknown()).optional(),
      transferEmptyStyle: z.record(z.string(), z.unknown()).optional(),
      transferButtonStyle: z.record(z.string(), z.unknown()).optional(),
      transferHoverStyle: z.record(z.string(), z.unknown()).optional(),
      transferDisabledStyle: z.record(z.string(), z.unknown()).optional(),
      transferScrollbarStyle: z.record(z.string(), z.unknown()).optional(),
      transferEventHandler: z.string().optional(),
      // carousel
      freeMode: z.boolean().optional(),
      fadeOut: z.boolean().optional(),
      fadeOutMaskColor: z.string().optional(),
      unLoopOverRange: z.number().min(0).max(4000).optional(),
      blurColor: z.string().optional(),
      effectType: z.enum(['slide', 'scale', 'offsetA', 'offsetD', 'rotate']).optional(),
      effectScaleMin: z.number().min(0).max(4).optional(),
      effectEqualScale: z.boolean().optional(),
      effectOffsetMax: z.number().min(0).max(2000).optional(),
      effectRotateMax: z.number().min(0).max(360).optional(),
      carouselItemWidth: z.number().min(20).max(4000).optional(),
      carouselItemHeight: z.number().min(20).max(4000).optional(),
      carouselItemStyles: z
        .array(
          z.object({
            width: z.number().min(20).max(4000).optional(),
            height: z.number().min(20).max(4000).optional(),
            backImage: z.string().optional(),
            background: z.string().optional(),
            opacity: z.number().min(0).max(1).optional(),
            draw: z.string().optional(),
          }),
        )
        .optional(),
      carouselItemLabelStyles: z
        .array(
          z.object({
            visible: z.boolean().optional(),
            color: z.string().optional(),
            font: z.string().optional(),
            offsetX: z.number().optional(),
            offsetY: z.number().optional(),
          }),
        )
        .optional(),
      carouselItemBackImage: z.string().optional(),
      carouselItemBackground: z.string().optional(),
      carouselItemOpacity: z.number().min(0).max(1).optional(),
      carouselItemDraw: z.string().optional(),
      labelVisible: z.boolean().optional(),
      carouselLabelOffsetX: z.number().optional(),
      carouselLabelOffsetY: z.number().optional(),
      paginationVisible: z.boolean().optional(),
      paginationOffset: z.number().min(0).max(200).optional(),
      paginationIsIcon: z.boolean().optional(),
      paginationIcon: z.string().optional(),
      paginationIconWidth: z.number().min(2).max(64).optional(),
      paginationIconHeight: z.number().min(2).max(64).optional(),
      paginationIconGap: z.number().min(0).max(64).optional(),
      paginationIconCornerRadius: z.number().min(0).max(64).optional(),
      paginationIconColor: z.string().optional(),
      paginationCurrentFontSize: z.number().min(8).max(64).optional(),
      paginationCurrentPageLabelFont: z.string().optional(),
      paginationCurrentColor: z.string().optional(),
      paginationTotalPageLabelFont: z.string().optional(),
      paginationTotalColor: z.string().optional(),
      paginationSplitLabelFont: z.string().optional(),
      paginationSplitColor: z.string().optional(),
      navigationVisible: z.boolean().optional(),
      navigationAutoHide: z.boolean().optional(),
      navigationIconBackground: z.string().optional(),
      navigationIconBackCornerRadius: z.number().min(0).max(64).optional(),
      navigationIconWidth: z.number().min(8).max(128).optional(),
      navigationIconHeight: z.number().min(8).max(128).optional(),
      navigationIconOffset: z.number().min(0).max(200).optional(),
      navigationDefaultIconWidth: z.number().min(4).max(64).optional(),
      navigationDefaultIconHeight: z.number().min(4).max(64).optional(),
      navigationDefaultIconColor: z.string().optional(),
      navigationPreIcon: z.string().optional(),
      navigationNextIcon: z.string().optional(),
      carouselHoverCursor: z.string().optional(),
      carouselHoverNavBg: z.string().optional(),
      carouselHoverNavPreIcon: z.string().optional(),
      carouselHoverNavNextIcon: z.string().optional(),
      carouselHoverNavColor: z.string().optional(),
      carouselActiveNavBg: z.string().optional(),
      carouselActiveNavPreIcon: z.string().optional(),
      carouselActiveNavNextIcon: z.string().optional(),
      carouselActiveNavColor: z.string().optional(),
      carouselSelectPagOpacity: z.number().min(0).max(1).optional(),
      carouselSelectPagWidth: z.number().min(2).max(64).optional(),
      carouselSelectPagHeight: z.number().min(2).max(64).optional(),
      carouselSelectPagIcon: z.string().optional(),
      carouselSelectPagColor: z.string().optional(),
      carouselDisabledCursor: z.string().optional(),
      carouselDisabledNavBg: z.string().optional(),
      carouselDisabledNavPreIcon: z.string().optional(),
      carouselDisabledNavNextIcon: z.string().optional(),
      carouselDisabledNavColor: z.string().optional(),
      carouselEventHandler: z.string().optional(),
      slideTime: z.number().int().min(0).max(60000).optional(),
      // CDP rotatePanel (ht.drawing.rotatePanel dataBindings & styles)
      autoRotate: z.boolean().optional(),
      clockwiseRotate: z.boolean().optional(),
      rotateSpeed: z.number().min(0.1).max(10).optional(),
      isSelectFront: z.boolean().optional(),
      selectFrontStayTime: z.number().int().min(0).max(30000).optional(),
      rollAngle: z.number().min(-360).max(360).optional(),
      centerX: z.number().min(0).max(1).optional(),
      centerY: z.number().min(0).max(1).optional(),
      // legacy aliases kept for existing scenes
      rotateCenterX: z.number().min(0).max(1).optional(),
      rotateCenterY: z.number().min(0).max(1).optional(),
      shortAxisRadius: z.number().min(8).max(4000).optional(),
      lsAxisRatio: z.number().min(0.05).max(4).optional(),
      enableNearFar: z.boolean().optional(),
      farMinScale: z.number().min(0.05).max(1).optional(),
      backgroundRotateable: z.boolean().optional(),
      iconStyle: z
        .object({
          icon: z.string().optional(),
          width: z.number().min(1).max(4000).optional(),
          height: z.number().min(1).max(4000).optional(),
          blendColor: z.string().optional(),
          draw: z.string().optional(),
          color: z.string().optional(),
          font: z.string().optional(),
          background: z.string().optional(),
          cornerRadius: z.number().min(0).max(4000).optional(),
        })
        .passthrough()
        .optional(),
      trackLineStyle: z
        .object({
          visible: z.boolean().optional(),
          color: z.string().optional(),
          width: z.number().min(0).max(4000).optional(),
          pattern: z.array(z.number()).optional(),
          dashOffset: z.number().optional(),
        })
        .passthrough()
        .optional(),
      rotatePanelEventHandler: z.string().optional(),
      // CDP menu (顶部导航) dedicated nested style & function fields
      background: z.string().optional(),
      itemStyle: z
        .object({
          width: z.number().min(0).max(4000).optional(),
          height: z.number().min(1).max(4000).optional(),
          leftGap: z.number().min(0).max(400).optional(),
          rightGap: z.number().min(0).max(400).optional(),
          cornerRadius: z.union([z.number().min(0).max(4000), z.array(z.number())]).optional(),
          background: z.string().optional(),
          backgroundImage: z.string().optional(),
          draw: z.string().optional(),
        })
        .passthrough()
        .optional(),
      badgeStyle: z
        .object({
          icon: z.string().optional(),
          width: z.number().min(0).max(4000).optional(),
          height: z.number().min(0).max(4000).optional(),
          topGap: z.number().optional(),
          rightGap: z.number().optional(),
        })
        .passthrough()
        .optional(),
      dropDownIconStyle: z
        .object({
          visible: z.boolean().optional(),
          icon: z.string().optional(),
          blendColor: z.string().optional(),
          width: z.number().min(0).max(4000).optional(),
          height: z.number().min(0).max(4000).optional(),
          leftGap: z.number().min(0).max(400).optional(),
        })
        .passthrough()
        .optional(),
      bottomLineStyle: z
        .object({
          width: z.number().min(0).max(4000).optional(),
          color: z.string().optional(),
        })
        .passthrough()
        .optional(),
      dropdownProperties: z.record(z.string(), z.unknown()).optional(),
      transition: z
        .object({
          enabled: z.boolean().optional(),
          duration: z.number().min(0).max(60000).optional(),
          frames: z.number().min(0).max(3600).optional(),
          easing: z.string().optional(),
        })
        .passthrough()
        .optional(),
      isVisible: z.string().optional(),
      menuEventHandler: z.string().optional(),
      iconCornerRadius: z.number().min(0).max(64).optional(),
      iconBackground: z.string().optional(),
      iconTextColor: z.string().optional(),
      iconFontSize: z.number().min(6).max(96).optional(),
      iconImage: z.string().optional(),
      trackLineVisible: z.boolean().optional(),
      trackLineColor: z.string().optional(),
      trackLineWidth: z.number().min(0).max(12).optional(),
      trackLineDashOffset: z.number().optional(),
      trackLinePattern: z.array(z.number()).optional(),
      selectIconScale: z.number().min(0.5).max(4).optional(),
      disabledCursor: z.enum(['default', 'pointer', 'text', 'move', 'not-allowed']).optional(),
      // CDP menu / sidebarMenu / category / calendar / timeline / flop shared style extensions
      align: z.enum(['left', 'center', 'right']).optional(),
      itemLeftGap: z.number().min(0).max(160).optional(),
      itemRightGap: z.number().min(0).max(160).optional(),
      itemCornerRadius: z.number().min(0).max(64).optional(),
      itemBackground: z.string().optional(),
      labelColor: z.string().optional(),
      labelFontSize: z.number().min(6).max(96).optional(),
      labelFontFamily: z.string().optional(),
      labelLineHeight: z.number().min(0).max(200).optional(),
      hoverStateLineWidth: z.number().min(0).max(16).optional(),
      hoverStateLineColor: z.string().optional(),
      selectStateLineWidth: z.number().min(0).max(16).optional(),
      selectStateLineColor: z.string().optional(),
      dropDownIconVisible: z.boolean().optional(),
      dropDownIcon: z.string().optional(),
      dropDownIconWidth: z.number().min(2).max(64).optional(),
      dropDownIconHeight: z.number().min(2).max(64).optional(),
      dropDownIconLeftGap: z.number().min(0).max(64).optional(),
      iconBlendColor: z.string().optional(),
      bottomLineColor: z.string().optional(),
      dropdownBoxAlign: z.enum(['left-top', 'left-bottom', 'right-top', 'right-bottom', 'top-left', 'top-right', 'bottom-left', 'bottom-right']).optional(),
      dropdownBoxBorderWidth: z.number().min(0).max(16).optional(),
      dropdownBoxCornerRadius: z.number().min(0).max(64).optional(),
      dropdownBoxBackground: z.string().optional(),
      dropdownBoxShadow: z.boolean().optional(),
      dropdownBoxShadowColor: z.string().optional(),
      dropdownBoxShadowBlur: z.number().min(0).max(64).optional(),
      dropdownBoxShadowOffsetX: z.number().optional(),
      dropdownBoxShadowOffsetY: z.number().optional(),
      dropdownRowHeight: z.number().min(12).max(160).optional(),
      dropdownRowPadding: z.number().min(0).max(64).optional(),
      dropdownLabelColor: z.string().optional(),
      dropdownHoverBgColor: z.string().optional(),
      dropdownHoverTextColor: z.string().optional(),
      dropdownSelectBgColor: z.string().optional(),
      dropdownSelectTextColor: z.string().optional(),
      dropdownSeparatorColor: z.string().optional(),
      collapseIcon: z.string().optional(),
      loadingIcon: z.string().optional(),
      indent: z.number().min(0).max(160).optional(),
      expandIconRightGap: z.number().min(0).max(64).optional(),
      expandTriggerByIcon: z.boolean().optional(),
      separatorWidth: z.number().min(0).max(120).optional(),
      separatorColor: z.string().optional(),
      hGap: z.number().min(0).max(160).optional(),
      paddingTop: z.number().min(0).max(160).optional(),
      paddingBottom: z.number().min(0).max(160).optional(),
      columnLineSplit: z.boolean().optional(),
      columnWidth: z.number().min(0).max(4000).optional(),
      columnAlign: z.enum(['left', 'center', 'right']).optional(),
      columnVAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      itemHGap: z.number().min(0).max(80).optional(),
      itemVGap: z.number().min(0).max(80).optional(),
      itemBorderWidth: z.number().min(0).max(16).optional(),
      itemBorderColor: z.string().optional(),
      areaXExtend: z.number().min(0).max(160).optional(),
      areaYExtend: z.number().min(0).max(160).optional(),
      // CDP calendar styles & locales
      dates: z.array(z.string()).optional(),
      locales: z
        .object({
          language: z.enum(['zh', 'en', 'custom']).optional(),
          date: z.string().optional(),
          today: z.string().optional(),
          sunday: z.string().optional(),
          monday: z.string().optional(),
          tuesday: z.string().optional(),
          wednesday: z.string().optional(),
          thursday: z.string().optional(),
          friday: z.string().optional(),
          saturday: z.string().optional(),
        })
        .passthrough()
        .optional(),
      calendarEventHandler: z.string().optional(),
      calendarLanguage: z.enum(['zh', 'en', 'custom']).optional(),
      calendarLocaleDate: z.string().optional(),
      calendarLocaleToday: z.string().optional(),
      calendarWeekLabels: z.array(z.string()).optional(),
      calendarHeadVisible: z.boolean().optional(),
      headBottomSplitLineWidth: z.number().min(0).max(16).optional(),
      headBottomSplitLineColor: z.string().optional(),
      headLabelFontSize: z.number().min(8).max(96).optional(),
      headLabelColor: z.string().optional(),
      headButtonHeight: z.number().min(8).max(160).optional(),
      headButtonBackground: z.string().optional(),
      headButtonOffsetX: z.number().optional(),
      headButtonOffsetY: z.number().optional(),
      headButtonBorderWidth: z.number().min(0).max(16).optional(),
      headButtonBorderColor: z.string().optional(),
      headButtonCornerRadius: z.number().min(0).max(64).optional(),
      preMonthButtonWidth: z.number().min(8).max(160).optional(),
      preMonthIconSize: z.number().min(4).max(64).optional(),
      preMonthIconColor: z.string().optional(),
      todayButtonWidth: z.number().min(8).max(240).optional(),
      todayLabelFontSize: z.number().min(6).max(48).optional(),
      todayLabelColor: z.string().optional(),
      nextMonthButtonWidth: z.number().min(8).max(160).optional(),
      nextMonthIconSize: z.number().min(4).max(64).optional(),
      nextMonthIconColor: z.string().optional(),
      weekHeight: z.number().min(8).max(160).optional(),
      weekLabelFontSize: z.number().min(6).max(64).optional(),
      weekLabelColor: z.string().optional(),
      weekLabelOffsetX: z.number().optional(),
      weekLabelOffsetY: z.number().optional(),
      cellWidth: z.number().min(4).max(400).optional(),
      cellHeight: z.number().min(4).max(400).optional(),
      dateLabelFontSize: z.number().min(6).max(64).optional(),
      dateLabelColor: z.string().optional(),
      otherDateLabelColor: z.string().optional(),
      dateLabelOffsetX: z.number().optional(),
      dateLabelOffsetY: z.number().optional(),
      hoverHeadButtonBackground: z.string().optional(),
      hoverHeadButtonColor: z.string().optional(),
      hoverDateLabelColor: z.string().optional(),
      hoverDateCellBackground: z.string().optional(),
      selectDateLabelColor: z.string().optional(),
      selectDateCellBackground: z.string().optional(),
      // CDP timeline (ht.drawing.timeline) behavior, nested styles & events
      autoScrollToSelected: z.boolean().optional(),
      scrollToMiddle: z.boolean().optional(),
      getContent: z.string().optional(),
      timelineEventHandler: z.string().optional(),
      timeLabelStyle: timelineTimeLabelStyleSchema.optional(),
      connectLineStyle: timelineConnectLineStyleSchema.optional(),
      timeLineStyle: timelineTimeLineStyleSchema.optional(),
      progressLineStyle: timelineProgressLineStyleSchema.optional(),
      // Count-card / legacy separator fields (shared with flop legacy scenes)
      separatorVisible: z.boolean().optional(),
      separator: z.string().optional(),
      // CDP flop (ht.drawing.flop)
      content: z.union([z.string(), z.number()]).optional(),
      timeFormat: z.string().optional(),
      placeholderNum: z.number().int().min(1).max(24).nullable().optional(),
      width: z.number().min(1).max(4000).optional(),
      height: z.number().min(1).max(4000).optional(),
      backStyle: flopBackStyleSchema.optional(),
      splitLineStyle: flopSplitLineStyleSchema.optional(),
      separatorStyle: flopSeparatorStyleSchema.optional(),
      // CDP perspective
      editEnable: z.boolean().optional(),
      editPointSize: z.number().min(4).max(64).optional(),
      // CDP calendar / timeline / flop extra settings
      dateSelectableFunc: z.string().optional(),
      hoverDateLabelFontSize: z.number().min(6).max(64).optional(),
      selectDateLabelFontSize: z.number().min(6).max(64).optional(),
      disabledDateLabelFontSize: z.number().min(6).max(64).optional(),
      // CDP action button (ht.drawing.button) dedicated properties
      backgroundImage: z.string().optional(),
      buttonThemeClass: z.string().optional(),
      buttonPaddingTop: z.number().min(0).max(400).optional(),
      buttonPaddingRight: z.number().min(0).max(400).optional(),
      buttonPaddingBottom: z.number().min(0).max(400).optional(),
      buttonPaddingLeft: z.number().min(0).max(400).optional(),
      buttonTransitionEnabled: z.boolean().optional(),
      buttonTransitionDuration: z.number().min(0).max(60000).optional(),
      buttonTransitionFrames: z.number().min(0).max(60000).optional(),
      buttonTransitionEasing: z.enum(['', 'easeIn', 'easeOut', 'easeBoth', 'easeInStrong', 'easeOutStrong', 'easeBothStrong', 'elasticIn', 'elasticOut', 'elasticBoth', 'backIn', 'backOut', 'backBoth', 'bounceIn', 'bounceOut', 'bounceBoth']).optional(),
      buttonLabelVisible: z.boolean().optional(),
      buttonLabelOffsetX: z.number().optional(),
      buttonLabelOffsetY: z.number().optional(),
      buttonLabelLineHeight: z.number().min(0).max(400).optional(),
      buttonLabelVGap: z.number().optional(),
      buttonLabelDecoration: z.enum(['none', 'underline', 'overline', 'line-through']).optional(),
      buttonLabelLetterSpacing: z.number().min(-20).max(64).optional(),
      buttonLabelStrokeWidth: z.number().min(0).max(32).optional(),
      buttonLabelStrokeColor: z.string().optional(),
      buttonLabelShadowColor: z.string().optional(),
      buttonLabelShadowBlur: z.number().min(0).max(64).optional(),
      buttonLabelShadowOffsetX: z.number().optional(),
      buttonLabelShadowOffsetY: z.number().optional(),
      hoverFontFamily: z.string().optional(),
      hoverFontWeight: z.enum(['normal', 'bold']).optional(),
      hoverFontStyle: z.enum(['normal', 'italic']).optional(),
      activeFontFamily: z.string().optional(),
      activeFontWeight: z.enum(['normal', 'bold']).optional(),
      activeFontStyle: z.enum(['normal', 'italic']).optional(),
      disabledFontFamily: z.string().optional(),
      disabledFontWeight: z.enum(['normal', 'bold']).optional(),
      disabledFontStyle: z.enum(['normal', 'italic']).optional(),
      buttonDisabledTriggerEvent: z.boolean().optional(),
      buttonEventCode: z.string().optional(),
      // CDP sidebarMenu tree dataModel + complete nested style/function schema
      sideMenuData: z.array(z.record(z.string(), z.unknown())).optional(),
      sideMenuConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP categoryNav tree dataModel + column/state/style schema
      categoryData: z.array(z.record(z.string(), z.unknown())).optional(),
      categoryConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP top-menu tree dataModel (nested children + node styles + sceneURL)
      topMenuData: z.array(z.record(z.string(), z.unknown())).optional(),
      // CDP custom legend dataModel (per-item name + icon)
      legendData: z.array(z.record(z.string(), z.unknown())).optional(),
      // CDP buttonGroup dataModel + complete component style/control schema
      buttonGroupData: z.array(z.record(z.string(), z.unknown())).optional(),
      buttonGroupConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP checkGroup / 复选按钮 dataModel + component style/function schema
      checkboxGroupData: z.array(z.record(z.string(), z.unknown())).optional(),
      checkboxGroupConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP select component configuration (selectData uses top-level dropdownData/options)
      selectConfig: z.record(z.string(), z.unknown()).optional(),
      datePickerConfig: z.record(z.string(), z.unknown()).optional(),
      colorPickerConfig: z.record(z.string(), z.unknown()).optional(),
      sliderConfig: z.record(z.string(), z.unknown()).optional(),
      multiSliderData: z.array(z.record(z.string(), z.unknown())).optional(),
      listConfig: z.record(z.string(), z.unknown()).optional(),
      treeConfig: z.record(z.string(), z.unknown()).optional(),
      tableConfig: z.record(z.string(), z.unknown()).optional(),
      treeTableConfig: z.record(z.string(), z.unknown()).optional(),
      formBoxConfig: z.record(z.string(), z.unknown()).optional(),
      formInputConfig: z.record(z.string(), z.unknown()).optional(),
      progressConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP ht.drawing.axis configuration (static axis component, no data model binding)
      chartAxisConfig: z.record(z.string(), z.unknown()).optional(),
      gaugeConfig: z.record(z.string(), z.unknown()).optional(),
      pieConfig: z.record(z.string(), z.unknown()).optional(),
      pie3dConfig: z.record(z.string(), z.unknown()).optional(),
      roseConfig: z.record(z.string(), z.unknown()).optional(),
      treeMapConfig: z.record(z.string(), z.unknown()).optional(),
      sunburstConfig: z.record(z.string(), z.unknown()).optional(),
      circlePackConfig: z.record(z.string(), z.unknown()).optional(),
      butterflyChartConfig: z.record(z.string(), z.unknown()).optional(),
      rankChartConfig: z.record(z.string(), z.unknown()).optional(),
      sankeyConfig: z.record(z.string(), z.unknown()).optional(),
      ringConfig: z.record(z.string(), z.unknown()).optional(),
      radarConfig: z.record(z.string(), z.unknown()).optional(),
      tidyTreeConfig: z.record(z.string(), z.unknown()).optional(),
      lineChartConfig: z.record(z.string(), z.unknown()).optional(),
      areaChartConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP ht.drawing.wordCloud configuration (exclusive word-cloud model)
      wordCloudConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP ht.drawing.funnel configuration (exclusive funnel model)
      funnelConfig: z.record(z.string(), z.unknown()).optional(),
      // CDP ht.drawing.chord configuration (exclusive chord node/link model)
      chordConfig: z.record(z.string(), z.unknown()).optional(),
      dotChartConfig: z.record(z.string(), z.unknown()).optional(),
      bubbleChartConfig: z.record(z.string(), z.unknown()).optional(),
      iconGroupConfig: z.record(z.string(), z.unknown()).optional(),
      paginationConfig: z.record(z.string(), z.unknown()).optional(),
      handleEvent: z.string().optional(),
      current: z.number().optional(),
      selectedRowIndex: z.number().optional(),
      sortColumnIndex: z.number().optional(),
      sortDirection: z.string().optional(),
      mediaControlState: z.string().optional(),
      mediaControlSeq: z.number().optional(),
    })
    .optional(),
  tableHeaderColor: z.string().optional(),
  tableColumns: z.array(z.string()).optional(),
  animSpeed: z.number().min(0.2).max(4).optional(),
  hoverColor: z.string().optional(),
  disabled: z.boolean().optional(),
  points: z.array(vec2Schema).optional(),
  sourceId: z.string().optional(),
  targetId: z.string().optional(),
  edgeStyle: z
    .enum([
      'straight',
      'ortho',
      'default',
      'points',
      'boundary',
      'cross',
      'flex2',
      'ortho2',
      'h.v2',
      'v.h2',
      'extend.north2',
      'extend.south2',
      'extend.west2',
      'extend.east2',
    ])
    .optional(),
  sides: z.number().int().min(3).max(24).default(6),
  value: z.number().default(68),
  checked: z.boolean().default(true),
  dashFlow: z.boolean().default(true),
  svgPath: z.string().optional(),
  imageUrl: z.string().optional(),
  mediaUrl: z.string().optional(),
  symbolId: z
    .enum([
      'pump',
      'valve',
      'fan',
      'motor',
      'tank',
      'transformer',
      'sensor',
      'cooler',
      'hvac',
      'cabinet',
      'ups',
      'pv',
      'charger',
      'camera',
      'gate',
      'hydrant',
    ])
    .optional(),
  customSymbolId: z.string().optional(),
  /** 引用资源库资产 ID（type === 'resource-instance' 时生效） */
  resourceAssetId: z.string().optional(),
  /** 引用资源库类型（symbol / panel / component） */
  resourceKind: z.string().optional(),
  iconName: z.string().optional(),
  options: z.array(z.string()).optional(),
  dropdownData: z
    .array(
      z.object({
        label: z.string(),
        value: z.string(),
        icon: z.string().optional(),
        visible: z.boolean().optional(),
        disabled: z.boolean().optional(),
        background: z.string().optional(),
        labelColor: z.string().optional(),
        toolTip: z.string().optional(),
      }),
    )
    .optional(),
  selectedOption: z.string().optional(),
  layerId: z.string().optional(),
  customProperties: z.array(customPropertySchema).optional(),
  events: z.array(nodeEventSchema).optional(),
  eventHandlers: z.record(z.string(), z.string()).optional(),
  /** 2D 组件 16 项交互行为配置（按事件名映射到 26 种动作列表） */
  interactiveActions: z.record(z.string(), z.array(canvas2dEventActionSchema)).optional(),
  animations: z.array(nodeAnimationSchema).optional(),
  bindings: z.array(bindingSlotSchema).optional(),
})

export type Node2D = z.infer<typeof node2dSchema>

/** 静态装饰类 2D 节点（默认不带数据绑定槽位；若手动添加自定义属性则自动开启数据与交互页签） */
const STATIC_ONLY_2D_TYPES = new Set<string>([
  'rect',
  'circle',
  'ellipse',
  'polygon',
  'triangle',
  'right-triangle',
  'parallelogram',
  'trapezoid',
  'pentagon',
  'hexagon',
  'star',
  'n-star',
  'pentagram',
  'round-rect',
  'irregular',
  'diamond',
  'arc',
  'text',
  'line',
  'pipe2d',
  'edge',
  'dash-line',
  'bus-line',
  'cross-line',
  'arrow',
  'double-arrow',
  'boolean-path',
  'group2d',
  'grid-box',
  'grid-layout',
  'h-box',
  'v-box',
  'box-layout',
  'flow-box',
  'split-box',
  'border-box',
  'zone-area',
  'perspective-box',
  'hotspot',
  'fixed-area',
  'heatmap2d',
  'weather-ctrl',
  'calendar-box',
  'chart-axis',
  'form-box',
  'form-input',
  'input-email',
  'input-url',
  'input-percent',
  'date-range',
  'datetime-picker',
  'datetime-range',
  'year-picker',
  'month-picker',
  'time-picker',
  'time-range',
  'rate',
  'file-upload',
  'drop-upload',
])

/** 具备内置数据绑定能力的 3D 节点类型 */
const DATA_CAPABLE_3D_TYPES = new Set<string>([
  'device3d',
  'model',
  'billboard',
  'chart3d',
  'heatmap3d',
  'video-panel',
  'video-wall',
  'webview3d',
  'hotspot3d',
  'audio3d',
  'gis-geojson',
  'gis-3dtiles',
  'gis-flyline',
  'gis-flood',
  'bim-storey',
  'pipe',
  'cloner',
  'gif-panel',
  'frame-seq',
  'sprite-sheet',
  'video-fusion',
  'camera-projection',
  'video-projection',
  'text-panel',
  'carousel',
])

/** 判断节点是否具备数据绑定能力（决定属性面板是否展示「数据」与「交互」页签） */
export const NO_DATA_BINDING_TYPES = new Set<string>([
  'chart-axis',
  'bus-line',
  'arrow',
  'double-arrow',
  'irregular',
  'rect',
  'round-rect',
  'circle',
  'ellipse',
  'star',
  'pentagram',
  'n-star',
  'triangle',
  'right-triangle',
  'hexagon',
  'pentagon',
  'diamond',
  'parallelogram',
  'trapezoid',
  'polygon',
  'arc',
  'embed-view',
  'iframe2d',
  'html-box',
  'dialog-box',
  'datetime-clock',
  'roam-panel',
  'zone-area',
  'search-box',
  'audio2d',
  'video2d',
  'video-wall2d',
  'heatmap2d',
  'input',
  'hotspot',
  'fixed-area',
  'perspective-box',
  'grid-layout',
  'v-box',
  'h-box',
  'box-layout',
  'split-box',
  'border-box',
  'date-picker',
  'color-picker',
])

export function isDataBindingDisabledType(type: Node2D['type'] | Node3D['type']): boolean {
  return NO_DATA_BINDING_TYPES.has(type)
}

export function supportsNodeDataBinding(node: Node2D | Node3D): boolean {
  if (isDataBindingDisabledType(node.type)) return false
  if ((node.customProperties?.length ?? 0) > 0) return true
  if ((node.bindings?.length ?? 0) > 0) return true
  if ('transform' in node) {
    return DATA_CAPABLE_3D_TYPES.has(node.type)
  }
  return !STATIC_ONLY_2D_TYPES.has(node.type)
}

/** 2D 自定义可复用矢量图标定义（对标 HT convertToSymbol） */
export const customSymbolSchema = z.object({
  id: z.string(),
  name: z.string(),
  width: z.number().positive().default(120),
  height: z.number().positive().default(100),
  shapes: z.array(node2dSchema).default([]),
  customProperties: z.array(customPropertySchema).default([]),
})

export type CustomSymbolSpec = z.infer<typeof customSymbolSchema>

export const camera3dSchema = z.object({
  projection: z.enum(['perspective', 'orthographic']).default('perspective'),
  position: vec3Schema.default([18, 14, 18]),
  target: vec3Schema.default([0, 1.5, 0]),
  fov: z.number().min(15).max(120).default(45),
  near: z.number().positive().default(0.1),
  far: z.number().positive().default(2000),
})

export type Camera3DSpec = z.infer<typeof camera3dSchema>

export const cameraBookmarkSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: vec3Schema,
  target: vec3Schema,
})

export type CameraBookmark = z.infer<typeof cameraBookmarkSchema>

export const environment3dSchema = z.object({
  backgroundColor: z.string().default('#0b1220'),
  showGrid: z.boolean().default(true),
  gridSize: z.number().positive().default(40),
  skyEnabled: z.boolean().default(false),
  envPreset: z.enum(['city', 'sunset', 'warehouse', 'studio', 'night', 'none']).default('city'),
  weather: z.enum(['sunny', 'rain', 'snow']).default('sunny'),
  fogEnabled: z.boolean().default(true),
  fogColor: z.string().default('#0b1220'),
  fogNear: z.number().min(0).default(30),
  fogFar: z.number().positive().default(120),
  toneMapping: z.enum(['aces', 'reinhard', 'neutral']).default('aces'),
  exposure: z.number().min(0.1).max(3).default(1.05),
  bloomEnabled: z.boolean().default(true),
  bloomThreshold: z.number().min(0).max(5).default(1.0),
  bloomIntensity: z.number().min(0).max(5).default(0.45),
  bloomRadius: z.number().min(0).max(1).default(0.6),
  floorExpand: z.number().min(0).max(1).default(0),
  explodeFactor: z.number().min(0).max(1).optional(),
  dofEnabled: z.boolean().optional(),
  vignetteEnabled: z.boolean().optional(),
  reflectorFloor: z.boolean().optional(),
})

export type Environment3DSpec = z.infer<typeof environment3dSchema>

export const reportCellSchema = z.object({
  value: z.string().default(''),
  bold: z.boolean().default(false),
  align: z.enum(['left', 'center', 'right']).default('left'),
  bg: z.string().optional(),
  color: z.string().optional(),
})

export type ReportCell = z.infer<typeof reportCellSchema>

export const reportSpecSchema = z.object({
  title: z.string().default('园区能耗运行日报'),
  rows: z.number().int().min(4).max(30).default(8),
  cols: z.number().int().min(3).max(12).default(6),
  cells: z.record(z.string(), reportCellSchema).default({}),
  chartType: z.enum(['bar', 'line', 'pie', 'none']).default('bar'),
})

export type ReportSpec = z.infer<typeof reportSpecSchema>

export const sceneCategorySchema = z.enum(['dashboard', 'scada', 'scene3d'])
export type SceneCategory = z.infer<typeof sceneCategorySchema>

export const canvas2dNotifierEventSchema = z.object({
  id: z.string(),
  name: z.string(),
  topic: z.string().default(''),
  script: z.string().default(''),
  actions: z.array(canvas2dEventActionSchema).default([]),
})
export type Canvas2DNotifierEvent = z.infer<typeof canvas2dNotifierEventSchema>

export const canvas2dTimerEventSchema = z.object({
  id: z.string(),
  name: z.string(),
  mode: z.enum(['interval', 'duration']).default('interval'),
  delayMs: z.number().min(0).default(0),
  intervalMs: z.number().min(100).default(3000),
  loop: z.boolean().default(true),
  script: z.string().default(''),
  actions: z.array(canvas2dEventActionSchema).default([]),
})
export type Canvas2DTimerEvent = z.infer<typeof canvas2dTimerEventSchema>

export const canvas2dMultiScreenEventSchema = z.object({
  id: z.string(),
  name: z.string(),
  channel: z.string().default(''),
  targetScreen: z.string().default(''),
  script: z.string().default(''),
  actions: z.array(canvas2dEventActionSchema).default([]),
})
export type Canvas2DMultiScreenEvent = z.infer<typeof canvas2dMultiScreenEventSchema>

export const canvas2dConfigSchema = z.object({
  // 基础
  backgroundColor: z.string().default('#ffffff'),
  backgroundMode: z.enum(['screen', 'display']).default('screen'),
  width: z.number().min(320).default(1920),
  height: z.number().min(240).default(1080),
  sizeAspectRatioEnabled: z.boolean().default(false),
  componentStyle: z.enum(['', '深蓝', '深绿', '浅蓝', '浅绿']).default(''),
  themeId: z.string().default(''),
  themePreview: z.boolean().default(false),
  fullscreenable: z.boolean().default(true),
  fullscreenMode: z.enum(['fill', 'uniform']).default('uniform'),
  fullscreenLock: z.enum(['none', 'h', 'v']).default('none'),
  zoomable: z.boolean().default(true),
  pannable: z.boolean().default(true),
  rectSelectable: z.boolean().default(true),
  hierarchicalRendering: z.boolean().default(false),
  anchorEditable: z.boolean().default(true),
  selectBorderVisible: z.boolean().default(true),
  flow: z.boolean().default(true),
  // 配置
  bannerEnabled: z.boolean().default(false),
  bannerSceneId: z.string().default(''),
  pixelPerfect: z.boolean().default(true),
  // 网格
  showGrid: z.boolean().default(false),
  gridSize: z.number().min(4).default(28),
  gridThickLinesEvery: z.number().min(1).default(5),
  gridLightColor: z.string().default('#1e293b'),
  gridThickColor: z.string().default('#334155'),
  gridAngle: z.number().default(90),
  gridRotation: z.number().default(0),
  // 指导线
  alignmentGuideEnabled: z.boolean().default(true),
  alignmentGuideColor: z.string().default('#ef4444'),
  xAlignmentGuides: z.array(z.number()).default([]),
  yAlignmentGuides: z.array(z.number()).default([]),
  // 过滤
  flowableFunc: z.string().default(''),
  // 事件（场景事件 / 节点事件 / 订阅事件 / 定时器事件 / 多屏联动事件）
  sceneEvents: z.record(z.string(), z.string()).default({}),
  nodeEvents: z.record(z.string(), z.string()).default({}),
  sceneEventActions: z.record(z.string(), z.array(canvas2dEventActionSchema)).default({}),
  nodeEventActions: z.record(z.string(), z.array(canvas2dEventActionSchema)).default({}),
  notifierEvents: z.array(canvas2dNotifierEventSchema).default([]),
  timerEvents: z.array(canvas2dTimerEventSchema).default([]),
  multiScreenEvents: z.array(canvas2dMultiScreenEventSchema).default([]),
})

export type Canvas2DConfig = z.infer<typeof canvas2dConfigSchema>
export const DEFAULT_CANVAS2D_CONFIG: Canvas2DConfig = canvas2dConfigSchema.parse({})

export const sceneDocumentSchema = z.object({
  version: z.literal('1.0.0').default('1.0.0'),
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  thumbnailUrl: z.string().optional(),
  mode: z.enum(['3d', '2d', 'report']).default('3d'),
  sceneCategory: sceneCategorySchema.optional(),
  canvas2d: canvas2dConfigSchema.optional(),
  camera3d: camera3dSchema.default({
    projection: 'perspective',
    position: [18, 14, 18],
    target: [0, 1.5, 0],
    fov: 45,
    near: 0.1,
    far: 2000,
  }),
  cameraBookmarks: z.array(cameraBookmarkSchema).default([]),
  roamPath: z.array(vec3Schema).default([]),
  environment3d: environment3dSchema.default({
    backgroundColor: '#0b1220',
    showGrid: true,
    gridSize: 40,
    skyEnabled: false,
    envPreset: 'city',
    weather: 'sunny',
    fogEnabled: true,
    fogColor: '#0b1220',
    fogNear: 30,
    fogFar: 120,
    toneMapping: 'aces',
    exposure: 1.05,
    bloomEnabled: true,
    bloomThreshold: 1.0,
    bloomIntensity: 0.45,
    bloomRadius: 0.6,
    floorExpand: 0,
  }),
  nodes3d: z.array(node3dSchema).default([]),
  nodes2d: z.array(node2dSchema).default([]),
  layers: z.array(layerSchema).optional(),
  connections: z.array(sceneConnectionSchema).optional(),
  animations: z.array(keyframeTrackSchema).optional(),
  customSymbols: z.array(customSymbolSchema).optional(),
  report: reportSpecSchema.optional(),
  updatedAt: z.string().optional(),
})

export type SceneDocument = z.infer<typeof sceneDocumentSchema>

export const createDefaultMaterial = (
  overrides: Partial<PbrMaterialSpec> = {},
): PbrMaterialSpec => ({
  color: '#3b82f6',
  metalness: 0.15,
  roughness: 0.55,
  emissive: '#000000',
  emissiveIntensity: 0,
  opacity: 1,
  transparent: false,
  wireframe: false,
  doubleSided: false,
  alphaTest: 0,
  uvRepeat: [1, 1],
  uvOffset: [0, 0],
  ...overrides,
})
