import { NumberInput } from '@/components/NumberInput'
import { Database, Film, Play, Plus, RotateCcw, Trash2, X, Zap } from 'lucide-react'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { useState } from 'react'

import type {
  CameraBookmark,
  CustomProperty,
  NodeAnimation,
  NodeAnimationType,
  NodeEvent,
  NodeEventAction,
  NodeEventTrigger,
  SceneLayer,
} from '@twin-studio/schema'

/** 节点事件动作：与 cdp 组件交互一致，仅 6 个事件 */
const ACTION_TRIGGER_OPTIONS: Array<{ value: NodeEventTrigger; label: string; short: string }> = [
  { value: 'click', label: '单击', short: '单击' },
  { value: 'dblclick', label: '双击', short: '双击' },
  { value: 'mouseenter', label: '进入', short: '进入' },
  { value: 'mouseleave', label: '离开', short: '离开' },
  { value: 'mousedown', label: '按下', short: '按下' },
  { value: 'mouseup', label: '抬起', short: '抬起' },
]

/** 事件处理脚本：与 cdp eventHandlers 一致，13 个原生事件 */
const HANDLER_TRIGGER_OPTIONS: Array<{ value: NodeEventTrigger; label: string }> = [
  { value: 'click', label: '单击' },
  { value: 'dblclick', label: '双击' },
  { value: 'contextmenu', label: '上下文菜单' },
  { value: 'mousedown', label: '按下' },
  { value: 'mouseup', label: '抬起' },
  { value: 'mousemove', label: '移动' },
  { value: 'mouseenter', label: '进入' },
  { value: 'hover', label: '悬停' },
  { value: 'mouseleave', label: '离开' },
  { value: 'beginDrag', label: '开始拖拽' },
  { value: 'drag', label: '拖拽' },
  { value: 'endDrag', label: '结束拖拽' },
  { value: 'scroll', label: '滚动' },
]

const COMMON_2D_ACTIONS: Array<{ value: NodeEventAction; label: string }> = [
  { value: 'alert', label: '弹出消息提示' },
  { value: 'toggleVisible', label: '切换目标节点显隐' },
  { value: 'setProperty', label: '修改节点属性 / 样式' },
  { value: 'toggleLayer', label: '切换业务图层显隐' },
  { value: 'openDialog', label: '打开信息弹窗' },
  { value: 'openLink', label: '打开外部链接' },
  { value: 'playNodeAnimation', label: '控制节点动画播放' },
  { value: 'playAnimation', label: '播放 / 暂停时间轴动画' },
  { value: 'script', label: '执行自定义 JS 脚本' },
]

const EXTRA_3D_ACTIONS: Array<{ value: NodeEventAction; label: string }> = [
  { value: 'flyTo', label: '3D 视角定位' },
  { value: 'focusNode', label: '3D 聚焦目标节点' },
  { value: 'toggleExplode', label: '3D 设备爆炸动画' },
  { value: 'floorAnim', label: '3D 空间 / 楼层分解动画' },
  { value: 'toggleRoam', label: '3D 启停路径漫游' },
]

const ANIM_TYPES_2D: Array<{ value: NodeAnimationType; label: string }> = [
  { value: 'blink', label: '闪烁' },
  { value: 'blend', label: '染色呼吸' },
  { value: 'throb', label: '跳动' },
  { value: 'heartbeat', label: '心跳缩放' },
  { value: 'rotation', label: '旋转' },
  { value: 'flow', label: '管线流动' },
  { value: 'path', label: '路径运动' },
  { value: 'custom', label: '自定义属性动画' },
]

const ANIM_TYPES_3D: Array<{ value: NodeAnimationType; label: string }> = [
  { value: 'rotation', label: '3D 旋转' },
  { value: 'throb', label: '上下跳动' },
  { value: 'heartbeat', label: '心跳缩放' },
  { value: 'uv', label: '材质 UV 流动 (UV)' },
  { value: 'path', label: '3D 轨迹运动' },
  { value: 'explode', label: '设备一键爆炸' },
  { value: 'custom', label: '自定义属性动画' },
]

