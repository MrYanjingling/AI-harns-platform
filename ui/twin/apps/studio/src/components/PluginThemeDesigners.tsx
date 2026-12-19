import { Code2, Palette, Plus, Save, Trash2, X } from 'lucide-react'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { useState } from 'react'

import type { PluginSpec, ResourceAsset, ThemeSpec } from '@twin-studio/schema'

/**
 * 插件库设计器（代码完整实现，当前按需求在资源库入口中保持隐藏）
 */
export function PluginDesignerModal({
  asset,
  onSave,
  onClose,
}: {
  asset: ResourceAsset
  onSave: (patch: Partial<ResourceAsset>) => void
  onClose: () => void
}) {
  const [name, setName] = useState(asset.name)
  const [spec, setSpec] = useState<PluginSpec>(
    asset.plugin ?? {
      pluginType: 'snippet',
      namespace: 'customPlugin',
      funcName: 'run',
      params: [],
      code: 'export function run(ctx) {\n  return ctx\n}\n',
    },
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-sm">
      <div className="flex h-[80vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <span className="flex items-center gap-2 font-semibold text-slate-100">
            <Code2 className="size-4 text-sky-400" /> 插件设计器 · {name}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSave({ name, plugin: spec })
                onClose()
              }}
              className="flex items-center gap-1 rounded bg-sky-600 px-3 py-1 font-medium text-white hover:bg-sky-500"
            >
              <Save className="size-3.5" /> 保存插件
            </button>
            <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-3 divide-x divide-slate-800">
          <div className="space-y-3 overflow-y-auto p-4">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">插件名称</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100" />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">插件类型</span>
              <select
                value={spec.pluginType}
                onChange={(e) => setSpec({ ...spec, pluginType: e.target.value as PluginSpec['pluginType'] })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
              >
                <option value="datasource">数据源插件</option>
                <option value="project">项目级插件</option>
                <option value="scene">场景插件</option>
                <option value="scene-event">场景事件插件</option>
                <option value="snippet">代码段</option>
                <option value="custom">自定义插件</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">命名空间</span>
              <input value={spec.namespace} onChange={(e) => setSpec({ ...spec, namespace: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100" />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">入口函数名</span>
              <input value={spec.funcName} onChange={(e) => setSpec({ ...spec, funcName: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100" />
            </label>
            <div className="space-y-1.5 border-t border-slate-800 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">参数说明</span>
                <button
                  type="button"
                  onClick={() => setSpec({ ...spec, params: [...spec.params, { name: `arg${spec.params.length + 1}`, description: '' }] })}
                  className="flex items-center gap-0.5 rounded bg-sky-600/20 px-1.5 py-0.5 text-[10px] text-sky-300"
                >
                  <Plus className="size-3" /> 添加
                </button>
              </div>
              {spec.params.map((p, idx) => (
                <div key={idx} className="flex gap-1">
                  <input
                    value={p.name}
                    onChange={(e) =>
                      setSpec({
                        ...spec,
                        params: spec.params.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                      })
                    }
                    placeholder="参数名"
                    className="w-24 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[11px] text-slate-100"
                  />
                  <input
                    value={p.description}
                    onChange={(e) =>
                      setSpec({
                        ...spec,
                        params: spec.params.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item)),
                      })
                    }
                    placeholder="说明"
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setSpec({ ...spec, params: spec.params.filter((_, i) => i !== idx) })}
                    className="text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-2 flex flex-col p-4">
            <div className="mb-1.5 text-[11px] text-slate-400">插件脚本代码 (JavaScript)</div>
            <textarea
              value={spec.code}
              onChange={(e) => setSpec({ ...spec, code: e.target.value })}
              spellCheck={false}
              className="min-h-0 flex-1 resize-none rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-emerald-300 outline-none focus:border-sky-500"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * 主题库 & 色卡设计器（代码完整实现，当前按需求在资源库入口中保持隐藏）
 */
export function ThemeDesignerModal({
  asset,
  onSave,
  onClose,
}: {
  asset: ResourceAsset
  onSave: (patch: Partial<ResourceAsset>) => void
  onClose: () => void
}) {
  const [name, setName] = useState(asset.name)
  const [spec, setSpec] = useState<ThemeSpec>(
    asset.theme ?? {
      palette: [],
      tokens: {
        canvasBg: '#0b1220',
        surface: '#0f172a',
        primary: '#38bdf8',
        accent: '#34d399',
        text: '#e2e8f0',
        border: '#1e293b',
      },
    },
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-sm">
      <div className="flex h-[78vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <span className="flex items-center gap-2 font-semibold text-slate-100">
            <Palette className="size-4 text-sky-400" /> 主题与色卡设计器 · {name}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSave({ name, theme: spec })
                onClose()
              }}
              className="flex items-center gap-1 rounded bg-sky-600 px-3 py-1 font-medium text-white hover:bg-sky-500"
            >
              <Save className="size-3.5" /> 保存主题
            </button>
            <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white">
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-2 divide-x divide-slate-800">
          <div className="space-y-3 overflow-y-auto p-4">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">主题名称</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100" />
            </label>
            <div className="space-y-2 border-t border-slate-800 pt-2">
              <div className="text-[11px] font-medium text-sky-400">全局主题 Token</div>
              {(
                [
                  ['canvasBg', '画布背景'],
                  ['surface', '面板表面'],
                  ['primary', '主强调色'],
                  ['accent', '辅助高亮色'],
                  ['text', '主文字色'],
                  ['border', '边框色'],
                ] as const
              ).map(([k, label]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-slate-300">{label}</span>
                  <GradientColorPicker
                    value={spec.tokens[k]}
                    onChange={(next) => setSpec({ ...spec, tokens: { ...spec.tokens, [k]: next } })}
                    className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-emerald-400">色卡映射管理 (Palette)</span>
              <button
                type="button"
                onClick={() =>
                  setSpec({
                    ...spec,
                    palette: [
                      ...spec.palette,
                      {
                        id: `pal-${Date.now().toString(36)}`,
                        name: `色卡 ${spec.palette.length + 1}`,
                        group: '自定义',
                        sourceColor: '#38bdf8',
                        targetColor: '#0ea5e9',
                      },
                    ],
                  })
                }
                className="flex items-center gap-0.5 rounded bg-emerald-600/20 px-2 py-0.5 text-[10px] text-emerald-300"
              >
                <Plus className="size-3" /> 添加色卡
              </button>
            </div>
            <div className="space-y-2">
              {spec.palette.map((item, idx) => (
                <div key={item.id} className="flex items-center gap-1.5 rounded border border-slate-800 bg-slate-950 p-2">
                  <input
                    value={item.name}
                    onChange={(e) =>
                      setSpec({
                        ...spec,
                        palette: spec.palette.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p)),
                      })
                    }
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[11px] text-slate-100"
                  />
                  <GradientColorPicker
                    title="原始色"
                    value={item.sourceColor}
                    onChange={(next) =>
                      setSpec({
                        ...spec,
                        palette: spec.palette.map((p, i) => (i === idx ? { ...p, sourceColor: next } : p)),
                      })
                    }
                    className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <span className="text-slate-500">→</span>
                  <GradientColorPicker
                    title="映射目标色"
                    value={item.targetColor}
                    onChange={(next) =>
                      setSpec({
                        ...spec,
                        palette: spec.palette.map((p, i) => (i === idx ? { ...p, targetColor: next } : p)),
                      })
                    }
                    className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setSpec({ ...spec, palette: spec.palette.filter((_, i) => i !== idx) })}
                    className="text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
