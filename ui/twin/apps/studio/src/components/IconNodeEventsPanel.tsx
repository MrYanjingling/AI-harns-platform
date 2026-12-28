import type { Canvas2DEventAction, Node2D, SceneLayer } from '@twin-studio/schema'
import { X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { ActionTabsEditor } from '@/components/Canvas2DEventModal'
import { makeAction, type CanonicalActionType } from '@/components/canvas2d-events'
import { EventHandlerDialog } from '@/components/NodeMetaPanels'
import { useResourceStore } from '@/store/resource-store'
import { useSceneListStore } from '@/store/scene-list-store'

const ICON_COMPONENT_ACTION_TYPES: readonly CanonicalActionType[] = ['customEvent', 'animControl', 'notifierFire']

export const ICON_COMPONENT_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'onClick', label: '单击', args: '(rt, view, data, event)', hint: '// 单击组件时触发\n' },
  { key: 'onDoubleClick', label: '双击', args: '(rt, view, data, event)', hint: '// 双击组件时触发\n' },
  { key: 'onEnter', label: '进入', args: '(rt, view, data, event)', hint: '// 鼠标移入组件时触发\n' },
  { key: 'onLeave', label: '离开', args: '(rt, view, data, event)', hint: '// 鼠标移出组件时触发\n' },
  { key: 'onDown', label: '按下', args: '(rt, view, data, event)', hint: '// 鼠标按下时触发\n' },
  { key: 'onUp', label: '抬起', args: '(rt, view, data, event)', hint: '// 鼠标抬起时触发\n' },
]


const LEGACY_TRIGGER_TO_KEY: Record<string, string> = {
  click: 'onClick',
  dblclick: 'onDoubleClick',
  mouseenter: 'onEnter',
  mouseleave: 'onLeave',
  mousedown: 'onDown',
  mouseup: 'onUp',
}

function legacyNodeEventsToInteractiveActions(
  node: Node2D,
  layers: SceneLayer[],
): Record<string, Canvas2DEventAction[]> {
  const legacy = node.events ?? []
  if (legacy.length === 0) return {}
  const result: Record<string, Canvas2DEventAction[]> = {}
  for (const ev of legacy) {
    const key = LEGACY_TRIGGER_TO_KEY[ev.trigger]
    if (!key) continue
    let action: Canvas2DEventAction | null = null
    if (ev.action === 'alert') {
      action = makeAction('showMessage')
      action.message = ev.value ?? ''
    } else if (ev.action === 'openDialog') {
      action = makeAction('openDialog')
      action.params = { dialogTitle: ev.value ?? '' }
    } else if (ev.action === 'openLink') {
      action = makeAction('openLink')
      action.url = ev.value ?? ''
    } else if (ev.action === 'script') {
      action = makeAction('customEvent')
      action.script = ev.actionFunction || ev.value || ''
    } else if (ev.action === 'toggleVisible') {
      action = makeAction('dataControl')
      action.targetNodeId = ev.targetId
      action.propertyValue = 'invert'
      action.visibleAction = 'toggle'
      action.params = { dataProperty: 'isVisible', targetRelation: ['self'] }
    } else if (ev.action === 'setProperty') {
      action = makeAction('dataControl')
      action.targetNodeId = ev.targetId
      action.propertyKey = ev.propertyName
      action.propertyValue = ev.value ?? ''
      action.params = {
        dataProperty: 'customProperty',
        customPropertyType: 'style',
        customPropertyValueType: 'string',
        targetRelation: ['self'],
      }
    } else if (ev.action === 'toggleLayer') {
      action = makeAction('layerControl')
      const layer = layers.find((l) => l.id === ev.targetId)
      action.params = {
        layerName: layer?.name ?? '',
        propertyName: 'visible',
        propertyValue: true,
      }
      action.visibleAction = 'show'
    }
    if (!action) continue
    action.id = ev.id || action.id
    action.dbCheck = ev.dbCheck
    action.dbCheckTitle = ev.title
    action.dbCheckMessage = ev.message
    if (ev.conditionExpression?.trim()) {
      action.conditionType = 'custom'
      action.conditionFunc = ev.conditionExpression
    }
    result[key] = [...(result[key] ?? []), action]
  }
  return result
}

