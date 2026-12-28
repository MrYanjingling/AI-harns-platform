import { NumberInput } from '@/components/NumberInput'
import { GradientColorPicker } from '@twin-studio/engine-2d'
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

import {
  getResourceStateValue as getStateValue,
  type AnimationEasing,
  type CustomProperty,
  type CustomPropertyType,
  type Node2D,
  type NodeAnimation,
  type NodeAnimationConditionRow,
  type NodeAnimationFrame,
  type NodeAnimationType,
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
  { value: 'blink', label: '闪烁' },
  { value: 'blend', label: '染色' },
  { value: 'throb', label: '跳动' },
  { value: 'heartbeat', label: '心跳' },
  { value: 'rotation', label: '旋转' },
  { value: 'scale', label: '缩放' },
  { value: 'position', label: '位移' },
  { value: 'flow', label: '流动' },
  { value: 'path', label: '路径' },
  { value: 'custom', label: '自定义' },
]

const ANIM_TRIGGER_OPTIONS: Array<{ value: NodeAnimation['triggerMode']; label: string }> = [
  { value: 'none', label: '无' },
  { value: 'auto', label: '自动播放' },
  { value: 'data', label: '数据驱动' },
]

const ANIM_LOOP_OPTIONS: Array<{ value: NodeAnimation['loop']; label: string }> = [
  { value: 'once', label: '1次' },
  { value: 'infinite', label: '无限' },
]

const FRAME_EASING_OPTIONS: Array<{ value: AnimationEasing; label: string }> = [
  { value: 'linear', label: '匀速运动' },
  { value: 'Quart.easeIn', label: '加速运动' },
  { value: 'Quart.easeOut', label: '减速运动' },
]

const CONDITION_OPERATORS: NodeAnimationConditionRow['operator'][] = ['=', '!=', '<', '<=', '>', '>=']

type IconAnimPropertyDefaults = Pick<
  NodeAnimation,
  | 'durationMs'
  | 'intervalMs'
  | 'direction'
  | 'distance'
  | 'blendColor'
  | 'startValue'
  | 'endValue'
  | 'startColor'
  | 'endColor'
  | 'offsetX'
  | 'offsetY'
  | 'flowSpeed'
  | 'pathNodeId'
  | 'lookAt'
  | 'rotationAttr'
  | 'opacityAttr'
  | 'scaleAttr'
  | 'yAttr'
  | 'blendAttr'
>

function animationPropertyDefaults(type: NodeAnimationType): IconAnimPropertyDefaults {
  if (type === 'heartbeat') {
    return { durationMs: 600, intervalMs: 200, direction: 'v' }
  }
  if (type === 'throb') {
    return { durationMs: 600, intervalMs: 200, distance: 20, direction: 'v' }
  }
  if (type === 'blink') {
    return { durationMs: 1000, intervalMs: 0 }
  }
  if (type === 'blend') {
    return { durationMs: 1000, intervalMs: 0, blendColor: '#ff0000' }
  }
  if (type === 'rotation') {
    return { durationMs: 1000, direction: 'clockwise' }
  }
  if (type === 'scale') {
    return { durationMs: 1000, intervalMs: 0, startValue: 1, endValue: 1.2 }
  }
  if (type === 'position') {
    return { durationMs: 1000, intervalMs: 0, offsetX: 0, offsetY: -20, direction: 'v' }
  }
  if (type === 'flow') {
    return { durationMs: 1000, intervalMs: 0, flowSpeed: 100, direction: 'forward' }
  }
  if (type === 'path') {
    return { durationMs: 1000, intervalMs: 0, direction: 'forward', lookAt: 'top' }
  }
  return { durationMs: 1000, intervalMs: 0 }
}

