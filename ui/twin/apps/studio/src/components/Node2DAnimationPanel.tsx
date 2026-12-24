import { NumberInput } from '@/components/NumberInput'
import { useStudioStore } from '@/store/studio-store'
import type { CustomProperty, Node2D, NodeAnimation, NodeAnimationType } from '@twin-studio/schema'
import { GradientColorPicker, PATH_CANDIDATE_NODE_2D_TYPES } from '@twin-studio/engine-2d'
import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

const INPUT_CLS =
  'w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500'

const ANIM_2D_TYPE_OPTIONS: Array<{ value: NodeAnimationType; label: string }> = [
  { value: 'blink', label: '闪烁' },
  { value: 'blend', label: '染色' },
  { value: 'throb', label: '跳动' },
  { value: 'heartbeat', label: '心跳' },
  { value: 'rotation', label: '旋转' },
  { value: 'flow', label: '流动' },
  { value: 'path', label: '路径' },
  { value: 'custom', label: '自定义' },
]

/** 1:1 对齐 CDP _L.addFrame() 缓动选项 */
const EASING_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'linear', label: '匀速运动' },
  { value: 'Quart.easeIn', label: '加速运动' },
  { value: 'Quart.easeOut', label: '减速运动' },
]

/** 1:1 对齐 CDP _L.getDatas() 基础属性 */
const BASE_KEYFRAME_ATTRS: Array<{ value: string; label: string }> = [
  { value: 'x_p', label: 'X' },
  { value: 'y_p', label: 'Y' },
  { value: 'y_r', label: '角度' },
  { value: 'x_size', label: '宽' },
  { value: 'y_size', label: '高' },
]

