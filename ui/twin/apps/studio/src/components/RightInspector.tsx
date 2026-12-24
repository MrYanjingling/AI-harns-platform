import { NumberInput } from '@/components/NumberInput'
import { Bookmark, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { useState } from 'react'

import { AssetBindingsInspector } from '@/components/AssetBindingsInspector'
import { ChartDataBindingPanel } from '@/components/ChartDataBindingPanel'
import { Canvas2DInspector } from '@/components/Canvas2DInspector'
import { ComponentStyleInspector } from '@/components/ComponentStyleInspector'
import { Node2DAnimationPanel } from '@/components/Node2DAnimationPanel'
import { Node2DInteractivePanel } from '@/components/Node2DInteractivePanel'
import { CustomPropertiesPanel, NodeAnimationsPanel, NodeEventsPanel } from '@/components/NodeMetaPanels'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import { supportsNodeDataBinding, type Vec3 } from '@twin-studio/schema'

function Vec3Input({
  label,
  value,
  step = 0.1,
  onChange,
}: {
  label: string
  value: Vec3
  step?: number
  onChange: (next: Vec3) => void
}) {
  const axes = ['X', 'Y', 'Z'] as const
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="grid grid-cols-3 gap-1.5">
        {axes.map((axis, idx) => (
          <label
            key={axis}
            className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1"
          >
            <span className="text-[10px] font-semibold text-slate-500">{axis}</span>
            <NumberInput
              step={step}
              value={Number((value[idx] ?? 0).toFixed(2))}
              onChange={(e) => {
                const n = Number(e.target.value)
                if (Number.isNaN(n)) return
                const next: Vec3 = [value[0], value[1], value[2]]
                next[idx] = n
                onChange(next)
              }}
              className="w-full bg-transparent text-xs text-slate-100 outline-none"
            />
          </label>
        ))}
      </div>
    </div>
  )
}

