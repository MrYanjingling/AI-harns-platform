import * as echarts from 'echarts'
import { resolveLineChartConfig } from './lineChartStyle'
import { registerVisualMap } from './visualMap'
import Konva from 'konva'
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import {
  Arc,
  Arrow,
  Circle,
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Path,
  Rect,
  RegularPolygon,
  Shape,
  Stage,
  Star,
  Text,
  Transformer,
} from 'react-konva'

import {
  DEFAULT_CANVAS2D_CONFIG,
  resolveResourceStateValue,
  type Canvas2DSceneEventKey,
  type Canvas2DConfig,
  type CustomProperty,
  type CustomSymbolSpec,
  type IconCanvasSpec,
  type Node2D,
  type Node2DType,
  type NodeAnimation,
  type NodeEventTrigger,
  type ResourceAsset,
  type SceneDocument,
  type SceneLayer,
} from '@twin-studio/schema'

import { resolveNodes2DBindings } from './binding-eval'
import { applyCanvas2DNodeDefaults } from './componentStyleTheme'
import {
  applyBlendTintToNode2D,
  applyNode2DColorEffects,
  buildResourceCacheKey,
  parseColorRgba,
  pickEdgeAttachPoint,
  resolveCanvasNodeInteractive,
  resolveIconCanvasFit,
} from './iconCanvasRuntime'
import { buildEChartsOption } from './charts2d'
import {
  applyResolvedAnimationsToNode2D,
  getResourceInstanceEffectiveProperties,
  hasAnyRunningNode2DAnimations,
  resolveActiveNode2DAnimations,
  type PreviewingNodeAnimation,
  type RuntimeNodeAnimPlayState,
} from './node2d-animations'
import { GradientColorPicker } from './GradientColorPicker'
import { getCachedHtmlImage, renderExtendedWidget2D } from './ExtendedWidgets2D'
import { SearchBoxPreview } from './SearchBoxPreview'
import { AreaSelectPreview } from './AreaSelectPreview'
import { ButtonPreview } from './ButtonPreview'
import { resolveButtonVisual } from './buttonStyle'
import { parsePaint } from './GradientColorPicker'
import { paintToKonvaProps, patternOverlayProps } from './widgets/basic/paint'
import { drawNodeClipPath } from './widgets/basic/clipPath'
import { CollapsePanelPreview } from './CollapsePanelPreview'
import { Audio2DPreview } from './Audio2DPreview'
import { Video2DPreview } from './Video2DPreview'
import { VideoWall2DPreview } from './VideoWall2DPreview'
import { Input2DPreview } from './Input2DPreview'
import { MultiSelect2DPreview } from './MultiSelect2DPreview'
import { TemplateSelect2DPreview } from './TemplateSelect2DPreview'
import { Select2DPreview } from './Select2DPreview'
import { Textarea2DPreview } from './Textarea2DPreview'
import { AreaChart2DPreview } from './AreaChart2DPreview'
import { BarChart2DPreview } from './BarChart2DPreview'
import { HBarChart2DPreview } from './HBarChart2DPreview'
import { CandlestickChart2DPreview } from './CandlestickChart2DPreview'
import { BoxplotChart2DPreview } from './BoxplotChart2DPreview'
import { ButterflyChart2DPreview } from './ButterflyChart2DPreview'
import { RankChart2DPreview } from './RankChart2DPreview'
import { SankeyChart2DPreview } from './SankeyChart2DPreview'
import { AxisChart2DPreview } from './AxisChart2DPreview'
import { WordCloud2DPreview } from './WordCloud2DPreview'
import { Funnel2DPreview } from './Funnel2DPreview'
import { Chord2DPreview } from './Chord2DPreview'
import { ArcRangeSlider2DPreview, ArcSlider2DPreview } from './ArcSlider2DPreview'
import { CheckboxButton2DPreview } from './CheckboxButton2DPreview'
import { ColorPicker2DPreview } from './ColorPicker2DPreview'
import { DatePicker2DPreview } from './DatePicker2DPreview'
import { FormBox2DPreview } from './FormBox2DPreview'
import { FormInput2DPreview } from './FormInput2DPreview'
import { Gauge2DPreview } from './Gauge2DPreview'
import { IconGroup2DPreview } from './IconGroup2DPreview'
import { LineChart2DPreview } from './LineChart2DPreview'
import { List2DPreview } from './List2DPreview'
import { Pagination2DPreview } from './Pagination2DPreview'
import { Pie2DPreview } from './Pie2DPreview'
import { Pie3DPreview } from './Pie3DPreview'
import { Progress2DPreview } from './Progress2DPreview'
import { Radar2DPreview } from './Radar2DPreview'
import { MultiSlider2DPreview, RangeSlider2DPreview } from './RangeSlider2DPreview'
import { Ring2DPreview } from './Ring2DPreview'
import { RosePreview } from './RosePreview'
import { Slider2DPreview } from './Slider2DPreview'
import { Table2DPreview } from './Table2DPreview'
import { TidyTree2DPreview } from './TidyTree2DPreview'
import { Tree2DPreview } from './Tree2DPreview'
import { TreeMapPreview } from './TreeMapPreview'
import { DotChart2DPreview } from './DotChart2DPreview'
import { BubbleChart2DPreview } from './BubbleChart2DPreview'
import { Sunburst2DPreview } from './Sunburst2DPreview'
import { CirclePack2DPreview } from './CirclePack2DPreview'
import { TreeTable2DPreview } from './TreeTable2DPreview'

import { resolveSwitchVisual } from './switchStyle'
import { drawPie3DCanvas } from './pie3d-canvas'
import { VECTOR_ICON_CATALOG } from './vector-icons'
import { FlopCanvas } from './widgets/function/flop'
import { renderWidgetCanvas } from './widgets/registry'
import { resolveBorderDash } from './widgets/helpers'
import { resolveLegendData, type LegendDataNode } from './legendData'

const LIVE_HTML_PREVIEW_TYPES = new Set([
  'collapse-panel',
  'input',
  'input-number',
  'input-password',
  'textarea',
  'search-box',
  'area-select',
  'switch-group',
  'checkbox-group',
  'radio-group',
  'select',
  'multi-select',
  'tpl-select',
  'tpl-multi-select',
  'date-picker',
  'color-picker',
  'switch',
  'toggle-button',
  'button',
  'roam-panel',
  'slider',
  'iframe2d',
  'html-box',
  'video2d',
  'video-wall2d',
  'audio2d',
])

const CUSTOM_LIVE_PREVIEW_TYPES = new Set<string>([
  'chart-area', 'chart-stacked-area', 'chart-bar', 'chart-stacked-column', 'chart-histogram', 'chart-candlestick', 'chart-hbar', 'chart-stacked-hbar', 'chart-percent-hbar', 'chart-line', 'chart-dot', 'chart-bubble', 'chart-pie', 'chart-pie3d', 'chart-ring', 'chart-rose', 'chart-radar', 'chart-tree', 'chart-treemap', 'chart-sunburst', 'chart-circle-pack', 'chart-butterfly', 'chart-rank', 'chart-sankey', 'chart-axis', 'chart-wordcloud', 'chart-funnel', 'chart-chord',
  'arc-slider', 'arc-range-slider', 'range-slider', 'multi-slider', 'slider',
  'checkbox-button', 'color-picker', 'date-picker', 'form-box', 'form-input', 'gauge', 'icon-group',
  'data-list', 'data-tree', 'table', 'tree-table', 'pagination', 'progress',
])

const EDIT_SLIDER_LIVE_TYPES = new Set<string>(['slider', 'range-slider', 'multi-slider', 'arc-slider', 'arc-range-slider'])
const CANVAS_CLICK_DELAY_MS = 300

function renderCustomLivePreview(
  node: Node2D,
  scale: number,
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void,
  onNodeEvent?: (id: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void,
) {
  const onEvent = (trigger: any, eventData?: Record<string, unknown>) => onNodeEvent?.(node.id, trigger, eventData)
  switch (node.type) {
    case 'chart-area':
    case 'chart-stacked-area': return <AreaChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-bar':
    case 'chart-stacked-column':
    case 'chart-histogram': return <BarChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-candlestick': return <CandlestickChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-boxplot': return <BoxplotChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-hbar':
    case 'chart-stacked-hbar':
    case 'chart-percent-hbar': return <HBarChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-line': return <LineChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-dot': return <DotChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-bubble': return <BubbleChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-pie': return <Pie2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-pie3d': return <Pie3DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-ring': return <Ring2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-rose': return <RosePreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-radar': return <Radar2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-tree': return <TidyTree2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-treemap': return <TreeMapPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-sunburst': return <Sunburst2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-circle-pack': return <CirclePack2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-butterfly': return <ButterflyChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-rank': return <RankChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-sankey': return <SankeyChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-axis': return <AxisChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-wordcloud': return <WordCloud2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-funnel': return <Funnel2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'chart-chord': return <Chord2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'arc-slider': return <ArcSlider2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent as any} />
    case 'arc-range-slider': return <ArcRangeSlider2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent as any} />
    case 'range-slider': return <RangeSlider2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent as any} />
    case 'multi-slider': return <MultiSlider2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent as any} />
    case 'slider': return <Slider2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'checkbox-button': return <CheckboxButton2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'color-picker': return <ColorPicker2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'date-picker': return <DatePicker2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'form-box': return <FormBox2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'form-input': return <FormInput2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'gauge': return <Gauge2DPreview node={node} scale={scale} />
    case 'icon-group': return <IconGroup2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'data-list': return <List2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'data-tree': return <Tree2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'table': return <Table2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'tree-table': return <TreeTable2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'pagination': return <Pagination2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
    case 'progress': return <Progress2DPreview node={node} scale={scale} />
    default: return null
  }
}

function parseInlineStyleAttribute(raw: string): React.CSSProperties {
  const out: Record<string, string> = {}
  for (const part of raw.split(';')) {
    const idx = part.indexOf(':')
    if (idx <= 0) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (!key || !value) continue
    if (key.startsWith('--')) out[key] = value
    else out[key.replace(/-([a-z])/g, (_m, ch: string) => ch.toUpperCase())] = value
  }
  return out as React.CSSProperties
}

function isLiveHtmlPreviewNode(node: Node2D): boolean {
  return (
    LIVE_HTML_PREVIEW_TYPES.has(node.type) ||
    CUSTOM_LIVE_PREVIEW_TYPES.has(node.type) ||
    (node.type === 'anim-gif' && Boolean(node.imageUrl || node.mediaUrl)) ||
    (node.type === 'anim-marquee' && Boolean(node.widgetConfig?.toolTipEnabled))
  )
}

export type Align2DType =
  | 'left'
  | 'center'
  | 'right'
  | 'top'
  | 'middle'
  | 'bottom'
  | 'distributeH'
  | 'distributeV'

export interface RuntimePanel2DState {
  id: string
  panelAssetId?: string
  managedNodeId?: string
  nodeOriginalRect?: { x: number; y: number; visible: boolean }
  title: string
  location: 'top' | 'bottom' | 'left' | 'right' | 'follow-cursor'
  autoClose: boolean
  sourceNodeId?: string
  worldX: number
  worldY: number
  width: number
  height: number
  clientX?: number
  clientY?: number
  injectedData: Record<string, unknown>
}

export type Layout2DType = 'grid' | 'circle' | 'force'

export interface ViewportCaptureOptions {
  width?: number
  height?: number
}

export type ViewportCaptureFn = (options?: ViewportCaptureOptions) => string

export interface Viewport2DProps {
  nodes: Node2D[]
  selectedId: string | null
  selectedIds?: string[]
  layers?: SceneLayer[]
  customSymbols?: CustomSymbolSpec[]
  /** 资源库资产列表（用于渲染 type === 'resource-instance' 的整体图标/面板实例） */
  resourceAssets?: ResourceAsset[]
  /** 自定义画布背景色（图标设计器使用） */
  backgroundColor?: string
  maskText?: boolean
  aloneShowIds?: string[] | null
  /** 是否显示网格（默认 true） */
  gridVisible?: boolean
  /** 网格步长（默认 28） */
  gridSize?: number
  /** 图标画布完整配置（基础、网格、指导线） */
  iconCanvas?: IconCanvasSpec
  /** 更新图标画布配置（来自图标编辑器，如标尺拖出指导线） */
  onUpdateIconCanvas?: (patch: Partial<IconCanvasSpec>) => void
  /** 2D 场景/数据大屏画布完整配置（背景模式、全屏自适应、交互开关、流动等） */
  canvas2d?: Partial<Canvas2DConfig>
  /** 可嵌入的其它场景文档（嵌入视图组件按 id 解析） */
  embeddedScenes?: Record<string, SceneDocument>
  /** 图标画布逻辑尺寸（宽 × 高） */
  artboardSize?: { width: number; height: number }
  /** 当前预览状态（非空时仅显示未绑定状态或匹配该状态的图元） */
  activeState?: string | null
  /** 当前激活播放的 2D 图标动画列表 */
  activeAnimations?: NodeAnimation[]
  /** 编辑态在右侧「动画」面板点击单条预览的节点动画 */
  previewingNodeAnim?: PreviewingNodeAnimation | null
  /** 预览运行态由「动画控制」动作或脚本动态控制的节点动画播放状态 */
  runtimeNodeAnims?: Record<string, RuntimeNodeAnimPlayState>
  /** 当前场景/图标的自定义属性列表（用于实时求值节点属性绑定） */
  sceneProperties?: CustomProperty[]
  /** 预览态数据集执行结果（datasetId -> test/stream 返回的 data） */
  datasetData?: Record<string, unknown>
  /** 预览态反控交互下发期间的节点乐观覆盖值（收到网关回执/新数据或失败回滚时自动清除） */
  optimisticNodePatches?: Record<string, Partial<Node2D>>
  /** 预览态由「面板控制 (showPanel2d)」打开的环绕悬浮 2D 信息面板列表 */
  runtimePanels?: RuntimePanel2DState[]
  /** 关闭指定（或自动关闭标记的）悬浮 2D 信息面板 */
  onCloseRuntimePanel?: (panelId?: string, autoCloseOnly?: boolean) => void
  /** 界面主题（用于浅色/深色模式下自动适配画布与网格配色） */
  theme?: 'light' | 'dark'
  mode: 'edit' | 'preview'
  onSelect: (id: string | null, multi?: boolean) => void
  onSelectMany?: (ids: string[]) => void
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onAlign?: (type: Align2DType) => void
  onAutoLayout?: (type: Layout2DType) => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
  onCanvasEvent?: (eventKey: Canvas2DSceneEventKey, eventData?: Record<string, unknown>) => void
  onNodeContextMenu?: (nodeId: string, clientX: number, clientY: number) => void
  onCanvasContextMenu?: (clientX: number, clientY: number, canvasPos: { x: number; y: number }) => void
  /** 从素材面板拖拽资产放置到 2D 画布时的回调（坐标已换算为画布世界坐标） */
  onDropAsset?: (payload: string, canvasPos: { x: number; y: number }) => void
  /** 注册 2D 画布缩略图 PNG 导出函数（供保存图标/截图使用） */
  onCaptureReady?: (capture: ViewportCaptureFn) => void
  /** 当前处于交互式逐点绘制的 2D 组件类型（如母线 bus-line / 跨越线 cross-line） */
  drawing2DType?: Node2D['type'] | null
  /** 完成交互式逐点绘制回调（返回世界坐标折点数组） */
  onFinishDraw2D?: (type: Node2D['type'], points: Array<[number, number]>) => void
  /** 取消交互式绘制回调 */
  onCancelDraw2D?: () => void
  /** 连线组件绘制完成：从源组件端点到目标组件端点 */
  onCreateEdge2D?: (connection: {
    type?: 'edge' | 'cross-line'
    sourceId: string
    targetId: string
    sourceAnchorX: number
    sourceAnchorY: number
    sourceOffsetX: number
    sourceOffsetY: number
    targetAnchorX: number
    targetAnchorY: number
    targetOffsetX: number
    targetOffsetY: number
  }) => void
}

type EdgeAttachSide = 'top' | 'right' | 'bottom' | 'left' | `attach-${number}`

interface EdgeAttachPoint {
  nodeId: string
  side: EdgeAttachSide
  anchorX: number
  anchorY: number
  x: number
  y: number
  attachStyle: IconCanvasSpec['attachStyle']
  bounds: { left: number; top: number; right: number; bottom: number }
}

function CachedResourceGroup({
  enabled,
  cacheKey,
  pixelRatio,
  children,
  ...groupProps
}: {
  enabled: boolean
  cacheKey: string
  pixelRatio: number
  children: ReactNode
} & Omit<ComponentProps<typeof Group>, 'children'>) {
  const groupRef = useRef<Konva.Group>(null)
  useEffect(() => {
    const group = groupRef.current
    if (!group) return
    try {
      if (!enabled) {
        group.clearCache()
        group.getLayer()?.batchDraw()
        return
      }
      group.clearCache()
      group.cache({ pixelRatio: Math.max(1, Math.min(2, pixelRatio)) })
      group.getLayer()?.batchDraw()
    } catch {
      try {
        group.clearCache()
      } catch {
      }
    }
  }, [enabled, cacheKey, pixelRatio])
  return (
    <Group ref={groupRef} {...groupProps}>
      {children}
    </Group>
  )
}

const EDGE_ATTACH_ANCHORS: Array<{ side: EdgeAttachSide; x: number; y: number }> = [
  { side: 'top', x: 0.5, y: 0 },
  { side: 'right', x: 1, y: 0.5 },
  { side: 'bottom', x: 0.5, y: 1 },
  { side: 'left', x: 0, y: 0.5 },
]

function getEdgeAttachWorldPoint(
  node: Node2D,
  anchorX: number,
  anchorY: number,
  offsetX = 0,
  offsetY = 0,
): { x: number; y: number } {
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const ox = node.anchorX !== undefined ? w * node.anchorX : 0
  const oy = node.anchorY !== undefined ? h * node.anchorY : 0
  const lx = (anchorX * w - ox + offsetX) * (node.scaleX ?? 1)
  const ly = (anchorY * h - oy + offsetY) * (node.scaleY ?? 1)
  const rad = ((node.rotation ?? 0) * Math.PI) / 180
  return {
    x: node.x + lx * Math.cos(rad) - ly * Math.sin(rad),
    y: node.y + lx * Math.sin(rad) + ly * Math.cos(rad),
  }
}

function resolveEdgeRenderNode(node: Node2D, allNodes: Node2D[]): Node2D {
  if ((node.type !== 'edge' && node.type !== 'cross-line') || !node.sourceId || !node.targetId) return node
  const src = allNodes.find((n) => n.id === node.sourceId)
  const dst = allNodes.find((n) => n.id === node.targetId)
  if (!src || !dst) return node
  const sourceAnchorX = node.edgeSourceAnchorX ?? 0
  const sourceAnchorY = node.edgeSourceAnchorY ?? 0.5
  const targetAnchorX = node.edgeTargetAnchorX ?? 1
  const targetAnchorY = node.edgeTargetAnchorY ?? 0.5
  const source = getEdgeAttachWorldPoint(
    src,
    sourceAnchorX,
    sourceAnchorY,
    node.edgeSourceOffsetX ?? 0,
    node.edgeSourceOffsetY ?? 0,
  )
  const target = getEdgeAttachWorldPoint(
    dst,
    targetAnchorX,
    targetAnchorY,
    node.edgeTargetOffsetX ?? 0,
    node.edgeTargetOffsetY ?? 0,
  )
  const minX = Math.min(source.x, target.x)
  const minY = Math.min(source.y, target.y)
  const width = Math.max(20, Math.abs(target.x - source.x))
  const height = Math.max(20, Math.abs(target.y - source.y))
  return {
    ...node,
    x: minX,
    y: minY,
    width,
    height,
    anchorX: 0,
    anchorY: 0,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    edgeSourceAnchorX: sourceAnchorX,
    edgeSourceAnchorY: sourceAnchorY,
    edgeSourceOffsetX: source.x - minX - sourceAnchorX * width,
    edgeSourceOffsetY: source.y - minY - sourceAnchorY * height,
    edgeTargetAnchorX: targetAnchorX,
    edgeTargetAnchorY: targetAnchorY,
    edgeTargetOffsetX: target.x - minX - targetAnchorX * width,
    edgeTargetOffsetY: target.y - minY - targetAnchorY * height,
  }
}

/** 将颜色值转换为灰度（支持 #rgb / #rrggbb / rgb() / rgba()） */
function toGrayColor(color: string | undefined, enabled: boolean): string | undefined {
  if (!color || !enabled) return color
  const trimmed = color.trim()
  if (trimmed === 'transparent' || trimmed === 'none') return trimmed
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1)
    let r = 0
    let g = 0
    let b = 0
    if (hex.length === 3) {
      r = parseInt(hex[0]! + hex[0]!, 16)
      g = parseInt(hex[1]! + hex[1]!, 16)
      b = parseInt(hex[2]! + hex[2]!, 16)
    } else if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16)
      g = parseInt(hex.slice(2, 4), 16)
      b = parseInt(hex.slice(4, 6), 16)
    } else {
      return color
    }
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return color
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
    return `rgb(${lum}, ${lum}, ${lum})`
  }
  const rgbaMatch = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i)
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1])
    const g = Number(rgbaMatch[2])
    const b = Number(rgbaMatch[3])
    const a = rgbaMatch[4]
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
    return a !== undefined ? `rgba(${lum}, ${lum}, ${lum}, ${a})` : `rgb(${lum}, ${lum}, ${lum})`
  }
  return color
}

/** CDP 基础图形组件：图形 / 虚线属性独立于管线、连线等节点的虚线语义 */
const CDP_BASIC_SHAPE_TYPES = new Set<Node2DType>([
  'rect',
  'round-rect',
  'circle',
  'ellipse',
  'star',
  'pentagram',
  'triangle',
  'right-triangle',
  'diamond',
  'parallelogram',
  'trapezoid',
  'pentagon',
  'hexagon',
  'polygon',
  'arc',
  'n-star',
])

function resolveShapeBorderDash(node: Node2D): number[] | undefined {
  if (node.borderDashPattern && node.borderDashPattern.length > 0) return node.borderDashPattern
  if (node.borderPattern === 'dotted') return [2, 3]
  if (node.borderPattern === 'dashed') return [8, 5]
  return undefined
}

function resolveDashArray(node: Node2D): number[] | undefined {
  const sw = Math.max(1, node.dashEnabled && node.dashWidth !== undefined ? node.dashWidth : node.strokeWidth)
  const dotted = [Math.max(1, Math.round(sw * 0.25)), Math.max(5, Math.round(sw * 2.1))]
  const dashed = [Math.max(8, Math.round(sw * 2.4)), Math.max(6, Math.round(sw * 1.8))]
  if (node.dashEnabled) {
    if (node.dashPattern === 'dotted') return dotted
    if (node.dashPattern === 'solid') return undefined
    return dashed
  }
  if (node.borderDashPattern && node.borderDashPattern.length > 0) return node.borderDashPattern
  if (node.borderPattern === 'dotted') return dotted
  if (node.borderPattern === 'dashed') return dashed
  return undefined
}

function buildShapeShadowProps(node: Node2D, isGray: boolean) {
  if (!node.shadowEnabled || node.shadowInset) {
    return { shadowEnabled: false }
  }
  return {
    shadowEnabled: true,
    shadowColor: toGrayColor(node.shadowColor ?? '#000000', isGray) ?? '#000000',
    shadowBlur: node.shadowBlur ?? 6,
    shadowOffsetX: node.shadowOffsetX ?? 3,
    shadowOffsetY: node.shadowOffsetY ?? 3,
  }
}

/** 内阴影叠加层：在图元边界内裁剪绘制向内投射的阴影 */
function InsetShadowOverlay({
  node,
  width,
  height,
  cornerRadius = 0,
  isGray,
}: {
  node: Node2D
  width: number
  height: number
  cornerRadius?: number
  isGray: boolean
}) {
  if (!node.shadowEnabled || !node.shadowInset) return null
  const blur = Math.max(0, node.shadowBlur ?? 6)
  const ox = node.shadowOffsetX ?? 3
  const oy = node.shadowOffsetY ?? 3
  const pad = Math.max(12, blur * 2 + Math.max(Math.abs(ox), Math.abs(oy)) + 8)
  const color = toGrayColor(node.shadowColor ?? '#000000', isGray) ?? '#000000'
  return (
    <Group clipX={0} clipY={0} clipWidth={width} clipHeight={height} listening={false}>
      <Rect
        x={-pad / 2}
        y={-pad / 2}
        width={width + pad}
        height={height + pad}
        cornerRadius={cornerRadius > 0 ? cornerRadius + pad / 2 : 0}
        fill="transparent"
        stroke={color}
        strokeWidth={pad}
        shadowEnabled
        shadowColor={color}
        shadowBlur={blur}
        shadowOffsetX={ox}
        shadowOffsetY={oy}
        listening={false}
      />
    </Group>
  )
}

const OVERLAY_FONT_STACKS: Record<string, string> = {
  'Microsoft YaHei':
    '"Microsoft YaHei", "微软雅黑", "PingFang SC", "Noto Sans SC", "Helvetica Neue", Arial, sans-serif',
  SimHei: '"SimHei", "黑体", "Heiti SC", "STHeiti", "PingFang SC", "Noto Sans SC", sans-serif',
  SimSun: '"SimSun", "宋体", "Songti SC", "STSong", "Noto Serif SC", serif',
  KaiTi: '"KaiTi", "楷体", "Kaiti SC", "STKaiti", "Noto Serif SC", serif',
  'PingFang SC': '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Helvetica Neue", Arial, sans-serif',
  'Noto Sans SC': '"Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif',
  Arial: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  'Times New Roman': '"Times New Roman", Times, Georgia, serif',
  'Courier New': '"Courier New", Courier, Menlo, monospace',
}

function resolveOverlayFontFamily(fontFamily?: string): string | undefined {
  if (!fontFamily) return undefined
  return OVERLAY_FONT_STACKS[fontFamily] ?? fontFamily
}

function overlayTextAttrs(text: string, fontSize: number) {
  const lines = text.split(/\r?\n/)
  const maxChars = Math.max(1, ...lines.map((l) => l.length))
  const width = Math.max(10, maxChars * fontSize * 0.65 + 10)
  const height = Math.max(fontSize * 1.35 + 4, lines.length * fontSize * 1.35 + 4)
  return { width, height }
}

function shadeHex(color: string, percent: number): string {
  let hex = color.trim()
  if (/^#[0-9a-fA-F]{3}$/.test(hex)) {
    hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return '#149482'
  const num = parseInt(hex.slice(1), 16)
  const target = percent < 0 ? 0 : 255
  const p = Math.min(1, Math.abs(percent))
  const r = Math.round((target - ((num >> 16) & 255)) * p + ((num >> 16) & 255))
  const g = Math.round((target - ((num >> 8) & 255)) * p + ((num >> 8) & 255))
  const b = Math.round((target - (num & 255)) * p + (num & 255))
  const toHex = (v: number) => v.toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function NodeCommonOverlay({ node }: { node: Node2D }) {
  const labelText = (node.labelText ?? '').trim()
  const noteText = (node.noteText ?? '').trim()
  if (!labelText && !noteText) return null
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const ox = node.anchorX !== undefined ? w * node.anchorX : 0
  const oy = node.anchorY !== undefined ? h * node.anchorY : 0

  const renderLabel = () => {
    if (!labelText) return null
    const fontSize = node.labelFontSize ?? node.fontSize ?? 14
    const color = node.labelColor ?? '#e2e8f0'
    const background = node.labelBackground
    const scale = node.labelScale ?? 1
    const position = node.labelPosition ?? 'bottom'
    const fontFamily = resolveOverlayFontFamily(node.labelFontFamily)
    const fontWeight = node.labelFontWeight ?? 'normal'
    const fontStyle = node.labelFontStyle ?? 'normal'
    const style = [fontStyle === 'italic' ? 'italic' : '', fontWeight === 'bold' ? 'bold' : '']
      .filter(Boolean)
      .join(' ')
    const { width: boxW, height: boxH } = overlayTextAttrs(labelText, fontSize)
    let boxX = (w - boxW) / 2
    let boxY = (h - boxH) / 2
    if (position === 'top') boxY = -boxH - 4
    else if (position === 'bottom') boxY = h
    else if (position === 'left') boxX = -boxW - 4
    else if (position === 'right') boxX = w + 4
    const offsetX = node.labelOffsetX ?? 0
    const offsetY = node.labelOffsetY ?? 2
    const rotation = node.labelRotation ?? 0
    const hasBackground = Boolean(background && background !== 'transparent' && background !== 'none')
    return (
      <Group
        x={boxX + boxW / 2 + offsetX}
        y={boxY + boxH / 2 + offsetY}
        rotation={rotation}
        scaleX={scale}
        scaleY={scale}
      >
        {hasBackground ? (
          <Rect
            x={-boxW / 2}
            y={-boxH / 2}
            width={boxW}
            height={boxH}
            fill={background}
            cornerRadius={2}
          />
        ) : null}
        <Text
          x={-boxW / 2}
          y={-boxH / 2}
          width={boxW}
          height={boxH}
          text={labelText}
          fill={color}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fontStyle={style || 'normal'}
          align="center"
          verticalAlign="middle"
          wrap="none"
        />
      </Group>
    )
  }

  const renderNote = () => {
    if (!noteText) return null
    const fontSize = node.noteFontSize ?? 12
    const color = node.noteColor ?? '#000000'
    const background = node.noteBackground || '#1ABC9C'
    const borderColor = shadeHex(background, -0.28)
    const scale = node.noteScale ?? 1
    const position = node.notePosition ?? 'topRight'
    const fontFamily = resolveOverlayFontFamily(node.noteFontFamily)
    const fontWeight = node.noteFontWeight ?? 'normal'
    const fontStyle = node.noteFontStyle ?? 'normal'
    const style = [fontStyle === 'italic' ? 'italic' : '', fontWeight === 'bold' ? 'bold' : '']
      .filter(Boolean)
      .join(' ')
    const attrs = overlayTextAttrs(noteText, fontSize)
    const boxW = Math.max(30, attrs.width + 6)
    const textH = attrs.height + 2
    const boxH = textH + 8
    let ax = w
    let ay = 0
    if (position === 'top') ax = w / 2
    else if (position === 'topLeft') ax = 0
    else if (position === 'right') {
      ax = w
      ay = h / 2
    } else if (position === 'center') {
      ax = w / 2
      ay = h / 2
    } else if (position === 'left') {
      ax = 0
      ay = h / 2
    } else if (position === 'bottomRight') {
      ax = w
      ay = h
    } else if (position === 'bottom') {
      ax = w / 2
      ay = h
    } else if (position === 'bottomLeft') {
      ax = 0
      ay = h
    }
    return (
      <Group x={ax - 3} y={ay + 3} scaleX={scale} scaleY={scale}>
        <Shape
          sceneFunc={(ctx, shape) => {
            const x0 = -boxW / 2
            const x1 = boxW / 2
            const y0 = -boxH
            const base = -8
            ctx.beginPath()
            ctx.moveTo(x0, y0)
            ctx.lineTo(x0, base)
            ctx.lineTo(0, base)
            ctx.lineTo(0, 0)
            ctx.lineTo(8, base)
            ctx.lineTo(x1, base)
            ctx.lineTo(x1, y0)
            ctx.closePath()
            ctx.fillStrokeShape(shape)
          }}
          fill={background}
          stroke={borderColor}
          strokeWidth={1}
          lineJoin="round"
          listening={false}
        />
        <Text
          x={-boxW / 2 + 5}
          y={-boxH + 2}
          width={boxW - 10}
          height={boxH - 8 - 2}
          text={noteText}
          fill={color}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fontStyle={style || 'normal'}
          align="left"
          verticalAlign="middle"
          lineHeight={1.25}
          wrap="word"
          listening={false}
        />
      </Group>
    )
  }

  return (
    <Group
      x={node.x}
      y={node.y}
      offsetX={ox}
      offsetY={oy}
      rotation={node.rotation}
      scaleX={node.scaleX ?? 1}
      scaleY={node.scaleY ?? 1}
      opacity={node.opacity}
      listening={false}
    >
      {renderLabel()}
      {renderNote()}
    </Group>
  )
}

function NodeSelectionOverlay({ node }: { node: Node2D }) {
  if (!node.selectType) return null
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const pad = node.selectPadding ?? 2
  const stroke = node.selectColor || '#38bdf8'
  const strokeWidth = node.selectWidth ?? 1
  if (strokeWidth <= 0 && node.selectType !== 'shadow') return null
  const ox = node.anchorX !== undefined ? w * node.anchorX : 0
  const oy = node.anchorY !== undefined ? h * node.anchorY : 0
  const selectionShadowColor =
    node.selectType === 'shadow' && node.selectKeepShadow ? node.shadowColor ?? stroke : stroke
  const selectionShadowBlur =
    node.selectType === 'shadow' && node.selectKeepShadow
      ? node.shadowBlur ?? 6
      : node.selectShadowBlur ?? 6
  const selectionShadowOffsetX =
    node.selectType === 'shadow' && node.selectKeepShadow
      ? node.shadowOffsetX ?? 3
      : node.selectShadowOffsetX ?? 3
  const selectionShadowOffsetY =
    node.selectType === 'shadow' && node.selectKeepShadow
      ? node.shadowOffsetY ?? 3
      : node.selectShadowOffsetY ?? 3
  return (
    <Group
      x={node.x}
      y={node.y}
      offsetX={ox}
      offsetY={oy}
      rotation={node.rotation}
      scaleX={node.scaleX ?? 1}
      scaleY={node.scaleY ?? 1}
      opacity={node.opacity}
      listening={false}
    >
      {node.selectType === 'circle' || node.selectType === 'oval' ? (
        <Ellipse
          x={w / 2}
          y={h / 2}
          radiusX={w / 2 + pad}
          radiusY={h / 2 + pad}
          stroke={stroke}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
      ) : (
        <Rect
          x={-pad}
          y={-pad}
          width={w + pad * 2}
          height={h + pad * 2}
          cornerRadius={node.selectType === 'roundRect' ? 8 : 0}
          stroke={stroke}
          strokeWidth={strokeWidth}
          fill="transparent"
          shadowEnabled={node.selectType === 'shadow'}
          shadowColor={selectionShadowColor}
          shadowBlur={selectionShadowBlur}
          shadowOffsetX={selectionShadowOffsetX}
          shadowOffsetY={selectionShadowOffsetY}
        />
      )}
    </Group>
  )
}

function NodeInsetShadowOverlay({ node }: { node: Node2D }) {
  if (!node.shadowEnabled || !node.shadowInset) return null
  const w = Math.max(1, node.width)
  const h = Math.max(1, node.height)
  const ox = node.anchorX !== undefined ? w * node.anchorX : 0
  const oy = node.anchorY !== undefined ? h * node.anchorY : 0
  const cornerRadius =
    node.type === 'circle' || node.type === 'ellipse'
      ? Math.min(w, h) / 2
      : node.type === 'round-rect'
        ? node.cornerRadius ?? 16
        : node.cornerRadius ?? 0
  return (
    <Group
      x={node.x}
      y={node.y}
      offsetX={ox}
      offsetY={oy}
      rotation={node.rotation}
      scaleX={node.scaleX ?? 1}
      scaleY={node.scaleY ?? 1}
      opacity={node.opacity}
      listening={false}
    >
      <InsetShadowOverlay
        node={node}
        width={w}
        height={h}
        cornerRadius={cornerRadius}
        isGray={Boolean(node.gray)}
      />
    </Group>
  )
}

function useAdjustedCanvas(
  img: HTMLImageElement | null,
  gray: boolean,
  tintRaw?: string,
): HTMLImageElement | HTMLCanvasElement | null {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)
  const tint = tintRaw && !/^(transparent|none|#fff|#ffffff|white)$/i.test(tintRaw.trim()) ? tintRaw.trim() : ''
  useEffect(() => {
    if (!img || (!gray && !tint)) {
      setCanvas(null)
      return
    }
    const iw = img.naturalWidth || img.width
    const ih = img.naturalHeight || img.height
    if (iw <= 0 || ih <= 0) {
      setCanvas(null)
      return
    }
    const off = document.createElement('canvas')
    off.width = iw
    off.height = ih
    const ctx = off.getContext('2d')
    if (!ctx) {
      setCanvas(null)
      return
    }
    ctx.drawImage(img, 0, 0, iw, ih)
    // CDP：2d.gray 优先于 body.color；灰化时不再叠加染色
    const tintRgba = gray ? null : parseColorRgba(tint)
    if (gray || tintRgba) {
      try {
        const pixels = ctx.getImageData(0, 0, iw, ih)
        const data = pixels.data
        const tr = tintRgba ? tintRgba.r : 1
        const tg = tintRgba ? tintRgba.g : 1
        const tb = tintRgba ? tintRgba.b : 1
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 0) continue
          let r = data[i]!
          let g = data[i + 1]!
          let b = data[i + 2]!
          if (gray) {
            const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
            r = lum
            g = lum
            b = lum
          }
          if (tintRgba) {
            r = Math.round(r * tr)
            g = Math.round(g * tg)
            b = Math.round(b * tb)
          }
          data[i] = r
          data[i + 1] = g
          data[i + 2] = b
        }
        ctx.putImageData(pixels, 0, 0)
      } catch {
        if (gray) {
          ctx.clearRect(0, 0, iw, ih)
          ctx.filter = 'grayscale(100%)'
          ctx.drawImage(img, 0, 0, iw, ih)
          ctx.filter = 'none'
        }
      }
    }
    setCanvas(off)
  }, [img, gray, tint])
  return (gray || tint) && canvas ? canvas : img
}

function useHtmlImage(src: string | undefined) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src) {
      setImg(null)
      return
    }
    let cancelled = false
    const image = new window.Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      if (!cancelled) setImg(image)
    }
    image.onerror = () => {
      if (!cancelled) setImg(null)
    }
    image.src = src
    return () => {
      cancelled = true
    }
  }, [src])
  return img
}

function EChartsKonvaNode({
  node,
  chartNode = node,
  width,
  height,
}: {
  node: Node2D
  chartNode?: Node2D
  width: number
  height: number
}) {
  const [rawImg, setRawImg] = useState<HTMLImageElement | null>(null)
  const isGray = Boolean(node.gray)
  const img = useAdjustedCanvas(rawImg, isGray, node.blendColor)
  const shadowProps = buildShapeShadowProps(node, isGray)
  const chartConfigKey = JSON.stringify(chartNode.chartConfig ?? {})
  const chartDataKey = JSON.stringify(chartNode.chartData ?? {})

  useEffect(() => {
    const div = document.createElement('div')
    div.style.width = `${width}px`
    div.style.height = `${height}px`
    const chart = echarts.init(div, undefined, { renderer: 'canvas', width, height })
    const option = buildEChartsOption(chartNode)

    chart.setOption(option)
    const dpr = typeof window !== 'undefined' ? Math.max(2, window.devicePixelRatio || 2) : 2
    const url = chart.getDataURL({ type: 'png', pixelRatio: dpr, backgroundColor: 'transparent' })
    chart.dispose()

    const image = new window.Image()
    image.onload = () => setRawImg(image)
    image.src = url
  }, [
    node.type,
    node.text,
    node.name,
    node.fill,
    node.stroke,
    node.textColor,
    node.chartShowLegend,
    node.chartShowGrid,
    node.chartSmooth,
    chartConfigKey,
    chartDataKey,
    width,
    height,
  ])

  const r = node.cornerRadius ?? 8
  const hasCardBg = Boolean(node.fill && node.fill !== 'transparent' && node.fill !== 'none')
  return (
    <>
      {hasCardBg ? (
        <Rect
          width={width}
          height={height}
          cornerRadius={r}
          fill={toGrayColor(node.fill, isGray)}
          stroke={toGrayColor('rgba(148,163,184,0.22)', isGray)}
          strokeWidth={1}
          {...shadowProps}
        />
      ) : (
        <Rect width={width} height={height} fill="transparent" />
      )}
      {img ? <KonvaImage image={img} width={width} height={height} cornerRadius={hasCardBg ? r : 0} /> : null}
      {hasCardBg ? <InsetShadowOverlay node={node} width={width} height={height} cornerRadius={r} isGray={isGray} /> : null}
    </>
  )
}

function IndustrialSymbolContent({ node, width, height }: { node: Node2D; width: number; height: number }) {
  const sym = node.symbolId ?? 'pump'
  const isGray = Boolean(node.gray)
  const shadowProps = buildShapeShadowProps(node, isGray)
  const strokeColor = toGrayColor(node.stroke, isGray) ?? '#38bdf8'
  const fillColor = toGrayColor(node.fill, isGray) ?? '#0f172a'
  const cx = width / 2
  const cy = height * 0.44
  const r = Math.min(width, height) * 0.28
  return (
    <>
      <Rect width={width} height={height} cornerRadius={10} fill={fillColor} stroke={toGrayColor('#334155', isGray)} strokeWidth={1.2} {...shadowProps} />
      {sym === 'pump' ? (
        <>
          <Circle x={cx} y={cy} radius={r} fill="#0f172a" stroke={strokeColor} strokeWidth={2.5} />
          <Line points={[cx - r * 0.6, cy - r * 0.5, cx + r * 0.7, cy, cx - r * 0.6, cy + r * 0.5]} closed fill={strokeColor} />
          <Rect x={cx - r * 0.8} y={cy + r * 0.85} width={r * 1.6} height={5} fill={strokeColor} cornerRadius={2} />
        </>
      ) : sym === 'valve' ? (
        <>
          <Line points={[cx - r, cy - r * 0.6, cx, cy, cx - r, cy + r * 0.6]} closed fill={strokeColor} opacity={0.85} />
          <Line points={[cx + r, cy - r * 0.6, cx, cy, cx + r, cy + r * 0.6]} closed fill={strokeColor} opacity={0.85} />
          <Line points={[cx, cy, cx, cy - r * 0.95]} stroke={strokeColor} strokeWidth={2.5} />
          <Line points={[cx - r * 0.6, cy - r * 0.95, cx + r * 0.6, cy - r * 0.95]} stroke={strokeColor} strokeWidth={3} />
        </>
      ) : sym === 'fan' ? (
        <>
          <Circle x={cx} y={cy} radius={r} stroke={strokeColor} strokeWidth={2} />
          {[0, 120, 240].map((deg) => (
            <Arc key={deg} x={cx} y={cy} innerRadius={3} outerRadius={r * 0.85} angle={55} rotation={deg} fill={strokeColor} opacity={0.85} />
          ))}
          <Circle x={cx} y={cy} radius={4} fill="#f8fafc" />
        </>
      ) : sym === 'motor' ? (
        <>
          <Rect x={cx - r} y={cy - r * 0.7} width={r * 2} height={r * 1.4} cornerRadius={6} fill="#0f172a" stroke={strokeColor} strokeWidth={2.2} />
          <Text x={cx - r} y={cy - 9} width={r * 2} align="center" text="M" fill={strokeColor} fontSize={18} fontStyle="bold" />
        </>
      ) : sym === 'tank' ? (
        <>
          <Rect x={cx - r * 0.75} y={cy - r * 0.9} width={r * 1.5} height={r * 1.8} cornerRadius={8} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Rect x={cx - r * 0.65} y={cy - r * 0.1} width={r * 1.3} height={r * 0.9} cornerRadius={4} fill={strokeColor} opacity={0.55} />
        </>
      ) : sym === 'transformer' ? (
        <>
          <Circle x={cx - r * 0.35} y={cy} radius={r * 0.6} stroke={strokeColor} strokeWidth={2.2} />
          <Circle x={cx + r * 0.35} y={cy} radius={r * 0.6} stroke={strokeColor} strokeWidth={2.2} />
        </>
      ) : sym === 'cooler' ? (
        <>
          <Line points={[cx - r * 0.85, cy + r * 0.8, cx - r * 0.55, cy - r * 0.8, cx + r * 0.55, cy - r * 0.8, cx + r * 0.85, cy + r * 0.8]} closed fill="#0f172a" stroke={strokeColor} strokeWidth={2.2} />
          <Line points={[cx - r * 0.45, cy - r * 0.35, cx + r * 0.45, cy - r * 0.35]} stroke={strokeColor} strokeWidth={2} />
        </>
      ) : sym === 'hvac' ? (
        <>
          <Rect x={cx - r} y={cy - r * 0.7} width={r * 2} height={r * 1.4} cornerRadius={4} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Line points={[cx - r * 0.65, cy - r * 0.25, cx + r * 0.65, cy - r * 0.25]} stroke={strokeColor} strokeWidth={2} />
          <Line points={[cx - r * 0.65, cy + r * 0.2, cx + r * 0.65, cy + r * 0.2]} stroke={strokeColor} strokeWidth={2} />
        </>
      ) : sym === 'cabinet' ? (
        <>
          <Rect x={cx - r * 0.65} y={cy - r * 0.95} width={r * 1.3} height={r * 1.9} cornerRadius={3} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Line points={[cx - r * 0.4, cy - r * 0.4, cx + r * 0.4, cy - r * 0.4]} stroke={strokeColor} strokeWidth={2} />
          <Circle x={cx + r * 0.3} y={cy + r * 0.3} radius={3.5} fill={toGrayColor('#22c55e', isGray)} />
        </>
      ) : sym === 'ups' ? (
        <>
          <Rect x={cx - r * 0.85} y={cy - r * 0.75} width={r * 1.7} height={r * 1.5} cornerRadius={5} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Line points={[cx + 3, cy - r * 0.45, cx - 6, cy + 2, cx + 2, cy + 2, cx - 4, cy + r * 0.45]} stroke={toGrayColor('#f59e0b', isGray)} strokeWidth={2.5} />
        </>
      ) : sym === 'pv' ? (
        <>
          <Line points={[cx - r, cy + r * 0.5, cx - r * 0.6, cy - r * 0.6, cx + r, cy - r * 0.6, cx + r * 0.6, cy + r * 0.5]} closed fill={toGrayColor('#1d4ed8', isGray)} stroke={strokeColor} strokeWidth={2} />
          <Line points={[cx - r * 0.8, cy - 2, cx + r * 0.8, cy - 2]} stroke={strokeColor} strokeWidth={1.2} />
        </>
      ) : sym === 'charger' ? (
        <>
          <Rect x={cx - r * 0.55} y={cy - r * 0.85} width={r * 1.1} height={r * 1.7} cornerRadius={4} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Rect x={cx - r * 0.35} y={cy - r * 0.55} width={r * 0.7} height={r * 0.45} fill={toGrayColor('#22c55e', isGray)} opacity={0.8} cornerRadius={2} />
        </>
      ) : sym === 'camera' ? (
        <>
          <Rect x={cx - r * 0.75} y={cy - r * 0.45} width={r * 1.2} height={r * 0.9} cornerRadius={4} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Line points={[cx + r * 0.45, cy - r * 0.25, cx + r * 0.95, cy - r * 0.5, cx + r * 0.95, cy + r * 0.5, cx + r * 0.45, cy + r * 0.25]} closed fill={strokeColor} />
        </>
      ) : sym === 'gate' ? (
        <>
          <Rect x={cx - r * 0.95} y={cy - r * 0.5} width={r * 0.5} height={r * 1.1} cornerRadius={3} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Rect x={cx + r * 0.45} y={cy - r * 0.5} width={r * 0.5} height={r * 1.1} cornerRadius={3} fill="#0f172a" stroke={strokeColor} strokeWidth={2} />
          <Line points={[cx - r * 0.45, cy, cx + r * 0.45, cy]} stroke={toGrayColor('#ef4444', isGray)} strokeWidth={3} dash={[6, 4]} />
        </>
      ) : sym === 'hydrant' ? (
        <>
          <Rect x={cx - r * 0.45} y={cy - r * 0.65} width={r * 0.9} height={r * 1.4} cornerRadius={5} fill={toGrayColor('#dc2626', isGray)} stroke={toGrayColor('#fca5a5', isGray)} strokeWidth={1.8} />
          <Circle x={cx} y={cy - r * 0.75} radius={r * 0.3} fill={toGrayColor('#ef4444', isGray)} />
        </>
      ) : (
        <>
          <RegularPolygon x={cx} y={cy} sides={6} radius={r} fill="#0f172a" stroke={strokeColor} strokeWidth={2.2} />
          <Circle x={cx} y={cy} radius={r * 0.35} fill={strokeColor} />
        </>
      )}
      <Text x={0} y={height - 20} width={width} align="center" text={node.text ?? node.name} fill="#cbd5e1" fontSize={11} />
      <InsetShadowOverlay node={node} width={width} height={height} cornerRadius={10} isGray={isGray} />
    </>
  )
}

function ImageNodeContent({ node, width, height }: { node: Node2D; width: number; height: number }) {
  const rawImg = useHtmlImage(node.imageUrl)
  const isGray = Boolean(node.gray)
  const img = useAdjustedCanvas(rawImg, isGray, node.blendColor)
  const stretch =
    node.stretch === 'uniform'
      ? 'uniform'
      : node.stretch === 'centerUniform'
        ? 'center'
        : node.stretch === 'fill'
          ? 'fill'
          : node.imageStretch ?? 'fill'
  const dash = resolveDashArray(node)
  const shadowProps = buildShapeShadowProps(node, isGray)
  const strokeColor = toGrayColor(node.dashEnabled ? node.dashColor || node.stroke : node.stroke, isGray)
  const strokeWidth = node.dashEnabled && node.dashWidth !== undefined ? node.dashWidth : node.strokeWidth
  const fillColor = toGrayColor(node.fill, isGray) ?? 'transparent'
  let draw = { x: 0, y: 0, width, height }
  if (rawImg && stretch !== 'fill') {
    const iw = rawImg.naturalWidth || rawImg.width || width
    const ih = rawImg.naturalHeight || rawImg.height || height
    if (stretch === 'uniform') {
      const ratio = Math.min(width / iw, height / ih)
      const dw = iw * ratio
      const dh = ih * ratio
      draw = { x: (width - dw) / 2, y: (height - dh) / 2, width: dw, height: dh }
    } else {
      draw = { x: (width - iw) / 2, y: (height - ih) / 2, width: iw, height: ih }
    }
  }
  return (
    <>
      <Rect
        width={width}
        height={height}
        cornerRadius={node.cornerRadius}
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        dash={dash}
        dashOffset={node.dashOffset}
        lineCap={node.capStyle ?? 'butt'}
        lineJoin={node.joinStyle ?? 'miter'}
        perfectDrawEnabled={node.pixelPerfect !== false}
        {...shadowProps}
      />
      {img ? (
        <Group clipX={0} clipY={0} clipWidth={width} clipHeight={height} listening={false}>
          <KonvaImage
            image={img}
            x={draw.x}
            y={draw.y}
            width={draw.width}
            height={draw.height}
            cornerRadius={node.cornerRadius}
            perfectDrawEnabled={node.pixelPerfect !== false}
          />
        </Group>
      ) : (
        <Text width={width} height={height} align="center" verticalAlign="middle" text="图片占位" fill="#64748b" fontSize={12} />
      )}
      <InsetShadowOverlay node={node} width={width} height={height} cornerRadius={node.cornerRadius} isGray={isGray} />
    </>
  )
}

function GridLayer({
  width,
  height,
  step = 28,
  thickEvery = 10,
  lightColor = '#162033',
  thickColor = '#28364f',
  angle = 90,
  rotation = 0,
}: {
  width: number
  height: number
  step?: number
  thickEvery?: number
  lightColor?: string
  thickColor?: string
  angle?: number
  rotation?: number
}) {
  const safeStep = Math.max(4, step)
  const safeThick = Math.max(1, Math.round(thickEvery))
  const safeAngle = Math.max(15, Math.min(165, angle))
  const extent = Math.max(width, height) + 800
  const start = -Math.ceil(extent / safeStep) * safeStep
  const end = Math.ceil(extent / safeStep) * safeStep
  const lines: React.ReactNode[] = []

  // 第一组平行线（默认垂直线，受 angle 倾斜）
  const rad = ((90 - safeAngle) * Math.PI) / 180
  const dx = Math.tan(rad) * (end - start)

  let idxX = 0
  for (let x = start; x <= end; x += safeStep) {
    const isThick = Math.round(x / safeStep) % safeThick === 0
    lines.push(
      <Line
        key={`vx-${idxX++}`}
        points={[x, start, x + dx, end]}
        stroke={isThick ? thickColor : lightColor}
        strokeWidth={isThick ? 1.5 : 1}
        listening={false}
      />,
    )
  }

  let idxY = 0
  for (let y = start; y <= end; y += safeStep) {
    const isThick = Math.round(y / safeStep) % safeThick === 0
    lines.push(
      <Line
        key={`hy-${idxY++}`}
        points={[start, y, end, y]}
        stroke={isThick ? thickColor : lightColor}
        strokeWidth={isThick ? 1.5 : 1}
        listening={false}
      />,
    )
  }

  return (
    <Group rotation={rotation} listening={false}>
      {lines}
    </Group>
  )
}

function GuidesLayer({
  xGuides,
  yGuides,
  color,
  extent,
  scale,
}: {
  xGuides: number[]
  yGuides: number[]
  color: string
  extent: number
  scale: number
}) {
  const invScale = 1 / Math.max(0.2, scale)
  return (
    <Group listening={false}>
      {xGuides.map((gx, i) => (
        <Group key={`gx-${i}-${gx}`} listening={false}>
          <Line
            points={[gx, -extent, gx, extent]}
            stroke={color}
            strokeWidth={invScale}
            dash={[6 * invScale, 4 * invScale]}
            listening={false}
          />
          <Text
            x={gx + 3 * invScale}
            y={4 * invScale}
            text={`X:${gx}`}
            fill={color}
            fontSize={10 * invScale}
            listening={false}
          />
        </Group>
      ))}
      {yGuides.map((gy, i) => (
        <Group key={`gy-${i}-${gy}`} listening={false}>
          <Line
            points={[-extent, gy, extent, gy]}
            stroke={color}
            strokeWidth={invScale}
            dash={[6 * invScale, 4 * invScale]}
            listening={false}
          />
          <Text
            x={4 * invScale}
            y={gy + 3 * invScale}
            text={`Y:${gy}`}
            fill={color}
            fontSize={10 * invScale}
            listening={false}
          />
        </Group>
      ))}
    </Group>
  )
}

const COUNT_EASINGS: Record<string, (x: number) => number> = {
  '': (x) => x,
  easeIn: (x) => x * x,
  easeOut: (x) => (2 - x) * x,
  easeBoth: (x) => {
    let e = x * 2
    return e < 1 ? 0.5 * e * e : 0.5 * (1 - --e * (e - 2))
  },
  easeInStrong: (x) => x * x * x * x,
  easeOutStrong: (x) => {
    let e = x
    return 1 - --e * e * e * e
  },
  easeBothStrong: (x) => {
    let e = x * 2
    return e < 1 ? 0.5 * e * e * e * e : 0.5 * (2 - (e -= 2) * e * e * e)
  },
  elasticIn: (x) => {
    if (x === 0 || x === 1) return x
    const e = x - 1
    return -Math.pow(2, 10 * e) * Math.sin((e - 0.075) * (2 * Math.PI) / 0.3)
  },
  elasticOut: (x) => {
    if (x === 0 || x === 1) return x
    return Math.pow(2, -10 * x) * Math.sin((x - 0.075) * (2 * Math.PI) / 0.3) + 1
  },
  elasticBoth: (x) => {
    if (x === 0 || x === 1) return x
    const p = 0.45 / (2 * Math.PI) * Math.asin(1)
    if (x < 0.5) {
      const e = 2 * x
      return -0.5 * Math.pow(2, 10 * (e - 1)) * Math.sin((e - 1 - p) * (2 * Math.PI) / 0.45)
    }
    const e = 1 - 2 * (x - 0.5)
    return 0.5 * Math.pow(2, -10 * (e - 1)) * Math.sin((e - 1 - p) * (2 * Math.PI) / 0.45) + 1
  },
  backIn: (x) => x * x * (2.70158 * x - 1.70158),
  backOut: (x) => --x * x * (2.70158 * x + 1.70158) + 1,
  backBoth: (x) => {
    let e = x * 2
    const s = 1.70158 * 1.525
    return e < 1 ? 0.5 * e * e * ((s + 1) * e - s) : 0.5 * ((e -= 2) * e * ((s + 1) * e + s) + 2)
  },
  bounceOut: (x) => {
    if (x < 1 / 2.75) return 7.5625 * x * x
    if (x < 2 / 2.75) return 7.5625 * (x -= 1.5 / 2.75) * x + 0.75
    if (x < 2.5 / 2.75) return 7.5625 * (x -= 2.25 / 2.75) * x + 0.9375
    return 7.5625 * (x -= 2.625 / 2.75) * x + 0.984375
  },
  bounceIn: (x) => 1 - (COUNT_EASINGS.bounceOut ?? ((y: number) => y))(1 - x),
  bounceBoth: (x) =>
    x < 0.5
      ? 0.5 * (COUNT_EASINGS.bounceIn ?? ((y: number) => y))(2 * x)
      : 0.5 * (COUNT_EASINGS.bounceOut ?? ((y: number) => y))(2 * x - 1) + 0.5,
}

function getCountTransition(wc: NonNullable<Node2D['widgetConfig']>) {
  const enabled = wc.countTransitionEnabled !== false
  const duration = Math.max(0, Math.min(60000, wc.countTransitionDuration ?? 500))
  const frames = Math.max(0, Math.min(60000, wc.countTransitionFrames ?? 0))
  const ms = enabled ? (frames > 0 ? frames * 16 : duration > 0 ? duration : 500) : 0
  const easing: (x: number) => number =
    COUNT_EASINGS[wc.countTransitionEasing ?? 'easeOut'] ??
    COUNT_EASINGS.easeOut ??
    ((x: number) => x)
  return { ms, easing }
}

function formatCountValue(value: number, wc: NonNullable<Node2D['widgetConfig']>): string {
  const numeric = Number.isFinite(Number(value)) ? Number(value) : 0
  if (numeric === 0 && wc.zeroText) return wc.zeroText
  const decimalRaw = wc.decimal ?? wc.decimals
  const decimal =
    typeof decimalRaw === 'number' && Number.isFinite(decimalRaw)
      ? Math.max(0, Math.min(20, Math.floor(decimalRaw)))
      : null
  let fixed = decimal !== null ? numeric.toFixed(decimal) : String(numeric)
  const negative = fixed.startsWith('-')
  if (negative) fixed = fixed.slice(1)
  const [rawInt = '0', frac] = fixed.split('.')
  const minInt = Math.max(0, Math.min(32, Math.round(wc.minIntBit ?? 0)))
  const paddedInt = rawInt.length < minInt ? `${'0'.repeat(minInt - rawInt.length)}${rawInt}` : rawInt
  const separatorVisible = (wc.separatorVisible ?? wc.useThousandSep) !== false
  const separator = wc.separator ?? wc.separatorChar ?? ','
  const gap = Math.max(0, Math.min(64, Math.round(wc.separatorGap ?? 0)))
  let intText = paddedInt
  if (separatorVisible && separator && gap > 0) {
    let out = ''
    for (let i = 0; i < paddedInt.length; i++) {
      if (i > 0 && (paddedInt.length - i) % gap === 0) out += separator
      out += paddedInt[i]
    }
    intText = out
  }
  return `${negative ? '-' : ''}${intText}${frac !== undefined ? `.${frac}` : ''}`
}

function CountCardContent({
  node,
  w,
  h,
  effectiveTextColor,
}: {
  node: Node2D
  w: number
  h: number
  effectiveTextColor: string
}) {
  const wc = node.widgetConfig ?? {}
  const target = Number.isFinite(Number(node.value)) ? Number(node.value) : 0
  const modeRaw = wc.countMode
  const mode: 'counting' | 'odometer' | 'direct' =
    typeof modeRaw === 'boolean' ? (modeRaw ? 'counting' : 'odometer') : modeRaw === 'scroll' ? 'counting' : 'direct'
  const transition = getCountTransition(wc)
  const formatKey = [
    target,
    wc.decimal ?? wc.decimals ?? 'auto',
    wc.minIntBit ?? 0,
    wc.zeroText ?? '',
    (wc.separatorVisible ?? wc.useThousandSep) !== false ? '1' : '0',
    wc.separatorGap ?? 0,
    wc.separator ?? wc.separatorChar ?? ',',
  ].join('|')
  const targetText = formatCountValue(target, wc)
  const [displayValue, setDisplayValue] = useState(target)
  const [odometer, setOdometer] = useState<{ from: string; to: string; progress: number } | null>(null)
  const displayValueRef = useRef(target)
  const prevTextRef = useRef(targetText)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (mode === 'direct' || transition.ms <= 0) {
      displayValueRef.current = target
      setDisplayValue(target)
      setOdometer(null)
      prevTextRef.current = targetText
      return
    }
    if (mode === 'counting') {
      setOdometer(null)
      const from = displayValueRef.current
      prevTextRef.current = targetText
      if (from === target) {
        setDisplayValue(target)
        return
      }
      const start = performance.now()
      const step = (now: number) => {
        const raw = Math.min(1, (now - start) / transition.ms)
        const t = transition.easing(raw)
        const next = from + (target - from) * t
        displayValueRef.current = next
        setDisplayValue(next)
        if (raw < 1) {
          rafRef.current = requestAnimationFrame(step)
        } else {
          displayValueRef.current = target
          setDisplayValue(target)
          rafRef.current = null
        }
      }
      rafRef.current = requestAnimationFrame(step)
      return
    }
    displayValueRef.current = target
    setDisplayValue(target)
    const from = prevTextRef.current
    prevTextRef.current = targetText
    if (from === targetText) {
      setOdometer(null)
      return
    }
    const start = performance.now()
    const step = (now: number) => {
      const raw = Math.min(1, (now - start) / transition.ms)
      setOdometer({ from, to: targetText, progress: transition.easing(raw) })
      if (raw < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        setOdometer(null)
        rafRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }, [formatKey, mode, transition.ms, wc.countTransitionEasing, target, targetText])

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const fontSize = Math.max(8, node.fontSize ?? 14)
  const fontWeight = node.fontWeight === 'bold' ? 'bold' : 'normal'
  const fontStyle = node.fontStyle === 'italic' ? 'italic' : 'normal'
  const fontFamily = node.fontFamily || 'Arial'
  const konvaFontStyle = [fontStyle === 'italic' ? 'italic' : '', fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'
  const labelColor = effectiveTextColor || node.textColor || '#63a4ff'
  const charW = Math.max(1, wc.countLabelWidth && wc.countLabelWidth > 0 ? wc.countLabelWidth : fontSize * 0.62)
  const lineH = Math.max(1, wc.countLabelLineHeight && wc.countLabelLineHeight > 0 ? wc.countLabelLineHeight : fontSize * 1.2)
  const labelAlign = node.textAlign ?? 'right'
  const labelVAlign = wc.vAlign ?? node.verticalAlign ?? 'middle'
  const displayLabel = mode === 'counting' ? formatCountValue(displayValue, wc) : targetText
  const animating = mode === 'odometer' && odometer && odometer.progress < 1 ? odometer : null
  const cellCount = animating ? Math.max(animating.from.length, animating.to.length, 1) : Math.max(displayLabel.length, 1)
  const blockW = charW * cellCount
  const unitStr = node.unit ?? wc.suffixText ?? ''
  const unitFontSize = Math.max(6, wc.unitFontSize ?? fontSize)
  const unitFontFamily = wc.unitFontFamily || fontFamily
  const unitFontWeight = wc.unitFontWeight ?? fontWeight
  const unitFontStyle = wc.unitFontStyle ?? fontStyle
  const unitKonvaFontStyle = [unitFontStyle === 'italic' ? 'italic' : '', unitFontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'
  const unitColor = wc.unitColor || labelColor
  const unitW = unitStr ? (wc.unitLabelWidth && wc.unitLabelWidth > 0 ? wc.unitLabelWidth : Math.max(1, unitStr.length * unitFontSize * 0.62)) : 0
  const unitH = unitFontSize * 1.2
  const unitGap = Math.max(0, wc.valueUnitGap ?? 0)
  const unitPartW = unitStr ? unitW + unitGap : 0
  const unitAlign = wc.unitAlign ?? 'right'
  const unitVAlign = wc.unitVAlign ?? 'middle'
  const labelX =
    labelAlign === 'left'
      ? 0
      : labelAlign === 'center'
        ? (w - blockW - (unitAlign === 'center' ? unitPartW : 0)) / 2
        : w - blockW - unitPartW
  const labelY = labelVAlign === 'top' ? 0 : labelVAlign === 'bottom' ? h - lineH : (h - lineH) / 2
  let unitX = wc.unitOffsetX ?? 0
  if (unitStr) {
    if (unitAlign === 'left') {
      unitX += labelX + blockW + unitGap
    } else if (unitAlign === 'center') {
      const remaining = w - (labelX + blockW) + unitGap
      unitX += labelX + blockW + (labelAlign === 'center' ? unitGap : (remaining - unitW) / 2)
    } else {
      unitX += w - unitW
    }
  }
  const unitY = (wc.unitOffsetY ?? 0) + (unitVAlign === 'top' ? 0 : unitVAlign === 'bottom' ? h - unitH : (h - unitH) / 2)
  const labelShadowProps = wc.textShadowColor
    ? {
        shadowColor: wc.textShadowColor,
        shadowBlur: wc.textShadowBlur ?? 6,
        shadowOffsetX: wc.textShadowOffsetX ?? 3,
        shadowOffsetY: wc.textShadowOffsetY ?? 3,
      }
    : {}
  const unitShadowProps = wc.unitShadowColor
    ? {
        shadowColor: wc.unitShadowColor,
        shadowBlur: wc.unitShadowBlur ?? 6,
        shadowOffsetX: wc.unitShadowOffsetX ?? 3,
        shadowOffsetY: wc.unitShadowOffsetY ?? 3,
      }
    : {}
  const separatorChar = wc.separator ?? wc.separatorChar ?? ','
  const symbols = ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '.', separatorChar]
  const cellTextProps = {
    width: charW,
    height: lineH,
    align: 'center' as const,
    verticalAlign: 'middle' as const,
    fontSize,
    fontFamily,
    fontStyle: konvaFontStyle,
    fill: labelColor,
    listening: false,
    ...labelShadowProps,
  }

  return (
    <Group>
      {Array.from({ length: cellCount }, (_, i) => {
        const x = labelX + blockW - charW * (i + 1)
        const fromChar = animating ? animating.from[animating.from.length - 1 - i] : undefined
        const toChar = animating
          ? animating.to[animating.to.length - 1 - i]
          : displayLabel[displayLabel.length - 1 - i]
        if (!animating) {
          return toChar ? <Text key={`cc-${i}`} x={x} y={labelY} text={toChar} {...cellTextProps} /> : null
        }
        const progress = animating.progress
        if ((fromChar ?? '') === (toChar ?? '')) {
          return toChar ? <Text key={`cc-${i}`} x={x} y={labelY} text={toChar} {...cellTextProps} /> : null
        }
        const fromIndex = symbols.indexOf(fromChar ?? '')
        const toIndex = symbols.indexOf(toChar ?? '')
        if (fromIndex >= 0 && toIndex >= 0) {
          const index = fromIndex + (toIndex - fromIndex) * progress
          return (
            <Group key={`cc-${i}`} clipX={x} clipY={labelY} clipWidth={charW} clipHeight={lineH} listening={false}>
              {symbols.map((symbol, k) =>
                symbol ? (
                  <Text
                    key={`cs-${i}-${k}`}
                    x={x}
                    y={labelY + k * lineH - index * lineH}
                    text={symbol}
                    {...cellTextProps}
                  />
                ) : null,
              )}
            </Group>
          )
        }
        return (
          <Group key={`cc-${i}`} clipX={x} clipY={labelY} clipWidth={charW} clipHeight={lineH} listening={false}>
            {fromChar ? (
              <Text
                x={x}
                y={labelY + progress * lineH}
                text={fromChar}
                opacity={1 - progress}
                {...cellTextProps}
              />
            ) : null}
            {toChar ? (
              <Text
                x={x}
                y={labelY - (1 - progress) * lineH}
                text={toChar}
                opacity={progress}
                {...cellTextProps}
              />
            ) : null}
          </Group>
        )
      })}
      {unitStr ? (
        <Text
          x={unitX}
          y={unitY}
          width={unitW}
          height={unitH}
          align="left"
          verticalAlign="middle"
          wrap="none"
          text={unitStr}
          fill={unitColor}
          fontSize={unitFontSize}
          fontFamily={unitFontFamily}
          fontStyle={unitKonvaFontStyle}
          listening={false}
          {...unitShadowProps}
        />
      ) : null}
    </Group>
  )
}

function WidgetShape({
  node: rawNode,
  dashOffset,
  dashFlowOffset = 0,
  customSymbols,
  resourceAssets = [],
  onSelect,
  onDragMove,
  onDragEnd,
  onTransformEnd,
  onToggleSwitch,
  onPatchNode,
  onNodeEvent,
  onScheduleHover,
  onClearHover,
  onBeginPreviewDrag,
  onContextMenu,
  mode,
  draggable,
  registerRef,
  selected,
  datasetData = {},
  canvasScale = 1,
  listening = true,
  embeddedScenes = {},
  embedDepth = 0,
}: {
  node: Node2D
  dashOffset: number
  dashFlowOffset?: number
  customSymbols: CustomSymbolSpec[]
  resourceAssets?: ResourceAsset[]
  /** 界面主题（用于浅色/深色模式下自动适配画布与网格配色） */
  theme?: 'light' | 'dark'
  mode: 'edit' | 'preview'
  draggable: boolean
  listening?: boolean
  onSelect: (multi: boolean) => void
  onDragMove?: (x: number, y: number) => void
  onDragEnd: (x: number, y: number) => void
  onTransformEnd: (patch: Partial<Node2D>) => void
  onToggleSwitch: () => void
  onPatchNode?: (patch: Partial<Node2D>) => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
  onScheduleHover?: (nodeId: string, eventData?: Record<string, unknown>) => void
  onClearHover?: (nodeId?: string) => void
  onBeginPreviewDrag?: (nodeId: string, clientX: number, clientY: number, button?: number) => void
  onContextMenu?: (clientX: number, clientY: number) => void
  registerRef: (id: string, ref: Konva.Node | null) => void
  selected?: boolean
  datasetData?: Record<string, unknown>
  canvasScale?: number
  embeddedScenes?: Record<string, SceneDocument>
  embedDepth?: number
}) {
  const node = useMemo(
    () => applyNode2DColorEffects(rawNode),
    [rawNode, rawNode.gray, rawNode.blendColor],
  )
  const isGray = Boolean(rawNode.gray)
  const isCdpShape = CDP_BASIC_SHAPE_TYPES.has(node.type)
  const inputBgImg = useHtmlImage(
    node.type === 'input' || node.type === 'input-number' || node.type === 'input-password'
      ? node.imageUrl
      : undefined,
  )
  const linkedResourceAsset =
    node.type === 'resource-instance' && node.resourceAssetId
      ? resourceAssets.find((a) => a.id === node.resourceAssetId)
      : undefined
  const resourceThumbImg = useHtmlImage(
    node.type === 'resource-instance' && linkedResourceAsset && linkedResourceAsset.nodes2d.length === 0
      ? linkedResourceAsset.thumbnailUrl
      : undefined,
  )
  const shapePatternImage = useHtmlImage(isCdpShape ? node.shapeRepeatImage : undefined)
  const legendScrollRef = useRef(0)
  const legendDragRef = useRef<{ active: boolean; lastY: number; lastTime: number; velocity: number } | null>(null)
  const legendRafRef = useRef<number | null>(null)
  const [, setLegendTick] = useState(0)
  const [legendHovered, setLegendHovered] = useState(false)
  const [legendHiddenKeys, setLegendHiddenKeys] = useState<Record<string, boolean>>({})
  useEffect(() => () => {
    if (legendRafRef.current !== null) window.cancelAnimationFrame(legendRafRef.current)
  }, [])
  const effectiveStrokeWidth = isCdpShape
    ? (node.strokeWidth ?? 0)
    : node.dashEnabled && node.dashWidth !== undefined
      ? node.dashWidth
      : node.strokeWidth
  const effectiveStroke = toGrayColor(
    isCdpShape ? node.stroke : node.dashEnabled ? node.dashColor || node.stroke : node.stroke,
    isGray,
  ) ?? (isCdpShape ? '#ffffff' : '#38bdf8')
  const tintColor = !isGray && rawNode.blendColor && rawNode.blendColor !== 'transparent' ? rawNode.blendColor : undefined
  const effectiveFill =
    node.fill !== undefined
      ? toGrayColor(node.fill, isGray) ?? node.fill
      : toGrayColor(tintColor ?? '#1e293b', isGray) ?? '#1e293b'
  const effectiveTextColor = toGrayColor(node.textColor ?? '#f8fafc', isGray) ?? '#f8fafc'
  const w = Math.max(20, node.width)
  const h = Math.max(20, node.height)
  const dashArray = isCdpShape ? resolveShapeBorderDash(node) : resolveDashArray(node)
  const shapeShadowProps = buildShapeShadowProps(node, isGray)
  const perfectDraw = node.pixelPerfect !== false
  const border3dColor = toGrayColor(node.border3dColor ?? '#ffffff', isGray) ?? '#ffffff'
  const strokeProps = {
    ...paintToKonvaProps(effectiveStroke, '#38bdf8', w, h, 'stroke'),
    strokeWidth: effectiveStrokeWidth,
    dash: dashArray,
    dashOffset: isCdpShape ? undefined : node.dashOffset,
    lineCap: node.capStyle ?? 'butt',
    lineJoin: node.joinStyle ?? 'miter',
    perfectDrawEnabled: perfectDraw,
    ...shapeShadowProps,
    ...(node.border3d && node.type !== 'pipe2d' && node.type !== 'edge'
      ? {
          stroke: undefined,
          strokeLinearGradientStartPoint: { x: 0, y: 0 },
          strokeLinearGradientEndPoint: { x: w, y: h },
          strokeLinearGradientColorStops: [
            0,
            border3dColor,
            0.35,
            '#ffffff',
            0.65,
            border3dColor,
            1,
            '#0f172a',
          ],
        }
      : {}),
  }
  const shapeDashWidth = Math.max(0, node.dashWidth ?? 1)
  const shapeDashPattern = node.dashCustomPattern !== undefined ? node.dashCustomPattern : [8, 4]
  const shapeDashArray = shapeDashPattern.length > 0 ? shapeDashPattern : undefined
  const shapeDashVisible = isCdpShape && node.dashEnabled && shapeDashWidth > 0
  const shapeDashProps =
    shapeDashVisible
      ? {
          ...paintToKonvaProps(
            toGrayColor(node.dashColor ?? '#38bdf8', isGray) ?? '#38bdf8',
            '#38bdf8',
            w,
            h,
            'stroke',
          ),
          strokeWidth: shapeDashWidth,
          dash: shapeDashArray,
          dashOffset: node.dashOffset ?? 0,
          lineCap: node.capStyle ?? 'butt',
          lineJoin: node.joinStyle ?? 'miter',
          listening: false as const,
          perfectDrawEnabled: perfectDraw,
        }
      : null
  const dash3dProps =
    node.dashEnabled && node.dash3d && (!isCdpShape || shapeDashWidth > 0)
      ? {
          ...paintToKonvaProps(toGrayColor(node.dash3dColor ?? '#ffffff', isGray) ?? '#ffffff', '#ffffff', w, h, 'stroke'),
          strokeWidth: Math.max(0.5, (isCdpShape ? shapeDashWidth : effectiveStrokeWidth) * 0.42),
          dash: isCdpShape ? shapeDashArray : dashArray,
          dashOffset: node.dashOffset,
          lineCap: node.capStyle ?? 'butt',
          lineJoin: node.joinStyle ?? 'miter',
          opacity: 0.78,
          listening: false as const,
          perfectDrawEnabled: perfectDraw,
        }
      : null
  const shapePatternProps = isCdpShape
    ? patternOverlayProps(
        shapePatternImage,
        w,
        h,
        node.shapeRepeatStretch ?? 'none',
        node.shapeRepeatRotation ?? 0,
      )
    : null
  const clipPercentage = node.clipPercentage ?? 1
  const clipDirection = node.clipDirection ?? 'none'
  const clipProps =
    clipPercentage < 1 && clipDirection !== 'none'
      ? clipDirection === 'left'
        ? { clipX: 0, clipY: 0, clipWidth: w * clipPercentage, clipHeight: h }
        : clipDirection === 'right'
          ? { clipX: w * (1 - clipPercentage), clipY: 0, clipWidth: w * clipPercentage, clipHeight: h }
          : clipDirection === 'top'
            ? { clipX: 0, clipY: 0, clipWidth: w, clipHeight: h * clipPercentage }
            : { clipX: 0, clipY: h * (1 - clipPercentage), clipWidth: w, clipHeight: h * clipPercentage }
      : {}

  const applyCursor = (e: Konva.KonvaEventObject<MouseEvent>, entering: boolean) => {
    const container = e.target.getStage()?.container()
    if (!container) return
    if (entering) {
      container.style.cursor = node.cursor && node.cursor !== 'default' ? node.cursor : mode === 'edit' && draggable ? 'move' : 'default'
    } else {
      container.style.cursor = 'default'
    }
  }

  const baseScaleX = node.scaleX ?? 1
  const baseScaleY = node.scaleY ?? 1
  const commonProps = {
    listening,
    ref: (r: Konva.Node | null) => {
      if (r && (node.type.startsWith('anim-') || node.type === 'border-flow')) {
        r.getClientRect = function (config?: {
          skipTransform?: boolean
          skipShadow?: boolean
          skipStroke?: boolean
          relativeTo?: Konva.Container
        }) {
          const box = { x: 0, y: 0, width: w, height: h }
          if (config?.skipTransform) return box
          const transform = this.getAbsoluteTransform(config?.relativeTo)
          const p1 = transform.point({ x: 0, y: 0 })
          const p2 = transform.point({ x: w, y: 0 })
          const p3 = transform.point({ x: w, y: h })
          const p4 = transform.point({ x: 0, y: h })
          const minX = Math.min(p1.x, p2.x, p3.x, p4.x)
          const maxX = Math.max(p1.x, p2.x, p3.x, p4.x)
          const minY = Math.min(p1.y, p2.y, p3.y, p4.y)
          const maxY = Math.max(p1.y, p2.y, p3.y, p4.y)
          return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
        }
      }
      registerRef(node.id, r)
    },
    x: perfectDraw ? Math.round(node.x) : node.x,
    y: perfectDraw ? Math.round(node.y) : node.y,
    scaleX: baseScaleX,
    scaleY: baseScaleY,
    offsetX: node.anchorX !== undefined ? w * node.anchorX : undefined,
    offsetY: node.anchorY !== undefined ? h * node.anchorY : undefined,
    ...clipProps,
    rotation: node.rotation,
    opacity: node.opacity,
    draggable,
    onClick: (e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true
      const multi = Boolean(e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey)
      if (mode === 'preview') {
        if (node.selectable !== false) {
          onSelect(multi)
        }
        if (node.interactive !== false && node.isClickDisabled !== true) {
          onNodeEvent?.(node.id, 'click', { clientX: e.evt.clientX, clientY: e.evt.clientY })
        }
      } else if (node.selectable !== false) {
        onSelect(multi)
      }
    },
    onDblClick: (e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true
      if (mode === 'preview' && node.interactive !== false) {
        onNodeEvent?.(node.id, 'dblclick', { clientX: e.evt.clientX, clientY: e.evt.clientY })
      }
    },
    onMouseEnter: (e: Konva.KonvaEventObject<MouseEvent>) => {
      applyCursor(e, true)
      if (mode === 'preview' && node.interactive !== false) {
        const payload = { clientX: e.evt.clientX, clientY: e.evt.clientY }
        onNodeEvent?.(node.id, 'mouseenter', payload)
        onScheduleHover?.(node.id, payload)
      }
    },
    onMouseMove: (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (mode === 'preview' && node.interactive !== false) {
        const payload = { clientX: e.evt.clientX, clientY: e.evt.clientY }
        onNodeEvent?.(node.id, 'mousemove', payload)
        onScheduleHover?.(node.id, payload)
      }
    },
    onMouseLeave: (e: Konva.KonvaEventObject<MouseEvent>) => {
      applyCursor(e, false)
      if (mode === 'preview' && node.interactive !== false) {
        onClearHover?.(node.id)
        onNodeEvent?.(node.id, 'mouseleave', { clientX: e.evt.clientX, clientY: e.evt.clientY })
      }
    },
    onMouseDown: (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (mode === 'preview' && node.interactive !== false) {
        onNodeEvent?.(node.id, 'mousedown', {
          clientX: e.evt.clientX,
          clientY: e.evt.clientY,
          button: e.evt.button,
        })
        onBeginPreviewDrag?.(node.id, e.evt.clientX, e.evt.clientY, e.evt.button)
      }
    },
    onMouseUp: (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (mode === 'preview' && node.interactive !== false) {
        onNodeEvent?.(node.id, 'mouseup', {
          clientX: e.evt.clientX,
          clientY: e.evt.clientY,
          button: e.evt.button,
        })
      }
    },
    onWheel: (e: Konva.KonvaEventObject<WheelEvent>) => {
      if (mode === 'preview' && node.interactive !== false) {
        onNodeEvent?.(node.id, 'scroll', {
          clientX: e.evt.clientX,
          clientY: e.evt.clientY,
          deltaX: e.evt.deltaX,
          deltaY: e.evt.deltaY,
          wheelDelta: -e.evt.deltaY,
          scrollDelta: e.evt.deltaY !== 0 ? -e.evt.deltaY / 40 : 0,
        })
      }
    },
    onContextMenu: (e: Konva.KonvaEventObject<PointerEvent>) => {
      e.evt.preventDefault()
      e.cancelBubble = true
      if (mode === 'preview') {
        if (node.interactive !== false) {
          onNodeEvent?.(node.id, 'contextmenu', { clientX: e.evt.clientX, clientY: e.evt.clientY })
        }
      } else {
        onContextMenu?.(e.evt.clientX, e.evt.clientY)
      }
    },
    onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => {
      onDragMove?.(e.target.x(), e.target.y())
    },
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      const nextX = perfectDraw ? Math.round(e.target.x()) : e.target.x()
      const nextY = perfectDraw ? Math.round(e.target.y()) : e.target.y()
      onDragEnd(nextX, nextY)
    },
    onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
      const target = e.target
      const sx = target.scaleX()
      const sy = target.scaleY()
      const ratioX = baseScaleX !== 0 ? sx / baseScaleX : sx
      const ratioY = baseScaleY !== 0 ? sy / baseScaleY : sy
      target.scaleX(baseScaleX)
      target.scaleY(baseScaleY)
      onTransformEnd({
        x: Math.round(target.x()),
        y: Math.round(target.y()),
        rotation: Math.round(target.rotation()),
        width: Math.max(24, Math.round(w * Math.abs(ratioX))),
        height: Math.max(24, Math.round(h * Math.abs(ratioY))),
      })
    },
  }

  if (node.type === 'embed-view') {
    return (
      <Group {...commonProps}>
        <EmbeddedViewContent
          node={node}
          w={w}
          h={h}
          fill={effectiveFill}
          embeddedScenes={embeddedScenes}
          embedDepth={embedDepth}
          customSymbols={customSymbols}
          resourceAssets={resourceAssets}
          datasetData={datasetData}
          canvasScale={canvasScale}
        />
      </Group>
    )
  }

  // 优先从统一组件注册表 (widgets/<category>/<type>.tsx) 渲染画布组件，实现素材与画布单一数据源复用
  const registeredCanvasNode = renderWidgetCanvas({
    node,
    w,
    h,
    dashOffset,
    dashFlowOffset,
    isGray,
    mode,
    effectiveFill,
    effectiveStroke,
    effectiveStrokeWidth,
    effectiveTextColor:
      node.type === 'text'
        ? (toGrayColor(node.textColor ?? node.stroke, isGray) ?? '#f8fafc')
        : effectiveTextColor,
    dashArray,
    perfectDraw,
    shapeShadowProps,
    strokeProps,
    dash3dProps,
    shapeDashProps,
    shapePatternProps,
    commonProps,
    onToggleSwitch,
    onNodeEvent,
    applyCursor,
    onSelect,
    registerRef,
    baseScaleX,
    baseScaleY,
    selected,
    canvasScale,
    updateNode: onPatchNode,
    renderInsetShadow: () => null,
  })
  if (registeredCanvasNode) return registeredCanvasNode

  if (node.type === 'boolean-path' && node.svgPath) {
    return (
      <Group {...commonProps}>
        <Path data={node.svgPath} fill={effectiveFill} {...strokeProps} />
        {dash3dProps ? <Path data={node.svgPath} fill="transparent" {...dash3dProps} /> : null}
      </Group>
    )
  }

  if (node.type === 'image') {
    return (
      <Group {...commonProps}>
        <ImageNodeContent node={node} width={w} height={h} />
      </Group>
    )
  }

  if (node.type === 'symbol') {
    const customSym = node.customSymbolId
      ? customSymbols.find((s) => s.id === node.customSymbolId)
      : undefined
    if (customSym) {
      const sx = w / Math.max(1, customSym.width)
      const sy = h / Math.max(1, customSym.height)
      return (
        <Group {...commonProps}>
          <Rect width={w} height={h} cornerRadius={8} fill="rgba(15,23,42,0.4)" stroke={node.stroke} strokeWidth={1.2} dash={[4, 3]} />
          <Group scaleX={sx} scaleY={sy}>
            {customSym.shapes.map((sh) => (
              <Rect
                key={sh.id}
                x={sh.x}
                y={sh.y}
                width={sh.width}
                height={sh.height}
                cornerRadius={sh.type === 'circle' ? Math.min(sh.width, sh.height) / 2 : sh.cornerRadius}
                fill={sh.fill}
                stroke={node.stroke}
                strokeWidth={sh.strokeWidth}
              />
            ))}
          </Group>
          <Text x={0} y={h - 18} width={w} align="center" text={node.text ?? customSym.name} fill="#e2e8f0" fontSize={11} />
        </Group>
      )
    }
    return (
      <Group {...commonProps}>
        <IndustrialSymbolContent node={node} width={w} height={h} />
      </Group>
    )
  }

  if (node.type === 'resource-instance') {
    const asset = linkedResourceAsset
    if (asset && asset.nodes2d.length > 0) {
      const currentResourceState = resolveResourceStateValue(asset, node.state)
      const rawChildren = asset.nodes2d.filter(
        (c) =>
          c.visible &&
          c.type !== 'edge2d' &&
          !(c.type === 'resource-instance' && c.resourceAssetId === asset.id) &&
          (!c.state ||
            (currentResourceState !== undefined &&
              resolveResourceStateValue(asset, c.state) === currentResourceState)),
      )
      const effectiveProps = getResourceInstanceEffectiveProperties(node, resourceAssets)
      const resourceBlendTint =
        node.blendColor && node.blendColor !== 'transparent' ? node.blendColor : undefined
      // 图标内部属性绑定在编辑态也按当前属性值解析（不含运行时数据），预览态再叠加数据集数据
      const boundChildren = resolveNodes2DBindings(
        rawChildren,
        effectiveProps,
        mode === 'preview' ? datasetData : {},
      )
      const fit = resolveIconCanvasFit(asset, w, h)
      const blendMode = asset.iconCanvas?.blendMode ?? 'multiply'
      const cacheEnabled =
        asset.iconCanvas?.cacheRule === true || asset.iconCanvas?.textureCache === true
      const canCache = cacheEnabled && !(asset.animBindings?.length > 0)
      const cacheKey = canCache
        ? buildResourceCacheKey({
            asset,
            node: {
              id: node.id,
              name: node.name,
              state: node.state,
              width: w,
              height: h,
              blendColor: node.blendColor,
            },
            effectiveProps,
            boundChildren,
            canvasScale,
            mode,
            tintColor: resourceBlendTint,
          })
        : ''
      const pixelRatio =
        typeof window !== 'undefined'
          ? Math.min(2, Math.max(1, (window.devicePixelRatio || 1) * Math.max(1, canvasScale)))
          : 1
      const content = (
        <Group
          x={fit.offsetX}
          y={fit.offsetY}
          scaleX={fit.scaleX}
          scaleY={fit.scaleY}
          listening={false}
        >
          {boundChildren.map((rawChild) => {
            const grayChild = rawNode.gray ? applyNode2DColorEffects(rawChild, { gray: true }) : rawChild
            const child = resourceBlendTint
              ? applyBlendTintToNode2D(grayChild, resourceBlendTint, blendMode)
              : grayChild
            return (
              <WidgetShape
                key={child.id}
                node={child}
                dashOffset={dashOffset}
                customSymbols={customSymbols}
                resourceAssets={resourceAssets}
                datasetData={datasetData}
                canvasScale={canvasScale}
                mode="preview"
                draggable={false}
                onSelect={() => {}}
                onDragEnd={() => {}}
                onTransformEnd={() => {}}
                onToggleSwitch={() => {}}
                registerRef={() => {}}
                listening={false}
                embeddedScenes={embeddedScenes}
                embedDepth={embedDepth}
              />
            )
          })}
        </Group>
      )
      return (
        <Group {...commonProps}>
          {canCache && cacheKey ? (
            <CachedResourceGroup
              enabled
              cacheKey={cacheKey}
              pixelRatio={pixelRatio}
              listening={false}
            >
              {content}
            </CachedResourceGroup>
          ) : (
            content
          )}
          <Rect width={w} height={h} fill="transparent" />
        </Group>
      )
    }
    const fallbackBlendTint =
      node.blendColor && node.blendColor !== 'transparent' ? node.blendColor : undefined
    return (
      <Group {...commonProps}>
        {resourceThumbImg ? (
          <KonvaImage image={resourceThumbImg} width={w} height={h} />
        ) : (
          <>
            <Rect
              width={w}
              height={h}
              cornerRadius={6}
              fill="rgba(15,23,42,0.55)"
              stroke="#38bdf8"
              strokeWidth={1.2}
              dash={[4, 3]}
            />
            <Text
              x={4}
              y={Math.max(4, h / 2 - 7)}
              width={Math.max(12, w - 8)}
              align="center"
              text={node.name}
              fill="#cbd5e1"
              fontSize={11}
            />
          </>
        )}
        {fallbackBlendTint ? (
          <Rect
            width={w}
            height={h}
            cornerRadius={node.cornerRadius ?? 0}
            fill={fallbackBlendTint}
            opacity={0.35}
            listening={false}
          />
        ) : null}
      </Group>
    )
  }

  if (node.type === 'group2d') {
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={node.cornerRadius ?? 8}
          fill="rgba(56,189,248,0.03)"
          stroke="rgba(56,189,248,0.32)"
          strokeWidth={1}
          dash={[5, 4]}
        />
      </Group>
    )
  }

  if (node.type === 'chart-pie3d') {
    const hasBg = Boolean(node.fill && node.fill !== 'transparent' && node.fill !== 'none')
    return (
      <Group {...commonProps}>
        {hasBg ? (
          <Rect width={w} height={h} cornerRadius={8} fill={effectiveFill} stroke={toGrayColor('rgba(148,163,184,0.22)', isGray)} strokeWidth={1} {...shapeShadowProps} />
        ) : (
          <Rect width={w} height={h} fill="transparent" />
        )}
        <Shape
          listening={false}
          sceneFunc={(ctx) => {
            drawPie3DCanvas(ctx._context, node, w, h)
          }}
        />
      </Group>
    )
  }

  if (node.type.startsWith('chart-')) {
    return (
      <Group {...commonProps}>
        <EChartsKonvaNode node={node} chartNode={rawNode} width={w} height={h} />
      </Group>
    )
  }

  if (node.type === 'icon-svg') {
    const icon = VECTOR_ICON_CATALOG.find((i) => i.id === node.iconName) ?? VECTOR_ICON_CATALOG[0]!
    const labelText = node.text !== undefined ? node.text : icon.label
    const hasLabel = labelText.length > 0
    const labelH = hasLabel ? 18 : 0
    const radius = node.cornerRadius ?? 8
    const s = Math.min(w, h - labelH) / (hasLabel ? 28 : 34)
    const ox = (w - 24 * s) / 2
    const oy = (h - labelH - 24 * s) / 2 + (hasLabel ? 2 : 0)
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={effectiveFill} {...strokeProps} />
        <Group x={ox} y={oy} scaleX={s} scaleY={s}>
          <Path data={icon.path} stroke={effectiveStroke} strokeWidth={2} lineCap="round" lineJoin="round" />
        </Group>
        {hasLabel ? (
          <Text x={0} y={h - 16} width={w} align="center" text={labelText} fill={node.textColor || '#cbd5e1'} fontSize={10} />
        ) : null}
        <InsetShadowOverlay node={node} width={w} height={h} cornerRadius={radius} isGray={isGray} />
      </Group>
    )
  }

  if (node.type === 'flop') {
    return (
      <FlopCanvas
        node={node}
        w={w}
        h={h}
        commonProps={commonProps}
        effectiveFill={effectiveFill}
        effectiveStroke={effectiveStroke}
        effectiveStrokeWidth={effectiveStrokeWidth}
        shapeShadowProps={shapeShadowProps}
      />
    )
  }

  if (node.type === 'border-flow') {
    const wc = node.widgetConfig ?? {}
    const isPlaying = wc.autoPlay !== false
    const c = Math.min(20, Math.min(w, h) * 0.22)
    const flowW = wc.flowWidth ?? 3
    const pCol = wc.particleColor ?? node.stroke ?? '#38bdf8'
    const gCol = wc.glowColor ?? '#818cf8'
    const isCcw = wc.direction === 'ccw'
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1.2
    const borderDash = wc.borderType === 'dashed' ? [6, 4] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const showBrackets = wc.showCornerBrackets !== false
    const perim = Math.max(1, (w + h) * 2)
    const baseT = isPlaying ? ((dashOffset * (node.animSpeed ?? 1)) % 40) / 40 : 0
    const headBase = isCcw ? 1 - baseT : baseT
    const sampleRectPerim = (t: number): [number, number] => {
      const d = (((t % 1) + 1) % 1) * perim
      if (d <= w) return [d, 1]
      if (d <= w + h) return [w - 1, d - w]
      if (d <= w * 2 + h) return [w - (d - w - h), h - 1]
      return [1, h - (d - w * 2 - h)]
    }
    const buildBeamPts = (headT: number, tailFrac: number) => {
      const pts: number[] = []
      const sign = isCcw ? 1 : -1
      const segs = 12
      for (let i = 0; i <= segs; i++) {
        const [px, py] = sampleRectPerim(headT + sign * (i / segs) * tailFrac)
        pts.push(px, py)
      }
      return pts
    }
    const borderBgImg = getCachedHtmlImage(node.imageUrl)
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill={node.fill || 'rgba(15,23,42,0.55)'}
          stroke={node.stroke || 'rgba(56,189,248,0.28)'}
          strokeWidth={sw}
          dash={borderDash}
        />
        {borderBgImg ? <KonvaImage image={borderBgImg} width={w} height={h} opacity={0.85} /> : null}
        {[0, 0.5].map((off) => {
          const ht = (headBase + off) % 1
          return (
            <Group key={off}>
              <Line points={buildBeamPts(ht, 0.22)} stroke={gCol} strokeWidth={flowW * 1.4} lineCap="round" lineJoin="round" shadowColor={gCol} shadowBlur={14} opacity={0.55} />
              <Line points={buildBeamPts(ht, 0.11)} stroke={pCol} strokeWidth={flowW} lineCap="round" lineJoin="round" shadowColor={pCol} shadowBlur={10} />
            </Group>
          )
        })}
        {showBrackets ? (
          <>
            <Line points={[0, c, 0, 0, c, 0]} stroke={pCol} strokeWidth={flowW} />
            <Line points={[w - c, 0, w, 0, w, c]} stroke={pCol} strokeWidth={flowW} />
            <Line points={[0, h - c, 0, h, c, h]} stroke={pCol} strokeWidth={flowW} />
            <Line points={[w - c, h, w, h, w, h - c]} stroke={pCol} strokeWidth={flowW} />
          </>
        ) : null}
        {node.text ? <Text x={14} y={10} text={node.text} fill={node.textColor ?? '#e2e8f0'} fontSize={node.fontSize ?? 12} fontStyle="bold" /> : null}
      </Group>
    )
  }

  if ((node.type as string) === 'checkbox-group') {
    const wc = node.widgetConfig ?? {}
    const isRadio = false
    const isMulti = !isRadio && wc.multiple !== false
    const opts = node.options && node.options.length > 0 ? node.options : ['选项1', '选项2', '选项3']
    const selectedSet = new Set(
      node.selectedOption === undefined
        ? [opts[0]!]
        : node.selectedOption === ''
          ? []
          : isMulti
            ? node.selectedOption.split(',').map((s) => s.trim()).filter(Boolean)
            : [node.selectedOption],
    )
    const isDisabled = Boolean(node.disabled)
    const isVertical = Boolean(wc.vertical)
    const pad = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || 'transparent')
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#334155')
    const activeCol = isDisabled ? (wc.disabledBorderColor ?? '#475569') : (wc.activeColor ?? wc.focusBgColor ?? '#0284c7')
    const txtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#e2e8f0')
    const activeTxtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (wc.focusTextColor ?? txtCol)
    const fontSize = node.fontSize ?? 12
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const boxSize = Math.max(12, Math.min(18, Math.round(fontSize * 1.1)))
    const iconGap = wc.iconLabelGap ?? 6
    const count = Math.max(1, opts.length)
    const itemW = isVertical ? Math.max(20, w - pad * 2) : Math.max(24, (w - pad * 2) / count)
    const itemH = isVertical ? Math.max(18, (h - pad * 2) / count) : h

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill={bgCol}
          stroke={borderCol}
          strokeWidth={sw}
          dash={borderDash}
        />
        {opts.map((opt, i) => {
          const isChecked = selectedSet.has(opt)
          const gx = isVertical ? pad : pad + i * itemW
          const gy = isVertical ? pad + i * itemH : 0
          const boxY = (itemH - boxSize) / 2
          return (
            <Group key={`${opt}-${i}`} x={gx} y={gy}>
              {isRadio ? (
                <>
                  <Circle
                    x={boxSize / 2}
                    y={itemH / 2}
                    radius={boxSize / 2}
                    stroke={isChecked ? activeCol : '#64748b'}
                    strokeWidth={1.6}
                  />
                  {isChecked ? <Circle x={boxSize / 2} y={itemH / 2} radius={Math.max(3, boxSize * 0.28)} fill={activeCol} /> : null}
                </>
              ) : (
                <>
                  <Rect
                    x={0}
                    y={boxY}
                    width={boxSize}
                    height={boxSize}
                    cornerRadius={3}
                    fill={isChecked ? activeCol : 'transparent'}
                    stroke={isChecked ? activeCol : '#64748b'}
                    strokeWidth={1.5}
                  />
                  {isChecked ? (
                    <Line
                      points={[
                        boxSize * 0.22,
                        boxY + boxSize * 0.52,
                        boxSize * 0.44,
                        boxY + boxSize * 0.74,
                        boxSize * 0.8,
                        boxY + boxSize * 0.28,
                      ]}
                      stroke="#ffffff"
                      strokeWidth={1.8}
                      lineCap="round"
                      lineJoin="round"
                    />
                  ) : null}
                </>
              )}
              <Text
                x={boxSize + iconGap}
                y={0}
                width={Math.max(10, itemW - boxSize - iconGap - 4)}
                height={itemH}
                verticalAlign="middle"
                text={opt}
                fill={isChecked ? activeTxtCol : txtCol}
                fontSize={fontSize}
                fontStyle={fontStyle}
                ellipsis
                wrap="none"
              />
            </Group>
          )
        })}
      </Group>
    )
  }

  if (node.type === 'textarea') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isWarn = Boolean(wc.warning)
    const pad = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled
      ? (wc.disabledBgColor ?? '#1e293b')
      : isWarn
        ? (wc.warnBgColor ?? '#2a1215')
        : (node.fill || '#020617')
    const borderCol = isDisabled
      ? (wc.disabledBorderColor ?? '#334155')
      : isWarn
        ? (wc.warnBorderColor ?? '#ef4444')
        : (node.stroke || '#475569')
    const hasText = Boolean(node.text && node.text.length > 0)
    const txtCol = isDisabled
      ? (wc.disabledTextColor ?? '#64748b')
      : isWarn
        ? (wc.warnTextColor ?? '#fca5a5')
        : hasText
          ? (node.textColor || '#e2e8f0')
          : (wc.placeholderColor ?? '#64748b')
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill={bgCol}
          stroke={borderCol}
          strokeWidth={sw}
          dash={borderDash}
        />
        <Text
          x={pad}
          y={pad}
          width={Math.max(12, w - pad * 2)}
          height={Math.max(12, h - pad * 2)}
          align={node.textAlign ?? 'left'}
          text={hasText ? node.text! : (node.placeholder ?? '请输入运维备注信息…')}
          fill={txtCol}
          fontSize={node.fontSize ?? 12}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          lineHeight={wc.lineHeight ?? 1.4}
          wrap={wc.wordWrap === false ? 'none' : 'word'}
          ellipsis
        />
      </Group>
    )
  }

  if (node.type === 'compass') {
    const r = Math.min(w, h) * 0.42
    const cx = w / 2
    const cy = h / 2
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={10} fill="#0f172a" stroke="#334155" strokeWidth={1.2} />
        <Circle x={cx} y={cy} radius={r} stroke={node.stroke} strokeWidth={2} />
        <Text x={cx - 6} y={cy - r + 4} text="N" fill="#ef4444" fontSize={11} fontStyle="bold" />
        <Text x={cx - 5} y={cy + r - 15} text="S" fill="#94a3b8" fontSize={10} />
        <Text x={cx + r - 13} y={cy - 5} text="E" fill="#94a3b8" fontSize={10} />
        <Text x={cx - r + 4} y={cy - 5} text="W" fill="#94a3b8" fontSize={10} />
        <Line points={[cx, cy - r * 0.65, cx + 6, cy, cx - 6, cy]} closed fill="#ef4444" />
        <Line points={[cx, cy + r * 0.65, cx + 6, cy, cx - 6, cy]} closed fill="#e2e8f0" />
        <Circle x={cx} y={cy} radius={3.5} fill="#0f172a" stroke="#f8fafc" strokeWidth={1.5} />
      </Group>
    )
  }

  if (node.type === 'count-card') {
    const radius = node.cornerRadius ?? 0
    const sw = node.strokeWidth ?? 0
    const { dash: borderDash, dashOffset: borderDashOffset } = resolveBorderDash(node)
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          {...shapeShadowProps}
          fill={node.fill || effectiveFill || 'transparent'}
          stroke={sw > 0 ? (node.stroke || '#ffffff') : undefined}
          strokeWidth={sw}
          dash={borderDash}
          dashOffset={borderDashOffset}
        />
        <CountCardContent
          node={node}
          w={w}
          h={h}
          effectiveTextColor={node.textColor ? effectiveTextColor : '#63a4ff'}
        />
      </Group>
    )
  }

  if (node.type === 'legend') {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const palette =
      node.chartConfig?.colors && node.chartConfig.colors.length > 0
        ? node.chartConfig.colors
        : ['#22c55e', '#f59e0b', '#ef4444', '#38bdf8', '#a78bfa', '#f472b6']
    const legendData = resolveLegendData(wc)
    const isVert = wc.legendLayout === 'vertical'
    const padTop = Math.max(0, wc.legendPaddingTop ?? wc.inputPadding ?? 2)
    const padRight = Math.max(0, wc.legendPaddingRight ?? wc.inputPadding ?? 2)
    const padBottom = Math.max(0, wc.legendPaddingBottom ?? wc.inputPadding ?? 2)
    const padLeft = Math.max(0, wc.legendPaddingLeft ?? wc.inputPadding ?? 2)
    const hGap = Math.max(0, wc.gap ?? 20)
    const vGap = Math.max(0, wc.vGap ?? 5)
    const iconShape = wc.legendIconShape ?? 'circle'
    const direction = wc.legendBoxDirection ?? ''
    const iconPos =
      wc.legendIconPosition ??
      (direction.startsWith('right')
        ? 'right'
        : direction.startsWith('top')
          ? 'top'
          : direction.startsWith('bottom')
            ? 'bottom'
            : 'left')
    const iconGap = Math.max(0, wc.iconLabelGap ?? 6)
    const iconW = Math.max(4, wc.legendIconWidth ?? wc.iconSize ?? 12)
    const iconH = Math.max(4, wc.legendIconHeight ?? wc.iconSize ?? 12)
    const iconOffX = wc.legendIconOffsetX ?? 0
    const iconOffY = wc.legendIconOffsetY ?? 0
    const iconRadius = Math.max(0, wc.legendIconCornerRadius ?? (iconShape === 'roundRect' ? Math.max(2, iconW * 0.25) : 0))
    const iconBlend = wc.legendIconBlend !== false
    const textAlign = node.textAlign ?? 'left'
    const vAlign = wc.vAlign ?? 'middle'
    const fontSize = Math.max(8, node.fontSize || 11)
    const fontFamily = node.fontFamily || undefined
    const fontWeight = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const fontStyle = node.fontStyle === 'italic' ? 'italic' : 'normal'
    const fontStyleValue =
      [fontStyle === 'italic' ? 'italic' : '', fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'
    const { dash: legendBorderDash, dashOffset: legendBorderDashOffset } = resolveBorderDash(node)
    const lineHeightRaw = wc.legendLabelLineHeight ?? 0
    const lineHeight = lineHeightRaw > 0 ? Math.max(0.6, lineHeightRaw / fontSize) : 1.2
    const textH = Math.max(fontSize, fontSize * lineHeight)
    const labelPad = Math.max(0, wc.legendLabelPadding ?? 0)
    const labelBg = wc.legendLabelBackground
    const labelBorderColor = wc.legendLabelBorderColor ?? '#475569'
    const labelBorderWidth = Math.max(0, wc.legendLabelBorderWidth ?? 0)
    const labelBorderPattern = wc.legendLabelBorderPattern ?? 'solid'
    const labelBorderDash =
      labelBorderPattern === 'dashed' ? [5, 3] : labelBorderPattern === 'dotted' ? [2, 2] : undefined
    const labelBorderDashOffset = wc.legendLabelBorderDashOffset ?? 0
    const labelCornerRadius = Math.max(0, wc.legendLabelCornerRadius ?? 0)
    const labelWidth = Math.max(0, wc.legendLabelWidth ?? 0)
    const labelHeight = Math.max(0, wc.legendLabelHeight ?? 0)
    const overflow = wc.legendLabelOverflow ?? 'ellipsis'
    const itemPadding = Math.max(0, wc.legendItemPadding ?? 0)
    const itemBackground = wc.legendItemBackground
    const itemBackgroundImage = wc.legendItemBackgroundImage ? getCachedHtmlImage(wc.legendItemBackgroundImage) : null
    const hoverTextColor = wc.legendHoverTextColor ?? '#ffffff'
    const hoverBackground = wc.legendHoverBackground ?? '#1e293b'
    const hoverBorderColor = wc.legendHoverBorderColor ?? '#38bdf8'
    const txtCol = isDisabled
      ? (wc.legendInvisibleTextColor ?? wc.inactiveTextColor ?? '#475569')
      : (node.textColor ?? '#cbd5e1')
    const iconDisabledColor = wc.legendInvisibleIconColor ?? wc.inactiveTextColor ?? '#475569'
    const baseItemSize = Math.max(iconH, textH + labelPad * 2, wc.legendSize ?? 24)
    const tooltipEnabled = Boolean(wc.toolTipEnabled)
    const tooltipImage = wc.legendToolTipImage ? getCachedHtmlImage(wc.legendToolTipImage) : null
    const legendIconImage = wc.legendIcon ? getCachedHtmlImage(wc.legendIcon) : null
    const legendScrollable = wc.legendScrollable !== false
    const legendPannable = wc.legendPannable !== false
    const legendMomentumScroll = wc.legendMomentumScroll !== false
    const legendStopPropagation = Boolean(wc.legendStopPropagation)
    const legendScrollSpeed = Math.max(0.05, Number(wc.legendScrollSpeed) || 1)
    const legendAutoHideScrollbar = Boolean(wc.legendAutoHideScrollbar)
    const legendVisibleToggle = wc.visibleToggleEnabled !== false
    const scrollbarColor = wc.legendScrollbarColor ?? '#0097f7'
    const scrollbarGap = Math.max(0, wc.legendScrollbarGap ?? 0)
    const scrollbarWidth = Math.max(1, wc.legendScrollbarWidth ?? 5)
    const scrollbarWidthAbsolute = Boolean(wc.legendScrollbarWidthAbsolute)
    const scrollbarInteractiveSize = Math.max(scrollbarWidth, Number(wc.legendScrollbarInteractiveSize) || 0)
    const visualScrollbarWidth = scrollbarInteractiveSize > scrollbarWidth && legendHovered ? scrollbarInteractiveSize : scrollbarWidth
    const scrollPadding = Math.max(0, wc.legendScrollPadding ?? 0)
    const scrollTrackColor = wc.legendScrollTrackColor
    const scrollTrackRadius = Math.max(1, wc.legendScrollTrackCornerRadius ?? 0)
    const scrollTrackExtend = Math.max(0, wc.legendScrollTrackExtendSize ?? 0)
    const effectivePadTop = padTop + scrollPadding
    const effectivePadBottom = padBottom + scrollPadding

    const formatLabel = (lbl: string, idx: number): string => {
      const getterCode = (wc.legendLabelGetFormatterCode ?? '').trim()
      if (getterCode) {
        try {
          const fn = new Function('item', 'index', getterCode)
          const res = fn({ name: lbl, label: lbl, index: idx }, idx)
          if (res !== undefined && res !== null) return String(res)
        } catch (error) {
          console.warn('[legend] getFormatter function failed:', error)
        }
      }
      const fmt = (wc.legendLabelFormatter ?? '').trim()
      if (!fmt) return lbl
      if (fmt.includes('function') || fmt.includes('=>')) {
        try {
          const fn = new Function('item', 'index', `return (${fmt})(item, index)`)
          const res = fn({ name: lbl, label: lbl, index: idx }, idx)
          if (res !== undefined && res !== null) return String(res)
        } catch {
          return lbl
        }
      }
      return fmt.replace(/\{a\}|\{name\}/g, lbl)
    }
    const measureTextW = (text: string): number => {
      if (labelWidth > 0) return labelWidth
      let width = 0
      for (const ch of text) width += ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.62
      const measured = Math.ceil(width) + 2
      if (overflow === 'break' || overflow === 'breakWord') {
        return Math.min(measured, Math.max(60, w - padLeft - padRight - iconW - iconGap - 20))
      }
      return measured
    }
    const resolveItemSize = (lbl: string, idx: number): number | null => {
      const code = (wc.legendItemSizeCode ?? '').trim()
      if (!code) return null
      try {
        const fn = new Function('item', 'index', code)
        const res = fn({ name: lbl, label: lbl, index: idx }, idx)
        if (typeof res === 'number' && res > 0) return res
      } catch {
        return null
      }
      return null
    }
    const runLegendHandle = (lbl: string, idx: number) => {
      const code = (wc.legendHandleCode ?? '').trim()
      if (!code) return
      try {
        const fn = new Function('item', 'index', 'event', code)
        fn({ name: lbl, label: lbl, index: idx }, idx, { type: 'click', index: idx, name: lbl })
      } catch (error) {
        console.warn('[legend] handle function failed:', error)
      }
    }

    type LegendItemLayout = {
      lbl: string
      display: string
      idx: number
      itemW: number
      itemH: number
      textW: number
      textH: number
      icon?: string
    }
    const buildItem = (entry: LegendDataNode, idx: number): LegendItemLayout => {
      const lbl = entry.displayName
      const display = formatLabel(lbl, idx)
      const textW = measureTextW(display)
      const tH = labelHeight > 0 ? labelHeight : textH
      const resolvedSize = resolveItemSize(lbl, idx)
      const rawH =
        iconPos === 'top' || iconPos === 'bottom'
          ? iconH + iconGap + tH + labelPad * 2
          : Math.max(iconH, tH + labelPad * 2)
      const itemH = Math.max(rawH, resolvedSize ?? (wc.legendAutoSize ? 0 : baseItemSize)) + itemPadding * 2
      const rawW =
        iconPos === 'top' || iconPos === 'bottom'
          ? Math.max(iconW, textW + labelPad * 2)
          : iconW + iconGap + textW + labelPad * 2
      const itemW = rawW + itemPadding * 2
      return { lbl, display, idx, itemW, itemH, textW, textH: tH + labelPad * 2, icon: entry.icon }
    }

    const rows: LegendItemLayout[][] = []
    if (isVert) {
      legendData.forEach((entry, idx) => rows.push([buildItem(entry, idx)]))
    } else {
      const availW = Math.max(24, w - padLeft - padRight)
      let curRow: LegendItemLayout[] = []
      let curW = 0
      legendData.forEach((entry, idx) => {
        const item = buildItem(entry, idx)
        const clippedW = Math.min(availW, item.itemW)
        if (curRow.length > 0 && curW + hGap + clippedW > availW) {
          rows.push(curRow)
          curRow = [{ ...item, itemW: clippedW }]
          curW = clippedW
        } else {
          curW = curRow.length === 0 ? clippedW : curW + hGap + clippedW
          curRow.push({ ...item, itemW: clippedW })
        }
      })
      if (curRow.length > 0) rows.push(curRow)
    }

    const totalH = rows.reduce((sum, row) => sum + Math.max(...row.map((it) => it.itemH)), 0) + Math.max(0, rows.length - 1) * vGap
    const availableH = Math.max(0, h - effectivePadTop - effectivePadBottom)
    const startY =
      vAlign === 'top'
        ? effectivePadTop
        : vAlign === 'bottom'
          ? Math.max(effectivePadTop, h - effectivePadBottom - totalH)
          : Math.max(effectivePadTop, effectivePadTop + (h - effectivePadTop - effectivePadBottom - totalH) / 2)

    const contentOverflow = totalH > availableH + 0.5
    const maxScroll = Math.max(0, totalH - availableH)
    const scrollOffset = Math.max(0, Math.min(maxScroll, legendScrollRef.current))
    const showScrollbar =
      contentOverflow && legendScrollable && (!legendAutoHideScrollbar || legendHovered)
    const scaleFactor = Math.max(0.25, Number(canvasScale) || 1)
    const visualScrollbarWidthCanvas = scrollbarWidthAbsolute ? visualScrollbarWidth * scaleFactor : visualScrollbarWidth
    const scrollbarRight = padRight + scrollbarGap
    const scrollbarX = w - scrollbarRight - visualScrollbarWidthCanvas
    const scrollbarTrackH = Math.max(0, availableH - scrollTrackExtend * 2)
    const scrollbarThumbH = Math.min(scrollbarTrackH, Math.max(16, scrollbarTrackH * (availableH / Math.max(1, totalH))))
    const scrollbarTrackX = scrollbarX
    const applyLegendScroll = (next: number) => {
      const clamped = Math.max(0, Math.min(maxScroll, next))
      legendScrollRef.current = clamped
      setLegendTick((v) => v + 1)
    }
    const stopLegendMomentum = () => {
      if (legendRafRef.current !== null) {
        window.cancelAnimationFrame(legendRafRef.current)
        legendRafRef.current = null
      }
    }
    const startLegendMomentum = (initialVelocity: number) => {
      stopLegendMomentum()
      let velocity = initialVelocity
      const step = () => {
        if (Math.abs(velocity) < 0.15) {
          legendRafRef.current = null
          return
        }
        applyLegendScroll(legendScrollRef.current + velocity)
        velocity *= 0.92
        legendRafRef.current = window.requestAnimationFrame(step)
      }
      legendRafRef.current = window.requestAnimationFrame(step)
    }

    const tooltipBgWidthFallback = (text: string, size: number) => Math.max(36, text.length * size * 0.62 + 12)

    const renderIcon = (col: string, keyPrefix: string, itemIcon?: string) => {
      const fill = isDisabled ? iconDisabledColor : col
      const opacity = iconBlend ? 1 : 0.6
      const iconImage = itemIcon ? getCachedHtmlImage(itemIcon) : legendIconImage
      if (iconImage) {
        return (
          <KonvaImage
            key={`${keyPrefix}-image`}
            image={iconImage}
            width={iconW}
            height={iconH}
            opacity={opacity}
          />
        )
      }
      if (iconShape === 'circle') {
        const r = Math.min(iconW, iconH) / 2
        return (
          <Circle
            key={`${keyPrefix}-circle`}
            x={iconW / 2}
            y={iconH / 2}
            radius={r}
            fill={fill}
            opacity={opacity}
          />
        )
      }
      if (iconShape === 'line') {
        return (
          <Line
            key={`${keyPrefix}-line`}
            points={[0, iconH / 2, iconW, iconH / 2]}
            stroke={fill}
            strokeWidth={Math.max(1.5, iconH * 0.28)}
            lineCap="round"
            opacity={opacity}
          />
        )
      }
      return (
        <Rect
          key={`${keyPrefix}-rect`}
          x={0}
          y={0}
          width={iconW}
          height={iconH}
          cornerRadius={iconShape === 'roundRect' ? iconRadius : 0}
          fill={fill}
          opacity={opacity}
        />
      )
    }

    return (
      <Group
        {...commonProps}
        name={wc.legendThemeClass ? String(wc.legendThemeClass) : ((commonProps as Record<string, unknown>).name as string | undefined)}
        onMouseEnter={(e) => {
          setLegendHovered(true)
          const handler = commonProps.onMouseEnter as ((event: Konva.KonvaEventObject<MouseEvent>) => void) | undefined
          handler?.(e)
        }}
        onMouseLeave={(e) => {
          setLegendHovered(false)
          const handler = commonProps.onMouseLeave as ((event: Konva.KonvaEventObject<MouseEvent>) => void) | undefined
          handler?.(e)
        }}
        onWheel={(e) => {
          if (!legendScrollable || maxScroll <= 0) return
          if (legendStopPropagation) e.cancelBubble = true
          e.evt.preventDefault()
          stopLegendMomentum()
          applyLegendScroll(legendScrollRef.current + e.evt.deltaY * legendScrollSpeed)
        }}
        onMouseDown={(e) => {
          if (!legendPannable || maxScroll <= 0) return
          if (legendStopPropagation) e.cancelBubble = true
          stopLegendMomentum()
          legendDragRef.current = { active: true, lastY: e.evt.clientY, lastTime: performance.now(), velocity: 0 }
        }}
        onMouseMove={(e) => {
          const drag = legendDragRef.current
          if (!drag?.active || !legendPannable || maxScroll <= 0) return
          const now = performance.now()
          const dy = e.evt.clientY - drag.lastY
          const dt = Math.max(1, now - drag.lastTime)
          drag.velocity = (dy / dt) * 16.6667
          drag.lastY = e.evt.clientY
          drag.lastTime = now
          applyLegendScroll(legendScrollRef.current - dy / scaleFactor)
        }}
        onMouseUp={() => {
          const drag = legendDragRef.current
          if (drag?.active && legendMomentumScroll && Math.abs(drag.velocity) > 0.15) {
            startLegendMomentum(-drag.velocity / scaleFactor)
          }
          if (drag) drag.active = false
          legendDragRef.current = null
        }}
      >
        <Rect
          width={w}
          height={h}
          cornerRadius={Math.max(0, node.cornerRadius ?? 0)}
          fill={node.fill || '#ffffff'}
          stroke={node.stroke || '#ffffff'}
          strokeWidth={Math.max(0, node.strokeWidth ?? 0)}
          dash={legendBorderDash}
          dashOffset={legendBorderDashOffset}
        />
        <Group clipX={0} clipY={effectivePadTop} clipWidth={w} clipHeight={availableH}>
        {rows.map((row, ri) => {
          const rowW = row.reduce((sum, it) => sum + it.itemW, 0) + Math.max(0, row.length - 1) * hGap
          const rowH = Math.max(...row.map((it) => it.itemH))
          let cursorX =
            textAlign === 'center'
              ? Math.max(padLeft, (w - rowW) / 2)
              : textAlign === 'right'
                ? Math.max(padLeft, w - padRight - rowW)
                : padLeft
          const rowY = startY - scrollOffset + rows.slice(0, ri).reduce((sum, r) => sum + Math.max(...r.map((it) => it.itemH)) + vGap, 0)
          return row.map((it) => {
            const ix = cursorX
            cursorX += it.itemW + hGap
            const itemY = rowY + (rowH - it.itemH) / 2
            const col = palette[it.idx % palette.length]!
            const hiddenKey = `${it.idx}:${it.lbl}`
            const itemHidden = Boolean(legendHiddenKeys[hiddenKey])
            const itemTextCol = itemHidden && !isDisabled ? iconDisabledColor : txtCol
            const itemIconCol = itemHidden && !isDisabled ? iconDisabledColor : col
            const customEllipsis = String(wc.legendLabelEllipsis ?? '').trim()
            const displayText = (() => {
              if (overflow !== 'ellipsis' || !customEllipsis) return it.display
              const roughWidth = (value: string) => {
                let width = 0
                for (const ch of value) width += ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.62
                return width
              }
              const maxW = labelWidth > 0 ? labelWidth : it.textW
              if (roughWidth(it.display) <= maxW) return it.display
              let text = it.display
              while (text.length > 0 && roughWidth(text + customEllipsis) > maxW) text = text.slice(0, -1)
              return text + customEllipsis
            })()
            const labelBoxX =
              iconPos === 'right'
                ? itemPadding
                : iconPos === 'top' || iconPos === 'bottom'
                  ? itemPadding + (Math.max(iconW, it.textW) - it.textW) / 2
                  : itemPadding + iconW + iconGap
            const labelBoxY =
              iconPos === 'top'
                ? itemPadding + iconH + iconGap
                : iconPos === 'bottom'
                  ? itemPadding
                  : itemPadding + (it.itemH - itemPadding * 2 - it.textH) / 2
            const iconX =
              iconPos === 'right'
                ? it.itemW - itemPadding - iconW + iconOffX
                : iconPos === 'top' || iconPos === 'bottom'
                  ? itemPadding + (Math.max(iconW, it.textW) - iconW) / 2 + iconOffX
                  : itemPadding + iconOffX
            const iconY =
              iconPos === 'bottom'
                ? it.itemH - itemPadding - iconH + iconOffY
                : iconPos === 'top'
                  ? itemPadding + iconOffY
                  : itemPadding + (it.itemH - itemPadding * 2 - iconH) / 2 + iconOffY
            const tooltipCode = (wc.legendToolTipFormatterCode ?? '').trim()
            let tooltipText = (wc.legendToolTipFormatter ?? it.display).replace(/\{a\}|\{name\}/g, it.lbl)
            if (tooltipCode) {
              try {
                const fn = new Function('item', 'index', tooltipCode)
                const res = fn({ name: it.lbl, label: it.lbl, index: it.idx }, it.idx)
                if (res !== undefined && res !== null) tooltipText = String(res)
              } catch (error) {
                console.warn('[legend] tooltip formatter failed:', error)
              }
            }
            let tooltipSize: { width: number; height: number } | null = null
            const tooltipSizeCode = (wc.legendToolTipSizeCode ?? '').trim()
            if (tooltipSizeCode) {
              try {
                const fn = new Function('item', 'index', tooltipSizeCode)
                const res = fn({ name: it.lbl, label: it.lbl, index: it.idx }, it.idx)
                if (typeof res === 'number' && res > 0) tooltipSize = { width: res, height: res }
                else if (res && typeof res === 'object') {
                  const width = Number((res as Record<string, unknown>).width)
                  const height = Number((res as Record<string, unknown>).height)
                  if (Number.isFinite(width) && Number.isFinite(height)) tooltipSize = { width, height }
                }
              } catch (error) {
                console.warn('[legend] tooltip size function failed:', error)
              }
            }
            let tooltipBackground = '#0f172a'
            let tooltipTextColor = '#f8fafc'
            let tooltipBorderColor = '#38bdf8'
            const tooltipAttrCode = (wc.legendToolTipAttrCode ?? '').trim()
            if (tooltipAttrCode) {
              try {
                const fn = new Function('item', 'index', tooltipAttrCode)
                const res = fn({ name: it.lbl, label: it.lbl, index: it.idx }, it.idx)
                if (res && typeof res === 'object') {
                  const attrs = res as Record<string, unknown>
                  if (typeof attrs.background === 'string') tooltipBackground = attrs.background
                  if (typeof attrs.borderColor === 'string') tooltipBorderColor = attrs.borderColor
                  if (typeof attrs.color === 'string') tooltipTextColor = attrs.color
                  if (attrs.width !== undefined || attrs.height !== undefined) {
                    const width = attrs.width !== undefined ? Number(attrs.width) : tooltipSize?.width
                    const height = attrs.height !== undefined ? Number(attrs.height) : tooltipSize?.height
                    if (Number.isFinite(width) || Number.isFinite(height)) {
                      tooltipSize = {
                        width: Number.isFinite(width) && Number(width) > 0 ? Number(width) : (tooltipSize?.width ?? tooltipBgWidthFallback(tooltipText, fontSize)),
                        height: Number.isFinite(height) && Number(height) > 0 ? Number(height) : (tooltipSize?.height ?? Math.max(20, fontSize + 8)),
                      }
                    }
                  }
                }
              } catch (error) {
                console.warn('[legend] tooltip attr function failed:', error)
              }
            }
            const tooltipBgWidth = tooltipSize?.width ?? Math.max(36, tooltipText.length * fontSize * 0.62 + 12)
            const tooltipBgHeight = tooltipSize?.height ?? Math.max(20, fontSize + 8)
            const itemTextWrap =
              overflow === 'break' || overflow === 'breakWord' ? (overflow === 'break' ? 'char' : 'word') : 'none'
            return (
              <Group
                key={`${it.lbl}-${it.idx}`}
                x={ix}
                y={itemY}
                onMouseEnter={(e) => {
                  const group = e.currentTarget as Konva.Group
                  const bg = group.findOne('.legend-item-bg') as Konva.Rect | undefined
                  if (bg) {
                    bg.setAttr('fill', hoverBackground)
                    if (hoverBorderColor) {
                      bg.setAttr('stroke', hoverBorderColor)
                      bg.setAttr('strokeWidth', Math.max(1, labelBorderWidth))
                    }
                  }
                  const label = group.findOne('.legend-label') as Konva.Text | undefined
                  if (label) label.setAttr('fill', itemHidden ? itemTextCol : hoverTextColor)
                  if (tooltipEnabled) {
                    const tip = group.findOne('.legend-tooltip') as Konva.Group | undefined
                    if (tip) {
                      tip.visible(true)
                      const tipBg = tip.findOne('.legend-tooltip-bg') as Konva.Rect | undefined
                      if (tipBg) tipBg.width(Math.min(w - ix - 8, Math.max(36, tooltipText.length * fontSize * 0.62 + 12)))
                    }
                  }
                  e.currentTarget.getLayer()?.batchDraw()
                }}
                onMouseLeave={(e) => {
                  const group = e.currentTarget as Konva.Group
                  const bg = group.findOne('.legend-item-bg') as Konva.Rect | undefined
                  if (bg) {
                    bg.setAttr('fill', itemBackground ?? 'transparent')
                    bg.setAttr('stroke', labelBorderWidth > 0 ? labelBorderColor : 'transparent')
                    bg.setAttr('strokeWidth', labelBorderWidth)
                  }
                  const label = group.findOne('.legend-label') as Konva.Text | undefined
                  if (label) label.setAttr('fill', itemTextCol)
                  if (tooltipEnabled) {
                    const tip = group.findOne('.legend-tooltip') as Konva.Group | undefined
                    if (tip) tip.visible(false)
                  }
                  e.currentTarget.getLayer()?.batchDraw()
                }}
                onClick={(e) => {
                  if (mode === 'preview') {
                    e.cancelBubble = true
                    if (legendVisibleToggle) {
                      setLegendHiddenKeys((prev) => ({ ...prev, [hiddenKey]: !prev[hiddenKey] }))
                    }
                    runLegendHandle(it.lbl, it.idx)
                  }
                }}
              >
                <Rect
                  name="legend-item-bg"
                  width={it.itemW}
                  height={it.itemH}
                  fill={itemBackground ?? 'transparent'}
                  {...(itemBackgroundImage
                    ? { fillPatternImage: itemBackgroundImage, fillPriority: 'pattern' as const }
                    : {})}
                  stroke={labelBorderWidth > 0 ? labelBorderColor : 'transparent'}
                  strokeWidth={labelBorderWidth > 0 ? labelBorderWidth : 0}
                  listening
                />
                <Group x={iconX} y={iconY} listening={false}>
                  {renderIcon(itemIconCol, `icon-${it.idx}`, it.icon)}
                </Group>
                {labelBg || labelBorderWidth > 0 ? (
                  <Rect
                    x={labelBoxX}
                    y={labelBoxY}
                    width={it.textW + labelPad * 2}
                    height={it.textH + labelPad * 2}
                    cornerRadius={labelCornerRadius}
                    fill={labelBg || 'transparent'}
                    stroke={labelBorderWidth > 0 ? labelBorderColor : undefined}
                    strokeWidth={labelBorderWidth}
                    dash={labelBorderDash}
                    dashOffset={labelBorderDashOffset}
                    listening={false}
                  />
                ) : null}
                <Text
                  name="legend-label"
                  x={labelBoxX + labelPad}
                  y={labelBoxY + labelPad}
                  width={Math.max(4, it.textW + labelPad * 2 - labelPad * 2)}
                  height={it.textH}
                  verticalAlign="middle"
                  text={displayText}
                  fill={itemTextCol}
                  fontSize={fontSize}
                  fontFamily={fontFamily}
                  fontStyle={fontStyleValue}
                  lineHeight={lineHeight}
                  ellipsis={overflow === 'ellipsis'}
                  wrap={itemTextWrap}
                  listening={false}
                />
                {tooltipEnabled ? (
                  <Group name="legend-tooltip" x={it.itemW - 2} y={-28} visible={false} listening={false}>
                    {tooltipImage ? (
                      <KonvaImage image={tooltipImage} x={0} y={-14} width={20} height={20} />
                    ) : null}
                    <Rect
                      name="legend-tooltip-bg"
                      x={tooltipImage ? 24 : 0}
                      y={-2}
                      width={tooltipBgWidth}
                      height={tooltipBgHeight}
                      cornerRadius={4}
                      fill={tooltipBackground}
                      stroke={tooltipBorderColor}
                      strokeWidth={1}
                    />
                    <Text
                      x={(tooltipImage ? 24 : 0) + 6}
                      y={2}
                      width={Math.max(24, tooltipText.length * fontSize * 0.62)}
                      height={Math.max(16, fontSize + 4)}
                      text={tooltipText}
                      fill={tooltipTextColor}
                      fontSize={Math.max(9, fontSize - 1)}
                      ellipsis
                      wrap="none"
                      listening={false}
                    />
                  </Group>
                ) : null}
              </Group>
            )
          })
        })}
        </Group>
        {showScrollbar ? (
          <Group listening={false}>
            {scrollTrackColor ? (
              <Rect
                x={scrollbarTrackX}
                y={effectivePadTop - scrollTrackExtend}
                width={visualScrollbarWidthCanvas}
                height={availableH + scrollTrackExtend * 2}
                cornerRadius={scrollTrackRadius}
                fill={scrollTrackColor}
              />
            ) : null}
            <Rect
              x={scrollbarTrackX}
              y={effectivePadTop - scrollTrackExtend + (maxScroll > 0 ? (scrollOffset / maxScroll) * Math.max(0, scrollbarTrackH - scrollbarThumbH) : 0)}
              width={visualScrollbarWidthCanvas}
              height={scrollbarThumbH}
              cornerRadius={scrollTrackRadius}
              fill={scrollbarColor}
            />
          </Group>
        ) : null}
      </Group>
    )
  }

  if (node.type === 'iframe2d' || node.type === 'video2d') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={8} fill="#020617" stroke={node.stroke} strokeWidth={1.5} />
        <Rect width={w} height={26} cornerRadius={[8, 8, 0, 0]} fill="#1e293b" />
        <Text x={10} y={6} text={node.text ?? (node.type === 'video2d' ? '2D 监控视频窗口' : '内嵌网页 (Iframe)')} fill="#e2e8f0" fontSize={11} fontStyle="bold" />
        <Text x={0} y={26} width={w} height={h - 26} align="center" verticalAlign="middle" text={node.mediaUrl ? node.mediaUrl : '预览态加载真实内容（右侧可配 URL）'} fill="#64748b" fontSize={11} />
      </Group>
    )
  }

  if (node.type === 'audio2d') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={8} fill="#0f172a" stroke={node.stroke} strokeWidth={1.5} />
        <Text width={w} height={h} align="center" verticalAlign="middle" text={node.checked ? `🔊 ${node.text ?? '告警语音播报'}` : `🔇 ${node.text ?? '已静音'}`} fill={node.checked ? '#34d399' : '#94a3b8'} fontSize={12} fontStyle="bold" />
      </Group>
    )
  }

  if (node.type === 'panel-kpi') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={10} fill="#0f172a" stroke="#1e293b" strokeWidth={1.5} />
        <Rect width={w} height={4} cornerRadius={[10, 10, 0, 0]} fill={node.stroke} />
        <Text x={14} y={14} text={node.text ?? '实时总负荷'} fill="#94a3b8" fontSize={12} />
        <Text x={14} y={36} text={`${node.value * 6.2 | 0} kW`} fill="#f8fafc" fontSize={26} fontStyle="bold" />
        <Text x={14} y={h - 22} text="▲ 环比 +4.2%  ·  运行正常" fill="#34d399" fontSize={11} />
      </Group>
    )
  }

  if (node.type === 'panel-status') {
    const pct = Math.max(0, Math.min(100, node.value))
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={10} fill="#0f172a" stroke="#334155" strokeWidth={1.5} />
        <Circle x={18} y={20} radius={5} fill="#22c55e" />
        <Text x={30} y={14} text={node.text ?? '1# 制冷机组'} fill="#f8fafc" fontSize={13} fontStyle="bold" />
        <Text x={14} y={42} text={`当前负载：${pct}%   |   出水温度：7.2℃`} fill="#94a3b8" fontSize={11} />
        <Rect x={14} y={h - 22} width={w - 28} height={8} cornerRadius={4} fill="#1e293b" />
        <Rect x={14} y={h - 22} width={((w - 28) * pct) / 100} height={8} cornerRadius={4} fill={node.stroke} />
      </Group>
    )
  }

  if (node.type === 'panel-alarm') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={10} fill="#0f172a" stroke="#ef4444" strokeWidth={1.2} />
        <Rect width={w} height={30} cornerRadius={[10, 10, 0, 0]} fill="rgba(239,68,68,0.18)" />
        <Text x={12} y={9} text={node.text ?? '实时告警动态 (2)'} fill="#fca5a5" fontSize={12} fontStyle="bold" />
        <Text x={12} y={40} text="● [高] 2# 冷机回水温度偏高 14.8℃" fill="#f87171" fontSize={11} />
        <Text x={12} y={64} text="● [中] B 栋配电柜负载超 85%" fill="#fbbf24" fontSize={11} />
        <Text x={12} y={88} text="● [低] 3F 传感器电池电量低" fill="#94a3b8" fontSize={11} />
      </Group>
    )
  }

  if (node.type === 'panel-header') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={8} fill="#0b1220" stroke={node.stroke} strokeWidth={1.5} />
        <Line points={[16, h / 2, w * 0.22, h / 2]} stroke={node.stroke} strokeWidth={2} />
        <Line points={[w * 0.78, h / 2, w - 16, h / 2]} stroke={node.stroke} strokeWidth={2} />
        <Text width={w} height={h} align="center" verticalAlign="middle" text={node.text ?? '智慧园区数字孪生运营总览'} fill="#f8fafc" fontSize={18} fontStyle="bold" />
      </Group>
    )
  }

  if (node.type === 'panel-split') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={10} fill="#0f172a" stroke="#334155" strokeWidth={1.5} />
        <Rect width={w} height={30} cornerRadius={[10, 10, 0, 0]} fill="#1e293b" />
        <Text x={12} y={8} text={node.text ?? '双区监控容器'} fill="#e2e8f0" fontSize={12} fontStyle="bold" />
        <Line points={[w / 2, 36, w / 2, h - 8]} stroke="#334155" strokeWidth={1} dash={[4, 4]} />
      </Group>
    )
  }

  if (node.type === 'gauge') {
    const cfg = node.chartConfig ?? {}
    const minV = node.minValue ?? 0
    const maxV = Math.max(minV + 1, node.maxValue ?? 100)
    const ratio = Math.max(0, Math.min(1, (node.value - minV) / (maxV - minV)))
    const cx = w / 2
    const cy = cfg.gaugeShowReadout === false ? h * 0.5 : h * 0.54
    const r = Math.min(w, h) * 0.44
    const startAngle = cfg.startAngle ?? 150
    const endAngle = cfg.endAngle ?? 390
    const sweepAngle = endAngle - startAngle
    const clockwise = cfg.gaugeClockwise !== false
    const unit = node.unit ?? '%'
    const hasBg = Boolean(node.fill && node.fill !== 'transparent' && node.fill !== 'none')

    const degToRad = (deg: number) => (deg * Math.PI) / 180
    const valToDeg = (v: number) => {
      const f = Math.max(0, Math.min(1, (v - minV) / (maxV - minV)))
      return clockwise ? startAngle + sweepAngle * f : endAngle - sweepAngle * f
    }

    const lineLayers =
      cfg.gaugeLines !== undefined
        ? cfg.gaugeLines
        : [
            {
              radius: 100,
              width: cfg.lineWidth ?? 10,
              color: cfg.gaugeTrackColor ?? 'rgba(148,163,184,0.16)',
              cap: 'round' as const,
              fitValueColor: Boolean(cfg.gaugeFitValueColor),
              splitSegments: cfg.gaugeSplitSegments ?? [],
            },
          ]

    const resolveColorFromLines = (val: number): string | undefined => {
      for (const ln of lineLayers) {
        if (ln.fitValueColor || cfg.gaugeFitValueColor) {
          const segs = ln.splitSegments ?? []
          if (segs.length > 0) {
            for (const seg of segs) {
              if (val <= seg.to) return seg.color
            }
            return segs[segs.length - 1]?.color
          }
          if (ln.fitValueColor) return ln.color
        }
      }
      return undefined
    }

    const fitColor = resolveColorFromLines(node.value)
    const activeAccent = fitColor ?? cfg.gaugeValueLineColor ?? effectiveStroke ?? '#38bdf8'
    const pointerColor = fitColor ?? cfg.gaugePointerColor ?? '#f8fafc'

    const showValLine = cfg.gaugeValueLineVisible !== false
    const valLineR = r * ((cfg.gaugeValueLineRadius ?? 100) / 100)
    const valLineW = cfg.gaugeValueLineWidth ?? cfg.lineWidth ?? 10
    const valLineCap = cfg.gaugeValueLineCap ?? 'round'

    const tickLayers =
      cfg.gaugeTicks !== undefined
        ? cfg.gaugeTicks
        : [
            { position: 'inside' as const, radius: 86, interval: Math.max(1, Math.round((maxV - minV) / 5)), length: 9, width: 1.8, color: '#cbd5e1' },
            { position: 'inside' as const, radius: 86, interval: Math.max(1, Math.round((maxV - minV) / 20)), length: 5, width: 1, color: 'rgba(148,163,184,0.45)' },
          ]

    const iconTickLayers = cfg.gaugeIconTicks ?? []

    const labelLayers =
      cfg.gaugeLabels !== undefined
        ? cfg.gaugeLabels
        : cfg.gaugeShowScaleLabels === false
          ? []
          : [
              {
                radius: cfg.gaugeLabelRadius ?? 64,
                interval: Math.max(1, cfg.gaugeLabelInterval ?? Math.round((maxV - minV) / 5)),
                color: cfg.labelColor ?? '#94a3b8',
                fontSize: cfg.labelFontSize ?? 10,
                formatter: cfg.gaugeLabelFormatter ?? '{value}',
              },
            ]

    const showPointer = cfg.gaugeShowPointer !== false
    const ptrStyle = cfg.gaugePointerStyle ?? 'taper'
    const ptrLen = r * ((cfg.gaugePointerLength ?? 68) / 100)
    const ptrW = cfg.gaugePointerWidth ?? 4
    const ptrOffX = r * ((cfg.gaugePointerOffsetX ?? 0) / 100)
    const ptrOffY = cfg.gaugePointerOffsetY ?? 0
    const needleDeg = valToDeg(node.value)
    const showReadout = cfg.gaugeShowReadout !== false

    return (
      <Group {...commonProps}>
        {hasBg ? (
          <Rect width={w} height={h} cornerRadius={10} fill={effectiveFill} stroke={toGrayColor('rgba(148,163,184,0.22)', isGray)} strokeWidth={1} {...shapeShadowProps} />
        ) : (
          <Rect width={w} height={h} fill="transparent" />
        )}

        {/* 多层表盘弧线（支持平头/圆头/方头与每层独立分段色带） */}
        {lineLayers.map((ln, lIdx) => {
          const arcR = Math.max(2, r * (ln.radius / 100) - ln.width / 2)
          const cap = ln.cap ?? 'round'
          const segs = ln.splitSegments ?? []
          return (
            <Shape
              key={`gline-${lIdx}`}
              listening={false}
              sceneFunc={(ctx) => {
                ctx.save()
                ctx.lineCap = cap
                ctx.lineWidth = ln.width
                if (segs.length > 0) {
                  for (let si = 0; si < segs.length; si++) {
                    const seg = segs[si]
                    if (!seg) continue
                    const prevTo = si === 0 ? minV : (segs[si - 1]?.to ?? minV)
                    const a0 = degToRad(valToDeg(prevTo))
                    const a1 = degToRad(valToDeg(seg.to))
                    if (Math.abs(a1 - a0) < 0.0001) continue
                    ctx.beginPath()
                    ctx.strokeStyle = seg.color
                    ctx.arc(cx, cy, arcR, a0, a1, !clockwise)
                    ctx.stroke()
                  }
                } else {
                  ctx.beginPath()
                  ctx.strokeStyle = ln.color
                  ctx.arc(cx, cy, arcR, degToRad(startAngle), degToRad(endAngle), sweepAngle < 0)
                  ctx.stroke()
                }
                ctx.restore()
              }}
            />
          )
        })}

        {/* 独立数值进度弧（支持圆头/方头/平头 + 霓虹辉光） */}
        {showValLine && ratio > 0 ? (
          <Shape
            listening={false}
            sceneFunc={(ctx) => {
              const arcR = Math.max(2, valLineR - valLineW / 2)
              const aStart = degToRad(clockwise ? startAngle : endAngle)
              const aEnd = degToRad(needleDeg)
              if (Math.abs(aEnd - aStart) < 0.0001) return
              ctx.save()
              ctx.lineCap = valLineCap
              ctx.lineWidth = valLineW
              ctx.strokeStyle = activeAccent
              ctx.shadowColor = activeAccent
              ctx.shadowBlur = 10
              ctx.beginPath()
              ctx.arc(cx, cy, arcR, aStart, aEnd, !clockwise)
              ctx.stroke()
              ctx.restore()
            }}
          />
        ) : null}

        {/* 多层刻度线 (ticks) */}
        {cfg.gaugeShowTicks !== false
          ? tickLayers.map((layer, lIdx) => {
              const baseR = r * (layer.radius / 100)
              const step = Math.max(0.5, layer.interval)
              const lines: number[][] = []
              for (let v = minV; v <= maxV + 0.0001; v += step) {
                const rad = degToRad(valToDeg(v))
                const rIn = layer.position === 'outside' ? baseR : baseR - layer.length
                const rOut = layer.position === 'outside' ? baseR + layer.length : baseR
                lines.push([cx + Math.cos(rad) * rIn, cy + Math.sin(rad) * rIn, cx + Math.cos(rad) * rOut, cy + Math.sin(rad) * rOut])
                if (lines.length > 120) break
              }
              return lines.map((pts, i) => (
                <Line key={`tk-${lIdx}-${i}`} points={pts} stroke={layer.color} strokeWidth={layer.width} listening={false} />
              ))
            })
          : null}

        {/* 多层图标刻度 (iconTicks) */}
        {iconTickLayers.map((layer, lIdx) => {
          const baseR = r * (layer.radius / 100)
          const step = Math.max(0.5, layer.interval)
          const items: Array<{ x: number; y: number; deg: number }> = []
          for (let v = minV; v <= maxV + 0.0001; v += step) {
            const deg = valToDeg(v)
            const rad = degToRad(deg)
            items.push({ x: cx + Math.cos(rad) * baseR, y: cy + Math.sin(rad) * baseR, deg })
            if (items.length > 80) break
          }
          const half = layer.size / 2
          return items.map((pt, i) => {
            const rot = layer.autoRotate !== false ? pt.deg + 90 : 0
            if (layer.icon === 'circle') {
              return <Circle key={`itk-${lIdx}-${i}`} x={pt.x} y={pt.y} radius={half} fill={layer.color} listening={false} />
            }
            if (layer.icon === 'rect') {
              return <Rect key={`itk-${lIdx}-${i}`} x={pt.x} y={pt.y} width={layer.size} height={layer.size} offsetX={half} offsetY={half} rotation={rot} fill={layer.color} listening={false} />
            }
            if (layer.icon === 'diamond') {
              return <RegularPolygon key={`itk-${lIdx}-${i}`} x={pt.x} y={pt.y} sides={4} radius={half * 1.15} rotation={rot} fill={layer.color} listening={false} />
            }
            if (layer.icon === 'triangle') {
              return <RegularPolygon key={`itk-${lIdx}-${i}`} x={pt.x} y={pt.y} sides={3} radius={half * 1.2} rotation={rot} fill={layer.color} listening={false} />
            }
            return <Star key={`itk-${lIdx}-${i}`} x={pt.x} y={pt.y} numPoints={5} innerRadius={half * 0.5} outerRadius={half * 1.15} rotation={rot} fill={layer.color} listening={false} />
          })
        })}

        {/* 多层圆弧刻度数字 (labels，兼容 {value} 与 {a}) */}
        {labelLayers.map((layer, lIdx) => {
          const lblR = r * (layer.radius / 100)
          const step = Math.max(0.5, layer.interval)
          const items: Array<{ x: number; y: number; text: string }> = []
          for (let v = minV; v <= maxV + 0.0001; v += step) {
            const clamped = Math.min(maxV, Math.round(v * 100) / 100)
            const rad = degToRad(valToDeg(clamped))
            const tpl = layer.formatter?.trim() || '{value}'
            const txt = tpl.replace(/\{value\}/g, String(clamped)).replace(/\{a\}/g, String(clamped))
            items.push({ x: cx + Math.cos(rad) * lblR, y: cy + Math.sin(rad) * lblR, text: txt })
            if (items.length > 48) break
          }
          return items.map((lbl, i) => (
            <Text
              key={`lbl-${lIdx}-${i}`}
              x={lbl.x - 20}
              y={lbl.y - layer.fontSize / 2}
              width={40}
              align="center"
              text={lbl.text}
              fill={layer.color}
              fontSize={layer.fontSize}
              listening={false}
            />
          ))
        })}

        {/* 指针与中心轴帽（支持 4 种样式与 X/Y 偏移） */}
        {showPointer ? (
          <Group x={cx} y={cy} rotation={needleDeg} listening={false}>
            {ptrStyle === 'triangle' ? (
              <Line
                points={[ptrOffX + ptrLen, ptrOffY, ptrOffX + ptrLen - Math.max(8, ptrW * 2.2), ptrOffY - ptrW, ptrOffX + ptrLen - Math.max(8, ptrW * 2.2), ptrOffY + ptrW]}
                closed
                fill={pointerColor}
                shadowColor={activeAccent}
                shadowBlur={6}
              />
            ) : ptrStyle === 'needle' ? (
              <Line
                points={[ptrOffX - 8, ptrOffY, ptrOffX + ptrLen, ptrOffY]}
                stroke={pointerColor}
                strokeWidth={Math.max(1.5, ptrW * 0.6)}
                lineCap="round"
                shadowColor={activeAccent}
                shadowBlur={6}
              />
            ) : ptrStyle === 'arrow' ? (
              <Line
                points={[
                  ptrOffX - 8,
                  ptrOffY - ptrW * 0.35,
                  ptrOffX + ptrLen - Math.max(8, ptrW * 2),
                  ptrOffY - ptrW * 0.35,
                  ptrOffX + ptrLen - Math.max(8, ptrW * 2),
                  ptrOffY - ptrW * 1.15,
                  ptrOffX + ptrLen,
                  ptrOffY,
                  ptrOffX + ptrLen - Math.max(8, ptrW * 2),
                  ptrOffY + ptrW * 1.15,
                  ptrOffX + ptrLen - Math.max(8, ptrW * 2),
                  ptrOffY + ptrW * 0.35,
                  ptrOffX - 8,
                  ptrOffY + ptrW * 0.35,
                ]}
                closed
                fill={pointerColor}
                shadowColor={activeAccent}
                shadowBlur={6}
              />
            ) : (
              <Line
                points={[ptrOffX + ptrLen, ptrOffY, ptrOffX, ptrOffY + ptrW, ptrOffX - 8, ptrOffY, ptrOffX, ptrOffY - ptrW]}
                closed
                fill={pointerColor}
                shadowColor={activeAccent}
                shadowBlur={6}
              />
            )}
            {ptrStyle !== 'triangle' && ptrOffX === 0 && ptrOffY === 0 ? (
              <Circle x={0} y={0} radius={Math.max(4, ptrW * 1.1)} fill="#0f172a" stroke={activeAccent} strokeWidth={2.5} />
            ) : null}
          </Group>
        ) : null}

        {showReadout ? (() => {
          const valFs = Math.max(14, Math.round(r * 0.3))
          const unitFs = node.widgetConfig?.unitFontSize
          if (unit && unitFs) {
            const valStr = String(node.value)
            const valW = valStr.length * valFs * 0.62
            const unitW = unit.length * unitFs * 0.68
            const totalW = valW + unitW + 2
            const startX = (w - totalW) / 2
            const baseY = cy + r * 0.36
            return (
              <>
                <Text x={startX} y={baseY} width={valW + 4} align="right" text={valStr} fill="#f8fafc" fontSize={valFs} fontStyle="bold" listening={false} />
                <Text x={startX + valW + 4} y={baseY + Math.max(0, (valFs - unitFs) * 0.72)} width={unitW + 8} align="left" text={unit} fill="#cbd5e1" fontSize={unitFs} fontStyle="bold" listening={false} />
                {node.text ? <Text x={0} y={h - 18} width={w} align="center" text={node.text} fill="#94a3b8" fontSize={11} listening={false} /> : null}
              </>
            )
          }
          return (
            <>
              <Text x={0} y={cy + r * 0.36} width={w} align="center" text={`${node.value}${unit}`} fill="#f8fafc" fontSize={valFs} fontStyle="bold" listening={false} />
              {node.text ? <Text x={0} y={h - 18} width={w} align="center" text={node.text} fill="#94a3b8" fontSize={11} listening={false} /> : null}
            </>
          )
        })() : null}
      </Group>
    )
  }

  if (node.type === 'ring-progress' || node.type === 'progress') {
    const cfg = node.chartConfig ?? {}
    const effectiveType = cfg.progressType ?? (node.type === 'ring-progress' ? 'circle' : 'line')
    const isValueMode = (cfg.progressValueMode ?? 'percent') === 'value'
    const maxV = Math.max(1, node.maxValue ?? 100)
    const ratio = isValueMode
      ? Math.max(0, Math.min(1, (node.value || 0) / maxV))
      : Math.max(0, Math.min(1, (node.value || 0) / 100))
    const successRaw = cfg.successValue ?? 0
    const successRatio =
      successRaw > 0
        ? isValueMode
          ? Math.max(0, Math.min(1, successRaw / maxV))
          : Math.max(0, Math.min(1, successRaw / 100))
        : 0
    const successColor = cfg.successColor ?? '#22c55e'
    const rawNum = isValueMode ? node.value : Math.round(ratio * 100)
    const defaultLabel = isValueMode ? `${rawNum}/${maxV}` : `${rawNum}%`
    const formattedVal = cfg.valueFormatter
      ? cfg.valueFormatter.replace('{a}', String(rawNum)).replace('{b}', String(maxV))
      : defaultLabel
    const trackColor = cfg.gaugeTrackColor ?? 'rgba(148,163,184,0.18)'
    const labelColor = cfg.labelColor ?? '#f8fafc'
    const hasBg = Boolean(node.fill && node.fill !== 'transparent' && node.fill !== 'none')

    // 环形 / 仪表盘进度条渲染（支持半径%、放射状条纹、圆头端点、缺口方向、顺逆时针、第二段完成值）
    if (effectiveType === 'circle' || effectiveType === 'dashboard') {
      const cx = w / 2
      const cy = node.text ? h * 0.45 : h / 2
      const radiusPct = Math.max(40, Math.min(96, cfg.ringRadius ?? 84)) / 100
      const r = (Math.min(w, h) / 2) * radiusPct
      const backW = cfg.backLineWidth ?? cfg.lineWidth ?? 10
      const progW = cfg.lineWidth ?? 10
      const isDashboard = effectiveType === 'dashboard'
      const openAngle = Math.max(20, Math.min(240, cfg.dashboardOpenAngle ?? 90))
      const fullSweep = isDashboard ? 360 - openAngle : 360
      const dirBase: Record<string, number> = { bottom: 90, top: -90, left: 180, right: 0 }
      const autoStart = isDashboard ? (dirBase[cfg.dashboardOpenDirection ?? 'bottom'] ?? 90) + openAngle / 2 : -90
      const startAngle = !isDashboard && cfg.startAngle !== undefined ? cfg.startAngle : autoStart
      const clockwise = isDashboard ? true : cfg.ringClockwise !== false
      const roundCap = cfg.roundLinecap !== false
      const showVal = cfg.showValueLabel !== false
      const fontSize = cfg.labelFontSize ?? Math.max(14, Math.round(r * 0.36))
      const progAngle = fullSweep * ratio
      const succAngle = fullSweep * successRatio
      const progStart = clockwise ? startAngle : startAngle + fullSweep - progAngle
      const succStart = clockwise ? startAngle : startAngle + fullSweep - succAngle

      const stripe = Boolean(cfg.progressStripe)
      const stripeBack = Boolean(cfg.progressStripeBack)
      const stripeW = Math.max(2, cfg.progressStripeWidth ?? 6)
      const gapDeg = Math.max(2, cfg.stripeGapAngle ?? 6)
      const segDeg = Math.max(2, (stripeW / Math.max(12, r)) * (180 / Math.PI))
      const stepDeg = segDeg + gapDeg
      const totalSegs = stripe || stripeBack ? Math.floor(fullSweep / stepDeg) : 0
      const midR = Math.max(4, r - progW / 2)
      const capPt = (deg: number) => {
        const rad = (deg * Math.PI) / 180
        return { x: cx + Math.cos(rad) * midR, y: cy + Math.sin(rad) * midR }
      }
      const pStartPt = capPt(progStart)
      const pEndPt = capPt(progStart + progAngle)

      return (
        <Group {...commonProps}>
          {hasBg ? (
            <Rect width={w} height={h} cornerRadius={10} fill={effectiveFill} stroke={toGrayColor('rgba(148,163,184,0.22)', isGray)} strokeWidth={1} {...shapeShadowProps} />
          ) : (
            <Rect width={w} height={h} fill="transparent" />
          )}
          <Circle x={cx} y={cy} radius={r + 3} stroke="rgba(56,189,248,0.18)" strokeWidth={1} dash={[4, 4]} />
          {stripeBack ? (
            Array.from({ length: totalSegs }).map((_, idx) => (
              <Arc
                key={`rbg-${idx}`}
                x={cx}
                y={cy}
                innerRadius={Math.max(4, r - backW)}
                outerRadius={r}
                angle={segDeg}
                rotation={startAngle + idx * stepDeg}
                fill={trackColor}
              />
            ))
          ) : (
            <Arc x={cx} y={cy} innerRadius={Math.max(4, r - backW)} outerRadius={r} angle={fullSweep} rotation={startAngle} fill={trackColor} />
          )}
          {stripe ? (
            Array.from({ length: totalSegs }).map((_, idx) => {
              const offsetDeg = idx * stepDeg
              if (offsetDeg >= progAngle) return null
              const rot = clockwise ? startAngle + offsetDeg : startAngle + fullSweep - offsetDeg - segDeg
              return (
                <Arc
                  key={`rfg-${idx}`}
                  x={cx}
                  y={cy}
                  innerRadius={Math.max(4, r - progW)}
                  outerRadius={r}
                  angle={Math.min(segDeg, progAngle - offsetDeg)}
                  rotation={rot}
                  fill={effectiveStroke}
                />
              )
            })
          ) : (
            <>
              <Arc
                x={cx}
                y={cy}
                innerRadius={Math.max(4, r - progW)}
                outerRadius={r}
                angle={progAngle}
                rotation={progStart}
                fill={effectiveStroke}
                shadowColor={effectiveStroke}
                shadowBlur={12}
                shadowOpacity={0.6}
              />
              {roundCap && progAngle > 1 && progAngle < 359 ? (
                <>
                  <Circle x={pStartPt.x} y={pStartPt.y} radius={progW / 2} fill={effectiveStroke} />
                  <Circle x={pEndPt.x} y={pEndPt.y} radius={progW / 2} fill={effectiveStroke} />
                </>
              ) : null}
            </>
          )}
          {succAngle > 0 ? (
            <Arc
              x={cx}
              y={cy}
              innerRadius={Math.max(4, r - progW)}
              outerRadius={r}
              angle={succAngle}
              rotation={succStart}
              fill={successColor}
            />
          ) : null}
          {showVal ? (
            <Text x={0} y={cy - fontSize / 2} width={w} align="center" text={formattedVal} fill={labelColor} fontSize={fontSize} fontStyle="bold" />
          ) : null}
          {node.text ? <Text x={0} y={h - 20} width={w} align="center" text={node.text} fill="#94a3b8" fontSize={11} /> : null}
        </Group>
      )
    }

    // 线型进度条渲染（完整支持水平/垂直、条纹、斜切/菱形末端、内边距、分段完成值、5 方位标签）
    const vertical = Boolean(cfg.progressVertical)
    const backThick = cfg.backLineWidth ?? cfg.barWidth ?? 12
    const progThick = cfg.barWidth ?? 12
    const roundCap = cfg.roundLinecap !== false
    const backR = cfg.backLineCornerRadius ?? (roundCap ? Math.round(backThick / 2) : 0)
    const barR = cfg.barRadius ?? (roundCap ? Math.round(progThick / 2) : 0)
    const gap = cfg.progressGapToBack ?? 0
    const endShape = cfg.progressEndShape ?? 'default'
    const endW = cfg.progressEndShapeWidth ?? 10
    const stripe = Boolean(cfg.progressStripe)
    const stripeW = Math.max(2, cfg.progressStripeWidth ?? 8)
    const stripeGap = Math.max(1, cfg.progressStripeGap ?? 4)
    const stripeBack = Boolean(cfg.progressStripeBack)
    const showLabel = cfg.showLabel !== false
    const labelPos = cfg.progressLabelPos ?? 'right'
    const fontSize = cfg.labelFontSize ?? 12

    const lblW = 46
    const lblH = 18
    const trackX = vertical
      ? (w - backThick) / 2
      : showLabel && labelPos === 'left'
        ? lblW + 6
        : 8
    const trackY = vertical
      ? showLabel && labelPos === 'top'
        ? lblH + 4
        : 8
      : node.text || (showLabel && labelPos === 'top')
        ? Math.max(20, (h - backThick) / 2 + 4)
        : showLabel && labelPos === 'bottom'
          ? Math.max(6, (h - backThick - lblH) / 2)
          : (h - backThick) / 2
    const trackLen = vertical
      ? Math.max(24, h - 16 - (showLabel && (labelPos === 'top' || labelPos === 'bottom') ? lblH : 0))
      : Math.max(40, w - 16 - (showLabel && (labelPos === 'right' || labelPos === 'left') ? lblW : 0))

    const innerLen = Math.max(4, trackLen - gap * 2)
    const fillLen = Math.max(0, innerLen * ratio)
    const succLen = Math.max(0, innerLen * successRatio)

    const buildEndShapePts = (x0: number, y0: number, rw: number, rh: number): number[] => {
      const e = Math.min(endW, vertical ? rh : rw)
      if (vertical) {
        if (endShape === 'shear') return [x0, y0, x0 + rw, y0 + e, x0 + rw, y0 + rh, x0, y0 + rh]
        if (endShape === 'diamond') return [x0, y0 + e, x0 + rw / 2, y0, x0 + rw, y0 + e, x0 + rw, y0 + rh, x0, y0 + rh]
      } else {
        if (endShape === 'shear') return [x0, y0, x0 + rw, y0, x0 + rw - e, y0 + rh, x0, y0 + rh]
        if (endShape === 'diamond') return [x0, y0, x0 + rw - e, y0, x0 + rw, y0 + rh / 2, x0 + rw - e, y0 + rh, x0, y0 + rh]
      }
      return [x0, y0, x0 + rw, y0, x0 + rw, y0 + rh, x0, y0 + rh]
    }

    const progX = vertical ? (w - progThick) / 2 : trackX + gap
    const progY = vertical ? trackY + trackLen - gap - fillLen : trackY + (backThick - progThick) / 2
    const progW = vertical ? progThick : fillLen
    const progH = vertical ? fillLen : progThick
    const stripeCount = stripe || stripeBack ? Math.ceil(trackLen / (stripeW + stripeGap)) : 0

    return (
      <Group {...commonProps}>
        {hasBg ? (
          <Rect width={w} height={h} cornerRadius={8} fill={effectiveFill} stroke={toGrayColor('rgba(148,163,184,0.22)', isGray)} strokeWidth={1} {...shapeShadowProps} />
        ) : (
          <Rect width={w} height={h} fill="transparent" />
        )}
        {node.text ? <Text x={8} y={3} text={node.text} fill="#cbd5e1" fontSize={11} /> : null}

        {/* 背景轨（普通或条纹） */}
        {stripeBack ? (
          Array.from({ length: stripeCount }).map((_, idx) => {
            const offset = idx * (stripeW + stripeGap)
            if (offset >= trackLen) return null
            const seg = Math.min(stripeW, trackLen - offset)
            return vertical ? (
              <Rect key={`bg-${idx}`} x={trackX} y={trackY + trackLen - offset - seg} width={backThick} height={seg} cornerRadius={1} fill={trackColor} />
            ) : (
              <Rect key={`bg-${idx}`} x={trackX + offset} y={trackY} width={seg} height={backThick} cornerRadius={1} fill={trackColor} />
            )
          })
        ) : (
          <Rect
            x={trackX}
            y={trackY}
            width={vertical ? backThick : trackLen}
            height={vertical ? trackLen : backThick}
            cornerRadius={backR}
            fill={trackColor}
            stroke="rgba(148,163,184,0.2)"
            strokeWidth={0.8}
          />
        )}

        {/* 进度条主体（条纹 / 斜切菱形 / 普通渐变） */}
        {fillLen > 0 ? (
          stripe ? (
            Array.from({ length: stripeCount }).map((_, idx) => {
              const offset = idx * (stripeW + stripeGap)
              if (offset >= fillLen) return null
              const seg = Math.min(stripeW, fillLen - offset)
              return vertical ? (
                <Rect key={`fg-${idx}`} x={progX} y={trackY + trackLen - gap - offset - seg} width={progThick} height={seg} cornerRadius={1} fill={effectiveStroke} />
              ) : (
                <Rect key={`fg-${idx}`} x={progX + offset} y={progY} width={seg} height={progThick} cornerRadius={1} fill={effectiveStroke} />
              )
            })
          ) : endShape !== 'default' ? (
            <Line
              points={buildEndShapePts(progX, progY, progW, progH)}
              closed
              fill={effectiveStroke}
              shadowColor={effectiveStroke}
              shadowBlur={8}
              shadowOpacity={0.55}
            />
          ) : (
            <Rect
              x={progX}
              y={progY}
              width={progW}
              height={progH}
              cornerRadius={barR}
              fillLinearGradientStartPoint={{ x: 0, y: 0 }}
              fillLinearGradientEndPoint={vertical ? { x: 0, y: Math.max(1, progH) } : { x: Math.max(1, progW), y: 0 }}
              fillLinearGradientColorStops={[0, '#0284c7', 1, effectiveStroke ?? '#38bdf8']}
              shadowColor={effectiveStroke}
              shadowBlur={8}
              shadowOpacity={0.55}
            />
          )
        ) : null}

        {/* 第二段已完成分段 */}
        {succLen > 0 ? (
          <Rect
            x={progX}
            y={vertical ? trackY + trackLen - gap - succLen : progY}
            width={vertical ? progThick : succLen}
            height={vertical ? succLen : progThick}
            cornerRadius={barR}
            fill={successColor}
          />
        ) : null}

        {/* 5 方位标签 */}
        {showLabel && labelPos === 'right' ? (
          <Text x={vertical ? trackX + backThick + 6 : trackX + trackLen + 6} y={trackY + (backThick - fontSize) / 2} width={lblW - 4} align="left" text={formattedVal} fill={labelColor} fontSize={fontSize} fontStyle="bold" />
        ) : null}
        {showLabel && labelPos === 'left' ? (
          <Text x={4} y={trackY + (backThick - fontSize) / 2} width={lblW - 2} align="right" text={formattedVal} fill={labelColor} fontSize={fontSize} fontStyle="bold" />
        ) : null}
        {showLabel && labelPos === 'top' ? (
          <Text x={8} y={3} width={w - 16} align={vertical ? 'center' : 'right'} text={formattedVal} fill={labelColor} fontSize={fontSize} fontStyle="bold" />
        ) : null}
        {showLabel && labelPos === 'bottom' ? (
          <Text x={8} y={h - fontSize - 4} width={w - 16} align={vertical ? 'center' : 'right'} text={formattedVal} fill={labelColor} fontSize={fontSize} fontStyle="bold" />
        ) : null}
        {showLabel && labelPos === 'inside' ? (
          <Text x={progX} y={progY + (progH - fontSize) / 2} width={Math.max(28, progW - 4)} align="right" text={formattedVal} fill="#ffffff" fontSize={Math.max(9, fontSize - 1)} fontStyle="bold" />
        ) : null}
      </Group>
    )
  }

  if (node.type === 'slider' || node.type === 'range-slider' || node.type === 'multi-slider' || node.type === 'arc-slider' || node.type === 'arc-range-slider') {
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} fill="transparent" />
      </Group>
    )
  }

  if (node.type === 'liquid') {
    const cfg = node.chartConfig ?? {}
    const minV = node.minValue ?? 0
    const maxV = Math.max(minV + 1, node.maxValue ?? 100)
    const ratio = Math.max(0, Math.min(1, (node.value - minV) / (maxV - minV)))
    const cx = w / 2
    const cy = node.text ? h * 0.45 : h / 2
    const r = Math.min(w, h) * (node.text ? 0.38 : 0.43)
    const amp = cfg.waveAmplitude ?? 6
    const waveLen = Math.max(16, cfg.liquidWaveLength ?? 48)
    const dir = cfg.liquidReverse ? -1 : 1
    const shape = cfg.liquidShape ?? 'circle'
    const isRect = shape === 'rect'
    const boxX = isRect ? 6 : cx - r
    const boxY = isRect ? 6 : cy - r
    const boxW = isRect ? Math.max(20, w - 12) : r * 2
    const boxH = isRect ? Math.max(20, (node.text ? h - 28 : h - 12)) : r * 2
    const levelY = boxY + boxH - ratio * boxH
    const wavesSpec =
      cfg.liquidWaves && cfg.liquidWaves.length > 0
        ? cfg.liquidWaves
        : [
            { color: cfg.liquidBackWaveColor ?? effectiveStroke ?? '#0ea5e9', length: Math.max(16, waveLen * 0.85), height: Math.max(2, amp * 0.82), speed: (node.animSpeed ?? 1) * 1.4, opacity: 0.38 },
            { color: effectiveStroke ?? '#38bdf8', length: waveLen, height: amp, speed: node.animSpeed ?? 1, opacity: 0.8 },
          ]
    const steps = 32
    const renderedWaves = wavesSpec.map((wave, wIdx) => {
      const wLen = Math.max(12, wave.length)
      const wAmp = Math.max(1, wave.height)
      const phase = ((((dashOffset * wave.speed) % 40) / 40) * Math.PI * 2) * dir + wIdx * 1.7
      const pts: number[] = []
      for (let i = 0; i <= steps; i++) {
        const px = boxX + (i / steps) * boxW
        const cycles = (px - boxX) / wLen
        const py = levelY + Math.sin(cycles * Math.PI * 2 + phase) * wAmp
        pts.push(px, py)
      }
      pts.push(boxX + boxW, boxY + boxH, boxX, boxY + boxH)
      return { pts, color: toGrayColor(wave.color, isGray) ?? effectiveStroke, opacity: wave.opacity ?? (wIdx === wavesSpec.length - 1 ? 0.8 : 0.42) }
    })

    const precision = cfg.liquidPrecision ?? 0
    const rawStr = Number(node.value).toFixed(precision)
    const pctStr = (ratio * 100).toFixed(precision)
    const formattedVal = cfg.valueFormatter
      ? cfg.valueFormatter.replace('{a}', rawStr).replace('{b}', pctStr)
      : `${pctStr}%`
    const showBorder = cfg.showLiquidBorder !== false
    const borderW = cfg.liquidBorderWidth ?? 2.2
    const borderColor = cfg.liquidBorderColor ?? effectiveStroke
    const innerBg = cfg.liquidBgColor ?? 'rgba(12,74,110,0.45)'
    const showVal = cfg.showValueLabel !== false
    const labelColor = cfg.labelColor ?? '#f8fafc'
    const fontSize = cfg.labelFontSize ?? Math.max(15, Math.round(r * 0.36))
    const hasBg = Boolean(node.fill && node.fill !== 'transparent' && node.fill !== 'none')
    return (
      <Group {...commonProps}>
        {hasBg ? (
          <Rect width={w} height={h} cornerRadius={10} fill={effectiveFill} stroke={toGrayColor('rgba(148,163,184,0.22)', isGray)} strokeWidth={1} {...shapeShadowProps} />
        ) : (
          <Rect width={w} height={h} fill="transparent" />
        )}
        {isRect ? (
          <Rect
            x={boxX}
            y={boxY}
            width={boxW}
            height={boxH}
            fill={innerBg}
            opacity={0.75}
            stroke={showBorder ? borderColor : undefined}
            strokeWidth={showBorder ? borderW : 0}
          />
        ) : shape === 'roundRect' ? (
          <Rect
            x={boxX}
            y={boxY}
            width={boxW}
            height={boxH}
            cornerRadius={Math.round(r * 0.28)}
            fill={innerBg}
            opacity={0.75}
            stroke={showBorder ? borderColor : undefined}
            strokeWidth={showBorder ? borderW : 0}
          />
        ) : shape === 'diamond' ? (
          <Line
            points={[cx, cy - r, cx + r, cy, cx, cy + r, cx - r, cy]}
            closed
            fill={innerBg}
            opacity={0.75}
            stroke={showBorder ? borderColor : undefined}
            strokeWidth={showBorder ? borderW : 0}
          />
        ) : (
          <>
            {showBorder ? <Circle x={cx} y={cy} radius={r + 4} stroke={borderColor} strokeWidth={1.5} opacity={0.35} /> : null}
            <Circle
              x={cx}
              y={cy}
              radius={r}
              fill={innerBg}
              opacity={0.75}
              stroke={showBorder ? borderColor : undefined}
              strokeWidth={showBorder ? borderW : 0}
              shadowColor={borderColor}
              shadowBlur={10}
              shadowOpacity={0.45}
            />
          </>
        )}
        <Group
          clipFunc={(ctx) => {
            ctx.beginPath()
            if (isRect) {
              ctx.rect(boxX + 1, boxY + 1, Math.max(2, boxW - 2), Math.max(2, boxH - 2))
            } else if (shape === 'roundRect') {
              const rr = Math.round(r * 0.25)
              ctx.roundRect(boxX + 2, boxY + 2, Math.max(2, boxW - 4), Math.max(2, boxH - 4), rr)
            } else if (shape === 'diamond') {
              ctx.moveTo(cx, cy - r + 3)
              ctx.lineTo(cx + r - 3, cy)
              ctx.lineTo(cx, cy + r - 3)
              ctx.lineTo(cx - r + 3, cy)
            } else {
              ctx.arc(cx, cy, Math.max(1, r - 3), 0, Math.PI * 2)
            }
            ctx.closePath()
          }}
          listening={false}
        >
          {renderedWaves.map((wLayer, wIdx) => (
            <Line key={wIdx} points={wLayer.pts} closed fill={wLayer.color} opacity={wLayer.opacity} listening={false} />
          ))}
        </Group>
        {showVal ? (
          <Text x={0} y={boxY + (boxH - fontSize) / 2} width={w} align="center" text={formattedVal} fill={labelColor} fontSize={fontSize} fontStyle="bold" shadowColor="#020617" shadowBlur={4} />
        ) : null}
        {node.text ? <Text x={0} y={h - 20} width={w} align="center" text={node.text} fill="#94a3b8" fontSize={11} /> : null}
      </Group>
    )
  }

  if (node.type === 'switch') {
    const sv = resolveSwitchVisual(node, w, h)
    const wc = node.widgetConfig ?? {}
    const labelFontStyle = [sv.labelFontWeight === 'bold' ? 'bold' : '', sv.labelFontStyle === 'italic' ? 'italic' : '']
      .filter(Boolean)
      .join(' ') || 'normal'
    const renderSwitchIcon = (raw: string, x: number, y: number, width: number, height: number, fallbackColor: string) => {
      const trimmed = raw.trim()
      if (!trimmed) return null
      const isUrl = /^(https?:|data:|blob:|\/|\.\/)/i.test(trimmed)
      const size = Math.max(4, Math.min(width, height) * 0.65)
      const ix = x + (width - size) / 2
      const iy = y + (height - size) / 2
      if (isUrl) {
        const img = getCachedHtmlImage(trimmed)
        return img ? (
          <KonvaImage image={img} x={ix} y={iy} width={size} height={size} listening={false} />
        ) : null
      }
      return (
        <Text
          x={ix}
          y={iy}
          width={size}
          height={size}
          align="center"
          verticalAlign="middle"
          text={trimmed}
          fill={fallbackColor}
          fontSize={Math.max(8, size * 0.78)}
          listening={false}
        />
      )
    }
    const lightBack = /#fff|#ffffff|white|rgb\(255,\s*255,\s*255/i.test(sv.backFill)
    const lightSlide = /#fff|#ffffff|white|rgb\(255,\s*255,\s*255/i.test(sv.slideFill)
    const slideIconColor = lightSlide ? '#334155' : '#ffffff'
    const baseOnClick = commonProps.onClick as ((evt: unknown) => void) | undefined

    return (
      <Group
        {...commonProps}
        onClick={(e) => {
          if (mode === 'edit') {
            baseOnClick?.(e)
            return
          }
          if (sv.disabled && !wc.switchDisabledTriggerEvent) {
            e.cancelBubble = true
            return
          }
          baseOnClick?.(e)
          if (sv.disabled) return
          onToggleSwitch()
        }}
      >
        <Rect
          x={0}
          y={0}
          width={w}
          height={h}
          fill="rgba(0,0,0,0)"
          cornerRadius={Math.max(0, node.cornerRadius ?? 0)}
          stroke={(node.strokeWidth ?? 0) > 0 ? (node.stroke || '#ffffff') : undefined}
          strokeWidth={Math.max(0, node.strokeWidth ?? 0)}
          dash={resolveBorderDash(node).dash}
          dashOffset={resolveBorderDash(node).dashOffset}
        />
        {sv.labelText ? (
          <Text
            x={sv.labelX}
            y={sv.labelY}
            width={sv.labelWidth}
            height={Math.max(1, sv.labelHeight)}
            align="center"
            verticalAlign="middle"
            text={sv.labelText}
            fill={sv.labelColor}
            fontFamily={sv.labelFontFamily}
            fontSize={sv.labelFontSize}
            fontStyle={labelFontStyle}
            textDecoration={sv.labelDecoration}
            stroke={sv.labelStrokeWidth > 0 ? sv.labelStrokeColor : undefined}
            strokeWidth={sv.labelStrokeWidth}
            shadowEnabled={sv.labelShadowBlur > 0 || sv.labelShadowOffsetX !== 0 || sv.labelShadowOffsetY !== 0}
            shadowColor={sv.labelShadowColor}
            shadowBlur={sv.labelShadowBlur}
            shadowOffsetX={sv.labelShadowOffsetX}
            shadowOffsetY={sv.labelShadowOffsetY}
            ellipsis={false}
            wrap="none"
          />
        ) : null}
        <Group x={sv.backX} y={sv.backY}>
          <Rect
            width={sv.backWidth}
            height={sv.backHeight}
            cornerRadius={sv.backRadius}
            fill={sv.backFill}
            stroke={sv.backBorderColor}
            strokeWidth={sv.backBorderWidth}
            shadowEnabled={sv.backShadowBlur > 0 || sv.backShadowOffsetX !== 0 || sv.backShadowOffsetY !== 0}
            shadowColor={sv.backShadowColor}
            shadowBlur={sv.backShadowBlur}
            shadowOffsetX={sv.backShadowOffsetX}
            shadowOffsetY={sv.backShadowOffsetY}
          />
          {renderSwitchIcon(sv.backIcon, 0, 0, sv.backWidth, sv.backHeight, lightBack ? '#334155' : '#ffffff')}
          <Group x={sv.slideX - sv.backX} y={sv.slideY - sv.backY}>
            <Rect
              width={sv.slideWidth}
              height={sv.slideHeight}
              cornerRadius={sv.slideRadius}
              fill={sv.slideFill}
              stroke={sv.slideBorderColor}
              strokeWidth={sv.slideBorderWidth}
              shadowEnabled={sv.slideShadowBlur > 0 || sv.slideShadowOffsetX !== 0 || sv.slideShadowOffsetY !== 0}
              shadowColor={sv.slideShadowColor}
              shadowBlur={sv.slideShadowBlur}
              shadowOffsetX={sv.slideShadowOffsetX}
              shadowOffsetY={sv.slideShadowOffsetY}
            />
            {(() => {
              const hasSlideIcon = Boolean(sv.slideIcon.trim())
              const hasSlideText = Boolean(sv.slideText)
              const slideTextFontStyle = [sv.slideTextBold ? 'bold' : '', sv.slideTextItalic ? 'italic' : '']
                .filter(Boolean)
                .join(' ') || 'normal'
              if (hasSlideText && hasSlideIcon) {
                const iconBoxW = sv.slideWidth * 0.42
                return (
                  <>
                    {renderSwitchIcon(sv.slideIcon, 0, 0, iconBoxW, sv.slideHeight, slideIconColor)}
                    <Text
                      x={iconBoxW}
                      y={0}
                      width={Math.max(4, sv.slideWidth - iconBoxW)}
                      height={sv.slideHeight}
                      align="center"
                      verticalAlign="middle"
                      text={sv.slideText}
                      fill={sv.slideTextColor}
                      fontFamily={sv.slideTextFontFamily}
                      fontSize={sv.slideTextFontSize}
                      fontStyle={slideTextFontStyle}
                      wrap="none"
                      ellipsis={false}
                      listening={false}
                    />
                  </>
                )
              }
              if (hasSlideText) {
                return (
                  <Text
                    x={0}
                    y={0}
                    width={sv.slideWidth}
                    height={sv.slideHeight}
                    align="center"
                    verticalAlign="middle"
                    text={sv.slideText}
                    fill={sv.slideTextColor}
                    fontFamily={sv.slideTextFontFamily}
                    fontSize={sv.slideTextFontSize}
                    fontStyle={slideTextFontStyle}
                    wrap="none"
                    ellipsis={false}
                    listening={false}
                  />
                )
              }
              return renderSwitchIcon(sv.slideIcon, 0, 0, sv.slideWidth, sv.slideHeight, slideIconColor)
            })()}
          </Group>
        </Group>
      </Group>
    )
  }

  if (node.type === 'table' || node.type === 'tree-table') {
    const wc = node.widgetConfig ?? {}
    const isTreeTable = node.type === 'tree-table'
    const isDisabled = Boolean(node.disabled)
    const rawCols =
      node.tableColumns && node.tableColumns.length > 0
        ? node.tableColumns
        : isTreeTable
          ? ['名称', '运行指标/状态', '运行指标/功耗']
          : ['设备名称', '状态', '功率']
    const parsedCols = rawCols.map((raw) => {
      const idx = raw.indexOf('/')
      return idx > 0 ? { group: raw.slice(0, idx), label: raw.slice(idx + 1) } : { group: '', label: raw }
    })
    const hasCompositeHeader = parsedCols.some((c) => c.group.length > 0)
    const headOrientation = wc.headOrientation ?? 'top'
    const showHeader = wc.showHeader !== false
    const showFilterRow = Boolean(wc.showFilterRow) && headOrientation === 'top' && showHeader
    const singleHeadH = Math.max(22, wc.headRowHeight ?? 32)
    const headerTotalH = showHeader ? (hasCompositeHeader ? singleHeadH * 2 : singleHeadH) : 0
    const filterH = showFilterRow ? 26 : 0
    const topOffsetH = headOrientation === 'top' ? headerTotalH + filterH : 0
    const rowH = Math.max(20, wc.rowHeight ?? 32)
    const rowLineHeight = wc.rowTextLineHeight ?? 1.3
    const rowRadius = wc.rowClipRadius ?? 0
    const cellPad = wc.cellPadding ?? 8
    const radius = node.cornerRadius ?? 8
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#0f172a')
    const bodyBgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (wc.bodyBgColor ?? bgCol)
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#334155')
    const headerBg = isDisabled ? '#1e293b' : (node.tableHeaderColor ?? '#1e293b')
    const headTxtCol = isDisabled ? '#64748b' : (wc.headTextColor ?? '#38bdf8')
    const headFontSize = wc.headFontSize ?? Math.max(11, node.fontSize ?? 12)
    const headFontStyle = wc.headFontWeight === 'normal' ? 'normal' : 'bold'
    const headAlign = wc.headTextAlign ?? 'left'
    const txtCol = isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#cbd5e1')
    const bodyFontSize = node.fontSize ?? 12
    const bodyFontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const bodyAlign = node.textAlign ?? 'left'
    const striped = wc.striped !== false
    const oddBg = wc.oddRowBgColor ?? 'transparent'
    const evenBg = wc.evenRowBgColor ?? 'rgba(30,41,59,0.4)'
    const showRowLine = wc.bordered !== false
    const rowLineCol = wc.rowLineColor ?? '#1e293b'
    const rowLineW = wc.rowLineWidth ?? 1
    const rowLineDash = wc.rowLineType === 'dashed' ? [4, 3] : wc.rowLineType === 'dotted' ? [2, 2] : undefined
    const showColLine = wc.showColumnLine !== false
    const colLineCol = wc.columnLineColor ?? '#1e293b'
    const colLineW = wc.columnLineWidth ?? 1
    const showCheck = Boolean(wc.showCheckbox)
    const checkSize = wc.checkIconSize ?? 14
    const checkColW = showCheck && headOrientation === 'top' ? checkSize + 14 : 0
    const activeCol = isDisabled ? '#64748b' : (wc.activeColor ?? '#0284c7')
    const checkBorder = wc.checkBorderColor ?? '#64748b'
    const showScroll = wc.showScrollbar !== false
    const scrollW = showScroll ? (wc.scrollbarWidth ?? 6) : 0
    const scrollCol = wc.scrollbarColor ?? '#475569'
    const scrollTrack = wc.scrollbarTrackColor ?? '#0f172a'
    const sortable = wc.sortable !== false
    const sortCol = wc.sortActiveColor ?? '#38bdf8'
    const sortInactive = wc.sortInactiveColor ?? '#64748b'
    const indent = wc.treeIndent ?? 16
    const expandCol = wc.expandIconColor ?? '#38bdf8'
    const expandSize = wc.expandIconSize ?? 12
    const showLink = isTreeTable && wc.showLinkLine !== false
    const linkCol = wc.linkLineColor ?? '#334155'

    const bodyData: Array<{ cells: string[]; level: number; isParent?: boolean }> = isTreeTable
      ? wc.collapsed
        ? [{ cells: ['A栋机电系统', '正常', '420 kW'], level: 0, isParent: true }]
        : [
            { cells: ['A栋机电系统', '正常', '420 kW'], level: 0, isParent: true },
            { cells: ['1# 离心冷机', '运行', '185 kW'], level: 1 },
            { cells: ['2# 循环水泵', '待机', '24 kW'], level: 1 },
          ]
      : [
          { cells: ['1# 变压器', '在线', '342 kW', '78%'], level: 0 },
          { cells: ['2# 冷却塔', '在线', '88 kW', '52%'], level: 0 },
          { cells: ['3# 冷水机', '待机', '12 kW', '15%'], level: 0 },
        ]

    // 左侧纵置表头模式 (headOrientation === 'left')
    if (headOrientation === 'left') {
      const leftHeadW = Math.max(72, Math.min(140, Math.round(w * 0.34)))
      const valAreaW = Math.max(40, w - leftHeadW - scrollW - 2)
      const valColW = valAreaW / Math.max(1, bodyData.length)
      const maxRows = Math.max(1, Math.floor((h - 2) / rowH))
      const visibleFields = parsedCols.slice(0, maxRows)
      return (
        <Group {...commonProps}>
          <Rect width={w} height={h} cornerRadius={radius} fill={bgCol} stroke={borderCol} strokeWidth={sw} dash={borderDash} />
          <Rect x={leftHeadW} y={1} width={Math.max(10, w - leftHeadW - 1)} height={Math.max(10, h - 2)} fill={bodyBgCol} />
          {showHeader ? (
            <Rect x={1} y={1} width={leftHeadW - 1} height={Math.max(10, h - 2)} cornerRadius={[radius, 0, 0, radius]} fill={headerBg} />
          ) : null}
          {visibleFields.map((col, ri) => {
            const ry = 1 + ri * rowH
            const rowFill = striped ? (ri % 2 === 1 ? evenBg : oddBg) : 'transparent'
            return (
              <Group key={ri} y={ry}>
                {rowFill !== 'transparent' ? (
                  <Rect x={leftHeadW} y={0} width={valAreaW} height={rowH} cornerRadius={rowRadius} fill={rowFill} />
                ) : null}
                {showRowLine && ri > 0 ? (
                  <Line points={[1, 0, w - scrollW - 2, 0]} stroke={rowLineCol} strokeWidth={rowLineW} dash={rowLineDash} />
                ) : null}
                {showHeader ? (
                  <Text
                    x={cellPad}
                    y={0}
                    width={Math.max(10, leftHeadW - cellPad * 2)}
                    height={rowH}
                    align={headAlign}
                    verticalAlign="middle"
                    text={col.group ? `${col.group}/${col.label}` : col.label}
                    fill={headTxtCol}
                    fontSize={headFontSize}
                    fontStyle={headFontStyle}
                    ellipsis
                    wrap="none"
                  />
                ) : null}
                {bodyData.map((rec, ci) => (
                  <Group key={ci} x={leftHeadW + ci * valColW}>
                    {showColLine ? <Line points={[0, 0, 0, rowH]} stroke={colLineCol} strokeWidth={colLineW} /> : null}
                    <Text
                      x={cellPad}
                      y={0}
                      width={Math.max(8, valColW - cellPad * 2)}
                      height={rowH}
                      align={bodyAlign}
                      verticalAlign="middle"
                      text={rec.cells[ri] ?? '-'}
                      fill={txtCol}
                      fontSize={bodyFontSize}
                      fontStyle={bodyFontStyle}
                      lineHeight={rowLineHeight}
                      ellipsis
                      wrap="none"
                    />
                  </Group>
                ))}
              </Group>
            )
          })}
        </Group>
      )
    }

    // 顶部表头模式：构造复合表头分组区间
    const headerGroups: Array<{ group: string; startIdx: number; span: number }> = []
    if (hasCompositeHeader) {
      let i = 0
      while (i < parsedCols.length) {
        const g = parsedCols[i]!.group
        if (!g) {
          headerGroups.push({ group: '', startIdx: i, span: 1 })
          i += 1
        } else {
          let span = 1
          while (i + span < parsedCols.length && parsedCols[i + span]!.group === g) span += 1
          headerGroups.push({ group: g, startIdx: i, span })
          i += span
        }
      }
    }

    const gridW = Math.max(40, w - scrollW - checkColW - 2)
    const colW = gridW / Math.max(1, parsedCols.length)
    const maxBodyRows = Math.max(0, Math.floor((h - topOffsetH - 2) / rowH))
    const visibleBody = bodyData.slice(0, maxBodyRows)

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={radius} fill={bgCol} stroke={borderCol} strokeWidth={sw} dash={borderDash} />
        {/* 独立表体底色 */}
        {h - topOffsetH > 2 ? (
          <Rect
            x={1}
            y={1 + topOffsetH}
            width={Math.max(10, w - 2)}
            height={Math.max(2, h - topOffsetH - 2)}
            cornerRadius={[0, 0, radius, radius]}
            fill={bodyBgCol}
          />
        ) : null}
        {showHeader ? (
          <Group y={1}>
            <Rect x={1} y={0} width={Math.max(10, w - 2)} height={headerTotalH} cornerRadius={[radius, radius, 0, 0]} fill={headerBg} />
            {showCheck ? (
              <Rect
                x={Math.round((checkColW - checkSize) / 2)}
                y={(headerTotalH - checkSize) / 2}
                width={checkSize}
                height={checkSize}
                cornerRadius={3}
                fill="transparent"
                stroke={checkBorder}
                strokeWidth={1.3}
              />
            ) : null}
            {hasCompositeHeader
              ? headerGroups.map((hg, gi) => {
                  const gx = checkColW + hg.startIdx * colW
                  const gw = hg.span * colW
                  if (!hg.group) {
                    const col = parsedCols[hg.startIdx]!
                    return (
                      <Group key={`single-${gi}`} x={gx}>
                        {showColLine && hg.startIdx > 0 ? <Line points={[0, 0, 0, h - 2]} stroke={colLineCol} strokeWidth={colLineW} /> : null}
                        <Text
                          x={cellPad}
                          y={0}
                          width={Math.max(8, gw - cellPad * 2 - (sortable ? 12 : 0))}
                          height={headerTotalH}
                          align={headAlign}
                          verticalAlign="middle"
                          text={col.label}
                          fill={headTxtCol}
                          fontSize={headFontSize}
                          fontStyle={headFontStyle}
                          ellipsis
                          wrap="none"
                        />
                      </Group>
                    )
                  }
                  return (
                    <Group key={`grp-${gi}`} x={gx}>
                      {showColLine && hg.startIdx > 0 ? <Line points={[0, 0, 0, h - 2]} stroke={colLineCol} strokeWidth={colLineW} /> : null}
                      <Text
                        x={cellPad}
                        y={0}
                        width={Math.max(8, gw - cellPad * 2)}
                        height={singleHeadH}
                        align="center"
                        verticalAlign="middle"
                        text={hg.group}
                        fill={headTxtCol}
                        fontSize={headFontSize}
                        fontStyle={headFontStyle}
                        ellipsis
                        wrap="none"
                      />
                      <Line points={[0, singleHeadH, gw, singleHeadH]} stroke={colLineCol} strokeWidth={colLineW} />
                      {Array.from({ length: hg.span }, (_, subIdx) => {
                        const ci = hg.startIdx + subIdx
                        const subCol = parsedCols[ci]!
                        return (
                          <Group key={ci} x={subIdx * colW} y={singleHeadH}>
                            {showColLine && subIdx > 0 ? (
                              <Line points={[0, 0, 0, h - singleHeadH - 2]} stroke={colLineCol} strokeWidth={colLineW} />
                            ) : null}
                            <Text
                              x={cellPad}
                              y={0}
                              width={Math.max(8, colW - cellPad * 2 - (sortable ? 12 : 0))}
                              height={singleHeadH}
                              align={headAlign}
                              verticalAlign="middle"
                              text={subCol.label}
                              fill={headTxtCol}
                              fontSize={Math.max(10, headFontSize - 1)}
                              fontStyle={headFontStyle}
                              ellipsis
                              wrap="none"
                            />
                            {sortable ? (
                              <Text
                                x={colW - 14}
                                y={0}
                                width={12}
                                height={singleHeadH}
                                align="center"
                                verticalAlign="middle"
                                text="↕"
                                fill={ci === 0 ? sortCol : sortInactive}
                                fontSize={10}
                              />
                            ) : null}
                          </Group>
                        )
                      })}
                    </Group>
                  )
                })
              : parsedCols.map((col, ci) => (
                  <Group key={`${col.label}-${ci}`} x={checkColW + ci * colW}>
                    {showColLine && ci > 0 ? <Line points={[0, 0, 0, h - 2]} stroke={colLineCol} strokeWidth={colLineW} /> : null}
                    <Text
                      x={cellPad}
                      y={0}
                      width={Math.max(8, colW - cellPad * 2 - (sortable ? 12 : 0))}
                      height={headerTotalH}
                      align={headAlign}
                      verticalAlign="middle"
                      text={col.label}
                      fill={headTxtCol}
                      fontSize={headFontSize}
                      fontStyle={headFontStyle}
                      ellipsis
                      wrap="none"
                    />
                    {sortable ? (
                      <Text
                        x={colW - 14}
                        y={0}
                        width={12}
                        height={headerTotalH}
                        align="center"
                        verticalAlign="middle"
                        text="↕"
                        fill={ci === 0 ? sortCol : sortInactive}
                        fontSize={10}
                      />
                    ) : null}
                  </Group>
                ))}
          </Group>
        ) : null}
        {showFilterRow ? (
          <Group y={1 + headerTotalH}>
            <Rect x={1} y={0} width={Math.max(10, w - scrollW - 2)} height={filterH} fill="rgba(15,23,42,0.85)" />
            <Line points={[1, 0, w - scrollW - 2, 0]} stroke={rowLineCol} strokeWidth={rowLineW} />
            {parsedCols.map((_, ci) => (
              <Group key={`flt-${ci}`} x={checkColW + ci * colW}>
                <Rect
                  x={4}
                  y={4}
                  width={Math.max(10, colW - 8)}
                  height={filterH - 8}
                  cornerRadius={3}
                  fill="#020617"
                  stroke="#334155"
                  strokeWidth={1}
                />
                <Text
                  x={8}
                  y={4}
                  width={Math.max(8, colW - 16)}
                  height={filterH - 8}
                  verticalAlign="middle"
                  text="筛选…"
                  fill={wc.filterIconColor ?? '#64748b'}
                  fontSize={10}
                  ellipsis
                />
              </Group>
            ))}
          </Group>
        ) : null}
        {visibleBody.map((row, ri) => {
          const ry = 1 + topOffsetH + ri * rowH
          const rowFill = striped ? (ri % 2 === 1 ? evenBg : oddBg) : 'transparent'
          const isChecked = ri === 0
          return (
            <Group key={ri} y={ry}>
              {rowFill !== 'transparent' ? (
                <Rect x={1} y={0} width={Math.max(10, w - scrollW - 3)} height={rowH} cornerRadius={rowRadius} fill={rowFill} />
              ) : null}
              {showRowLine ? <Line points={[1, 0, w - scrollW - 2, 0]} stroke={rowLineCol} strokeWidth={rowLineW} dash={rowLineDash} /> : null}
              {showCheck ? (
                <>
                  <Rect
                    x={Math.round((checkColW - checkSize) / 2)}
                    y={(rowH - checkSize) / 2}
                    width={checkSize}
                    height={checkSize}
                    cornerRadius={3}
                    fill={isChecked ? activeCol : 'transparent'}
                    stroke={isChecked ? activeCol : checkBorder}
                    strokeWidth={1.3}
                  />
                  {isChecked ? (
                    <Line
                      points={[
                        Math.round((checkColW - checkSize) / 2) + checkSize * 0.22,
                        (rowH - checkSize) / 2 + checkSize * 0.52,
                        Math.round((checkColW - checkSize) / 2) + checkSize * 0.44,
                        (rowH - checkSize) / 2 + checkSize * 0.74,
                        Math.round((checkColW - checkSize) / 2) + checkSize * 0.8,
                        (rowH - checkSize) / 2 + checkSize * 0.28,
                      ]}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                      lineCap="round"
                      lineJoin="round"
                    />
                  ) : null}
                </>
              ) : null}
              {parsedCols.map((_, ci) => {
                const cellText = row.cells[ci] ?? '-'
                const isTreeCol = isTreeTable && ci === 0
                const lvlOffset = isTreeCol ? row.level * indent : 0
                const arrowW = isTreeCol ? expandSize + 4 : 0
                return (
                  <Group key={ci} x={checkColW + ci * colW}>
                    {showLink && isTreeCol && row.level > 0 ? (
                      <>
                        <Line points={[cellPad + indent * 0.4, -rowH / 2, cellPad + indent * 0.4, rowH / 2]} stroke={linkCol} strokeWidth={1} dash={[3, 3]} />
                        <Line points={[cellPad + indent * 0.4, rowH / 2, cellPad + lvlOffset - 2, rowH / 2]} stroke={linkCol} strokeWidth={1} dash={[3, 3]} />
                      </>
                    ) : null}
                    {isTreeCol ? (
                      <Text
                        x={cellPad + lvlOffset}
                        y={0}
                        width={arrowW}
                        height={rowH}
                        verticalAlign="middle"
                        text={row.isParent ? (wc.collapsed ? '▸' : '▾') : '•'}
                        fill={row.isParent ? expandCol : linkCol}
                        fontSize={expandSize}
                      />
                    ) : null}
                    <Text
                      x={cellPad + lvlOffset + arrowW}
                      y={0}
                      width={Math.max(8, colW - cellPad * 2 - lvlOffset - arrowW)}
                      height={rowH}
                      align={bodyAlign}
                      verticalAlign="middle"
                      text={cellText}
                      fill={txtCol}
                      fontSize={bodyFontSize}
                      fontStyle={bodyFontStyle}
                      lineHeight={rowLineHeight}
                      ellipsis
                      wrap="none"
                    />
                  </Group>
                )
              })}
            </Group>
          )
        })}
        {showScroll && scrollW > 0 ? (
          <Group x={w - scrollW - 3} y={topOffsetH + 4}>
            <Rect width={scrollW} height={Math.max(12, h - topOffsetH - 8)} cornerRadius={scrollW / 2} fill={scrollTrack} opacity={0.6} />
            <Rect width={scrollW} height={Math.max(18, (h - topOffsetH - 8) * 0.45)} cornerRadius={scrollW / 2} fill={scrollCol} />
          </Group>
        ) : null}
      </Group>
    )
  }

  if (node.type === 'input' || node.type === 'input-number' || node.type === 'input-password') {
    const wc = node.widgetConfig ?? {}
    const isNum = node.type === 'input-number'
    const isPwd = node.type === 'input-password'
    const isDisabled = Boolean(node.disabled)
    const isWarn = Boolean(wc.warning) && !isDisabled
    const padX = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 6
    const borderW = node.strokeWidth ?? 1.5
    const bgCol = isDisabled
      ? (wc.disabledBgColor ?? '#1e293b')
      : isWarn
        ? (wc.warnBgColor ?? '#2a1215')
        : (effectiveFill || '#0f172a')
    const borderCol = isDisabled
      ? (wc.disabledBorderColor ?? '#334155')
      : isWarn
        ? (wc.warnBorderColor ?? '#ef4444')
        : (effectiveStroke || '#475569')
    const borderDash =
      wc.borderType === 'dashed' ? [6, 4] : wc.borderType === 'dotted' ? [2, 3] : undefined

    const prefixTxt = (wc.prefixText ?? '').trim()
    const prefixSize = wc.prefixFontSize ?? 12
    const prefixGap = wc.prefixGap ?? 6
    const prefixW = prefixTxt ? Math.min(w * 0.4, prefixTxt.length * (prefixSize * 0.85) + prefixGap) : 0

    const showStepper = isNum && wc.showStepper !== false
    const stepperW = showStepper ? (wc.stepperWidth ?? 22) : 0
    const showEye = isPwd && wc.showPasswordToggle !== false
    const eyeSize = wc.passwordToggleSize ?? 14
    const eyeW = showEye ? eyeSize + 10 : 0
    const showClear = Boolean(wc.clearable) && !isDisabled && !wc.readonly
    const clearSize = wc.clearBtnSize ?? 13
    const clearGap = wc.clearBtnGap ?? 8
    const clearW = showClear ? clearSize + clearGap : 0
    const rightReserve = stepperW + eyeW + clearW + padX

    let rawDisplay = ''
    let isPlaceholder = false
    const numUnit = isNum && node.unit ? node.unit : ''
    const numUnitFs = wc.unitFontSize ?? Math.max(10, (node.fontSize || 12) - 1)
    const numUnitW = numUnit ? Math.max(16, numUnit.length * numUnitFs * 0.75 + 6) : 0
    if (isNum) {
      const decimals = wc.decimals ?? 0
      const formatted = Number.isFinite(node.value) ? node.value.toFixed(decimals) : ''
      rawDisplay = formatted || (node.placeholder || '请输入数字…')
      isPlaceholder = !formatted
    } else if (isPwd) {
      const val = node.text ?? ''
      if (val) {
        rawDisplay = wc.passwordVisible ? val : '•'.repeat(Math.max(4, Math.min(20, val.length)))
      } else {
        rawDisplay = node.placeholder || '请输入密码…'
        isPlaceholder = true
      }
    } else {
      const val = node.text ?? ''
      if (val) {
        rawDisplay = wc.maxLength ? val.slice(0, wc.maxLength) : val
      } else {
        rawDisplay = node.placeholder || '请输入内容…'
        isPlaceholder = true
      }
    }

    const txtColor = isDisabled
      ? (wc.disabledTextColor ?? '#64748b')
      : isPlaceholder
        ? (wc.placeholderColor ?? '#64748b')
        : isWarn
          ? (wc.warnTextColor ?? '#fca5a5')
          : (node.textColor || '#e2e8f0')

    const textX = padX + prefixW
    const textW = Math.max(16, w - textX - rightReserve)

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill={bgCol}
          stroke={borderCol}
          strokeWidth={borderW}
          dash={borderDash}
          opacity={isDisabled ? 0.72 : 1}
          {...shapeShadowProps}
        />
        {node.imageUrl && inputBgImg ? (
          <Group
            clipFunc={(ctx) => {
              ctx.beginPath()
              ctx.roundRect(0, 0, w, h, radius)
              ctx.closePath()
            }}
            listening={false}
          >
            <KonvaImage image={inputBgImg} width={w} height={h} opacity={isDisabled ? 0.5 : 0.9} listening={false} />
          </Group>
        ) : null}
        {prefixTxt ? (
          <Text
            x={padX}
            y={0}
            width={prefixW}
            height={h}
            verticalAlign="middle"
            text={prefixTxt}
            fill={wc.prefixColor ?? '#94a3b8'}
            fontSize={prefixSize}
            ellipsis
            listening={false}
          />
        ) : null}
        <Text
          x={textX}
          y={0}
          width={Math.max(12, textW - numUnitW)}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={rawDisplay}
          fill={txtColor}
          fontSize={node.fontSize || 12}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          listening={false}
        />
        {numUnit ? (
          <Text
            x={textX + Math.max(12, textW - numUnitW)}
            y={0}
            width={numUnitW}
            height={h}
            align="right"
            verticalAlign="middle"
            text={numUnit}
            fill={wc.unitColor ?? '#94a3b8'}
            fontSize={numUnitFs}
            listening={false}
          />
        ) : null}
        {showClear ? (
          <Text
            x={w - stepperW - eyeW - clearW}
            y={0}
            width={clearSize + 4}
            height={h}
            align="center"
            verticalAlign="middle"
            text="×"
            fill={wc.clearBtnColor ?? '#94a3b8'}
            fontSize={clearSize}
            fontStyle="bold"
            listening={false}
          />
        ) : null}
        {showEye ? (
          <Shape
            x={w - eyeW / 2 - 4}
            y={h / 2}
            listening={false}
            sceneFunc={(ctx) => {
              const r = Math.max(5, eyeSize * 0.5)
              const eyeColor = wc.passwordToggleColor ?? '#94a3b8'
              ctx.save()
              ctx.strokeStyle = eyeColor
              ctx.fillStyle = eyeColor
              ctx.lineWidth = Math.max(1.3, r * 0.22)
              ctx.lineCap = 'round'
              ctx.lineJoin = 'round'
              // 眼睛轮廓（上下双二次贝塞尔曲线）
              ctx.beginPath()
              ctx.moveTo(-r, 0)
              ctx.quadraticCurveTo(0, -r * 0.85, r, 0)
              ctx.quadraticCurveTo(0, r * 0.85, -r, 0)
              ctx.stroke()
              // 瞳孔
              ctx.beginPath()
              ctx.arc(0, 0, Math.max(1.5, r * 0.3), 0, Math.PI * 2)
              ctx.stroke()
              // 密文态加斜杠（闭眼/隐藏）
              if (!wc.passwordVisible) {
                ctx.beginPath()
                ctx.moveTo(-r * 0.85, -r * 0.72)
                ctx.lineTo(r * 0.85, r * 0.72)
                ctx.stroke()
              }
              ctx.restore()
            }}
          />
        ) : null}
        {showStepper ? (
          <Group x={w - stepperW} y={0} listening={false}>
            <Line points={[0, 2, 0, h - 2]} stroke={borderCol} strokeWidth={1} opacity={0.5} />
            <Line points={[2, h / 2, stepperW - 2, h / 2]} stroke={borderCol} strokeWidth={1} opacity={0.4} />
            <Text
              x={0}
              y={0}
              width={stepperW}
              height={h / 2}
              align="center"
              verticalAlign="middle"
              text="▲"
              fill={isDisabled ? (wc.stepperDisabledColor ?? '#475569') : (wc.stepperColor ?? '#94a3b8')}
              fontSize={Math.max(7, Math.min(10, h * 0.24))}
            />
            <Text
              x={0}
              y={h / 2}
              width={stepperW}
              height={h / 2}
              align="center"
              verticalAlign="middle"
              text="▼"
              fill={isDisabled ? (wc.stepperDisabledColor ?? '#475569') : (wc.stepperColor ?? '#94a3b8')}
              fontSize={Math.max(7, Math.min(10, h * 0.24))}
            />
          </Group>
        ) : null}
        {wc.popoverEnabled && wc.popoverText ? (
          <Group
            x={wc.popoverPosition === 'right' ? w + 6 : wc.popoverPosition === 'left' ? -116 : 0}
            y={wc.popoverPosition === 'bottom' ? h + 6 : wc.popoverPosition === 'left' || wc.popoverPosition === 'right' ? 0 : -26}
            listening={false}
          >
            <Rect
              width={Math.max(90, Math.min(180, wc.popoverText.length * 10 + 16))}
              height={22}
              cornerRadius={4}
              fill={wc.popoverBgColor ?? '#1e293b'}
              stroke={wc.popoverBorderColor ?? '#38bdf8'}
              strokeWidth={1}
            />
            <Text
              x={6}
              y={0}
              width={Math.max(78, Math.min(168, wc.popoverText.length * 10 + 4))}
              height={22}
              verticalAlign="middle"
              text={wc.popoverText}
              fill={wc.popoverTextColor ?? '#e2e8f0'}
              fontSize={10}
              ellipsis
            />
          </Group>
        ) : null}
      </Group>
    )
  }

  const extendedNode = renderExtendedWidget2D({
    node,
    w,
    h,
    dashOffset,
    commonProps,
    onToggleSwitch,
    mode,
    effectiveFill,
    effectiveStroke,
    effectiveStrokeWidth,
    shapeShadowProps,
    updateNode: onPatchNode,
  })
  if (extendedNode) return extendedNode

  if (node.type === 'button') {
    const visual = resolveButtonVisual(node, node.disabled ? 'disabled' : 'normal')
    const isCircle = visual.circleShape
    const dia = Math.min(w, h)
    const boxX = isCircle ? (w - dia) / 2 : 0
    const boxY = isCircle ? (h - dia) / 2 : 0
    const boxW = isCircle ? dia : w
    const boxH = isCircle ? dia : h
    const radius = isCircle ? dia / 2 : visual.borderRadius
    const sw = visual.borderWidth
    const dash = visual.dashPattern
    const bgCol = visual.background
    const bgPaint = parsePaint(visual.background, '#0284c7')
    const gradientStops = bgPaint.type !== 'color'
      ? [...bgPaint.stops]
          .sort((a, b) => a.position - b.position)
          .flatMap((stop) => [Math.max(0, Math.min(1, stop.position / 100)), stop.color.trim() || '#38bdf8'])
      : undefined
    const linearGradientProps = (() => {
      if (bgPaint.type !== 'linear') return {}
      const rad = (bgPaint.angle * Math.PI) / 180
      const dx = Math.sin(rad)
      const dy = -Math.cos(rad)
      const cx = boxX + boxW / 2
      const cy = boxY + boxH / 2
      const half = Math.abs(dx) * (boxW / 2) + Math.abs(dy) * (boxH / 2)
      return {
        fillLinearGradientStartPoint: { x: cx - dx * half, y: cy - dy * half },
        fillLinearGradientEndPoint: { x: cx + dx * half, y: cy + dy * half },
        fillLinearGradientColorStops: gradientStops,
      }
    })()
    const radialGradientProps = (() => {
      if (bgPaint.type !== 'radial') return {}
      const cx = boxX + (boxW * bgPaint.cx) / 100
      const cy = boxY + (boxH * bgPaint.cy) / 100
      const radius = Math.hypot(Math.max(cx - boxX, boxX + boxW - cx), Math.max(cy - boxY, boxY + boxH - cy))
      return {
        fillRadialGradientStartPoint: { x: cx, y: cy },
        fillRadialGradientEndPoint: { x: cx, y: cy },
        fillRadialGradientStartRadius: 0,
        fillRadialGradientEndRadius: Math.max(1, radius),
        fillRadialGradientColorStops: gradientStops,
      }
    })()
    const gradientFillProps = bgPaint.type === 'color' ? {} : { fill: undefined, ...linearGradientProps, ...radialGradientProps }
    const borderCol = visual.borderColor
    const labelText = visual.labelText || '按钮'
    const labelVisible = visual.labelVisible
    const rawIcon = visual.iconRaw
    const iconUrl = visual.iconUrl
    const iconImg = iconUrl ? getCachedHtmlImage(iconUrl) : null
    const iconText = rawIcon && !iconUrl ? rawIcon : ''
    const iconPos = visual.iconPosition
    const iconW = visual.iconWidth
    const iconH = visual.iconHeight
    const iconGap = visual.iconGap
    const iconOffX = visual.iconOffsetX
    const iconOffY = visual.iconOffsetY
    const fontSize = visual.fontSize
    const fontStyle =
      visual.fontWeight === 'bold'
        ? visual.fontStyle === 'italic' ? 'italic bold' : 'bold'
        : visual.fontStyle === 'italic' ? 'italic' : 'normal'
    const padT = visual.paddingTop
    const padR = visual.paddingRight
    const padB = visual.paddingBottom
    const padL = visual.paddingLeft
    const align = visual.align
    const labelOffX = visual.labelOffsetX
    const labelOffY = visual.labelOffsetY
    const labelVGap = visual.labelVGap
    const labelShadowEnabled =
      visual.labelShadowBlur > 0 || visual.labelShadowOffsetX !== 0 || visual.labelShadowOffsetY !== 0
    const bgImg = visual.backgroundImage ? getCachedHtmlImage(visual.backgroundImage) : null
    const contentX = boxX + padL
    const contentY = boxY + padT
    const contentW = Math.max(0, boxW - padL - padR)
    const contentH = Math.max(0, boxH - padT - padB)

    const renderButtonIcon = (x: number, y: number) =>
      iconImg ? (
        <KonvaImage image={iconImg} x={x + iconOffX} y={y + iconOffY} width={iconW} height={iconH} listening={false} />
      ) : iconText ? (
        <Text
          x={x + iconOffX}
          y={y + iconOffY}
          width={iconW}
          height={iconH}
          align="center"
          verticalAlign="middle"
          text={iconText}
          fill={visual.iconColor}
          fontSize={Math.max(8, Math.min(iconW, iconH))}
          fontStyle={fontStyle}
          listening={false}
        />
      ) : null

    const renderLabel = (
      x: number,
      y: number,
      width: number,
      height: number,
      text: string,
      options?: { align?: 'left' | 'center' | 'right'; measureWidth?: boolean },
    ) => {
      if (!labelVisible) return null
      const alignText = options?.align ?? align
      const labelNode = (
        <Text
          x={x + labelOffX}
          y={y + labelOffY}
          width={width}
          height={height}
          align={alignText}
          verticalAlign="middle"
          text={text}
          fill={visual.labelColor}
          fontFamily={visual.fontFamily}
          fontSize={fontSize}
          fontStyle={fontStyle}
          letterSpacing={visual.labelLetterSpacing}
          ellipsis
          wrap="none"
          stroke={visual.labelStrokeWidth > 0 ? visual.labelStrokeColor : undefined}
          strokeWidth={visual.labelStrokeWidth}
          fillAfterStrokeEnabled
          shadowEnabled={labelShadowEnabled}
          shadowColor={visual.labelShadowColor}
          shadowBlur={visual.labelShadowBlur}
          shadowOffsetX={visual.labelShadowOffsetX}
          shadowOffsetY={visual.labelShadowOffsetY}
          listening={false}
        />
      )
      if (visual.labelDecoration === 'none') return labelNode
      const w = options?.measureWidth ? Math.min(width, Math.ceil(text.length * fontSize * 0.62)) : width
      const lineX = x + labelOffX
      const lineY =
        visual.labelDecoration === 'underline'
          ? y + height - 2
          : visual.labelDecoration === 'overline'
            ? y + 2
            : y + height / 2
      return (
        <>
          {labelNode}
          <Line
            points={[lineX, lineY, lineX + w, lineY]}
            stroke={visual.labelColor}
            strokeWidth={Math.max(1, fontSize * 0.06)}
            listening={false}
          />
        </>
      )
    }

    const hasIcon = Boolean(iconImg || iconText)
    const dropW = 0
    const contentRight = boxX + boxW - padR - dropW

    let contentNode: React.ReactNode = null
    if (labelVisible || hasIcon) {
      if ((iconPos === 'top' || iconPos === 'bottom') && hasIcon) {
        const totalH = iconH + (labelVisible ? iconGap + labelVGap + fontSize * 1.25 : 0)
        const startY = contentY + Math.max(0, (contentH - totalH) / 2)
        const iconX =
          align === 'left'
            ? contentX
            : align === 'right'
              ? contentRight - iconW
              : contentX + Math.max(0, (contentW - iconW) / 2)
        const iconY = iconPos === 'top' ? startY : startY + totalH - iconH
        const labelY = iconPos === 'top' ? startY + iconH + iconGap + labelVGap : startY
        contentNode = (
          <>
            {renderButtonIcon(iconX, iconY)}
            {labelVisible
              ? renderLabel(contentX, labelY, contentW, fontSize * 1.25, labelText, { align })
              : null}
          </>
        )
      } else if (hasIcon && (iconPos === 'left' || iconPos === 'right')) {
        let labelW = 0
        for (const ch of labelText) labelW += ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.62
        labelW = Math.min(contentW, Math.ceil(labelW) + 2)
        const totalW = labelVisible
          ? Math.min(contentW, iconW + iconGap + labelW)
          : Math.min(contentW, iconW)
        const startX =
          align === 'left'
            ? contentX
            : align === 'right'
              ? contentRight - totalW
              : contentX + Math.max(0, (contentW - totalW) / 2)
        const iconX = iconPos === 'right' ? startX + Math.max(0, totalW - iconW) : startX
        const labelX = iconPos === 'right' ? startX : startX + iconW + iconGap
        const labelWidth = labelVisible ? Math.max(8, totalW - iconW - iconGap) : 0
        const iconY = contentY + Math.max(0, (contentH - iconH) / 2)
        contentNode = (
          <>
            {renderButtonIcon(iconX, iconY)}
            {labelVisible
              ? renderLabel(labelX, contentY, labelWidth, contentH, labelText, { align: 'left' })
              : null}
          </>
        )
      } else {
        contentNode = labelVisible
          ? renderLabel(contentX, contentY, Math.max(0, contentW - dropW), contentH, labelText, { align })
          : null
      }
    }

    const scale = visual.scale ?? 1
    const scaleOriginX = boxX + boxW / 2
    const scaleOriginY = boxY + boxH / 2
    return (
      <Group {...commonProps}>
        <Group
          x={scaleOriginX * (1 - scale)}
          y={scaleOriginY * (1 - scale)}
          scaleX={scale}
          scaleY={scale}
        >
        <Rect
          x={boxX}
          y={boxY}
          width={boxW}
          height={boxH}
          cornerRadius={radius}
          fill={bgCol}
          {...gradientFillProps}
          stroke={borderCol}
          strokeWidth={sw}
          dash={dash}
          dashOffset={visual.borderDashOffset}
          lineCap={visual.borderCap}
          lineJoin={visual.borderJoin}
          shadowEnabled={Boolean(node.shadowEnabled)}
          shadowColor={node.shadowColor || '#020617'}
          shadowBlur={node.shadowBlur ?? 10}
          shadowOffsetX={node.shadowOffsetX ?? 0}
          shadowOffsetY={node.shadowOffsetY ?? 4}
        />
        {bgImg ? (
          <Group
            clipFunc={(ctx) => {
              if (isCircle) {
                ctx.beginPath()
                ctx.arc(boxX + boxW / 2, boxY + boxH / 2, Math.min(boxW, boxH) / 2, 0, Math.PI * 2)
                ctx.closePath()
                return
              }
              const rr = Math.min(radius, boxW / 2, boxH / 2)
              ctx.beginPath()
              ctx.moveTo(boxX + rr, boxY)
              ctx.arcTo(boxX + boxW, boxY, boxX + boxW, boxY + boxH, rr)
              ctx.arcTo(boxX + boxW, boxY + boxH, boxX, boxY + boxH, rr)
              ctx.arcTo(boxX, boxY + boxH, boxX, boxY, rr)
              ctx.arcTo(boxX, boxY, boxX + boxW, boxY, rr)
              ctx.closePath()
            }}
            listening={false}
          >
            <KonvaImage image={bgImg} x={boxX} y={boxY} width={boxW} height={boxH} />
          </Group>
        ) : null}
        {contentNode}
        </Group>
      </Group>
    )
  }

  if (node.type === 'select' || node.type === 'date-picker' || node.type === 'color-picker') {
    const wc = node.widgetConfig ?? {}
    const isSel = node.type === 'select'
    const isDate = node.type === 'date-picker'
    const isColor = node.type === 'color-picker'
    const isDisabled = Boolean(node.disabled)
    const isWarn = Boolean(wc.warning)
    const pad = wc.inputPadding ?? 10
    const radius = node.cornerRadius ?? 6
    const sw = node.strokeWidth ?? 1.5
    const borderDash = wc.borderType === 'dashed' ? [5, 3] : wc.borderType === 'dotted' ? [2, 2] : undefined
    const bgCol = isDisabled
      ? (wc.disabledBgColor ?? '#1e293b')
      : isWarn
        ? (wc.warnBgColor ?? '#2a1215')
        : (node.fill || '#020617')
    const borderCol = isDisabled
      ? (wc.disabledBorderColor ?? '#334155')
      : isWarn
        ? (wc.warnBorderColor ?? '#ef4444')
        : (node.stroke || '#475569')
    const txtCol = isDisabled
      ? (wc.disabledTextColor ?? '#64748b')
      : isWarn
        ? (wc.warnTextColor ?? '#fca5a5')
        : (node.textColor || '#e2e8f0')
    const selectedText = node.selectedOption ?? node.options?.[0] ?? ''
    const hasValue = isSel ? Boolean(selectedText) : isDate ? Boolean(node.text) : true
    const placeholderCol = wc.placeholderColor ?? '#64748b'
    const displayText = isSel
      ? (selectedText || node.placeholder || '请选择…')
      : isDate
        ? (node.text || node.placeholder || '2026-11-28')
        : (node.stroke || '#38bdf8')
    const showClear = (isSel || isDate) && Boolean(wc.clearable) && hasValue
    const clearW = showClear ? (wc.clearBtnSize ?? 12) + 6 : 0
    const rightIconW = isSel || isDate ? 20 : 0
    const colorSwatchSize = Math.min(h - 10, wc.colorIconSize ?? Math.max(14, h - 12))
    const textStartX = isColor ? pad + colorSwatchSize + (wc.iconLabelGap ?? 8) : pad
    const textW = Math.max(12, w - textStartX - pad - clearW - rightIconW)

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill={bgCol}
          stroke={borderCol}
          strokeWidth={sw}
          dash={borderDash}
        />
        {isColor ? (
          <Rect
            x={pad}
            y={(h - colorSwatchSize) / 2}
            width={colorSwatchSize}
            height={colorSwatchSize}
            cornerRadius={4}
            fill={node.stroke || '#38bdf8'}
            stroke="#94a3b8"
            strokeWidth={1}
            listening={false}
          />
        ) : null}
        <Text
          x={textStartX}
          y={0}
          width={textW}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={displayText}
          fill={hasValue ? txtCol : placeholderCol}
          fontSize={node.fontSize ?? 13}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
        {showClear ? (
          <Text
            x={w - rightIconW - clearW}
            y={0}
            width={clearW}
            height={h}
            align="center"
            verticalAlign="middle"
            text="×"
            fill={wc.clearBtnColor ?? '#94a3b8'}
            fontSize={wc.clearBtnSize ?? 12}
            fontStyle="bold"
            listening={false}
          />
        ) : null}
        {isSel ? (
          <Text
            x={w - rightIconW - 2}
            y={0}
            width={rightIconW}
            height={h}
            align="center"
            verticalAlign="middle"
            text="▾"
            fill={isDisabled ? '#475569' : '#94a3b8'}
            fontSize={Math.max(10, Math.min(16, (node.fontSize ?? 13) * 0.9))}
            listening={false}
          />
        ) : null}
        {isDate ? (
          <Shape
            x={w - rightIconW / 2 - 4}
            y={h / 2}
            listening={false}
            sceneFunc={(ctx) => {
              const s = Math.max(10, Math.min(16, (node.fontSize ?? 13) * 0.95))
              const half = s / 2
              const iconCol = isDisabled ? '#475569' : '#94a3b8'
              ctx.save()
              ctx.strokeStyle = iconCol
              ctx.fillStyle = iconCol
              ctx.lineWidth = Math.max(1.2, s * 0.1)
              ctx.lineCap = 'round'
              ctx.lineJoin = 'round'
              // 日历外框（略微下移给顶部挂环留空间）
              const topY = -half + s * 0.16
              const boxH = s * 0.84
              const r = Math.max(1.5, s * 0.14)
              ctx.beginPath()
              ctx.moveTo(-half + r, topY)
              ctx.lineTo(half - r, topY)
              ctx.quadraticCurveTo(half, topY, half, topY + r)
              ctx.lineTo(half, topY + boxH - r)
              ctx.quadraticCurveTo(half, topY + boxH, half - r, topY + boxH)
              ctx.lineTo(-half + r, topY + boxH)
              ctx.quadraticCurveTo(-half, topY + boxH, -half, topY + boxH - r)
              ctx.lineTo(-half, topY + r)
              ctx.quadraticCurveTo(-half, topY, -half + r, topY)
              ctx.closePath()
              ctx.stroke()
              // 顶部两个挂环
              ctx.beginPath()
              ctx.moveTo(-s * 0.22, -half)
              ctx.lineTo(-s * 0.22, topY + s * 0.12)
              ctx.moveTo(s * 0.22, -half)
              ctx.lineTo(s * 0.22, topY + s * 0.12)
              ctx.stroke()
              // 顶部横线
              const headY = topY + boxH * 0.34
              ctx.beginPath()
              ctx.moveTo(-half, headY)
              ctx.lineTo(half, headY)
              ctx.stroke()
              // 日期小圆点 (2x3)
              const dotR = Math.max(0.8, s * 0.06)
              const cols = [-s * 0.24, 0, s * 0.24]
              const rows = [headY + boxH * 0.24, headY + boxH * 0.48]
              for (const ry of rows) {
                for (const rx of cols) {
                  ctx.beginPath()
                  ctx.arc(rx, ry, dotR, 0, Math.PI * 2)
                  ctx.fill()
                }
              }
              ctx.restore()
            }}
          />
        ) : null}
      </Group>
    )
  }

  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} cornerRadius={node.cornerRadius} fill={effectiveFill} {...strokeProps} />
      {dash3dProps ? <Rect width={w} height={h} cornerRadius={node.cornerRadius} fill="transparent" {...dash3dProps} /> : null}
      {node.type === 'panel' ? (
        <>
          <Rect width={w} height={32} cornerRadius={[node.cornerRadius, node.cornerRadius, 0, 0]} fill={toGrayColor('#1e293b', isGray)} />
          <Text x={12} y={8} text={node.text ?? node.name} fill={toGrayColor('#e2e8f0', isGray)} fontSize={13} fontStyle="bold" />
        </>
      ) : node.text ? (
        <Text width={w} height={h} align="center" verticalAlign="middle" text={node.text} fill={effectiveTextColor} fontSize={node.fontSize} />
      ) : null}
      <InsetShadowOverlay node={node} width={w} height={h} cornerRadius={node.cornerRadius} isGray={isGray} />
    </Group>
  )
}

function Embedded2DSceneContent({
  scene,
  width,
  height,
  embedDepth,
  customSymbols,
  resourceAssets,
  datasetData,
  canvasScale,
  embeddedScenes,
}: {
  scene: SceneDocument
  width: number
  height: number
  embedDepth: number
  customSymbols: CustomSymbolSpec[]
  resourceAssets: ResourceAsset[]
  datasetData: Record<string, unknown>
  canvasScale: number
  embeddedScenes: Record<string, SceneDocument>
}) {
  const sceneW = Math.max(1, scene.canvas2d?.width ?? 1920)
  const sceneH = Math.max(1, scene.canvas2d?.height ?? 1080)
  const scale = Math.min(width / sceneW, height / sceneH)
  const offsetX = (width - sceneW * scale) / 2
  const offsetY = (height - sceneH * scale) / 2
  const sceneLayers = scene.layers ?? []
  const defaultLayerId = (sceneLayers.find((layer) => layer.id === 'layer-default') ?? sceneLayers[0])?.id ?? 'layer-default'
  const hiddenLayerIds = new Set(sceneLayers.filter((layer) => !layer.visible).map((layer) => layer.id))
  const nodes = applyCanvas2DNodeDefaults(
    applyNodeLayouts(scene.nodes2d ?? []).filter(
      (child) =>
        child.visible !== false &&
        !hiddenLayerIds.has(child.layerId ?? defaultLayerId) &&
        !(child.type === 'embed-view' && (child.widgetConfig?.embedSceneId ?? '') === scene.id),
    ),
    scene.canvas2d,
  )
  return (
    <Group x={offsetX} y={offsetY} scaleX={scale} scaleY={scale} listening={false}>
      {nodes.map((child) => (
        <WidgetShape
          key={`embed-${scene.id}-${child.id}`}
          node={child}
          dashOffset={0}
          customSymbols={scene.customSymbols ?? customSymbols}
          resourceAssets={resourceAssets}
          datasetData={datasetData}
          canvasScale={canvasScale}
          mode="preview"
          draggable={false}
          listening={false}
          onSelect={() => {}}
          onDragEnd={() => {}}
          onTransformEnd={() => {}}
          onToggleSwitch={() => {}}
          registerRef={() => {}}
          embeddedScenes={embeddedScenes}
          embedDepth={embedDepth + 1}
        />
      ))}
    </Group>
  )
}

function Embedded3DSceneContent({
  scene,
  width,
  height,
}: {
  scene: SceneDocument
  width: number
  height: number
}) {
  const thumb = useHtmlImage(scene.thumbnailUrl)
  if (thumb && thumb.naturalWidth > 0 && thumb.naturalHeight > 0) {
    const scale = Math.min(width / thumb.naturalWidth, height / thumb.naturalHeight)
    const dw = thumb.naturalWidth * scale
    const dh = thumb.naturalHeight * scale
    return (
      <KonvaImage
        image={thumb}
        x={(width - dw) / 2}
        y={(height - dh) / 2}
        width={dw}
        height={dh}
        listening={false}
      />
    )
  }
  const bg = scene.environment3d?.backgroundColor || '#0b1220'
  const grid = scene.environment3d?.gridSize ?? 40
  const lines: number[][] = []
  const count = 8
  for (let i = -count; i <= count; i += 1) {
    const t = i / count
    lines.push([width * 0.5 + t * width * 0.75, height * 0.5, width * 0.5, height * 0.5 + 12 + t * height * 0.55])
    lines.push([width * 0.5 + t * width * 0.75, height * 0.5, width * 0.5, height * 0.5 - 12 + t * height * 0.55])
  }
  return (
    <Group listening={false}>
      <Rect width={width} height={height} fill={bg} />
      {lines.map((pts, idx) => (
        <Line
          key={`embed-3d-grid-${idx}`}
          points={pts}
          stroke="rgba(56,189,248,0.16)"
          strokeWidth={Math.max(0.5, grid / 160)}
          listening={false}
        />
      ))}
      {(scene.nodes3d ?? []).slice(0, 24).map((child, idx) => {
        const transform = 'transform' in child ? child.transform : undefined
        const pos = transform && Array.isArray(transform.position) ? transform.position : undefined
        if (!pos) return null
        const px = width * 0.5 + (Number(pos[0]) - Number(scene.camera3d?.target?.[0] ?? 0)) * 10
        const py = height * 0.55 - (Number(pos[2]) - Number(scene.camera3d?.target?.[2] ?? 0)) * 6
        return (
          <Rect
            key={`embed-3d-node-${child.id ?? idx}`}
            x={Math.max(4, Math.min(width - 16, px))}
            y={Math.max(4, Math.min(height - 16, py))}
            width={10}
            height={10}
            cornerRadius={2}
            fill="rgba(124,58,237,0.7)"
            stroke="rgba(196,181,253,0.75)"
            strokeWidth={0.8}
            listening={false}
          />
        )
      })}
    </Group>
  )
}

function EmbeddedViewContent({
  node,
  w,
  h,
  fill,
  embeddedScenes,
  embedDepth,
  customSymbols,
  resourceAssets,
  datasetData,
  canvasScale,
}: {
  node: Node2D
  w: number
  h: number
  fill: string
  embeddedScenes: Record<string, SceneDocument>
  embedDepth: number
  customSymbols: CustomSymbolSpec[]
  resourceAssets: ResourceAsset[]
  datasetData: Record<string, unknown>
  canvasScale: number
}) {
  const wc = node.widgetConfig ?? {}
  const sceneId = wc.embedSceneId ?? ''
  const scene = sceneId ? embeddedScenes[sceneId] : undefined
  const loadingEnabled = wc.viewLoading !== false
  const contentRef = useRef<Konva.Group>(null)

  useEffect(() => {
    const group = contentRef.current
    if (!group) return
    if (!loadingEnabled || !scene) {
      group.opacity(1)
      return
    }
    group.opacity(0)
    const tween = new Konva.Tween({
      node: group,
      opacity: 1,
      duration: 0.28,
      easing: Konva.Easings.EaseInOut,
    })
    tween.play()
    return () => {
      tween.destroy()
    }
  }, [sceneId, scene?.id, loadingEnabled])

  useEffect(() => {
    if (!sceneId || !scene) return
    const rawCode = wc.viewLoadedCode
    const code = typeof rawCode === 'string' ? rawCode.trim() : ''
    if (!code) return
    let cancelled = false
    const frame = window.requestAnimationFrame(() => {
      if (cancelled) return
      try {
        const runner = new Function('view', 'data', 'event', code)
        runner(
          {
            id: scene.id,
            name: scene.name,
            mode: scene.mode,
            width: scene.canvas2d?.width ?? 1920,
            height: scene.canvas2d?.height ?? 1080,
            scene,
          },
          datasetData,
          { type: 'loaded', sceneId },
        )
      } catch (error) {
        console.warn('[embed-view] viewLoaded callback failed:', error)
      }
    })
    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId, scene?.id, wc.viewLoadedCode])

  const radius = Math.max(0, Math.min(node.cornerRadius ?? 0, w / 2, h / 2))
  const bgFill = fill === 'transparent' || fill === 'none' ? 'transparent' : (fill || '#0b1220')
  const canRenderScene = Boolean(scene) && embedDepth < 2
  const { dash: embedBorderDash, dashOffset: embedBorderDashOffset } = resolveBorderDash(node)

  return (
    <Group>
      <Group
        clipFunc={(ctx) => {
          if (radius <= 0) {
            ctx.rect(0, 0, w, h)
            return
          }
          ctx.beginPath()
          ctx.moveTo(radius, 0)
          ctx.arcTo(w, 0, w, h, radius)
          ctx.arcTo(w, h, 0, h, radius)
          ctx.arcTo(0, h, 0, 0, radius)
          ctx.arcTo(0, 0, w, 0, radius)
          ctx.closePath()
        }}
      >
        <Rect width={w} height={h} fill={bgFill} listening />
        {scene ? (
          <Group ref={contentRef} listening={false}>
            {canRenderScene ? (
              scene.mode === '3d' ? (
                <Embedded3DSceneContent scene={scene} width={w} height={h} />
              ) : (
                <Embedded2DSceneContent
                  scene={scene}
                  width={w}
                  height={h}
                  embedDepth={embedDepth}
                  customSymbols={customSymbols}
                  resourceAssets={resourceAssets}
                  datasetData={datasetData}
                  canvasScale={canvasScale}
                  embeddedScenes={embeddedScenes}
                />
              )
            ) : null}
          </Group>
        ) : null}
      </Group>
      {(node.strokeWidth ?? 0) > 0 ? (
        <Rect
          width={w}
          height={h}
          cornerRadius={radius}
          fill="transparent"
          stroke={node.stroke || '#ffffff'}
          strokeWidth={node.strokeWidth ?? 0}
          dash={embedBorderDash}
          dashOffset={embedBorderDashOffset}
          listening={false}
        />
      ) : null}
    </Group>
  )
}

function evalDriverEasing(t: number, easing?: string): number {
  const x = Math.max(0, Math.min(1, t))
  if (easing === 'easeInOut') return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
  if (easing === 'easeOut') return 1 - (1 - x) * (1 - x)
  if (easing === 'bounce') {
    if (x < 1 / 2.75) return 7.5625 * x * x
    if (x < 2 / 2.75) {
      const u = x - 1.5 / 2.75
      return 7.5625 * u * u + 0.75
    }
    if (x < 2.5 / 2.75) {
      const u = x - 2.25 / 2.75
      return 7.5625 * u * u + 0.9375
    }
    const u = x - 2.625 / 2.75
    return 7.5625 * u * u + 0.984375
  }
  return x
}

function lerpDriverHex(c1: string, c2: string, t: number): string {
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '')
    if (clean.length === 3) {
      return [
        parseInt(clean[0]! + clean[0]!, 16),
        parseInt(clean[1]! + clean[1]!, 16),
        parseInt(clean[2]! + clean[2]!, 16),
      ]
    }
    if (clean.length === 6) {
      return [
        parseInt(clean.slice(0, 2), 16),
        parseInt(clean.slice(2, 4), 16),
        parseInt(clean.slice(4, 6), 16),
      ]
    }
    return [56, 189, 248]
  }
  const [r1, g1, b1] = parse(c1)
  const [r2, g2, b2] = parse(c2)
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0')
  return `#${toHex(r1 + (r2 - r1) * t)}${toHex(g1 + (g2 - g1) * t)}${toHex(b1 + (b2 - b1) * t)}`
}

function applyCommonAnimDrivers(node: Node2D, drivers: Node2D[], elapsedMs: number): Node2D {
  const matching = drivers.filter((d) => d.widgetConfig?.animTargetNodeId === node.id)
  if (matching.length === 0) return node
  let next: Node2D = { ...node }
  for (const drv of matching) {
    const wc = drv.widgetConfig ?? {}
    const delay = wc.animDelayMs ?? 0
    const speed = drv.animSpeed ?? 1
    const duration = Math.max(100, (wc.animDurationMs ?? 1500) / Math.max(0.1, speed))
    const rawElapsed = elapsedMs - delay
    if (rawElapsed < 0) continue
    const loopCount = wc.loop === false ? 1 : (wc.animLoopCount ?? 0)
    const cycles = rawElapsed / duration
    let rawT: number
    if (loopCount > 0 && cycles >= loopCount) {
      rawT = wc.nextLoopReverse && loopCount % 2 === 0 ? 0 : 1
    } else {
      const cycleIdx = Math.floor(cycles)
      const frac = cycles - cycleIdx
      rawT = wc.nextLoopReverse && cycleIdx % 2 === 1 ? 1 - frac : frac
    }
    const eased = evalDriverEasing(rawT, wc.animEasing)
    const prop = wc.animProperty ?? 'rotation'
    if (prop === 'fill' || prop === 'stroke') {
      const col = lerpDriverHex(wc.animFromColor ?? '#38bdf8', wc.animToColor ?? '#ef4444', eased)
      next = prop === 'fill' ? { ...next, fill: col } : { ...next, stroke: col }
    } else {
      const defaultFrom = prop === 'scale' ? 1 : prop === 'opacity' ? 0.25 : 0
      const defaultTo = prop === 'rotation' ? 360 : prop === 'scale' ? 1.25 : prop === 'opacity' ? 1 : 80
      const fromV = wc.animFromValue ?? defaultFrom
      const toV = wc.animToValue ?? defaultTo
      const val = fromV + (toV - fromV) * eased
      if (prop === 'rotation') next = { ...next, rotation: next.rotation + val }
      else if (prop === 'opacity') next = { ...next, opacity: Math.max(0, Math.min(1, val)) }
      else if (prop === 'scale') next = { ...next, scaleX: (next.scaleX ?? 1) * val, scaleY: (next.scaleY ?? 1) * val }
      else if (prop === 'x') next = { ...next, x: next.x + val }
      else if (prop === 'y') next = { ...next, y: next.y + val }
      else if (prop === 'value') next = { ...next, value: val }
    }
  }
  return next
}

function applyNodeLayouts(nodes: Node2D[]): Node2D[] {
  if (!nodes.some((n) => n.hostNodeId && (n.layoutH || n.layoutV))) return nodes
  const byId = new Map(nodes.map((n) => [n.id, n]))
  return nodes.map((node) => {
    if (!node.hostNodeId) return node
    const host = byId.get(node.hostNodeId)
    if (!host || host.id === node.id) return node
    const patch: Partial<Node2D> = {}
    const w = Math.max(1, node.width)
    const h = Math.max(1, node.height)
    if (node.layoutH === 'left') patch.x = host.x
    else if (node.layoutH === 'right') patch.x = host.x + host.width - w
    else if (node.layoutH === 'center') patch.x = host.x + (host.width - w) / 2
    else if (node.layoutH === 'leftright') {
      patch.x = host.x
      patch.width = host.width
    } else if (node.layoutH === 'scale') {
      patch.x = host.x
      patch.width = host.width
    }
    if (node.layoutV === 'top') patch.y = host.y
    else if (node.layoutV === 'bottom') patch.y = host.y + host.height - h
    else if (node.layoutV === 'center') patch.y = host.y + (host.height - h) / 2
    else if (node.layoutV === 'topbottom') {
      patch.y = host.y
      patch.height = host.height
    } else if (node.layoutV === 'scale') {
      patch.y = host.y
      patch.height = host.height
    }
    return Object.keys(patch).length > 0 ? { ...node, ...patch } : node
  })
}

export function Viewport2D({
  nodes,
  selectedId,
  selectedIds = [],
  layers = [],
  customSymbols = [],
  resourceAssets = [],
  backgroundColor,
  gridVisible = false,
  gridSize = 28,
  maskText = false,
  iconCanvas,
  onUpdateIconCanvas,
  canvas2d,
  embeddedScenes = {},
  artboardSize,
  activeState,
  activeAnimations = [],
  previewingNodeAnim = null,
  runtimeNodeAnims,
  sceneProperties = [],
  datasetData = {},
  optimisticNodePatches,
  runtimePanels = [],
  onCloseRuntimePanel,
  theme = 'dark',
  mode,
  onSelect,
  onSelectMany,
  onUpdateNode,
  onAlign,
  onAutoLayout,
  onNodeEvent: onNodeEventRaw,
  onCanvasEvent: onCanvasEventRaw,
  onNodeContextMenu,
  onCanvasContextMenu,
  onDropAsset,
  onCaptureReady,
  drawing2DType = null,
  onFinishDraw2D,
  onCancelDraw2D,
  onCreateEdge2D,
}: Viewport2DProps) {
  const defaultLayerId = (layers.find((l) => l.id === 'layer-default') ?? layers[0])?.id ?? 'layer-default'
  const resolveLayerId = (node: { layerId?: string }) => node.layerId ?? defaultLayerId
  const layerMap = new Map(layers.map((layer) => [layer.id, layer]))
  const layerFor = (node: { layerId?: string }) => layerMap.get(resolveLayerId(node))
  const isLayerHidden = (node: { layerId?: string }) => layerFor(node)?.visible === false
  const isLayerSelectableFor = (node: { layerId?: string }) => {
    const layer = layerFor(node)
    return !layer || (!layer.locked && layer.selectable !== false)
  }
  const isLayerMovableFor = (node: { layerId?: string }) => {
    const layer = layerFor(node)
    return !layer || (!layer.locked && layer.movable !== false)
  }
  const isLayerEditableFor = (node: { layerId?: string }) => {
    const layer = layerFor(node)
    return !layer || (!layer.locked && layer.editable !== false)
  }

  const onNodeEventPropRef = useRef(onNodeEventRaw)
  onNodeEventPropRef.current = onNodeEventRaw
  const onCanvasEventPropRef = useRef(onCanvasEventRaw)
  onCanvasEventPropRef.current = onCanvasEventRaw
  const pendingNodeClickRef = useRef<{ timer: ReturnType<typeof setTimeout> } | null>(null)
  const pendingBgClickRef = useRef<{ timer: ReturnType<typeof setTimeout> } | null>(null)

  const onNodeEvent = (nodeId: string, trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => {
    const normalizedTrigger = trigger === 'valueChange' ? 'change' : trigger
    if (normalizedTrigger === 'click') {
      if (pendingNodeClickRef.current) clearTimeout(pendingNodeClickRef.current.timer)
      pendingNodeClickRef.current = {
        timer: setTimeout(() => {
          pendingNodeClickRef.current = null
          onNodeEventPropRef.current?.(nodeId, 'click', eventData)
        }, CANVAS_CLICK_DELAY_MS),
      }
      return
    }
    if (normalizedTrigger === 'dblclick') {
      if (pendingNodeClickRef.current) {
        clearTimeout(pendingNodeClickRef.current.timer)
        pendingNodeClickRef.current = null
      }
      onNodeEventPropRef.current?.(nodeId, 'dblclick', eventData)
      return
    }
    onNodeEventPropRef.current?.(nodeId, normalizedTrigger, eventData)
  }

  const onCanvasEvent = (eventKey: Canvas2DSceneEventKey, eventData?: Record<string, unknown>) => {
    if (eventKey === 'bgClick') {
      if (pendingBgClickRef.current) clearTimeout(pendingBgClickRef.current.timer)
      pendingBgClickRef.current = {
        timer: setTimeout(() => {
          pendingBgClickRef.current = null
          onCanvasEventPropRef.current?.('bgClick', eventData)
        }, CANVAS_CLICK_DELAY_MS),
      }
      return
    }
    if (eventKey === 'bgDbClick') {
      if (pendingBgClickRef.current) {
        clearTimeout(pendingBgClickRef.current.timer)
        pendingBgClickRef.current = null
      }
      onCanvasEventPropRef.current?.('bgDbClick', eventData)
      return
    }
    onCanvasEventPropRef.current?.(eventKey, eventData)
  }

  useEffect(() => {
    return () => {
      if (pendingNodeClickRef.current) clearTimeout(pendingNodeClickRef.current.timer)
      if (pendingBgClickRef.current) clearTimeout(pendingBgClickRef.current.timer)
      pendingNodeClickRef.current = null
      pendingBgClickRef.current = null
    }
  }, [mode])

  const resolvedNodes = useMemo(() => {
    const withCanvasDefaults = applyCanvas2DNodeDefaults(nodes, canvas2d)
    const withResourceProps = withCanvasDefaults.map((node) => {
      const withProps =
        node.type === 'resource-instance'
          ? {
              ...node,
              customProperties: getResourceInstanceEffectiveProperties(node, resourceAssets),
            }
          : node
      const interactive = resolveCanvasNodeInteractive(withProps, iconCanvas, resourceAssets, mode)
      return interactive === withProps.interactive ? withProps : { ...withProps, interactive }
    })
    const base =
      mode === 'preview'
        ? resolveNodes2DBindings(withResourceProps, sceneProperties, datasetData)
        : withResourceProps
    const withOptimistic =
      mode === 'preview' && optimisticNodePatches && Object.keys(optimisticNodePatches).length > 0
        ? base.map((node) =>
            optimisticNodePatches[node.id] ? { ...node, ...optimisticNodePatches[node.id] } : node,
          )
        : base
    return applyNodeLayouts(withOptimistic)
  }, [nodes, sceneProperties, datasetData, optimisticNodePatches, mode, resourceAssets, iconCanvas, canvas2d?.componentStyle, canvas2d?.pixelPerfect])
  for (const n of resolvedNodes) {
    if (n.type !== 'chart-line') continue
    const cfg = resolveLineChartConfig(n.widgetConfig ?? {}, n)
    if (cfg.visualMap?.mode === 'builtin') registerVisualMap(cfg.visualMap)
  }
  const visibleNodes = resolvedNodes.filter(
    (n) =>
      n.visible &&
      !isLayerHidden(n) &&
      (!activeState || !n.state || n.state === activeState),
  )
  const orderedRenderNodes = useMemo(() => {
    const rank = (n: Node2D) => {
      if (n.type !== 'embed-view') return 1
      const wc = n.widgetConfig ?? {}
      if (wc.antiOcclusion) return 2
      if (wc.beforeCanvas) return 0
      return 1
    }
    return visibleNodes
      .map((n, index) => ({ n, index, rank: rank(n) }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .map((item) => item.n)
  }, [visibleNodes])
  const rawBg = iconCanvas?.backgroundColor ?? backgroundColor ?? '#ffffff'
  const isDefaultDarkBg = !rawBg || ['#0b1220', '#020617', '#0f172a'].includes(rawBg.trim().toLowerCase())
  const effectiveBg = theme === 'light' && isDefaultDarkBg ? '#f1f5f9' : rawBg
  const isDefaultDarkGrid = (c?: string) => !c || ['#162238', '#1e293b', '#1e3050', '#334155'].includes(c.trim().toLowerCase())
  const effectiveGridLightColor =
    theme === 'light' && isDefaultDarkGrid(iconCanvas?.gridLightColor) ? '#e2e8f0' : iconCanvas?.gridLightColor
  const effectiveGridThickColor =
    theme === 'light' && isDefaultDarkGrid(iconCanvas?.gridThickColor) ? '#cbd5e1' : iconCanvas?.gridThickColor
  const effectiveGridVisible = iconCanvas ? iconCanvas.showGrid : gridVisible
  const effectiveGridSize = iconCanvas?.gridSize ?? gridSize
  const canvasVisible = iconCanvas ? iconCanvas.visible : true
  const canvasOpacity = iconCanvas ? iconCanvas.opacity : 1
  const boundExtend = iconCanvas?.boundExtend ?? 0
  const customClipFunc = iconCanvas?.clipFunc?.trim()
  const clipNode =
    iconCanvas?.clip && iconCanvas.clipNodeId
      ? visibleNodes.find((n) => n.id === iconCanvas.clipNodeId)
      : undefined
  const artboardClipProps =
    iconCanvas?.clip && artboardSize
      ? clipNode
        ? {
            clipFunc: (ctx: any) => {
              try {
                drawNodeClipPath(ctx, clipNode)
              } catch {
                ctx.beginPath()
                ctx.rect(0, 0, artboardSize.width, artboardSize.height)
              }
            },
          }
        : customClipFunc
          ? {
              clipFunc: (ctx: any) => {
                try {
                  const fn =
                    customClipFunc.startsWith('function') || customClipFunc.includes('=>')
                      ? (new Function(`return (${customClipFunc})`)() as (...args: unknown[]) => unknown)
                      : (new Function('g', 'width', 'height', 'data', 'view', 'image', customClipFunc) as (
                          ...args: unknown[]
                        ) => unknown)
                  fn(ctx, artboardSize.width, artboardSize.height, undefined, undefined, undefined)
                } catch {
                  ctx.beginPath()
                  ctx.rect(
                    -boundExtend,
                    -boundExtend,
                    artboardSize.width + boundExtend * 2,
                    artboardSize.height + boundExtend * 2,
                  )
                }
              },
            }
          : {
              clipX: -boundExtend,
              clipY: -boundExtend,
              clipWidth: artboardSize.width + boundExtend * 2,
              clipHeight: artboardSize.height + boundExtend * 2,
            }
      : {}
  const computeObjectSnap = (
    node: Node2D,
    rawX: number,
    rawY: number,
  ): { x: number; y: number; guideX?: number; guideY?: number } => {
    let x = rawX
    let y = rawY
    let guideX: number | undefined
    let guideY: number | undefined
    if (node.type === 'line' || node.type === 'pipe2d' || node.type === 'edge2d' || node.type === 'edge' || node.type === 'cross-line') {
      return { x, y }
    }
    const threshold = 6 / Math.max(0.25, scale)
    const w = Math.max(20, node.width)
    const h = Math.max(20, node.height)
    const ox = node.anchorX !== undefined ? w * node.anchorX : 0
    const oy = node.anchorY !== undefined ? h * node.anchorY : 0
    const left = rawX - ox
    const top = rawY - oy
    const dragXAnchors = [left, left + w / 2, left + w]
    const dragYAnchors = [top, top + h / 2, top + h]
    let bestDx = 0
    let bestDxDist = threshold
    let matchedX: number | undefined
    let bestDy = 0
    let bestDyDist = threshold
    let matchedY: number | undefined
    for (const other of visibleNodes) {
      if (other.id === node.id || other.type === 'edge2d') continue
      if (other.parentId && other.parentId === node.parentId && other.id === node.id) continue
      const ow = Math.max(20, other.width)
      const oh = Math.max(20, other.height)
      const oox = other.anchorX !== undefined ? ow * other.anchorX : 0
      const ooy = other.anchorY !== undefined ? oh * other.anchorY : 0
      const oLeft = other.x - oox
      const oTop = other.y - ooy
      const otherXAnchors = [oLeft, oLeft + ow / 2, oLeft + ow]
      const otherYAnchors = [oTop, oTop + oh / 2, oTop + oh]
      for (const da of dragXAnchors) {
        for (const oa of otherXAnchors) {
          const diff = oa - da
          const dist = Math.abs(diff)
          if (dist < bestDxDist || (dist === bestDxDist && bestDx === 0)) {
            if (dist <= threshold) {
              bestDxDist = dist
              bestDx = diff
              matchedX = oa
            }
          }
        }
      }
      for (const da of dragYAnchors) {
        for (const oa of otherYAnchors) {
          const diff = oa - da
          const dist = Math.abs(diff)
          if (dist < bestDyDist || (dist === bestDyDist && bestDy === 0)) {
            if (dist <= threshold) {
              bestDyDist = dist
              bestDy = diff
              matchedY = oa
            }
          }
        }
      }
    }
    if (matchedX !== undefined) {
      x = rawX + bestDx
      guideX = matchedX
    }
    if (matchedY !== undefined) {
      y = rawY + bestDy
      guideY = matchedY
    }
    return { x, y, guideX, guideY }
  }

  const snapToGuides = (node: Node2D, rawX: number, rawY: number): { x: number; y: number } => {
    const objectSnap = computeObjectSnap(node, rawX, rawY)
    let x = objectSnap.x
    let y = objectSnap.y
    if (iconCanvas?.alignmentGuideEnabled) {
      const threshold = 6 / Math.max(0.25, scale)
      const w = Math.max(20, node.width)
      const h = Math.max(20, node.height)
      const ox = node.anchorX !== undefined ? w * node.anchorX : 0
      const oy = node.anchorY !== undefined ? h * node.anchorY : 0
      for (const gx of iconCanvas.xAlignmentGuides) {
        const left = x - ox
        const center = left + w / 2
        const right = left + w
        if (Math.abs(left - gx) <= threshold) {
          x = gx + ox
          break
        }
        if (Math.abs(center - gx) <= threshold) {
          x = gx - w / 2 + ox
          break
        }
        if (Math.abs(right - gx) <= threshold) {
          x = gx - w + ox
          break
        }
      }
      for (const gy of iconCanvas.yAlignmentGuides) {
        const top = y - oy
        const middle = top + h / 2
        const bottom = top + h
        if (Math.abs(top - gy) <= threshold) {
          y = gy + oy
          break
        }
        if (Math.abs(middle - gy) <= threshold) {
          y = gy - h / 2 + oy
          break
        }
        if (Math.abs(bottom - gy) <= threshold) {
          y = gy - h + oy
          break
        }
      }
    }
    const roundCoord = (node.pixelPerfect ?? iconCanvas?.pixelPerfect ?? true) !== false
    return {
      x: roundCoord ? Math.round(x) : x,
      y: roundCoord ? Math.round(y) : y,
    }
  }
  const containerRef = useRef<HTMLDivElement>(null)
  const contentLayerRef = useRef<Konva.Layer>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const shapeRefs = useRef<Map<string, Konva.Node>>(new Map())
  const [size, setSize] = useState({ width: 1000, height: 640 })
  const [scale, setScale] = useState(1)
  const [stagePos, setStagePos] = useState({ x: 24, y: 24 })
  const scaleRef = useRef(scale)
  scaleRef.current = scale
  const onNodeEventRef = useRef(onNodeEvent)
  onNodeEventRef.current = onNodeEvent
  const hoverTimerRef = useRef<{ timer: ReturnType<typeof setTimeout> | null; nodeId: string | null }>({
    timer: null,
    nodeId: null,
  })
  const previewDragRef = useRef<{
    nodeId: string
    startClientX: number
    startClientY: number
    lastClientX: number
    lastClientY: number
    started: boolean
  } | null>(null)

  const clearNodeHover = useCallback((nodeId?: string) => {
    const cur = hoverTimerRef.current
    if (cur.timer && (!nodeId || cur.nodeId === nodeId)) {
      clearTimeout(cur.timer)
      hoverTimerRef.current = { timer: null, nodeId: null }
    }
  }, [])

  const scheduleNodeHover = useCallback(
    (nodeId: string, eventData?: Record<string, unknown>) => {
      if (mode !== 'preview') return
      clearNodeHover()
      const timer = setTimeout(() => {
        hoverTimerRef.current = { timer: null, nodeId: null }
        onNodeEventRef.current?.(nodeId, 'hover', eventData)
      }, 500)
      hoverTimerRef.current = { timer, nodeId }
    },
    [mode, clearNodeHover],
  )

  const beginPreviewNodePointerDrag = useCallback(
    (nodeId: string, clientX: number, clientY: number, button = 0) => {
      if (mode !== 'preview' || button !== 0) return
      previewDragRef.current = {
        nodeId,
        startClientX: clientX,
        startClientY: clientY,
        lastClientX: clientX,
        lastClientY: clientY,
        started: false,
      }
    },
    [mode],
  )

  useEffect(() => {
    if (mode !== 'preview') {
      clearNodeHover()
      previewDragRef.current = null
      return
    }
    const handleWinMove = (ev: MouseEvent) => {
      const st = previewDragRef.current
      if (!st) return
      const curScale = Math.max(0.01, scaleRef.current)
      if ((ev.buttons & 1) === 0) {
        previewDragRef.current = null
        if (st.started) {
          onNodeEventRef.current?.(st.nodeId, 'endDrag', {
            clientX: ev.clientX,
            clientY: ev.clientY,
            dx: (ev.clientX - st.startClientX) / curScale,
            dy: (ev.clientY - st.startClientY) / curScale,
            deltaX: ev.clientX - st.lastClientX,
            deltaY: ev.clientY - st.lastClientY,
          })
        }
        return
      }
      const totalDx = ev.clientX - st.startClientX
      const totalDy = ev.clientY - st.startClientY
      if (!st.started && Math.hypot(totalDx, totalDy) < 3) return
      clearNodeHover()
      const payload = {
        clientX: ev.clientX,
        clientY: ev.clientY,
        dx: totalDx / curScale,
        dy: totalDy / curScale,
        deltaX: ev.clientX - st.lastClientX,
        deltaY: ev.clientY - st.lastClientY,
      }
      if (!st.started) {
        st.started = true
        onNodeEventRef.current?.(st.nodeId, 'beginDrag', payload)
      } else {
        onNodeEventRef.current?.(st.nodeId, 'drag', payload)
      }
      st.lastClientX = ev.clientX
      st.lastClientY = ev.clientY
    }
    const handleWinUp = (ev: MouseEvent) => {
      const st = previewDragRef.current
      if (!st) return
      previewDragRef.current = null
      if (st.started) {
        const curScale = Math.max(0.01, scaleRef.current)
        onNodeEventRef.current?.(st.nodeId, 'endDrag', {
          clientX: ev.clientX,
          clientY: ev.clientY,
          dx: (ev.clientX - st.startClientX) / curScale,
          dy: (ev.clientY - st.startClientY) / curScale,
          deltaX: ev.clientX - st.lastClientX,
          deltaY: ev.clientY - st.lastClientY,
        })
      }
    }
    window.addEventListener('mousemove', handleWinMove)
    window.addEventListener('mouseup', handleWinUp)
    return () => {
      clearNodeHover()
      previewDragRef.current = null
      window.removeEventListener('mousemove', handleWinMove)
      window.removeEventListener('mouseup', handleWinUp)
    }
  }, [mode, clearNodeHover])
  const [drawPoints, setDrawPoints] = useState<Array<[number, number]>>([])
  const [drawHover, setDrawHover] = useState<[number, number] | null>(null)
  const [dragGuides, setDragGuides] = useState<{ x?: number; y?: number }>({})
  const [edgeHoverPoint, setEdgeHoverPoint] = useState<EdgeAttachPoint | null>(null)
  const [edgeDragSource, setEdgeDragSource] = useState<EdgeAttachPoint | null>(null)
  const [edgeDragTarget, setEdgeDragTarget] = useState<EdgeAttachPoint | null>(null)
  const [edgePointer, setEdgePointer] = useState<[number, number] | null>(null)
  const [busStart, setBusStart] = useState<[number, number] | null>(null)

  const isDrawingActive = mode === 'edit' && Boolean(drawing2DType)
  const isEdgeDrawing = isDrawingActive && (drawing2DType === 'edge' || drawing2DType === 'cross-line')
  const isBusDrawing = isDrawingActive && drawing2DType === 'bus-line'
  const resolveBusDrawPoint = (wx: number, wy: number, start: [number, number]): [number, number] => {
    const dx = wx - start[0]
    const dy = wy - start[1]
    const len = Math.hypot(dx, dy)
    if (len < 0.001) return [Math.round(wx), Math.round(wy)]
    let angle = Math.atan2(dy, dx)
    const halfPi = Math.PI / 2
    const remainder = angle % halfPi
    angle -= remainder
    if (Math.abs(remainder) > Math.PI / 4) angle += remainder > 0 ? halfPi : -halfPi
    return [Math.round(start[0] + Math.cos(angle) * len), Math.round(start[1] + Math.sin(angle) * len)]
  }
  const edgeAttachPoints = useMemo<EdgeAttachPoint[]>(() => {
    if (!isEdgeDrawing) return []
    const points: EdgeAttachPoint[] = []
    for (const n of visibleNodes) {
      if (n.type === 'edge' || n.type === 'cross-line' || n.type === 'edge2d') continue
      if (n.selectable === false) continue
      if (!isLayerSelectableFor(n) || !isLayerEditableFor(n)) continue
      const linkedAsset =
        n.type === 'resource-instance' && n.resourceAssetId
          ? resourceAssets.find((asset) => asset.id === n.resourceAssetId)
          : undefined
      const customAnchors = linkedAsset?.iconCanvas?.attachPoints
      const customStyle = linkedAsset?.iconCanvas?.attachStyle ?? 'close'
      const anchors: Array<{ side: EdgeAttachSide; x: number; y: number; style: IconCanvasSpec['attachStyle'] }> =
        customAnchors && customAnchors.length > 0
          ? customAnchors.map((anchor, index) => ({
              side: `attach-${index}` as const,
              x: anchor.x,
              y: anchor.y,
              style: customStyle,
            }))
          : EDGE_ATTACH_ANCHORS.map((anchor) => ({ ...anchor, style: 'close' }))
      const corners = [
        getEdgeAttachWorldPoint(n, 0, 0),
        getEdgeAttachWorldPoint(n, 1, 0),
        getEdgeAttachWorldPoint(n, 1, 1),
        getEdgeAttachWorldPoint(n, 0, 1),
      ]
      const bounds = {
        left: Math.min(...corners.map((corner) => corner.x)),
        top: Math.min(...corners.map((corner) => corner.y)),
        right: Math.max(...corners.map((corner) => corner.x)),
        bottom: Math.max(...corners.map((corner) => corner.y)),
      }
      for (const anchor of anchors) {
        const world = getEdgeAttachWorldPoint(n, anchor.x, anchor.y)
        points.push({
          nodeId: n.id,
          side: anchor.side,
          anchorX: anchor.x,
          anchorY: anchor.y,
          x: world.x,
          y: world.y,
          attachStyle: anchor.style,
          bounds,
        })
      }
    }
    return points
  }, [isEdgeDrawing, visibleNodes, layers, resourceAssets])
  const findEdgeAttachPoint = (
    wx: number,
    wy: number,
    exclude?: { nodeId: string; side: string } | null,
  ): EdgeAttachPoint | null => {
    return pickEdgeAttachPoint(edgeAttachPoints, wx, wy, scale, exclude) as EdgeAttachPoint | null
  }
  useEffect(() => {
    if (mode !== 'edit') {
      setEdgeHoverPoint(null)
      setEdgeDragSource(null)
      setEdgeDragTarget(null)
      setEdgePointer(null)
    }
    if ((drawing2DType !== 'edge' && drawing2DType !== 'cross-line') || mode !== 'edit') {
      setEdgeHoverPoint(null)
      setEdgeDragSource(null)
      setEdgeDragTarget(null)
      setEdgePointer(null)
    }
    if ((drawing2DType !== 'bus-line') || mode !== 'edit') {
      setBusStart(null)
    }
  }, [drawing2DType, mode])
  const isPolygonDraw =
    drawing2DType === 'heatmap2d' ||
    drawing2DType === 'hotspot' ||
    drawing2DType === 'fixed-area' ||
    drawing2DType === 'irregular'
  const minDrawPts = isPolygonDraw ? 3 : 2
  const drawTypeLabel =
    drawing2DType === 'edge'
      ? '连线'
      : drawing2DType === 'cross-line'
        ? '跨越线'
      : drawing2DType === 'pipe2d'
      ? '管线'
      : drawing2DType === 'bus-line'
        ? '母线'
        : drawing2DType === 'heatmap2d'
            ? '区域热力图'
            : drawing2DType === 'hotspot'
              ? '交互热区'
              : drawing2DType === 'fixed-area'
                ? '固定区域'
                : drawing2DType === 'irregular'
                  ? '不规则图形'
                  : (drawing2DType ?? '')

  useEffect(() => {
    setDrawPoints([])
    setDrawHover(null)
    setBusStart(null)
  }, [drawing2DType, mode])

  useEffect(() => {
    if (!isDrawingActive || !drawing2DType) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setDrawPoints([])
        setDrawHover(null)
        onCancelDraw2D?.()
      } else if (e.key === 'Enter') {
        if (drawPoints.length >= minDrawPts) {
          e.preventDefault()
          const pts = [...drawPoints]
          setDrawPoints([])
          setDrawHover(null)
          onFinishDraw2D?.(drawing2DType, pts)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isDrawingActive, drawing2DType, drawPoints, minDrawPts, onFinishDraw2D, onCancelDraw2D])

  const resolveDrawPoint = (
    rawX: number,
    rawY: number,
    shiftKey: boolean,
    prevPt?: [number, number],
  ): [number, number] => {
    let x = Math.round(rawX)
    let y = Math.round(rawY)
    if (shiftKey && prevPt) {
      const dx = x - prevPt[0]
      const dy = y - prevPt[1]
      const len = Math.hypot(dx, dy)
      if (len > 0) {
        const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
        x = Math.round(prevPt[0] + Math.cos(angle) * len)
        y = Math.round(prevPt[1] + Math.sin(angle) * len)
      }
    }
    return [x, y]
  }
  const [dashOffset, setDashOffset] = useState(0)
  const [dashFlowOffset, setDashFlowOffset] = useState(0)
  const [animElapsedMs, setAnimElapsedMs] = useState(0)
  const [animNowMs, setAnimNowMs] = useState(0)
  const [marqueeMode, setMarqueeMode] = useState(false)
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) })
      }
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!iconCanvas || !artboardSize) return
    // 普通 2D 画布预览使用全屏适配；图标/面板预览保持 1:1 并将画板居中
    if (mode === 'preview' && canvas2d) return
    setScale(1)
    setStagePos({
      x: Math.round((size.width - artboardSize.width) / 2),
      y: Math.round((size.height - artboardSize.height) / 2),
    })
  }, [mode, Boolean(canvas2d), Boolean(iconCanvas), artboardSize?.width, artboardSize?.height, size.width, size.height])

  useEffect(() => {
    if (!maskText || typeof CanvasRenderingContext2D === 'undefined') return
    const proto = CanvasRenderingContext2D.prototype
    const original = proto.fillText
    proto.fillText = function (text: string, x: number, y: number, maxWidth?: number) {
      const masked = String(text).replace(/[^\s]/g, '*')
      if (maxWidth !== undefined) return original.call(this, masked, x, y, maxWidth)
      return original.call(this, masked, x, y)
    }
    contentLayerRef.current?.batchDraw()
    return () => {
      proto.fillText = original
      contentLayerRef.current?.batchDraw()
    }
  }, [maskText])

  useEffect(() => {
    if (!onCaptureReady) return
    onCaptureReady((options) => {
      const layer = contentLayerRef.current
      if (!layer) return ''
      const tr = trRef.current
      const prevTrVisible = tr ? tr.visible() : false
      try {
        if (tr && prevTrVisible) {
          tr.visible(false)
          layer.draw()
        }
        if (mode === 'preview') {
          const stageW = Math.max(1, Math.floor(size.width))
          const stageH = Math.max(1, Math.floor(size.height))
          const targetW = Number(options?.width ?? 0)
          const targetH = Number(options?.height ?? 0)
          const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
          const pixelRatio =
            targetW > 0 && targetH > 0
              ? Math.max(0.1, Math.min(4, Math.min(targetW / stageW, targetH / stageH)))
              : Math.min(3, Math.max(1.5, dpr))
          return layer.toDataURL({
            x: 0,
            y: 0,
            width: stageW,
            height: stageH,
            pixelRatio,
            mimeType: 'image/png',
          })
        }
        let worldX = 0
        let worldY = 0
        let worldW = artboardSize?.width ?? 0
        let worldH = artboardSize?.height ?? 0
        if (!artboardSize || worldW <= 0 || worldH <= 0) {
          if (visibleNodes.length > 0) {
            let minX = Infinity
            let minY = Infinity
            let maxX = -Infinity
            let maxY = -Infinity
            for (const n of visibleNodes) {
              const ox = n.anchorX !== undefined ? n.width * n.anchorX : 0
              const oy = n.anchorY !== undefined ? n.height * n.anchorY : 0
              minX = Math.min(minX, n.x - ox)
              minY = Math.min(minY, n.y - oy)
              maxX = Math.max(maxX, n.x - ox + Math.max(20, n.width))
              maxY = Math.max(maxY, n.y - oy + Math.max(20, n.height))
            }
            const pad = 12
            worldX = minX - pad
            worldY = minY - pad
            worldW = Math.max(64, maxX - minX + pad * 2)
            worldH = Math.max(64, maxY - minY + pad * 2)
          } else {
            worldW = Math.max(200, size.width / Math.max(0.25, scale))
            worldH = Math.max(200, size.height / Math.max(0.25, scale))
          }
        }
        const safeScale = Math.max(0.25, scale)
        const pixelRatio = Math.min(3, Math.max(1.5, 2 / safeScale))
        const crop = {
          x: stagePos.x + worldX * scale,
          y: stagePos.y + worldY * scale,
          width: worldW * scale,
          height: worldH * scale,
          pixelRatio,
        }
        if (iconCanvas && artboardSize) {
          const source = layer.toCanvas(crop)
          const canvas = document.createElement('canvas')
          canvas.width = source.width
          canvas.height = source.height
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.drawImage(source, 0, 0)
          }
          return canvas.toDataURL('image/png')
        }
        return layer.toDataURL({
          ...crop,
          mimeType: 'image/png',
        })
      } catch {
        return ''
      } finally {
        if (tr && prevTrVisible) {
          tr.visible(true)
          layer.draw()
        }
      }
    })
  }, [onCaptureReady, artboardSize, visibleNodes, stagePos.x, stagePos.y, scale, size.width, size.height, mode])

  const flowEnabled = canvas2d?.flow !== false
  useEffect(() => {
    if (!flowEnabled) return
    const timer = window.setInterval(() => setDashOffset((v) => (v + 2) % 40), 60)
    return () => window.clearInterval(timer)
  }, [flowEnabled])
  useEffect(() => {
    if (!flowEnabled) return
    const timer = window.setInterval(() => setDashFlowOffset((v) => (v + 3) % 100000), 50)
    return () => window.clearInterval(timer)
  }, [flowEnabled])

  const commonAnimDrivers = useMemo(
    () =>
      nodes.filter(
        (n) =>
          n.visible &&
          n.type === 'anim-common' &&
          n.widgetConfig?.animMode === 'target' &&
          n.widgetConfig?.autoPlay !== false &&
          Boolean(n.widgetConfig?.animTargetNodeId),
      ),
    [nodes],
  )
  const hasNodeAnims = useMemo(
    () =>
      hasAnyRunningNode2DAnimations({
        nodes: visibleNodes,
        mode,
        activeAnimations,
        previewingAnim: previewingNodeAnim,
        runtimeAnimStates: runtimeNodeAnims,
        resourceAssets,
        sceneProperties,
        datasetData,
      }),
    [
      visibleNodes,
      mode,
      activeAnimations,
      previewingNodeAnim,
      runtimeNodeAnims,
      resourceAssets,
      sceneProperties,
      datasetData,
    ],
  )
  const hasActiveAnimations = hasNodeAnims || commonAnimDrivers.length > 0
  useEffect(() => {
    if (!hasActiveAnimations) {
      setAnimElapsedMs(0)
      return
    }
    let rafId = 0
    const startedAt = performance.now()
    setAnimNowMs(startedAt)
    const tick = (now: number) => {
      setAnimNowMs(now)
      setAnimElapsedMs(now - startedAt)
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [hasActiveAnimations])

  const resolveAnimatedNode2D = (rawNode: Node2D): Node2D => {
    const entries = resolveActiveNode2DAnimations({
      node: rawNode,
      mode,
      nowMs: animNowMs,
      globalElapsedMs: animElapsedMs,
      activeAnimations,
      previewingAnim: previewingNodeAnim,
      runtimeAnimStates: runtimeNodeAnims,
      resourceAssets,
      sceneProperties,
      datasetData,
    })
    const symbolMode: 'props' | 'bindings' | undefined =
      rawNode.type === 'resource-instance'
        ? 'props'
        : activeAnimations.length > 0
          ? 'bindings'
          : undefined
    const animNode =
      entries.length > 0
        ? applyResolvedAnimationsToNode2D(rawNode, entries, visibleNodes, sceneProperties, symbolMode)
        : rawNode
    return commonAnimDrivers.length > 0
      ? applyCommonAnimDrivers(animNode, commonAnimDrivers, animElapsedMs)
      : animNode
  }

  useEffect(() => {
    const tr = trRef.current
    if (!tr) return
    const activeIds = selectedIds.length > 0 ? selectedIds : selectedId ? [selectedId] : []
    if (mode !== 'edit' || activeIds.length === 0) {
      tr.nodes([])
      tr.getLayer()?.batchDraw()
      return
    }
    const targets: Konva.Node[] = []
    for (const id of activeIds) {
      const target = shapeRefs.current.get(id)
      const node = nodes.find((n) => n.id === id)
      const layerEditable = Boolean(node && isLayerEditableFor(node))
      const layerSelectable = Boolean(node && isLayerSelectableFor(node))
      if (
        target &&
        node &&
        !node.locked &&
        layerEditable &&
        layerSelectable &&
        node.selectable !== false &&
        node.editable !== false &&
        node.type !== 'pipe2d' &&
        node.type !== 'line' &&
        node.type !== 'edge' &&
        node.type !== 'cross-line'
      ) {
        targets.push(target)
      }
    }
    tr.nodes(targets)
    tr.getLayer()?.batchDraw()
  }, [selectedId, selectedIds, mode, nodes, layers])

  useEffect(() => {
    if (mode !== 'edit' && mode !== 'preview') return
    for (const node of visibleNodes) {
      if (node.shadowEnabled === undefined) continue
      const root = shapeRefs.current.get(node.id)
      if (!root) continue
      const attrs = {
        shadowEnabled: Boolean(node.shadowEnabled && !node.shadowInset),
        shadowColor: node.shadowColor ?? '#000000',
        shadowBlur: node.shadowBlur ?? 6,
        shadowOffsetX: node.shadowOffsetX ?? 3,
        shadowOffsetY: node.shadowOffsetY ?? 3,
      }
      const walk = (child: Konva.Node) => {
        if (child instanceof Konva.Shape) child.setAttrs(attrs)
        if (child instanceof Konva.Container) child.getChildren().forEach(walk)
      }
      walk(root)
    }
    contentLayerRef.current?.batchDraw()
  }, [visibleNodes, mode])

  const registerRef = (id: string, ref: Konva.Node | null) => {
    if (ref) shapeRefs.current.set(id, ref)
    else shapeRefs.current.delete(id)
  }

  const findTopGroup = (nodeId: string): Node2D | null => {
    const byId = new Map(nodes.map((n) => [n.id, n]))
    let cur = byId.get(nodeId)
    let topGroup: Node2D | null = cur?.type === 'group2d' ? cur : null
    const visited = new Set<string>()
    while (cur?.parentId && !visited.has(cur.parentId)) {
      visited.add(cur.parentId)
      const parent = byId.get(cur.parentId)
      if (!parent) break
      if (parent.type === 'group2d') topGroup = parent
      cur = parent
    }
    return topGroup
  }

  const getDescendantNodes = (groupId: string): Node2D[] => {
    const ids = new Set<string>()
    let added = true
    while (added) {
      added = false
      for (const n of nodes) {
        if (n.parentId && (n.parentId === groupId || ids.has(n.parentId)) && !ids.has(n.id)) {
          ids.add(n.id)
          added = true
        }
      }
    }
    return nodes.filter((n) => ids.has(n.id))
  }

  const ticksX = Array.from({ length: Math.ceil(size.width / 80) + 1 }, (_, i) => i * 80)
  const ticksY = Array.from({ length: Math.ceil(size.height / 80) + 1 }, (_, i) => i * 80)
  const canDragAlignmentGuides = mode === 'edit' && Boolean(iconCanvas?.alignmentGuideEnabled) && Boolean(onUpdateIconCanvas)
  const startAlignmentGuideDrag = (
    axis: 'x' | 'y',
    event: { preventDefault: () => void; clientX: number; clientY: number },
  ) => {
    if (!iconCanvas || !onUpdateIconCanvas) return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    event.preventDefault()
    const toValue = (clientX: number, clientY: number) =>
      axis === 'x' ? (clientX - rect.left - stagePos.x) / scale : (clientY - rect.top - stagePos.y) / scale
    const draft = (value: number) => setDragGuides(axis === 'x' ? { x: value } : { y: value })
    draft(toValue(event.clientX, event.clientY))
    const onMove = (ev: MouseEvent) => draft(toValue(ev.clientX, ev.clientY))
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      setDragGuides({})
      const raw = toValue(ev.clientX, ev.clientY)
      const value = Math.round(raw)
      if (!Number.isFinite(value)) return
      const max = axis === 'x' ? (artboardSize?.width ?? 0) : (artboardSize?.height ?? 0)
      if (max > 0 && (value < 0 || value > max)) return
      if (axis === 'x') {
        if (iconCanvas.xAlignmentGuides.includes(value)) return
        onUpdateIconCanvas({ xAlignmentGuides: [...iconCanvas.xAlignmentGuides, value].sort((a, b) => a - b) })
      } else {
        if (iconCanvas.yAlignmentGuides.includes(value)) return
        onUpdateIconCanvas({ yAlignmentGuides: [...iconCanvas.yAlignmentGuides, value].sort((a, b) => a - b) })
      }
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const isDisplayBgMode = canvas2d?.backgroundMode === 'display' && Boolean(artboardSize)
  const outerBg = isDisplayBgMode ? (theme === 'light' ? '#e2e8f0' : '#020617') : effectiveBg
  const bannerSceneId = canvas2d?.bannerEnabled ? (canvas2d.bannerSceneId ?? '').trim() : ''
  const bannerScene = bannerSceneId ? embeddedScenes[bannerSceneId] : undefined
  const bannerWidth = Math.max(1, artboardSize?.width ?? canvas2d?.width ?? 1920)
  const bannerHeight = Math.max(1, artboardSize?.height ?? canvas2d?.height ?? 1080)
  const isPreviewFullscreen = mode === 'preview' && Boolean(canvas2d) && Boolean(artboardSize) && canvas2d?.fullscreenable !== false
  let stageScaleX = scale
  let stageScaleY = scale
  let stageOffsetX = stagePos.x
  let stageOffsetY = stagePos.y
  if (isPreviewFullscreen && artboardSize && size.width > 0 && size.height > 0) {
    const aw = Math.max(1, artboardSize.width)
    const ah = Math.max(1, artboardSize.height)
    const fsMode = canvas2d?.fullscreenMode ?? 'uniform'
    const fsLock = canvas2d?.fullscreenLock ?? 'none'
    if (fsMode === 'fill') {
      stageScaleX = size.width / aw
      stageScaleY = size.height / ah
      stageOffsetX = 0
      stageOffsetY = 0
    } else {
      const s =
        fsLock === 'h'
          ? size.width / aw
          : fsLock === 'v'
            ? size.height / ah
            : Math.min(size.width / aw, size.height / ah)
      stageScaleX = s
      stageScaleY = s
      stageOffsetX = (size.width - aw * s) / 2
      stageOffsetY = (size.height - ah * s) / 2
    }
  }
  const canPanPreview =
    mode === 'preview' &&
    (canvas2d ? canvas2d.fullscreenable === false && canvas2d.pannable !== false : Boolean(iconCanvas?.scrollable))
  const canZoomPreview =
    mode === 'preview' &&
    (canvas2d ? canvas2d.fullscreenable === false && canvas2d.zoomable !== false : !iconCanvas || Boolean(iconCanvas.scrollable))

  const selectedStyleNode =
    visibleNodes.find((n) => n.id === selectedId) ??
    visibleNodes.find((n) => selectedIds.includes(n.id))

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 h-full w-full overflow-hidden bg-slate-950 select-none ${
        isDragOver ? 'ring-2 ring-inset ring-sky-400/80' : ''
      }`}
      style={outerBg ? { background: outerBg } : undefined}
      onDragOver={(e) => {
        if (mode !== 'edit' || !onDropAsset) return
        if (e.dataTransfer.types.includes('application/x-harns-twin-asset')) {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'copy'
          if (!isDragOver) setIsDragOver(true)
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragOver(false)
        }
      }}
      onDrop={(e) => {
        setIsDragOver(false)
        if (mode !== 'edit' || !onDropAsset) return
        const payload = e.dataTransfer.getData('application/x-harns-twin-asset')
        if (!payload) return
        e.preventDefault()
        const rect = containerRef.current?.getBoundingClientRect()
        if (!rect) return
        const wx = Math.round((e.clientX - rect.left - stagePos.x) / scale)
        const wy = Math.round((e.clientY - rect.top - stagePos.y) / scale)
        onDropAsset(payload, { x: wx, y: wy })
      }}
    >
      {/* 顶部标尺 */}
      {mode === 'edit' ? (
        <div
          className={`absolute top-0 right-0 left-5 z-10 flex h-5 border-b border-slate-800 bg-slate-900/90 text-[9px] text-slate-500 ${
            canDragAlignmentGuides ? 'pointer-events-auto cursor-col-resize' : 'pointer-events-none'
          }`}
          title={canDragAlignmentGuides ? '拖动创建垂直指导线' : undefined}
          onMouseDown={canDragAlignmentGuides ? (e) => startAlignmentGuideDrag('x', e) : undefined}
        >
          {ticksX.map((px) => (
            <span key={px} style={{ width: 80 }} className="shrink-0 border-l border-slate-800 pl-1 leading-5">
              {Math.round((px - stagePos.x) / scale)}
            </span>
          ))}
        </div>
      ) : null}

      {/* 左侧标尺 */}
      {mode === 'edit' ? (
        <div
          className={`absolute top-5 bottom-0 left-0 z-10 flex w-5 flex-col border-r border-slate-800 bg-slate-900/90 text-[9px] text-slate-500 ${
            canDragAlignmentGuides ? 'pointer-events-auto cursor-row-resize' : 'pointer-events-none'
          }`}
          title={canDragAlignmentGuides ? '拖动创建水平指导线' : undefined}
          onMouseDown={canDragAlignmentGuides ? (e) => startAlignmentGuideDrag('y', e) : undefined}
        >
          {ticksY.map((px) => (
            <span key={px} style={{ height: 80 }} className="shrink-0 border-t border-slate-800 pt-0.5 text-center">
              {Math.round((px - stagePos.y) / scale)}
            </span>
          ))}
        </div>
      ) : null}

      {isDrawingActive && drawing2DType ? (
        <div className="absolute top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-sky-500/50 bg-slate-900/95 px-3 py-1.5 text-[11px] text-slate-200 shadow-xl backdrop-blur">
          <span className="inline-block size-2 animate-pulse rounded-full bg-sky-400" />
          <span>
            {isEdgeDrawing
              ? `正在绘制「${drawTypeLabel}」：从组件端点按住拖到另一个组件端点完成连接，右键 / Esc 取消`
              : isBusDrawing
                ? '正在绘制「母线」：按住鼠标拖动绘制母线，松开完成，右键 / Esc 取消'
                : `正在绘制「${drawTypeLabel}」：左键逐点绘制${isPolygonDraw ? (drawing2DType === 'irregular' ? '多边形' : '区域') : ''}，双击或回车完成，右键 / Esc 取消（按住 Shift 锁定方向）`}
          </span>
          {!isEdgeDrawing && !isBusDrawing && drawPoints.length >= minDrawPts ? (
            <button
              type="button"
              onClick={() => {
                const pts = [...drawPoints]
                setDrawPoints([])
                setDrawHover(null)
                onFinishDraw2D?.(drawing2DType, pts)
              }}
              className="rounded bg-sky-600 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-sky-500"
            >
              完成 ({drawPoints.length}点)
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setDrawPoints([])
              setDrawHover(null)
              onCancelDraw2D?.()
            }}
            className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 hover:bg-slate-700"
          >
            取消
          </button>
        </div>
      ) : null}

      <Stage
        width={size.width}
        height={size.height}
        scaleX={stageScaleX}
        scaleY={stageScaleY}
        x={stageOffsetX}
        y={stageOffsetY}
        style={{ cursor: isDrawingActive ? 'crosshair' : undefined }}
        draggable={(mode === 'edit' && !marqueeMode && !isDrawingActive) || canPanPreview}
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setStagePos({ x: e.target.x(), y: e.target.y() })
          }
        }}
        onWheel={(e) => {
          e.evt.preventDefault()
          if (mode === 'preview' && !canZoomPreview) return
          const next = Math.max(0.2, Math.min(2.5, scale * (e.evt.deltaY > 0 ? 0.92 : 1.08)))
          setScale(Number(next.toFixed(2)))
        }}
        onContextMenu={(e) => {
          if (mode !== 'edit') return
          if (isDrawingActive) {
            e.evt.preventDefault()
            setDrawPoints([])
            setDrawHover(null)
            onCancelDraw2D?.()
            return
          }
          const stage = e.target.getStage()
          if (e.target === stage) {
            e.evt.preventDefault()
            const p = stage.getPointerPosition()
            const wx = p ? Math.round((p.x - stagePos.x) / scale) : 0
            const wy = p ? Math.round((p.y - stagePos.y) / scale) : 0
            onCanvasContextMenu?.(e.evt.clientX, e.evt.clientY, { x: wx, y: wy })
          }
        }}
        onMouseDown={(e) => {
          const stage = e.target.getStage()
          if (isDrawingActive && stage) {
            if (e.evt.button === 2) {
              setDrawPoints([])
              setDrawHover(null)
              onCancelDraw2D?.()
              return
            }
            if (e.evt.button !== 0) return
            const p = stage.getPointerPosition()
            if (!p) return
            const wx = (p.x - stagePos.x) / scale
            const wy = (p.y - stagePos.y) / scale
            if (isBusDrawing) {
              const pt: [number, number] = [Math.round(wx), Math.round(wy)]
              setBusStart(pt)
              setDrawHover(pt)
              return
            }
            if (isEdgeDrawing) {
              const hit = findEdgeAttachPoint(wx, wy)
              if (!hit) return
              setEdgeDragSource(hit)
              setEdgeDragTarget(null)
              setEdgePointer([hit.x, hit.y])
              setEdgeHoverPoint(hit)
              return
            }
            const prev = drawPoints[drawPoints.length - 1]
            const pt = resolveDrawPoint(wx, wy, e.evt.shiftKey, prev)
            if (prev && Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) < 4) {
              return
            }
            setDrawPoints((list) => [...list, pt])
            setDrawHover(pt)
            return
          }
          if (e.target === stage && mode === 'preview') {
            if (e.evt.button === 0) {
              onSelect(null)
              onCloseRuntimePanel?.(undefined, true)
            }
          }
          if (e.target === stage && mode === 'edit') {
            if (e.evt.button === 2) return
            if ((marqueeMode || e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey) && canvas2d?.rectSelectable !== false) {
              const p = stage.getPointerPosition()
              if (p) {
                const wx = (p.x - stagePos.x) / scale
                const wy = (p.y - stagePos.y) / scale
                setMarquee({ x1: wx, y1: wy, x2: wx, y2: wy })
              }
            } else {
              onSelect(null)
            }
          }
        }}
        onClick={(e) => {
          const stage = e.target.getStage()
          if (mode === 'preview' && stage && e.target === stage) {
            onCanvasEvent?.('bgClick', { clientX: e.evt.clientX, clientY: e.evt.clientY })
          }
        }}
        onDblClick={(e) => {
          if (isDrawingActive && drawing2DType && drawPoints.length >= minDrawPts) {
            const pts = [...drawPoints]
            setDrawPoints([])
            setDrawHover(null)
            onFinishDraw2D?.(drawing2DType, pts)
            return
          }
          const stage = e.target.getStage()
          if (mode === 'preview' && stage && e.target === stage) {
            onCanvasEvent?.('bgDbClick', { clientX: e.evt.clientX, clientY: e.evt.clientY })
          }
        }}
        onMouseMove={(e) => {
          if (isBusDrawing) {
            const p = e.target.getStage()?.getPointerPosition()
            if (!p) return
            const wx = (p.x - stagePos.x) / scale
            const wy = (p.y - stagePos.y) / scale
            if (busStart) setDrawHover(resolveBusDrawPoint(wx, wy, busStart))
            return
          }
          if (isEdgeDrawing) {
            const p = e.target.getStage()?.getPointerPosition()
            if (!p) return
            const wx = (p.x - stagePos.x) / scale
            const wy = (p.y - stagePos.y) / scale
            if (edgeDragSource) {
              const target = findEdgeAttachPoint(wx, wy, edgeDragSource)
              setEdgeDragTarget(target)
              setEdgePointer(target ? [target.x, target.y] : [wx, wy])
            } else {
              setEdgeHoverPoint(findEdgeAttachPoint(wx, wy))
            }
            return
          }
          if (isDrawingActive) {
            const p = e.target.getStage()?.getPointerPosition()
            if (!p) return
            const wx = (p.x - stagePos.x) / scale
            const wy = (p.y - stagePos.y) / scale
            const prev = drawPoints[drawPoints.length - 1]
            setDrawHover(resolveDrawPoint(wx, wy, e.evt.shiftKey, prev))
            return
          }
          if (!marquee) return
          const p = e.target.getStage()?.getPointerPosition()
          if (!p) return
          setMarquee((m) => (m ? { ...m, x2: (p.x - stagePos.x) / scale, y2: (p.y - stagePos.y) / scale } : null))
        }}
        onMouseUp={(e) => {
          if (isBusDrawing) {
            if (!busStart) return
            const p = e.target.getStage()?.getPointerPosition()
            const start = busStart
            setBusStart(null)
            setDrawHover(null)
            if (!p) return
            const wx = (p.x - stagePos.x) / scale
            const wy = (p.y - stagePos.y) / scale
            const end = resolveBusDrawPoint(wx, wy, start)
            if (Math.hypot(end[0] - start[0], end[1] - start[1]) >= 8) {
              onFinishDraw2D?.(drawing2DType, [start, end])
            }
            return
          }
          if (isEdgeDrawing) {
            const source = edgeDragSource
            setEdgeDragSource(null)
            setEdgeDragTarget(null)
            setEdgePointer(null)
            if (!source) return
            const p = e.target.getStage()?.getPointerPosition()
            if (!p) return
            const wx = (p.x - stagePos.x) / scale
            const wy = (p.y - stagePos.y) / scale
            const target = findEdgeAttachPoint(wx, wy, source)
            if (target) {
              setEdgeHoverPoint(null)
              onCreateEdge2D?.({
                type: drawing2DType === 'cross-line' ? 'cross-line' : 'edge',
                sourceId: source.nodeId,
                targetId: target.nodeId,
                sourceAnchorX: source.anchorX,
                sourceAnchorY: source.anchorY,
                sourceOffsetX: 0,
                sourceOffsetY: 0,
                targetAnchorX: target.anchorX,
                targetAnchorY: target.anchorY,
                targetOffsetX: 0,
                targetOffsetY: 0,
              })
            }
            return
          }
          if (!marquee) return
          const minX = Math.min(marquee.x1, marquee.x2)
          const maxX = Math.max(marquee.x1, marquee.x2)
          const minY = Math.min(marquee.y1, marquee.y2)
          const maxY = Math.max(marquee.y1, marquee.y2)
          if (maxX - minX > 6 && maxY - minY > 6) {
            const hit = visibleNodes
              .filter(
                (n) =>
                  n.type !== 'edge2d' &&
                  n.selectable !== false &&
                  n.x + n.width >= minX &&
                  n.x <= maxX &&
                  n.y + n.height >= minY &&
                  n.y <= maxY,
              )
              .map((n) => n.id)
            if (hit.length > 0) onSelectMany?.(hit)
          }
          setMarquee(null)
        }}
      >
        <Layer listening={false}>
          {mode === 'edit' && iconCanvas && artboardSize ? (
            <>
              <Rect
                x={-stageOffsetX / Math.max(0.0001, stageScaleX)}
                y={-stageOffsetY / Math.max(0.0001, stageScaleY)}
                width={size.width / Math.max(0.0001, stageScaleX)}
                height={size.height / Math.max(0.0001, stageScaleY)}
                fill={theme === 'light' ? '#cfd5df' : '#3a404a'}
                listening={false}
              />
              <Rect
                x={0}
                y={0}
                width={artboardSize.width}
                height={artboardSize.height}
                fill="#ffffff"
                listening={false}
              />
            </>
          ) : isDisplayBgMode && artboardSize ? (
            <Rect
              x={0}
              y={0}
              width={artboardSize.width}
              height={artboardSize.height}
              fill={effectiveBg || '#0f172a'}
              listening={false}
            />
          ) : null}
          {effectiveGridVisible && mode === 'edit' ? (
            <GridLayer
              width={size.width}
              height={size.height}
              step={effectiveGridSize}
              thickEvery={iconCanvas?.gridThickLinesEvery}
              lightColor={effectiveGridLightColor}
              thickColor={effectiveGridThickColor}
              angle={iconCanvas?.gridAngle}
              rotation={iconCanvas?.gridRotation}
            />
          ) : null}
          {artboardSize && mode === 'edit' ? (
            <Group listening={false}>
              {boundExtend > 0 ? (
                <Rect
                  x={-boundExtend}
                  y={-boundExtend}
                  width={artboardSize.width + boundExtend * 2}
                  height={artboardSize.height + boundExtend * 2}
                  stroke="#f59e0b"
                  strokeWidth={1 / scale}
                  dash={[4 / scale, 4 / scale]}
                  opacity={0.55}
                  listening={false}
                />
              ) : null}
              <Rect
                x={0}
                y={0}
                width={artboardSize.width}
                height={artboardSize.height}
                stroke="#38bdf8"
                strokeWidth={1.2 / scale}
                dash={[6 / scale, 4 / scale]}
                opacity={0.75}
                listening={false}
              />
              {canvas2d ? (
                <Text
                  x={4 / scale}
                  y={-18 / scale}
                  text={`${artboardSize.width} × ${artboardSize.height}`}
                  fill="#38bdf8"
                  fontSize={11 / scale}
                  opacity={0.75}
                  listening={false}
                />
              ) : null}
              {iconCanvas ? (
                <Group
                  x={artboardSize.width * iconCanvas.anchorX}
                  y={artboardSize.height * iconCanvas.anchorY}
                  listening={false}
                >
                  <Line points={[-6 / scale, 0, 6 / scale, 0]} stroke="#38bdf8" strokeWidth={1.2 / scale} listening={false} />
                  <Line points={[0, -6 / scale, 0, 6 / scale]} stroke="#38bdf8" strokeWidth={1.2 / scale} listening={false} />
                </Group>
              ) : null}
            </Group>
          ) : null}
          {mode === 'edit' && iconCanvas?.alignmentGuideEnabled ? (
            <GuidesLayer
              xGuides={iconCanvas.xAlignmentGuides}
              yGuides={iconCanvas.yAlignmentGuides}
              color={iconCanvas.alignmentGuideColor}
              extent={Math.max(size.width, size.height) + 1200}
              scale={scale}
            />
          ) : null}
          {mode === 'edit' && dragGuides.x !== undefined ? (
            <Line
              points={[dragGuides.x, -4000, dragGuides.x, 4000]}
              stroke="#f472b6"
              strokeWidth={1 / Math.max(0.25, scale)}
              dash={[6 / Math.max(0.25, scale), 4 / Math.max(0.25, scale)]}
              listening={false}
            />
          ) : null}
          {mode === 'edit' && dragGuides.y !== undefined ? (
            <Line
              points={[-4000, dragGuides.y, 4000, dragGuides.y]}
              stroke="#f472b6"
              strokeWidth={1 / Math.max(0.25, scale)}
              dash={[6 / Math.max(0.25, scale), 4 / Math.max(0.25, scale)]}
              listening={false}
            />
          ) : null}
        </Layer>
        <Layer ref={contentLayerRef} visible={canvasVisible} opacity={canvasOpacity}>
          <Group {...artboardClipProps}>
          {/* 2D 拓扑连线层 (edge2d：自动跟随源/目标节点中心) */}
          {visibleNodes
            .filter((n) => n.type === 'edge2d')
            .map((edge) => {
              const src = visibleNodes.find((n) => n.id === edge.sourceId)
              const dst = visibleNodes.find((n) => n.id === edge.targetId)
              const sx = src ? src.x + src.width / 2 : edge.x
              const sy = src ? src.y + src.height / 2 : edge.y
              const tx = dst ? dst.x + dst.width / 2 : edge.x + 180
              const ty = dst ? dst.y + dst.height / 2 : edge.y
              const pts =
                edge.edgeStyle === 'ortho'
                  ? [sx, sy, (sx + tx) / 2, sy, (sx + tx) / 2, ty, tx, ty]
                  : [sx, sy, tx, ty]
              return (
                <Arrow
                  key={edge.id}
                  points={pts}
                  stroke={edge.stroke}
                  fill={edge.stroke}
                  strokeWidth={edge.strokeWidth}
                  pointerLength={10}
                  pointerWidth={8}
                  dash={edge.dashFlow ? [10, 6] : undefined}
                  dashOffset={edge.dashFlow ? (edge.dashOffset ?? 0) - dashFlowOffset : edge.dashOffset ?? 0}
                  onClick={(e) => {
                    e.cancelBubble = true
                    const multi = Boolean(e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey)
                    if (mode === 'edit' && isLayerSelectableFor(edge)) {
                      onSelect(edge.id, multi)
                    } else if (mode === 'preview') {
                      if (edge.selectable !== false && isLayerSelectableFor(edge)) {
                        onSelect(edge.id, multi)
                      }
                      if (edge.interactive !== false && edge.isClickDisabled !== true) {
                        onNodeEvent?.(edge.id, 'click', { clientX: e.evt.clientX, clientY: e.evt.clientY })
                      }
                    }
                  }}
                />
              )
            })}
          {orderedRenderNodes
            .filter(
              (n) =>
                n.type !== 'edge2d' &&
                !(
                  mode === 'preview' &&
                  (isLiveHtmlPreviewNode(n) || (n.type === 'anim-common' && n.widgetConfig?.animMode === 'target'))
                ),
            )
            .map((rawNode) => {
            const animatedNode = resolveAnimatedNode2D(rawNode)
            const node = resolveEdgeRenderNode(animatedNode, visibleNodes)
            const isConnectedEdge = (node.type === 'edge' || node.type === 'cross-line') && Boolean(node.sourceId && node.targetId)
            const layerSelectable = isLayerSelectableFor(rawNode)
            const layerMovable = isLayerMovableFor(rawNode)
            const layerEditable = isLayerEditableFor(rawNode)
            return (
              <Group key={node.id}>
              <WidgetShape
                node={node}
                dashOffset={dashOffset}
                dashFlowOffset={dashFlowOffset}
                customSymbols={customSymbols}
                resourceAssets={resourceAssets}
                mode={mode}
                listening={!isDrawingActive && (mode !== 'edit' || layerSelectable)}
                draggable={
                  mode === 'edit' &&
                  !isEdgeDrawing &&
                  !isConnectedEdge &&
                  !node.locked &&
                  layerMovable &&
                  layerEditable &&
                  node.movable !== false &&
                  node.editable !== false
                }
                onSelect={(multi) => {
                  if (node.selectable !== false && layerSelectable) {
                    if (mode === 'edit') {
                      const topGroup = findTopGroup(node.id)
                      onSelect(topGroup ? topGroup.id : node.id, multi)
                    } else if (mode === 'preview') {
                      onSelect(node.id, multi)
                    }
                  }
                }}
                onDragMove={(nx, ny) => {
                  const topGroup = findTopGroup(node.id)
                  if (!topGroup) {
                    if (mode === 'edit' && node.type !== 'line' && node.type !== 'pipe2d' && node.type !== 'edge2d' && node.type !== 'edge' && node.type !== 'cross-line') {
                      const snapped = computeObjectSnap(node, nx, ny)
                      setDragGuides({ x: snapped.guideX, y: snapped.guideY })
                      if (snapped.x !== nx || snapped.y !== ny) {
                        shapeRefs.current.get(node.id)?.position({ x: snapped.x, y: snapped.y })
                      }
                    }
                    return
                  }
                  const dx = nx - node.x
                  const dy = ny - node.y
                  if (topGroup.id !== node.id) {
                    const gRef = shapeRefs.current.get(topGroup.id)
                    if (gRef) {
                      gRef.x(topGroup.x + dx)
                      gRef.y(topGroup.y + dy)
                    }
                  }
                  for (const child of getDescendantNodes(topGroup.id)) {
                    if (child.id === node.id) continue
                    const cRef = shapeRefs.current.get(child.id)
                    if (cRef) {
                      cRef.x(child.x + dx)
                      cRef.y(child.y + dy)
                    }
                  }
                }}
                onDragEnd={(x, y) => {
                  setDragGuides({})
                  const topGroup = findTopGroup(node.id)
                  if (topGroup) {
                    const dx = x - node.x
                    const dy = y - node.y
                    const snapped = snapToGuides(topGroup, topGroup.x + dx, topGroup.y + dy)
                    onUpdateNode?.(topGroup.id, snapped)
                    return
                  }
                  const snapped = snapToGuides(node, x, y)
                  onUpdateNode?.(node.id, snapped)
                }}
                onTransformEnd={(patch) => onUpdateNode?.(node.id, patch)}
                onToggleSwitch={() => onUpdateNode?.(node.id, { checked: !node.checked })}
                onPatchNode={(patch) => onUpdateNode?.(node.id, patch)}
                onNodeEvent={onNodeEvent}
                onScheduleHover={scheduleNodeHover}
                onClearHover={clearNodeHover}
                onBeginPreviewDrag={beginPreviewNodePointerDrag}
                onContextMenu={(cx, cy) => {
                  const topGroup = findTopGroup(node.id)
                  onNodeContextMenu?.(topGroup ? topGroup.id : node.id, cx, cy)
                }}
                registerRef={registerRef}
                datasetData={datasetData}
                canvasScale={scale}
                embeddedScenes={embeddedScenes}
                selected={selectedId === node.id || selectedIds.includes(node.id)}
              />
              <NodeCommonOverlay node={node} />
              {node.shadowEnabled && node.shadowInset ? <NodeInsetShadowOverlay node={node} /> : null}
              {mode === 'edit' && (selectedId === node.id || selectedIds.includes(node.id)) ? (
                <NodeSelectionOverlay node={node} />
              ) : null}
              </Group>
            )
          })}
          {bannerScene ? (
            <Group listening={false}>
              {bannerScene.mode === '3d' ? (
                <Embedded3DSceneContent scene={bannerScene} width={bannerWidth} height={bannerHeight} />
              ) : (
                <Embedded2DSceneContent
                  scene={bannerScene}
                  width={bannerWidth}
                  height={bannerHeight}
                  embedDepth={0}
                  customSymbols={customSymbols}
                  resourceAssets={resourceAssets}
                  datasetData={datasetData}
                  canvasScale={scale}
                  embeddedScenes={embeddedScenes}
                />
              )}
            </Group>
          ) : null}
          </Group>
          {isEdgeDrawing ? (
            <Group listening={false}>
              {edgeDragSource && edgePointer ? (
                <Line
                  points={[
                    edgeDragSource.x,
                    edgeDragSource.y,
                    edgeDragTarget ? edgeDragTarget.x : edgePointer[0],
                    edgeDragTarget ? edgeDragTarget.y : edgePointer[1],
                  ]}
                  stroke="rgb(51,153,255)"
                  strokeWidth={Math.max(1, 1.5 / scale)}
                  dash={[6 / scale, 4 / scale]}
                  lineCap="round"
                  listening={false}
                />
              ) : null}
              {edgeAttachPoints.map((point) => {
                const key = `${point.nodeId}:${point.side}`
                const active =
                  (edgeDragSource && edgeDragSource.nodeId === point.nodeId && edgeDragSource.side === point.side) ||
                  (edgeDragTarget && edgeDragTarget.nodeId === point.nodeId && edgeDragTarget.side === point.side) ||
                  (!edgeDragSource && edgeHoverPoint && edgeHoverPoint.nodeId === point.nodeId && edgeHoverPoint.side === point.side)
                const size = (active ? 12 : 9) / Math.max(0.25, scale)
                return (
                  <Rect
                    key={key}
                    x={point.x}
                    y={point.y}
                    width={size}
                    height={size}
                    offsetX={size / 2}
                    offsetY={size / 2}
                    rotation={45}
                    fill={active ? 'rgb(51,153,255)' : 'rgb(247,247,247)'}
                    stroke={active ? '#ffffff' : 'rgb(51,153,255)'}
                    strokeWidth={Math.max(0.8, 1 / Math.max(0.25, scale))}
                    listening={false}
                  />
                )
              })}
            </Group>
          ) : null}
          {isBusDrawing && busStart && drawHover ? (
            <Group listening={false}>
              <Line
                points={[busStart[0], busStart[1], drawHover[0], drawHover[1]]}
                stroke="#38bdf8"
                strokeWidth={Math.max(1, 2 / Math.max(0.25, scale))}
                lineCap="round"
                listening={false}
              />
              <Circle
                x={busStart[0]}
                y={busStart[1]}
                radius={Math.max(2, 4 / Math.max(0.25, scale))}
                fill="#38bdf8"
                stroke="#f8fafc"
                strokeWidth={Math.max(0.8, 1 / Math.max(0.25, scale))}
                listening={false}
              />
            </Group>
          ) : null}
          {isDrawingActive && drawPoints.length > 0 ? (
            <Group listening={false}>
              {(() => {
                const previewPts: Array<[number, number]> = drawHover
                  ? [...drawPoints, drawHover]
                  : drawPoints
                const flat = previewPts.flatMap(([px, py]) => [px, py])
                return (
                  <>
                    <Line
                      points={flat}
                      closed={isPolygonDraw && previewPts.length >= 3}
                      fill={
                        isPolygonDraw
                          ? drawing2DType === 'heatmap2d'
                            ? 'rgba(249,115,22,0.2)'
                            : drawing2DType === 'fixed-area'
                              ? 'rgba(230,245,255,0.12)'
                              : drawing2DType === 'irregular'
                                ? 'rgba(156,156,156,0.28)'
                                : 'rgba(245,108,108,0.18)'
                          : undefined
                      }
                      stroke={drawing2DType === 'heatmap2d' ? '#f97316' : '#38bdf8'}
                      strokeWidth={drawing2DType === 'pipe2d' ? 6 : drawing2DType === 'bus-line' ? 6 : 2.5}
                      dash={drawing2DType === 'pipe2d' ? undefined : drawing2DType === 'bus-line' ? undefined : [8, 4]}
                      lineCap="round"
                      lineJoin="round"
                      opacity={0.9}
                    />
                    {previewPts.map(([px, py], idx) => (
                      <Circle
                        key={idx}
                        x={px}
                        y={py}
                        radius={idx === previewPts.length - 1 && drawHover ? 3.5 : 4.5}
                        fill={idx === previewPts.length - 1 && drawHover ? '#f8fafc' : '#38bdf8'}
                        stroke="#0f172a"
                        strokeWidth={1.2}
                      />
                    ))}
                  </>
                )
              })()}
            </Group>
          ) : null}
          {marquee ? (
            <Rect
              x={Math.min(marquee.x1, marquee.x2)}
              y={Math.min(marquee.y1, marquee.y2)}
              width={Math.abs(marquee.x2 - marquee.x1)}
              height={Math.abs(marquee.y2 - marquee.y1)}
              fill="rgba(56,189,248,0.16)"
              stroke="#38bdf8"
              strokeWidth={1.5 / scale}
              dash={[6 / scale, 4 / scale]}
              listening={false}
            />
          ) : null}
          {mode === 'edit' ? (
            <Transformer
              ref={trRef}
              borderEnabled={
                !iconCanvas?.disableSelectedBorder &&
                canvas2d?.selectBorderVisible !== false &&
                (selectedIds.length > 1 || !selectedStyleNode?.selectType) &&
                (selectedStyleNode?.selectWidth ?? 1) > 0
              }
              resizeEnabled={canvas2d?.anchorEditable !== false}
              rotateEnabled={canvas2d?.anchorEditable !== false}
              borderStroke={selectedStyleNode?.selectColor || '#38bdf8'}
              borderStrokeWidth={selectedStyleNode?.selectWidth ?? 1}
              anchorStroke={selectedStyleNode?.selectColor || '#38bdf8'}
              anchorFill="#0f172a"
              anchorSize={7}
              padding={selectedStyleNode?.selectPadding ?? 2}
            />
          ) : null}
        </Layer>
      </Stage>

      {/* 运行态真实可交互 HTML 控件覆盖层（精准同步 2D 画布缩放与平移）；编辑态仅呈现嵌入网页/HTML 内容 */}
      {(mode === 'preview' || mode === 'edit') && canvasVisible ? (
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ opacity: canvasOpacity }}
        >
          {orderedRenderNodes
            .filter((n) => {
              if (!n.visible) return false
              if (mode === 'edit') {
                return n.type === 'iframe2d' || n.type === 'html-box' || n.type === 'audio2d' || EDIT_SLIDER_LIVE_TYPES.has(n.type)
              }
              return isLiveHtmlPreviewNode(n)
            })
            .map((rawNode) => {
              const node = resolveAnimatedNode2D(rawNode)
              const hasActiveBlendOverlay =
                Boolean(node.blendColor) && node.blendColor !== rawNode.blendColor
              const ox = node.anchorX !== undefined ? node.width * node.anchorX : 0
              const oy = node.anchorY !== undefined ? node.height * node.anchorY : 0
              const left = stagePos.x + (node.x - ox) * scale
              const top = stagePos.y + (node.y - oy) * scale
              const width = node.width * scale
              const height = node.height * scale
              const sx = node.scaleX ?? 1
              const sy = node.scaleY ?? 1
              const customPreview = mode === 'preview' || EDIT_SLIDER_LIVE_TYPES.has(node.type)
                ? renderCustomLivePreview(node, scale, onUpdateNode, onNodeEvent)
                : null
              const htmlInteractiveHandlers = {
                onClick: (e: React.MouseEvent<HTMLDivElement>) => {
                  if (mode === 'preview' && node.selectable !== false && isLayerSelectableFor(node)) {
                    onSelect(node.id, Boolean(e.shiftKey || e.ctrlKey || e.metaKey))
                  }
                  if (node.interactive !== false && node.isClickDisabled !== true) {
                    onNodeEvent?.(node.id, 'click', { clientX: e.clientX, clientY: e.clientY })
                  }
                },
                onDoubleClick: (e: React.MouseEvent<HTMLDivElement>) => {
                  if (node.interactive !== false) {
                    onNodeEvent?.(node.id, 'dblclick', { clientX: e.clientX, clientY: e.clientY })
                  }
                },
                onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => {
                  if (node.interactive !== false) {
                    const payload = { clientX: e.clientX, clientY: e.clientY }
                    onNodeEvent?.(node.id, 'mouseenter', payload)
                    scheduleNodeHover(node.id, payload)
                  }
                },
                onMouseMove: (e: React.MouseEvent<HTMLDivElement>) => {
                  if (node.interactive !== false) {
                    const payload = { clientX: e.clientX, clientY: e.clientY }
                    onNodeEvent?.(node.id, 'mousemove', payload)
                    scheduleNodeHover(node.id, payload)
                  }
                },
                onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => {
                  if (node.interactive !== false) {
                    clearNodeHover(node.id)
                    onNodeEvent?.(node.id, 'mouseleave', { clientX: e.clientX, clientY: e.clientY })
                  }
                },
                onMouseDown: (e: React.MouseEvent<HTMLDivElement>) => {
                  if (node.interactive !== false) {
                    onNodeEvent?.(node.id, 'mousedown', {
                      clientX: e.clientX,
                      clientY: e.clientY,
                      button: e.button,
                    })
                    beginPreviewNodePointerDrag(node.id, e.clientX, e.clientY, e.button)
                  }
                },
                onMouseUp: (e: React.MouseEvent<HTMLDivElement>) => {
                  if (node.interactive !== false) {
                    onNodeEvent?.(node.id, 'mouseup', {
                      clientX: e.clientX,
                      clientY: e.clientY,
                      button: e.button,
                    })
                  }
                },
                onWheel: (e: React.WheelEvent<HTMLDivElement>) => {
                  if (mode === 'preview' && node.interactive !== false) {
                    onNodeEvent?.(node.id, 'scroll', {
                      clientX: e.clientX,
                      clientY: e.clientY,
                      deltaX: e.deltaX,
                      deltaY: e.deltaY,
                      wheelDelta: -e.deltaY,
                      scrollDelta: e.deltaY !== 0 ? -e.deltaY / 40 : 0,
                    })
                  }
                },
                onContextMenu: (e: React.MouseEvent<HTMLDivElement>) => {
                  e.preventDefault()
                  if (node.interactive !== false) {
                    onNodeEvent?.(node.id, 'contextmenu', { clientX: e.clientX, clientY: e.clientY })
                  }
                },
              }
              if (customPreview) {
                return (
                  <div
                    key={`live-${node.id}`}
                    {...htmlInteractiveHandlers}
                    style={{
                      position: 'absolute',
                      left,
                      top,
                      width,
                      height,
                      opacity: node.opacity,
                      cursor: node.cursor ?? 'default',
                      filter: node.gray ? 'grayscale(100%)' : undefined,
                      transform:
                        node.rotation !== 0 || sx !== 1 || sy !== 1
                          ? `rotate(${node.rotation}deg) scale(${sx}, ${sy})`
                          : undefined,
                      transformOrigin:
                        node.anchorX !== undefined || node.anchorY !== undefined
                          ? `${(node.anchorX ?? 0) * 100}% ${(node.anchorY ?? 0) * 100}%`
                          : '0 0',
                      pointerEvents: mode === 'edit' || node.interactive === false ? 'none' : 'auto',
                    }}
                    className="flex items-center"
                  >
                    {customPreview}
                    {hasActiveBlendOverlay ? (
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          backgroundColor: node.blendColor,
                          opacity: 0.35,
                          borderRadius: node.cornerRadius ?? 0,
                        }}
                      />
                    ) : null}
                  </div>
                )
              }
              return (
                <div
                  key={`live-${node.id}`}
                  {...htmlInteractiveHandlers}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width,
                    height,
                    opacity: node.opacity,
                    cursor: node.cursor ?? 'default',
                    filter: node.gray ? 'grayscale(100%)' : undefined,
                    transform:
                      node.rotation !== 0 || sx !== 1 || sy !== 1
                        ? `rotate(${node.rotation}deg) scale(${sx}, ${sy})`
                        : undefined,
                    transformOrigin:
                      node.anchorX !== undefined || node.anchorY !== undefined
                        ? `${(node.anchorX ?? 0) * 100}% ${(node.anchorY ?? 0) * 100}%`
                        : '0 0',
                    pointerEvents:
                      mode === 'edit' || node.interactive === false ? 'none' : 'auto',
                    zIndex:
                      node.type === 'iframe2d' || node.type === 'html-box'
                        ? node.widgetConfig?.antiOcclusion
                          ? 30
                          : node.widgetConfig?.beforeCanvas
                            ? -1
                            : 10
                        : undefined,
                    ...(mode === 'edit' &&
                    (node.type === 'iframe2d' || node.type === 'html-box') &&
                    (selectedId === node.id || selectedIds.includes(node.id))
                      ? {
                          outline: `${node.selectWidth ?? 2}px solid ${node.selectColor || '#38bdf8'}`,
                          outlineOffset: `${node.selectPadding ?? 2}px`,
                          boxSizing: 'border-box' as const,
                        }
                      : {}),
                  }}
                  className="flex items-center"
                >
                  {node.type === 'anim-gif' ? (() => {
                    const wc = node.widgetConfig ?? {}
                    const src = node.imageUrl || node.mediaUrl
                    return (
                      <div
                        className="h-full w-full overflow-hidden"
                        style={{
                          borderRadius: node.cornerRadius ?? 8,
                          background: node.fill || '#0f172a',
                          borderColor: node.stroke || '#334155',
                          borderWidth: node.strokeWidth ?? 1.5,
                          borderStyle: wc.borderType ?? 'solid',
                        }}
                      >
                        {src ? (
                          <img
                            src={src}
                            alt={node.name}
                            className="h-full w-full"
                            style={{ objectFit: wc.objectFit ?? 'contain' }}
                          />
                        ) : null}
                      </div>
                    )
                  })() : node.type === 'anim-marquee' ? (
                    <div
                      className="h-full w-full"
                      title={node.text || '系统运行正常 · 实时监控中'}
                    />
                  ) : node.type === 'collapse-panel' ? (
                    <CollapsePanelPreview
                      node={node}
                      onUpdateNode={onUpdateNode}
                      onEvent={(trigger) => onNodeEvent?.(node.id, trigger)}
                    />
                  ) : node.type === 'iframe2d' || node.type === 'html-box' ? (() => {
                    const rawAttrList = node.widgetConfig?.iframeAttrs
                    const normalizedAttrs: Array<{ key: string; value: string }> = Array.isArray(rawAttrList)
                      ? rawAttrList
                          .map((entry: unknown) => {
                            if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null
                            const rec = entry as Record<string, unknown>
                            if (typeof rec.key !== 'string') return null
                            return {
                              key: rec.key.trim(),
                              value: rec.value === undefined || rec.value === null ? '' : String(rec.value),
                            }
                          })
                          .filter((entry: { key: string; value: string } | null): entry is { key: string; value: string } => Boolean(entry && entry.key))
                      : []
                    const attrMap = new Map(normalizedAttrs.map((a) => [a.key.toLowerCase(), a.value]))
                    const hasSandboxAttr = attrMap.has('sandbox')
                    const sandboxAttr = hasSandboxAttr
                      ? attrMap.get('sandbox')
                      : (node.type === 'html-box' ? 'allow-scripts' : undefined)
                    const allowAttr = attrMap.get('allow')
                    const referrerRaw = attrMap.get('referrerpolicy')
                    const referrerAttr = referrerRaw as React.HTMLAttributeReferrerPolicy | undefined
                    const titleOverride = attrMap.get('title')
                    const customInlineStyle = attrMap.get('style') ? parseInlineStyleAttribute(String(attrMap.get('style'))) : {}
                    const extraAttrs: Record<string, unknown> = {}
                    for (const item of normalizedAttrs) {
                      const key = item.key
                      const lower = key.toLowerCase()
                      if (
                        ['sandbox', 'allow', 'referrerpolicy', 'src', 'srcdoc', 'title', 'style'].includes(lower) ||
                        lower.startsWith('on')
                      ) {
                        continue
                      }
                      if (lower === 'class') extraAttrs.className = item.value
                      else if (lower === 'allowfullscreen') extraAttrs.allowFullScreen = true
                      else extraAttrs[key] = item.value
                    }
                    const runLoadedCallback = (iframeEl: HTMLIFrameElement) => {
                      const rawCode = node.widgetConfig?.iframeLoadedCode
                      const code = typeof rawCode === 'string' ? rawCode.trim() : ''
                      if (!code) return
                      try {
                        const runner = new Function('iframe', 'data', 'event', code)
                        runner(iframeEl, datasetData, { type: 'load', sceneId: node.id })
                      } catch (error) {
                        console.warn('[iframe] iframeLoaded callback failed:', error)
                      }
                    }
                    const strokeWidth = Math.max(0, Number(node.strokeWidth) || 0)
                    const strokeColor = String(node.stroke || '#ffffff')
                    const borderType = String(node.widgetConfig?.borderType ?? 'solid')
                    const { dash: borderDash, dashOffset: borderDashOffset } = resolveBorderDash(node)
                    const hasPatternBorder = strokeWidth > 0 && Boolean(borderDash && borderDash.length > 0)
                    const mediaUrl = typeof node.mediaUrl === 'string' ? node.mediaUrl : ''
                    const borderRadius = Math.max(0, node.cornerRadius ?? 0)
                    const backgroundFill = node.fill === 'transparent' || node.fill === 'none'
                      ? 'transparent'
                      : (node.fill || '#ffffff')
                    return (
                      <>
                        <iframe
                          {...extraAttrs}
                          src={node.type === 'iframe2d' ? (mediaUrl || 'about:blank') : undefined}
                          srcDoc={node.type === 'html-box' ? mediaUrl : undefined}
                          title={titleOverride || node.text || node.name}
                          sandbox={sandboxAttr}
                          allow={allowAttr}
                          referrerPolicy={referrerAttr}
                          onLoad={(e) => runLoadedCallback(e.currentTarget)}
                          style={{
                            ...customInlineStyle,
                            display: 'block',
                            width: '100%',
                            height: '100%',
                            border:
                              strokeWidth > 0 && !hasPatternBorder
                                ? `${strokeWidth}px ${borderType} ${strokeColor}`
                                : 'none',
                            boxSizing: 'border-box',
                            background: backgroundFill,
                            borderRadius,
                          }}
                        />
                        {hasPatternBorder ? (
                          <svg
                            viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
                            preserveAspectRatio="none"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
                          >
                            <rect
                              x={strokeWidth / 2}
                              y={strokeWidth / 2}
                              width={Math.max(0, node.width - strokeWidth)}
                              height={Math.max(0, node.height - strokeWidth)}
                              rx={borderRadius}
                              ry={borderRadius}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={strokeWidth}
                              strokeDasharray={borderDash?.join(' ')}
                              strokeDashoffset={borderDashOffset}
                            />
                          </svg>
                        ) : null}
                      </>
                    )
                  })() : node.type === 'roam-panel' ? (() => {
                    const wc = node.widgetConfig ?? {}
                    const state = wc.roamState ?? 'pause'
                    const buttons = [
                      { key: 'play', label: '▶ 漫游' },
                      { key: 'pause', label: '⏸ 暂停' },
                      { key: 'stop', label: '↺ 复位' },
                    ]
                    const activeColor = wc.activeColor ?? '#0284c7'
                    const textColor = node.textColor || '#334155'
                    const fill = node.fill || '#ffffff'
                    const stroke = node.stroke || '#ffffff'
                    const roamBorder = resolveBorderDash(node)
                    const hasRoamPatternBorder = (node.strokeWidth ?? 0) > 0 && Boolean(roamBorder.dash && roamBorder.dash.length > 0)
                    const roamShadowBlur = Number(node.shadowBlur) || 0
                    const roamShadowX = Number(node.shadowOffsetX) || 0
                    const roamShadowY = Number(node.shadowOffsetY) || 0
                    const roamShadow = node.shadowEnabled || roamShadowBlur > 0 || roamShadowX !== 0 || roamShadowY !== 0
                      ? `${node.shadowInset ? 'inset ' : ''}${roamShadowX}px ${roamShadowY}px ${roamShadowBlur}px ${node.shadowColor || 'rgba(2, 6, 23, 0.35)'}`
                      : undefined
                    const roamBorderWidth = node.strokeWidth ?? 0
                    const roamRadius = Math.max(0, node.cornerRadius ?? 0)
                    return (
                      <div
                        className="relative flex h-full w-full flex-col p-2"
                        style={{
                          background: fill,
                          border: roamBorderWidth > 0 ? `${roamBorderWidth}px solid ${hasRoamPatternBorder ? 'transparent' : stroke}` : 'none',
                          borderRadius: roamRadius,
                          boxShadow: roamShadow,
                        }}
                      >
                        {hasRoamPatternBorder ? (
                          <svg
                            viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
                            preserveAspectRatio="none"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
                          >
                            <rect
                              x={roamBorderWidth / 2}
                              y={roamBorderWidth / 2}
                              width={Math.max(0, node.width - roamBorderWidth)}
                              height={Math.max(0, node.height - roamBorderWidth)}
                              rx={roamRadius}
                              ry={roamRadius}
                              fill="none"
                              stroke={stroke}
                              strokeWidth={roamBorderWidth}
                              strokeDasharray={roamBorder.dash?.join(' ')}
                              strokeDashoffset={roamBorder.dashOffset}
                            />
                          </svg>
                        ) : null}
                        <div className="flex min-h-0 flex-1 gap-1">
                          {buttons.map((btn) => {
                            const active = state === btn.key
                            return (
                              <button
                                key={btn.key}
                                type="button"
                                onClick={() =>
                                  onUpdateNode?.(node.id, {
                                    widgetConfig: { ...(node.widgetConfig ?? {}), roamState: btn.key as 'play' | 'pause' | 'stop' },
                                  })
                                }
                                className="min-w-0 flex-1 truncate rounded px-1 text-[11px] transition"
                                style={{
                                  backgroundColor: active ? activeColor : '#f1f5f9',
                                  color: active ? '#ffffff' : textColor,
                                  border: `1px solid ${active ? activeColor : stroke}`,
                                  fontSize: node.fontSize ?? 11,
                                  fontWeight: node.fontWeight === 'bold' ? 700 : 400,
                                  cursor: 'pointer',
                                }}
                              >
                                {btn.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })() : node.type === 'video2d' ? (
                    <Video2DPreview node={node} mode={mode} />
                  ) : node.type === 'video-wall2d' ? (
                    <VideoWall2DPreview node={node} mode={mode} scale={scale} />
                  ) : node.type === 'audio2d' ? (() => {
                    const { dash: audioDash, dashOffset: audioDashOffset } = resolveBorderDash(node)
                    return (
                      <Audio2DPreview
                        node={node}
                        mode={mode}
                        borderDash={audioDash}
                        borderDashOffset={audioDashOffset}
                      />
                    )
                  })() : node.type === 'textarea' ? (
                    <Textarea2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} />
                  ) : node.type === 'search-box' ? (
                    <SearchBoxPreview node={node} scale={scale} onUpdateNode={onUpdateNode} />
                  ) : node.type === 'input' || node.type === 'input-number' || node.type === 'input-password' ? (
                    <Input2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} />
                  ) : node.type === 'button-group' || node.type === 'switch-group' ? (() => {
                    const wc = node.widgetConfig ?? {}
                    const items =
                      node.options && node.options.length > 0
                        ? node.options
                        : node.type === 'button-group'
                          ? ['按钮1', '按钮2', '按钮3']
                          : ['自动', '手动', '检修']
                    const isVertical = Boolean(wc.vertical)
                    const gap = wc.gap ?? 4
                    const isDisabled = Boolean(node.disabled)
                    const isMulti = Boolean(wc.multiple)
                    const checkMode = Boolean(wc.checkMode)
                    const cancelable = Boolean(wc.cancelableWhenSingle)
                    const radius = node.cornerRadius ?? 6
                    const borderStyle = wc.borderType ?? 'solid'
                    const sw = node.strokeWidth ?? 1.2
                    const selectedList =
                      node.selectedOption === undefined
                        ? [items[0]!]
                        : node.selectedOption === ''
                          ? []
                          : isMulti
                            ? node.selectedOption.split(',').map((s) => s.trim()).filter(Boolean)
                            : [node.selectedOption]
                    const selectedSet = new Set(selectedList)
                    const handleToggle = (opt: string) => {
                      if (isDisabled) return
                      if (isMulti) {
                        const next = new Set(selectedSet)
                        if (next.has(opt)) next.delete(opt)
                        else next.add(opt)
                        onUpdateNode?.(node.id, { selectedOption: Array.from(next).join(',') })
                      } else if (selectedSet.has(opt) && cancelable) {
                        onUpdateNode?.(node.id, { selectedOption: '' })
                      } else {
                        onUpdateNode?.(node.id, { selectedOption: opt })
                      }
                    }
                    return (
                      <div
                        className={`flex h-full w-full ${isVertical ? 'flex-col' : 'flex-row'}`}
                        style={{ gap }}
                      >
                        {items.map((opt, idx) => {
                          const isSel = selectedSet.has(opt)
                          const bg = isDisabled
                            ? (wc.disabledBgColor ?? '#1e293b')
                            : isSel
                              ? (wc.focusBgColor ?? wc.activeColor ?? '#0284c7')
                              : (node.fill || '#0f172a')
                          const bd = isDisabled
                            ? (wc.disabledBorderColor ?? '#334155')
                            : isSel
                              ? (wc.focusBorderColor ?? wc.activeColor ?? '#38bdf8')
                              : (node.stroke || '#475569')
                          const fg = isDisabled
                            ? (wc.disabledTextColor ?? '#64748b')
                            : isSel
                              ? (wc.focusTextColor ?? '#ffffff')
                              : (node.textColor || '#cbd5e1')
                          const btnRadius =
                            gap === 0 && items.length > 1
                              ? isVertical
                                ? idx === 0
                                  ? `${radius}px ${radius}px 0 0`
                                  : idx === items.length - 1
                                    ? `0 0 ${radius}px ${radius}px`
                                    : '0'
                                : idx === 0
                                  ? `${radius}px 0 0 ${radius}px`
                                  : idx === items.length - 1
                                    ? `0 ${radius}px ${radius}px 0`
                                    : '0'
                              : `${radius}px`
                          return (
                            <button
                              key={`${opt}-${idx}`}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => handleToggle(opt)}
                              className="flex-1 truncate transition"
                              style={{
                                background: bg,
                                borderColor: bd,
                                borderWidth: sw,
                                borderStyle,
                                borderRadius: btnRadius,
                                color: fg,
                                fontSize: node.fontSize ?? 12,
                                fontWeight: node.fontWeight === 'bold' ? 700 : 400,
                                textAlign: node.textAlign ?? 'center',
                                paddingInline: wc.inputPadding ?? 6,
                                cursor: isDisabled ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {checkMode && isSel ? `✓ ${opt}` : opt}
                            </button>
                          )
                        })}
                      </div>
                    )
                  })() : (node.type as string) === 'checkbox-group' || (node.type as string) === 'radio-group' ? (() => {
                    const wc = node.widgetConfig ?? {}
                    const isRadio = (node.type as string) === 'radio-group'
                    const isMulti = !isRadio && wc.multiple !== false
                    const opts = node.options && node.options.length > 0 ? node.options : ['选项1', '选项2', '选项3']
                    const isDisabled = Boolean(node.disabled)
                    const isVertical = Boolean(wc.vertical)
                    const selectedSet = new Set(
                      node.selectedOption === undefined
                        ? [opts[0]!]
                        : node.selectedOption === ''
                          ? []
                          : isMulti
                            ? node.selectedOption.split(',').map((s) => s.trim()).filter(Boolean)
                            : [node.selectedOption],
                    )
                    const toggle = (opt: string) => {
                      if (isDisabled) return
                      if (isMulti) {
                        const next = new Set(selectedSet)
                        if (next.has(opt)) next.delete(opt)
                        else next.add(opt)
                        onUpdateNode?.(node.id, { selectedOption: Array.from(next).join(',') })
                      } else {
                        onUpdateNode?.(node.id, { selectedOption: opt })
                      }
                    }
                    return (
                      <div
                        className={`flex h-full w-full ${isVertical ? 'flex-col justify-center' : 'flex-row items-center'}`}
                        style={{
                          background: isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || 'transparent'),
                          borderColor: isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#334155'),
                          borderWidth: node.strokeWidth ?? 1,
                          borderStyle: wc.borderType ?? 'solid',
                          borderRadius: node.cornerRadius ?? 8,
                          paddingInline: wc.inputPadding ?? 10,
                          gap: wc.gap ?? 12,
                        }}
                      >
                        {opts.map((opt, idx) => {
                          const checked = selectedSet.has(opt)
                          return (
                            <label
                              key={`${opt}-${idx}`}
                              className="flex flex-1 items-center truncate"
                              style={{
                                gap: wc.iconLabelGap ?? 6,
                                color: isDisabled
                                  ? (wc.disabledTextColor ?? '#64748b')
                                  : checked
                                    ? (wc.focusTextColor ?? node.textColor ?? '#e2e8f0')
                                    : (node.textColor ?? '#e2e8f0'),
                                fontSize: node.fontSize ?? 12,
                                fontWeight: node.fontWeight === 'bold' ? 700 : 400,
                                cursor: isDisabled ? 'not-allowed' : 'pointer',
                              }}
                            >
                              <input
                                type={isRadio ? 'radio' : 'checkbox'}
                                disabled={isDisabled}
                                checked={checked}
                                onChange={() => toggle(opt)}
                                style={{ accentColor: wc.activeColor ?? wc.focusBgColor ?? '#0284c7' }}
                              />
                              <span className="truncate">{opt}</span>
                            </label>
                          )
                        })}
                      </div>
                    )
                  })() : node.type === 'area-select' ? (
                    <AreaSelectPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={(trigger) => onNodeEvent?.(node.id, trigger)} />
                  ) : node.type === 'multi-select' ? (
                    <MultiSelect2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} />
                  ) : node.type === 'tpl-multi-select' ? (
                    <MultiSelect2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} variant="template-multi" />
                  ) : node.type === 'tpl-select' ? (
                    <TemplateSelect2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} />
                  ) : node.type === 'select' ? (
                    <Select2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={(trigger) => onNodeEvent?.(node.id, trigger)} />
                  ) : node.type === 'date-picker' ? (() => {
                    const wc = node.widgetConfig ?? {}
                    const isDisabled = Boolean(node.disabled)
                    return (
                      <input
                        type="date"
                        disabled={isDisabled}
                        value={node.text && /^\d{4}-\d{2}-\d{2}$/.test(node.text) ? node.text : '2026-11-28'}
                        onChange={(e) => onUpdateNode?.(node.id, { text: e.target.value })}
                        className="h-full w-full outline-none"
                        style={{
                          background: isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#020617'),
                          borderColor: isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#475569'),
                          borderWidth: node.strokeWidth ?? 1.5,
                          borderStyle: wc.borderType ?? 'solid',
                          borderRadius: node.cornerRadius ?? 6,
                          color: isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#e2e8f0'),
                          fontSize: node.fontSize ?? 13,
                          fontWeight: node.fontWeight === 'bold' ? 700 : 400,
                          paddingInline: wc.inputPadding ?? 10,
                        }}
                      />
                    )
                  })() : node.type === 'color-picker' ? (() => {
                    const wc = node.widgetConfig ?? {}
                    const isDisabled = Boolean(node.disabled)
                    return (
                      <label
                        className="flex h-full w-full cursor-pointer items-center"
                        style={{
                          background: isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#020617'),
                          borderColor: isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#475569'),
                          borderWidth: node.strokeWidth ?? 1.5,
                          borderStyle: wc.borderType ?? 'solid',
                          borderRadius: node.cornerRadius ?? 6,
                          color: isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#e2e8f0'),
                          fontSize: node.fontSize ?? 13,
                          fontWeight: node.fontWeight === 'bold' ? 700 : 400,
                          paddingInline: wc.inputPadding ?? 10,
                          gap: wc.iconLabelGap ?? 8,
                        }}
                      >
                        <GradientColorPicker
                          disabled={isDisabled}
                          value={node.stroke}
                          onChange={(next) => onUpdateNode?.(node.id, { stroke: next })}
                          className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                        />
                        <span className="truncate">{node.stroke}</span>
                      </label>
                    )
                  })() : node.type === 'switch' ? (() => {
                    const sv = resolveSwitchVisual(node, node.width, node.height)
                    const wc = node.widgetConfig ?? {}
                    const S = scale
                    const px = (v: number) => v * S
                    const switchBorder = resolveBorderDash(node)
                    const hasSwitchPatternBorder = (node.strokeWidth ?? 0) > 0 && Boolean(switchBorder.dash && switchBorder.dash.length > 0)
                    const backLight = /#fff|#ffffff|white|rgb\(255,\s*255,\s*255/i.test(sv.backFill)
                    const slideLight = /#fff|#ffffff|white|rgb\(255,\s*255,\s*255/i.test(sv.slideFill)
                    const renderDomIcon = (raw: string, wpx: number, hpx: number, color: string, factor = 0.65) => {
                      const trimmed = raw.trim()
                      if (!trimmed) return null
                      const size = Math.max(4, Math.min(wpx, hpx) * factor)
                      const isUrl = /^(https?:|data:|blob:|\/|\.\/)/i.test(trimmed)
                      if (isUrl) {
                        return <img src={trimmed} alt="" style={{ width: size, height: size, objectFit: 'contain', pointerEvents: 'none' }} />
                      }
                      return (
                        <span style={{ color, fontSize: Math.max(8, size * 0.88), lineHeight: 1, pointerEvents: 'none' }}>
                          {trimmed}
                        </span>
                      )
                    }
                    const labelShadow =
                      sv.labelShadowBlur > 0 || sv.labelShadowOffsetX !== 0 || sv.labelShadowOffsetY !== 0
                        ? `${px(sv.labelShadowOffsetX)}px ${px(sv.labelShadowOffsetY)}px ${px(sv.labelShadowBlur)}px ${sv.labelShadowColor}`
                        : undefined
                    const backShadow =
                      sv.backShadowBlur > 0 || sv.backShadowOffsetX !== 0 || sv.backShadowOffsetY !== 0
                        ? `${px(sv.backShadowOffsetX)}px ${px(sv.backShadowOffsetY)}px ${px(sv.backShadowBlur)}px ${sv.backShadowColor}`
                        : undefined
                    const slideShadow =
                      sv.slideShadowBlur > 0 || sv.slideShadowOffsetX !== 0 || sv.slideShadowOffsetY !== 0
                        ? `${px(sv.slideShadowOffsetX)}px ${px(sv.slideShadowOffsetY)}px ${px(sv.slideShadowBlur)}px ${sv.slideShadowColor}`
                        : undefined
                    return (
                      <button
                        type="button"
                        aria-disabled={sv.disabled}
                        onClick={(e) => {
                          if (sv.disabled) {
                            if (!wc.switchDisabledTriggerEvent) e.stopPropagation()
                            return
                          }
                          onUpdateNode?.(node.id, { checked: !node.checked })
                        }}
                        className="relative h-full w-full"
                        style={{
                          background: 'transparent',
                          border:
                            (node.strokeWidth ?? 0) > 0
                              ? hasSwitchPatternBorder
                                ? `${node.strokeWidth}px solid transparent`
                                : `${node.strokeWidth}px ${wc.borderType ?? 'solid'} ${node.stroke || '#ffffff'}`
                              : 'none',
                          borderRadius: node.cornerRadius ?? 0,
                          padding: 0,
                          cursor: sv.cursor,
                          pointerEvents: 'auto',
                        }}
                      >
                        {sv.labelText ? (
                          <span
                            style={{
                              position: 'absolute',
                              left: px(sv.labelX),
                              top: px(sv.labelY),
                              width: px(sv.labelWidth),
                              height: px(sv.labelHeight),
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: sv.labelColor,
                              fontFamily: sv.labelFontFamily,
                              fontSize: px(sv.labelFontSize),
                              fontWeight: sv.labelFontWeight === 'bold' ? 700 : 400,
                              fontStyle: sv.labelFontStyle,
                              textDecoration: sv.labelDecoration === 'none' ? undefined : sv.labelDecoration,
                              WebkitTextStroke: sv.labelStrokeWidth > 0 ? `${px(sv.labelStrokeWidth)}px ${sv.labelStrokeColor}` : undefined,
                              textShadow: labelShadow,
                              whiteSpace: 'nowrap',
                              overflow: 'visible',
                              pointerEvents: 'none',
                            }}
                          >
                            {sv.labelText}
                          </span>
                        ) : null}
                        <span
                          style={{
                            position: 'absolute',
                            left: px(sv.backX),
                            top: px(sv.backY),
                            width: px(sv.backWidth),
                            height: px(sv.backHeight),
                            backgroundColor: sv.backFill,
                            border: sv.backBorderWidth > 0 ? `${px(sv.backBorderWidth)}px solid ${sv.backBorderColor}` : 'none',
                            borderRadius: px(sv.backRadius),
                            boxSizing: 'border-box',
                            boxShadow: backShadow,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'visible',
                            pointerEvents: 'none',
                          }}
                        >
                          {renderDomIcon(sv.backIcon, px(sv.backWidth), px(sv.backHeight), backLight ? '#334155' : '#ffffff')}
                        </span>
                        <span
                          style={{
                            position: 'absolute',
                            left: px(sv.slideX),
                            top: px(sv.slideY),
                            width: px(sv.slideWidth),
                            height: px(sv.slideHeight),
                            backgroundColor: sv.slideFill,
                            border: sv.slideBorderWidth > 0 ? `${px(sv.slideBorderWidth)}px solid ${sv.slideBorderColor}` : 'none',
                            borderRadius: px(sv.slideRadius),
                            boxSizing: 'border-box',
                            boxShadow: slideShadow,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: px(2),
                            overflow: 'hidden',
                            pointerEvents: 'none',
                          }}
                        >
                          {(() => {
                            const hasIcon = Boolean(sv.slideIcon.trim())
                            const hasText = Boolean(sv.slideText)
                            return (
                              <>
                                {hasIcon
                                  ? renderDomIcon(
                                      sv.slideIcon,
                                      px(sv.slideWidth),
                                      px(sv.slideHeight),
                                      slideLight ? '#334155' : '#ffffff',
                                      hasText ? 0.36 : 0.65,
                                    )
                                  : null}
                                {hasText ? (
                                  <span
                                    style={{
                                      color: sv.slideTextColor,
                                      fontFamily: sv.slideTextFontFamily,
                                      fontSize: px(sv.slideTextFontSize),
                                      fontWeight: sv.slideTextBold ? 700 : 400,
                                      fontStyle: sv.slideTextItalic ? 'italic' : 'normal',
                                      lineHeight: 1,
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      pointerEvents: 'none',
                                    }}
                                  >
                                    {sv.slideText}
                                  </span>
                                ) : null}
                              </>
                            )
                          })()}
                        </span>
                        {hasSwitchPatternBorder ? (
                          <svg
                            viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
                            preserveAspectRatio="none"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
                          >
                            <rect
                              x={(node.strokeWidth ?? 0) / 2}
                              y={(node.strokeWidth ?? 0) / 2}
                              width={Math.max(0, node.width - (node.strokeWidth ?? 0))}
                              height={Math.max(0, node.height - (node.strokeWidth ?? 0))}
                              rx={Math.max(0, node.cornerRadius ?? 0)}
                              ry={Math.max(0, node.cornerRadius ?? 0)}
                              fill="none"
                              stroke={node.stroke || '#ffffff'}
                              strokeWidth={node.strokeWidth ?? 0}
                              strokeDasharray={switchBorder.dash?.join(' ')}
                              strokeDashoffset={switchBorder.dashOffset}
                            />
                          </svg>
                        ) : null}
                      </button>
                    )
                  })() : node.type === 'toggle-button' ? (() => {
                    const wc = node.widgetConfig ?? {}
                    const isDisabled = Boolean(node.disabled)
                    const isCircle = wc.buttonShape === 'circle'
                    const selected = Boolean(node.checked)
                    const toggleBorder = resolveBorderDash(node)
                    const hasTogglePatternBorder = (node.strokeWidth ?? 1.5) > 0 && Boolean(toggleBorder.dash && toggleBorder.dash.length > 0)
                    const defaultIconRaw = (wc.icon ?? '').trim()
                    const getStateIcon = (state: 'default' | 'hover' | 'active' | 'select' | 'selectHover' | 'selectActive' | 'disabled') => {
                      const map = {
                        default: defaultIconRaw,
                        hover: (wc.hoverIconImage ?? '').trim() || defaultIconRaw,
                        active: (wc.activeIconImage ?? '').trim() || defaultIconRaw,
                        select: (wc.selectIconImage ?? '').trim() || defaultIconRaw,
                        selectHover: (wc.selectHoverIconImage ?? '').trim() || defaultIconRaw,
                        selectActive: (wc.selectActiveIconImage ?? '').trim() || defaultIconRaw,
                        disabled: (wc.disabledIconImage ?? '').trim() || defaultIconRaw,
                      }
                      return map[state]
                    }
                    const rawIcon = getStateIcon(isDisabled ? 'disabled' : selected ? 'select' : 'default')
                    const iconUrl = /^(https?:|data:|blob:)/i.test(rawIcon) ? rawIcon : ''
                    const iconText = rawIcon && !iconUrl ? rawIcon : (wc.prefixText ?? '')
                    const iconPos = wc.iconPosition ?? 'left'
                    const rawIconW = Array.isArray(wc.iconWidth) ? wc.iconWidth[0] : wc.iconWidth
                    const rawIconH = Array.isArray(wc.iconHeight) ? wc.iconHeight[0] : wc.iconHeight
                    const iconWidth = Number(rawIconW ?? wc.iconSize ?? 14) || 14
                    const iconHeight = Number(rawIconH ?? wc.iconSize ?? 14) || 14
                    const stateBgImage = (state: 'default' | 'hover' | 'active' | 'select' | 'selectHover' | 'selectActive' | 'disabled') => {
                      const value = state === 'disabled'
                        ? (wc.disabledBgImage ?? node.imageUrl)
                        : state === 'active'
                          ? (selected ? (wc.selectActiveBgImage ?? wc.selectBgImage ?? node.imageUrl) : (wc.activeBgImage ?? node.imageUrl))
                          : state === 'hover'
                            ? (selected ? (wc.selectHoverBgImage ?? wc.selectBgImage ?? node.imageUrl) : (wc.hoverBgImage ?? node.imageUrl))
                            : state === 'selectActive'
                              ? (wc.selectActiveBgImage ?? wc.selectBgImage ?? node.imageUrl)
                              : state === 'selectHover'
                                ? (wc.selectHoverBgImage ?? wc.selectBgImage ?? node.imageUrl)
                                : state === 'select'
                                  ? (wc.selectBgImage ?? node.imageUrl)
                                  : node.imageUrl
                      return typeof value === 'string' ? value.trim() : ''
                    }
                    const baseBgImage = stateBgImage(isDisabled ? 'disabled' : selected ? 'select' : 'default')
                    const labelText = selected ? (wc.checkedText ?? 'ON') : (node.text ?? 'OFF')
                    const labelVisible = wc.toggleLabelVisible !== false
                    const selectedBg = wc.activeColor ?? wc.focusBgColor ?? '#0284c7'
                    const selectedBorder = wc.selectBorderColor ?? wc.focusBorderColor ?? '#38bdf8'
                    const selectedText = wc.selectTextColor ?? wc.focusTextColor ?? '#ffffff'
                    const selectedIcon = wc.selectIconColor ?? wc.iconColor ?? selectedText
                    const unselBg = wc.inactiveColor ?? '#1e293b'
                    const unselBorder = node.stroke || '#475569'
                    const unselText = node.textColor || '#cbd5e1'
                    const unselIcon = wc.iconColor || unselText
                    const baseBg = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : selected ? selectedBg : unselBg
                    const baseBorder = isDisabled ? (wc.disabledBorderColor ?? '#334155') : selected ? selectedBorder : unselBorder
                    const baseText = isDisabled ? (wc.disabledTextColor ?? '#64748b') : selected ? selectedText : unselText
                    const baseIcon = isDisabled
                      ? (wc.disabledIconColor ?? wc.disabledTextColor ?? '#64748b')
                      : selected
                        ? selectedIcon
                        : unselIcon
                    const hoverBg = selected ? (wc.selectHoverBgColor ?? wc.hoverBgColor ?? baseBg) : wc.hoverBgColor
                    const hoverBorder = selected ? (wc.selectHoverBorderColor ?? wc.hoverBorderColor ?? baseBorder) : wc.hoverBorderColor
                    const hoverText = selected ? (wc.selectHoverTextColor ?? wc.hoverTextColor ?? baseText) : wc.hoverTextColor
                    const hoverIcon = selected ? (wc.selectHoverIconColor ?? wc.hoverIconColor ?? baseIcon) : wc.hoverIconColor
                    const activeBg = selected
                      ? (wc.selectActiveBgColor ?? wc.focusBgColor ?? baseBg)
                      : (wc.focusBgColor ?? baseBg)
                    const activeBorder = selected
                      ? (wc.selectActiveBorderColor ?? wc.focusBorderColor ?? baseBorder)
                      : (wc.focusBorderColor ?? baseBorder)
                    const activeText = selected
                      ? (wc.selectActiveTextColor ?? wc.focusTextColor ?? baseText)
                      : (wc.focusTextColor ?? baseText)
                    const activeIcon = selected
                      ? (wc.selectActiveIconColor ?? wc.focusIconColor ?? baseIcon)
                      : (wc.focusIconColor ?? baseIcon)
                    const tooltipText = wc.toolTipEnabled || wc.popoverEnabled
                      ? (wc.toolTip?.trim() || wc.popoverText?.trim() || undefined)
                      : undefined
                    const baseLabelFontSize = node.fontSize ?? 12
                    const baseLabelDecoration = wc.toggleLabelDecoration ?? 'none'
                    const selectedFontSize = wc.selectFontSize ?? baseLabelFontSize
                    const selectedDecoration = wc.selectLabelDecoration ?? baseLabelDecoration
                    const selectedScale = wc.selectScale ?? 1
                    const disabledFontSize = wc.disabledFontSize ?? baseLabelFontSize
                    const disabledDecoration = wc.disabledLabelDecoration ?? baseLabelDecoration
                    const disabledScale = wc.disabledScale ?? 1
                    const labelFontSize = isDisabled ? disabledFontSize : selected ? selectedFontSize : baseLabelFontSize
                    const labelOffsetX = wc.toggleLabelOffsetX ?? 0
                    const labelOffsetY = wc.toggleLabelOffsetY ?? 0
                    const labelLineHeight = wc.toggleLabelLineHeight && wc.toggleLabelLineHeight > 0
                      ? Math.max(0.6, wc.toggleLabelLineHeight / labelFontSize)
                      : 1.2
                    const labelVGap = wc.toggleLabelVGap ?? 0
                    const labelDecoration = isDisabled
                      ? disabledDecoration
                      : selected
                        ? selectedDecoration
                        : baseLabelDecoration
                    const baseScale = isDisabled ? disabledScale : selected ? selectedScale : 1
                    const hoverExtra = {
                      shadowColor: selected
                        ? (wc.selectHoverLabelShadowColor ?? wc.selectLabelShadowColor ?? wc.hoverLabelShadowColor ?? wc.toggleLabelShadowColor ?? '#000000')
                        : (wc.hoverLabelShadowColor ?? wc.toggleLabelShadowColor ?? '#000000'),
                      fontSize: selected
                        ? (wc.selectHoverFontSize ?? wc.hoverFontSize ?? labelFontSize)
                        : (wc.hoverFontSize ?? labelFontSize),
                      decoration: selected
                        ? (wc.selectHoverLabelDecoration ?? wc.hoverLabelDecoration ?? labelDecoration)
                        : (wc.hoverLabelDecoration ?? labelDecoration),
                      scale: selected
                        ? (wc.selectHoverScale ?? wc.hoverScale ?? baseScale)
                        : (wc.hoverScale ?? baseScale),
                    }
                    const activeExtra = {
                      shadowColor: selected
                        ? (wc.selectActiveLabelShadowColor ?? wc.selectLabelShadowColor ?? wc.activeLabelShadowColor ?? wc.toggleLabelShadowColor ?? '#000000')
                        : (wc.activeLabelShadowColor ?? wc.toggleLabelShadowColor ?? '#000000'),
                      fontSize: selected
                        ? (wc.selectActiveFontSize ?? wc.activeFontSize ?? labelFontSize)
                        : (wc.activeFontSize ?? labelFontSize),
                      decoration: selected
                        ? (wc.selectActiveLabelDecoration ?? wc.activeLabelDecoration ?? labelDecoration)
                        : (wc.activeLabelDecoration ?? labelDecoration),
                      scale: selected
                        ? (wc.selectActiveScale ?? wc.activeScale ?? baseScale)
                        : (wc.activeScale ?? baseScale),
                    }
                    const applyStateVisuals = (
                      el: HTMLButtonElement,
                      next: { fontSize: number; decoration: string; scale: number; shadowColor?: string },
                    ) => {
                      const labelEl = el.querySelector<HTMLElement>('[data-toggle-label]')
                      if (labelEl) {
                        labelEl.style.fontSize = `${next.fontSize}px`
                        labelEl.style.textDecoration = next.decoration === 'none' ? 'none' : next.decoration
                        labelEl.style.paddingTop = next.decoration === 'overline' ? '0.2em' : '0px'
                        labelEl.style.marginTop = next.decoration === 'overline' ? '-0.2em' : '0px'
                        labelEl.style.lineHeight =
                          wc.toggleLabelLineHeight && wc.toggleLabelLineHeight > 0
                            ? `${Math.max(0.6, wc.toggleLabelLineHeight / next.fontSize)}`
                            : '1.2'
                        const shadowBlur = Math.max(0, Number(wc.toggleLabelShadowBlur) || 0)
                        const shadowX = Number(wc.toggleLabelShadowOffsetX) || 0
                        const shadowY = Number(wc.toggleLabelShadowOffsetY) || 0
                        labelEl.style.textShadow =
                          shadowBlur > 0 || shadowX !== 0 || shadowY !== 0
                            ? `${shadowX}px ${shadowY}px ${shadowBlur}px ${next.shadowColor ?? wc.toggleLabelShadowColor ?? '#000000'}`
                            : ''
                      }
                      el.style.transform = `scale(${next.scale})`
                    }
                    const labelLetterSpacing = wc.toggleLabelLetterSpacing ?? 0
                    const labelStrokeWidth = Math.max(0, wc.toggleLabelStrokeWidth ?? 0)
                    const labelStrokeColor = wc.toggleLabelStrokeColor ?? '#000000'
                    const labelShadowBlur = Math.max(0, wc.toggleLabelShadowBlur ?? 0)
                    const labelShadowColor = wc.toggleLabelShadowColor ?? '#000000'
                    const labelShadowOffsetX = wc.toggleLabelShadowOffsetX ?? 0
                    const labelShadowOffsetY = wc.toggleLabelShadowOffsetY ?? 0
                    const baseLabelShadowColor = isDisabled
                      ? (wc.disabledLabelShadowColor ?? labelShadowColor)
                      : selected
                        ? (wc.selectLabelShadowColor ?? labelShadowColor)
                        : labelShadowColor
                    const applyIconState = (el: HTMLButtonElement, state: 'default' | 'hover' | 'active' | 'select' | 'selectHover' | 'selectActive' | 'disabled') => {
                      const stateIcon = getStateIcon(state)
                      const iconEl = el.querySelector<HTMLElement>('[data-toggle-icon]')
                      if (!iconEl) return
                      if (/^(https?:|data:|blob:|\/|\.\/)/i.test(stateIcon)) {
                        if (iconEl.tagName === 'IMG') (iconEl as HTMLImageElement).src = stateIcon
                        return
                      }
                      if (iconEl.tagName === 'IMG') {
                        iconEl.style.display = 'none'
                        return
                      }
                      iconEl.textContent = stateIcon || (wc.prefixText ?? '')
                    }
                    const labelStyle: React.CSSProperties = {
                      transform: `translate(${labelOffsetX}px, ${labelOffsetY}px)`,
                      fontFamily: node.fontFamily,
                      fontStyle: node.fontStyle === 'italic' ? 'italic' : 'normal',
                      fontSize: labelFontSize,
                      lineHeight: labelLineHeight,
                      textDecoration: labelDecoration === 'none' ? undefined : labelDecoration,
                      paddingTop: labelDecoration === 'overline' ? '0.2em' : undefined,
                      marginTop: labelDecoration === 'overline' ? '-0.2em' : undefined,
                      letterSpacing: `${labelLetterSpacing}px`,
                      WebkitTextStroke: labelStrokeWidth > 0 ? `${labelStrokeWidth}px ${labelStrokeColor}` : undefined,
                      textShadow: labelShadowBlur > 0 || labelShadowOffsetX !== 0 || labelShadowOffsetY !== 0
                        ? `${labelShadowOffsetX}px ${labelShadowOffsetY}px ${labelShadowBlur}px ${baseLabelShadowColor}`
                        : undefined,
                    }
                    const flexDir =
                      iconPos === 'top'
                        ? 'flex-col'
                        : iconPos === 'bottom'
                          ? 'flex-col-reverse'
                          : iconPos === 'right'
                            ? 'flex-row-reverse'
                            : 'flex-row'
                    const runToggleClick = () => {
                      const code = (wc.toggleClickCode ?? '').trim()
                      if (code) {
                        try {
                          const fn = new Function('event', 'data', 'view', code)
                          fn(
                            { type: 'click', kind: 'click', nodeId: node.id, data: node },
                            node,
                            { width: node.width, height: node.height, id: node.id, name: node.name, type: node.type },
                          )
                        } catch (error) {
                          console.warn('[toggle-button] click function failed:', error)
                        }
                      }
                    }
                    return (
                      <button
                        type="button"
                        title={tooltipText}
                        disabled={isDisabled}
                        onClick={() => {
                          if (isDisabled) return
                          runToggleClick()
                          onUpdateNode?.(node.id, { checked: !node.checked })
                        }}
                        onMouseEnter={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          if (hoverBg) el.style.backgroundColor = hoverBg
                          if (hoverBorder) el.style.borderColor = hoverBorder
                          if (hoverBorder) el.style.setProperty('--toggle-border-color', hoverBorder)
                          if (hoverText) el.style.color = hoverText
                          if (hoverIcon) el.style.setProperty('--toggle-icon-color', hoverIcon)
                          const hoverBgImage = stateBgImage(selected ? 'selectHover' : 'hover')
                          el.style.backgroundImage = hoverBgImage ? `url(${hoverBgImage})` : ''
                          applyStateVisuals(el, hoverExtra)
                          applyIconState(el, selected ? 'selectHover' : 'hover')
                        }}
                        onMouseLeave={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          el.style.backgroundColor = baseBg
                          el.style.borderColor = baseBorder
                          el.style.setProperty('--toggle-border-color', baseBorder)
                          el.style.color = baseText
                          el.style.setProperty('--toggle-icon-color', baseIcon)
                          el.style.backgroundImage = baseBgImage ? `url(${baseBgImage})` : ''
                          applyStateVisuals(el, { fontSize: labelFontSize, decoration: labelDecoration, scale: baseScale, shadowColor: baseLabelShadowColor })
                          applyIconState(el, isDisabled ? 'disabled' : selected ? 'select' : 'default')
                        }}
                        onMouseDown={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          el.style.backgroundColor = activeBg
                          el.style.borderColor = activeBorder
                          el.style.setProperty('--toggle-border-color', activeBorder)
                          el.style.color = activeText
                          el.style.setProperty('--toggle-icon-color', activeIcon)
                          const activeBgImage = stateBgImage(selected ? 'selectActive' : 'active')
                          el.style.backgroundImage = activeBgImage ? `url(${activeBgImage})` : ''
                          applyStateVisuals(el, activeExtra)
                          applyIconState(el, selected ? 'selectActive' : 'active')
                        }}
                        onMouseUp={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          el.style.backgroundColor = hoverBg ?? baseBg
                          el.style.borderColor = hoverBorder ?? baseBorder
                          el.style.setProperty('--toggle-border-color', hoverBorder ?? baseBorder)
                          el.style.color = hoverText ?? baseText
                          const hoverBgImage = stateBgImage(selected ? 'selectHover' : 'hover')
                          el.style.backgroundImage = hoverBgImage ? `url(${hoverBgImage})` : ''
                          applyStateVisuals(el, hoverExtra)
                          applyIconState(el, selected ? 'selectHover' : 'hover')
                        }}
                        className={`flex h-full w-full items-center justify-center transition ${flexDir}`}
                        style={{
                          backgroundColor: baseBg,
                          borderColor: hasTogglePatternBorder ? 'transparent' : baseBorder,
                          borderWidth: node.strokeWidth ?? 1.5,
                          borderStyle: hasTogglePatternBorder ? 'solid' : (wc.borderType ?? 'solid'),
                          borderRadius: isCircle ? '9999px' : (node.cornerRadius ?? 6),
                          backgroundImage: baseBgImage ? `url(${baseBgImage})` : undefined,
                          ...({ '--toggle-icon-color': baseIcon, '--toggle-border-color': baseBorder } as CSSProperties),
                          transform: `scale(${baseScale})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                          color: baseText,
                          fontSize: node.fontSize ?? 12,
                          fontWeight: node.fontWeight === 'bold' ? 700 : 400,
                          paddingInline: wc.inputPadding ?? 10,
                          gap: (wc.iconLabelGap ?? 6) + (iconPos === 'top' || iconPos === 'bottom' ? labelVGap : 0),
                          justifyContent:
                            node.textAlign === 'left'
                              ? (iconPos === 'right' ? 'flex-end' : 'flex-start')
                              : node.textAlign === 'right'
                                ? (iconPos === 'right' ? 'flex-start' : 'flex-end')
                                : 'center',
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {iconUrl ? (
                          <img
                            data-toggle-icon="1"
                            src={iconUrl}
                            alt=""
                            draggable={false}
                            style={{
                              width: iconWidth,
                              height: iconHeight,
                              objectFit: 'contain',
                              color: 'var(--toggle-icon-color)',
                              marginLeft: wc.iconOffsetX ?? 0,
                              marginTop: wc.iconOffsetY ?? 0,
                              opacity: isDisabled ? 0.55 : 1,
                            }}
                            className="shrink-0"
                          />
                        ) : iconText ? (
                          <span
                            data-toggle-icon="1"
                            style={{
                              color: 'var(--toggle-icon-color)',
                              fontSize: Math.max(8, Math.min(iconWidth, iconHeight) * 0.82),
                              lineHeight: 1,
                              marginLeft: wc.iconOffsetX ?? 0,
                              marginTop: wc.iconOffsetY ?? 0,
                            }}
                          >
                            {iconText}
                          </span>
                        ) : null}
                        {labelVisible ? (
                          <span data-toggle-label className="truncate" style={labelStyle}>
                            {labelText}
                          </span>
                        ) : null}
                        {hasTogglePatternBorder ? (
                          <svg
                            viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
                            preserveAspectRatio="none"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
                          >
                            {isCircle ? (
                              <ellipse
                                cx={node.width / 2}
                                cy={node.height / 2}
                                rx={Math.max(0, node.width / 2 - (node.strokeWidth ?? 1.5) / 2)}
                                ry={Math.max(0, node.height / 2 - (node.strokeWidth ?? 1.5) / 2)}
                                fill="none"
                                stroke="var(--toggle-border-color)"
                                strokeWidth={node.strokeWidth ?? 1.5}
                                strokeDasharray={toggleBorder.dash?.join(' ')}
                                strokeDashoffset={toggleBorder.dashOffset}
                              />
                            ) : (
                              <rect
                                x={(node.strokeWidth ?? 1.5) / 2}
                                y={(node.strokeWidth ?? 1.5) / 2}
                                width={Math.max(0, node.width - (node.strokeWidth ?? 1.5))}
                                height={Math.max(0, node.height - (node.strokeWidth ?? 1.5))}
                                rx={Math.max(0, node.cornerRadius ?? 6)}
                                ry={Math.max(0, node.cornerRadius ?? 6)}
                                fill="none"
                                stroke="var(--toggle-border-color)"
                                strokeWidth={node.strokeWidth ?? 1.5}
                                strokeDasharray={toggleBorder.dash?.join(' ')}
                                strokeDashoffset={toggleBorder.dashOffset}
                              />
                            )}
                          </svg>
                        ) : null}
                      </button>
                    )
                  })() : node.type === 'slider' ? (
                    <div className="flex h-full w-full flex-col justify-center rounded-md border border-slate-700 bg-slate-900/95 px-2.5">
                      <div className="flex justify-between text-[11px] text-slate-300">
                        <span>{node.text ?? node.name}</span>
                        <span>{node.value}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={node.value}
                        onChange={(e) => onUpdateNode?.(node.id, { value: Number(e.target.value) })}
                        className="w-full accent-sky-500"
                      />
                    </div>
                  ) : node.type === 'button' ? (
                    <ButtonPreview node={node} scale={scale} onUpdateNode={onUpdateNode} />
                  ) : (() => {
                    const wc = node.widgetConfig ?? {}
                    const isDisabled = Boolean(node.disabled)
                    const isCircle = wc.buttonShape === 'circle'
                    const rawIcon = (wc.icon ?? '').trim()
                    const iconUrl = /^(https?:|data:|blob:)/i.test(rawIcon) ? rawIcon : ''
                    const iconText = rawIcon && !iconUrl ? rawIcon : (wc.prefixText ?? '')
                    const iconPos = wc.iconPosition ?? 'left'
                    const flexDir =
                      iconPos === 'top'
                        ? 'flex-col'
                        : iconPos === 'bottom'
                          ? 'flex-col-reverse'
                          : iconPos === 'right'
                            ? 'flex-row-reverse'
                            : 'flex-row'
                    const has3dBevel = !isDisabled && Boolean(node.shadowEnabled)
                    const outerShadow = has3dBevel
                      ? `${node.shadowOffsetX ?? 0}px ${node.shadowOffsetY ?? 4}px ${node.shadowBlur ?? 10}px ${node.shadowColor || 'rgba(2, 6, 23, 0.55)'}`
                      : ''
                    const bevelShadow = has3dBevel
                      ? 'inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 -1.5px 0 rgba(2, 6, 23, 0.45)'
                      : ''
                    const combinedShadow = [bevelShadow, outerShadow].filter(Boolean).join(', ')
                    const baseBg = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : (node.fill || '#0284c7')
                    return (
                      <button
                        type="button"
                        disabled={isDisabled}
                        onClick={() => onUpdateNode?.(node.id, { text: node.text ?? '按钮' })}
                        onMouseEnter={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          if (wc.hoverBgColor) el.style.backgroundColor = wc.hoverBgColor
                          if (wc.hoverBorderColor) el.style.borderColor = wc.hoverBorderColor
                          if (wc.hoverTextColor) el.style.color = wc.hoverTextColor
                        }}
                        onMouseLeave={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          el.style.backgroundColor = node.fill || '#0284c7'
                          el.style.borderColor = node.stroke || '#38bdf8'
                          el.style.color = node.textColor || '#ffffff'
                        }}
                        onMouseDown={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          if (wc.focusBgColor) el.style.backgroundColor = wc.focusBgColor
                          if (wc.focusBorderColor) el.style.borderColor = wc.focusBorderColor
                          if (wc.focusTextColor) el.style.color = wc.focusTextColor
                        }}
                        onMouseUp={(e) => {
                          if (isDisabled) return
                          const el = e.currentTarget
                          if (wc.hoverBgColor) el.style.backgroundColor = wc.hoverBgColor
                          else el.style.backgroundColor = node.fill || '#0284c7'
                        }}
                        className={`flex h-full w-full items-center justify-center transition active:scale-[0.98] ${flexDir}`}
                        style={{
                          backgroundColor: baseBg,
                          backgroundImage: node.imageUrl
                            ? `url(${node.imageUrl})`
                            : has3dBevel
                              ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.03) 48%, rgba(2, 6, 23, 0.08) 52%, rgba(2, 6, 23, 0.26) 100%)'
                              : undefined,
                          backgroundSize: node.imageUrl ? 'cover' : undefined,
                          backgroundPosition: node.imageUrl ? 'center' : undefined,
                          borderColor: isDisabled ? (wc.disabledBorderColor ?? '#334155') : (node.stroke || '#38bdf8'),
                          borderWidth: node.strokeWidth ?? 1.5,
                          borderStyle: wc.borderType ?? 'solid',
                          borderRadius: isCircle ? '9999px' : (node.cornerRadius ?? 6),
                          boxShadow: combinedShadow || undefined,
                          color: isDisabled ? (wc.disabledTextColor ?? '#64748b') : (node.textColor || '#ffffff'),
                          fontSize: node.fontSize ?? 13,
                          fontWeight: node.fontWeight === 'bold' ? 700 : 400,
                          paddingInline: wc.inputPadding ?? 10,
                          gap: wc.iconLabelGap ?? 6,
                          cursor: isDisabled ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {iconUrl ? (
                          <img
                            src={iconUrl}
                            alt=""
                            style={{
                              width: wc.iconSize ?? 14,
                              height: wc.iconSize ?? 14,
                              objectFit: 'contain',
                              opacity: isDisabled ? 0.5 : 1,
                            }}
                            className="shrink-0"
                          />
                        ) : iconText ? (
                          <span style={{ color: isDisabled ? undefined : (wc.iconColor || node.textColor || '#ffffff'), fontSize: wc.iconSize ?? 14 }}>
                            {iconText}
                          </span>
                        ) : null}
                        <span className="truncate">{node.text ?? '按钮'}</span>
                        {wc.showDropdownIcon ? (
                          <span style={{ color: isDisabled ? '#475569' : (wc.dropdownIconColor ?? '#e2e8f0') }}>▾</span>
                        ) : null}
                      </button>
                    )
                  })()}
                </div>
              )
            })}

          {mode === 'preview' && runtimePanels.length > 0
            ? runtimePanels
                .filter((p) => Boolean(p.panelAssetId))
                .map((panel) => {
                  const panelAsset = resourceAssets.find((a) => a.id === panel.panelAssetId)
                  if (!panelAsset) return null
                  const pw = Math.max(80, panel.width || panelAsset.width || 320)
                  const ph = Math.max(60, panel.height || panelAsset.height || 220)
                  let wx = panel.worldX
                  let wy = panel.worldY
                  if (
                    panel.location === 'follow-cursor' &&
                    panel.clientX !== undefined &&
                    panel.clientY !== undefined &&
                    containerRef.current
                  ) {
                    const rect = containerRef.current.getBoundingClientRect()
                    wx =
                      (panel.clientX - rect.left - stageOffsetX) / Math.max(0.01, stageScaleX) +
                      12 / Math.max(0.01, stageScaleX)
                    wy =
                      (panel.clientY - rect.top - stageOffsetY) / Math.max(0.01, stageScaleY) +
                      12 / Math.max(0.01, stageScaleY)
                    if (artboardSize) {
                      wx = Math.max(4, Math.min(Math.max(4, artboardSize.width - pw - 4), wx))
                      wy = Math.max(4, Math.min(Math.max(4, artboardSize.height - ph - 4), wy))
                    }
                  }
                  const left = stageOffsetX + wx * stageScaleX
                  const top = stageOffsetY + wy * stageScaleY
                  const width = Math.max(60, pw * stageScaleX)
                  const height = Math.max(40, ph * stageScaleY)

                  const injected = panel.injectedData ?? {}
                  const seenKeys = new Set<string>()
                  const mergedProps: CustomProperty[] = (panelAsset.dataBindings ?? []).map((b) => {
                    seenKeys.add(b.key)
                    const rawOverride =
                      b.key in injected
                        ? injected[b.key]
                        : b.label && b.label in injected
                          ? injected[b.label]
                          : undefined
                    if (rawOverride === undefined) return b
                    return {
                      ...b,
                      value:
                        b.type === 'number'
                          ? Number(rawOverride) || 0
                          : b.type === 'boolean'
                            ? Boolean(rawOverride)
                            : String(rawOverride ?? ''),
                    }
                  })
                  for (const [k, v] of Object.entries(injected)) {
                    if (seenKeys.has(k) || v === undefined || v === null || typeof v === 'object') continue
                    seenKeys.add(k)
                    mergedProps.push({
                      key: k,
                      label: k,
                      type: typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string',
                      value: typeof v === 'number' || typeof v === 'boolean' ? v : String(v),
                      bindable: true,
                    })
                  }

                  const templatedNodes = panelAsset.nodes2d.map((pn) => {
                    if (typeof pn.text === 'string' && pn.text.includes('{{')) {
                      const replaced = pn.text.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_m, rawKey: string) => {
                        const key = rawKey.trim()
                        if (key in injected && injected[key] !== undefined && injected[key] !== null) {
                          return String(injected[key])
                        }
                        const hitProp = mergedProps.find((mp) => mp.key === key || mp.label === key)
                        return hitProp !== undefined ? String(hitProp.value ?? '') : ''
                      })
                      return replaced !== pn.text ? { ...pn, text: replaced } : pn
                    }
                    return pn
                  })

                  return (
                    <div
                      key={`runtime-panel-${panel.id}`}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        left,
                        top,
                        width,
                        height,
                        pointerEvents: 'auto',
                        zIndex: 40,
                      }}
                      className="group overflow-hidden rounded-lg shadow-2xl"
                    >
                      {templatedNodes.length > 0 ? (
                        <Viewport2D
                          nodes={templatedNodes}
                          selectedId={null}
                          resourceAssets={resourceAssets}
                          artboardSize={{ width: pw, height: ph }}
                          canvas2d={{
                            ...DEFAULT_CANVAS2D_CONFIG,
                            width: pw,
                            height: ph,
                            fullscreenable: true,
                            fullscreenMode: 'fill',
                            zoomable: false,
                            pannable: false,
                            backgroundColor: 'transparent',
                          }}
                          sceneProperties={mergedProps}
                          datasetData={datasetData}
                          theme={theme}
                          mode="preview"
                          onSelect={() => undefined}
                          onNodeEvent={onNodeEvent}
                          embeddedScenes={embeddedScenes}
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col justify-between rounded-lg border border-slate-700 bg-slate-900/95 p-3 text-xs text-slate-200 backdrop-blur">
                          <div className="font-medium text-sky-300">{panel.title || panelAsset.name}</div>
                          <div className="space-y-1 overflow-auto text-[11px] text-slate-300">
                            {Object.entries(injected)
                              .filter(([, v]) => typeof v !== 'object')
                              .slice(0, 6)
                              .map(([k, v]) => (
                                <div key={k} className="flex justify-between gap-2">
                                  <span className="text-slate-400">{k}</span>
                                  <span className="truncate font-mono">{String(v)}</span>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        title="关闭面板"
                        onClick={() => onCloseRuntimePanel?.(panel.id, false)}
                        className="absolute top-1.5 right-1.5 z-50 flex size-5 items-center justify-center rounded-full bg-slate-950/75 text-[11px] leading-none text-slate-300 opacity-0 transition group-hover:opacity-100 hover:bg-rose-500/80 hover:text-white"
                      >
                        ×
                      </button>
                    </div>
                  )
                })
            : null}
        </div>
      ) : null}

      {/* 2D 鹰眼缩略图 (Overview Minimap) */}
      {mode === 'edit' && visibleNodes.length > 0 ? (
        <div className="pointer-events-none absolute bottom-3 left-7 z-20 overflow-hidden rounded-lg border border-slate-700 bg-slate-900/90 p-1 shadow-xl backdrop-blur">
          <div className="mb-0.5 text-[9px] text-slate-400">鹰眼图 (Overview)</div>
          <svg width={132} height={82} viewBox="0 0 1100 700" className="rounded bg-slate-950">
            {visibleNodes
              .filter((n) => n.type !== 'edge2d')
              .map((n) => (
                <rect
                  key={`mini-${n.id}`}
                  x={Math.max(0, n.x)}
                  y={Math.max(0, n.y)}
                  width={Math.max(24, n.width)}
                  height={Math.max(18, n.height)}
                  rx={6}
                  fill={selectedId === n.id || selectedIds.includes(n.id) ? '#38bdf8' : '#334155'}
                  stroke="#64748b"
                  strokeWidth={4}
                />
              ))}
          </svg>
        </div>
      ) : null}

      {/* 底部 2D 对齐、自动布局与缩放 HUD */}
      {mode === 'edit' ? (
        <div className="absolute right-3 bottom-3 z-20 flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-2 py-1 text-[11px] text-slate-300 shadow-lg backdrop-blur">
          <button
            type="button"
            onClick={() => setMarqueeMode((v) => !v)}
            className={`rounded px-1.5 py-0.5 ${marqueeMode ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            {marqueeMode ? '框选中' : '框选'}
          </button>
          <span className="mx-0.5 h-3 w-px bg-slate-700" />
          {onAutoLayout ? (
            <>
              {(
                [
                  ['grid', '网格布局'],
                  ['circle', '环形布局'],
                  ['force', '力导向'],
                ] as const
              ).map(([op, label]) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => onAutoLayout(op)}
                  className="rounded px-1.5 py-0.5 text-emerald-300 hover:bg-slate-800"
                >
                  {label}
                </button>
              ))}
              <span className="mx-1 h-3 w-px bg-slate-700" />
            </>
          ) : null}
          {onAlign ? (
            <>
              {(
                [
                  ['left', '左对齐', 1],
                  ['center', '水平中', 1],
                  ['right', '右对齐', 1],
                  ['top', '顶对齐', 1],
                  ['middle', '垂直中', 1],
                  ['bottom', '底对齐', 1],
                  ['distributeH', '水平均分', 3],
                  ['distributeV', '垂直均分', 3],
                ] as const
              ).map(([op, label, minSel]) => {
                const disabled = selectedIds.length < minSel
                return (
                  <button
                    key={op}
                    type="button"
                    disabled={disabled}
                    title={disabled ? `${label}（请先按 Ctrl 或框选至少 ${minSel} 个节点）` : label}
                    onClick={() => onAlign(op)}
                    className={`rounded px-1.5 py-0.5 ${
                      disabled
                        ? 'cursor-not-allowed text-slate-600'
                        : 'hover:bg-slate-800 hover:text-sky-300'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
              <span className="mx-1 h-3 w-px bg-slate-700" />
            </>
          ) : null}
          <button type="button" onClick={() => setScale((s) => Math.max(0.35, Number((s - 0.1).toFixed(2))))} className="rounded px-1.5 hover:bg-slate-800">-</button>
          <span className="w-10 text-center tabular-nums">{Math.round(scale * 100)}%</span>
          <button type="button" onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.1).toFixed(2))))} className="rounded px-1.5 hover:bg-slate-800">+</button>
          <button
            type="button"
            onClick={() => {
              setScale(1)
              if (mode === 'edit' && iconCanvas && artboardSize) {
                setStagePos({
                  x: Math.round((size.width - artboardSize.width) / 2),
                  y: Math.round((size.height - artboardSize.height) / 2),
                })
              } else {
                setStagePos({ x: 24, y: 24 })
              }
            }}
            className="rounded px-1.5 text-sky-400 hover:bg-slate-800"
          >
            重置
          </button>
        </div>
      ) : null}
    </div>
  )
}
