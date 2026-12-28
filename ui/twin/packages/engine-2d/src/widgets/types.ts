import type { Node2D, Node2DType, NodeEventTrigger } from '@twin-studio/schema'
import type Konva from 'konva'
import type { ReactNode } from 'react'

export type ChartCfgKey = keyof NonNullable<Node2D['chartConfig']>
export type WidgetCfgKey = keyof NonNullable<Node2D['widgetConfig']>

type FieldSpecUnion =
  | { kind: 'text'; key: keyof Node2D; label: string; placeholder?: string }
  | { kind: 'number'; key: keyof Node2D; label: string; min?: number; max?: number; step?: number; fallback?: number }
  | { kind: 'range'; key: keyof Node2D; label: string; min: number; max: number; step?: number; suffix?: string }
  | { kind: 'color'; key: keyof Node2D; label: string; fallback?: string }
  | { kind: 'boolean'; key: keyof Node2D; label: string }
  | { kind: 'select'; key: keyof Node2D; label: string; options: Array<{ value: string; label: string }> }
  | { kind: 'tags'; key: 'options' | 'tableColumns'; label: string; placeholder?: string }
  | { kind: 'dashPattern'; key: 'borderDashPattern' | 'dashCustomPattern'; label: string }
  | { kind: 'imageUpload'; key: 'imageUrl' | 'shapeRepeatImage'; label: string }
  | { kind: 'videoUpload'; key: 'mediaUrl'; label: string; placeholder?: string }
  | { kind: 'imagePicker'; key: 'imageUrl'; label: string; bindable?: boolean }
  | { kind: 'audioPicker'; key: 'mediaUrl'; label: string; bindable?: boolean }
  | { kind: 'fontFamilyToggle'; key: 'fontFamily'; label: string; options: Array<{ value: string; label: string }> }
  | { kind: 'fontEditor'; key: 'fontFamily'; label: string }
  | { kind: 'wImageUpload'; key: WidgetCfgKey; label: string }
  | { kind: 'cfgText'; key: ChartCfgKey; label: string; placeholder?: string }
  | { kind: 'cfgRange'; key: ChartCfgKey; label: string; min: number; max: number; step?: number; fallback: number; suffix?: string }
  | { kind: 'cfgColor'; key: ChartCfgKey; label: string; fallback: string }
  | { kind: 'cfgBoolean'; key: ChartCfgKey; label: string; fallback?: boolean }
  | { kind: 'cfgSelect'; key: ChartCfgKey; label: string; options: Array<{ value: string; label: string }> }
  | { kind: 'wText'; key: WidgetCfgKey; label: string; placeholder?: string }
  | { kind: 'wMultiline'; key: WidgetCfgKey; label: string; placeholder?: string }
  | { kind: 'wFont'; key: WidgetCfgKey; label: string; fallback?: string }
  | { kind: 'wNumber'; key: WidgetCfgKey; label: string; min?: number; max?: number; step?: number; fallback?: number }
  | { kind: 'wRange'; key: WidgetCfgKey; label: string; min: number; max: number; step?: number; fallback: number; suffix?: string }
  | { kind: 'wColor'; key: WidgetCfgKey; label: string; fallback: string }
  | { kind: 'wBoolean'; key: WidgetCfgKey; label: string; fallback?: boolean }
  | { kind: 'wSelect'; key: WidgetCfgKey; label: string; options: Array<{ value: string; label: string }> }
  | { kind: 'wFontFamilyToggle'; key: WidgetCfgKey; weightKey: WidgetCfgKey; styleKey: WidgetCfgKey; label: string; options: Array<{ value: string; label: string }> }
  | { kind: 'wTags'; key: 'items' | 'states' | 'dates' | 'calendarWeekLabels'; label: string; placeholder?: string }
  | { kind: 'wNumberList'; key: WidgetCfgKey; label: string; placeholder?: string }
  | { kind: 'wBooleanList'; key: WidgetCfgKey; label: string; placeholder?: string }
  | { kind: 'wColorList'; key: WidgetCfgKey; label: string; placeholder?: string }
  | { kind: 'wImageList'; key: 'frameImages'; label: string }
  | { kind: 'wNodeSelect'; key: 'animTargetNodeId'; label: string }
  | { kind: 'wVideoChannels'; key: 'videoChannels'; label: string }
  | { kind: 'wVideoUrlList'; key: 'videosURL'; label: string }
  | { kind: 'wVideoDeviceList'; key: 'videosId'; label: string }
  | { kind: 'wSceneSelect'; key: 'embedSceneId'; label: string }
  | { kind: 'wKeyValue'; key: 'iframeAttrs'; label: string; tooltip?: string }
  | { kind: 'wCode'; key: WidgetCfgKey | 'mediaUrl' | 'areaSelectEventHandler' | 'vBoxEventHandler' | 'hBoxEventHandler' | 'collapseEventHandler' | 'tabBoxEventHandler' | 'flowBoxEventHandler'; label: string; placeholder?: string }
  | { kind: 'vBoxSpacing'; key: 'layoutMargin' | 'padding'; label: string; itemLabels: [string, string, string, string]; min?: number; max?: number; step?: number }
  | { kind: 'vBoxAutoScroll'; key: 'autoScrollStyle'; label: string }
  | { kind: 'flowSpacing'; key: 'layoutPadding' | 'padding'; label: string }
  | { kind: 'flowTrackStyle'; key: 'trackStyle'; label: string }
  | { kind: 'collapseSpacing'; key: 'nestedPanelPadding' | 'palettePadding'; label: string }