export function RightInspector({
  onGetLiveCamera,
  onClose,
  onDragHeaderMouseDown,
  embedded = false,
}: {
  onGetLiveCamera?: () => { position: Vec3; target: Vec3 } | null
  onClose?: () => void
  onDragHeaderMouseDown?: (e: React.MouseEvent) => void
  embedded?: boolean
}) {
  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const updateNode3D = useStudioStore((s) => s.updateNode3D)
  const updateNodeTransform = useStudioStore((s) => s.updateNodeTransform)
  const updateNodeMaterial = useStudioStore((s) => s.updateNodeMaterial)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)
  const updateEnvironment3D = useStudioStore((s) => s.updateEnvironment3D)
  const updateCanvas2D = useStudioStore((s) => s.updateCanvas2D)
  const updateCamera3D = useStudioStore((s) => s.updateCamera3D)
  const flyToBookmark = useStudioStore((s) => s.flyToBookmark)
  const addBookmark = useStudioStore((s) => s.addBookmark)
  const deleteBookmark = useStudioStore((s) => s.deleteBookmark)
  const addRoamPoint = useStudioStore((s) => s.addRoamPoint)
  const clearRoamPath = useStudioStore((s) => s.clearRoamPath)
  const setNodeMaterialOpen = useStudioStore((s) => s.setNodeMaterialOpen)

  const [tab, setTab] = useState<'style' | 'data' | 'events' | 'anim'>('style')
  const [canvas2dTab, setCanvas2dTab] = useState<'prop' | 'events'>('prop')

  const node3d = doc.mode === '3d' ? doc.nodes3d.find((n) => n.id === selectedId) : undefined
  const node2d = doc.mode === '2d' ? doc.nodes2d.find((n) => n.id === selectedId) : undefined
  const editingAssetId = useResourceStore((s) => s.editingAssetId)
  const editingAsset = useResourceStore((s) =>
    s.editingAssetId ? s.assets.find((a) => a.id === s.editingAssetId) : undefined,
  )
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const linkedResourceAsset = useResourceStore((s) =>
    node2d?.type === 'resource-instance' && node2d.resourceAssetId
      ? s.assets.find((a) => a.id === node2d.resourceAssetId)
      : undefined,
  )
  const linkedResourceAsset3d = useResourceStore((s) =>
    node3d?.resourceAssetId ? s.assets.find((a) => a.id === node3d.resourceAssetId) : undefined,
  )
  const handleCreateEditingAssetProp = editingAsset
    ? (prop: NonNullable<typeof editingAsset.dataBindings>[number]) => {
        if (editingAsset.dataBindings.some((p) => p.key === prop.key)) return
        updateAsset(editingAsset.id, { dataBindings: [...editingAsset.dataBindings, prop] })
      }
    : undefined
  const activeNode = node3d ?? node2d
  const hasDataBinding = activeNode
    ? supportsNodeDataBinding(activeNode) ||
      Boolean(linkedResourceAsset?.dataBindings.length) ||
      Boolean(linkedResourceAsset3d?.dataBindings.length)
    : false
  const inspectorTabs = hasDataBinding
    ? ([
        ['style', '属性'],
        ['events', '交互'],
        ['data', '数据'],
        ['anim', '动画'],
      ] as const)
    : ([
        ['style', '属性'],
        ['events', '交互'],
        ['anim', '动画'],
      ] as const)
  const effectiveTab = inspectorTabs.some(([k]) => k === tab) ? tab : 'style'
  const env = doc.environment3d

  return (
    <aside data-twin-right-inspector className="flex h-full w-full flex-col overflow-hidden bg-slate-900/95 text-xs">
      {!embedded ? (
        <div
          onMouseDown={onDragHeaderMouseDown}
          className={`flex items-center justify-between gap-1.5 border-b border-slate-800 bg-slate-950/80 px-3 py-2 font-medium text-slate-200 select-none ${
            onDragHeaderMouseDown ? 'cursor-move' : ''
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <SlidersHorizontal className="size-3.5 shrink-0 text-sky-400" />
            <span className="truncate">
              {node3d
                ? `属性配置 · ${node3d.name}`
                : node2d
                  ? `属性配置 · ${node2d.name}`
                  : doc.mode === '2d'
                    ? '属性配置 · 画布'
                    : '属性配置 · 环境渲染'}
            </span>
          </span>
          {onClose ? (
            <button
              type="button"
              title="关闭属性配置"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onClose}
              className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      {activeNode ? (
        <div className={`grid border-b border-slate-800 ${hasDataBinding ? 'grid-cols-4' : 'grid-cols-3'}`}>
          {inspectorTabs.map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`py-2 text-[11px] font-medium ${
                effectiveTab === k
                  ? 'border-b-2 border-sky-500 text-sky-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : doc.mode === '2d' ? (
        <div className="grid grid-cols-2 border-b border-slate-800">
          {(
            [
              ['prop', '属性'],
              ['events', '事件'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setCanvas2dTab(k)}
              className={`py-2 text-[11px] font-medium ${
                canvas2dTab === k
                  ? 'border-b-2 border-sky-500 text-sky-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {node2d ? (
          effectiveTab === 'data' ? (
            !editingAssetId && node2d.type === 'resource-instance' ? (
              <AssetBindingsInspector
                key={`data-asset-${node2d.id}`}
                assetName={linkedResourceAsset?.name ?? node2d.name}
                assetKindLabel={linkedResourceAsset?.kind === 'panel' ? '面板' : '图标'}
                assetDefinitions={linkedResourceAsset?.dataBindings}
                instanceProperties={node2d.customProperties ?? []}
                bindings={node2d.bindings ?? []}
                onChangeProperties={(customProperties) => updateNode2D(node2d.id, { customProperties })}
                onChangeBindings={(bindings) => updateNode2D(node2d.id, { bindings })}
              />
            ) : (
              <ChartDataBindingPanel
                key={`data-${node2d.id}`}
                node={node2d}
                availableIconProps={editingAsset?.dataBindings ?? []}
                onCreateIconProp={handleCreateEditingAssetProp}
                onChange={(patch) => updateNode2D(node2d.id, patch)}
              />
            )
          ) : effectiveTab === 'events' ? (
            <Node2DInteractivePanel
              key={`events-${node2d.id}`}
              node={node2d}
              nodes2d={doc.nodes2d}
              onChange={(interactiveActions) => updateNode2D(node2d.id, { interactiveActions })}
              onHandlersChange={(eventHandlers) => updateNode2D(node2d.id, { eventHandlers })}
              onPatchNode={(patch) => updateNode2D(node2d.id, patch)}
            />
          ) : effectiveTab === 'anim' ? (
            <Node2DAnimationPanel
              key={`anim-${node2d.id}`}
              nodeId={node2d.id}
              animations={node2d.animations ?? []}
              inheritedAnimations={linkedResourceAsset?.animBindings}
              nodes2d={doc.nodes2d}
              customProperties={node2d.customProperties ?? []}
              onChange={(animations) => updateNode2D(node2d.id, { animations })}
            />
          ) : (
            <>
              {node2d.type === 'resource-instance' && linkedResourceAsset && linkedResourceAsset.states.length > 0 ? (
                <section className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-sky-400">
                    <span>资源实例状态</span>
                    <span className="text-[10px] font-normal text-slate-400">
                      {linkedResourceAsset.kind === 'panel' ? '面板' : '图标'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {linkedResourceAsset.states.map((st) => {
                      const val = st.value ?? st.id
                      const active = (node2d.state ?? '') === val
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => updateNode2D(node2d.id, { state: val })}
                          className={`rounded px-2 py-1 text-[11px] transition ${
                            active
                              ? 'bg-sky-600 font-medium text-white'
                              : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-500'
                          }`}
                        >
                          {st.name}
                        </button>
                      )
                    })}
                  </div>
                </section>
              ) : null}
              {!editingAssetId &&
              node2d.type === 'resource-instance' &&
              ((linkedResourceAsset?.dataBindings.length ?? 0) > 0 || (node2d.customProperties?.length ?? 0) > 0) ? (
                <AssetBindingsInspector
                  assetName={linkedResourceAsset?.name ?? node2d.name}
                  assetKindLabel={linkedResourceAsset?.kind === 'panel' ? '面板' : '图标'}
                  assetDefinitions={linkedResourceAsset?.dataBindings}
                  instanceProperties={node2d.customProperties ?? []}
                  bindings={node2d.bindings ?? []}
                  onChangeProperties={(customProperties) => updateNode2D(node2d.id, { customProperties })}
                  onChangeBindings={(bindings) => updateNode2D(node2d.id, { bindings })}
                />
              ) : null}
              <ComponentStyleInspector
                node={node2d}
                layers={doc.layers ?? []}
                sceneNodes={doc.nodes2d}
                hasDataBinding={hasDataBinding}
                availableIconProps={editingAsset?.dataBindings ?? []}
                onCreateIconProp={handleCreateEditingAssetProp}
                onChange={(patch) => updateNode2D(node2d.id, patch)}
                onEnableDataBinding={() =>
                  updateNode2D(node2d.id, {
                    customProperties: [
                      ...(node2d.customProperties ?? []),
                      { key: 'value', label: '绑定值', type: 'number', value: 0, bindable: true },
                    ],
                  })
                }
              />
            </>
          )
        ) : node3d ? (
          effectiveTab === 'data' ? (
            editingAssetId ? (
              <CustomPropertiesPanel
                properties={node3d.customProperties ?? []}
                onChange={(customProperties) => updateNode3D(node3d.id, { customProperties })}
              />
            ) : (
              <AssetBindingsInspector
                assetName={linkedResourceAsset3d?.name ?? node3d.name}
                assetKindLabel="3D 模型"
                assetDefinitions={linkedResourceAsset3d?.dataBindings}
                instanceProperties={node3d.customProperties ?? []}
                bindings={node3d.bindings ?? []}
                onChangeProperties={(customProperties) => updateNode3D(node3d.id, { customProperties })}
                onChangeBindings={(bindings) => updateNode3D(node3d.id, { bindings })}
              />
            )
          ) : effectiveTab === 'events' ? (
            <NodeEventsPanel
              mode="3d"
              events={node3d.events ?? []}
              handlers={node3d.eventHandlers ?? {}}
              targetOptions={doc.nodes3d.map((n) => ({ id: n.id, name: n.name }))}
              layers={doc.layers ?? []}
              bookmarks={doc.cameraBookmarks}
              nodeAnimations={node3d.animations ?? []}
              onChange={(events) => updateNode3D(node3d.id, { events })}
              onHandlersChange={(eventHandlers) => updateNode3D(node3d.id, { eventHandlers })}
            />
          ) : effectiveTab === 'anim' ? (
            <NodeAnimationsPanel
              mode="3d"
              animations={node3d.animations ?? []}
              customProperties={node3d.customProperties ?? []}
              onChange={(animations) => updateNode3D(node3d.id, { animations })}
              onPreviewExplode={(factor) => updateEnvironment3D({ explodeFactor: factor })}
            />
          ) : (
            <>
              <section className="space-y-2">
              <div className="text-[11px] font-medium text-slate-400">基础信息</div>
              <input
                value={node3d.name}
                onChange={(e) => updateNode3D(node3d.id, { name: e.target.value })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100 outline-none focus:border-sky-500"
              />
              <div className="flex items-center gap-3 text-[11px] text-slate-300">
                <label className="flex items-center gap-1">
                  <input type="checkbox" checked={node3d.castShadow} onChange={(e) => updateNode3D(node3d.id, { castShadow: e.target.checked })} />
                  投射阴影
                </label>
                <label className="flex items-center gap-1">
                  <input type="checkbox" checked={node3d.receiveShadow} onChange={(e) => updateNode3D(node3d.id, { receiveShadow: e.target.checked })} />
                  接收阴影
                </label>
              </div>
              <div className="space-y-1 pt-1">
                <div className="text-[10px] text-slate-400">所属业务图层</div>
                <select
                  value={node3d.layerId && (doc.layers ?? []).some((l) => l.id === node3d.layerId) ? node3d.layerId : (doc.layers?.[0]?.id ?? 'layer-default')}
                  onChange={(e) => updateNode3D(node3d.id, { layerId: e.target.value || undefined })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  {(doc.layers && doc.layers.length > 0 ? doc.layers : [{ id: 'layer-default', name: '默认业务层', visible: true, locked: false, color: '#38bdf8' }]).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section className="space-y-2 border-t border-slate-800 pt-3">
              <div className="text-[11px] font-medium text-slate-400">空间变换 (Transform)</div>
              <Vec3Input label="位置 (m)" value={node3d.transform.position} onChange={(position) => updateNodeTransform(node3d.id, { ...node3d.transform, position })} />
              <Vec3Input label="旋转 (rad)" value={node3d.transform.rotation} step={0.05} onChange={(rotation) => updateNodeTransform(node3d.id, { ...node3d.transform, rotation })} />
              <Vec3Input label="缩放" value={node3d.transform.scale} onChange={(scale) => updateNodeTransform(node3d.id, { ...node3d.transform, scale })} />
            </section>

            {node3d.bim ? (
              <section className="space-y-1.5 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-sky-400">BIM IFC 属性集</div>
                <div className="rounded border border-slate-800 bg-slate-950 p-2 text-[11px]">
                  <div className="text-slate-400">类型：{node3d.bim.ifcType}</div>
                  {Object.entries(node3d.bim.properties ?? {}).map(([k, v]) => (
                    <div key={k} className="mt-1 flex justify-between text-slate-300">
                      <span className="text-slate-500">{k}</span>
                      <span>{v}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {node3d.csg ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-slate-400">3D 布尔运算 (CSG)</div>
                <select
                  value={node3d.csg.operation}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      csg: { ...node3d.csg!, operation: e.target.value as 'union' | 'subtract' | 'intersect' },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  <option value="subtract">差集（挖孔 Subtract）</option>
                  <option value="union">并集（合并 Union）</option>
                  <option value="intersect">交集（相交 Intersect）</option>
                </select>
              </section>
            ) : null}

            {node3d.type === 'light' && node3d.light ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-amber-400">灯光参数 (Lighting)</div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">光源类型</span>
                  <select
                    value={node3d.light.kind}
                    onChange={(e) =>
                      updateNode3D(node3d.id, {
                        light: { ...node3d.light!, kind: e.target.value as typeof node3d.light.kind },
                      })
                    }
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                  >
                    <option value="directional">平行光</option>
                    <option value="point">点光源</option>
                    <option value="spot">聚光灯</option>
                    <option value="hemisphere">半球光</option>
                    <option value="ambient">环境光</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">灯光颜色</span>
                  <GradientColorPicker
                    value={node3d.light.color}
                    onChange={(next) => updateNode3D(node3d.id, { light: { ...node3d.light!, color: next } })}
                    className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>光照强度</span>
                    <span>{node3d.light.intensity.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={15}
                    step={0.1}
                    value={node3d.light.intensity}
                    onChange={(e) => updateNode3D(node3d.id, { light: { ...node3d.light!, intensity: Number(e.target.value) } })}
                    className="w-full accent-amber-500"
                  />
                </label>
                {node3d.light.kind === 'point' || node3d.light.kind === 'spot' ? (
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>衰减距离</span>
                      <span>{node3d.light.distance}m</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={120}
                      step={1}
                      value={node3d.light.distance}
                      onChange={(e) => updateNode3D(node3d.id, { light: { ...node3d.light!, distance: Number(e.target.value) } })}
                      className="w-full accent-amber-500"
                    />
                  </label>
                ) : null}
              </section>
            ) : null}

            {node3d.type === 'splat' ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-cyan-400">3D 高斯泼溅 (3DGS .splat)</div>
                <input
                  value={node3d.splat?.url ?? ''}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      splat: { url: e.target.value, alphaTest: node3d.splat?.alphaTest ?? 0.1 },
                    })
                  }
                  placeholder="https://.../scene.splat（留空展示高斯点云预览）"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                />
                <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-cyan-400 hover:border-cyan-500">
                  上传本地 .splat 高斯泼溅文件
                  <input
                    type="file"
                    accept=".splat"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        updateNode3D(node3d.id, {
                          splat: { url: URL.createObjectURL(file), alphaTest: node3d.splat?.alphaTest ?? 0.1 },
                        })
                      }
                      e.target.value = ''
                    }}
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>透明裁切 (AlphaTest)</span>
                    <span>{(node3d.splat?.alphaTest ?? 0.1).toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.5}
                    step={0.01}
                    value={node3d.splat?.alphaTest ?? 0.1}
                    onChange={(e) =>
                      updateNode3D(node3d.id, {
                        splat: { url: node3d.splat?.url ?? '', alphaTest: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-cyan-500"
                  />
                </label>
              </section>
            ) : null}

            {node3d.type === 'device3d' && node3d.device3d ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-emerald-400">3D 预制设备模型</div>
                <select
                  value={node3d.device3d.kind}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      device3d: { ...node3d.device3d!, kind: e.target.value as typeof node3d.device3d.kind },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  <option value="server-rack">算力机柜</option>
                  <option value="precision-ac">精密冷机</option>
                  <option value="cooling-tower">循环冷却塔</option>
                  <option value="transformer-3d">干式变电柜</option>
                  <option value="battery-cab">储能电池舱</option>
                  <option value="robot-arm">多轴机械臂</option>
                  <option value="agv-bot">智能搬运车</option>
                  <option value="ptz-camera">安防云台机</option>
                  <option value="smart-pole">智慧灯杆</option>
                  <option value="storage-tank">压力储液罐</option>
                  <option value="solar-unit">光伏发电板</option>
                  <option value="generator">备用柴发机</option>
                </select>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">设备高亮色</span>
                  <GradientColorPicker
                    value={node3d.device3d.accentColor}
                    onChange={(next) =>
                      updateNode3D(node3d.id, {
                        device3d: { ...node3d.device3d!, accentColor: next },
                      })
                    }
                    className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                </div>
              </section>
            ) : null}

            {node3d.type === 'cloner' && node3d.cloner ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-sky-400">3D 克隆阵列 (InstancedMesh)</div>
                <select
                  value={node3d.cloner.shape}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      cloner: { ...node3d.cloner!, shape: e.target.value as typeof node3d.cloner.shape },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  <option value="cabinet">数据中心机柜阵列</option>
                  <option value="solar">光伏面板阵列</option>
                  <option value="box">标准方块阵列</option>
                  <option value="cylinder">圆柱立柱阵列</option>
                </select>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-500">行数</span>
                    <NumberInput min={1} max={12} value={node3d.cloner.rows} onChange={(e) => updateNode3D(node3d.id, { cloner: { ...node3d.cloner!, rows: Math.max(1, Math.min(12, Number(e.target.value))) } })} className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-500">列数</span>
                    <NumberInput min={1} max={12} value={node3d.cloner.cols} onChange={(e) => updateNode3D(node3d.id, { cloner: { ...node3d.cloner!, cols: Math.max(1, Math.min(12, Number(e.target.value))) } })} className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100" />
                  </label>
                </div>
              </section>
            ) : null}

            {node3d.type === 'chart3d' && node3d.chart3d ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-sky-400">3D 立体图表</div>
                <select
                  value={node3d.chart3d.kind}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      chart3d: { ...node3d.chart3d!, kind: e.target.value as 'bar' | 'bubble' },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  <option value="bar">3D 柱状图</option>
                  <option value="bubble">3D 气泡图</option>
                </select>
              </section>
            ) : null}

            {node3d.type === 'webview3d' ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-sky-400">WebView3D 嵌入网页</div>
                <input
                  value={node3d.webview?.url ?? ''}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      webview: { url: e.target.value, width: node3d.webview?.width ?? 480, height: node3d.webview?.height ?? 300 },
                    })
                  }
                  placeholder="https://...（留空显示内置态势大屏）"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                />
              </section>
            ) : null}

            {node3d.type === 'dissolve' ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-orange-400">消融特效 (0=自动呼吸)</div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={node3d.dissolve?.progress ?? 0.35}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      dissolve: { progress: Number(e.target.value), edgeColor: node3d.dissolve?.edgeColor ?? '#f97316' },
                    })
                  }
                  className="w-full accent-orange-500"
                />
              </section>
            ) : null}

            {node3d.type === 'video-panel' ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-sky-400">视频融合源 (VideoTexture)</div>
                <input
                  value={node3d.video?.url ?? ''}
                  onChange={(e) =>
                    updateNode3D(node3d.id, {
                      video: {
                        url: e.target.value,
                        autoplay: node3d.video?.autoplay ?? true,
                        muted: node3d.video?.muted ?? true,
                      },
                    })
                  }
                  placeholder="MP4 / WebM 视频地址（留空使用模拟监控画面）"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                />
                <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-sky-400 hover:border-sky-500">
                  上传本地视频 (.mp4 / .webm)
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        updateNode3D(node3d.id, {
                          video: { url: URL.createObjectURL(file), autoplay: true, muted: true },
                        })
                      }
                      e.target.value = ''
                    }}
                  />
                </label>
              </section>
            ) : null}

            {node3d.type === 'gis-geojson' || node3d.type === 'gis-3dtiles' ? (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="text-[11px] font-medium text-indigo-400">专业 GIS / 坐标与 3D Tiles</div>
                {node3d.type === 'gis-3dtiles' ? (
                  <input
                    value={node3d.gis?.tilesetUrl ?? ''}
                    onChange={(e) =>
                      updateNode3D(node3d.id, {
                        gis: {
                          floodLevel: node3d.gis?.floodLevel ?? 0,
                          maxFloodLevel: node3d.gis?.maxFloodLevel ?? 5,
                          color: node3d.gis?.color ?? '#38bdf8',
                          ...node3d.gis,
                          tilesetUrl: e.target.value,
                        },
                      })
                    }
                    placeholder="OGC 3D Tiles tileset.json 地址（留空展示白模预览）"
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                ) : (
                  <select
                    value={node3d.gis?.tileLayer ?? 'dark'}
                    onChange={(e) =>
                      updateNode3D(node3d.id, {
                        gis: {
                          floodLevel: node3d.gis?.floodLevel ?? 0,
                          maxFloodLevel: node3d.gis?.maxFloodLevel ?? 5,
                          color: node3d.gis?.color ?? '#38bdf8',
                          ...node3d.gis,
                          tileLayer: e.target.value as 'dark' | 'osm' | 'none',
                        },
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                  >
                    <option value="dark">暗色数字孪生底图 (CartoDB Dark)</option>
                    <option value="osm">标准地图底图 (OpenStreetMap)</option>
                    <option value="none">关闭底图瓦片</option>
                  </select>
                )}
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      ['上海陆家嘴', 31.2397, 121.4998],
                      ['北京国贸', 39.9087, 116.4605],
                      ['深圳福田', 22.5431, 114.0579],
                    ] as const
                  ).map(([city, lat, lon]) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() =>
                        updateNode3D(node3d.id, {
                          gis: {
                            floodLevel: node3d.gis?.floodLevel ?? 0,
                            maxFloodLevel: node3d.gis?.maxFloodLevel ?? 5,
                            color: node3d.gis?.color ?? '#38bdf8',
                            ...node3d.gis,
                            centerLat: lat,
                            centerLon: lon,
                          },
                        })
                      }
                      className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-200 hover:border-indigo-400"
                    >
                      {city}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-500">纬度 (WGS84)</span>
                    <NumberInput
                      step={0.001}
                      value={node3d.gis?.centerLat ?? 31.2304}
                      onChange={(e) =>
                        updateNode3D(node3d.id, {
                          gis: {
                            floodLevel: node3d.gis?.floodLevel ?? 0,
                            maxFloodLevel: node3d.gis?.maxFloodLevel ?? 5,
                            color: node3d.gis?.color ?? '#38bdf8',
                            ...node3d.gis,
                            centerLat: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-slate-500">经度 (WGS84)</span>
                    <NumberInput
                      step={0.001}
                      value={node3d.gis?.centerLon ?? 121.4737}
                      onChange={(e) =>
                        updateNode3D(node3d.id, {
                          gis: {
                            floodLevel: node3d.gis?.floodLevel ?? 0,
                            maxFloodLevel: node3d.gis?.maxFloodLevel ?? 5,
                            color: node3d.gis?.color ?? '#38bdf8',
                            ...node3d.gis,
                            centerLon: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
                    />
                  </label>
                </div>
              </section>
            ) : null}

            {node3d.material ? (
              <section className="space-y-2.5 border-t border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">PBR 材质</span>
                  <button
                    type="button"
                    onClick={() => setNodeMaterialOpen(true)}
                    className="flex items-center gap-1 rounded bg-sky-600/20 px-2 py-0.5 text-[11px] text-sky-300 hover:bg-sky-600/30"
                  >
                    <Sparkles className="size-3" /> 节点材质
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">基础颜色</span>
                  <GradientColorPicker value={node3d.material.color} onChange={(next) => updateNodeMaterial(node3d.id, { color: next })} className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>漫反射贴图 (Texture)</span>
                    {node3d.material.mapUrl ? (
                      <button
                        type="button"
                        onClick={() => updateNodeMaterial(node3d.id, { mapUrl: undefined })}
                        className="text-red-400 hover:underline"
                      >
                        清除
                      </button>
                    ) : null}
                  </div>
                  <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-sky-400 hover:border-sky-500">
                    {node3d.material.mapUrl ? '已绑定贴图（点击更换）' : '上传贴图 (PNG / JPG)'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) updateNodeMaterial(node3d.id, { mapUrl: URL.createObjectURL(file) })
                        e.target.value = ''
                      }}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1">
                      <span className="text-[10px] text-slate-500">UV-X</span>
                      <NumberInput
                        step={0.5}
                        min={0.1}
                        value={node3d.material.uvRepeat[0]}
                        onChange={(e) => {
                          const v = Number(e.target.value)
                          if (!Number.isNaN(v) && v > 0) {
                            updateNodeMaterial(node3d.id, { uvRepeat: [v, node3d.material!.uvRepeat[1]] })
                          }
                        }}
                        className="w-full bg-transparent text-xs text-slate-100 outline-none"
                      />
                    </label>
                    <label className="flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1">
                      <span className="text-[10px] text-slate-500">UV-Y</span>
                      <NumberInput
                        step={0.5}
                        min={0.1}
                        value={node3d.material.uvRepeat[1]}
                        onChange={(e) => {
                          const v = Number(e.target.value)
                          if (!Number.isNaN(v) && v > 0) {
                            updateNodeMaterial(node3d.id, { uvRepeat: [node3d.material!.uvRepeat[0], v] })
                          }
                        }}
                        className="w-full bg-transparent text-xs text-slate-100 outline-none"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-1 pt-1">
                    {(
                      [
                        ['normalMapUrl', '法线贴图'],
                        ['roughnessMapUrl', '粗糙贴图'],
                        ['aoMapUrl', 'AO 贴图'],
                      ] as const
                    ).map(([key, label]) => {
                      const active = Boolean(node3d.material?.[key])
                      return (
                        <label
                          key={key}
                          className={`flex cursor-pointer items-center justify-center rounded border border-dashed px-1 py-1 text-[10px] ${
                            active
                              ? 'border-emerald-500/70 bg-emerald-950/30 text-emerald-300'
                              : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-sky-500'
                          }`}
                        >
                          {active ? `${label} ✓` : label}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) updateNodeMaterial(node3d.id, { [key]: URL.createObjectURL(file) })
                              e.target.value = ''
                            }}
                          />
                        </label>
                      )
                    })}
                  </div>
                  <label className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-300">
                    <input
                      type="checkbox"
                      checked={node3d.material.doubleSided}
                      onChange={(e) => updateNodeMaterial(node3d.id, { doubleSided: e.target.checked })}
                    />
                    双面渲染 (DoubleSide)
                  </label>
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400"><span>金属度</span><span>{node3d.material.metalness.toFixed(2)}</span></div>
                  <input type="range" min={0} max={1} step={0.01} value={node3d.material.metalness} onChange={(e) => updateNodeMaterial(node3d.id, { metalness: Number(e.target.value) })} className="w-full accent-sky-500" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400"><span>粗糙度</span><span>{node3d.material.roughness.toFixed(2)}</span></div>
                  <input type="range" min={0} max={1} step={0.01} value={node3d.material.roughness} onChange={(e) => updateNodeMaterial(node3d.id, { roughness: Number(e.target.value) })} className="w-full accent-sky-500" />
                </label>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">自发光颜色</span>
                  <GradientColorPicker value={node3d.material.emissive} onChange={(next) => updateNodeMaterial(node3d.id, { emissive: next })} className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent" />
                </div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400"><span>自发光强度</span><span>{node3d.material.emissiveIntensity.toFixed(1)}</span></div>
                  <input type="range" min={0} max={5} step={0.1} value={node3d.material.emissiveIntensity} onChange={(e) => updateNodeMaterial(node3d.id, { emissiveIntensity: Number(e.target.value) })} className="w-full accent-sky-500" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400"><span>不透明度</span><span>{node3d.material.opacity.toFixed(2)}</span></div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={node3d.material.opacity}
                    onChange={(e) => {
                      const opacity = Number(e.target.value)
                      updateNodeMaterial(node3d.id, { opacity, transparent: opacity < 1 })
                    }}
                    className="w-full accent-sky-500"
                  />
                </label>
              </section>
            ) : null}
          </>
          )
        ) : doc.mode === '2d' ? (
          <Canvas2DInspector
            currentSceneId={doc.id}
            config={doc.canvas2d}
            tab={canvas2dTab}
            onChange={updateCanvas2D}
          />
        ) : (
          <>
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                  <Bookmark className="size-3 text-sky-400" /> 视角书签 (FlyTo)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const live = onGetLiveCamera?.()
                    if (live) addBookmark(`视角 ${doc.cameraBookmarks.length + 1}`, live.position, live.target)
                  }}
                  className="rounded bg-sky-600/20 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-600/35"
                >
                  + 保存当前视角
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {doc.cameraBookmarks.map((bm) => (
                  <span
                    key={bm.id}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200"
                  >
                    <button type="button" onClick={() => flyToBookmark(bm)} className="hover:text-sky-300">
                      {bm.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBookmark(bm.id)}
                      className="text-slate-500 hover:text-red-400"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-2">
                <span className="text-[11px] text-slate-400">漫游路径 ({doc.roamPath.length} 点)</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const live = onGetLiveCamera?.()
                      if (live) addRoamPoint(live.position)
                    }}
                    className="rounded bg-emerald-600/20 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-600/35"
                  >
                    + 记录漫游点
                  </button>
                  {doc.roamPath.length > 0 ? (
                    <button
                      type="button"
                      onClick={clearRoamPath}
                      className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-red-400"
                    >
                      清空
                    </button>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="space-y-2.5 border-t border-slate-800 pt-3">
              <div className="text-[11px] font-medium text-slate-400">环境与天气</div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">天气系统</span>
                <select
                  value={env.weather}
                  onChange={(e) => updateEnvironment3D({ weather: e.target.value as 'sunny' | 'rain' | 'snow' })}
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  <option value="sunny">晴天</option>
                  <option value="rain">降雨粒子</option>
                  <option value="snow">降雪粒子</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">背景色</span>
                <GradientColorPicker value={env.backgroundColor} onChange={(next) => updateEnvironment3D({ backgroundColor: next })} className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">HDRI 环境光</span>
                <select value={env.envPreset} onChange={(e) => updateEnvironment3D({ envPreset: e.target.value as typeof env.envPreset })} className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200">
                  <option value="city">城市 (City)</option>
                  <option value="warehouse">工业车间 (Warehouse)</option>
                  <option value="sunset">黄昏 (Sunset)</option>
                  <option value="studio">摄影棚 (Studio)</option>
                  <option value="night">夜景 (Night)</option>
                  <option value="none">关闭</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
                <label className="flex items-center gap-1"><input type="checkbox" checked={env.showGrid} onChange={(e) => updateEnvironment3D({ showGrid: e.target.checked })} /> 网格</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={env.skyEnabled} onChange={(e) => updateEnvironment3D({ skyEnabled: e.target.checked })} /> 天空</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={env.fogEnabled} onChange={(e) => updateEnvironment3D({ fogEnabled: e.target.checked })} /> 雾效</label>
              </div>
            </section>

            <section className="space-y-2.5 border-t border-slate-800 pt-3">
              <div className="text-[11px] font-medium text-slate-400">后期处理 (Bloom / DOF / 暗角 / 镜面)</div>
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
                <label className="flex items-center gap-1">
                  <input type="checkbox" checked={env.bloomEnabled} onChange={(e) => updateEnvironment3D({ bloomEnabled: e.target.checked })} />
                  Bloom 辉光
                </label>
                <label className="flex items-center gap-1">
                  <input type="checkbox" checked={Boolean(env.dofEnabled)} onChange={(e) => updateEnvironment3D({ dofEnabled: e.target.checked })} />
                  景深 (DOF)
                </label>
                <label className="flex items-center gap-1">
                  <input type="checkbox" checked={Boolean(env.vignetteEnabled)} onChange={(e) => updateEnvironment3D({ vignetteEnabled: e.target.checked })} />
                  电影暗角
                </label>
                <label className="flex items-center gap-1">
                  <input type="checkbox" checked={Boolean(env.reflectorFloor)} onChange={(e) => updateEnvironment3D({ reflectorFloor: e.target.checked })} />
                  镜面地板
                </label>
              </div>
              {env.bloomEnabled ? (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400"><span>辉光强度</span><span>{env.bloomIntensity.toFixed(2)}</span></div>
                  <input type="range" min={0} max={2.5} step={0.05} value={env.bloomIntensity} onChange={(e) => updateEnvironment3D({ bloomIntensity: Number(e.target.value) })} className="w-full accent-sky-500" />
                </label>
              ) : null}
              <div className="flex items-center justify-between">
                <span className="text-slate-300">色调映射</span>
                <select value={env.toneMapping} onChange={(e) => updateEnvironment3D({ toneMapping: e.target.value as typeof env.toneMapping })} className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200">
                  <option value="aces">ACES 高对比</option>
                  <option value="reinhard">Reinhard 柔和</option>
                  <option value="neutral">Neutral 中性</option>
                </select>
              </div>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400"><span>垂直张角 (FOV)</span><span>{doc.camera3d.fov}°</span></div>
                <input type="range" min={20} max={90} step={1} value={doc.camera3d.fov} onChange={(e) => updateCamera3D({ fov: Number(e.target.value) })} className="w-full accent-sky-500" />
              </label>
            </section>
          </>
        )}
      </div>
    </aside>
  )
}