export function CustomPropertiesPanel({
  properties,
  onChange,
}: {
  properties: CustomProperty[]
  onChange: (next: CustomProperty[]) => void
}) {
  const [newKey, setNewKey] = useState('')
  const [newType, setNewType] = useState<CustomProperty['type']>('number')

  const handleAdd = () => {
    const key = newKey.trim().replace(/\s+/g, '_')
    if (!key || properties.some((p) => p.key === key)) return
    const defaultVal =
      newType === 'number' ? 0 : newType === 'boolean' ? true : newType === 'color' ? '#38bdf8' : ''
    onChange([...properties, { key, label: key, type: newType, value: defaultVal, bindable: true }])
    setNewKey('')
  }

  return (
    <section className="space-y-2 border-t border-slate-800 pt-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-400">
          <Database className="size-3" /> 自定义数据属性 (a:*)
        </span>
        <span className="text-[10px] text-slate-500">供数据绑定 / 表达式引用</span>
      </div>

      {properties.length > 0 ? (
        <div className="space-y-1.5">
          {properties.map((prop, idx) => (
            <div key={prop.key} className="space-y-1 rounded border border-slate-800 bg-slate-950/80 p-1.5">
              <div className="flex items-center justify-between gap-1">
                <code className="truncate text-[11px] text-emerald-300">a:{prop.key}</code>
                <div className="flex items-center gap-1.5">
                  <label className="flex items-center gap-0.5 text-[10px] text-slate-400">
                    <input
                      type="checkbox"
                      checked={prop.bindable}
                      onChange={(e) =>
                        onChange(properties.map((p, i) => (i === idx ? { ...p, bindable: e.target.checked } : p)))
                      }
                    />
                    可绑定
                  </label>
                  <button
                    type="button"
                    onClick={() => onChange(properties.filter((_, i) => i !== idx))}
                    className="text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>
              {prop.type === 'boolean' ? (
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(prop.value)}
                    onChange={(e) =>
                      onChange(properties.map((p, i) => (i === idx ? { ...p, value: e.target.checked } : p)))
                    }
                  />
                  {prop.value ? 'true' : 'false'}
                </label>
              ) : prop.type === 'color' ? (
                <GradientColorPicker
                  value={String(prop.value || '#38bdf8')}
                  fallback="#38bdf8"
                  onChange={(next) =>
                    onChange(properties.map((p, i) => (i === idx ? { ...p, value: next } : p)))
                  }
                  className="h-5 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
                />
              ) : (
                <input
                  type={prop.type === 'number' ? 'number' : 'text'}
                  value={String(prop.value)}
                  onChange={(e) =>
                    onChange(
                      properties.map((p, i) =>
                        i === idx
                          ? { ...p, value: prop.type === 'number' ? Number(e.target.value) : e.target.value }
                          : p,
                      ),
                    )
                  }
                  placeholder="默认值"
                  className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[11px] text-slate-100"
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded border border-dashed border-slate-800 px-2 py-1.5 text-[10px] text-slate-500">
          暂无数据属性，添加后即可供数据绑定及动画表达式引用。
        </div>
      )}

      <div className="flex gap-1">
        <input
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          placeholder="属性名如 temp"
          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100"
        />
        <select
          value={newType}
          onChange={(e) => setNewType(e.target.value as CustomProperty['type'])}
          className="rounded border border-slate-700 bg-slate-950 px-1 py-1 text-[11px] text-slate-200"
        >
          <option value="number">数值</option>
          <option value="string">文本</option>
          <option value="boolean">布尔</option>
          <option value="color">颜色</option>
        </select>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded bg-emerald-600/80 px-2 py-1 text-white hover:bg-emerald-500"
        >
          <Plus className="size-3" />
        </button>
      </div>
    </section>
  )
}

export function NodeEventsPanel({
  mode,
  events,
  handlers = {},
  targetOptions,
  layers = [],
  bookmarks = [],
  nodeAnimations = [],
  onChange,
  onHandlersChange,
}: {
  mode: '2d' | '3d'
  events: NodeEvent[]
  handlers?: Record<string, string>
  targetOptions: { id: string; name: string }[]
  layers?: SceneLayer[]
  bookmarks?: CameraBookmark[]
  nodeAnimations?: NodeAnimation[]
  onChange: (next: NodeEvent[]) => void
  onHandlersChange?: (next: Record<string, string>) => void
}) {
  const [handlerOpen, setHandlerOpen] = useState(false)
  const [actionTrigger, setActionTrigger] = useState<NodeEventTrigger | null>(null)
  const handlerCount = Object.values(handlers).filter((code) => code.trim().length > 0).length
  const actionOptions = mode === '3d' ? [...COMMON_2D_ACTIONS, ...EXTRA_3D_ACTIONS] : COMMON_2D_ACTIONS
  const activeOption = ACTION_TRIGGER_OPTIONS.find((opt) => opt.value === actionTrigger)
  const triggerEvents = actionTrigger ? events.filter((ev) => ev.trigger === actionTrigger) : []

  const handleAdd = () => {
    if (!actionTrigger) return
    onChange([
      ...events,
      {
        id: `ev-${Date.now().toString(36)}`,
        trigger: actionTrigger,
        action: 'alert',
        value: '设备状态正常',
      },
    ])
  }

  const updateEvent = (id: string, patch: Partial<NodeEvent>) => {
    onChange(events.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  const updateAt = (idx: number, patch: Partial<NodeEvent>) => {
    const target = triggerEvents[idx]
    if (target) updateEvent(target.id, patch)
  }

  const removeEvent = (id: string) => {
    onChange(events.filter((item) => item.id !== id))
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[11px] font-medium text-amber-400">
          <Zap className="size-3" /> 交互事件
        </span>
        <span className="text-[10px] text-slate-500">预览态生效</span>
      </div>

      <div className="grid grid-cols-[72px_1fr] gap-1.5 rounded border border-slate-800 bg-slate-950/60 p-2">
        <button
          type="button"
          onClick={() => setHandlerOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 rounded border border-amber-500/30 bg-amber-500/10 px-1 py-1.5 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
        >
          <span>事件处理</span>
          <span className="text-[9px] font-normal text-amber-400/80">
            {handlerCount > 0 ? `${handlerCount} 个已配置` : '编写脚本'}
          </span>
        </button>
        <div className="grid grid-cols-3 gap-1">
          {ACTION_TRIGGER_OPTIONS.map((opt) => {
            const count = events.filter((ev) => ev.trigger === opt.value).length
            const hasHandler = Boolean(handlers[opt.value]?.trim())
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setActionTrigger(opt.value)}
                className="relative rounded border border-slate-700 bg-slate-900 px-1 py-1 text-[10px] text-slate-400 hover:border-amber-500/60 hover:text-slate-200"
              >
                {opt.short}
                {count > 0 ? (
                  <span className="absolute top-0.5 right-1 text-[9px] text-amber-300">{count}</span>
                ) : null}
                {hasHandler ? (
                  <span className="absolute bottom-0.5 left-1 size-1.5 rounded-full bg-emerald-400" />
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
      <div className="text-[10px] text-slate-500">
        点击「事件处理」编辑事件脚本；点击事件配置该事件的交互动作。
      </div>

      {actionTrigger ? (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-6"
          onMouseDown={() => setActionTrigger(null)}
        >
          <div
            className="flex max-h-[82vh] w-[720px] max-w-full flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs shadow-2xl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 font-medium text-slate-200">
              <span>{activeOption?.label ?? '事件'} · 交互动作</span>
              <button
                type="button"
                onClick={() => setActionTrigger(null)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">动作列表 ({triggerEvents.length})</span>
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300 hover:bg-amber-500/30"
                >
                  <Plus className="size-3" /> 添加动作
                </button>
              </div>

              {triggerEvents.length === 0 ? (
                <div className="rounded border border-dashed border-slate-800 px-2 py-3 text-center text-[10px] text-slate-500">
                  当前「{activeOption?.short}」事件暂无动作。
                </div>
              ) : null}

              {triggerEvents.map((ev, idx) => (
        <div key={ev.id} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/80 p-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-medium text-amber-300">{activeOption?.short} · 动作</span>
            <button
              type="button"
              onClick={() => removeEvent(ev.id)}
              className="rounded p-0.5 text-slate-500 hover:text-red-400"
            >
              <Trash2 className="size-3" />
            </button>
          </div>

          <select
            value={ev.action}
            onChange={(e) => updateEvent(ev.id, { action: e.target.value as NodeEventAction })}
            className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
          >
            {actionOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(ev.dbCheck)}
              onChange={(e) => updateEvent(ev.id, { dbCheck: e.target.checked })}
              className="accent-amber-500"
            />
            二次确认
          </label>

          {ev.dbCheck ? (
            <div className="grid grid-cols-2 gap-1">
              <input
                value={ev.title ?? ''}
                onChange={(e) => updateEvent(ev.id, { title: e.target.value || undefined })}
                placeholder="确认标题"
                className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
              />
              <input
                value={ev.message ?? ''}
                onChange={(e) => updateEvent(ev.id, { message: e.target.value || undefined })}
                placeholder="确认内容"
                className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
              />
            </div>
          ) : null}

          {ev.trigger === 'valueChange' ? (
            <input
              value={ev.conditionExpression ?? ''}
              onChange={(e) => updateAt(idx, { conditionExpression: e.target.value || undefined })}
              placeholder="可选触发条件表达式，如 a:temp > 80"
              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
            />
          ) : null}

          {['toggleVisible', 'setProperty', 'focusNode', 'toggleExplode', 'floorAnim'].includes(ev.action) ? (
            <select
              value={ev.targetId ?? ''}
              onChange={(e) => updateAt(idx, { targetId: e.target.value || undefined })}
              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
            >
              <option value="">
                {ev.action === 'toggleExplode' || ev.action === 'floorAnim' ? '作用于全局 / 当前节点' : '选择目标节点…'}
              </option>
              {targetOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          ) : null}

          {ev.action === 'toggleLayer' ? (
            <select
              value={ev.targetId ?? ''}
              onChange={(e) => updateAt(idx, { targetId: e.target.value || undefined })}
              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
            >
              <option value="">选择业务图层…</option>
              {layers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          ) : null}

          {ev.action === 'flyTo' ? (
            <select
              value={ev.targetId ?? ''}
              onChange={(e) => updateAt(idx, { targetId: e.target.value || undefined })}
              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
            >
              <option value="">默认第一个预设视角</option>
              {bookmarks.map((bm) => (
                <option key={bm.id} value={bm.id}>
                  {bm.name}
                </option>
              ))}
            </select>
          ) : null}

          {ev.action === 'setProperty' ? (
            <div className="grid grid-cols-2 gap-1">
              <input
                value={ev.propertyName ?? ''}
                onChange={(e) => updateAt(idx, { propertyName: e.target.value })}
                placeholder="属性名如 text / fill"
                className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
              />
              <input
                value={ev.value ?? ''}
                onChange={(e) => updateAt(idx, { value: e.target.value })}
                placeholder="目标属性值"
                className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
              />
            </div>
          ) : null}

          {ev.action === 'playNodeAnimation' ? (
            <select
              value={ev.animationName ?? ''}
              onChange={(e) => updateAt(idx, { animationName: e.target.value || undefined })}
              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
            >
              <option value="">选择节点动画…</option>
              {nodeAnimations.map((a) => (
                <option key={a.id} value={a.name}>
                  {a.name} ({a.type})
                </option>
              ))}
            </select>
          ) : null}

          {ev.action === 'floorAnim' ? (
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>楼层展开强度</span>
                <span>{Math.round(((ev.floorGap ?? 0.8) / 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={ev.floorGap ?? 0.8}
                onChange={(e) => updateAt(idx, { floorGap: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </label>
          ) : null}

          {ev.action === 'toggleExplode' ? (
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px] text-amber-300">
                <span>爆炸扩散系数</span>
                <span>{(ev.explodeScope ?? 0.75).toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={ev.explodeScope ?? 0.75}
                onChange={(e) => updateAt(idx, { explodeScope: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
          ) : null}

          {['alert', 'openDialog', 'openLink', 'script'].includes(ev.action) ? (
            <input
              value={ev.value ?? ''}
              onChange={(e) => updateAt(idx, { value: e.target.value })}
              placeholder={
                ev.action === 'script'
                  ? "notify('温度:' + node.name)"
                  : ev.action === 'openLink'
                    ? 'https://example.com'
                    : ev.action === 'openDialog'
                      ? '弹窗标题与展示说明'
                      : '提示文案'
              }
              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100"
            />
          ) : null}

          <div className="space-y-1 pt-1">
            <div className="text-[10px] text-slate-400">动作函数</div>
            <div className="overflow-hidden rounded border border-slate-700 bg-slate-950">
              <div className="border-b border-slate-800 px-2 py-1 font-mono text-[10px] text-sky-300">
                function(rt, view, data, event) {'{'}
              </div>
              <textarea
                value={ev.actionFunction ?? ''}
                onChange={(e) =>
                  updateEvent(ev.id, { actionFunction: e.target.value || undefined })
                }
                spellCheck={false}
                rows={3}
                placeholder="  // 在这里编写动作附加逻辑"
                className="w-full resize-y bg-slate-950 px-2 py-1.5 font-mono text-[11px] leading-relaxed text-slate-100 outline-none"
              />
              <div className="border-t border-slate-800 px-2 py-1 font-mono text-[10px] text-sky-300">
                {'}'}
              </div>
            </div>
          </div>
        </div>
      ))}
            </div>
            <div className="flex justify-end border-t border-slate-800 px-3 py-2">
              <button
                type="button"
                onClick={() => setActionTrigger(null)}
                className="rounded bg-slate-800 px-3 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {handlerOpen ? (
        <EventHandlerDialog
          handlers={handlers}
          onChange={onHandlersChange}
          onClose={() => setHandlerOpen(false)}
        />
      ) : null}
    </section>
  )
}

export function EventHandlerDialog({
  handlers,
  onChange,
  onClose,
}: {
  handlers: Record<string, string>
  onChange?: (next: Record<string, string>) => void
  onClose: () => void
}) {
  const [active, setActive] = useState<NodeEventTrigger>('click')
  const activeOption = HANDLER_TRIGGER_OPTIONS.find((opt) => opt.value === active)
  const value = handlers[active] ?? ''
  const readOnly = !onChange

  const updateHandler = (code: string) => {
    if (!onChange) return
    const next = { ...handlers }
    if (code.trim()) next[active] = code
    else delete next[active]
    onChange(next)
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-6"
      onMouseDown={onClose}
    >
      <div
        className="flex h-[540px] w-[760px] max-w-full flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 text-xs shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 font-medium text-slate-200">
          <span>事件处理</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-800 px-2 py-1.5">
            {HANDLER_TRIGGER_OPTIONS.map((opt) => {
              const configured = Boolean(handlers[opt.value]?.trim())
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setActive(opt.value)}
                  className={`relative shrink-0 rounded px-2 py-1 text-[11px] ${
                    active === opt.value
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                  {configured ? (
                    <span className="absolute top-0.5 right-0.5 size-1 rounded-full bg-emerald-400" />
                  ) : null}
                </button>
              )
            })}
          </div>
          <div className="flex min-h-0 flex-1 flex-col p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-medium text-amber-300">
                {activeOption?.label ?? '事件'} 处理脚本
              </span>
              <button
                type="button"
                disabled={readOnly || !value}
                onClick={() => updateHandler('')}
                className="rounded border border-slate-700 px-2 py-0.5 text-[10px] text-slate-400 hover:border-red-500 hover:text-red-300 disabled:opacity-40"
              >
                清空
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded border border-slate-700 bg-slate-950">
              <div className="border-b border-slate-800 px-2 py-1 font-mono text-[11px] text-sky-300">
                function(event, data, view, point, width, height) {'{'}
              </div>
              <textarea
                value={value}
                readOnly={readOnly}
                onChange={(e) => updateHandler(e.target.value)}
                spellCheck={false}
                placeholder="  // 在这里编写事件处理逻辑"
                className="min-h-0 flex-1 resize-none bg-slate-950 px-2 py-1.5 font-mono text-[11px] leading-relaxed text-slate-100 outline-none"
              />
              <div className="border-t border-slate-800 px-2 py-1 font-mono text-[11px] text-sky-300">
                {'}'}
              </div>
            </div>
            <p className="mt-2 text-[10px] text-slate-500">
              函数签名已固定，编辑框只填写函数体；预览态触发对应事件时执行。
            </p>
          </div>
        </div>
        <div className="flex justify-end border-t border-slate-800 px-3 py-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-slate-800 px-3 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}

export function NodeAnimationsPanel({
  mode,
  animations,
  customProperties = [],
  onChange,
  onPreviewExplode,
}: {
  mode: '2d' | '3d'
  animations: NodeAnimation[]
  customProperties?: CustomProperty[]
  onChange: (next: NodeAnimation[]) => void
  onPreviewExplode?: (factor: number) => void
}) {
  const typeOptions = mode === '3d' ? ANIM_TYPES_3D : ANIM_TYPES_2D

  const handleAdd = () => {
    const idx = animations.length + 1
    onChange([
      ...animations,
      {
        id: `anim-${Date.now().toString(36)}`,
        name: `动画 ${idx}`,
        type: mode === '3d' ? 'rotation' : 'blink',
        triggerMode: 'auto',
        durationMs: 1200,
        loop: 'infinite',
        retrace: false,
      },
    ])
  }

  const updateAt = (idx: number, patch: Partial<NodeAnimation>) => {
    onChange(animations.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[11px] font-medium text-sky-400">
          <Film className="size-3" /> 节点动画配置
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center gap-0.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/30"
        >
          <Plus className="size-3" /> 添加动画
        </button>
      </div>

      {animations.length === 0 ? (
        <div className="rounded border border-dashed border-slate-800 px-2 py-2 text-[10px] text-slate-500">
          暂无节点动画。支持配置自动播放、交互触发、条件表达式或数据源驱动{mode === '3d' ? '（含 3D 设备一键爆炸）' : ''}。
        </div>
      ) : null}

      {animations.map((anim, idx) => (
        <div key={anim.id} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/80 p-2">
          <div className="flex items-center justify-between gap-1">
            <input
              value={anim.name}
              onChange={(e) => updateAt(idx, { name: e.target.value })}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[11px] font-medium text-slate-100"
            />
            <button
              type="button"
              onClick={() => onChange(animations.filter((_, i) => i !== idx))}
              className="rounded p-0.5 text-slate-500 hover:text-red-400"
            >
              <Trash2 className="size-3" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <label className="space-y-0.5">
              <span className="text-[10px] text-slate-500">动画类型</span>
              <select
                value={anim.type}
                onChange={(e) => {
                  const nextType = e.target.value as NodeAnimationType
                  updateAt(idx, {
                    type: nextType,
                    ...(nextType === 'explode' ? { explodeScope: anim.explodeScope ?? 2, explodeState: 'expand', loop: 'once' } : {}),
                  })
                }}
                className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
              >
                {typeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-slate-500">触发条件</span>
              <select
                value={anim.triggerMode}
                onChange={(e) => updateAt(idx, { triggerMode: e.target.value as NodeAnimation['triggerMode'] })}
                className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-sky-300"
              >
                <option value="auto">加载自动播放</option>
                <option value="none">无</option>
                <option value="data">数据驱动</option>
                <option value="manual">仅交互事件触发</option>
                <option value="expression">表达式条件触发</option>
                <option value="datasource">数据源测点触发</option>
              </select>
            </label>
          </div>

          {anim.triggerMode === 'expression' ? (
            <div className="space-y-1">
              <input
                value={anim.expression ?? ''}
                onChange={(e) => updateAt(idx, { expression: e.target.value })}
                placeholder="条件表达式，如 a:temp > 80 && a:running == true"
                className="w-full rounded border border-sky-700/60 bg-slate-900 px-1.5 py-1 font-mono text-[10px] text-sky-200"
              />
              {customProperties.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {customProperties.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => updateAt(idx, { expression: `${anim.expression ? `${anim.expression} ` : ''}a:${p.key}` })}
                      className="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 font-mono text-[9px] text-emerald-300 hover:border-emerald-500"
                    >
                      +a:{p.key}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {anim.triggerMode === 'datasource' ? (
            <div className="space-y-1 rounded border border-dashed border-slate-700 bg-slate-900/60 p-1.5">
              <div className="text-[10px] text-slate-400">数据源测点槽位（IoT 对接后生效）</div>
              <input
                value={anim.dataSourceId ?? ''}
                onChange={(e) => updateAt(idx, { dataSourceId: e.target.value })}
                placeholder="测点/数据源标识如 device01.temp"
                className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-100"
              />
              <div className="grid grid-cols-2 gap-1">
                <select
                  value={anim.operator ?? '>'}
                  onChange={(e) => updateAt(idx, { operator: e.target.value as NodeAnimation['operator'] })}
                  className="rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-[11px] text-slate-200"
                >
                  <option value="==">等于 (==)</option>
                  <option value="!=">不等于 (!=)</option>
                  <option value=">">大于 (&gt;)</option>
                  <option value=">=">大于等于 (&gt;=)</option>
                  <option value="<">小于 (&lt;)</option>
                  <option value="<=">小于等于 (&lt;=)</option>
                </select>
                <input
                  value={anim.compareValue ?? ''}
                  onChange={(e) => updateAt(idx, { compareValue: e.target.value })}
                  placeholder="阈值如 80"
                  className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-100"
                />
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-1">
            <label className="space-y-0.5">
              <span className="text-[10px] text-slate-500">时长 (ms)</span>
              <NumberInput
                min={100}
                step={100}
                value={anim.durationMs}
                onChange={(e) => updateAt(idx, { durationMs: Math.max(100, Number(e.target.value) || 1000) })}
                className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[11px] text-slate-100"
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-slate-500">播放模式</span>
              <select
                value={anim.loop}
                onChange={(e) => updateAt(idx, { loop: e.target.value as 'once' | 'infinite' })}
                className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
              >
                <option value="once">播放一次</option>
                <option value="infinite">无限循环</option>
              </select>
            </label>
          </div>

          {anim.type === 'explode' && mode === '3d' ? (
            <div className="space-y-1.5 border-t border-slate-800 pt-1.5">
              <div className="grid grid-cols-2 gap-1">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-amber-300">爆炸状态</span>
                  <select
                    value={anim.explodeState ?? 'expand'}
                    onChange={(e) => updateAt(idx, { explodeState: e.target.value as 'expand' | 'collapse' })}
                    className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200"
                  >
                    <option value="expand">展开分解</option>
                    <option value="collapse">收起合拢</option>
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-amber-300">扩散范围 (1~5)</span>
                  <NumberInput
                    min={0.5}
                    max={5}
                    step={0.2}
                    value={anim.explodeScope ?? 2}
                    onChange={(e) => updateAt(idx, { explodeScope: Math.max(0.5, Math.min(5, Number(e.target.value) || 2)) })}
                    className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[11px] text-slate-100"
                  />
                </label>
              </div>
              {onPreviewExplode ? (
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onPreviewExplode(Math.min(1, (anim.explodeScope ?? 2) / 2.5))}
                    className="flex flex-1 items-center justify-center gap-1 rounded bg-amber-500/20 py-1 text-[10px] text-amber-300 hover:bg-amber-500/35"
                  >
                    <Play className="size-3" /> 预览爆炸
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreviewExplode(0)}
                    className="flex items-center justify-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] text-slate-300 hover:text-white"
                  >
                    <RotateCcw className="size-3" /> 复位
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ))}
    </section>
  )
}