export type FieldSpec = FieldSpecUnion & { visibleWhen?: (node: Node2D) => boolean }

export interface ComponentStyleSection {
  id: string
  title: string
  badge?: string
  fields: FieldSpec[]
}

/** 2D 组件 6 大标准分类目录 */
export type WidgetCategory = 'basic' | 'function' | 'data' | 'animation' | 'chart' | 'form'

export type WidgetDataEditorKind =
  | 'scalar'
  | 'range-scalar'
  | 'category-series'
  | 'pie'
  | 'tree-map'
  | 'sunburst'
  | 'circle-pack'
  | 'rank-snapshots'
  | 'sankey'
  | 'radar'
  | 'word-cloud'
  | 'funnel'
  | 'chord'
  | 'tree'
  | 'scatter'
  | 'ohlc'
  | 'boxplot'
  | 'map'
  | 'options-list'
  | 'button-group-list'
  | 'select-options'
  | 'items-list'
  | 'side-menu-tree'
  | 'top-menu-tree'
  | 'category-nav-tree'
  | 'collapse-model'
  | 'table-columns'
  | 'pipeline'
  | 'calendar-dates'
  | 'timeline-items'
  | 'generic'
  | 'none'

export interface WidgetCategoryMeta {
  key: WidgetCategory
  label: string
  shortLabel: string
  inIconDesigner: boolean
}

export const WIDGET_CATEGORY_META: WidgetCategoryMeta[] = [
  { key: 'basic', label: '基本组件', shortLabel: '基本', inIconDesigner: true },
  { key: 'function', label: '功能组件', shortLabel: '功能', inIconDesigner: true },
  { key: 'data', label: '数据组件', shortLabel: '数据', inIconDesigner: true },
  { key: 'animation', label: '动画组件', shortLabel: '动画', inIconDesigner: true },
  { key: 'chart', label: '图表组件', shortLabel: '图表', inIconDesigner: true },
  { key: 'form', label: '表单组件', shortLabel: '表单', inIconDesigner: true },
]

/** 画布渲染上下文：由 Viewport2D 注入给每个独立组件的 renderCanvas */
export interface WidgetCanvasContext {
  node: Node2D
  w: number
  h: number
  dashOffset: number
  /** CDP dash.flow 公共 tick（每 50ms 步进 3） */
  dashFlowOffset?: number
  isGray: boolean
  mode: 'edit' | 'preview'
  effectiveFill: string
  effectiveStroke: string
  effectiveStrokeWidth: number
  effectiveTextColor: string
  dashArray: number[] | undefined
  perfectDraw: boolean
  shapeShadowProps: Record<string, unknown>
  strokeProps: Record<string, unknown>
  dash3dProps: Record<string, unknown> | null
  /** 基础图形 CDP「虚线」主图层 */
  shapeDashProps?: Record<string, unknown> | null
  /** 基础图形 CDP「图案叠加」填充图层 */
  shapePatternProps?: Record<string, unknown> | null
  commonProps: Record<string, unknown>
  /** 当前节点是否处于选中态，供自绘组件显示选中反馈 */
  selected?: boolean
  onToggleSwitch: () => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
  applyCursor: (e: Konva.KonvaEventObject<MouseEvent>, entering: boolean) => void
  onSelect: (multi: boolean) => void
  registerRef: (id: string, ref: Konva.Node | null) => void
  baseScaleX: number
  baseScaleY: number
  /** 当前画布缩放比例（用于绝对宽度等按屏幕像素计算的属性） */
  canvasScale?: number
  /** 更新节点属性（交互组件写入 widgetConfig / selectedOption / points 等） */
  updateNode?: (patch: Partial<Node2D>) => void
  /** 渲染内阴影叠加层（与 Viewport2D 共用） */
  renderInsetShadow: (cornerRadius?: number) => ReactNode
}

/** 单个 2D 组件的统一自描述定义（素材面板 + 画布渲染 + 属性/数据配置，一组件一文件） */
export interface WidgetDefinition {
  type: Node2DType
  label: string
  category: WidgetCategory
  /** 是否同时出现在资源库图标/面板设计器中 */
  inIconDesigner?: boolean
  /** 是否已完成调试验收；设为 false 时在素材面板卡片右上角显示「待调」标记 */
  verified?: boolean
  /** 交互式画布绘制模式：点击素材后进入画布逐点绘制（polyline=折线如母线/跨越线，polygon=闭合区域如热力图/热区） */
  interactiveDraw?: 'polyline' | 'polygon' | 'edge' | 'bus'
  /** 拖入或点击添加到画布时的默认尺寸 */
  defaultSize: { width: number; height: number }
  /** 数据页签编辑器模式 */
  dataEditorKind?: WidgetDataEditorKind
  /** 素材面板缩略图 SVG */
  renderGlyph: (className?: string) => ReactNode
  /** 可选：Konva 画布渲染函数（存在时由 Viewport2D 直接调用） */
  renderCanvas?: (ctx: WidgetCanvasContext) => ReactNode | null
  /** 可选：该组件专属属性栏分区（省略则复用共享属性表） */
  getInspectorSections?: (node: Node2D, locale?: string) => ComponentStyleSection[] | null
}