function createDefaultAnimationFrame(): NodeAnimationFrame {
  return {
    id: `fr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    durationMs: 1000,
    easing: 'linear',
    attrs: {},
    properties: [],
  }
}

function normalizeAnimationFrame(frame: NodeAnimationFrame): NodeAnimationFrame {
  if (frame.properties !== undefined) return frame
  const properties = Object.entries(frame.attrs ?? {}).map(([attr, value], idx) => ({
    id: `fr-prop-${idx}-${Date.now().toString(36)}`,
    attr,
    value,
  }))
  return { ...frame, properties }
}

function normalizeAnimation(anim: NodeAnimation): NodeAnimation {
  const condition =
    anim.triggerMode === 'data'
      ? (anim.condition ?? [])
          .map((group) => group.filter((row) => (row.value1?.trim() ?? '') !== '' || (row.value2?.trim() ?? '') !== ''))
          .filter((group) => group.length > 0)
      : undefined
  const frames = anim.frames?.map((frame) => {
    const properties = (frame.properties ?? []).filter((prop) => prop.attr.trim() !== '')
    const attrs: Record<string, string | number | boolean> = {}
    for (const prop of properties) {
      const num = Number(prop.value)
      attrs[prop.attr] = Number.isFinite(num) ? num : prop.value
    }
    return { ...frame, properties, attrs }
  })
  return {
    ...anim,
    condition: condition && condition.length > 0 ? condition : undefined,
    frames,
  }
}

function createDefaultAnimation(index: number): NodeAnimation {
  void index
  return {
    id: `anim-${Date.now().toString(36)}`,
    name: '未命名',
    type: 'rotation',
    enabled: true,
    triggerMode: 'auto',
    ...animationPropertyDefaults('rotation'),
    easing: 'linear',
    loop: 'infinite',
    retrace: false,
  }
}

function getAnimTriggerDisplay(triggerMode: NodeAnimation['triggerMode']): 'none' | 'auto' | 'data' {
  if (triggerMode === 'manual') return 'none'
  if (triggerMode === 'datasource' || triggerMode === 'expression') return 'data'
  if (triggerMode === 'none' || triggerMode === 'auto' || triggerMode === 'data') return triggerMode
  return 'auto'
}

const MODAL_INPUT_CLS =
  'w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 outline-none focus:border-sky-500'
const MODAL_NUMBER_CLS =
  'w-full rounded border border-slate-700 bg-white px-2.5 py-1.5 text-black outline-none focus:border-sky-500'

function AnimationAttrSelect({
  value,
  properties,
  onChange,
}: {
  value?: string
  properties: CustomProperty[]
  onChange: (value: string | undefined) => void
}) {
  return (
    <select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value || undefined)}
      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
    >
      <option value="">未选择</option>
      {value && !properties.some((prop) => prop.key === value) ? (
        <option value={value}>{value}</option>
      ) : null}
      {properties.map((prop) => (
        <option key={prop.key} value={prop.key}>
          {prop.label || prop.key}
        </option>
      ))}
    </select>
  )
}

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

function SceneModal({
  title,
  onClose,
  onConfirm,
  confirmText = '确定',
  error,
  widthClass = 'max-w-md',
  children,
}: {
  title: string
  onClose: () => void
  onConfirm: () => void
  confirmText?: string
  error?: string | null
  widthClass?: string
  children: ReactNode
}) {
  return createPortal(
    <div
      className="designer-shell fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={`flex max-h-[85vh] w-full ${widthClass} flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl`}>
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
          <div className="border-t border-danger/40 bg-danger/10 px-4 py-1.5 text-[11px] text-danger">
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
  embedded = false,
}: {
  onClose?: () => void
  onDragHeaderMouseDown?: (e: React.MouseEvent) => void
  embedded?: boolean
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
          if (n.state === stateDraft.oldValue) {
            updateNode2D(n.id, { state: val })
          }
        }
        if (activeIconState === stateDraft.oldValue) setActiveIconState(val)
      }
    } else {
      const id = `st-${Date.now().toString(36)}`
      const nextStates = [
        ...asset.states,
        { id, name, value: val, description: stateDraft.description.trim() || undefined },
      ]
      updateAsset(asset.id, {
        states: nextStates,
        defaultStateId: stateDraft.isDefault || !asset.defaultStateId ? id : asset.defaultStateId,
      })
      if (asset.states.length === 0 || stateDraft.isDefault) setActiveIconState(val)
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
    const nextDefaultState =
      nextStates.find((s) => s.id === (defaultStateId === stateId ? nextStates[0]?.id : defaultStateId)) ??
      nextStates[0]
    if (!nextStates.some((s) => getStateValue(s) === activeIconState)) {
      setActiveIconState(nextDefaultState ? getStateValue(nextDefaultState) : null)
    }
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
      anim: createDefaultAnimation(asset.animBindings.length),
    })
  }

  const openEditAnim = (animId: string) => {
    const target = asset.animBindings.find((a) => a.id === animId)
    if (!target) return
    const cloned = structuredClone(target)
    setModalError(null)
    setAnimDraft({
      editId: target.id,
      anim: {
        ...cloned,
        ...(cloned.type === 'custom'
          ? { frames: (cloned.frames ?? []).map(normalizeAnimationFrame) }
          : {}),
      },
    })
  }

  const saveAnimDraft = () => {
    if (!animDraft) return
    const name = animDraft.anim.name.trim()
    if (!name) {
      setModalError('动画名称不能为空')
      return
    }
    if (animDraft.anim.type === 'path' && !animDraft.anim.pathNodeId?.trim()) {
      setModalError('请选择路径节点')
      return
    }
    const normalized: NodeAnimation = normalizeAnimation({ ...animDraft.anim, name })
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

  const changeDraftAnimType = (nextType: NodeAnimationType) => {
    setAnimDraft((prev) => {
      if (!prev) return null
      const nextAnim: NodeAnimation = {
        id: prev.anim.id,
        name: prev.anim.name,
        enabled: prev.anim.enabled,
        triggerMode: prev.anim.triggerMode,
        loop: prev.anim.loop,
        condition: prev.anim.condition,
        retrace: prev.anim.retrace,
        easing: prev.anim.easing,
        type: nextType,
        ...animationPropertyDefaults(nextType),
        ...(nextType === 'custom'
          ? {
              frames:
                prev.anim.type === 'custom' && prev.anim.frames && prev.anim.frames.length > 0
                  ? prev.anim.frames
                  : [createDefaultAnimationFrame()],
            }
          : {}),
      }
      return { ...prev, anim: nextAnim }
    })
  }

  const addConditionGroup = () => {
    if (!animDraft) return
    const nextGroup: NodeAnimationConditionRow[] = [{ value1: '', operator: '=', value2: '' }]
    patchDraftAnim({
      triggerMode: 'data',
      condition: [...(animDraft.anim.condition ?? []), nextGroup],
    })
  }

  const addConditionRow = (groupIndex: number) => {
    if (!animDraft) return
    const groups = animDraft.anim.condition ?? []
    patchDraftAnim({
      triggerMode: 'data',
      condition: groups.map((group, i) =>
        i === groupIndex ? [...group, { value1: '', operator: '=' as const, value2: '' }] : group,
      ),
    })
  }

  const updateConditionRow = (
    groupIndex: number,
    rowIndex: number,
    patch: Partial<NodeAnimationConditionRow>,
  ) => {
    if (!animDraft) return
    const groups = animDraft.anim.condition ?? []
    patchDraftAnim({
      triggerMode: 'data',
      condition: groups.map((group, gi) =>
        gi === groupIndex
          ? group.map((row, ri) => (ri === rowIndex ? { ...row, ...patch } : row))
          : group,
      ),
    })
  }

  const removeConditionRow = (groupIndex: number, rowIndex: number) => {
    if (!animDraft) return
    const groups = animDraft.anim.condition ?? []
    patchDraftAnim({
      triggerMode: 'data',
      condition: groups
        .map((group, gi) => (gi === groupIndex ? group.filter((_, ri) => ri !== rowIndex) : group))
        .filter((group) => group.length > 0),
    })
  }

  const removeConditionGroup = (groupIndex: number) => {
    if (!animDraft) return
    const groups = animDraft.anim.condition ?? []
    patchDraftAnim({
      triggerMode: 'data',
      condition: groups.filter((_, gi) => gi !== groupIndex),
    })
  }

  const addDraftFrame = () => {
    if (!animDraft) return
    patchDraftAnim({ frames: [...(animDraft.anim.frames ?? []), createDefaultAnimationFrame()] })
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

  const addFrameProperty = (frameId: string) => {
    if (!animDraft) return
    const nextFrames = (animDraft.anim.frames ?? []).map((frame) =>
      frame.id === frameId
        ? {
            ...frame,
            properties: [
              ...(frame.properties ?? []),
              {
                id: `fr-prop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                attr: '',
                value: 0,
              },
            ],
          }
        : frame,
    )
    patchDraftAnim({ frames: nextFrames })
  }

  const updateFrameProperty = (
    frameId: string,
    propIndex: number,
    patch: { attr?: string; value?: string | number | boolean },
  ) => {
    if (!animDraft) return
    patchDraftAnim({
      frames: (animDraft.anim.frames ?? []).map((frame) =>
        frame.id === frameId
          ? {
              ...frame,
              properties: (frame.properties ?? []).map((prop, index) =>
                index === propIndex ? { ...prop, ...patch } : prop,
              ),
            }
          : frame,
      ),
    })
  }

  const removeFrameProperty = (frameId: string, propIndex: number) => {
    if (!animDraft) return
    patchDraftAnim({
      frames: (animDraft.anim.frames ?? []).map((frame) =>
        frame.id === frameId
          ? { ...frame, properties: (frame.properties ?? []).filter((_, index) => index !== propIndex) }
          : frame,
      ),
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

  const draftAnimType = animDraft?.anim.type
  const draftAnimTypeLabel =
    ANIM_TYPE_OPTIONS.find((opt) => opt.value === draftAnimType)?.label ?? draftAnimType ?? ''
  const draftTriggerDisplay = animDraft ? getAnimTriggerDisplay(animDraft.anim.triggerMode) : 'auto'
  const draftAssociatedField =
    draftAnimType === 'rotation'
      ? { label: '角度', key: 'rotationAttr' as const }
      : draftAnimType === 'blink'
        ? { label: '透明度', key: 'opacityAttr' as const }
        : draftAnimType === 'heartbeat' || draftAnimType === 'scale'
          ? { label: '缩放', key: 'scaleAttr' as const }
          : draftAnimType === 'throb' || draftAnimType === 'position'
            ? { label: '横/纵坐标', key: 'yAttr' as const }
            : draftAnimType === 'blend'
              ? { label: '颜色', key: 'blendAttr' as const }
              : null

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden bg-slate-900/95 text-xs">
      {!embedded ? (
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
      ) : null}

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
              <div className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-200">
                当前状态：{activeIconState}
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
                      onClick={() => setActiveIconState(stateVal)}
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
                        onChange={() => {
                          updateAsset(asset.id, { defaultStateId: state.id })
                          setActiveIconState(getStateValue(state))
                        }}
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
                  const triggerLabel =
                    ANIM_TRIGGER_OPTIONS.find((o) => o.value === getAnimTriggerDisplay(anim.triggerMode))?.label ?? '无'
                  const loopLabel = ANIM_LOOP_OPTIONS.find((o) => o.value === anim.loop)?.label ?? anim.loop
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
                          <span className="truncate">{triggerLabel}</span>
                          <span>·</span>
                          <span>{loopLabel}</span>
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
                <GradientColorPicker
                  value={typeof propDraft.prop.value === 'string' ? propDraft.prop.value : '#38bdf8'}
                  fallback="#38bdf8"
                  onChange={(next) =>
                    setPropDraft({
                      ...propDraft,
                      prop: { ...propDraft.prop, value: next },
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
              <NumberInput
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
          title="动画配置"
          onClose={() => {
            setAnimDraft(null)
            setModalError(null)
          }}
          onConfirm={saveAnimDraft}
          error={modalError}
          widthClass="max-w-xl"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">名称</span>
              <input
                autoFocus
                value={animDraft.anim.name}
                onChange={(e) => {
                  patchDraftAnim({ name: e.target.value })
                  if (modalError) setModalError(null)
                }}
                placeholder="未命名"
                className={MODAL_INPUT_CLS}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">类型</span>
              <select
                value={animDraft.anim.type}
                onChange={(e) => changeDraftAnimType(e.target.value as NodeAnimationType)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                {!ANIM_TYPE_OPTIONS.some((opt) => opt.value === animDraft.anim.type) ? (
                  <option value={animDraft.anim.type}>{animDraft.anim.type}</option>
                ) : null}
                {ANIM_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">触发方式</span>
              <select
                value={draftTriggerDisplay}
                onChange={(e) => {
                  const next = e.target.value as 'none' | 'auto' | 'data'
                  if (next === 'data') patchDraftAnim({ triggerMode: 'data' })
                  else patchDraftAnim({ triggerMode: next, condition: undefined })
                }}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                {ANIM_TRIGGER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">播放次数</span>
              <select
                value={animDraft.anim.loop}
                onChange={(e) => patchDraftAnim({ loop: e.target.value as NodeAnimation['loop'] })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
              >
                {ANIM_LOOP_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {draftTriggerDisplay === 'data' ? (
            <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-sky-400">触发条件</span>
                <button
                  type="button"
                  onClick={addConditionGroup}
                  className="rounded bg-sky-600/20 px-2 py-0.5 text-[11px] text-sky-300 hover:bg-sky-600/35"
                >
                  + 添加或运算
                </button>
              </div>
              {(animDraft.anim.condition ?? []).length === 0 ? (
                <div className="rounded border border-dashed border-slate-800 px-2 py-2 text-[11px] text-slate-500">
                  暂无触发条件
                </div>
              ) : null}
              {(animDraft.anim.condition ?? []).map((group, groupIndex) => (
                <div
                  key={groupIndex}
                  className="space-y-1.5 rounded border border-slate-800 bg-slate-900/80 p-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">或运算 {groupIndex + 1}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => addConditionRow(groupIndex)}
                        className="rounded bg-sky-600/20 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-600/35"
                      >
                        + 添加且运算
                      </button>
                      <button
                        type="button"
                        title="删除或运算"
                        onClick={() => removeConditionGroup(groupIndex)}
                        className="rounded p-0.5 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                  {group.map((row, rowIndex) => (
                    <div
                      key={rowIndex}
                      className="grid grid-cols-[minmax(0,1fr)_66px_minmax(0,1fr)_20px] items-center gap-1.5"
                    >
                      <input
                        list="icon-anim-condition-attrs"
                        value={row.value1 ?? ''}
                        onChange={(e) =>
                          updateConditionRow(groupIndex, rowIndex, { value1: e.target.value })
                        }
                        placeholder="未选择"
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                      />
                      <select
                        value={row.operator}
                        onChange={(e) =>
                          updateConditionRow(groupIndex, rowIndex, {
                            operator: e.target.value as NodeAnimationConditionRow['operator'],
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1 py-1 text-[11px] text-slate-200"
                      >
                        {CONDITION_OPERATORS.map((operator) => (
                          <option key={operator} value={operator}>
                            {operator}
                          </option>
                        ))}
                      </select>
                      <input
                        list="icon-anim-condition-attrs"
                        value={row.value2 ?? ''}
                        onChange={(e) =>
                          updateConditionRow(groupIndex, rowIndex, { value2: e.target.value })
                        }
                        placeholder="未选择"
                        className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                      />
                      <button
                        type="button"
                        title="删除条件"
                        onClick={() => removeConditionRow(groupIndex, rowIndex)}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
              <datalist id="icon-anim-condition-attrs">
                {asset.dataBindings.map((prop) => (
                  <option key={prop.key} value={`attr:${prop.key}`}>
                    {prop.label || prop.key}
                  </option>
                ))}
              </datalist>
            </div>
          ) : null}

          {animDraft.anim.type !== 'custom' ? (
            <>
              {draftAssociatedField ? (
                <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-2.5">
                  <div className="mb-2 text-[11px] font-medium text-sky-400">关联属性</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block min-w-0 space-y-1">
                      <span className="text-[11px] text-slate-400">{draftAssociatedField.label}</span>
                      <AnimationAttrSelect
                        value={animDraft.anim[draftAssociatedField.key]}
                        properties={asset.dataBindings}
                        onChange={(value) =>
                          patchDraftAnim({ [draftAssociatedField.key]: value } as Partial<NodeAnimation>)
                        }
                      />
                    </label>
                  </div>
                </div>
              ) : null}
              <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-2.5">
                <div className="mb-2 text-[11px] font-medium text-sky-400">
                  {draftAnimTypeLabel}配置
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">时长（ms）</span>
                    <NumberInput
                      min={0}
                      step={100}
                      value={animDraft.anim.durationMs}
                      onChange={(e) =>
                        patchDraftAnim({ durationMs: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className={MODAL_NUMBER_CLS}
                    />
                  </label>
                  {animDraft.anim.type === 'rotation' ? (
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">旋转方向</span>
                      <select
                        value={animDraft.anim.direction ?? 'clockwise'}
                        onChange={(e) => patchDraftAnim({ direction: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                      >
                        <option value="clockwise">顺时针</option>
                        <option value="anticlockwise">逆时针</option>
                      </select>
                    </label>
                  ) : ['blink', 'blend', 'throb', 'heartbeat'].includes(animDraft.anim.type) ? (
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">间隔(ms)</span>
                      <NumberInput
                        min={0}
                        step={50}
                        value={animDraft.anim.intervalMs ?? 0}
                        onChange={(e) =>
                          patchDraftAnim({ intervalMs: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className={MODAL_NUMBER_CLS}
                      />
                    </label>
                  ) : null}
                </div>
                {animDraft.anim.type === 'scale' ? (
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">起始倍数</span>
                      <NumberInput
                        step={0.1}
                        value={animDraft.anim.startValue ?? 1}
                        onChange={(e) => patchDraftAnim({ startValue: Number(e.target.value) || 0 })}
                        className={MODAL_NUMBER_CLS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">结束倍数</span>
                      <NumberInput
                        step={0.1}
                        value={animDraft.anim.endValue ?? 1.2}
                        onChange={(e) => patchDraftAnim({ endValue: Number(e.target.value) || 0 })}
                        className={MODAL_NUMBER_CLS}
                      />
                    </label>
                  </div>
                ) : null}
                {animDraft.anim.type === 'throb' || animDraft.anim.type === 'position' ? (
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {animDraft.anim.type === 'throb' ? (
                      <label className="block space-y-1">
                        <span className="text-[11px] text-slate-400">跳动距离</span>
                        <NumberInput
                          value={animDraft.anim.distance ?? 20}
                          onChange={(e) => patchDraftAnim({ distance: Number(e.target.value) || 0 })}
                          className={MODAL_NUMBER_CLS}
                        />
                      </label>
                    ) : (
                      <>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-slate-400">X 偏移</span>
                          <NumberInput
                            value={animDraft.anim.offsetX ?? 0}
                            onChange={(e) => patchDraftAnim({ offsetX: Number(e.target.value) || 0 })}
                            className={MODAL_NUMBER_CLS}
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-slate-400">Y 偏移</span>
                          <NumberInput
                            value={animDraft.anim.offsetY ?? -20}
                            onChange={(e) => patchDraftAnim({ offsetY: Number(e.target.value) || 0 })}
                            className={MODAL_NUMBER_CLS}
                          />
                        </label>
                      </>
                    )}
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">位移方向</span>
                      <select
                        value={animDraft.anim.direction ?? 'v'}
                        onChange={(e) => patchDraftAnim({ direction: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                      >
                        <option value="v">纵向</option>
                        <option value="h">横向</option>
                      </select>
                    </label>
                  </div>
                ) : null}
                {animDraft.anim.type === 'flow' ? (
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">流动速度</span>
                      <NumberInput
                        min={1}
                        step={10}
                        value={animDraft.anim.flowSpeed ?? 100}
                        onChange={(e) =>
                          patchDraftAnim({ flowSpeed: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className={MODAL_NUMBER_CLS}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">流动方向</span>
                      <select
                        value={animDraft.anim.direction ?? 'forward'}
                        onChange={(e) => patchDraftAnim({ direction: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                      >
                        <option value="forward">正向</option>
                        <option value="reverse">反向</option>
                      </select>
                    </label>
                  </div>
                ) : null}
                {animDraft.anim.type === 'path' ? (
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">路径节点</span>
                      <select
                        value={animDraft.anim.pathNodeId ?? ''}
                        onChange={(e) =>
                          patchDraftAnim({ pathNodeId: e.target.value || undefined })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                      >
                        <option value="">未选择</option>
                        {animDraft.anim.pathNodeId &&
                        !doc.nodes2d.some((node) => node.id === animDraft.anim.pathNodeId) ? (
                          <option value={animDraft.anim.pathNodeId}>{animDraft.anim.pathNodeId}</option>
                        ) : null}
                        {doc.nodes2d.map((node) => (
                          <option key={node.id} value={node.id}>
                            {node.name || node.id}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">运动朝向</span>
                      <select
                        value={animDraft.anim.lookAt ?? 'top'}
                        onChange={(e) =>
                          patchDraftAnim({ lookAt: e.target.value as NodeAnimation['lookAt'] })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                      >
                        <option value="top">朝上</option>
                        <option value="bottom">朝下</option>
                        <option value="left">朝左</option>
                        <option value="right">朝右</option>
                        <option value="none">保持原朝向</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-400">路径方向</span>
                      <select
                        value={animDraft.anim.direction ?? 'forward'}
                        onChange={(e) => patchDraftAnim({ direction: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-200"
                      >
                        <option value="forward">正向</option>
                        <option value="reverse">反向</option>
                      </select>
                    </label>
                  </div>
                ) : null}
                {animDraft.anim.type === 'blend' ? (
                  <label className="mt-2 flex items-center justify-between rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5">
                    <span className="text-[11px] text-slate-400">颜色</span>
                    <GradientColorPicker
                      value={animDraft.anim.blendColor ?? '#ff0000'}
                      fallback="#ff0000"
                      onChange={(next) => patchDraftAnim({ blendColor: next })}
                      className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
                    />
                  </label>
                ) : null}
              </div>
            </>
          ) : (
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
              {(animDraft.anim.frames ?? []).map((frame, frameIndex) => {
                const frameProperties = frame.properties ?? []
                const easingOptions = FRAME_EASING_OPTIONS.some((opt) => opt.value === frame.easing)
                  ? FRAME_EASING_OPTIONS
                  : [...FRAME_EASING_OPTIONS, { value: frame.easing, label: frame.easing }]
                return (
                  <div
                    key={frame.id}
                    className="space-y-2 rounded border border-slate-800 bg-slate-900/90 p-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-300">
                        动画帧({frameIndex + 1}/{animDraft.anim.frames?.length ?? 0})
                      </span>
                      <button
                        type="button"
                        title="删除动画帧"
                        onClick={() => removeDraftFrame(frame.id)}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-slate-500">时长（ms）</span>
                        <NumberInput
                          min={0}
                          step={100}
                          value={frame.durationMs}
                          onChange={(e) =>
                            updateDraftFrame(frame.id, {
                              durationMs: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className={MODAL_NUMBER_CLS}
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-slate-500">运动方式</span>
                        <select
                          value={frame.easing}
                          onChange={(e) =>
                            updateDraftFrame(frame.id, {
                              easing: e.target.value as AnimationEasing,
                            })
                          }
                          className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-slate-200"
                        >
                          {easingOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="space-y-1.5">
                      {frameProperties.length > 0 ? (
                        <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-500">
                          <span>关联属性</span>
                          <span>数值</span>
                        </div>
                      ) : null}
                      {frameProperties.map((prop, propIndex) => (
                        <div
                          key={prop.id ?? propIndex}
                          className="grid grid-cols-2 items-center gap-1.5"
                        >
                          <div className="min-w-0">
                            <AnimationAttrSelect
                              value={prop.attr}
                              properties={asset.dataBindings}
                              onChange={(value) =>
                                updateFrameProperty(frame.id, propIndex, { attr: value ?? '' })
                              }
                            />
                          </div>
                          <div className="flex min-w-0 items-center gap-1">
                            <NumberInput
                              value={Number(prop.value) || 0}
                              onChange={(e) =>
                                updateFrameProperty(frame.id, propIndex, {
                                  value: Number(e.target.value) || 0,
                                })
                              }
                              className={MODAL_NUMBER_CLS}
                            />
                            <button
                              type="button"
                              title="删除属性"
                              onClick={() => removeFrameProperty(frame.id, propIndex)}
                              className="shrink-0 text-slate-500 hover:text-red-400"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addFrameProperty(frame.id)}
                        className="rounded bg-sky-600/20 px-2 py-0.5 text-[10px] text-sky-300 hover:bg-sky-600/35"
                      >
                        + 添加属性
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </SceneModal>
      ) : null}
    </aside>
  )
}
