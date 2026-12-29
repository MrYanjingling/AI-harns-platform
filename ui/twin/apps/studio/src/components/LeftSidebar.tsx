import { createSampleBimBuilding, parseDxfToNodes3D, SAMPLE_FLOORPLAN_DXF } from '@twin-studio/importers'
import {
  Box,
  Building2,
  Circle,
  Copy,
  Cylinder,
  Eye,
  EyeOff,
  Flame,
  Folder,
  Globe,
  Layers,
  Lock,
  Plus,
  Scissors,
  Search,
  Sun,
  Tag,
  Trash2,
  Trees,
  Unlock,
  Waves,
  Waypoints,
} from 'lucide-react'
import { useState } from 'react'

import { ConvertToIconDialog } from '@/components/ConvertToIconDialog'
import { useStudioStore } from '@/store/studio-store'

import type { LightKind, Node2DType, Node3DType } from '@twin-studio/schema'

const PRIMITIVE_ITEMS: { type: Node3DType; label: string; group: string; lightKind?: LightKind }[] = [
  { type: 'box', label: '六面体', group: '基础几何体' },
  { type: 'sphere', label: '球体', group: '基础几何体' },
  { type: 'cylinder', label: '圆柱体', group: '基础几何体' },
  { type: 'cone', label: '圆锥体', group: '基础几何体' },
  { type: 'torus', label: '圆环体', group: '基础几何体' },
  { type: 'capsule', label: '胶囊体', group: '基础几何体' },
  { type: 'plane', label: '平面', group: '基础几何体' },
  { type: 'wall', label: '建筑墙体', group: '建筑与工程' },
  { type: 'geo-wall', label: '几何墙面', group: '建筑与工程' },
  { type: 'window', label: '窗户', group: '建筑与工程' },
  { type: 'door', label: '门', group: '建筑与工程' },
  { type: 'road', label: '公路', group: '建筑与工程' },
  { type: 'fence', label: '电子围栏', group: '建筑与工程' },
  { type: 'floor', label: '建筑地板', group: '建筑与工程' },
  { type: 'pipe', label: '3D 管道', group: '建筑与工程' },
  { type: 'billboard', label: '3D 信息牌', group: '建筑与工程' },
  { type: 'clipbox', label: '3D 裁切体', group: '建筑与工程' },
  { type: 'csg-mesh', label: '3D 布尔体', group: '建筑与工程' },
  { type: 'group', label: '空组合节点', group: '建筑与工程' },
  { type: 'water', label: '动态水面', group: '视觉特效与媒体' },
  { type: 'particle', label: '火焰/粒子', group: '视觉特效与媒体' },
  { type: 'vegetation', label: '程序化树林', group: '视觉特效与媒体' },
  { type: 'video-panel', label: '视频融合面板', group: '视觉特效与媒体' },
  { type: 'webview3d', label: 'WebView3D 网页', group: '视觉特效与媒体' },
  { type: 'text3d', label: '立体 3D 文字', group: '视觉特效与媒体' },
  { type: 'splat', label: '3D 高斯泼溅', group: '视觉特效与媒体' },
  { type: 'heatmap3d', label: '3D 空间热力图', group: '孪生分析与阵列' },
  { type: 'chart3d', label: '3D 立体图表', group: '孪生分析与阵列' },
  { type: 'cloner', label: '3D 克隆阵列', group: '孪生分析与阵列' },
  { type: 'trail-path', label: '3D 轨迹流光', group: '孪生分析与阵列' },
  { type: 'lod-node', label: 'LOD 多细节节点', group: '孪生分析与阵列' },
  { type: 'lightning', label: '闪电特效', group: '特种视觉特效' },
  { type: 'dissolve', label: '消融特效', group: '特种视觉特效' },
  { type: 'flag', label: '旗帜飘动', group: '特种视觉特效' },
  { type: 'floating', label: '水面漂浮', group: '特种视觉特效' },
  { type: 'cloud', label: '体积云', group: '特种视觉特效' },
  { type: 'gis-geojson', label: 'GeoJSON 建筑', group: 'GIS 地理空间' },
  { type: 'gis-3dtiles', label: '3D Tiles 倾斜摄影', group: 'GIS 地理空间' },
  { type: 'gis-flyline', label: 'GIS 3D 飞线', group: 'GIS 地理空间' },
  { type: 'gis-flood', label: 'GIS 淹没水面', group: 'GIS 地理空间' },
  { type: 'gis-earth', label: 'GIS 地球仪', group: 'GIS 地理空间' },
  { type: 'light', label: '平行光', group: '灯光', lightKind: 'directional' },
  { type: 'light', label: '点光源', group: '灯光', lightKind: 'point' },
  { type: 'light', label: '聚光灯', group: '灯光', lightKind: 'spot' },
  { type: 'light', label: '半球环境光', group: '灯光', lightKind: 'hemisphere' },
]

