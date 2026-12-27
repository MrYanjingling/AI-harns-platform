import { NumberInput } from '@/components/NumberInput'
import type {
  Canvas2DEventAction,
  Canvas2DMultiScreenEvent,
  Canvas2DNotifierEvent,
  Canvas2DTimerEvent,
  Node2D,
} from '@twin-studio/schema'
import { ChevronDown, ClipboardPaste, Code2, Copy, Plus, Search, Trash2, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  ACTION_GROUPS,
  DbCheckFields,
  EVENT_ACTION_REGISTRY,
  getActionDefinition,
  InlineCodeEditor,
  makeAction,
  normalizeActionType,
  type CanonicalActionType,
} from '@/components/canvas2d-events'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

/** 1:1 对齐 CDP JV (displayEvent) 场景事件（5 项，无多余画布缩放项） */
export const SCENE_EVENT_DEFS: Array<{ key: string; label: string; args: string; hint: string }> = [
  { key: 'enter', label: '进入页面', args: '(rt, view, dm, json)', hint: '// 进入页面时执行\n' },
  { key: 'leave', label: '离开页面', args: '(rt, view, dm, json)', hint: '// 离开页面时执行\n' },
  { key: 'bgClick', label: '单击背景', args: '(rt, view, dm, json)', hint: '// 单击画布空白区时执行\n' },
  { key: 'bgDbClick', label: '双击背景', args: '(rt, view, dm, json)', hint: '// 双击画布空白区时执行\n' },
  { key: 'keyboard', label: '键盘事件', args: '(rt, view, dm, json)', hint: '// 键盘按下时执行\n' },
]

/** 1:1 对齐 CDP JV (displayEvent) 节点事件（7 项，文案与 CDP zh.js 完全一致） */
export const NODE_EVENT_DEFS: Array<{ key: string; label: string; args: string; hint: string }> = [
  { key: 'clickData', label: '单击节点', args: '(rt, view, data, event)', hint: '// 单击节点时触发\n' },
  { key: 'doubleClickData', label: '双击节点', args: '(rt, view, data, event)', hint: '// 双击节点时触发\n' },
  { key: 'enterData', label: '移入节点', args: '(rt, view, data, event)', hint: '// 鼠标移入节点时触发\n' },
  { key: 'leaveData', label: '离开节点', args: '(rt, view, data, event)', hint: '// 鼠标移出节点时触发\n' },
  { key: 'dataSelect', label: '选中节点', args: '(rt, view, data, event)', hint: '// 选中节点时触发\n' },
  { key: 'dataRemoveSelect', label: '取消选中', args: '(rt, view, data, event)', hint: '// 取消选中节点时触发\n' },
  { key: 'dataPropertyChange', label: '节点值变化', args: '(rt, view, data, event)', hint: '// 节点属性值变化时触发\n' },
]

const ALL_DISPLAY_EVENT_DEFS: Array<{
  scope: 'scene' | 'node'
  key: string
  label: string
  args: string
  hint: string
}> = [
  ...SCENE_EVENT_DEFS.map((d) => ({ scope: 'scene' as const, ...d })),
  ...NODE_EVENT_DEFS.map((d) => ({ scope: 'node' as const, ...d })),
]

const CLIPBOARD_KEY = 'twin-studio.canvas2d.event-action-clipboard'

