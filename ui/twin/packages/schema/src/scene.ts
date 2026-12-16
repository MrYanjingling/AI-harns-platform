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

/** 数据集绑定单条字段映射（对齐 CDP datas 结构：datasetId + fieldKey + 数组行过滤条件） */
export const datasetBindingItemSchema = z.object({
  variate: z.string(),
  datasourceType: z.string().optional(),
  datasourceId: z.string().optional(),
  datasourceName: z.string().optional(),
  datasetId: z.string(),
  datasetName: z.string().default(''),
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

/** 节点交互触发事件类型（2D/3D 通用 + 数据值改变） */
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
  'valueChange',
])

export type NodeEventTrigger = z.infer<typeof nodeEventTriggerSchema>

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

export const animationEasingSchema = z.enum(['linear', 'easeIn', 'easeOut', 'easeInOut'])
export type AnimationEasing = z.infer<typeof animationEasingSchema>

export const nodeAnimationFrameSchema = z.object({
  id: z.string(),
  durationMs: z.number().positive().default(1000),
  easing: animationEasingSchema.default('linear'),
  attrs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({}),
})

export type NodeAnimationFrame = z.infer<typeof nodeAnimationFrameSchema>

export const nodeAnimationSchema = z.object({
  id: z.string(),
  name: z.string().default('未命名动画'),
  type: nodeAnimationTypeSchema.default('rotation'),
  enabled: z.boolean().optional(),
  targetNodeId: z.string().optional(),
  triggerMode: z.enum(['manual', 'auto', 'expression', 'datasource']).default('auto'),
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
  color: z.string().default('#38bdf8'),
})