const WIDGETS_2D: { group: string; items: { type: Node2DType; label: string }[] }[] = [
  {
    group: '基础矢量与管道',
    items: [
      { type: 'rect', label: '矩形/设备' },
      { type: 'circle', label: '圆形' },
      { type: 'ellipse', label: '椭圆' },
      { type: 'polygon', label: '多边形' },
      { type: 'star', label: '星形' },
      { type: 'pipe2d', label: '管线' },
      { type: 'text', label: '文本标签' },
      { type: 'image', label: '图片' },
    ],
  },
  {
    group: '工业仪表与进度',
    items: [
      { type: 'gauge', label: '仪表盘' },
      { type: 'progress', label: '进度条' },
      { type: 'liquid', label: '水波图' },
    ],
  },
  {
    group: '数据图表 (ECharts)',
    items: [
      { type: 'chart-line', label: '折线图' },
      { type: 'chart-bar', label: '柱状图' },
      { type: 'chart-pie', label: '饼图' },
      { type: 'chart-rose', label: '南丁格尔玫瑰' },
      { type: 'chart-radar', label: '雷达图' },
      { type: 'table', label: '数据表格' },
    ],
  },
  {
    group: '交互控件与容器',
    items: [
      { type: 'panel', label: '面板容器' },
      { type: 'switch', label: '开关按钮' },
      { type: 'button', label: '动作按钮' },
      { type: 'input', label: '输入框' },
      { type: 'select', label: '下拉选择框' },
      { type: 'date-picker', label: '日期选择器' },
      { type: 'color-picker', label: '颜色选择器' },
      { type: 'slider', label: '滑块控件' },
    ],
  },
]

const INDUSTRIAL_SYMBOLS: { id: NonNullable<import('@twin-studio/schema').Node2D['symbolId']>; label: string }[] = [
  { id: 'pump', label: '循环水泵' },
  { id: 'valve', label: '电动阀门' },
  { id: 'fan', label: '排烟风机' },
  { id: 'motor', label: '变频电机' },
  { id: 'tank', label: '储液罐' },
  { id: 'transformer', label: '干式变压器' },
  { id: 'sensor', label: '环境传感器' },
]

