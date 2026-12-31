import { NumberInput } from '@/components/NumberInput'
import { ChevronDown, ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { useState, type ReactNode } from 'react'

import { ChartDataBindingPanel } from '@/components/ChartDataBindingPanel'
import { CodeEditorModal } from '@/components/CodeEditorModal'
import { ComponentStyleInspector } from '@/components/ComponentStyleInspector'
import { IconAnchorModal, IconAttachPointsModal } from '@/components/IconPointEditModals'
import { IconNodeEventsPanel } from '@/components/IconNodeEventsPanel'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import {
  DEFAULT_ICON_CANVAS,
  diffIconCanvasConfig,
  getDefaultResourceStateValue,
  getResourceStateValue,
  resolveIconCanvasConfig,
  supportsNodeDataBinding,
  type CustomProperty,
  type IconCanvasSpec,
  type Node2DType,
} from '@twin-studio/schema'

type ConfigTab = 'props' | 'events' | 'data'

/** 右侧额外显示独立「数据」页签的数据驱动型组件（全部数据型图表 + 功能/数据列表与数值组件） */
const DATA_TAB_NODE_TYPES = new Set<Node2DType>([
  // 图表类 (25)
  'chart-pie',
  'chart-ring',
  'chart-pie3d',
  'chart-rose',
  'chart-radar',
  'chart-line',
  'chart-area',
  'chart-stacked-area',
  'chart-dot',
  'chart-bubble',
  'chart-bar',
  'chart-stacked-column',
  'chart-hbar',
  'chart-stacked-hbar',
  'chart-percent-hbar',
  'chart-circle-pack',
  'chart-butterfly',
  'chart-histogram',
  'chart-candlestick',
  'chart-boxplot',
  'chart-rank',
  'progress',
  'liquid',
  'gauge',
  // 功能类数据组件 (6)
  'legend',
  'count-card',
  'flop',
  'collapse-panel',
  'timeline-box',
  // 数据类组件 (15)
  'input-number',
  'button-group',
  'switch-group',
  'select',
  'multi-select',
  'checkbox-button',
  'slider',
  'range-slider',
  'multi-slider',
  'arc-slider',
  'arc-range-slider',
  'data-list',
  'data-tree',
  'table',
  'tree-table',
  'icon-group',
])

function CollapsibleSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="rounded-lg border border-slate-800/90 bg-slate-950/40">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-sky-400 transition-colors hover:bg-slate-800/40"
      >
        <span className="flex items-center gap-1.5">
          {open ? <ChevronDown className="size-3.5 text-slate-400" /> : <ChevronRight className="size-3.5 text-slate-500" />}
          <span>{title}</span>
        </span>
      </button>
      {open ? <div className="space-y-2 border-t border-slate-800/80 px-2.5 py-2.5">{children}</div> : null}
    </section>
  )
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-sky-500"
      />
    </label>
  )
}

function NumberRow({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
      <span className="shrink-0 whitespace-nowrap">{label}</span>
      <NumberInput
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const next = Number(e.target.value)
          if (!Number.isNaN(next)) onChange(next)
        }}
        className="w-24 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-right text-xs text-slate-100"
      />
    </label>
  )
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
      <span className="shrink-0 whitespace-nowrap">{label}</span>
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 truncate font-mono text-[10px] text-slate-500">{value}</span>
        <GradientColorPicker
          value={value}
          onChange={onChange}
          className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}

