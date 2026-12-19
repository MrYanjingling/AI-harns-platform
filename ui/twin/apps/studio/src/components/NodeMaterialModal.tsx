import {
  Background,
  Controls,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { X } from 'lucide-react'
import { useState } from 'react'

import { GradientColorPicker } from '@twin-studio/engine-2d'

import type { PbrMaterialSpec } from '@twin-studio/schema'

export interface NodeMaterialModalProps {
  open: boolean
  nodeName: string
  material: PbrMaterialSpec
  onClose: () => void
  onApply: (patch: Partial<PbrMaterialSpec>) => void
}

export function NodeMaterialModal({
  open,
  nodeName,
  material,
  onClose,
  onApply,
}: NodeMaterialModalProps) {
  const [color, setColor] = useState(material.color)
  const [metalness, setMetalness] = useState(material.metalness)
  const [roughness, setRoughness] = useState(material.roughness)
  const [emissive, setEmissive] = useState(material.emissive)
  const [emissiveIntensity, setEmissiveIntensity] = useState(material.emissiveIntensity)

  if (!open) return null

  const nodes: Node[] = [
    {
      id: 'n-color',
      position: { x: 40, y: 40 },
      data: { label: `Albedo 颜色 (${color})` },
      style: { background: '#0f172a', color: '#e2e8f0', border: `2px solid ${color}`, borderRadius: 8, fontSize: 12 },
    },
    {
      id: 'n-pbr',
      position: { x: 40, y: 150 },
      data: { label: `PBR 系数 (M:${metalness.toFixed(2)} / R:${roughness.toFixed(2)})` },
      style: { background: '#0f172a', color: '#e2e8f0', border: '1px solid #38bdf8', borderRadius: 8, fontSize: 12 },
    },
    {
      id: 'n-emissive',
      position: { x: 40, y: 260 },
      data: { label: `Emissive 自发光 (${emissiveIntensity.toFixed(1)})` },
      style: { background: '#0f172a', color: '#e2e8f0', border: `2px solid ${emissive === '#000000' ? '#475569' : emissive}`, borderRadius: 8, fontSize: 12 },
    },
    {
      id: 'n-out',
      position: { x: 380, y: 150 },
      data: { label: `PBR Output · ${nodeName}` },
      style: { background: '#1e293b', color: '#38bdf8', border: '2px solid #38bdf8', borderRadius: 10, fontWeight: 600, fontSize: 12 },
    },
  ]

  const edges: Edge[] = [
    { id: 'e1', source: 'n-color', target: 'n-out', animated: true, style: { stroke: color } },
    { id: 'e2', source: 'n-pbr', target: 'n-out', animated: true, style: { stroke: '#38bdf8' } },
    { id: 'e3', source: 'n-emissive', target: 'n-out', animated: true, style: { stroke: '#f59e0b' } },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-sm">
      <div className="flex h-[520px] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">节点材质编辑器（Node Material · {nodeName}）</h2>
            <p className="text-[11px] text-slate-400">基于 React Flow (MIT) + Three.js PBR 节点管线，实时编译应用至选中模型</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[1fr_240px]">
          <div className="h-full w-full bg-slate-950">
            <ReactFlow nodes={nodes} edges={edges} fitView>
              <Background color="#1e293b" gap={20} />
              <Controls />
            </ReactFlow>
          </div>

          <div className="flex flex-col justify-between border-l border-slate-800 p-4 text-xs">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-300">Albedo 颜色</span>
                <GradientColorPicker value={color} onChange={setColor} className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent" />
              </div>
              <label className="block space-y-1">
                <div className="flex justify-between text-slate-400"><span>金属度</span><span>{metalness.toFixed(2)}</span></div>
                <input type="range" min={0} max={1} step={0.01} value={metalness} onChange={(e) => setMetalness(Number(e.target.value))} className="w-full accent-sky-500" />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-slate-400"><span>粗糙度</span><span>{roughness.toFixed(2)}</span></div>
                <input type="range" min={0} max={1} step={0.01} value={roughness} onChange={(e) => setRoughness(Number(e.target.value))} className="w-full accent-sky-500" />
              </label>
              <div className="flex items-center justify-between">
                <span className="text-slate-300">自发光颜色</span>
                <GradientColorPicker value={emissive} onChange={setEmissive} className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent" />
              </div>
              <label className="block space-y-1">
                <div className="flex justify-between text-slate-400"><span>自发光强度</span><span>{emissiveIntensity.toFixed(1)}</span></div>
                <input type="range" min={0} max={5} step={0.1} value={emissiveIntensity} onChange={(e) => setEmissiveIntensity(Number(e.target.value))} className="w-full accent-sky-500" />
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
              <button type="button" onClick={onClose} className="rounded border border-slate-700 px-3 py-1.5 text-slate-300 hover:bg-slate-800">
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onApply({ color, metalness, roughness, emissive, emissiveIntensity })
                  onClose()
                }}
                className="rounded bg-sky-600 px-3 py-1.5 font-medium text-white hover:bg-sky-500"
              >
                编译并应用
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