export function LeftSidebar() {
  const [tab, setTab] = useState<'tree' | 'layers' | 'palette'>('tree')
  const [query, setQuery] = useState('')
  const [newLayerName, setNewLayerName] = useState('')
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null)
  const [convertToIconOpen, setConvertToIconOpen] = useState(false)

  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const copiedStyle = useStudioStore((s) => s.copiedStyle)
  const setSelectedId = useStudioStore((s) => s.setSelectedId)
  const groupSelected = useStudioStore((s) => s.groupSelected)
  const ungroupSelected = useStudioStore((s) => s.ungroupSelected)
  const addLayer = useStudioStore((s) => s.addLayer)
  const updateLayer = useStudioStore((s) => s.updateLayer)
  const deleteLayer = useStudioStore((s) => s.deleteLayer)
  const addCustomSymbolInstance = useStudioStore((s) => s.addCustomSymbolInstance)
  const connectSelected2D = useStudioStore((s) => s.connectSelected2D)
  const reorderNode2D = useStudioStore((s) => s.reorderNode2D)
  const copyStyle = useStudioStore((s) => s.copyStyle)
  const pasteStyle = useStudioStore((s) => s.pasteStyle)
  const beginPlace3D = useStudioStore((s) => s.beginPlace3D)
  const placement3D = useStudioStore((s) => s.placement3D)
  const addNodes3D = useStudioStore((s) => s.addNodes3D)
  const updateNode3D = useStudioStore((s) => s.updateNode3D)
  const duplicateNode3D = useStudioStore((s) => s.duplicateNode3D)
  const deleteNode3D = useStudioStore((s) => s.deleteNode3D)
  const addNode2D = useStudioStore((s) => s.addNode2D)
  const deleteNode2D = useStudioStore((s) => s.deleteNode2D)
  const applyBoolean2D = useStudioStore((s) => s.applyBoolean2D)

  const filtered3d = doc.nodes3d.filter((n) =>
    n.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const filtered2d = doc.nodes2d.filter((n) =>
    n.name.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900/95 text-xs">
      <div className="grid grid-cols-3 border-b border-slate-800">
        <button
          type="button"
          onClick={() => setTab('tree')}
          className={`flex items-center justify-center gap-1 py-2.5 font-medium ${
            tab === 'tree'
              ? 'border-b-2 border-sky-500 text-sky-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="size-3.5" /> 树({doc.mode === '3d' ? doc.nodes3d.length : doc.nodes2d.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('layers')}
          className={`flex items-center justify-center gap-1 py-2.5 font-medium ${
            tab === 'layers'
              ? 'border-b-2 border-sky-500 text-sky-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Folder className="size-3.5" /> 图层
        </button>
        <button
          type="button"
          onClick={() => setTab('palette')}
          className={`flex items-center justify-center gap-1 py-2.5 font-medium ${
            tab === 'palette'
              ? 'border-b-2 border-sky-500 text-sky-400'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Plus className="size-3.5" /> 组件库
        </button>
      </div>

      {tab === 'layers' ? (
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2.5">
          <div className="text-[11px] text-slate-400">业务图层管理（整层显隐 / 锁定）</div>
          <div className="flex gap-1">
            <input
              value={newLayerName}
              onChange={(e) => setNewLayerName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newLayerName.trim()) {
                  addLayer(newLayerName)
                  setNewLayerName('')
                }
              }}
              placeholder="新建图层名称…"
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
            />
            <button
              type="button"
              onClick={() => {
                addLayer(newLayerName)
                setNewLayerName('')
              }}
              className="rounded bg-sky-600 px-2 py-1 text-white hover:bg-sky-500"
            >
              添加
            </button>
          </div>
          <ul className="space-y-1">
            {(
              doc.layers ?? [
                { id: 'layer-default', name: '默认业务层', visible: true, locked: false, color: '#38bdf8' },
              ]
            ).map((layer) => (
              <li
                key={layer.id}
                className="flex items-center justify-between gap-1 rounded border border-slate-800 bg-slate-950/70 px-2 py-1.5"
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} />
                  <span className="truncate text-slate-200">{layer.name}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
                    className="rounded p-0.5 text-slate-400 hover:text-white"
                  >
                    {layer.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5 text-slate-600" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateLayer(layer.id, { locked: !layer.locked })}
                    className="rounded p-0.5 text-slate-400 hover:text-white"
                  >
                    {layer.locked ? <Lock className="size-3.5 text-amber-400" /> : <Unlock className="size-3.5" />}
                  </button>
                  {doc.layers && doc.layers.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => deleteLayer(layer.id)}
                      className="rounded p-0.5 text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : tab === 'tree' ? (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="space-y-1.5 border-b border-slate-800 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索节点… (Shift 点击可多选)"
                className="w-full rounded border border-slate-700 bg-slate-950 py-1 pr-2 pl-7 text-xs text-slate-200 outline-none focus:border-sky-500"
              />
            </div>
            {selectedIds.length >= 2 ||
            (selectedId &&
              ((doc.mode === '3d' && doc.nodes3d.some((n) => n.id === selectedId && n.type === 'group')) ||
                (doc.mode === '2d' && doc.nodes2d.some((n) => n.id === selectedId)))) ? (
              <div className="flex flex-wrap gap-1">
                {selectedIds.length >= 2 ? (
                  <button
                    type="button"
                    onClick={groupSelected}
                    className="rounded bg-sky-600/80 px-2 py-0.5 text-[11px] text-white hover:bg-sky-500"
                  >
                    组合 ({selectedIds.length})
                  </button>
                ) : null}
                {selectedId &&
                ((doc.mode === '3d' && doc.nodes3d.some((n) => n.id === selectedId && n.type === 'group')) ||
                  (doc.mode === '2d' && doc.nodes2d.some((n) => n.id === selectedId && n.type === 'group2d'))) ? (
                  <button
                    type="button"
                    onClick={ungroupSelected}
                    className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:border-sky-500"
                  >
                    解组
                  </button>
                ) : null}
                {doc.mode === '2d' && (selectedId || selectedIds.length > 0) ? (
                  <button
                    type="button"
                    onClick={() => setConvertToIconOpen(true)}
                    className="rounded bg-emerald-600/80 px-2 py-0.5 text-[11px] text-white hover:bg-emerald-500"
                  >
                    转为图标 (Symbol)
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <ul className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
            {doc.mode === '3d'
              ? filtered3d.map((node) => {
                  const active = selectedId === node.id || selectedIds.includes(node.id)
                  return (
                    <li
                      key={node.id}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        setSelectedId(node.id)
                        setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: node.id })
                      }}
                      className={`group flex items-center gap-1 rounded px-2 py-1.5 ${
                        active ? 'bg-sky-500/20 text-sky-300' : 'text-slate-300 hover:bg-slate-800/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => setSelectedId(node.id, e.shiftKey)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                      >
                        {node.type === 'light' ? (
                          <Sun className="size-3.5 shrink-0 text-amber-400" />
                        ) : node.type === 'billboard' ? (
                          <Tag className="size-3.5 shrink-0 text-emerald-400" />
                        ) : node.type === 'pipe' ? (
                          <Waypoints className="size-3.5 shrink-0 text-cyan-400" />
                        ) : node.type === 'water' || node.type === 'gis-flood' ? (
                          <Waves className="size-3.5 shrink-0 text-sky-400" />
                        ) : node.type === 'particle' ? (
                          <Flame className="size-3.5 shrink-0 text-orange-400" />
                        ) : node.type === 'vegetation' ? (
                          <Trees className="size-3.5 shrink-0 text-emerald-400" />
                        ) : node.type.startsWith('gis-') ? (
                          <Globe className="size-3.5 shrink-0 text-indigo-400" />
                        ) : node.type === 'bim-storey' ? (
                          <Building2 className="size-3.5 shrink-0 text-blue-400" />
                        ) : node.type === 'clipbox' ? (
                          <Scissors className="size-3.5 shrink-0 text-amber-400" />
                        ) : node.type === 'group' ? (
                          <Folder className="size-3.5 shrink-0 text-slate-400" />
                        ) : (
                          <Box className="size-3.5 shrink-0 text-sky-400" />
                        )}
                        <span className="truncate">{node.name}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateNode3D(node.id, { visible: !node.visible })}
                        className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                      >
                        {node.visible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateNode3D(node.id, { locked: !node.locked })}
                        className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                      >
                        {node.locked ? <Lock className="size-3 text-amber-400" /> : <Unlock className="size-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateNode3D(node.id)}
                        className="hidden rounded p-0.5 text-slate-500 hover:text-slate-200 group-hover:block"
                      >
                        <Copy className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNode3D(node.id)}
                        className="hidden rounded p-0.5 text-slate-500 hover:text-red-400 group-hover:block"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  )
                })
              : filtered2d.map((node) => (
                  <li
                    key={node.id}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      setSelectedId(node.id)
                      setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: node.id })
                    }}
                    className={`group flex items-center justify-between rounded px-2 py-1.5 ${
                      selectedId === node.id || selectedIds.includes(node.id)
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => setSelectedId(node.id, e.shiftKey)}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    >
                      <Circle className="size-3 shrink-0 text-sky-400" />
                      <span className="truncate">{node.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNode2D(node.id)}
                      className="hidden rounded p-0.5 text-slate-500 hover:text-red-400 group-hover:block"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </li>
                ))}
          </ul>
        </div>
      ) : (
        <div className="flex-1 space-y-4 overflow-y-auto p-3">
          {doc.mode === '3d' ? (
            <>
              <section className="space-y-1.5 rounded-lg border border-sky-500/30 bg-sky-950/20 p-2.5">
                <h3 className="text-[11px] font-semibold text-sky-300">CAD / BIM 一键演示转换</h3>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    onClick={() => addNodes3D(parseDxfToNodes3D(SAMPLE_FLOORPLAN_DXF))}
                    className="rounded bg-sky-600/80 px-2 py-1.5 text-left text-white hover:bg-sky-500"
                  >
                    + 演示 CAD (.dxf) 转 3D 建筑
                  </button>
                  <button
                    type="button"
                    onClick={() => addNodes3D(createSampleBimBuilding())}
                    className="rounded bg-indigo-600/80 px-2 py-1.5 text-left text-white hover:bg-indigo-500"
                  >
                    + 演示 BIM (.ifc) 4 层建筑
                  </button>
                </div>
              </section>

              {['基础几何体', '建筑与工程', '孪生分析与阵列', '视觉特效与媒体', '特种视觉特效', 'GIS 地理空间', '灯光'].map((group) => (
                <section key={group}>
                  <h3 className="mb-2 text-[11px] font-medium text-slate-400">{group}</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PRIMITIVE_ITEMS.filter((i) => i.group === group).map((item) => (
                      <button
                        key={`${item.type}-${item.lightKind ?? ''}`}
                        type="button"
                        onClick={() => beginPlace3D({ kind: 'primitive', type: item.type, lightKind: item.lightKind })}
                        className={`flex items-center gap-1.5 rounded border px-2 py-1.5 text-left transition hover:border-sky-500/60 hover:bg-slate-800 ${
                          placement3D?.kind === 'primitive' &&
                          placement3D.type === item.type &&
                          (placement3D.lightKind ?? '') === (item.lightKind ?? '')
                            ? 'border-sky-500 bg-sky-500/20 text-sky-200'
                            : 'border-slate-800 bg-slate-950/70 text-slate-200'
                        }`}
                      >
                        {item.type === 'cylinder' ? (
                          <Cylinder className="size-3.5 shrink-0 text-sky-400" />
                        ) : item.type === 'light' ? (
                          <Sun className="size-3.5 shrink-0 text-amber-400" />
                        ) : (
                          <Box className="size-3.5 shrink-0 text-sky-400" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </>
          ) : (
            <>
              {WIDGETS_2D.map((section) => (
                <section key={section.group}>
                  <h3 className="mb-2 text-[11px] font-medium text-slate-400">{section.group}</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {section.items.map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => addNode2D(item.type)}
                        className="rounded border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-left text-slate-200 hover:border-sky-500"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
              {(doc.customSymbols ?? []).length > 0 ? (
                <section className="border-t border-slate-800 pt-3">
                  <h3 className="mb-2 text-[11px] font-medium text-emerald-400">自定义图标库 (Custom Symbols)</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(doc.customSymbols ?? []).map((sym) => (
                      <button
                        key={sym.id}
                        type="button"
                        onClick={() => addCustomSymbolInstance(sym.id)}
                        className="truncate rounded border border-emerald-500/40 bg-emerald-950/20 px-2 py-1.5 text-left text-emerald-200 hover:border-emerald-400"
                      >
                        {sym.name}
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}
              <section className="border-t border-slate-800 pt-3">
                <h3 className="mb-2 text-[11px] font-medium text-sky-400">工业矢量图标库 (Symbol)</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {INDUSTRIAL_SYMBOLS.map((sym) => (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => addNode2D('symbol', sym.id)}
                      className="rounded border border-slate-800 bg-slate-950/70 px-2 py-1.5 text-left text-slate-200 hover:border-sky-500"
                    >
                      {sym.label}
                    </button>
                  ))}
                </div>
              </section>
              <section className="border-t border-slate-800 pt-3">
                <h3 className="mb-2 text-[11px] font-medium text-sky-400">拓扑连线 (Edge)</h3>
                <button
                  type="button"
                  onClick={connectSelected2D}
                  className="w-full rounded border border-sky-500/50 bg-sky-500/15 px-2 py-1.5 text-left text-sky-300 hover:bg-sky-500/25"
                >
                  + 连接选中 2 个节点（带箭头折线）
                </button>
              </section>
              <section className="border-t border-slate-800 pt-3">
                <h3 className="mb-2 text-[11px] font-medium text-slate-400">2D 矢量布尔运算（取最近 2 个图形）</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['union', '并集'],
                      ['difference', '差集'],
                      ['intersection', '交集'],
                      ['xor', '异或'],
                    ] as const
                  ).map(([op, label]) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => applyBoolean2D(op)}
                      className="rounded border border-slate-700 bg-slate-800 px-2 py-1.5 text-slate-200 hover:border-sky-500"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* 右键上下文菜单 (ContextMenu) */}
      {ctxMenu ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setCtxMenu(null)} onContextMenu={(e) => { e.preventDefault(); setCtxMenu(null) }} />
          <div
            style={{ left: ctxMenu.x, top: ctxMenu.y }}
            className="fixed z-50 w-40 rounded-lg border border-slate-700 bg-slate-900 py-1 text-xs text-slate-200 shadow-2xl"
          >
            {doc.mode === '3d' ? (
              <button
                type="button"
                onClick={() => { duplicateNode3D(ctxMenu.nodeId); setCtxMenu(null) }}
                className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
              >
                复制节点
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => { reorderNode2D(ctxMenu.nodeId, 'front'); setCtxMenu(null) }}
                  className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                >
                  置于顶层
                </button>
                <button
                  type="button"
                  onClick={() => { reorderNode2D(ctxMenu.nodeId, 'back'); setCtxMenu(null) }}
                  className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
                >
                  置于底层
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => { copyStyle(ctxMenu.nodeId); setCtxMenu(null) }}
              className="block w-full px-3 py-1.5 text-left hover:bg-slate-800"
            >
              复制样式
            </button>
            <button
              type="button"
              disabled={!copiedStyle}
              onClick={() => { pasteStyle(ctxMenu.nodeId); setCtxMenu(null) }}
              className="block w-full px-3 py-1.5 text-left hover:bg-slate-800 disabled:opacity-40"
            >
              粘贴样式
            </button>
            <div className="my-1 border-t border-slate-800" />
            <button
              type="button"
              onClick={() => {
                if (doc.mode === '3d') deleteNode3D(ctxMenu.nodeId)
                else deleteNode2D(ctxMenu.nodeId)
                setCtxMenu(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-red-400 hover:bg-slate-800"
            >
              删除节点
            </button>
          </div>
        </>
      ) : null}
      <ConvertToIconDialog open={convertToIconOpen} onClose={() => setConvertToIconOpen(false)} />
    </aside>
  )
}
