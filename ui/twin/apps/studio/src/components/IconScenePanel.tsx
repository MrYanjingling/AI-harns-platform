import {
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  Eye,
  EyeOff,
  Folder,
  Layers,
  Lock,
  Pencil,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  Unlock,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import type {
  AnimationEasing,
  CustomProperty,
  CustomPropertyType,
  Node2D,
  NodeAnimation,
  NodeAnimationFrame,
  NodeAnimationType,
} from '@twin-studio/schema'

type SceneTab = 'list' | 'state' | 'props' | 'anim'

const PROP_TYPE_OPTIONS: Array<{ value: CustomPropertyType; label: string }> = [
  { value: 'string', label: '字符串' },
  { value: 'number', label: '数字' },
  { value: 'int', label: '整数' },
  { value: 'boolean', label: '布尔' },
  { value: 'color', label: '颜色' },
  { value: 'percentage', label: '百分比' },
  { value: 'opacity', label: '透明度' },
  { value: 'angle', label: '角度 (°)' },
  { value: 'enum', label: '枚举' },
  { value: 'stringArray', label: '字符串数组' },
  { value: 'object', label: '对象 (JSON)' },
]

const ACCESS_TYPE_OPTIONS: Array<{ value: 'input' | 'output' | 'inout'; label: string }> = [
  { value: 'inout', label: '读写' },
  { value: 'input', label: '输入' },
  { value: 'output', label: '输出' },
]

const ANIM_TYPE_OPTIONS: Array<{ value: NodeAnimationType; label: string }> = [
  { value: 'rotation', label: '旋转' },
  { value: 'blink', label: '闪烁' },
  { value: 'blend', label: '染色' },
  { value: 'scale', label: '缩放' },
  { value: 'heartbeat', label: '心跳' },
  { value: 'throb', label: '跳动' },
  { value: 'position', label: '位移' },
  { value: 'flow', label: '流动' },
  { value: 'custom', label: '动画帧 (关键帧)' },
]

const EASING_OPTIONS: Array<{ value: AnimationEasing; label: string }> = [
  { value: 'linear', label: '匀速运动' },
  { value: 'easeIn', label: '加速运动' },
  { value: 'easeOut', label: '减速运动' },
  { value: 'easeInOut', label: '缓入缓出' },
]

function defaultValueForPropType(type: CustomPropertyType): string | number | boolean {
  if (type === 'boolean') return false
  if (type === 'number' || type === 'int' || type === 'angle') return 0
  if (type === 'percentage') return 50
  if (type === 'opacity') return 1
  if (type === 'color') return '#38bdf8'
  if (type === 'stringArray') return '[]'
  if (type === 'object') return '{}'
  return ''
}

function getStateValue(state: { value?: string; name: string }): string {
  return (state.value ?? '').trim() || state.name
}

function createDefaultAnimation(index: number, defaultTargetId?: string): NodeAnimation {
  return {
    id: `anim-${Date.now().toString(36)}`,
    name: `旋转 ${index + 1}`,
    type: 'rotation',
    enabled: true,
    targetNodeId: defaultTargetId,
    triggerMode: 'auto',
    durationMs: 1200,
    easing: 'linear',
    loop: 'infinite',
    retrace: false,
    startValue: 0,
    endValue: 360,
  }
}

function SceneModal({
  title,
  onClose,
  onConfirm,
  confirmText = '确定',
  error,
  children,
}: {
  title: string
  onClose: () => void
  onConfirm: () => void
  confirmText?: string
  error?: string | null
  children: ReactNode
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
          <span className="font-semibold text-slate-100">{title}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">{children}</div>
        {error ? (
          <div className="border-t border-red-900/60 bg-red-950/40 px-4 py-1.5 text-[11px] text-red-300">
            {error}
          </div>
        ) : null}
        <div className="flex items-center justify-end gap-2 border-t border-slate-800 px-4 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-300 hover:bg-slate-700"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-sky-600 px-3.5 py-1 text-xs font-medium text-white hover:bg-sky-500"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

interface StateDraft {
  id: string | null
  oldValue: string
  name: string
  value: string
  description: string
  isDefault: boolean
}

interface PropDraft {
  editIndex: number | null
  prop: CustomProperty
}

interface AnimDraft {
  editId: string | null
  anim: NodeAnimation
}

export function IconScenePanel({
  onClose,
  onDragHeaderMouseDown,
}: {
  onClose?: () => void
  onDragHeaderMouseDown?: (e: React.MouseEvent) => void
}) {
  const [tab, setTab] = useState<SceneTab>('list')
  const [query, setQuery] = useState('')
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})

  // 弹窗草稿状态（点击 + 或编辑时弹出）
  const [stateDraft, setStateDraft] = useState<StateDraft | null>(null)
  const [propDraft, setPropDraft] = useState<PropDraft | null>(null)
  const [animDraft, setAnimDraft] = useState<AnimDraft | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)

  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const selectedIds = useStudioStore((s) => s.selectedIds)
  const setSelectedId = useStudioStore((s) => s.setSelectedId)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)
  const deleteNode2D = useStudioStore((s) => s.deleteNode2D)
  const groupSelected = useStudioStore((s) => s.groupSelected)
  const ungroupSelected = useStudioStore((s) => s.ungroupSelected)
  const showToast = useStudioStore((s) => s.showToast)

  const asset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const activeIconState = useResourceStore((s) => s.activeIconState)
  const setActiveIconState = useResourceStore((s) => s.setActiveIconState)
  const playingAnimId = useResourceStore((s) => s.playingAnimId)
  const setPlayingAnimId = useResourceStore((s) => s.setPlayingAnimId)

  if (!asset) return null

  const defaultStateId = asset.defaultStateId ?? asset.states[0]?.id

  // === 状态弹窗保存 ===
  const openCreateState = () => {
    setModalError(null)
    setStateDraft({
      id: null,
      oldValue: '',
      name: '',
      value: '',
      description: '',
      isDefault: asset.states.length === 0,
    })
  }

  const openEditState = (stateId: string) => {
    const st = asset.states.find((s) => s.id === stateId)
    if (!st) return
    const val = getStateValue(st)
    setModalError(null)
    setStateDraft({
      id: st.id,
      oldValue: val,
      name: st.name,
      value: val,
      description: st.description ?? '',
      isDefault: defaultStateId === st.id,
    })
  }

  const saveStateDraft = () => {
    if (!stateDraft) return
    const name = stateDraft.name.trim()
    if (!name) {
      setModalError('状态名称不能为空')
      return
    }
    const val = stateDraft.value.trim() || name
    const duplicated = asset.states.some((s) => s.id !== stateDraft.id && getStateValue(s) === val)
    if (duplicated) {
      setModalError('状态标识重复')
      return
    }
    if (stateDraft.id) {
      const nextStates = asset.states.map((s) =>
        s.id === stateDraft.id
          ? { ...s, name, value: val, description: stateDraft.description.trim() || undefined }
          : s,
      )
      updateAsset(asset.id, {
        states: nextStates,
        defaultStateId: stateDraft.isDefault ? stateDraft.id : asset.defaultStateId,
      })
      if (stateDraft.oldValue && stateDraft.oldValue !== val) {
        for (const n of doc.nodes2d) {
          if (n.state === stateDraft.oldValue) updateNode2D(n.id, { state: val })
        }
        if (activeIconState === stateDraft.oldValue) setActiveIconState(val)
      }
    } else {
      const id = `st-${Date.now().toString(36)}`
      updateAsset(asset.id, {
        states: [
          ...asset.states,
          { id, name, value: val, description: stateDraft.description.trim() || undefined },
        ],
        defaultStateId: stateDraft.isDefault || !asset.defaultStateId ? id : asset.defaultStateId,
      })
    }
    setStateDraft(null)
    setModalError(null)
  }

  const removeState = (stateId: string) => {
    const target = asset.states.find((s) => s.id === stateId)
    const targetVal = target ? getStateValue(target) : ''
    const nextStates = asset.states.filter((s) => s.id !== stateId)
    updateAsset(asset.id, {
      states: nextStates,
      defaultStateId: defaultStateId === stateId ? nextStates[0]?.id : asset.defaultStateId,
    })
    for (const n of doc.nodes2d) {
      if (n.state && n.state === targetVal) updateNode2D(n.id, { state: '' })
    }
    if (activeIconState === targetVal) setActiveIconState(null)
    showToast(`已删除状态「${target?.name ?? ''}」，对应图元已保留为默认状态`)
  }

  // === 属性弹窗保存 ===
  const openCreateProp = () => {
    setModalError(null)
    setPropDraft({
      editIndex: null,
      prop: {
        key: '',
        label: '',
        type: 'string',
        value: '',
        bindable: true,
        accessType: 'inout',
        group: '',
        description: '',
      },
    })
  }

  const openEditProp = (index: number) => {
    const target = asset.dataBindings[index]
    if (!target) return
    setModalError(null)
    setPropDraft({
      editIndex: index,
      prop: { ...target, enumOptions: target.enumOptions ? [...target.enumOptions] : undefined },
    })
  }

  const savePropDraft = () => {
    if (!propDraft) return
    const key = propDraft.prop.key.trim()
    if (!key) {
      setModalError('属性名不能为空')
      return
    }
    const duplicated = asset.dataBindings.some((p, i) => i !== propDraft.editIndex && p.key === key)
    if (duplicated) {
      setModalError('属性名已存在')
      return
    }
    const normalized: CustomProperty = {
      ...propDraft.prop,
      key,
      label: propDraft.prop.label.trim() || key,
    }
    const next =
      propDraft.editIndex !== null
        ? asset.dataBindings.map((p, i) => (i === propDraft.editIndex ? normalized : p))
        : [...asset.dataBindings, normalized]
    updateAsset(asset.id, { dataBindings: next })
    setPropDraft(null)
    setModalError(null)
  }

  const removeProperty = (index: number) => {
    updateAsset(asset.id, {
      dataBindings: asset.dataBindings.filter((_, i) => i !== index),
    })
  }

  // === 动画弹窗保存 ===
  const openCreateAnim = () => {
    setModalError(null)
    setAnimDraft({
      editId: null,
      anim: createDefaultAnimation(asset.animBindings.length, selectedId ?? undefined),
    })
  }

  const openEditAnim = (animId: string) => {
    const target = asset.animBindings.find((a) => a.id === animId)
    if (!target) return
    setModalError(null)
    setAnimDraft({
      editId: target.id,
      anim: structuredClone(target),
    })
  }

  const saveAnimDraft = () => {
    if (!animDraft) return
    const name = animDraft.anim.name.trim()
    if (!name) {
      setModalError('动画名称不能为空')
      return
    }
    const normalized: NodeAnimation = { ...animDraft.anim, name }
    const next = animDraft.editId
      ? asset.animBindings.map((a) => (a.id === animDraft.editId ? normalized : a))
      : [...asset.animBindings, normalized]
    updateAsset(asset.id, { animBindings: next })
    setAnimDraft(null)
    setModalError(null)
  }

  const removeAnimation = (animId: string) => {
    if (playingAnimId === animId) setPlayingAnimId(null)
    updateAsset(asset.id, {
      animBindings: asset.animBindings.filter((a) => a.id !== animId),
    })
  }

  const patchDraftAnim = (patch: Partial<NodeAnimation>) => {
    setAnimDraft((prev) => (prev ? { ...prev, anim: { ...prev.anim, ...patch } } : null))
  }

  const addDraftFrame = () => {
    if (!animDraft) return
    const nextFrame: NodeAnimationFrame = {
      id: `fr-${Date.now().toString(36)}`,
      durationMs: 600,
      easing: 'linear',
      attrs: { opacity: 1, rotation: 0, scale: 1 },
    }
    patchDraftAnim({ frames: [...(animDraft.anim.frames ?? []), nextFrame] })
  }

  const updateDraftFrame = (frameId: string, patch: Partial<NodeAnimationFrame>) => {
    if (!animDraft) return
    patchDraftAnim({
      frames: (animDraft.anim.frames ?? []).map((f) => (f.id === frameId ? { ...f, ...patch } : f)),
    })
  }

  const removeDraftFrame = (frameId: string) => {
    if (!animDraft) return
    patchDraftAnim({
      frames: (animDraft.anim.frames ?? []).filter((f) => f.id !== frameId),
    })
  }

  // === 列表树构建 ===
  const q = query.trim()
  const filtered2d = doc.nodes2d.filter((n) => !q || n.name.toLowerCase().includes(q.toLowerCase()))
  const ordered2d = (() => {
    if (q) return filtered2d.map((node) => ({ node, depth: 0, childCount: 0 }))
    const childMap = new Map<string, Node2D[]>()
    for (const n of doc.nodes2d) {
      if (!n.parentId) continue
      const list = childMap.get(n.parentId) ?? []
      list.push(n)
      childMap.set(n.parentId, list)
    }
    const result: Array<{ node: Node2D; depth: number; childCount: number }> = []
    const visited = new Set<string>()
    const visit = (node: Node2D, depth: number) => {
      if (visited.has(node.id)) return
      visited.add(node.id)
      const children = childMap.get(node.id) ?? []
      result.push({ node, depth, childCount: children.length })
      if (!collapsedGroups[node.id]) {
        for (const child of children) visit(child, depth + 1)
      }
    }
    for (const n of doc.nodes2d) {
      if (!n.parentId || !doc.nodes2d.some((p) => p.id === n.parentId)) visit(n, 0)
    }
    return result
  })()

  const selectedGroup =
    selectedId != null && doc.nodes2d.some((n) => n.id === selectedId && n.type === 'group2d')

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden bg-slate-900/95 text-xs">
      <div
        onMouseDown={onDragHeaderMouseDown}
        className="flex cursor-move items-center justify-between border-b border-slate-800 bg-slate-950/80 px-3 py-2 font-medium text-slate-200 select-none"
      >
        <span className="flex items-center gap-1.5">
          <Layers className="size-3.5 text-sky-400" />
          场景
          <span className="text-[10px] font-normal text-slate-500">({doc.nodes2d.length})</span>
        </span>
        {onClose ? (
          <button
            type="button"
            title="关闭场景面板"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={onClose}
            className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-4 border-b border-slate-800">
        {(
          [
            ['list', '列表'],
            ['state', '状态'],
            ['props', '属性'],
            ['anim', '动画'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`py-2 text-[11px] font-medium ${
              tab === key
                ? 'border-b-2 border-sky-500 text-sky-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. 列表 Tab */}
      {tab === 'list' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="space-y-1.5 border-b border-slate-800 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索图标节点… (Shift 多选)"
                className="w-full rounded border border-slate-700 bg-slate-950 py-1 pr-2 pl-7 text-xs text-slate-200 outline-none focus:border-sky-500"
              />
            </div>
            {activeIconState ? (
              <div className="flex items-center justify-between rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-200">
                <span>状态视图：{activeIconState}</span>
                <button
                  type="button"
                  onClick={() => setActiveIconState(null)}
                  className="text-sky-300 hover:underline"
                >
                  显示全部
                </button>
              </div>
            ) : null}
            {selectedIds.length >= 2 || selectedGroup ? (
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
                {selectedGroup ? (
                  <button
                    type="button"
                    onClick={ungroupSelected}
                    className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200 hover:border-sky-500"
                  >
                    解组
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <ul className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
            {ordered2d.map(({ node, depth, childCount }) => {
              const isGroup = node.type === 'group2d'
              const collapsed = Boolean(collapsedGroups[node.id])
              const hiddenByState = Boolean(activeIconState && node.state && node.state !== activeIconState)
              return (
                <li
                  key={node.id}
                  style={{ paddingLeft: `${8 + depth * 14}px` }}
                  className={`group flex items-center gap-1 rounded py-1.5 pr-2 ${
                    selectedId === node.id || selectedIds.includes(node.id)
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'text-slate-300 hover:bg-slate-800'
                  } ${hiddenByState ? 'opacity-45' : ''}`}
                >
                  {isGroup && childCount > 0 ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setCollapsedGroups((prev) => ({ ...prev, [node.id]: !prev[node.id] }))
                      }}
                      className="rounded p-0.5 text-slate-400 hover:text-white"
                    >
                      {collapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={(e) => setSelectedId(node.id, Boolean(e.shiftKey || e.ctrlKey || e.metaKey))}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                  >
                    {isGroup ? (
                      <Folder className="size-3.5 shrink-0 text-amber-400" />
                    ) : (
                      <Circle className="size-3 shrink-0 text-sky-400" />
                    )}
                    <span className="truncate">{node.name}</span>
                    {node.state ? (
                      <span className="shrink-0 rounded bg-amber-500/15 px-1 py-0.5 text-[9px] text-amber-300">
                        {node.state}
                      </span>
                    ) : null}
                    {isGroup && childCount > 0 ? (
                      <span className="text-[10px] text-slate-500">({childCount})</span>
                    ) : null}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNode2D(node.id, { visible: !node.visible })}
                    className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                  >
                    {node.visible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNode2D(node.id, { locked: !node.locked })}
                    className="rounded p-0.5 text-slate-500 hover:text-slate-200"
                  >
                    {node.locked ? <Lock className="size-3 text-amber-400" /> : <Unlock className="size-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNode2D(node.id)}
                    className="hidden rounded p-0.5 text-slate-500 hover:text-red-400 group-hover:block"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {/* 2. 状态 Tab：默认直接查看全部状态，点击右上角 + 弹出新增/编辑窗 */}
      {tab === 'state' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 px-2.5 py-2">
            <span className="text-[11px] font-medium text-slate-300">
              全部状态 <span className="text-slate-500">({asset.states.length})</span>
            </span>
            <div className="flex items-center gap-1">
              {activeIconState !== null ? (
                <button
                  type="button"
                  onClick={() => setActiveIconState(null)}
                  className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-slate-700"
                >
                  全部
                </button>
              ) : null}
              <button
                type="button"
                title="新增状态"
                onClick={openCreateState}
                className="flex size-6 items-center justify-center rounded border border-slate-700 bg-slate-800 text-sky-400 hover:border-sky-500 hover:bg-sky-600 hover:text-white"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5">
            {asset.states.length === 0 ? (
              <div className="mt-4 rounded border border-dashed border-slate-800 px-3 py-5 text-center text-[11px] text-slate-500">
                暂无状态，点击右上角 <strong className="text-sky-400">+</strong> 添加
              </div>
            ) : (
              <ul className="space-y-1">
                {asset.states.map((state) => {
                  const stateVal = getStateValue(state)
                  const isActive = activeIconState === stateVal
                  const boundCount = doc.nodes2d.filter((n) => n.state === stateVal).length
                  return (
                    <li
                      key={state.id}
                      onClick={() => setActiveIconState(isActive ? null : stateVal)}
                      className={`group flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1.5 transition-colors ${
                        isActive
                          ? 'border-sky-500 bg-sky-500/15 text-sky-200'
                          : 'border-slate-800/80 bg-slate-950/60 text-slate-200 hover:border-slate-700 hover:bg-slate-800/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="icon-default-state"
                        checked={defaultStateId === state.id}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => updateAsset(asset.id, { defaultStateId: state.id })}
                        title="设为默认状态"
                        className="shrink-0 accent-sky-500"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-[11px] font-medium">{state.name}</span>
                          {defaultStateId === state.id ? (
                            <span className="shrink-0 rounded bg-sky-500/20 px-1 text-[9px] text-sky-300">
                              默认
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <span className="truncate font-mono">{stateVal}</span>
                          <span>·</span>
                          <span>{boundCount} 图元</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        title="编辑状态"
                        onClick={(e) => {
                          e.stopPropagation()
                          openEditState(state.id)
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300 group-hover:block"
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="删除状态"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeState(state.id)
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400 group-hover:block"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {/* 3. 属性 Tab：默认直接查看全部属性，点击右上角 + 弹出新增/编辑窗 */}
      {tab === 'props' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 px-2.5 py-2">
            <span className="text-[11px] font-medium text-slate-300">
              全部属性 <span className="text-slate-500">({asset.dataBindings.length})</span>
            </span>
            <button
              type="button"
              title="新增属性"
              onClick={openCreateProp}
              className="flex size-6 items-center justify-center rounded border border-slate-700 bg-slate-800 text-sky-400 hover:border-sky-500 hover:bg-sky-600 hover:text-white"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5">
            {asset.dataBindings.length === 0 ? (
              <div className="mt-4 rounded border border-dashed border-slate-800 px-3 py-5 text-center text-[11px] text-slate-500">
                暂无属性，点击右上角 <strong className="text-sky-400">+</strong> 添加
              </div>
            ) : (
              <ul className="space-y-1">
                {asset.dataBindings.map((prop, index) => {
                  const typeLabel = PROP_TYPE_OPTIONS.find((o) => o.value === prop.type)?.label ?? prop.type
                  return (
                    <li
                      key={`${prop.key}-${index}`}
                      onClick={() => openEditProp(index)}
                      className="group flex cursor-pointer items-center gap-1.5 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1.5 hover:border-slate-700 hover:bg-slate-800/60"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-[11px] font-medium text-slate-200">
                            {prop.label || prop.key}
                          </span>
                          <span className="shrink-0 rounded bg-slate-800 px-1 text-[9px] text-sky-300">
                            {typeLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <code className="truncate font-mono text-slate-400">{prop.key}</code>
                          <span>=</span>
                          {prop.type === 'color' ? (
                            <span
                              className="inline-block size-2.5 rounded-xs border border-slate-600"
                              style={{ backgroundColor: String(prop.value) }}
                            />
                          ) : null}
                          <span className="truncate text-slate-300">{String(prop.value)}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        title="复制属性名"
                        onClick={(e) => {
                          e.stopPropagation()
                          void navigator.clipboard?.writeText(`a:${prop.key}`)
                          showToast(`已复制属性名 a:${prop.key}`)
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300 group-hover:block"
                      >
                        <Copy className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="编辑属性"
                        onClick={(e) => {
                          e.stopPropagation()
                          openEditProp(index)
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300 group-hover:block"
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="删除属性"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeProperty(index)
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400 group-hover:block"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {/* 4. 动画 Tab：默认直接查看全部动画，点击右上角 + 弹出新增/编辑窗 */}
      {tab === 'anim' ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 px-2.5 py-2">
            <span className="text-[11px] font-medium text-slate-300">
              全部动画 <span className="text-slate-500">({asset.animBindings.length})</span>
            </span>
            <div className="flex items-center gap-1">
              {playingAnimId ? (
                <button
                  type="button"
                  onClick={() => setPlayingAnimId(null)}
                  className="flex items-center gap-0.5 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] text-red-300 hover:bg-red-500/30"
                >
                  <Square className="size-2.5" /> 停止
                </button>
              ) : null}
              <button
                type="button"
                title="新增动画"
                onClick={openCreateAnim}
                className="flex size-6 items-center justify-center rounded border border-slate-700 bg-slate-800 text-sky-400 hover:border-sky-500 hover:bg-sky-600 hover:text-white"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5">
            {asset.animBindings.length === 0 ? (
              <div className="mt-4 rounded border border-dashed border-slate-800 px-3 py-5 text-center text-[11px] text-slate-500">
                暂无动画，点击右上角 <strong className="text-sky-400">+</strong> 添加
              </div>
            ) : (
              <ul className="space-y-1">
                {asset.animBindings.map((anim) => {
                  const isPlaying = playingAnimId === anim.id
                  const typeLabel = ANIM_TYPE_OPTIONS.find((o) => o.value === anim.type)?.label ?? anim.type
                  const targetNode = anim.targetNodeId
                    ? doc.nodes2d.find((n) => n.id === anim.targetNodeId)?.name
                    : '全部节点'
                  return (
                    <li
                      key={anim.id}
                      onClick={() => openEditAnim(anim.id)}
                      className={`group flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1.5 transition-colors ${
                        isPlaying
                          ? 'border-emerald-500/70 bg-emerald-950/25'
                          : 'border-slate-800/80 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-800/60'
                      }`}
                    >
                      <button
                        type="button"
                        title={isPlaying ? '停止预览' : '在画布实时预览'}
                        onClick={(e) => {
                          e.stopPropagation()
                          setPlayingAnimId(isPlaying ? null : anim.id)
                        }}
                        className={`shrink-0 rounded p-1 ${
                          isPlaying
                            ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-emerald-300'
                        }`}
                      >
                        {isPlaying ? <Square className="size-3" /> : <Play className="size-3" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-[11px] font-medium text-slate-200">{anim.name}</span>
                          <span className="shrink-0 rounded bg-slate-800 px-1 text-[9px] text-sky-300">
                            {typeLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          <span className="truncate">{targetNode ?? '全部节点'}</span>
                          <span>·</span>
                          <span>
                            {anim.type === 'custom'
                              ? `${(anim.frames ?? []).length} 帧`
                              : `${anim.durationMs}ms`}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        title="编辑动画"
                        onClick={(e) => {
                          e.stopPropagation()
                          openEditAnim(anim.id)
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300 group-hover:block"
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="删除动画"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeAnimation(anim.id)
                        }}
                        className="hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-red-400 group-hover:block"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {/* === 状态弹窗 === */}
      {stateDraft ? (
        <SceneModal
          title={stateDraft.id ? '编辑图标状态' : '新增图标状态'}
          onClose={() => {
            setStateDraft(null)
            setModalError(null)
          }}
          onConfirm={saveStateDraft}
          error={modalError}
        >
          <label className="block space-y-1">
            <span className="text-[11px] text-slate-400">状态名称 *</span>
            <input
              autoFocus
              value={stateDraft.name}
              onChange={(e) => {
                setStateDraft({ ...stateDraft, name: e.target.value })
                if (modalError) setModalError(null)
              }}
              placeholder="如：运行态 / 告警态 / 停机"
              className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] text-slate-400">状态标识（选填，留空默认同名称）</span>
            <input
              value={stateDraft.value}
              onChange={(e) => {
                setStateDraft({ ...stateDraft, value: e.target.value })
                if (modalError) setModalError(null)
              }}
              placeholder="如：running / alarm / stop"
              className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] text-slate-400">描述</span>
            <textarea
              rows={2}
              value={stateDraft.description}
              onChange={(e) => setStateDraft({ ...stateDraft, description: e.target.value })}
              placeholder="说明该状态对应的业务含义或外观特征"
              className="w-full resize-none rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
          <label className="flex items-center gap-2 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={stateDraft.isDefault}
              onChange={(e) => setStateDraft({ ...stateDraft, isDefault: e.target.checked })}
              className="accent-sky-500"
            />
            设为默认初始状态
          </label>
        </SceneModal>
      ) : null}

      {/* === 属性弹窗 === */}
      {propDraft ? (
        <SceneModal
          title={propDraft.editIndex !== null ? '编辑图标属性' : '新增图标属性'}
          onClose={() => {
            setPropDraft(null)
            setModalError(null)
          }}
          onConfirm={savePropDraft}
          error={modalError}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">属性名 (attr) *</span>
              <input
                autoFocus
                value={propDraft.prop.key}
                onChange={(e) => {
                  setPropDraft({ ...propDraft, prop: { ...propDraft.prop, key: e.target.value } })
                  if (modalError) setModalError(null)
                }}
                placeholder="如：running / temp"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">显示名</span>
              <input
                value={propDraft.prop.label}
                onChange={(e) =>
                  setPropDraft({ ...propDraft, prop: { ...propDraft.prop, label: e.target.value } })
                }
                placeholder="如：运行状态"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">值类型</span>
              <select
                value={propDraft.prop.type}
                onChange={(e) => {
                  const nextType = e.target.value as CustomPropertyType
                  setPropDraft({
                    ...propDraft,
                    prop: {
                      ...propDraft.prop,
                      type: nextType,
                      value: defaultValueForPropType(nextType),
                      enumOptions:
                        nextType === 'enum' && !propDraft.prop.enumOptions?.length
                          ? ['正常', '预警', '告警']
                          : propDraft.prop.enumOptions,
                    },
                  })
                }}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                {PROP_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">访问类型</span>
              <select
                value={propDraft.prop.accessType ?? 'inout'}
                onChange={(e) =>
                  setPropDraft({
                    ...propDraft,
                    prop: {
                      ...propDraft.prop,
                      accessType: e.target.value as 'input' | 'output' | 'inout',
                    },
                  })
                }
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                {ACCESS_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-slate-400">默认值</span>
            {propDraft.prop.type === 'boolean' ? (
              <label className="flex items-center gap-2 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200">
                <input
                  type="checkbox"
                  checked={Boolean(propDraft.prop.value)}
                  onChange={(e) =>
                    setPropDraft({
                      ...propDraft,
                      prop: { ...propDraft.prop, value: e.target.checked },
                    })
                  }
                  className="accent-sky-500"
                />
                <span>{propDraft.prop.value ? 'true（开启）' : 'false（关闭）'}</span>
              </label>
            ) : propDraft.prop.type === 'color' ? (
              <div className="flex items-center gap-2 rounded border border-slate-700 bg-slate-950 px-2.5 py-1">
                <input
                  type="color"
                  value={
                    typeof propDraft.prop.value === 'string' && propDraft.prop.value.startsWith('#')
                      ? propDraft.prop.value
                      : '#38bdf8'
                  }
                  onChange={(e) =>
                    setPropDraft({
                      ...propDraft,
                      prop: { ...propDraft.prop, value: e.target.value },
                    })
                  }
                  className="h-6 w-12 cursor-pointer rounded border border-slate-700 bg-transparent"
                />
                <span className="font-mono text-slate-300">{String(propDraft.prop.value)}</span>
              </div>
            ) : propDraft.prop.type === 'enum' ? (
              <select
                value={String(propDraft.prop.value)}
                onChange={(e) =>
                  setPropDraft({
                    ...propDraft,
                    prop: { ...propDraft.prop, value: e.target.value },
                  })
                }
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                {(propDraft.prop.enumOptions ?? []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : propDraft.prop.type === 'number' ||
              propDraft.prop.type === 'int' ||
              propDraft.prop.type === 'percentage' ||
              propDraft.prop.type === 'opacity' ||
              propDraft.prop.type === 'angle' ? (
              <input
                type="number"
                step={propDraft.prop.type === 'opacity' ? 0.05 : propDraft.prop.type === 'int' ? 1 : 0.1}
                value={Number(propDraft.prop.value) || 0}
                onChange={(e) =>
                  setPropDraft({
                    ...propDraft,
                    prop: { ...propDraft.prop, value: Number(e.target.value) },
                  })
                }
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            ) : (
              <input
                value={String(propDraft.prop.value)}
                onChange={(e) =>
                  setPropDraft({
                    ...propDraft,
                    prop: { ...propDraft.prop, value: e.target.value },
                  })
                }
                placeholder="输入默认值"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            )}
          </div>

          {propDraft.prop.type === 'enum' ? (
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">枚举项（逗号分隔）</span>
              <input
                value={(propDraft.prop.enumOptions ?? []).join(', ')}
                onChange={(e) => {
                  const opts = e.target.value
                    .split(/[,，]/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                  setPropDraft({
                    ...propDraft,
                    prop: { ...propDraft.prop, enumOptions: opts },
                  })
                }}
                placeholder="正常, 预警, 告警"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            </label>
          ) : null}

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">分组</span>
              <input
                value={propDraft.prop.group ?? ''}
                onChange={(e) =>
                  setPropDraft({ ...propDraft, prop: { ...propDraft.prop, group: e.target.value } })
                }
                placeholder="可选分组，如：基础"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">描述</span>
              <input
                value={propDraft.prop.description ?? ''}
                onChange={(e) =>
                  setPropDraft({
                    ...propDraft,
                    prop: { ...propDraft.prop, description: e.target.value },
                  })
                }
                placeholder="属性用途说明"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            </label>
          </div>
        </SceneModal>
      ) : null}

      {/* === 动画弹窗 === */}
      {animDraft ? (
        <SceneModal
          title={animDraft.editId ? '编辑图标动画' : '新增图标动画'}
          onClose={() => {
            setAnimDraft(null)
            setModalError(null)
          }}
          onConfirm={saveAnimDraft}
          error={modalError}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">动画名称 *</span>
              <input
                autoFocus
                value={animDraft.anim.name}
                onChange={(e) => {
                  patchDraftAnim({ name: e.target.value })
                  if (modalError) setModalError(null)
                }}
                placeholder="如：叶轮旋转"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">作用节点</span>
              <select
                value={animDraft.anim.targetNodeId ?? ''}
                onChange={(e) => patchDraftAnim({ targetNodeId: e.target.value || undefined })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                <option value="">全部节点</option>
                {doc.nodes2d.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">动画类型</span>
              <select
                value={animDraft.anim.type}
                onChange={(e) => {
                  const nextType = e.target.value as NodeAnimationType
                  patchDraftAnim({
                    type: nextType,
                    retrace:
                      nextType === 'blink' ||
                      nextType === 'blend' ||
                      nextType === 'heartbeat' ||
                      nextType === 'scale',
                    startValue:
                      nextType === 'rotation'
                        ? 0
                        : nextType === 'blink'
                          ? 1
                          : nextType === 'scale' || nextType === 'heartbeat'
                            ? 1
                            : 0,
                    endValue:
                      nextType === 'rotation'
                        ? 360
                        : nextType === 'blink'
                          ? 0.2
                          : nextType === 'scale' || nextType === 'heartbeat'
                            ? 1.15
                            : 1,
                    startColor: nextType === 'blend' ? '#38bdf8' : animDraft.anim.startColor,
                    endColor: nextType === 'blend' ? '#ef4444' : animDraft.anim.endColor,
                    offsetX: nextType === 'position' ? 24 : 0,
                    offsetY: nextType === 'throb' ? -10 : 0,
                    flowSpeed: nextType === 'flow' ? 20 : animDraft.anim.flowSpeed,
                    frames:
                      nextType === 'custom' && !animDraft.anim.frames?.length
                        ? [
                            { id: `fr-${Date.now().toString(36)}-1`, durationMs: 600, easing: 'easeOut', attrs: { opacity: 0.4, rotation: 15, scale: 1 } },
                            { id: `fr-${Date.now().toString(36)}-2`, durationMs: 600, easing: 'easeIn', attrs: { opacity: 1, rotation: 0, scale: 1 } },
                          ]
                        : animDraft.anim.frames,
                  })
                }}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                {ANIM_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">触发方式</span>
              <select
                value={animDraft.anim.triggerMode}
                onChange={(e) =>
                  patchDraftAnim({ triggerMode: e.target.value as NodeAnimation['triggerMode'] })
                }
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                <option value="auto">自动播放</option>
                <option value="manual">手动触发</option>
                <option value="expression">表达式触发</option>
              </select>
            </label>
          </div>

          {animDraft.anim.triggerMode === 'expression' ? (
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">触发表达式</span>
              <input
                value={animDraft.anim.expression ?? ''}
                onChange={(e) => patchDraftAnim({ expression: e.target.value })}
                placeholder="如：a:running == true"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-emerald-300"
              />
            </label>
          ) : null}

          {animDraft.anim.type !== 'custom' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">时长 (ms)</span>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={animDraft.anim.durationMs}
                  onChange={(e) =>
                    patchDraftAnim({ durationMs: Math.max(100, Number(e.target.value) || 1000) })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">运动方式</span>
                <select
                  value={animDraft.anim.easing ?? 'linear'}
                  onChange={(e) => patchDraftAnim({ easing: e.target.value as AnimationEasing })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                >
                  {EASING_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}

          {/* 类型专属参数 */}
          {animDraft.anim.type === 'rotation' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">起始角度 (°)</span>
                <input
                  type="number"
                  value={animDraft.anim.startValue ?? 0}
                  onChange={(e) => patchDraftAnim({ startValue: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">结束角度 (°)</span>
                <input
                  type="number"
                  value={animDraft.anim.endValue ?? 360}
                  onChange={(e) => patchDraftAnim({ endValue: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
            </div>
          ) : null}

          {animDraft.anim.type === 'blink' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">起始透明度</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.1}
                  value={animDraft.anim.startValue ?? 1}
                  onChange={(e) => patchDraftAnim({ startValue: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">结束透明度</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.1}
                  value={animDraft.anim.endValue ?? 0.2}
                  onChange={(e) => patchDraftAnim({ endValue: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
            </div>
          ) : null}

          {animDraft.anim.type === 'blend' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex items-center justify-between rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5">
                <span className="text-[11px] text-slate-400">起始染色</span>
                <input
                  type="color"
                  value={animDraft.anim.startColor ?? '#38bdf8'}
                  onChange={(e) => patchDraftAnim({ startColor: e.target.value })}
                  className="h-6 w-10 rounded border border-slate-700 bg-transparent"
                />
              </label>
              <label className="flex items-center justify-between rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5">
                <span className="text-[11px] text-slate-400">结束染色</span>
                <input
                  type="color"
                  value={animDraft.anim.endColor ?? '#ef4444'}
                  onChange={(e) => patchDraftAnim({ endColor: e.target.value })}
                  className="h-6 w-10 rounded border border-slate-700 bg-transparent"
                />
              </label>
            </div>
          ) : null}

          {animDraft.anim.type === 'scale' || animDraft.anim.type === 'heartbeat' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">起始缩放</span>
                <input
                  type="number"
                  min={0.1}
                  step={0.05}
                  value={animDraft.anim.startValue ?? 1}
                  onChange={(e) => patchDraftAnim({ startValue: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">结束缩放</span>
                <input
                  type="number"
                  min={0.1}
                  step={0.05}
                  value={animDraft.anim.endValue ?? 1.15}
                  onChange={(e) => patchDraftAnim({ endValue: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
            </div>
          ) : null}

          {animDraft.anim.type === 'position' || animDraft.anim.type === 'throb' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">X 位移 (px)</span>
                <input
                  type="number"
                  value={animDraft.anim.offsetX ?? 0}
                  onChange={(e) => patchDraftAnim({ offsetX: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Y 位移 (px)</span>
                <input
                  type="number"
                  value={animDraft.anim.offsetY ?? (animDraft.anim.type === 'throb' ? -10 : 0)}
                  onChange={(e) => patchDraftAnim({ offsetY: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
            </div>
          ) : null}

          {animDraft.anim.type === 'flow' ? (
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">流速（偏移 / 秒）</span>
              <input
                type="number"
                value={animDraft.anim.flowSpeed ?? 20}
                onChange={(e) => patchDraftAnim({ flowSpeed: Number(e.target.value) })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            </label>
          ) : null}

          {animDraft.anim.type === 'custom' ? (
            <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-sky-400">
                  动画帧配置 ({(animDraft.anim.frames ?? []).length})
                </span>
                <button
                  type="button"
                  onClick={addDraftFrame}
                  className="flex items-center gap-0.5 rounded bg-sky-600/20 px-2 py-0.5 text-[11px] text-sky-300 hover:bg-sky-600/35"
                >
                  <Plus className="size-3" /> 添加动画帧
                </button>
              </div>
              {(animDraft.anim.frames ?? []).map((frame, fIdx) => (
                <div
                  key={frame.id}
                  className="space-y-1.5 rounded border border-slate-800 bg-slate-900/90 p-2 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-300">第 {fIdx + 1} 帧</span>
                    <button
                      type="button"
                      onClick={() => removeDraftFrame(frame.id)}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-500">时长 (ms)</span>
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={frame.durationMs}
                        onChange={(e) =>
                          updateDraftFrame(frame.id, {
                            durationMs: Math.max(100, Number(e.target.value) || 500),
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-500">运动方式</span>
                      <select
                        value={frame.easing}
                        onChange={(e) =>
                          updateDraftFrame(frame.id, { easing: e.target.value as AnimationEasing })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-200"
                      >
                        {EASING_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-500">旋转 (°)</span>
                      <input
                        type="number"
                        value={Number(frame.attrs.rotation ?? 0)}
                        onChange={(e) =>
                          updateDraftFrame(frame.id, {
                            attrs: { ...frame.attrs, rotation: Number(e.target.value) },
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-500">透明度</span>
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.1}
                        value={Number(frame.attrs.opacity ?? 1)}
                        onChange={(e) =>
                          updateDraftFrame(frame.id, {
                            attrs: { ...frame.attrs, opacity: Number(e.target.value) },
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-slate-500">缩放</span>
                      <input
                        type="number"
                        min={0.1}
                        step={0.1}
                        value={Number(frame.attrs.scale ?? 1)}
                        onChange={(e) =>
                          updateDraftFrame(frame.id, {
                            attrs: { ...frame.attrs, scale: Number(e.target.value) },
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-100"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-300">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={animDraft.anim.enabled !== false}
                onChange={(e) => patchDraftAnim({ enabled: e.target.checked })}
                className="accent-sky-500"
              />
              开启
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={animDraft.anim.loop === 'infinite'}
                onChange={(e) =>
                  patchDraftAnim({ loop: e.target.checked ? 'infinite' : 'once' })
                }
                className="accent-sky-500"
              />
              循环
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={animDraft.anim.retrace}
                onChange={(e) => patchDraftAnim({ retrace: e.target.checked })}
                className="accent-sky-500"
              />
              折返
            </label>
          </div>
        </SceneModal>
      ) : null}
    </aside>
  )
}
