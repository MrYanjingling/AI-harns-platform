import type { Canvas2DEventAction, Node2D } from '@twin-studio/schema'
import { ChevronDown, ChevronRight, Code2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { ActionTabsEditor } from '@/components/Canvas2DEventModal'
import { CodeEditorModal } from '@/components/CodeEditorModal'
import { useResourceStore } from '@/store/resource-store'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'

/** 16 个节点交互事件（精确顺序与中文文案） */
export const NODE_2D_INTERACTIVE_EVENTS: Array<{
  key: string
  label: string
  args: string
  hint: string
}> = [
  { key: 'onClick', label: '单击', args: '(rt, view, data, event)', hint: '// 单击组件时触发\n' },
  { key: 'onDoubleClick', label: '双击', args: '(rt, view, data, event)', hint: '// 双击组件时触发\n' },
  { key: 'onEnter', label: '进入', args: '(rt, view, data, event)', hint: '// 鼠标移入组件时触发\n' },
  { key: 'onLeave', label: '离开', args: '(rt, view, data, event)', hint: '// 鼠标移出组件时触发\n' },
  { key: 'onUp', label: '抬起', args: '(rt, view, data, event)', hint: '// 鼠标抬起时触发\n' },
  { key: 'onDown', label: '按下', args: '(rt, view, data, event)', hint: '// 鼠标按下时触发\n' },
  { key: 'onAddSelect', label: '选中', args: '(rt, view, data, event)', hint: '// 组件被选中时触发\n' },
  { key: 'onRemovedSelect', label: '取消选中', args: '(rt, view, data, event)', hint: '// 组件取消选中时触发\n' },
  { key: 'onValueChange', label: '值变化', args: '(rt, view, data, event)', hint: '// 组件值变化时触发\n' },
  { key: 'onContextMenu', label: '右键菜单', args: '(rt, view, data, event)', hint: '// 右键菜单触发\n' },
  { key: 'onMove', label: '移动', args: '(rt, view, data, event)', hint: '// 鼠标在组件上移动时触发\n' },
  { key: 'onHover', label: '悬停', args: '(rt, view, data, event)', hint: '// 鼠标悬停组件时触发\n' },
  { key: 'onBeginDrag', label: '开始拖拽', args: '(rt, view, data, event)', hint: '// 开始拖拽组件时触发\n' },
  { key: 'onEndDrag', label: '结束拖拽', args: '(rt, view, data, event)', hint: '// 结束拖拽组件时触发\n' },
  { key: 'onDrag', label: '拖拽', args: '(rt, view, data, event)', hint: '// 拖拽过程中触发\n' },
  { key: 'onScroll', label: '滚动', args: '(rt, view, data, event)', hint: '// 鼠标滚轮滚动时触发\n' },
]

export function Node2DInteractivePanel({
  node,
  nodes2d,
  onChange,
  onHandlersChange,
}: {
  node: Node2D
  nodes2d: Node2D[]
  onChange: (next: Record<string, Canvas2DEventAction[]>) => void
  onHandlersChange?: (next: Record<string, string>) => void
}) {
  const [sectionOpen, setSectionOpen] = useState(true)
  const [drawingOpen, setDrawingOpen] = useState(true)
  const [handlerModalOpen, setHandlerModalOpen] = useState(false)
  const [modalEventKey, setModalEventKey] = useState<string | null>(null)
  const [draftActions, setDraftActions] = useState<Record<string, Canvas2DEventAction[]>>({})

  const scenesByCategory = useSceneListStore((s) => s.scenesByCategory)
  const allAssets = useResourceStore((s) => s.assets)
  const docLayers = useStudioStore((s) => s.document.layers)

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
    for (const l of docLayers ?? []) {
      if (l.name && l.name.trim()) set.add(l.name.trim())
    }
    for (const n of nodes2d) {
      if (n.layerId && n.layerId.trim()) set.add(n.layerId.trim())
    }
    return Array.from(set)
  }, [docLayers, nodes2d])

  const interactiveActions = node.interactiveActions ?? {}
  const configuredCount = NODE_2D_INTERACTIVE_EVENTS.filter(
    (ev) => (interactiveActions[ev.key]?.length ?? 0) > 0,
  ).length

  const openModal = (eventKey: string) => {
    setDraftActions(structuredClone(interactiveActions))
    setModalEventKey(eventKey)
  }

  const activeDef =
    NODE_2D_INTERACTIVE_EVENTS.find((d) => d.key === modalEventKey) ?? NODE_2D_INTERACTIVE_EVENTS[0]!

  const handleConfirm = () => {
    const cleaned: Record<string, Canvas2DEventAction[]> = {}
    for (const [k, list] of Object.entries(draftActions)) {
      if (list.length > 0) cleaned[k] = list
    }
    onChange(cleaned)
    setModalEventKey(null)
  }

  return (
    <div className="space-y-3">
      {/* 数据交互：2 列 16 个事件按钮网格 */}
      <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
        <button
          type="button"
          onClick={() => setSectionOpen((v) => !v)}
          className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
        >
          <span className="flex items-center gap-1">
            {sectionOpen ? (
              <ChevronDown className="size-3 text-slate-400" />
            ) : (
              <ChevronRight className="size-3 text-slate-500" />
            )}
            <span>数据交互</span>
          </span>
          <span className="text-[10px] font-normal text-slate-500">{configuredCount}</span>
        </button>

        {sectionOpen ? (
          <div className="grid grid-cols-2 gap-1.5 border-t border-slate-800/70 p-2.5">
            {NODE_2D_INTERACTIVE_EVENTS.map((ev) => {
              const count = interactiveActions[ev.key]?.length ?? 0
              const configured = count > 0
              return (
                <button
                  key={ev.key}
                  type="button"
                  onClick={() => openModal(ev.key)}
                  className={`flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-left text-[11px] transition ${
                    configured
                      ? 'border-sky-500/60 bg-sky-500/15 font-medium text-sky-300 hover:bg-sky-500/25'
                      : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-sky-500/60 hover:text-slate-100'
                  }`}
                >
                  <span className="truncate">{ev.label}</span>
                  {configured ? (
                    <span className="shrink-0 rounded-full bg-emerald-500/25 px-1.5 text-[9px] text-emerald-300">
                      {count}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        ) : null}
      </section>

      {/* 组件事件处理（对应绘图组件 handleDrawingEvent 回调） */}
      {onHandlersChange ? (
        <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
          <button
            type="button"
            onClick={() => setDrawingOpen((v) => !v)}
            className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
          >
            <span className="flex items-center gap-1">
              {drawingOpen ? (
                <ChevronDown className="size-3 text-slate-400" />
              ) : (
                <ChevronRight className="size-3 text-slate-500" />
              )}
              <span>组件交互</span>
            </span>
            {node.eventHandlers?.handleDrawingEvent?.trim() ? (
              <span className="rounded-full bg-emerald-500/20 px-1.5 text-[9px] text-emerald-300">已配置</span>
            ) : null}
          </button>
          {drawingOpen ? (
            <div className="border-t border-slate-800/70 p-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>事件处理</span>
                <button
                  type="button"
                  onClick={() => setHandlerModalOpen(true)}
                  className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-sky-300 hover:border-sky-500 hover:bg-sky-500/15"
                >
                  <Code2 className="size-3" />
                  <span>{node.eventHandlers?.handleDrawingEvent?.trim() ? '编辑脚本' : '编写脚本'}</span>
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <CodeEditorModal
        open={handlerModalOpen}
        title={`组件事件处理 · ${node.name}`}
        mode="function"
        functionArgs="event, data, view"
        sampleCode="  console.log('组件事件:', event, data, view);"
        value={node.eventHandlers?.handleDrawingEvent ?? ''}
        onClose={() => setHandlerModalOpen(false)}
        onSave={(code) => {
          if (!onHandlersChange) return
          const next = { ...(node.eventHandlers ?? {}) }
          if (code.trim()) next.handleDrawingEvent = code
          else delete next.handleDrawingEvent
          onHandlersChange(next)
          setHandlerModalOpen(false)
        }}
      />

      {/* 交互行为弹框（遵循全局浅色/深色主题 designer-shell） */}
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
                {/* 标题栏 */}
                <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100">交互行为</span>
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

                {/* 主体：左侧 16 事件页签 + 右侧 26 种动作编排 */}
                <div className="flex min-h-0 flex-1 overflow-hidden">
                  <div className="flex w-40 shrink-0 flex-col gap-1 overflow-y-auto border-r border-slate-800 bg-slate-950/60 p-2">
                    {NODE_2D_INTERACTIVE_EVENTS.map((ev) => {
                      const count = draftActions[ev.key]?.length ?? 0
                      const isActive = activeDef.key === ev.key
                      return (
                        <button
                          key={ev.key}
                          type="button"
                          onClick={() => setModalEventKey(ev.key)}
                          className={`flex w-full items-center justify-between gap-1 rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                            isActive
                              ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                          }`}
                        >
                          <span className="truncate">{ev.label}</span>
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
                      onChange={(next) =>
                        setDraftActions((prev) => ({
                          ...prev,
                          [activeDef.key]: next,
                        }))
                      }
                    />
                  </div>
                </div>

                {/* 底部操作栏 */}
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
    </div>
  )
}
