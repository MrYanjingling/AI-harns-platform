import { ArrowLeft, Database, Film, Layers, Plus, Save, Sliders, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { CustomPropertiesPanel, NodeAnimationsPanel } from '@/components/NodeMetaPanels'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import { RESOURCE_LIBRARY_META } from '@twin-studio/schema'

export function AssetDesignerBanner({
  onSaveAndExit,
  onCancelExit,
}: {
  onSaveAndExit: () => void
  onCancelExit: () => void
}) {
  const editingAssetId = useResourceStore((s) => s.editingAssetId)
  const asset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const updateEnvironment3D = useStudioStore((s) => s.updateEnvironment3D)

  const [metaOpen, setMetaOpen] = useState(false)
  const [metaTab, setMetaTab] = useState<'states' | 'data' | 'anim'>('states')
  const [newStateName, setNewStateName] = useState('')

  if (!editingAssetId || !asset) return null

  const meta = RESOURCE_LIBRARY_META.find((m) => m.kind === asset.kind)
  const isIconDesign = asset.kind === 'symbol'

  return (
    <>
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-amber-500/40 bg-amber-950/50 px-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-slate-950">
            {isIconDesign ? '图标设计模式' : `${meta?.label ?? asset.kind} · 设计模式 (${asset.canvasMode.toUpperCase()})`}
          </span>
          <input
            value={asset.name}
            onChange={(e) => updateAsset(asset.id, { name: e.target.value })}
            className="w-48 rounded border border-amber-500/40 bg-slate-950/80 px-2 py-0.5 text-xs font-medium text-amber-100 outline-none focus:border-amber-400"
          />
          {!isIconDesign ? (
            <button
              type="button"
              onClick={() => setMetaOpen((v) => !v)}
              className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] ${
                metaOpen
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-amber-500/40 bg-slate-900/80 text-amber-200 hover:bg-slate-800'
              }`}
            >
              <Sliders className="size-3" />
              资产定义（状态 {asset.states.length} · 数据 {asset.dataBindings.length} · 动画 {asset.animBindings.length}）
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCancelExit}
            className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300 hover:bg-slate-800"
          >
            <ArrowLeft className="size-3.5" /> 取消返回
          </button>
          <button
            type="button"
            onClick={onSaveAndExit}
            className="flex items-center gap-1 rounded bg-emerald-600 px-3 py-1 font-medium text-white hover:bg-emerald-500"
          >
            <Save className="size-3.5" /> 保存资产并返回场景
          </button>
        </div>
      </div>

      {metaOpen && !isIconDesign ? (
        <div className="fixed top-24 right-76 z-40 flex max-h-[72vh] w-80 flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900/95 text-xs shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 font-medium text-slate-200">
            <span>资产对外定义 · {asset.name}</span>
            <button type="button" onClick={() => setMetaOpen(false)} className="rounded p-0.5 text-slate-400 hover:text-white">
              <X className="size-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 border-b border-slate-800">
            {(
              [
                ['states', '多状态', Layers],
                ['data', '数据属性', Database],
                ['anim', '内置动画', Film],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMetaTab(k)}
                className={`flex items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                  metaTab === k ? 'border-b-2 border-sky-500 text-sky-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="size-3" /> {label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {metaTab === 'states' ? (
              <div className="space-y-2">
                <div className="text-[10px] text-slate-400">定义资产多状态（如正常、告警、离线），供场景切换状态使用。</div>
                <div className="flex gap-1">
                  <input
                    value={newStateName}
                    onChange={(e) => setNewStateName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newStateName.trim()) {
                        updateAsset(asset.id, {
                          states: [...asset.states, { id: `st-${Date.now().toString(36)}`, name: newStateName.trim() }],
                        })
                        setNewStateName('')
                      }
                    }}
                    placeholder="新建状态名如：告警态"
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newStateName.trim()) return
                      updateAsset(asset.id, {
                        states: [...asset.states, { id: `st-${Date.now().toString(36)}`, name: newStateName.trim() }],
                      })
                      setNewStateName('')
                    }}
                    className="rounded bg-sky-600 px-2 py-1 text-white hover:bg-sky-500"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>
                <ul className="space-y-1">
                  {asset.states.map((st) => (
                    <li
                      key={st.id}
                      className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1.5"
                    >
                      <span className="text-slate-200">{st.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateAsset(asset.id, { states: asset.states.filter((item) => item.id !== st.id) })
                        }
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : metaTab === 'data' ? (
              <CustomPropertiesPanel
                properties={asset.dataBindings}
                onChange={(dataBindings) => updateAsset(asset.id, { dataBindings })}
              />
            ) : (
              <NodeAnimationsPanel
                mode={asset.canvasMode}
                animations={asset.animBindings}
                customProperties={asset.dataBindings}
                onChange={(animBindings) => updateAsset(asset.id, { animBindings })}
                onPreviewExplode={
                  asset.canvasMode === '3d' ? (factor) => updateEnvironment3D({ explodeFactor: factor }) : undefined
                }
              />
            )}
          </div>
        </div>
      ) : null}
    </>
  )
}
