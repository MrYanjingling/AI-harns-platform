import { NumberInput } from '@/components/NumberInput'
import { ChevronDown, ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { GradientColorPicker } from '@twin-studio/engine-2d'
import { useState, type ReactNode } from 'react'

import { ChartDataBindingPanel } from '@/components/ChartDataBindingPanel'
import { ComponentStyleInspector } from '@/components/ComponentStyleInspector'
import { Node2DAnimationPanel } from '@/components/Node2DAnimationPanel'
import { NodeEventsPanel } from '@/components/NodeMetaPanels'
import { useResourceStore } from '@/store/resource-store'
import { useStudioStore } from '@/store/studio-store'

import {
  DEFAULT_ICON_CANVAS,
  supportsNodeDataBinding,
  type CustomProperty,
  type IconCanvasSpec,
  type Node2DType,
} from '@twin-studio/schema'

type ConfigTab = 'props' | 'events' | 'data' | 'anim'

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
      <span>{label}</span>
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
      <span>{label}</span>
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] text-slate-500">{value}</span>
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

  const doc = useStudioStore((s) => s.document)
  const selectedId = useStudioStore((s) => s.selectedId)
  const updateNode2D = useStudioStore((s) => s.updateNode2D)

  const asset = useResourceStore((s) => s.assets.find((a) => a.id === s.editingAssetId))
  const updateAsset = useResourceStore((s) => s.updateAsset)

  if (!asset) return null

  const canvas: IconCanvasSpec = { ...DEFAULT_ICON_CANVAS, ...(asset.iconCanvas ?? {}) }
  const updateCanvas = (patch: Partial<IconCanvasSpec>) => {
    updateAsset(asset.id, { iconCanvas: { ...canvas, ...patch } })
  }
  const parseGuides = (value: string) =>
    value
      .split(/[,，\s]+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => Number(item))
      .filter((item) => Number.isFinite(item))

  const node = selectedId ? doc.nodes2d.find((n) => n.id === selectedId) : undefined
  const hasDataBinding = node ? supportsNodeDataBinding(node) : false
  const hasDataTab = node ? DATA_TAB_NODE_TYPES.has(node.type) : false
  const effectiveTab: ConfigTab = !node ? 'props' : tab === 'data' && !hasDataTab ? 'props' : tab
  const configTabs: ReadonlyArray<readonly [ConfigTab, string]> = hasDataTab
    ? [
        ['props', '属性'],
        ['events', '事件'],
        ['data', '数据'],
        ['anim', '动画'],
      ]
    : [
        ['props', '属性'],
        ['events', '事件'],
        ['anim', '动画'],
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
        <div className={`grid border-b border-slate-800 ${hasDataTab ? 'grid-cols-4' : 'grid-cols-3'}`}>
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
              <p className="text-[10px] text-slate-500">
                未选中对象时展示画布属性。选中图元后可配置「属性 / 事件」。
              </p>
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">{asset.kind === 'panel' ? '面板名称' : '图标名称'}</span>
                <input
                  value={asset.name}
                  onChange={(e) => updateAsset(asset.id, { name: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100 outline-none focus:border-sky-500"
                />
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="space-y-1">
                  <span className="text-[10px] text-slate-400">宽度</span>
                  <NumberInput
                    min={20}
                    value={asset.width}
                    onChange={(e) =>
                      updateAsset(asset.id, { width: Math.max(20, Number(e.target.value) || 20) })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-slate-400">高度</span>
                  <NumberInput
                    min={20}
                    value={asset.height}
                    onChange={(e) =>
                      updateAsset(asset.id, { height: Math.max(20, Number(e.target.value) || 20) })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">描述</span>
                <textarea
                  value={asset.description}
                  onChange={(e) => updateAsset(asset.id, { description: e.target.value })}
                  rows={2}
                  className="w-full resize-none rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100 outline-none focus:border-sky-500"
                />
              </label>
              <ColorRow
                label="背景色"
                value={canvas.backgroundColor}
                onChange={(backgroundColor) => updateCanvas({ backgroundColor })}
              />
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>不透明度</span>
                  <span className="text-sky-300">{Math.round(canvas.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={canvas.opacity}
                  onChange={(e) => updateCanvas({ opacity: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </label>
              <ToggleRow label="可见" checked={canvas.visible} onChange={(visible) => updateCanvas({ visible })} />
              <ToggleRow
                label="像素对齐"
                checked={canvas.pixelPerfect}
                onChange={(pixelPerfect) => updateCanvas({ pixelPerfect })}
              />
              <ToggleRow
                label="自适应尺寸"
                checked={canvas.fitSize}
                onChange={(fitSize) => updateCanvas({ fitSize })}
              />
              <ToggleRow
                label="允许滚动"
                checked={canvas.scrollable}
                onChange={(scrollable) => updateCanvas({ scrollable })}
              />
              <ToggleRow
                label="可交互"
                checked={canvas.interactive}
                onChange={(interactive) => updateCanvas({ interactive })}
              />
              <ToggleRow
                label="隐藏选中边框"
                checked={canvas.disableSelectedBorder}
                onChange={(disableSelectedBorder) => updateCanvas({ disableSelectedBorder })}
              />
              <ToggleRow
                label="动态尺寸"
                checked={canvas.dynamicSize}
                onChange={(dynamicSize) => updateCanvas({ dynamicSize })}
              />
              <NumberRow
                label="锚点 X"
                value={canvas.anchorX}
                min={0}
                max={1}
                step={0.01}
                onChange={(anchorX) => updateCanvas({ anchorX })}
              />
              <NumberRow
                label="锚点 Y"
                value={canvas.anchorY}
                min={0}
                max={1}
                step={0.01}
                onChange={(anchorY) => updateCanvas({ anchorY })}
              />
              <NumberRow
                label="边界扩充"
                value={canvas.boundExtend}
                min={0}
                step={1}
                onChange={(boundExtend) => updateCanvas({ boundExtend })}
              />
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>混合模式</span>
                <select
                  value={canvas.blendMode}
                  onChange={(e) => updateCanvas({ blendMode: e.target.value as IconCanvasSpec['blendMode'] })}
                  className="w-32 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  <option value="multiply">正片叠底</option>
                  <option value="override">覆盖</option>
                  <option value="override_rgb">覆盖 RGB</option>
                  <option value="override_a">覆盖 Alpha</option>
                </select>
              </label>
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>挂点样式</span>
                <select
                  value={canvas.attachStyle}
                  onChange={(e) => updateCanvas({ attachStyle: e.target.value as IconCanvasSpec['attachStyle'] })}
                  className="w-32 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                >
                  <option value="close">闭合</option>
                  <option value="strict">严格</option>
                </select>
              </label>
              <ToggleRow label="裁剪" checked={canvas.clip} onChange={(clip) => updateCanvas({ clip })} />
              <ToggleRow
                label="缓存规则"
                checked={canvas.cacheRule}
                onChange={(cacheRule) => updateCanvas({ cacheRule })}
              />
              <ToggleRow
                label="纹理缓存"
                checked={canvas.textureCache}
                onChange={(textureCache) => updateCanvas({ textureCache })}
              />
            </CollapsibleSection>

            <CollapsibleSection title="网格" defaultOpen>
              <ToggleRow
                label="显示网格"
                checked={canvas.showGrid}
                onChange={(showGrid) => updateCanvas({ showGrid })}
              />
              <NumberRow
                label="网格尺寸"
                value={canvas.gridSize}
                min={4}
                step={1}
                onChange={(gridSize) => updateCanvas({ gridSize: Math.max(4, gridSize) })}
              />
              <NumberRow
                label="粗线间隔"
                value={canvas.gridThickLinesEvery}
                min={1}
                step={1}
                onChange={(gridThickLinesEvery) => updateCanvas({ gridThickLinesEvery: Math.max(1, gridThickLinesEvery) })}
              />
              <ColorRow
                label="细线颜色"
                value={canvas.gridLightColor}
                onChange={(gridLightColor) => updateCanvas({ gridLightColor })}
              />
              <ColorRow
                label="粗线颜色"
                value={canvas.gridThickColor}
                onChange={(gridThickColor) => updateCanvas({ gridThickColor })}
              />
              <NumberRow
                label="网格角度 (°)"
                value={canvas.gridAngle}
                min={15}
                max={165}
                step={1}
                onChange={(gridAngle) => updateCanvas({ gridAngle: Math.max(15, Math.min(165, gridAngle)) })}
              />
              <NumberRow
                label="网格旋转 (°)"
                value={canvas.gridRotation}
                step={1}
                onChange={(gridRotation) => updateCanvas({ gridRotation })}
              />
            </CollapsibleSection>

            <CollapsibleSection title="指导线" defaultOpen>
              <ToggleRow
                label="启用指导线"
                checked={canvas.alignmentGuideEnabled}
                onChange={(alignmentGuideEnabled) => updateCanvas({ alignmentGuideEnabled })}
              />
              <ColorRow
                label="指导线颜色"
                value={canvas.alignmentGuideColor}
                onChange={(alignmentGuideColor) => updateCanvas({ alignmentGuideColor })}
              />
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">X 指导线（逗号分隔）</span>
                <input
                  value={canvas.xAlignmentGuides.join(', ')}
                  onChange={(e) => updateCanvas({ xAlignmentGuides: parseGuides(e.target.value) })}
                  placeholder="如：40, 120, 200"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">Y 指导线（逗号分隔）</span>
                <input
                  value={canvas.yAlignmentGuides.join(', ')}
                  onChange={(e) => updateCanvas({ yAlignmentGuides: parseGuides(e.target.value) })}
                  placeholder="如：40, 120, 200"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                />
              </label>
              <button
                type="button"
                onClick={() => updateCanvas({ xAlignmentGuides: [], yAlignmentGuides: [] })}
                className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                清空全部指导线
              </button>
            </CollapsibleSection>

            <section className="rounded-lg border border-dashed border-slate-700 bg-slate-950/60 p-2.5 text-[11px] text-slate-400">
              <div className="font-medium text-slate-300">当前画布</div>
              <div className="mt-1 flex justify-between">
                <span>画布模式</span>
                <span className="text-sky-300">{asset.kind === 'panel' ? '面板画布' : '图标画布'}</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span>画布尺寸</span>
                <span className="font-mono text-slate-200">{asset.width} × {asset.height}</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span>节点数量</span>
                <span className="text-emerald-400">{doc.nodes2d.length}</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span>状态数量</span>
                <span className="text-amber-300">{asset.states.length}</span>
              </div>
            </section>
          </>
        ) : effectiveTab === 'data' ? (
          <ChartDataBindingPanel
            node={node}
            availableIconProps={asset.dataBindings}
            onCreateIconProp={handleCreateIconProp}
            onChange={(patch) => updateNode2D(node.id, patch)}
          />
        ) : effectiveTab === 'anim' ? (
          <Node2DAnimationPanel
            key={`icon-node-anim-${node.id}`}
            nodeId={node.id}
            animations={node.animations ?? []}
            nodes2d={doc.nodes2d}
            customProperties={node.customProperties ?? []}
            onChange={(animations) => updateNode2D(node.id, { animations })}
          />
        ) : effectiveTab === 'events' ? (
          <NodeEventsPanel
            mode="2d"
            events={node.events ?? []}
            handlers={node.eventHandlers ?? {}}
            targetOptions={doc.nodes2d.map((n) => ({ id: n.id, name: n.name }))}
            layers={doc.layers ?? []}
            nodeAnimations={node.animations ?? []}
            onChange={(events) => updateNode2D(node.id, { events })}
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
                value: (state.value ?? '').trim() || state.name,
              }))}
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
    </aside>
  )
}