export type SceneLayer = z.infer<typeof layerSchema>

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
  'chart-heatmap',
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
  'chart-map',
  'flop',
  'border-flow',
  'carousel',
  'rate',
  'radio-group',
  'checkbox-group',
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
  'frosted-glass',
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
  'dynamic-panel',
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
  // 2D 全部 26 种动作类型
  'customEvent',
  'execScript',
  'switchPage',
  'openDialog',
  'openLink',
  'updateProjectConfig',
  'switchPageDevice',
  'updateDevicePoint',
  'dataControl',
  'layerControl',
  'videoControl',
  'audioControl',
  'animControl',
  'seriesAnimControl',
  'issuingControl',
  'actionControl',
  'graphControl',
  'businessControl',
  'flowControl',
  'queryControl',
  'variableControl',
  'notifierFire',
  'multiScreenEventFire',
  'showMessage',
  'validateForm',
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
  stroke: z.string().default('#38bdf8'),
  strokeWidth: z.number().default(2),
  opacity: z.number().min(0).max(1).default(1),
  cornerRadius: z.number().default(8),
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
            length: z.number().min(12).max(200),
            height: z.number().min(1).max(24),
            speed: z.number().min(0.1).max(6),
            opacity: z.number().min(0.1).max(1).optional(),
          }),
        )
        .optional(),
      liquidBgColor: z.string().optional(),
      liquidBorderColor: z.string().optional(),
      liquidPrecision: z.number().int().min(0).max(4).optional(),
      showLiquidBorder: z.boolean().optional(),
      liquidBorderWidth: z.number().min(0).max(10).optional(),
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
      histogramBins: z.number().int().min(3).max(20).optional(),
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
      /** 多系列数值（折线/面积/柱状/条形/蝴蝶图） */
      series: z
        .array(
          z.object({
            name: z.string(),
            color: z.string().optional(),
            seriesType: z
              .enum(['line', 'area', 'bar', 'scatter', 'percentBar', 'histogram', 'candlestick', 'boxplot'])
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
            data: z.array(z.number()),
          }),
        )
        .optional(),
      /** 名称-数值项（饼图/环图/三维饼图/玫瑰图/圆堆图/漏斗图/排行图） */
      pieItems: z
        .array(
          z.object({
            name: z.string(),
            value: z.number(),
            color: z.string().optional(),
          }),
        )
        .optional(),
      /** 雷达图维度项 */
      radarItems: z
        .array(
          z.object({
            name: z.string(),
            max: z.number(),
            value: z.number(),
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
            values: z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()]),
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
      blurAmount: z.number().min(0).max(40).optional(),
      dateFormat: z.string().optional(),
      showSeconds: z.boolean().optional(),
      prefixText: z.string().optional(),
      suffixText: z.string().optional(),
      decimals: z.number().int().min(0).max(6).optional(),
      useThousandSep: z.boolean().optional(),
      checkedText: z.string().optional(),
      uncheckedText: z.string().optional(),
      activeColor: z.string().optional(),
      inactiveColor: z.string().optional(),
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
      videoResolution: z.enum(['auto', '3840x2160', '2560x1440', '1920x1080', '1280x720', '640x360']).optional(),
      volume: z.number().min(0).max(100).optional(),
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
      dialogMessage: z.string().optional(),
      dialogTitleBg: z.string().optional(),
      dialogTitleVisible: z.boolean().optional(),
      dialogClosable: z.boolean().optional(),
      dialogFooterVisible: z.boolean().optional(),
      dialogCancelText: z.string().optional(),
      dialogConfirmText: z.string().optional(),
      dialogModal: z.boolean().optional(),
      /** 区域热力图（CDP comp.feature.heatmap）配置 */
      areaWidth: z.number().min(10).max(4000).optional(),
      areaHeight: z.number().min(10).max(4000).optional(),
      offsetX: z.number().optional(),
      offsetY: z.number().optional(),
      heatRadius: z.number().min(5).max(300).optional(),
      heatBlur: z.number().min(0).max(1).optional(),
      heatGradient: z.enum(['classic', 'warm', 'cool', 'purple']).optional(),
      /** 天气控制（CDP comp.feature.weather）配置 */
      activeWeather: z.enum(['sunny', 'snow', 'rain', 'wind', 'thunder', 'sand', 'fog']).optional(),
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
      /** 网格布局（CDP BF drawingGridInspector）配置 */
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
      items: z.array(z.string()).optional(),
      striped: z.boolean().optional(),
      bordered: z.boolean().optional(),
      showHeader: z.boolean().optional(),
      showCheckbox: z.boolean().optional(),
      timelineMode: z.enum(['vertical', 'horizontal']).optional(),
      flopDigits: z.number().int().min(1).max(12).optional(),
      flopBgColor: z.string().optional(),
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
      // InputNumber stepper button (buttonStyle)
      showStepper: z.boolean().optional(),
      stepperWidth: z.number().min(12).max(36).optional(),
      stepperColor: z.string().optional(),
      stepperActiveColor: z.string().optional(),
      stepperDisabledColor: z.string().optional(),
      // InputPassword visibility toggle (visibilityToggleStyle)
      passwordVisible: z.boolean().optional(),
      passwordToggleColor: z.string().optional(),
      passwordToggleSize: z.number().min(10).max(24).optional(),
      // Remaining 18 Data Widgets (1:1 CDP textarea / buttonGroup / select / date / color / checkGroup / sliders / list / tree / table / pagination / iconGroup)
      wordWrap: z.boolean().optional(),
      lineHeight: z.number().min(1).max(3).optional(),
      vertical: z.boolean().optional(),
      gap: z.number().min(0).max(48).optional(),
      vGap: z.number().min(0).max(48).optional(),
      nowrap: z.boolean().optional(),
      checkMode: z.boolean().optional(),
      multiple: z.boolean().optional(),
      cancelableWhenSingle: z.boolean().optional(),
      triggerByIcon: z.boolean().optional(),
      searchable: z.boolean().optional(),
      invalidValueVisible: z.boolean().optional(),
      tagBgColor: z.string().optional(),
      tagTextColor: z.string().optional(),
      pickerType: z.enum(['date', 'yearMonth', 'year', 'time', 'dateRange']).optional(),
      fullMode: z.boolean().optional(),
      colorIconSize: z.number().min(10).max(36).optional(),
      iconLabelGap: z.number().min(0).max(24).optional(),
      reverse: z.boolean().optional(),
      trackDraggable: z.boolean().optional(),
      minRange: z.number().min(0).max(1000).optional(),
      trackSize: z.number().min(2).max(20).optional(),
      thumbSize: z.number().min(8).max(32).optional(),
      thumbColor: z.string().optional(),
      toolTipEnabled: z.boolean().optional(),
      rowHeight: z.number().min(20).max(80).optional(),
      treeIndent: z.number().min(8).max(48).optional(),
      showLinkLine: z.boolean().optional(),
      sortable: z.boolean().optional(),
      itemWidth: z.number().min(18).max(64).optional(),
      itemHeight: z.number().min(18).max(48).optional(),
      firstAndLastVisible: z.boolean().optional(),
      hideOnSinglePage: z.boolean().optional(),
      // Feature Widgets (12) & Animation Widgets (14) 1:1 CDP extensions
      visibleToggleEnabled: z.boolean().optional(),
      inactiveTextColor: z.string().optional(),
      countMode: z.enum(['scroll', 'direct']).optional(),
      minIntBit: z.number().int().min(1).max(12).optional(),
      valueUnitGap: z.number().min(0).max(32).optional(),
      zeroText: z.string().optional(),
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
      splitterResizable: z.boolean().optional(),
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
      wordBreak: z.enum(['normal', 'break-all', 'keep-all']).optional(),
      textOverflow: z.enum(['clip', 'ellipsis', 'break', 'breakWord', 'scroll']).optional(),
      backdropOpacity: z.number().min(0).max(1).optional(),
      glassSaturate: z.number().min(0).max(3).optional(),
      glassBrightness: z.number().min(0).max(2).optional(),
      buttonShape: z.enum(['rect', 'circle']).optional(),
      iconPosition: z.enum(['left', 'right', 'top', 'bottom']).optional(),
      iconSize: z.number().min(8).max(40).optional(),
      iconColor: z.string().optional(),
      showDropdownIcon: z.boolean().optional(),
      dropdownIconColor: z.string().optional(),
      vAlign: z.enum(['top', 'middle', 'bottom']).optional(),
      legendIconShape: z.enum(['circle', 'rect', 'roundRect', 'line']).optional(),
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
      scrollbarWidth: z.number().min(2).max(16).optional(),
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
  sides: z.number().int().min(3).max(12).default(6),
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
  'dash-line',
  'bus-line',
  'cross-line',
  'arrow',
  'double-arrow',
  'boolean-path',
  'group2d',
  'frosted-glass',
  'grid-box',
  'grid-layout',
  'h-box',
  'v-box',
  'box-layout',
  'flow-box',
  'split-box',
  'border-box',
  'zone-area',
  'hotspot',
  'fixed-area',
  'heatmap2d',
  'weather-ctrl',
  'calendar-box',
  'perspective-box',
  'chart-axis',
  'form-box',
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
])

/** 判断节点是否具备数据绑定能力（决定属性面板是否展示「数据」与「交互」页签） */
export const NO_DATA_BINDING_TYPES = new Set<string>([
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
  backgroundColor: z.string().default('#0b1220'),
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
  showGrid: z.boolean().default(true),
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