export function IconNodeEventsPanel({
  node,
  nodes2d,
  layers = [],
  handlers = {},
  onChange,
  onHandlersChange,
}: {
  node: Node2D
  nodes2d: Node2D[]
  layers?: SceneLayer[]
  handlers?: Record<string, string>
  onChange: (next: Record<string, Canvas2DEventAction[]>) => void
  onHandlersChange?: (next: Record<string, string>) => void
}) {
  const [handlerOpen, setHandlerOpen] = useState(false)
  const [modalEventKey, setModalEventKey] = useState<string | null>(null)
  const [draftActions, setDraftActions] = useState<Record<string, Canvas2DEventAction[]>>({})

  const scenesByCategory = useSceneListStore((s) => s.scenesByCategory)
  const ensureSceneSummaries = useSceneListStore((s) => s.ensureSceneSummaries)

  useEffect(() => {
    if (!modalEventKey) return
    void ensureSceneSummaries()
  }, [modalEventKey, ensureSceneSummaries])
  const allAssets = useResourceStore((s) => s.assets)
  const sceneOptions = useMemo(
    () =>
      [...scenesByCategory.dashboard, ...scenesByCategory.scada, ...scenesByCategory.scene3d].map((s) => ({
        id: s.id,
        name: s.name,
      })),
    [scenesByCategory],
  )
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
    for (const l of layers) {
      if (l.name && l.name.trim()) set.add(l.name.trim())
    }
    for (const n of nodes2d) {
      if (n.layerId && n.layerId.trim()) set.add(n.layerId.trim())
    }
    return Array.from(set)
  }, [layers, nodes2d])

  const interactiveActions = useMemo(() => {
    if (node.interactiveActions && Object.keys(node.interactiveActions).length > 0) {
      return node.interactiveActions
    }
    return legacyNodeEventsToInteractiveActions(node, layers)
  }, [node, layers])
  const handlerCount = Object.values(handlers).filter((code) => code.trim().length > 0).length
  const activeDef = ICON_COMPONENT_EVENTS.find((ev) => ev.key === modalEventKey) ?? ICON_COMPONENT_EVENTS[0]!

  const openModal = (eventKey: string) => {
    setDraftActions(structuredClone(interactiveActions))
    setModalEventKey(eventKey)
  }

  const handleConfirm = () => {
    const cleaned: Record<string, Canvas2DEventAction[]> = {}
    for (const [key, list] of Object.entries(draftActions)) {
      if (list.length > 0) cleaned[key] = list
    }
    onChange(cleaned)
    setModalEventKey(null)
  }

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[11px] font-medium text-amber-400">事件</span>
      </div>

      <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
        <div className="border-b border-slate-800/70 px-2.5 py-1.5 text-[10px] font-medium text-slate-400">
          事件处理
        </div>
        <div className="p-2">
          <button
            type="button"
            onClick={() => setHandlerOpen(true)}
            className={`flex w-full items-center justify-between gap-2 rounded border px-2.5 py-2 text-center text-[11px] transition ${
              handlerCount > 0
                ? 'border-amber-500/50 bg-amber-500/15 font-medium text-amber-300 hover:bg-amber-500/25'
                : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-amber-500/60 hover:text-slate-100'
            }`}
          >
            <span className="min-w-0 flex-1 truncate text-center">事件处理</span>
            {handlerCount > 0 ? (
              <span className="shrink-0 text-[10px] text-slate-400">{handlerCount} 个已配置</span>
            ) : null}
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
        <div className="border-b border-slate-800/70 px-2.5 py-1.5 text-[10px] font-medium text-slate-400">
          组件交互
        </div>
        <div className="grid grid-cols-3 gap-1 p-2">
          {ICON_COMPONENT_EVENTS.map((ev) => {
            const count = interactiveActions[ev.key]?.length ?? 0
            const configured = count > 0
            return (
              <button
                key={ev.key}
                type="button"
                onClick={() => openModal(ev.key)}
                className={`relative flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-center text-[11px] transition ${
                  configured
                    ? 'border-sky-500/60 bg-sky-500/15 font-medium text-sky-300 hover:bg-sky-500/25'
                    : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-sky-500/60 hover:text-slate-100'
                }`}
              >
                <span className="min-w-0 flex-1 truncate text-center">{ev.label}</span>
                {configured ? (
                  <span className="shrink-0 rounded-full bg-emerald-500/25 px-1.5 text-[9px] text-emerald-300">
                    {count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </section>

      {handlerOpen ? (
        <EventHandlerDialog
          handlers={handlers}
          onChange={onHandlersChange}
          onClose={() => setHandlerOpen(false)}
        />
      ) : null}

      {modalEventKey && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="designer-shell fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs dark:bg-slate-950/75"
              onClick={() => setModalEventKey(null)}
            >
              <div
                className="flex h-[680px] w-full max-w-[960px] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs text-slate-200 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100">组件交互</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-sky-300">{node.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalEventKey(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="flex min-h-0 flex-1 overflow-hidden">
                  <div className="flex w-40 shrink-0 flex-col gap-1 overflow-y-auto border-r border-slate-800 bg-slate-950/60 p-2">
                    {ICON_COMPONENT_EVENTS.map((ev) => {
                      const count = draftActions[ev.key]?.length ?? 0
                      const isActive = activeDef.key === ev.key
                      return (
                        <button
                          key={ev.key}
                          type="button"
                          onClick={() => setModalEventKey(ev.key)}
                          className={`flex w-full items-center justify-between gap-1 rounded-md px-2.5 py-1.5 text-center text-xs font-medium transition ${
                            isActive
                              ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate text-center">{ev.label}</span>
                          {count > 0 ? (
                            <span className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 text-[10px] text-emerald-300">
                              {count}
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>

                  <div className="flex min-h-0 flex-1 flex-col p-4">
                    <ActionTabsEditor
                      key={activeDef.key}
                      actions={draftActions[activeDef.key] ?? []}
                      nodes2d={nodes2d}
                      sceneOptions={sceneOptions}
                      iconAssets={iconAssets}
                      panelAssets={panelAssets}
                      layerNames={layerNames}
                      showCondition
                      argsSignature={activeDef.args}
                      scriptHint={activeDef.hint}
                      allowedActionTypes={ICON_COMPONENT_ACTION_TYPES}
                      onChange={(next) =>
                        setDraftActions((prev) => ({
                          ...prev,
                          [activeDef.key]: next,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setModalEventKey(null)}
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
    </section>
  )
}
