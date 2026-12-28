import { NumberInput } from '@/components/NumberInput'
import { DEFAULT_CANVAS2D_CONFIG, type Canvas2DConfig } from '@twin-studio/schema'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { ChevronDown, ChevronRight, Link2, Plus, Settings2, Trash2, Unlink2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import {
  Canvas2DEventModal,
  NODE_EVENT_DEFS,
  SCENE_EVENT_DEFS,
  type Canvas2DEventModalState,
} from '@/components/Canvas2DEventModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'

const RESOLUTION_PRESETS: Array<{ label: string; width: number; height: number }> = [
  { label: '1920 x 1080', width: 1920, height: 1080 },
  { label: '1080 x 1920', width: 1080, height: 1920 },
  { label: '1440 x 900', width: 1440, height: 900 },
  { label: '1280 x 960', width: 1280, height: 960 },
  { label: '1024 x 768', width: 1024, height: 768 },
  { label: '1280 x 720', width: 1280, height: 720 },
  { label: '720 x 1280', width: 720, height: 1280 },
  { label: '2560 x 1440', width: 2560, height: 1440 },
  { label: '2560 x 1080', width: 2560, height: 1080 },
  { label: '3440 x 1440', width: 3440, height: 1440 },
  { label: '3840 x 1080', width: 3840, height: 1080 },
  { label: '3840 x 2160', width: 3840, height: 2160 },
  { label: '5120 x 1440', width: 5120, height: 1440 },
]

const COMPONENT_STYLE_OPTIONS: Array<{ value: Canvas2DConfig['componentStyle']; label: string }> = [
  { value: '', label: '默认' },
  { value: '深蓝', label: '深蓝' },
  { value: '深绿', label: '深绿' },
  { value: '浅蓝', label: '浅蓝' },
  { value: '浅绿', label: '浅绿' },
]

function CollapsibleSection({
  title,
  badge,
  defaultOpen = true,
  children,
}: {
  title: string
  badge?: string | number
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-sky-400 hover:bg-slate-800/40"
      >
        <span className="flex items-center gap-1">
          {open ? <ChevronDown className="size-3 text-slate-400" /> : <ChevronRight className="size-3 text-slate-500" />}
          <span>{title}</span>
        </span>
        {badge !== undefined ? <span className="text-[10px] font-normal text-slate-500">{badge}</span> : null}
      </button>
      {open ? <div className="space-y-2.5 border-t border-slate-800/70 p-2.5">{children}</div> : null}
    </section>
  )
}

function NumberField({
  label,
  value,
  min,
  max,
  fallback,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  fallback: number
  onChange: (next: number) => void
}) {
  const [draft, setDraft] = useState(String(value))
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!focused) setDraft(String(value))
  }, [value, focused])

  const clamp = (raw: number) => {
    let next = Number.isFinite(raw) ? raw : fallback
    if (min !== undefined) next = Math.max(min, next)
    if (max !== undefined) next = Math.min(max, next)
    return next
  }

  const commit = () => {
    const raw = draft.trim()
    const next = clamp(raw === '' ? fallback : Number(raw))
    setDraft(String(next))
    onChange(next)
  }

  return (
    <label className="space-y-1 text-[11px] text-slate-400">
      <span>{label}</span>
      <NumberInput
        min={min}
        max={max}
        value={draft}
        onChange={(e) => {
          const next = e.target.value
          setDraft(next)
          if (next.trim() !== '') {
            const parsed = Number(next)
            if (Number.isFinite(parsed)) onChange(clamp(parsed))
          }
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          commit()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit()
            e.currentTarget.blur()
          } else if (e.key === 'Escape') {
            setDraft(String(value))
            e.currentTarget.blur()
          }
        }}
        className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none focus:border-sky-500"
      />
    </label>
  )
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-3.5 accent-sky-500"
      />
      <span>{label}</span>
    </label>
  )
}