/** 26 种动作类型分组选择器（CDP GalleryEnum 1:1，数据驱动自 EVENT_ACTION_REGISTRY） */
function ActionTypePicker({
  value,
  onChange,
  allowedTypes,
}: {
  value: CanonicalActionType
  onChange: (next: CanonicalActionType) => void
  allowedTypes?: readonly CanonicalActionType[]
}) {
  const [open, setOpen] = useState(false)
  const current = getActionDefinition(value)
  const allowedSet = allowedTypes ? new Set(allowedTypes) : null
  const availableItems = allowedSet
    ? EVENT_ACTION_REGISTRY.filter((item) => allowedSet.has(item.type))
    : EVENT_ACTION_REGISTRY
  const visibleGroups = ACTION_GROUPS.map((group) => ({
    group,
    items: availableItems.filter((item) => item.group === group),
  })).filter((entry) => entry.items.length > 0)

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 transition hover:border-sky-500"
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <span className="shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
            {current.group}
          </span>
          <span className="shrink-0 font-medium">{current.label}</span>
          <span className="truncate text-[11px] text-slate-500">— {current.tooltip}</span>
        </span>
        <ChevronDown className={`size-3.5 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-[340px] space-y-3 overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 p-3 shadow-2xl">
          {visibleGroups.map(({ group, items }) => {
            return (
              <div key={group} className="space-y-1.5">
                <div className="text-[10px] font-semibold tracking-wide text-slate-400">
                  {group}（{items.length}）
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {items.map((item) => {
                    const active = item.type === value
                    const isDisabled = Boolean(item.disabled)
                    return (
                      <button
                        key={item.type}
                        type="button"
                        disabled={isDisabled}
                        title={item.tooltip}
                        onClick={() => {
                          if (isDisabled) return
                          onChange(item.type)
                          setOpen(false)
                        }}
                        className={`rounded border px-2 py-1.5 text-left text-[11px] transition ${
                          isDisabled
                            ? 'cursor-not-allowed border-slate-800/70 bg-slate-950/35 text-slate-600 opacity-60'
                            : active
                              ? 'border-sky-500 bg-sky-500/20 font-medium text-sky-300'
                              : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-sky-500/60 hover:text-slate-100'
                        }`}
                      >
                        <div className="truncate">{item.label}</div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function ActionDetailForm({
  action,
  nodes2d,
  sceneOptions,
  iconAssets,
  panelAssets,
  layerNames,
  showCondition,
  showKeybinding,
  argsSignature,
  scriptHint,
  allowedActionTypes,
  onUpdate,
}: {
  action: Canvas2DEventAction
  nodes2d: Node2D[]
  sceneOptions: Array<{ id: string; name: string }>
  iconAssets: Array<{ id: string; name: string }>
  panelAssets: Array<{ id: string; name: string }>
  layerNames: string[]
  showCondition: boolean
  showKeybinding: boolean
  argsSignature?: string
  scriptHint?: string
  allowedActionTypes?: readonly CanonicalActionType[]
  onUpdate: (patch: Partial<Canvas2DEventAction>) => void
}) {
  const canonicalType = normalizeActionType(action.type)
  const def = getActionDefinition(canonicalType)
  const pendingParamsRef = useRef<Record<string, unknown>>(action.params ?? {})
  pendingParamsRef.current = action.params ?? {}

  const setParam = (key: string, value: unknown) => {
    const nextParams = {
      ...pendingParamsRef.current,
      [key]: value,
    }
    pendingParamsRef.current = nextParams
    onUpdate({ params: nextParams })
  }

  return (
    <div className="space-y-3">
      {/* 节点事件触发条件（CDP getConditionProperties） */}
      {showCondition ? (
        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="flex items-center gap-4 text-xs">
            <span className="w-12 shrink-0 text-[11px] text-slate-400">条件</span>
            <label className="flex cursor-pointer items-center gap-1.5 text-slate-200">
              <input
                type="radio"
                name={`cond-${action.id}`}
                checked={(action.conditionType ?? 'none') === 'none'}
                onChange={() => onUpdate({ conditionType: 'none' })}
                className="accent-sky-500"
              />
              <span>无</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-slate-200">
              <input
                type="radio"
                name={`cond-${action.id}`}
                checked={action.conditionType === 'custom'}
                onChange={() =>
                  onUpdate({
                    conditionType: 'custom',
                    conditionFunc: action.conditionFunc || 'return true;',
                  })
                }
                className="accent-sky-500"
              />
              <span>自定义</span>
            </label>
          </div>
          {action.conditionType === 'custom' ? (
            <InlineCodeEditor
              value={action.conditionFunc ?? 'return true;'}
              onChange={(conditionFunc) => onUpdate({ conditionFunc })}
              headerLabel="条件函数 (返回 true 时执行动作)"
              placeholder="return true;"
              rows={4}
            />
          ) : null}
        </div>
      ) : null}

      {/* 键盘事件按键绑定（CDP getKeyboardProperties） */}
      {showKeybinding ? (
        <label className="block space-y-1 text-[11px] text-slate-400">
          <span>快捷键（点击输入框后按下按键或手动输入）</span>
          <input
            value={action.keybinding ?? ''}
            onChange={(e) => onUpdate({ keybinding: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' || e.key === 'Delete') return
              if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return
              e.preventDefault()
              const parts: string[] = []
              if (e.ctrlKey) parts.push('Ctrl')
              if (e.altKey) parts.push('Alt')
              if (e.shiftKey) parts.push('Shift')
              if (e.metaKey) parts.push('Meta')
              parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key)
              onUpdate({ keybinding: parts.join('+') })
            }}
            placeholder="例如：Enter / Escape / Ctrl+K"
            className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      ) : null}

      {/* 动作类型选择器（26 种 CDP 动作类型） */}
      <div className="space-y-1">
        <div className="text-[11px] text-slate-400">
          类型（共 {allowedActionTypes ? allowedActionTypes.length : EVENT_ACTION_REGISTRY.length} 种）
        </div>
        <ActionTypePicker
          value={canonicalType}
          allowedTypes={allowedActionTypes}
          onChange={(nextType) => {
            const nextDef = getActionDefinition(nextType)
            onUpdate({
              type: nextType,
              label: nextDef.label,
              script: nextDef.prefillScriptHint && !action.script ? (scriptHint ?? '') : action.script,
            })
          }}
        />
      </div>

      {/* 各类型 1:1 独立模块表单 */}
      {def.renderForm({
        action,
        nodes2d,
        sceneOptions,
        iconAssets,
        panelAssets,
        layerNames,
        argsSignature,
        scriptHint,
        onUpdate,
        setParam,
      })}

      {/* CDP 规则：需要底部二次确认的动作类型自动附加 */}
      {def.hasBottomDbCheck ? <DbCheckFields action={action} onUpdate={onUpdate} /> : null}
    </div>
  )
}

/** CDP `xx` 1:1：顶部动作页签（动作 1 / 动作 2...）+ 右侧 添加 / 复制 / 粘贴 / 删除 工具组 */
export function ActionTabsEditor({
  actions,
  nodes2d,
  sceneOptions,
  iconAssets,
  panelAssets,
  layerNames,
  showCondition = false,
  showKeybinding = false,
  argsSignature,
  scriptHint,
  allowedActionTypes,
  onChange,
}: {
  actions: Canvas2DEventAction[]
  nodes2d: Node2D[]
  sceneOptions: Array<{ id: string; name: string }>
  iconAssets: Array<{ id: string; name: string }>
  panelAssets: Array<{ id: string; name: string }>
  layerNames: string[]
  showCondition?: boolean
  showKeybinding?: boolean
  argsSignature?: string
  scriptHint?: string
  allowedActionTypes?: readonly CanonicalActionType[]
  onChange: (next: Canvas2DEventAction[]) => void
}) {
  const [activeIdx, setActiveIdx] = useState(0)
  const allowedActionSet = useMemo(
    () => (allowedActionTypes ? new Set(allowedActionTypes) : null),
    [allowedActionTypes],
  )
  const safeIdx = actions.length > 0 ? Math.min(activeIdx, actions.length - 1) : -1
  const currentAction = safeIdx >= 0 ? actions[safeIdx] : null

  const handleAdd = (initialType: CanonicalActionType = allowedActionTypes?.[0] ?? 'customEvent') => {
    const resolvedType = allowedActionSet && !allowedActionSet.has(initialType) ? allowedActionTypes?.[0] ?? 'customEvent' : initialType
    const created = makeAction(resolvedType, scriptHint)
    const next = [...actions, created]
    onChange(next)
    setActiveIdx(next.length - 1)
  }

  const handleCopy = () => {
    if (!currentAction) return
    try {
      localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(currentAction))
    } catch {
      // 忽略隐私模式存储限制
    }
  }

  const handlePaste = () => {
    try {
      const raw = localStorage.getItem(CLIPBOARD_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Canvas2DEventAction
      if (!parsed || typeof parsed !== 'object' || !parsed.type) return
      if (allowedActionSet && !allowedActionSet.has(normalizeActionType(parsed.type))) return
      const pasted: Canvas2DEventAction = {
        ...parsed,
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      }
      const next = [...actions, pasted]
      onChange(next)
      setActiveIdx(next.length - 1)
    } catch {
      // 忽略无效剪贴板内容
    }
  }

  const handleDelete = () => {
    if (!currentAction) return
    const next = actions.filter((_, i) => i !== safeIdx)
    onChange(next)
    setActiveIdx(Math.max(0, safeIdx - 1))
  }

  const updateCurrent = (patch: Partial<Canvas2DEventAction>) => {
    if (!currentAction) return
    onChange(actions.map((a, i) => (i === safeIdx ? { ...a, ...patch } : a)))
  }

  return (
    <div className="flex h-full flex-col gap-3">
      {/* 顶部动作页签 + 操作按钮（添加/复制/粘贴/删除） */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {actions.map((act, idx) => {
            const active = idx === safeIdx
            const meta = getActionDefinition(act.type)
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-sky-500/70 bg-sky-500/15 text-sky-300'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span>动作 {idx + 1}</span>
                <span className="text-[10px] opacity-75">· {meta.label}</span>
              </button>
            )
          })}
          {actions.length === 0 ? <span className="text-[11px] text-slate-500">尚未添加动作</span> : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title="添加"
            onClick={() => handleAdd('customEvent')}
            className="flex items-center gap-1 rounded border border-sky-500/50 bg-sky-500/15 px-2 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/25"
          >
            <Plus className="size-3" /> 添加动作
          </button>
          <button
            type="button"
            title="复制"
            disabled={!currentAction}
            onClick={handleCopy}
            className="rounded border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-sky-500/60 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Copy className="size-3.5" />
          </button>
          <button
            type="button"
            title="粘贴"
            onClick={handlePaste}
            className="rounded border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-sky-500/60 hover:text-slate-100"
          >
            <ClipboardPaste className="size-3.5" />
          </button>
          <button
            type="button"
            title="删除"
            disabled={!currentAction}
            onClick={handleDelete}
            className="rounded border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-rose-500/60 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>

      {/* 当前动作编辑表单 */}
      {currentAction ? (
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <ActionDetailForm
            action={currentAction}
            nodes2d={nodes2d}
            sceneOptions={sceneOptions}
            iconAssets={iconAssets}
            panelAssets={panelAssets}
            layerNames={layerNames}
            showCondition={showCondition}
            showKeybinding={showKeybinding}
            argsSignature={argsSignature}
            scriptHint={scriptHint}
            allowedActionTypes={allowedActionTypes}
            onUpdate={updateCurrent}
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-700 bg-slate-950/50 p-6 text-center">
          <div className="text-xs text-slate-300">当前事件暂未配置动作</div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleAdd('customEvent')}
              className="flex items-center gap-1 rounded-md border border-sky-500/60 bg-sky-500/20 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/30"
            >
              <Plus className="size-3.5" /> 创建动作（自定义事件）
            </button>
            {!allowedActionSet || allowedActionSet.has('execScript') ? (
              <button
                type="button"
                onClick={() => handleAdd('execScript')}
                className="flex items-center gap-1 rounded-md border border-emerald-500/60 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
              >
                <Code2 className="size-3.5" /> 执行脚本
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}

function makeUniqueName(prefix: string, existingNames: string[]): string {
  let maxNum = 0
  for (const name of existingNames) {
    const match = name.match(new RegExp(`^${prefix}_(\\d+)$`))
    if (match) maxNum = Math.max(maxNum, Number(match[1]) || 0)
  }
  return `${prefix}_${maxNum + 1}`
}

export type Canvas2DEventModalState =
  | { kind: 'scene'; activeKey: string }
  | { kind: 'node'; activeKey: string }
  | { kind: 'notifier'; activeId?: string }
  | { kind: 'timer'; activeId?: string }
  | { kind: 'multiScreen'; activeId?: string }

export function Canvas2DEventModal({
  modal,
  nodes2d,
  sceneOptions,
  sceneEventActions,
  nodeEventActions,
  notifierEvents,
  timerEvents,
  multiScreenEvents,
  onClose,
  onSaveSceneActions,
  onSaveNodeActions,
  onSaveNotifiers,
  onSaveTimers,
  onSaveMultiScreens,
}: {
  modal: Canvas2DEventModalState
  nodes2d: Node2D[]
  sceneOptions: Array<{ id: string; name: string }>
  sceneEventActions: Record<string, Canvas2DEventAction[]>
  nodeEventActions: Record<string, Canvas2DEventAction[]>
  notifierEvents: Canvas2DNotifierEvent[]
  timerEvents: Canvas2DTimerEvent[]
  multiScreenEvents: Canvas2DMultiScreenEvent[]
  onClose: () => void
  onSaveSceneActions: (next: Record<string, Canvas2DEventAction[]>) => void
  onSaveNodeActions: (next: Record<string, Canvas2DEventAction[]>) => void
  onSaveNotifiers: (next: Canvas2DNotifierEvent[]) => void
  onSaveTimers: (next: Canvas2DTimerEvent[]) => void
  onSaveMultiScreens: (next: Canvas2DMultiScreenEvent[]) => void
}) {
  const allAssets = useResourceStore((s) => s.assets)
  const docLayers = useStudioStore((s) => s.document.layers)
  const iconAssets = useMemo(
    () => allAssets.filter((a) => a.kind === 'symbol').map((a) => ({ id: a.id, name: a.name })),
    [allAssets],
  )
  const panelAssets = useMemo(
    () => allAssets.filter((a) => a.kind === 'panel').map((a) => ({ id: a.id, name: a.name })),
    [allAssets],
  )
  const layerNames = useMemo(() => {
    const set = new Set<string>()
    for (const l of docLayers ?? []) {
      if (l.name && l.name.trim()) set.add(l.name.trim())
    }
    for (const n of nodes2d) {
      if (n.layerId && n.layerId.trim()) set.add(n.layerId.trim())
    }
    return Array.from(set)
  }, [docLayers, nodes2d])

  const isDisplayEvent = modal.kind === 'scene' || modal.kind === 'node'

  const [activeDisplayKey, setActiveDisplayKey] = useState<string>(() =>
    isDisplayEvent ? modal.activeKey : ALL_DISPLAY_EVENT_DEFS[0]!.key,
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [nameError, setNameError] = useState('')

  const [draftSceneActions, setDraftSceneActions] = useState<Record<string, Canvas2DEventAction[]>>(() =>
    structuredClone(sceneEventActions),
  )
  const [draftNodeActions, setDraftNodeActions] = useState<Record<string, Canvas2DEventAction[]>>(() =>
    structuredClone(nodeEventActions),
  )
  const [draftNotifiers, setDraftNotifiers] = useState<Canvas2DNotifierEvent[]>(() => {
    const cloned = structuredClone(notifierEvents)
    if (modal.kind === 'notifier' && cloned.length === 0) {
      cloned.push({
        id: `notif-${Date.now().toString(36)}`,
        name: '未命名_1',
        topic: '',
        script: '',
        actions: [makeAction('customEvent', '// 收到订阅事件时触发\n')],
      })
    }
    return cloned
  })
  const [draftTimers, setDraftTimers] = useState<Canvas2DTimerEvent[]>(() => {
    const cloned = structuredClone(timerEvents)
    if (modal.kind === 'timer' && cloned.length === 0) {
      cloned.push({
        id: `timer-${Date.now().toString(36)}`,
        name: '未命名_1',
        mode: 'interval',
        delayMs: 0,
        intervalMs: 3000,
        loop: true,
        script: '',
        actions: [makeAction('customEvent', '// 定时触发时执行\n')],
      })
    }
    return cloned
  })
  const [draftMultiScreens, setDraftMultiScreens] = useState<Canvas2DMultiScreenEvent[]>(() => {
    const cloned = structuredClone(multiScreenEvents)
    if (modal.kind === 'multiScreen' && cloned.length === 0) {
      cloned.push({
        id: `ms-${Date.now().toString(36)}`,
        name: '未命名_1',
        channel: '',
        targetScreen: '',
        script: '',
        actions: [makeAction('customEvent', '// 收到多屏联动事件时触发\n')],
      })
    }
    return cloned
  })

  const [activeItemId, setActiveItemId] = useState<string>(() => {
    if (modal.kind === 'notifier') return modal.activeId || draftNotifiers[0]?.id || ''
    if (modal.kind === 'timer') return modal.activeId || draftTimers[0]?.id || ''
    if (modal.kind === 'multiScreen') return modal.activeId || draftMultiScreens[0]?.id || ''
    return ''
  })

  const title = isDisplayEvent
    ? '图纸事件'
    : modal.kind === 'notifier'
      ? '订阅事件'
      : modal.kind === 'timer'
        ? '定时器事件'
        : '多屏联动事件'

  const handleConfirm = () => {
    if (isDisplayEvent) {
      onSaveSceneActions(draftSceneActions)
      onSaveNodeActions(draftNodeActions)
    } else if (modal.kind === 'notifier') {
      onSaveNotifiers(draftNotifiers)
    } else if (modal.kind === 'timer') {
      onSaveTimers(draftTimers)
    } else {
      onSaveMultiScreens(draftMultiScreens)
    }
    onClose()
  }

  const currentDisplayDef =
    ALL_DISPLAY_EVENT_DEFS.find((d) => d.key === activeDisplayKey) ?? ALL_DISPLAY_EVENT_DEFS[0]!

  const activeNotifier =
    modal.kind === 'notifier' ? (draftNotifiers.find((x) => x.id === activeItemId) ?? draftNotifiers[0]) : null
  const activeTimer =
    modal.kind === 'timer' ? (draftTimers.find((x) => x.id === activeItemId) ?? draftTimers[0]) : null
  const activeMulti =
    modal.kind === 'multiScreen'
      ? (draftMultiScreens.find((x) => x.id === activeItemId) ?? draftMultiScreens[0])
      : null

  const listItems =
    modal.kind === 'notifier'
      ? draftNotifiers
      : modal.kind === 'timer'
        ? draftTimers
        : draftMultiScreens

  const filteredListItems = useMemo(() => {
    const kw = searchQuery.trim().toLowerCase()
    if (!kw) return listItems
    return listItems.filter((item) => (item.name || '').toLowerCase().includes(kw))
  }, [listItems, searchQuery])

  const handleAddListItem = () => {
    setNameError('')
    const id = `${modal.kind}-${Date.now().toString(36)}`
    if (modal.kind === 'notifier') {
      const name = makeUniqueName(
        '未命名',
        draftNotifiers.map((x) => x.name),
      )
      setDraftNotifiers((prev) => [
        ...prev,
        {
          id,
          name,
          topic: '',
          script: '',
          actions: [makeAction('customEvent', '// 收到订阅事件时触发\n')],
        },
      ])
    } else if (modal.kind === 'timer') {
      const name = makeUniqueName(
        '未命名',
        draftTimers.map((x) => x.name),
      )
      setDraftTimers((prev) => [
        ...prev,
        {
          id,
          name,
          mode: 'interval',
          delayMs: 0,
          intervalMs: 3000,
          loop: true,
          script: '',
          actions: [makeAction('customEvent', '// 定时触发时执行\n')],
        },
      ])
    } else {
      const name = makeUniqueName(
        '未命名',
        draftMultiScreens.map((x) => x.name),
      )
      setDraftMultiScreens((prev) => [
        ...prev,
        {
          id,
          name,
          channel: '',
          targetScreen: '',
          script: '',
          actions: [makeAction('customEvent', '// 收到多屏联动事件时触发\n')],
        },
      ])
    }
    setActiveItemId(id)
  }

  const handleDeleteActiveItem = () => {
    const targetId =
      modal.kind === 'notifier'
        ? activeNotifier?.id
        : modal.kind === 'timer'
          ? activeTimer?.id
          : activeMulti?.id
    if (!targetId) return
    setNameError('')
    if (modal.kind === 'notifier') {
      setDraftNotifiers((prev) => prev.filter((x) => x.id !== targetId))
    } else if (modal.kind === 'timer') {
      setDraftTimers((prev) => prev.filter((x) => x.id !== targetId))
    } else {
      setDraftMultiScreens((prev) => prev.filter((x) => x.id !== targetId))
    }
  }

  const updateItemName = (id: string, nextName: string) => {
    const trimmed = nextName.trim()
    const duplicate =
      trimmed.length > 0 && listItems.some((item) => item.id !== id && item.name.trim() === trimmed)
    setNameError(duplicate ? `事件名称「${trimmed}」已存在` : '')
    if (modal.kind === 'notifier') {
      setDraftNotifiers((prev) =>
        prev.map((x) => (x.id === id ? { ...x, name: nextName, topic: trimmed } : x)),
      )
    } else if (modal.kind === 'timer') {
      setDraftTimers((prev) => prev.map((x) => (x.id === id ? { ...x, name: nextName } : x)))
    } else {
      setDraftMultiScreens((prev) =>
        prev.map((x) => (x.id === id ? { ...x, name: nextName, channel: trimmed } : x)),
      )
    }
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      className="designer-shell fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={onClose}
    >
      <div
        className="flex h-[680px] w-full max-w-[960px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="text-sm font-semibold text-slate-100">{title}</div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* 主体区域 */}
        {isDisplayEvent ? (
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* 左侧竖向 12 个事件页签（1:1 对齐 CDP JV 图纸事件：5 场景事件 + 7 节点事件） */}
            <div className="flex w-44 shrink-0 flex-col gap-1 overflow-y-auto border-r border-slate-800 bg-slate-950/60 p-2">
              {ALL_DISPLAY_EVENT_DEFS.map((d, idx) => {
                const count =
                  (d.scope === 'scene' ? draftSceneActions[d.key] : draftNodeActions[d.key])?.length ?? 0
                const isActive = currentDisplayDef.key === d.key
                const showDivider = idx === SCENE_EVENT_DEFS.length
                return (
                  <div key={d.key}>
                    {showDivider ? <div className="my-1 border-t border-slate-800/90" /> : null}
                    <button
                      type="button"
                      onClick={() => setActiveDisplayKey(d.key)}
                      className={`flex w-full items-center justify-between gap-1 rounded-md px-2.5 py-2 text-left text-xs font-medium transition ${
                        isActive
                          ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                      }`}
                    >
                      <span className="truncate">{d.label}</span>
                      {count > 0 ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 text-[10px] text-emerald-300">
                          {count}
                        </span>
                      ) : null}
                    </button>
                  </div>
                )
              })}
            </div>

            {/* 右侧动作编排区 */}
            <div className="flex min-h-0 flex-1 flex-col p-4">
              <ActionTabsEditor
                key={currentDisplayDef.key}
                actions={
                  (currentDisplayDef.scope === 'scene'
                    ? draftSceneActions[currentDisplayDef.key]
                    : draftNodeActions[currentDisplayDef.key]) ?? []
                }
                nodes2d={nodes2d}
                sceneOptions={sceneOptions}
                iconAssets={iconAssets}
                panelAssets={panelAssets}
                layerNames={layerNames}
                showCondition={currentDisplayDef.scope === 'node'}
                showKeybinding={currentDisplayDef.scope === 'scene' && currentDisplayDef.key === 'keyboard'}
                argsSignature={currentDisplayDef.args}
                scriptHint={currentDisplayDef.hint}
                onChange={(next) => {
                  if (currentDisplayDef.scope === 'scene') {
                    setDraftSceneActions((prev) => ({ ...prev, [currentDisplayDef.key]: next }))
                  } else {
                    setDraftNodeActions((prev) => ({ ...prev, [currentDisplayDef.key]: next }))
                  }
                }}
              />
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* 左侧事件条目列表 + 底部 添加/删除/搜索 工具栏（1:1 对齐 CDP notifierAdd / timersAdd / multiScreenAdd） */}
            <div className="flex w-48 shrink-0 flex-col border-r border-slate-800 bg-slate-950/50">
              <div className="flex-1 space-y-1 overflow-y-auto p-2">
                {filteredListItems.map((item) => {
                  const isActive =
                    (modal.kind === 'notifier'
                      ? activeNotifier?.id
                      : modal.kind === 'timer'
                        ? activeTimer?.id
                        : activeMulti?.id) === item.id
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setNameError('')
                        setActiveItemId(item.id)
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-1 rounded px-2.5 py-2 text-xs transition ${
                        isActive
                          ? 'bg-sky-600/25 font-medium text-sky-300 ring-1 ring-sky-500/40'
                          : 'text-slate-300 hover:bg-slate-800/70'
                      }`}
                    >
                      <span className="truncate">{item.name || '未命名'}</span>
                      {item.actions.length > 0 ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 text-[10px] text-emerald-300">
                          {item.actions.length}
                        </span>
                      ) : null}
                    </div>
                  )
                })}
                {filteredListItems.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-slate-500">无匹配项</div>
                ) : null}
              </div>

              {/* 底部操作栏：+ / 删除 + 搜索框（定时器不含搜索框，订阅与多屏含搜索框，1:1 对齐 CDP） */}
              <div className="flex shrink-0 items-center gap-1 border-t border-slate-800 bg-slate-950/80 p-1.5">
                <button
                  type="button"
                  title="添加"
                  onClick={handleAddListItem}
                  className="flex size-7 shrink-0 items-center justify-center rounded border border-slate-700 bg-slate-900 text-sky-300 hover:border-sky-500 hover:bg-sky-500/15"
                >
                  <Plus className="size-3.5" />
                </button>
                <button
                  type="button"
                  title="删除"
                  disabled={listItems.length === 0}
                  onClick={handleDeleteActiveItem}
                  className="flex size-7 shrink-0 items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-rose-500/60 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="size-3.5" />
                </button>
                {modal.kind !== 'timer' ? (
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-2 top-1/2 size-3 -translate-y-1/2 text-slate-500" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜索"
                      className="h-7 w-full rounded border border-slate-700 bg-slate-900 pl-6 pr-1.5 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                ) : null}
              </div>
            </div>

            {/* 右侧配置与动作编排 */}
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
              {activeNotifier ? (
                <>
                  {/* 1:1 对齐 CDP notifierAdd：仅唯一「名称」输入框 */}
                  <div className="shrink-0 space-y-1 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <label className="flex items-center gap-3 text-xs text-slate-300">
                      <span className="w-12 shrink-0 text-right text-[11px] text-slate-400">名称</span>
                      <input
                        value={activeNotifier.name}
                        onChange={(e) => updateItemName(activeNotifier.id, e.target.value)}
                        placeholder="请输入事件名"
                        className="flex-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                      />
                    </label>
                    {nameError ? <div className="pl-15 text-[11px] text-rose-400">{nameError}</div> : null}
                  </div>
                  <div className="min-h-0 flex-1">
                    <ActionTabsEditor
                      key={activeNotifier.id}
                      actions={activeNotifier.actions}
                      nodes2d={nodes2d}
                      sceneOptions={sceneOptions}
                      iconAssets={iconAssets}
                      panelAssets={panelAssets}
                      layerNames={layerNames}
                      argsSignature="(rt, params, view)"
                      scriptHint="// 收到订阅事件时触发\n"
                      onChange={(actions) =>
                        setDraftNotifiers((prev) =>
                          prev.map((x) => (x.id === activeNotifier.id ? { ...x, actions } : x)),
                        )
                      }
                    />
                  </div>
                </>
              ) : activeTimer ? (
                <>
                  {/* 1:1 对齐 CDP timersAdd：行 1（名称 + 延时(ms) + 间隔(ms)），行 2（重复 + 类型：固定间隔|固定周期） */}
                  <div className="shrink-0 space-y-2.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      <label className="space-y-1 text-[11px] text-slate-400">
                        <span>名称</span>
                        <input
                          value={activeTimer.name}
                          onChange={(e) => updateItemName(activeTimer.id, e.target.value)}
                          placeholder="请输入事件名"
                          className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                      <label className="space-y-1 text-[11px] text-slate-400">
                        <span>延时(ms)</span>
                        <NumberInput
                          min={0}
                          step={100}
                          value={activeTimer.delayMs}
                          onChange={(e) =>
                            setDraftTimers((prev) =>
                              prev.map((x) =>
                                x.id === activeTimer.id
                                  ? { ...x, delayMs: Math.max(0, Number(e.target.value) || 0) }
                                  : x,
                              ),
                            )
                          }
                          className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                      <label className="space-y-1 text-[11px] text-slate-400">
                        <span>间隔(ms)</span>
                        <NumberInput
                          min={100}
                          step={100}
                          value={activeTimer.intervalMs}
                          onChange={(e) =>
                            setDraftTimers((prev) =>
                              prev.map((x) =>
                                x.id === activeTimer.id
                                  ? { ...x, intervalMs: Math.max(100, Number(e.target.value) || 1000) }
                                  : x,
                              ),
                            )
                          }
                          className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                        />
                      </label>
                    </div>
                    {nameError ? <div className="text-[11px] text-rose-400">{nameError}</div> : null}

                    <div className="flex flex-wrap items-center gap-6 pt-0.5">
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                        <input
                          type="checkbox"
                          checked={activeTimer.loop}
                          onChange={(e) =>
                            setDraftTimers((prev) =>
                              prev.map((x) => (x.id === activeTimer.id ? { ...x, loop: e.target.checked } : x)),
                            )
                          }
                          className="size-3.5 accent-sky-500"
                        />
                        <span>重复</span>
                      </label>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[11px] text-slate-400">类型</span>
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { value: 'interval', label: '固定间隔' },
                              { value: 'duration', label: '固定周期' },
                            ] as const
                          ).map((opt) => {
                            const active = activeTimer.mode === opt.value
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  setDraftTimers((prev) =>
                                    prev.map((x) => (x.id === activeTimer.id ? { ...x, mode: opt.value } : x)),
                                  )
                                }
                                className={`rounded border px-2.5 py-1 text-[11px] transition ${
                                  active
                                    ? 'border-sky-500 bg-sky-500/20 font-medium text-sky-300'
                                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                {opt.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1">
                    <ActionTabsEditor
                      key={activeTimer.id}
                      actions={activeTimer.actions}
                      nodes2d={nodes2d}
                      sceneOptions={sceneOptions}
                      iconAssets={iconAssets}
                      panelAssets={panelAssets}
                      layerNames={layerNames}
                      argsSignature="(rt, view)"
                      scriptHint="// 定时触发时执行\n"
                      onChange={(actions) =>
                        setDraftTimers((prev) => prev.map((x) => (x.id === activeTimer.id ? { ...x, actions } : x)))
                      }
                    />
                  </div>
                </>
              ) : activeMulti ? (
                <>
                  {/* 1:1 对齐 CDP multiScreenAdd：仅唯一「名称」输入框 */}
                  <div className="shrink-0 space-y-1 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <label className="flex items-center gap-3 text-xs text-slate-300">
                      <span className="w-12 shrink-0 text-right text-[11px] text-slate-400">名称</span>
                      <input
                        value={activeMulti.name}
                        onChange={(e) => updateItemName(activeMulti.id, e.target.value)}
                        placeholder="请输入事件名"
                        className="flex-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
                      />
                    </label>
                    {nameError ? <div className="pl-15 text-[11px] text-rose-400">{nameError}</div> : null}
                  </div>
                  <div className="min-h-0 flex-1">
                    <ActionTabsEditor
                      key={activeMulti.id}
                      actions={activeMulti.actions}
                      nodes2d={nodes2d}
                      sceneOptions={sceneOptions}
                      iconAssets={iconAssets}
                      panelAssets={panelAssets}
                      layerNames={layerNames}
                      argsSignature="(rt, params, view)"
                      scriptHint="// 收到多屏联动事件时执行\n"
                      onChange={(actions) =>
                        setDraftMultiScreens((prev) =>
                          prev.map((x) => (x.id === activeMulti.id ? { ...x, actions } : x)),
                        )
                      }
                    />
                  </div>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  点击左下角「+」创建事件条目
                </div>
              )}
            </div>
          </div>
        )}

        {/* 底部操作栏 */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-100"
          >
            取消
          </button>
          <button
            type="button"
            disabled={Boolean(nameError)}
            onClick={handleConfirm}
            className="rounded-lg bg-sky-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            确定
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