export function IconConfigPanel({ onClose, embedded = false }: { onClose?: () => void; embedded?: boolean }) {
  const [tab, setTab] = useState<ConfigTab>('props')
  const [anchorEditOpen, setAnchorEditOpen] = useState(false)
  const [attachPointsOpen, setAttachPointsOpen] = useState(false)
  const [codeEditor, setCodeEditor] = useState<'clip' | 'cacheRule' | null>(null)

  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)

  const asset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const updateAsset = useResourceStore((s) => s.updateAsset)
  const activeIconState = useResourceStore((s) => s.activeIconState)
  const setActiveIconState = useResourceStore((s) => s.setActiveIconState)

  if (!asset) return null

  const canvas: IconCanvasSpec = resolveIconCanvasConfig(asset.iconCanvas)
  const updateCanvas = (patch: Partial<IconCanvasSpec>) => {
    updateAsset(asset.id, { iconCanvas: diffIconCanvasConfig({ ...canvas, ...patch }) })
  }
  const node = selectedId ? doc.nodes2d.find((n) => n.id === selectedId) : undefined
  const hasDataBinding = node ? supportsNodeDataBinding(node) : false
  const hasDataTab = node ? DATA_TAB_NODE_TYPES.has(node.type) : false
  const effectiveTab: ConfigTab = !node ? 'props' : tab === 'data' && !hasDataTab ? 'props' : tab
  const configTabs: ReadonlyArray<readonly [ConfigTab, string]> = hasDataTab
    ? [
        ['props', '属性'],
        ['events', '事件'],
        ['data', '数据'],
      ]
    : [
        ['props', '属性'],
        ['events', '事件'],
      ]

  const handleCreateIconProp = (prop: CustomProperty) => {
    const exists = asset.dataBindings.some((p) => p.key === prop.key)
    if (exists) return
    updateAsset(asset.id, { dataBindings: [...asset.dataBindings, prop] })
  }

  return (
    <aside
      className={
        embedded
          ? 'flex h-full w-full flex-col overflow-hidden bg-slate-900/95 text-xs'
          : 'flex w-72 shrink-0 flex-col border-l border-slate-800 bg-slate-900/95 text-xs'
      }
    >
      {!embedded ? (
        <div className="flex items-center justify-between gap-1.5 border-b border-slate-800 px-3 py-2 font-medium text-slate-200">
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <SlidersHorizontal className="size-3.5 shrink-0 text-sky-400" />
            <span className="truncate">{node ? `属性配置 · ${node.name}` : '属性配置 · 画布'}</span>
          </span>
          {onClose ? (
            <button
              type="button"
              title="关闭属性配置"
              onClick={onClose}
              className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}

      {node ? (
        <div className={`grid border-b border-slate-800 ${hasDataTab ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {configTabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`py-2 text-[11px] font-medium ${
                effectiveTab === key
                  ? 'border-b-2 border-sky-500 text-sky-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {!node ? (
          <>
            <CollapsibleSection title="基础" defaultOpen>
              <div className="grid grid-cols-3 gap-1.5 rounded border border-slate-800/70 bg-slate-950/35 p-2">
                <label className="flex items-center gap-1 text-[10px] text-slate-300">
                  <input type="checkbox" checked={canvas.interactive} onChange={(e) => updateCanvas({ interactive: e.target.checked })} className="accent-sky-500" />
                  可交互
                </label>
                <label className="flex items-center gap-1 text-[10px] text-slate-300">
                  <input type="checkbox" checked={canvas.scrollable} onChange={(e) => updateCanvas({ scrollable: e.target.checked })} className="accent-sky-500" />
                  可滚动
                </label>
                <label className="flex items-center gap-1 text-[10px] text-slate-300">
                  <input type="checkbox" checked={canvas.fitSize} onChange={(e) => updateCanvas({ fitSize: e.target.checked })} className="accent-sky-500" />
                  适配大小
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NumberRow
                  label="宽"
                  value={asset.width}
                  min={20}
                  onChange={(width) => updateAsset(asset.id, { width: Math.max(20, width) })}
                />
                <NumberRow
                  label="高"
                  value={asset.height}
                  min={20}
                  onChange={(height) => updateAsset(asset.id, { height: Math.max(20, height) })}
                />
              </div>
              <div className="space-y-2">
                <ColorRow label="背景" value={canvas.backgroundColor} onChange={(backgroundColor) => updateCanvas({ backgroundColor })} />
                <NumberRow
                  label="边界扩充"
                  value={canvas.boundExtend}
                  min={0}
                  onChange={(boundExtend) => updateCanvas({ boundExtend: Math.max(0, boundExtend) })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-[10px] text-slate-400">
                  <span className="block">染色模式</span>
                  <select
                    value={canvas.blendMode}
                    onChange={(e) => updateCanvas({ blendMode: e.target.value as IconCanvasSpec['blendMode'] })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-200"
                  >
                    <option value="multiply">相乘</option>
                    <option value="override">覆盖</option>
                    <option value="override_rgb">覆盖 RGB</option>
                    <option value="override_a">覆盖 A</option>
                  </select>
                </label>
                <label className="space-y-1 text-[10px] text-slate-400">
                  <span className="block">吸附方式</span>
                  <select
                    value={canvas.attachStyle}
                    onChange={(e) => updateCanvas({ attachStyle: e.target.value as IconCanvasSpec['attachStyle'] })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-200"
                  >
                    <option value="close">接近</option>
                    <option value="strict">严格</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAnchorEditOpen(true)}
                  className={`rounded border px-2 py-1 text-[11px] transition ${anchorEditOpen ? 'border-sky-500 bg-sky-500/15 text-sky-300' : 'border-slate-700 bg-slate-950/40 text-slate-300 hover:border-sky-500/60'}`}
                >
                  锚点编辑
                </button>
                <button
                  type="button"
                  title="吸附点用于图标被引用时的连接锚点"
                  onClick={() => setAttachPointsOpen(true)}
                  className={`rounded border px-2 py-1 text-[11px] transition ${attachPointsOpen ? 'border-sky-500 bg-sky-500/15 text-sky-300' : 'border-slate-700 bg-slate-950/40 text-slate-300 hover:border-sky-500/60'}`}
                >
                  吸附点编辑
                </button>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="min-w-0 flex-1">
                    <ToggleRow
                      label="裁切"
                      checked={canvas.clip}
                      onChange={(clip) => updateCanvas(clip ? { clip } : { clip, clipFunc: undefined, clipNodeId: undefined })}
                    />
                  </div>
                  <button
                    type="button"
                    title="裁切函数"
                    onClick={() => setCodeEditor('clip')}
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold italic transition ${
                      canvas.clipFunc?.trim()
                        ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'
                    }`}
                  >
                    fx
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="min-w-0 flex-1">
                    <ToggleRow
                      label="2D 缓存"
                      checked={canvas.cacheRule}
                      onChange={(cacheRule) => updateCanvas(cacheRule ? { cacheRule } : { cacheRule, cacheRuleFunc: undefined })}
                    />
                  </div>
                  <button
                    type="button"
                    title="2D 缓存函数"
                    onClick={() => setCodeEditor('cacheRule')}
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold italic transition ${
                      canvas.cacheRuleFunc?.trim()
                        ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'
                    }`}
                  >
                    fx
                  </button>
                </div>
                <ToggleRow label="纹理缓存" checked={canvas.textureCache} onChange={(textureCache) => updateCanvas({ textureCache })} />
              </div>
            </CollapsibleSection>

            <CollapsibleSection title="网格" defaultOpen={false}>
              <ToggleRow label="可见" checked={canvas.showGrid} onChange={(showGrid) => updateCanvas({ showGrid })} />
              <div className="space-y-2">
                <NumberRow label="尺寸" value={canvas.gridSize} min={1} onChange={(gridSize) => updateCanvas({ gridSize: Math.max(1, gridSize) })} />
                <NumberRow label="深线间隔" value={canvas.gridThickLinesEvery} min={1} onChange={(gridThickLinesEvery) => updateCanvas({ gridThickLinesEvery: Math.max(1, gridThickLinesEvery) })} />
                <ColorRow label="浅线颜色" value={canvas.gridLightColor} onChange={(gridLightColor) => updateCanvas({ gridLightColor })} />
                <ColorRow label="深线颜色" value={canvas.gridThickColor} onChange={(gridThickColor) => updateCanvas({ gridThickColor })} />
                <NumberRow label="网格角度" value={canvas.gridAngle} step={1} onChange={(gridAngle) => updateCanvas({ gridAngle })} />
                <NumberRow label="网格旋转" value={canvas.gridRotation} step={1} onChange={(gridRotation) => updateCanvas({ gridRotation })} />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateCanvas({ gridAngle: 120, gridRotation: 30 })}
                  className="rounded border border-slate-700 bg-slate-950/40 px-2 py-1 text-[11px] text-slate-300 transition hover:border-sky-500/60 hover:text-sky-300"
                >
                  倾斜
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateCanvas({
                      showGrid: DEFAULT_ICON_CANVAS.showGrid,
                      gridSize: DEFAULT_ICON_CANVAS.gridSize,
                      gridThickLinesEvery: DEFAULT_ICON_CANVAS.gridThickLinesEvery,
                      gridLightColor: DEFAULT_ICON_CANVAS.gridLightColor,
                      gridThickColor: DEFAULT_ICON_CANVAS.gridThickColor,
                      gridAngle: DEFAULT_ICON_CANVAS.gridAngle,
                      gridRotation: DEFAULT_ICON_CANVAS.gridRotation,
                    })
                  }
                  className="rounded border border-slate-700 bg-slate-950/40 px-2 py-1 text-[11px] text-slate-300 transition hover:border-rose-500 hover:text-rose-300"
                >
                  清空
                </button>
              </div>
            </CollapsibleSection>

            <CollapsibleSection title="指导线" defaultOpen={false}>
              <ToggleRow label="启用指导线" checked={canvas.alignmentGuideEnabled} onChange={(alignmentGuideEnabled) => updateCanvas({ alignmentGuideEnabled })} />
              <ColorRow label="指导线颜色" value={canvas.alignmentGuideColor} onChange={(alignmentGuideColor) => updateCanvas({ alignmentGuideColor })} />
              <button
                type="button"
                onClick={() => {
                  if (canvas.xAlignmentGuides.length === 0 && canvas.yAlignmentGuides.length === 0) return
                  if (typeof window !== 'undefined' && !window.confirm('确认删除所有指导线？')) return
                  updateCanvas({ xAlignmentGuides: [], yAlignmentGuides: [] })
                }}
                className="w-full rounded border border-slate-700 bg-slate-950/40 px-2 py-1 text-[11px] text-slate-300 transition hover:border-rose-500 hover:text-rose-300"
              >
                清空
              </button>
            </CollapsibleSection>
          </>
        ) : effectiveTab === 'data' ? (
          <ChartDataBindingPanel
            node={node}
            availableIconProps={asset.dataBindings}
            onCreateIconProp={handleCreateIconProp}
            onChange={(patch) => updateNode2D(node.id, patch)}
          />
        ) : effectiveTab === 'events' ? (
          <IconNodeEventsPanel
            node={node}
            nodes2d={doc.nodes2d}
            layers={doc.layers ?? []}
            handlers={node.eventHandlers ?? {}}
            onChange={(interactiveActions) => updateNode2D(node.id, { interactiveActions, events: undefined })}
            onHandlersChange={(eventHandlers) => updateNode2D(node.id, { eventHandlers })}
          />
        ) : (
          <>
            <ComponentStyleInspector
              node={node}
              layers={doc.layers ?? []}
              hasDataBinding={hasDataBinding}
              iconMode
              stateOptions={asset.states.map((state) => ({
                label: state.name,
                value: getResourceStateValue(state),
              }))}
              iconActiveState={activeIconState}
              onIconActiveStateChange={(nextState) => {
                if (nextState) setActiveIconState(nextState)
                else setActiveIconState(getDefaultResourceStateValue(asset) ?? null)
              }}
              availableIconProps={asset.dataBindings}
              onCreateIconProp={handleCreateIconProp}
              onChange={(patch) => updateNode2D(node.id, patch)}
              onEnableDataBinding={() =>
                updateNode2D(node.id, {
                  customProperties: [
                    ...(node.customProperties ?? []),
                    { key: 'value', label: '绑定值', type: 'number', value: 0, bindable: true },
                  ],
                })
              }
            />
          </>
        )}
      </div>
      <IconAnchorModal
        open={anchorEditOpen}
        asset={asset}
        value={{ x: canvas.anchorX, y: canvas.anchorY }}
        onClose={() => setAnchorEditOpen(false)}
        onSave={(value) => updateCanvas({ anchorX: value.x, anchorY: value.y })}
      />
      <IconAttachPointsModal
        open={attachPointsOpen}
        asset={asset}
        value={canvas.attachPoints}
        onClose={() => setAttachPointsOpen(false)}
        onSave={(attachPoints) => updateCanvas({ attachPoints })}
      />
      <CodeEditorModal
        open={codeEditor !== null}
        title={codeEditor === 'clip' ? '裁切函数' : '2D 缓存函数'}
        mode="function"
        functionArgs={codeEditor === 'clip' ? 'g, width, height, data, view, image' : 'data, view'}
        value={codeEditor === 'clip' ? (canvas.clipFunc ?? '') : (canvas.cacheRuleFunc ?? '')}
        sampleCode={
          codeEditor === 'clip'
            ? 'g.beginPath();\n  g.rect(0, 0, width / 2, height);\n  g.closePath();'
            : '  return true;'
        }
        onClose={() => setCodeEditor(null)}
        onSave={(next) => {
          const code = next.trim()
          if (codeEditor === 'clip') {
            updateCanvas({ clip: code ? true : canvas.clip, clipFunc: code || undefined, clipNodeId: code ? undefined : canvas.clipNodeId })
          } else {
            updateCanvas({ cacheRule: code ? true : canvas.cacheRule, cacheRuleFunc: code || undefined })
          }
        }}
      />
    </aside>
  )
}