export function Canvas2DInspector({
  currentSceneId,
  config,
  tab,
  onChange,
}: {
  currentSceneId: string
  config?: Partial<Canvas2DConfig>
  tab: 'prop' | 'events'
  onChange: (patch: Partial<Canvas2DConfig>) => void
}) {
  const cfg: Canvas2DConfig = { ...DEFAULT_CANVAS2D_CONFIG, ...(config ?? {}) }
  const nodes2d = useStudioStore((s) => s.document.nodes2d)
  const scenesByCategory = useSceneListStore((s) => s.scenesByCategory)
  const ensureSceneSummaries = useSceneListStore((s) => s.ensureSceneSummaries)
  const bannerCandidates = [...scenesByCategory.dashboard, ...scenesByCategory.scada].filter(
    (s) => s.id !== currentSceneId,
  )
  const allSceneOptions = [
    ...scenesByCategory.dashboard,
    ...scenesByCategory.scada,
    ...scenesByCategory.scene3d,
  ].map((s) => ({ id: s.id, name: s.name }))

  const [guideAxis, setGuideAxis] = useState<'x' | 'y'>('x')
  const [guideInput, setGuideInput] = useState('')
  const [eventModal, setEventModal] = useState<Canvas2DEventModalState | null>(null)

  useEffect(() => {
    if (tab !== 'events' && !cfg.bannerEnabled && !eventModal) return
    void ensureSceneSummaries()
  }, [tab, cfg.bannerEnabled, eventModal, ensureSceneSummaries])

  const currentResValue = `${cfg.width}*${cfg.height}`
  const hasPresetRes = RESOLUTION_PRESETS.some((p) => `${p.width}*${p.height}` === currentResValue)

  const handleWidthChange = (nextW: number) => {
    const w = Math.max(320, nextW || 1920)
    if (cfg.sizeAspectRatioEnabled && cfg.width > 0 && cfg.height > 0) {
      const ratio = cfg.width / cfg.height
      onChange({ width: w, height: Math.max(240, Math.round(w / ratio)) })
    } else {
      onChange({ width: w })
    }
  }

  const handleHeightChange = (nextH: number) => {
    const h = Math.max(240, nextH || 1080)
    if (cfg.sizeAspectRatioEnabled && cfg.width > 0 && cfg.height > 0) {
      const ratio = cfg.width / cfg.height
      onChange({ height: h, width: Math.max(320, Math.round(h * ratio)) })
    } else {
      onChange({ height: h })
    }
  }

  const handleAddGuide = () => {
    const num = Number(guideInput)
    if (!Number.isFinite(num)) return
    if (guideAxis === 'x') {
      if (!cfg.xAlignmentGuides.includes(num)) {
        onChange({ xAlignmentGuides: [...cfg.xAlignmentGuides, num] })
      }
    } else if (!cfg.yAlignmentGuides.includes(num)) {
      onChange({ yAlignmentGuides: [...cfg.yAlignmentGuides, num] })
    }
    setGuideInput('')
  }

  if (tab === 'events') {
    const sceneConfiguredCount = SCENE_EVENT_DEFS.filter(
      (d) => (cfg.sceneEventActions[d.key]?.length ?? 0) > 0,
    ).length
    const nodeConfiguredCount = NODE_EVENT_DEFS.filter(
      (d) => (cfg.nodeEventActions[d.key]?.length ?? 0) > 0,
    ).length

    return (
      <>
        <div className="space-y-3">
          {/* 1. 场景事件：2 列按钮网格，点击弹大弹框 */}
          <CollapsibleSection title="场景事件" badge={sceneConfiguredCount} defaultOpen>
            <div className="grid grid-cols-2 gap-1.5">
              {SCENE_EVENT_DEFS.map((def) => {
                const count = cfg.sceneEventActions[def.key]?.length ?? 0
                const configured = count > 0
                return (
                  <button
                    key={def.key}
                    type="button"
                    onClick={() => setEventModal({ kind: 'scene', activeKey: def.key })}
                    className={`flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-left text-[11px] transition ${
                      configured
                        ? 'border-sky-500/60 bg-sky-500/15 font-medium text-sky-300 hover:bg-sky-500/25'
                        : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-sky-500/60 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{def.label}</span>
                    {configured ? (
                      <span className="shrink-0 rounded-full bg-emerald-500/25 px-1.5 text-[9px] text-emerald-300">
                        {count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </CollapsibleSection>

          {/* 2. 节点事件：2 列按钮网格，点击弹大弹框 */}
          <CollapsibleSection title="节点事件" badge={nodeConfiguredCount} defaultOpen>
            <div className="grid grid-cols-2 gap-1.5">
              {NODE_EVENT_DEFS.map((def) => {
                const count = cfg.nodeEventActions[def.key]?.length ?? 0
                const configured = count > 0
                return (
                  <button
                    key={def.key}
                    type="button"
                    onClick={() => setEventModal({ kind: 'node', activeKey: def.key })}
                    className={`flex items-center justify-between gap-1 rounded border px-2 py-1.5 text-left text-[11px] transition ${
                      configured
                        ? 'border-sky-500/60 bg-sky-500/15 font-medium text-sky-300 hover:bg-sky-500/25'
                        : 'border-slate-700/90 bg-slate-900/80 text-slate-300 hover:border-sky-500/60 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{def.label}</span>
                    {configured ? (
                      <span className="shrink-0 rounded-full bg-emerald-500/25 px-1.5 text-[9px] text-emerald-300">
                        {count}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </CollapsibleSection>

          {/* 3. 订阅事件 */}
          <CollapsibleSection title="订阅事件" badge={cfg.notifierEvents.length} defaultOpen>
            {cfg.notifierEvents.length > 0 ? (
              <div className="space-y-1">
                {cfg.notifierEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setEventModal({ kind: 'notifier', activeId: ev.id })}
                    className="flex cursor-pointer items-center justify-between gap-1 rounded border border-slate-800 bg-slate-900/80 px-2 py-1.5 text-[11px] text-slate-200 hover:border-sky-500/60"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <Settings2 className="size-3 shrink-0 text-sky-400" />
                      <span className="truncate">{ev.name}</span>
                    </span>
                    <button
                      type="button"
                      title="删除"
                      onClick={(e) => {
                        e.stopPropagation()
                        onChange({ notifierEvents: cfg.notifierEvents.filter((x) => x.id !== ev.id) })
                      }}
                      className="shrink-0 rounded p-0.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setEventModal({ kind: 'notifier' })}
              className="flex w-full items-center justify-center gap-1 rounded border border-dashed border-sky-500/50 bg-sky-500/10 py-1.5 text-[11px] text-sky-300 hover:bg-sky-500/20"
            >
              <Plus className="size-3" /> 订阅事件配置
            </button>
          </CollapsibleSection>

          {/* 4. 定时器事件 */}
          <CollapsibleSection title="定时器事件" badge={cfg.timerEvents.length} defaultOpen>
            {cfg.timerEvents.length > 0 ? (
              <div className="space-y-1">
                {cfg.timerEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setEventModal({ kind: 'timer', activeId: ev.id })}
                    className="flex cursor-pointer items-center justify-between gap-1 rounded border border-slate-800 bg-slate-900/80 px-2 py-1.5 text-[11px] text-slate-200 hover:border-sky-500/60"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <Settings2 className="size-3 shrink-0 text-amber-400" />
                      <span className="truncate">{ev.name}</span>
                      <span className="shrink-0 text-[10px] text-slate-500">{ev.intervalMs}ms</span>
                    </span>
                    <button
                      type="button"
                      title="删除"
                      onClick={(e) => {
                        e.stopPropagation()
                        onChange({ timerEvents: cfg.timerEvents.filter((x) => x.id !== ev.id) })
                      }}
                      className="shrink-0 rounded p-0.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setEventModal({ kind: 'timer' })}
              className="flex w-full items-center justify-center gap-1 rounded border border-dashed border-sky-500/50 bg-sky-500/10 py-1.5 text-[11px] text-sky-300 hover:bg-sky-500/20"
            >
              <Plus className="size-3" /> 定时器事件配置
            </button>
          </CollapsibleSection>

          {/* 5. 多屏联动事件 */}
          <CollapsibleSection title="多屏联动事件" badge={cfg.multiScreenEvents.length} defaultOpen>
            {cfg.multiScreenEvents.length > 0 ? (
              <div className="space-y-1">
                {cfg.multiScreenEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setEventModal({ kind: 'multiScreen', activeId: ev.id })}
                    className="flex cursor-pointer items-center justify-between gap-1 rounded border border-slate-800 bg-slate-900/80 px-2 py-1.5 text-[11px] text-slate-200 hover:border-sky-500/60"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <Settings2 className="size-3 shrink-0 text-emerald-400" />
                      <span className="truncate">{ev.name}</span>
                    </span>
                    <button
                      type="button"
                      title="删除"
                      onClick={(e) => {
                        e.stopPropagation()
                        onChange({ multiScreenEvents: cfg.multiScreenEvents.filter((x) => x.id !== ev.id) })
                      }}
                      className="shrink-0 rounded p-0.5 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setEventModal({ kind: 'multiScreen' })}
              className="flex w-full items-center justify-center gap-1 rounded border border-dashed border-sky-500/50 bg-sky-500/10 py-1.5 text-[11px] text-sky-300 hover:bg-sky-500/20"
            >
              <Plus className="size-3" /> 多屏联动事件配置
            </button>
          </CollapsibleSection>
        </div>

        {eventModal ? (
          <Canvas2DEventModal
            modal={eventModal}
            nodes2d={nodes2d}
            sceneOptions={allSceneOptions}
            sceneEventActions={cfg.sceneEventActions}
            nodeEventActions={cfg.nodeEventActions}
            notifierEvents={cfg.notifierEvents}
            timerEvents={cfg.timerEvents}
            multiScreenEvents={cfg.multiScreenEvents}
            onClose={() => setEventModal(null)}
            onSaveSceneActions={(sceneEventActions) => onChange({ sceneEventActions })}
            onSaveNodeActions={(nodeEventActions) => onChange({ nodeEventActions })}
            onSaveNotifiers={(notifierEvents) => onChange({ notifierEvents })}
            onSaveTimers={(timerEvents) => onChange({ timerEvents })}
            onSaveMultiScreens={(multiScreenEvents) => onChange({ multiScreenEvents })}
          />
        ) : null}
      </>
    )
  }

  return (
    <div className="space-y-3">
      {/* 1. 基础 */}
      <CollapsibleSection title="基础" defaultOpen>
        {/* 分辨率下拉框 */}
        <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
          <span className="shrink-0">分辨率</span>
          <select
            value={hasPresetRes ? currentResValue : 'custom'}
            onChange={(e) => {
              const val = e.target.value
              if (val === 'custom') return
              const [wStr, hStr] = val.split('*')
              const w = Number(wStr)
              const h = Number(hStr)
              if (w > 0 && h > 0) onChange({ width: w, height: h })
            }}
            className="w-36 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 outline-none focus:border-sky-500"
          >
            {!hasPresetRes ? (
              <option value="custom">
                自定义 ({cfg.width} x {cfg.height})
              </option>
            ) : null}
            {RESOLUTION_PRESETS.map((p) => (
              <option key={p.label} value={`${p.width}*${p.height}`}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        {/* 组件样式下拉框 */}
        <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
          <span className="shrink-0">组件样式</span>
          <select
            value={cfg.componentStyle}
            onChange={(e) => onChange({ componentStyle: e.target.value as Canvas2DConfig['componentStyle'] })}
            className="w-36 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 outline-none focus:border-sky-500"
          >
            {COMPONENT_STYLE_OPTIONS.map((opt) => (
              <option key={opt.value || 'default'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {/* 宽 / 锁定宽高比 / 高 */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>宽 (W)</span>
            <DraftNumberInput
              min={320}
              value={cfg.width}
              onValueChange={handleWidthChange}
              className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none focus:border-sky-500"
            />
          </label>
          <button
            type="button"
            title={cfg.sizeAspectRatioEnabled ? '已锁定宽高比（点击解锁）' : '锁定宽高比'}
            onClick={() => onChange({ sizeAspectRatioEnabled: !cfg.sizeAspectRatioEnabled })}
            className={`mb-0.5 rounded border p-1.5 transition ${
              cfg.sizeAspectRatioEnabled
                ? 'border-sky-500/60 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-900 text-slate-500 hover:text-slate-300'
            }`}
          >
            {cfg.sizeAspectRatioEnabled ? <Link2 className="size-3" /> : <Unlink2 className="size-3" />}
          </button>
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>高 (H)</span>
            <DraftNumberInput
              min={240}
              value={cfg.height}
              onValueChange={handleHeightChange}
              className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none focus:border-sky-500"
            />
          </label>
        </div>

        {/* 背景颜色 + 背景范围 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>背景</span>
            <div className="flex items-center gap-1.5">
              <GradientColorPicker
                value={cfg.backgroundColor}
                onChange={(next) => onChange({ backgroundColor: next })}
                className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
              />
              <input
                value={cfg.backgroundColor}
                onChange={(e) => onChange({ backgroundColor: e.target.value })}
                className="w-20 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-slate-200 outline-none focus:border-sky-500"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>背景模式</span>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  ['screen', '整屏'],
                  ['display', '图纸'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChange({ backgroundMode: val })}
                  className={`rounded px-2 py-0.5 text-[11px] ${
                    cfg.backgroundMode === val
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <ToggleRow
          label="自适应铺满"
          checked={cfg.fullscreenable}
          onChange={(fullscreenable) => onChange({ fullscreenable })}
        />

        {cfg.fullscreenable ? (
          <>
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
              <span>全屏模式</span>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    ['fill', '填充'],
                    ['uniform', '等比'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChange({ fullscreenMode: val })}
                    className={`rounded px-2 py-0.5 text-[11px] ${
                      cfg.fullscreenMode === val
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
              <span>全屏锁定</span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ['none', '无'],
                    ['h', '水平'],
                    ['v', '垂直'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChange({ fullscreenLock: val })}
                    className={`rounded px-2 py-0.5 text-[11px] ${
                      cfg.fullscreenLock === val
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <ToggleRow label="可缩放" checked={cfg.zoomable} onChange={(zoomable) => onChange({ zoomable })} />
            <ToggleRow label="可平移" checked={cfg.pannable} onChange={(pannable) => onChange({ pannable })} />
          </div>
        )}

        <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
          <ToggleRow
            label="可框选"
            checked={cfg.rectSelectable}
            onChange={(rectSelectable) => onChange({ rectSelectable })}
          />
          <ToggleRow
            label="锚点可编辑"
            checked={cfg.anchorEditable}
            onChange={(anchorEditable) => onChange({ anchorEditable })}
          />
          <ToggleRow
            label="选中边框可见"
            checked={cfg.selectBorderVisible}
            onChange={(selectBorderVisible) => onChange({ selectBorderVisible })}
          />
          <ToggleRow label="开启流动" checked={cfg.flow} onChange={(flow) => onChange({ flow })} />
        </div>
      </CollapsibleSection>

      {/* 2. 配置 */}
      <CollapsibleSection title="配置" defaultOpen={false}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <label className="flex shrink-0 cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={cfg.bannerEnabled}
                onChange={(e) => onChange({ bannerEnabled: e.target.checked })}
                className="size-3.5 accent-sky-500"
              />
              <span>关联图纸</span>
            </label>
            <select
              value={cfg.bannerSceneId}
              disabled={!cfg.bannerEnabled}
              onChange={(e) => onChange({ bannerSceneId: e.target.value })}
              className="w-32 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 outline-none focus:border-sky-500 disabled:opacity-45"
            >
              <option value="">不关联</option>
              {bannerCandidates.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ToggleRow
          label="像素对齐渲染"
          checked={cfg.pixelPerfect}
          onChange={(pixelPerfect) => onChange({ pixelPerfect })}
        />
      </CollapsibleSection>

      {/* 3. 网格 */}
      <CollapsibleSection title="网格" defaultOpen={false}>
        <ToggleRow label="显示网格" checked={cfg.showGrid} onChange={(showGrid) => onChange({ showGrid })} />
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="网格间距"
            min={4}
            max={200}
            fallback={28}
            value={cfg.gridSize}
            onChange={(gridSize) => onChange({ gridSize })}
          />
          <NumberField
            label="粗线间隔"
            min={1}
            max={20}
            fallback={5}
            value={cfg.gridThickLinesEvery}
            onChange={(gridThickLinesEvery) => onChange({ gridThickLinesEvery })}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <span>细线色</span>
            <GradientColorPicker
              value={cfg.gridLightColor}
              onChange={(next) => onChange({ gridLightColor: next })}
              className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </label>
          <label className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
            <span>粗线色</span>
            <GradientColorPicker
              value={cfg.gridThickColor}
              onChange={(next) => onChange({ gridThickColor: next })}
              className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="网格角度"
            fallback={90}
            value={cfg.gridAngle}
            onChange={(gridAngle) => onChange({ gridAngle })}
          />
          <NumberField
            label="网格旋转"
            fallback={0}
            value={cfg.gridRotation}
            onChange={(gridRotation) => onChange({ gridRotation })}
          />
        </div>
      </CollapsibleSection>

      {/* 4. 指导线 */}
      <CollapsibleSection
        title="指导线"
        badge={cfg.xAlignmentGuides.length + cfg.yAlignmentGuides.length}
        defaultOpen={false}
      >
        <ToggleRow
          label="启用指导线"
          checked={cfg.alignmentGuideEnabled}
          onChange={(alignmentGuideEnabled) => onChange({ alignmentGuideEnabled })}
        />
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
          <span>指导线颜色</span>
          <GradientColorPicker
            value={cfg.alignmentGuideColor}
            onChange={(next) => onChange({ alignmentGuideColor: next })}
            className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <select
            value={guideAxis}
            onChange={(e) => setGuideAxis(e.target.value as 'x' | 'y')}
            className="rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-200 outline-none"
          >
            <option value="x">X 竖线</option>
            <option value="y">Y 横线</option>
          </select>
          <NumberInput
            value={guideInput}
            onChange={(e) => setGuideInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddGuide()
            }}
            placeholder="坐标 px"
            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={handleAddGuide}
            className="rounded bg-sky-600 px-2 py-1 text-[11px] text-white hover:bg-sky-500"
          >
            添加
          </button>
        </div>
        {cfg.xAlignmentGuides.length > 0 || cfg.yAlignmentGuides.length > 0 ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap gap-1">
              {cfg.xAlignmentGuides.map((x) => (
                <span
                  key={`x-${x}`}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-200"
                >
                  X:{x}
                  <button
                    type="button"
                    onClick={() => onChange({ xAlignmentGuides: cfg.xAlignmentGuides.filter((v) => v !== x) })}
                    className="text-slate-400 hover:text-rose-400"
                  >
                    ×
                  </button>
                </span>
              ))}
              {cfg.yAlignmentGuides.map((y) => (
                <span
                  key={`y-${y}`}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-200"
                >
                  Y:{y}
                  <button
                    type="button"
                    onClick={() => onChange({ yAlignmentGuides: cfg.yAlignmentGuides.filter((v) => v !== y) })}
                    className="text-slate-400 hover:text-rose-400"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onChange({ xAlignmentGuides: [], yAlignmentGuides: [] })}
              className="w-full rounded border border-slate-700 py-1 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
            >
              清空全部指导线
            </button>
          </div>
        ) : null}
      </CollapsibleSection>
    </div>
  )
}
