import { SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'

import { AssetBindingsInspector } from '@/components/AssetBindingsInspector'
import { ChartDataBindingPanel } from '@/components/ChartDataBindingPanel'
import { Node3DInspector } from '@/components/inspector/Node3DInspector'
import { Scene3DInspector } from '@/components/inspector/Scene3DInspector'
import { Canvas2DInspector } from '@/components/Canvas2DInspector'
import { ComponentStyleInspector } from '@/components/ComponentStyleInspector'
import { Node2DAnimationPanel } from '@/components/Node2DAnimationPanel'
import { Node2DInteractivePanel } from '@/components/Node2DInteractivePanel'
import { CustomPropertiesPanel, NodeAnimationsPanel, NodeEventsPanel } from '@/components/NodeMetaPanels'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import { supportsNodeDataBinding, type Vec3 } from '@twin-studio/schema'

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
            <Node3DInspector
              node={node3d}
              nodes={doc.nodes3d}
              layers={doc.layers ?? []}
              updateNode={(patch) => updateNode3D(node3d.id, patch)}
              updateTransform={(transform) => updateNodeTransform(node3d.id, transform)}
              updateMaterial={(patch) => updateNodeMaterial(node3d.id, patch)}
              onOpenMaterialModal={() => setNodeMaterialOpen(true)}
            />
          )
        ) : doc.mode === '2d' ? (
          <Canvas2DInspector
            currentSceneId={doc.id}
            config={doc.canvas2d}
            tab={canvas2dTab}
            onChange={updateCanvas2D}
          />
        ) : (
          <Scene3DInspector onGetLiveCamera={onGetLiveCamera} />
        )}
      </div>
    </aside>
  )
}