function makeDefaultAnimation(type: NodeAnimationType = 'blink', index = 1): NodeAnimation {
  const base: NodeAnimation = {
    id: `anim-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `动画${index}`,
    type,
    triggerMode: 'auto',
    loop: 'infinite',
    retrace: false,
    durationMs: type === 'throb' || type === 'heartbeat' ? 600 : 1000,
    intervalMs: type === 'throb' || type === 'heartbeat' ? 200 : 0,
  }
  if (type === 'blend') base.blendColor = '#ff0000'
  if (type === 'throb') {
    base.direction = 'v'
    base.distance = 20
  }
  if (type === 'rotation') base.direction = 'clockwise'
  if (type === 'flow') {
    base.flowSpeed = 100
    base.direction = 'forward'
  }
  if (type === 'path') {
    base.lookAt = 'top'
    base.direction = 'forward'
  }
  if (type === 'custom') {
    base.totalFrames = 200
    base.customFrames = []
  }
  return base
}

export function Node2DAnimationPanel({
  nodeId,
  animations,
  inheritedAnimations = [],
  nodes2d,
  customProperties = [],
  onChange,
}: {
  nodeId: string
  animations: NodeAnimation[]
  /** 2D 图标/面板资源自带的只读动画（对齐 CDP _symbolAnims，支持预览与事件控制） */
  inheritedAnimations?: NodeAnimation[]
  nodes2d: Node2D[]
  customProperties?: CustomProperty[]
  onChange: (next: NodeAnimation[]) => void
}) {
  const [editing, setEditing] = useState<{ index: number | null; draft: NodeAnimation } | null>(null)
  const previewingNodeAnim = useStudioStore((s) => s.previewingNodeAnim)
  const setPreviewingNodeAnim = useStudioStore((s) => s.setPreviewingNodeAnim)

  const previewId =
    previewingNodeAnim && previewingNodeAnim.nodeId === nodeId ? previewingNodeAnim.animId : null

  useEffect(() => {
    return () => {
      const current = useStudioStore.getState().previewingNodeAnim
      if (current && current.nodeId === nodeId) {
        useStudioStore.getState().setPreviewingNodeAnim(null)
      }
    }
  }, [nodeId])

  const readOnlyInherited = useMemo(() => {
    if (!inheritedAnimations.length) return []
    const ownIds = new Set(animations.map((a) => a.id))
    const ownNames = new Set(animations.map((a) => a.name.trim()).filter(Boolean))
    return inheritedAnimations.filter(
      (a) => !ownIds.has(a.id) && !(a.name && ownNames.has(a.name.trim())),
    )
  }, [animations, inheritedAnimations])

  const pathCandidates = nodes2d.filter(
    (n) => n.id !== nodeId && PATH_CANDIDATE_NODE_2D_TYPES.has(n.type),
  )

  const openAdd = () => {
    setEditing({
      index: null,
      draft: makeDefaultAnimation('blink', animations.length + readOnlyInherited.length + 1),
    })
  }

  const openEdit = (idx: number) => {
    const target = animations[idx]
    if (!target) return
    setEditing({ index: idx, draft: structuredClone(target) })
  }

  const updateDraft = (patch: Partial<NodeAnimation>) => {
    setEditing((prev) => (prev ? { ...prev, draft: { ...prev.draft, ...patch } } : null))
  }

  const handleTypeChange = (nextType: NodeAnimationType) => {
    setEditing((prev) => {
      if (!prev) return null
      const defaults = makeDefaultAnimation(nextType)
      return {
        ...prev,
        draft: {
          ...defaults,
          id: prev.draft.id,
          name: prev.draft.name,
          triggerMode: prev.draft.triggerMode,
          loop: prev.draft.loop,
        },
      }
    })
  }

  const handleConfirm = () => {
    if (!editing) return
    if (editing.index === null) {
      onChange([...animations, editing.draft])
    } else {
      onChange(animations.map((item, i) => (i === editing.index ? editing.draft : item)))
    }
    setEditing(null)
  }

  const draft = editing?.draft
  const customFrames = draft?.customFrames ?? []

  return (
    <div className="space-y-2.5">
      {/* 图标资源自带动画（只读，支持预览 / 重置） */}
      {readOnlyInherited.length > 0 ? (
        <div className="space-y-1.5">
          <div className="text-[10px] font-medium text-slate-400">图标内置动画</div>
          {readOnlyInherited.map((anim) => {
            const isPreviewing = previewId === anim.id
            return (
              <div
                key={`inherited-${anim.id}`}
                className="flex items-center justify-between gap-1 rounded-md border border-slate-800/80 bg-slate-950/40 px-2 py-1.5 text-[11px]"
              >
                <span className="min-w-0 flex-1 truncate font-medium text-slate-300" title={anim.name}>
                  {anim.name || '未命名'}
                  <span className="ml-1.5 rounded bg-slate-800 px-1 py-0.5 text-[9px] text-slate-400">
                    内置
                  </span>
                </span>
                <div className="flex shrink-0 items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewingNodeAnim(isPreviewing ? null : { nodeId, animId: anim.id })
                    }
                    className={`${isPreviewing ? 'font-medium text-emerald-300' : 'text-sky-400'} hover:underline`}
                  >
                    {isPreviewing ? '播放中' : '预览'}
                  </button>
                  <button
                    type="button"
                    disabled={!isPreviewing}
                    onClick={() => setPreviewingNodeAnim(null)}
                    className="text-sky-400 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    重置
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : null}

      {/* 动画列表：每行 名称 / 编辑 / 删除 / 预览 / 重置 */}
      {animations.length > 0 ? (
        <div className="space-y-1.5">
          {animations.map((anim, idx) => {
            const isPreviewing = previewId === anim.id
            return (
              <div
                key={anim.id}
                className="flex items-center justify-between gap-1 rounded-md border border-slate-800 bg-slate-950/60 px-2 py-1.5 text-[11px]"
              >
                <span className="min-w-0 flex-1 truncate font-medium text-slate-200" title={anim.name}>
                  {anim.name || '未命名'}
                </span>
                <div className="flex shrink-0 items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => openEdit(idx)}
                    className="text-sky-400 hover:underline"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (previewId === anim.id) setPreviewingNodeAnim(null)
                      onChange(animations.filter((_, i) => i !== idx))
                    }}
                    className="text-sky-400 hover:text-rose-400 hover:underline"
                  >
                    删除
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewingNodeAnim(isPreviewing ? null : { nodeId, animId: anim.id })
                    }
                    className={`${isPreviewing ? 'font-medium text-emerald-300' : 'text-sky-400'} hover:underline`}
                  >
                    {isPreviewing ? '播放中' : '预览'}
                  </button>
                  <button
                    type="button"
                    disabled={!isPreviewing}
                    onClick={() => setPreviewingNodeAnim(null)}
                    className="text-sky-400 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    重置
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : readOnlyInherited.length === 0 ? (
        <div className="rounded-md border border-dashed border-slate-800 px-2.5 py-3 text-center text-[11px] text-slate-500">
          暂无动画配置
        </div>
      ) : null}

      {/* + 添加动画 按钮 */}
      <button
        type="button"
        onClick={openAdd}
        className="flex w-full items-center justify-center gap-1 rounded-md border border-dashed border-sky-500/50 bg-sky-500/10 py-1.5 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20"
      >
        <Plus className="size-3.5" /> 添加动画
      </button>

      {/* 动画配置弹框（遵循全局浅色/深色主题 designer-shell） */}
      {editing && draft && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="designer-shell fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
              onClick={() => setEditing(null)}
            >
              <div
                className="flex max-h-[85vh] w-full max-w-[600px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* 标题栏 */}
                <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3">
                  <div className="text-sm font-semibold text-slate-100">动画配置</div>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {/* 内容区 */}
                <div className="flex-1 space-y-4 overflow-y-auto p-4">
                  {/* 通用 4 字段（2×2 网格） */}
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 text-[11px] text-slate-400">
                      <span>名称</span>
                      <input
                        value={draft.name}
                        onChange={(e) => updateDraft({ name: e.target.value })}
                        placeholder="未输入"
                        className={INPUT_CLS}
                      />
                    </label>
                    <label className="space-y-1 text-[11px] text-slate-400">
                      <span>类型</span>
                      <select
                        value={draft.type}
                        onChange={(e) => handleTypeChange(e.target.value as NodeAnimationType)}
                        className={INPUT_CLS}
                      >
                        {ANIM_2D_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-[11px] text-slate-400">
                      <span>触发方式</span>
                      <select
                        value={
                          draft.triggerMode === 'datasource' || draft.triggerMode === 'expression'
                            ? draft.triggerMode
                            : draft.triggerMode === 'auto'
                              ? 'auto'
                              : 'manual'
                        }
                        onChange={(e) =>
                          updateDraft({ triggerMode: e.target.value as NodeAnimation['triggerMode'] })
                        }
                        className={INPUT_CLS}
                      >
                        <option value="manual">无</option>
                        <option value="auto">自动播放</option>
                        {draft.triggerMode === 'datasource' ? (
                          <option value="datasource">数据驱动</option>
                        ) : null}
                        {draft.triggerMode === 'expression' ? (
                          <option value="expression">表达式驱动</option>
                        ) : null}
                      </select>
                    </label>
                    <label className="space-y-1 text-[11px] text-slate-400">
                      <span>播放次数</span>
                      <select
                        value={draft.loop}
                        onChange={(e) => updateDraft({ loop: e.target.value as 'once' | 'infinite' })}
                        className={INPUT_CLS}
                      >
                        <option value="once">1</option>
                        <option value="infinite">无限</option>
                      </select>
                    </label>
                  </div>

                  {/* 各动画类型专属配置面板 */}
                  <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="text-xs font-medium text-sky-400">
                      {ANIM_2D_TYPE_OPTIONS.find((o) => o.value === draft.type)?.label ?? '动画'}配置
                    </div>

                    {draft.type === 'blink' || draft.type === 'heartbeat' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>持续时间 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.durationMs}
                            onChange={(e) =>
                              updateDraft({ durationMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>间隔 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.intervalMs ?? 0}
                            onChange={(e) =>
                              updateDraft({ intervalMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                      </div>
                    ) : draft.type === 'blend' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>持续时间 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.durationMs}
                            onChange={(e) =>
                              updateDraft({ durationMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>间隔 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.intervalMs ?? 0}
                            onChange={(e) =>
                              updateDraft({ intervalMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <div className="col-span-2 flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">颜色</span>
                          <GradientColorPicker
                            value={draft.blendColor ?? '#ff0000'}
                            fallback="#ff0000"
                            onChange={(next) => updateDraft({ blendColor: next })}
                            className="h-7 w-9 cursor-pointer rounded border border-slate-700 bg-transparent"
                          />
                          <input
                            value={draft.blendColor ?? '#ff0000'}
                            onChange={(e) => updateDraft({ blendColor: e.target.value })}
                            className={INPUT_CLS}
                          />
                        </div>
                      </div>
                    ) : draft.type === 'throb' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>持续时间 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.durationMs}
                            onChange={(e) =>
                              updateDraft({ durationMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>间隔 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.intervalMs ?? 200}
                            onChange={(e) =>
                              updateDraft({ intervalMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>方向</span>
                          <select
                            value={draft.direction ?? 'v'}
                            onChange={(e) => updateDraft({ direction: e.target.value })}
                            className={INPUT_CLS}
                          >
                            <option value="v">纵向</option>
                            <option value="h">横向</option>
                          </select>
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>距离 (px)</span>
                          <NumberInput
                            value={draft.distance ?? 20}
                            onChange={(e) => updateDraft({ distance: Number(e.target.value) || 0 })}
                            className={INPUT_CLS}
                          />
                        </label>
                      </div>
                    ) : draft.type === 'rotation' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>持续时间 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.durationMs}
                            onChange={(e) =>
                              updateDraft({ durationMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>方向</span>
                          <select
                            value={draft.direction ?? 'clockwise'}
                            onChange={(e) => updateDraft({ direction: e.target.value })}
                            className={INPUT_CLS}
                          >
                            <option value="clockwise">顺时针</option>
                            <option value="anticlockwise">逆时针</option>
                          </select>
                        </label>
                      </div>
                    ) : draft.type === 'flow' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>流动速度</span>
                          <NumberInput
                            min={0}
                            value={draft.flowSpeed ?? 100}
                            onChange={(e) =>
                              updateDraft({ flowSpeed: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>流动方向</span>
                          <select
                            value={draft.direction ?? 'forward'}
                            onChange={(e) => updateDraft({ direction: e.target.value })}
                            className={INPUT_CLS}
                          >
                            <option value="forward">正向</option>
                            <option value="reverse">反向</option>
                          </select>
                        </label>
                      </div>
                    ) : draft.type === 'path' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>持续时间 (ms)</span>
                          <NumberInput
                            min={0}
                            step={100}
                            value={draft.durationMs}
                            onChange={(e) =>
                              updateDraft({ durationMs: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>路径</span>
                          <select
                            value={draft.pathNodeId ?? ''}
                            onChange={(e) => updateDraft({ pathNodeId: e.target.value })}
                            className={INPUT_CLS}
                          >
                            <option value="">请选择路径节点</option>
                            {pathCandidates.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>朝向</span>
                          <select
                            value={draft.lookAt ?? 'top'}
                            onChange={(e) =>
                              updateDraft({
                                lookAt: e.target.value as 'none' | 'top' | 'bottom' | 'right' | 'left',
                              })
                            }
                            className={INPUT_CLS}
                          >
                            <option value="none">无</option>
                            <option value="top">上</option>
                            <option value="bottom">下</option>
                            <option value="right">右</option>
                            <option value="left">左</option>
                          </select>
                        </label>
                        <label className="space-y-1 text-[11px] text-slate-400">
                          <span>运动方向</span>
                          <select
                            value={draft.direction ?? 'forward'}
                            onChange={(e) => updateDraft({ direction: e.target.value })}
                            className={INPUT_CLS}
                          >
                            <option value="forward">正向</option>
                            <option value="reverse">反向</option>
                          </select>
                        </label>
                      </div>
                    ) : (
                      /* custom: 关键帧配置 */
                      <div className="space-y-2.5">
                        <label className="block space-y-1 text-[11px] text-slate-400">
                          <span>总帧数</span>
                          <NumberInput
                            min={1}
                            value={draft.totalFrames ?? 200}
                            onChange={(e) =>
                              updateDraft({ totalFrames: Math.max(1, Number(e.target.value) || 200) })
                            }
                            className={INPUT_CLS}
                          />
                        </label>
                        <div className="space-y-1.5">
                          {customFrames.map((fr, idx) => (
                            <div key={idx} className="grid grid-cols-[64px_1fr_84px_92px_28px] items-center gap-1.5">
                              <NumberInput
                                min={0}
                                value={fr.frame}
                                onChange={(e) =>
                                  updateDraft({
                                    customFrames: customFrames.map((item, i) =>
                                      i === idx ? { ...item, frame: Math.max(0, Number(e.target.value) || 0) } : item,
                                    ),
                                  })
                                }
                                placeholder="关键帧"
                                className={INPUT_CLS}
                              />
                              <select
                                value={fr.attr}
                                onChange={(e) =>
                                  updateDraft({
                                    customFrames: customFrames.map((item, i) =>
                                      i === idx ? { ...item, attr: e.target.value } : item,
                                    ),
                                  })
                                }
                                className={INPUT_CLS}
                              >
                                <option value="">未选择</option>
                                {customProperties.length > 0 ? (
                                  <optgroup label="自定义属性">
                                    {customProperties.map((p) => (
                                      <option key={p.key} value={`custom:${p.key}`}>
                                        {p.label || p.key}
                                      </option>
                                    ))}
                                  </optgroup>
                                ) : null}
                                <optgroup label="基础属性">
                                  {BASE_KEYFRAME_ATTRS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </optgroup>
                              </select>
                              <NumberInput
                                value={fr.value}
                                onChange={(e) =>
                                  updateDraft({
                                    customFrames: customFrames.map((item, i) =>
                                      i === idx ? { ...item, value: e.target.value } : item,
                                    ),
                                  })
                                }
                                placeholder="数值"
                                className={INPUT_CLS}
                              />
                              <select
                                value={fr.easing}
                                onChange={(e) =>
                                  updateDraft({
                                    customFrames: customFrames.map((item, i) =>
                                      i === idx ? { ...item, easing: e.target.value } : item,
                                    ),
                                  })
                                }
                                className={INPUT_CLS}
                              >
                                {EASING_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft({ customFrames: customFrames.filter((_, i) => i !== idx) })
                                }
                                className="flex size-7 items-center justify-center rounded text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              customFrames: [
                                ...customFrames,
                                { frame: customFrames.length * 50, attr: 'x_p', value: '0', easing: 'linear' },
                              ],
                            })
                          }
                          className="flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:underline"
                        >
                          <Plus className="size-3" /> 添加关键帧
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* 底部操作栏 */}
                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-100"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
                  >
                    确定
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
