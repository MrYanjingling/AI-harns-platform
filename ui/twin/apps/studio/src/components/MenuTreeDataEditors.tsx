import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { DraftNumberInput } from '@/components/DraftNumberInput'
import { BindingNodeTreeSelect } from '@/components/BindingNodeTreeSelect'
import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { DataBindingFontField } from '@/components/DataBindingFontField'
import { DataBindingStyleFields, type DataBindingStyleField } from '@/components/DataBindingStyleFields'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'
import {
  DEFAULT_TOP_MENU_BADGE_STYLE,
  DEFAULT_TOP_MENU_DROPDOWN_ICON_STYLE,
  DEFAULT_TOP_MENU_ICON_STYLE,
  DEFAULT_TOP_MENU_ITEM_STYLE,
  DEFAULT_TOP_MENU_LABEL_STYLE,
  SIDE_MENU_DEFAULT_DISABLED_STYLE,
  SIDE_MENU_DEFAULT_HOVER_STYLE,
  SIDE_MENU_DEFAULT_LABEL_STYLE,
  SIDE_MENU_DEFAULT_SELECT_STYLE,
  cloneTopMenuData,
  createDefaultTopMenuData,
  resolveSideMenuConfig,
  legendDataToItems,
  resolveLegendData,
  type LegendDataNode,
  normalizeSideMenuData,
  normalizeTopMenuData,
  sideMenuDataToItems,
  topMenuDataToFlatLabels,
  type SideMenuDataNode,
  type TopMenuDataNode,
} from '@twin-studio/engine-2d'
import { GradientColorPicker, formatPaintDisplay } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}

function useSceneOptions(): Array<{ id: string; name: string }> {
  const byCat = useSceneListStore((s) => s.scenesByCategory)
  const ensureSceneSummaries = useSceneListStore((s) => s.ensureSceneSummaries)
  const currentDoc = useStudioStore((s) => s.document)
  useEffect(() => {
    void ensureSceneSummaries()
  }, [ensureSceneSummaries])
  const list: Array<{ id: string; name: string }> = []
  const seen = new Set<string>()
  if (currentDoc?.id) {
    list.push({ id: currentDoc.id, name: currentDoc.name || currentDoc.id })
    seen.add(currentDoc.id)
  }
  for (const group of [byCat.dashboard, byCat.scada, byCat.scene3d]) {
    for (const scene of group ?? []) {
      if (!scene?.id || seen.has(scene.id)) continue
      seen.add(scene.id)
      list.push({ id: scene.id, name: scene.name || scene.id })
    }
  }
  return list
}

function updateTopNodeAtPath(
  nodes: TopMenuDataNode[],
  path: number[],
  updater: (node: TopMenuDataNode) => TopMenuDataNode,
): TopMenuDataNode[] {
  const copy = cloneTopMenuData(nodes)
  const walk = (list: TopMenuDataNode[], depth: number): void => {
    const idx = path[depth]
    if (idx === undefined || idx < 0 || idx >= list.length) return
    if (depth === path.length - 1) {
      list[idx] = updater(list[idx]!)
      return
    }
    const node = list[idx]!
    if (!Array.isArray(node.children)) node.children = []
    walk(node.children, depth + 1)
  }
  walk(copy, 0)
  return copy
}

function removeTopNodeAtPath(nodes: TopMenuDataNode[], path: number[]): TopMenuDataNode[] {
  const copy = cloneTopMenuData(nodes)
  let list: TopMenuDataNode[] = copy
  for (let i = 0; i < path.length - 1; i++) {
    const node = list[path[i]!]
    if (!node || !Array.isArray(node.children)) return copy
    list = node.children
  }
  const last = path[path.length - 1]
  if (last !== undefined) list.splice(last, 1)
  return copy
}

function updateAtPath(nodes: TopMenuDataNode[], path: number[], patch: Partial<TopMenuDataNode>): TopMenuDataNode[] {
  return updateTopNodeAtPath(nodes, path, (node) => {
    const next: TopMenuDataNode = { ...node, ...patch }
    for (const key of Object.keys(patch)) {
      if ((patch as Record<string, unknown>)[key] === undefined) delete (next as Record<string, unknown>)[key]
    }
    return next
  })
}

function appendChild(nodes: TopMenuDataNode[], path: number[], child: TopMenuDataNode): TopMenuDataNode[] {
  return updateTopNodeAtPath(nodes, path, (node) => ({
    ...node,
    children: [...(node.children ?? []), child],
  }))
}

const styleFieldDefs: Record<
  string,
  {
    label: string
    defaults: Record<string, any>
    fields: Array<
      | { kind: 'number'; key: string; label: string; min?: number; step?: number }
      | { kind: 'bool'; key: string; label: string }
      | { kind: 'color'; key: string; label: string; fallback: string }
      | { kind: 'text'; key: string; label: string; placeholder?: string }
      | { kind: 'font'; key: string; label: string; fallback?: string }
      | { kind: 'icon'; key: string; label: string }
      | { kind: 'image'; key: string; label: string }
    >
  }
> = {
  itemStyle: {
    label: '节点样式',
    defaults: DEFAULT_TOP_MENU_ITEM_STYLE,
    fields: [
      { kind: 'number', key: 'width', label: '宽度', min: 0 },
      { kind: 'number', key: 'height', label: '高度', min: 1 },
      { kind: 'number', key: 'leftGap', label: '左间隔', min: 0 },
      { kind: 'number', key: 'rightGap', label: '右间隔', min: 0 },
      { kind: 'number', key: 'cornerRadius', label: '圆角半径', min: 0 },
      { kind: 'color', key: 'background', label: '背景', fallback: 'rgba(0,0,0,0)' },
      { kind: 'image', key: 'backgroundImage', label: '背景图片' },
      { kind: 'text', key: 'draw', label: '绘制函数', placeholder: 'function(g, info, data, view) { ... }' },
    ],
  },
  iconStyle: {
    label: '图标样式',
    defaults: DEFAULT_TOP_MENU_ICON_STYLE,
    fields: [
      { kind: 'number', key: 'width', label: '宽度', min: 0 },
      { kind: 'number', key: 'height', label: '高度', min: 0 },
      { kind: 'icon', key: 'icon', label: '图标' },
      { kind: 'color', key: 'blendColor', label: '染色', fallback: '#ffffff' },
    ],
  },
  labelStyle: {
    label: '文本样式',
    defaults: DEFAULT_TOP_MENU_LABEL_STYLE,
    fields: [
      { kind: 'bool', key: 'visible', label: '可见' },
      { kind: 'number', key: 'lineHeight', label: '文本行高', min: 0 },
      { kind: 'color', key: 'color', label: '颜色', fallback: 'rgba(163,215,255,0.6)' },
      { kind: 'font', key: 'font', label: '字体', fallback: '14px arial, sans-serif' },
    ],
  },
  badgeStyle: {
    label: '徽章样式',
    defaults: DEFAULT_TOP_MENU_BADGE_STYLE,
    fields: [
      { kind: 'number', key: 'width', label: '宽度', min: 0 },
      { kind: 'number', key: 'height', label: '高度', min: 0 },
      { kind: 'number', key: 'topGap', label: '上间隔' },
      { kind: 'number', key: 'rightGap', label: '右间隔' },
      { kind: 'icon', key: 'icon', label: '图标' },
    ],
  },
  dropDownIconStyle: {
    label: '下拉图标样式',
    defaults: DEFAULT_TOP_MENU_DROPDOWN_ICON_STYLE,
    fields: [
      { kind: 'bool', key: 'visible', label: '可见' },
      { kind: 'number', key: 'width', label: '宽度', min: 0 },
      { kind: 'number', key: 'height', label: '高度', min: 0 },
      { kind: 'number', key: 'leftGap', label: '左间隔', min: 0 },
      { kind: 'icon', key: 'icon', label: '图标' },
      { kind: 'color', key: 'blendColor', label: '染色', fallback: '#ffffff' },
    ],
  },
}

const sideCursorOptions = [
  { value: 'default', label: '默认' },
  { value: 'pointer', label: '手型' },
  { value: 'move', label: '移动' },
  { value: 'not-allowed', label: '禁用' },
]
const sideOverflowOptions = [
  { value: 'clip', label: '裁剪' },
  { value: 'ellipsis', label: '省略' },
  { value: 'break', label: '换行' },
  { value: 'breakWord', label: '按词换行' },
  { value: 'scroll', label: '滚动' },
]

const sideStyleDefs: Record<
  'labelStyle' | 'hoverStyle' | 'selectStyle' | 'disabledStyle',
  { label: string; defaults: Record<string, unknown>; fields: DataBindingStyleField[] }
> = {
  labelStyle: {
    label: '内容文本样式',
    defaults: SIDE_MENU_DEFAULT_LABEL_STYLE,
    fields: [
      { kind: 'font', key: 'font', label: '字体', fallback: '14px arial, sans-serif' },
      { kind: 'color', key: 'color', label: '颜色', fallback: 'rgb(99,164,255)' },
      { kind: 'number', key: 'lineHeight', label: '行高', min: 0, max: 200, step: 0.1, fallback: 1.2 },
      { kind: 'select', key: 'overflow', label: '文本溢出', options: sideOverflowOptions, fallback: 'clip' },
      { kind: 'text', key: 'formatter', label: '格式化', placeholder: '{a}' },
      { kind: 'code', key: 'getFormatter', label: '格式化函数', placeholder: 'function(info, data, view) { ... }' },
      { kind: 'code', key: 'getColor', label: '颜色函数', placeholder: 'function(info, data, view) { ... }' },
      { kind: 'color', key: 'shadowColor', label: '阴影颜色', fallback: '#000000' },
      { kind: 'number', key: 'shadowBlur', label: '阴影模糊', min: 0, max: 64, fallback: 6 },
      { kind: 'number', key: 'shadowOffsetX', label: '阴影横偏移', fallback: 3 },
      { kind: 'number', key: 'shadowOffsetY', label: '阴影纵偏移', fallback: 3 },
    ],
  },
  hoverStyle: {
    label: '悬浮样式',
    defaults: SIDE_MENU_DEFAULT_HOVER_STYLE,
    fields: [
      { kind: 'color', key: 'labelColor', label: '文本颜色', fallback: '#ffffff' },
      { kind: 'font', key: 'font', label: '字体', fallback: '14px arial, sans-serif' },
      { kind: 'color', key: 'background', label: '背景', fallback: 'rgba(99,164,255,0.30)' },
      { kind: 'image', key: 'rowBackgroundImage', label: '行背景图片' },
      { kind: 'color', key: 'labelShadowColor', label: '文本阴影', fallback: '#000000' },
      { kind: 'select', key: 'cursor', label: '鼠标样式', options: sideCursorOptions, fallback: 'pointer' },
    ],
  },
  selectStyle: {
    label: '选中样式',
    defaults: SIDE_MENU_DEFAULT_SELECT_STYLE,
    fields: [
      { kind: 'color', key: 'labelColor', label: '文本颜色', fallback: '#ffffff' },
      { kind: 'font', key: 'font', label: '字体', fallback: '14px arial, sans-serif' },
      { kind: 'color', key: 'background', label: '背景', fallback: 'rgba(0,106,255,0.70)' },
      { kind: 'image', key: 'rowBackgroundImage', label: '行背景图片' },
      { kind: 'color', key: 'labelShadowColor', label: '文本阴影', fallback: '#000000' },
    ],
  },
  disabledStyle: {
    label: '禁用样式',
    defaults: SIDE_MENU_DEFAULT_DISABLED_STYLE,
    fields: [
      { kind: 'bool', key: 'triggerEvent', label: '触发事件', fallback: false },
      { kind: 'select', key: 'cursor', label: '鼠标样式', options: sideCursorOptions, fallback: 'not-allowed' },
      { kind: 'color', key: 'labelColor', label: '文本颜色', fallback: 'rgba(130,138,161,0.38)' },
      { kind: 'font', key: 'font', label: '字体', fallback: '14px arial, sans-serif' },
      { kind: 'color', key: 'background', label: '背景', fallback: 'rgba(184,203,255,0.05)' },
      { kind: 'image', key: 'rowBackgroundImage', label: '行背景图片' },
      { kind: 'color', key: 'labelShadowColor', label: '文本阴影', fallback: '#000000' },
    ],
  },
}

const sideVisualFields: DataBindingStyleField[] = [
  { kind: 'icon', key: 'icon', label: '图标' },
  { kind: 'color', key: 'iconBlend', label: '图标染色', fallback: '#ffffff' },
  { kind: 'image', key: 'rowBackgroundImage', label: '行背景图片' },
  { kind: 'color', key: 'rowBackground', label: '行背景', fallback: 'rgba(0,0,0,0)' },
]

const sideBadgeFields: DataBindingStyleField[] = [
  { kind: 'icon', key: 'icon', label: '图标' },
  { kind: 'text', key: 'toolTip', label: '提示', placeholder: 'ToolTip' },
  { kind: 'color', key: 'bodyColor', label: '染色', fallback: '#5bb5f9' },
  { kind: 'number', key: 'rotation', label: '旋转', step: 1, fallback: 0 },
  { kind: 'code', key: 'getBodyColor', label: '染色函数', placeholder: 'function(info, data, view) { ... }' },
  { kind: 'code', key: 'isVisible', label: '可见函数', placeholder: 'function(info, data, view) { ... }' },
  { kind: 'code', key: 'onClick', label: '点击函数', placeholder: 'function(event, data, view) { ... }' },
  { kind: 'code', key: 'onDoubleClick', label: '双击函数', placeholder: 'function(event, data, view) { ... }' },
]

export function TopMenuTreeDataEditor({
  node,
  onChange,
  locale = 'zh-CN',
  renderBind,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  renderBind: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const data = normalizeTopMenuData(wc.topMenuData ?? wc.items, createDefaultTopMenuData())
  const sceneOptions = useSceneOptions()
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [openProps, setOpenProps] = useState<string | null>(null)
  const selectedLabel = (node.selectedOption ?? '').trim()

  const saveData = (next: TopMenuDataNode[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        topMenuData: next,
        items: topMenuDataToFlatLabels(next),
      },
    })
  }

  const toggleSet = (setter: typeof setCollapsed, key: string) =>
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const updateNodeStyleField = (path: number[], styleKey: string, fieldKey: string, value: unknown) => {
    const next = updateTopNodeAtPath(data, path, (item) => {
      const currentStyle = { ...asRecord(item[styleKey]) }
      if (value === '' || value === undefined) delete currentStyle[fieldKey]
      else currentStyle[fieldKey] = value
      return {
        ...item,
        [styleKey]: Object.keys(currentStyle).length > 0 ? currentStyle : undefined,
      }
    })
    saveData(next)
  }

  const renderNodes = (nodes: TopMenuDataNode[], pathPrefix: number[]): ReactNode =>
    nodes.map((item, idx) => {
      const path = [...pathPrefix, idx]
      const pathKey = path.join('.')
      const hasChildren = Boolean(item.children && item.children.length > 0)
      const isCollapsed = collapsed.has(pathKey)
      const propsOpen = openProps === pathKey
      const propertyPath = `topMenuData${path.map((n) => `[${n}]`).join('')}`
      const isSelected = selectedLabel === item.displayName
      return (
        <div key={pathKey} className="space-y-1" style={{ marginLeft: pathPrefix.length * 12 }}>
          <div className="flex items-center gap-1" style={{ marginLeft: path.length > 1 ? 0 : 0 }}>
            <button
              type="button"
              title={hasChildren ? (isCollapsed ? L('展开', 'Expand') : L('收起', 'Collapse')) : ''}
              disabled={!hasChildren}
              onClick={() => hasChildren && toggleSet(setCollapsed, pathKey)}
              className={`flex h-5 w-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-0`}
            >
              {isCollapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
            </button>
            <button
              type="button"
              title={isSelected ? L('当前选中', 'Selected') : L('设为选中', 'Select')}
              onClick={() => onChange({ selectedOption: item.displayName })}
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] ${
                isSelected
                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
              }`}
            >
              {isSelected ? '●' : ''}
            </button>
            <input
              value={item.displayName}
              placeholder={L('菜单名称', 'Menu Name')}
              onChange={(e) => {
                const nextName = e.target.value
                saveData(
                  updateAtPath(data, path, {
                    displayName: nextName,
                  }),
                  selectedLabel === item.displayName ? { selectedOption: nextName } : {},
                )
              }}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            {renderBind(`${propertyPath}.displayName`, L('名称', 'Name'), 'string', item.displayName)}
            <button
              type="button"
              title={L('添加子节点', 'Add child')}
              onClick={() => {
                const next = appendChild(data, path, {
                  displayName: `${item.displayName}_${(item.children?.length ?? 0) + 1}`,
                })
                saveData(next)
                setCollapsed((prev) => {
                  const nextSet = new Set(prev)
                  nextSet.delete(pathKey)
                  return nextSet
                })
              }}
              className="rounded border border-slate-700 px-1 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800"
            >
              <Plus className="size-3" />
            </button>
            <button
              type="button"
              title={L('删除节点及子节点', 'Delete node and children')}
              onClick={() => saveData(removeTopNodeAtPath(data, path))}
              className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
            >
              <Trash2 className="size-3" />
            </button>
            <button
              type="button"
              title={L('属性', 'Properties')}
              onClick={() => setOpenProps((prev) => (prev === pathKey ? null : pathKey))}
              className={`rounded border px-1 py-0.5 text-[9px] ${
                propsOpen
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                  : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              {L('属性', 'Props')}
            </button>
          </div>
          {propsOpen ? (
            <div className="ml-5 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
              <div className="space-y-1">
                <label className="block space-y-0.5">
                  <span className="block text-[9px] text-slate-500">{L('关联场景', 'Scene')}</span>
                  <select
                    value={item.sceneURL ?? ''}
                    onChange={(e) => saveData(updateAtPath(data, path, { sceneURL: e.target.value || undefined }))}
                    className="h-7 w-full rounded border border-slate-800 bg-slate-950 px-1.5 text-[10px] text-slate-300 outline-none focus:border-sky-500"
                  >
                    <option value="">{L('关联场景：无', 'Scene: None')}</option>
                    {sceneOptions.map((scene) => (
                      <option key={scene.id} value={scene.id}>
                        {scene.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="space-y-1">
                  <span className="block text-[9px] text-slate-500">{L('关联节点', 'Associated Nodes')}</span>
                  <BindingNodeTreeSelect
                    value={Array.isArray(item.refDatas) ? item.refDatas.map(String) : []}
                    excludeId={node.id}
                    locale={locale}
                    onChange={(next) => saveData(updateAtPath(data, path, { refDatas: next }))}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={item.visible !== false}
                    onChange={(e) => saveData(updateAtPath(data, path, { visible: e.target.checked }))}
                    className="accent-sky-500"
                  />
                  {L('可见', 'Visible')}
                </label>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={Boolean(item.disabled)}
                    onChange={(e) => saveData(updateAtPath(data, path, { disabled: e.target.checked }))}
                    className="accent-sky-500"
                  />
                  {L('禁用', 'Disabled')}
                </label>
              </div>
              <CollapseImageDropField
                label={L('图标', 'Icon')}
                value={item.icon ?? ''}
                locale={locale}
                kind="icon"
                onChange={(next) => saveData(updateAtPath(data, path, { icon: next || undefined }))}
              />
              {Object.entries(styleFieldDefs).map(([styleKey, def]) => {
                const styleValue = { ...def.defaults, ...asRecord(item[styleKey]) }
                return (
                  <details key={styleKey} className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                    <summary className="flex cursor-pointer items-center justify-between gap-2 text-[10px] text-slate-300">
                      <span>{L(def.label, styleKey)}</span>
                    </summary>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      {def.fields.map((f) => {
                        if (f.kind === 'number') {
                          return (
                            <label key={f.key} className="block space-y-0.5">
                              <span className="block text-[9px] text-slate-500">{L(f.label, f.key)}</span>
                              <DraftNumberInput
                                value={Number(styleValue[f.key] ?? 0)}
                                min={f.min}
                                step={f.step ?? 1}
                                onValueChange={(v) => updateNodeStyleField(path, styleKey, f.key, v)}
                                className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
                              />
                            </label>
                          )
                        }
                        if (f.kind === 'bool') {
                          return (
                            <label key={f.key} className="flex items-center gap-1.5 text-[10px] text-slate-300">
                              <input
                                type="checkbox"
                                checked={styleValue[f.key] !== false}
                                onChange={(e) => updateNodeStyleField(path, styleKey, f.key, e.target.checked)}
                                className="accent-sky-500"
                              />
                              <span>{L(f.label, f.key)}</span>
                            </label>
                          )
                        }
                        if (f.kind === 'color') {
                          const raw = String(styleValue[f.key] || f.fallback)
                          return (
                            <div key={f.key} className="col-span-2 flex items-center justify-between gap-2">
                              <span className="text-[10px] text-slate-300">{L(f.label, f.key)}</span>
                              <div className="flex items-center gap-1.5">
                                <span className="max-w-[96px] truncate font-mono text-[9px] text-slate-500">
                                  {formatPaintDisplay(raw, f.fallback, locale)}
                                </span>
                                <GradientColorPicker
                                  value={raw}
                                  fallback={f.fallback}
                                  allowGradient
                                  onChange={(v) => updateNodeStyleField(path, styleKey, f.key, v)}
                                  className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
                                />
                              </div>
                            </div>
                          )
                        }
                        if (f.kind === 'font') {
                          return (
                            <DataBindingFontField
                              key={f.key}
                              label={L(f.label, f.key)}
                              value={String(styleValue[f.key] ?? f.fallback ?? '14px arial, sans-serif')}
                              locale={locale}
                              onChange={(v) => updateNodeStyleField(path, styleKey, f.key, v)}
                              className="col-span-2"
                            />
                          )
                        }
                        if (f.kind === 'icon' || f.kind === 'image') {
                          return (
                            <div key={f.key} className="col-span-2">
                              <CollapseImageDropField
                                label={L(f.label, f.key)}
                                value={String(styleValue[f.key] ?? '')}
                                locale={locale}
                                kind={f.kind}
                                onChange={(v) => updateNodeStyleField(path, styleKey, f.key, v || undefined)}
                              />
                            </div>
                          )
                        }
                        return (
                          <label key={f.key} className="col-span-2 block space-y-0.5">
                            <span className="block text-[9px] text-slate-500">{L(f.label, f.key)}</span>
                            <input
                              value={String(styleValue[f.key] ?? '')}
                              placeholder={f.placeholder}
                              onChange={(e) => updateNodeStyleField(path, styleKey, f.key, e.target.value)}
                              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
                            />
                          </label>
                        )
                      })}
                    </div>
                  </details>
                )
              })}
            </div>
          ) : null}
          {hasChildren && !isCollapsed ? renderNodes(item.children!, path) : null}
        </div>
      )
    })

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span>{L(`菜单数据（共 ${data.length} 项根节点）`, `Menu data (${data.length} roots)`)}</span>
        </span>
        <button
          type="button"
          onClick={() => saveData([...data, { displayName: `Menu${data.length + 1}` }])}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('菜单', 'Menu')}
        </button>
      </div>
      <div className="space-y-1">{renderNodes(data, [])}</div>
    </div>
  )
}

export function SideMenuTreeDataEditor({
  node,
  onChange,
  locale = 'zh-CN',
  renderBind,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  renderBind: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const flat = normalizeSideMenuData(wc.sideMenuData ?? wc.items)
  const resolvedConfig = resolveSideMenuConfig(wc)
  const sceneOptions = useSceneOptions()
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [openProps, setOpenProps] = useState<string | null>(null)
  const selectedLabel = (node.selectedOption ?? '').trim()
  const byId = new Map(flat.map((item, index) => [item.id, { item, index }]))
  const children = new Map<string | null, Array<{ item: SideMenuDataNode; index: number }>>()
  for (let index = 0; index < flat.length; index++) {
    const item = flat[index]!
    const parent = item.parentId && byId.has(item.parentId) ? item.parentId : null
    if (parent === item.id) continue
    const list = children.get(parent) ?? []
    list.push({ item, index })
    children.set(parent, list)
  }
  const roots = children.get(null) ?? []
  // ensure all nodes are reachable even if a cycle exists
  const reachable = new Set<string>()
  const markReachable = (list: Array<{ item: SideMenuDataNode; index: number }>) => {
    for (const { item } of list) {
      if (reachable.has(item.id)) continue
      reachable.add(item.id)
      markReachable(children.get(item.id) ?? [])
    }
  }
  markReachable(roots)
  for (const item of flat) {
    if (!reachable.has(item.id)) {
      roots.push({ item, index: flat.indexOf(item) })
    }
  }

  const saveNodes = (next: SideMenuDataNode[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        sideMenuData: next,
        items: sideMenuDataToItems(next),
      },
    })
  }

  const patchNode = (index: number, patch: Record<string, unknown>, extra: Partial<Node2D> = {}) =>
    saveNodes(
      flat.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      extra,
    )

  const patchStyleField = (index: number, styleKey: keyof typeof sideStyleDefs, key: string, value: unknown) => {
    const item = flat[index]
    if (!item) return
    const prev = asRecord(item[styleKey])
    const next = { ...prev }
    if (value === undefined || value === null || value === '') delete next[key]
    else next[key] = value
    patchNode(index, { [styleKey]: Object.keys(next).length > 0 ? next : undefined })
  }

  const patchBadges = (index: number, badges: SideMenuDataNode['badges']) => {
    patchNode(index, { badges: badges && badges.length > 0 ? badges : undefined })
  }

  const descendantsOf = (id: string) => {
    const set = new Set<string>()
    let changed = true
    while (changed) {
      changed = false
      for (const item of flat) {
        if (item.parentId && (item.parentId === id || set.has(item.parentId)) && !set.has(item.id)) {
          set.add(item.id)
          changed = true
        }
      }
    }
    return set
  }

  const toggleSet = (setter: typeof setCollapsed, key: string) =>
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const renderNodes = (
    list: Array<{ item: SideMenuDataNode; index: number }>,
    depth: number,
    parentPath: string,
  ): ReactNode =>
    list.map(({ item, index }) => {
      const key = parentPath ? `${parentPath}/${item.id}` : item.id
      const kids = children.get(item.id) ?? []
      const hasChildren = kids.length > 0
      const isCollapsed = collapsed.has(key)
      const propsOpen = openProps === key
      const isActive =
        selectedLabel === item.displayName ||
        selectedLabel === item.id ||
        Boolean(item.tag && selectedLabel === item.tag)
      const forbidden = descendantsOf(item.id)
      const propertyPath = `sideMenuData[${index}]`
      return (
        <div key={`${item.id}-${index}`} className="space-y-1" style={{ marginLeft: depth * 12 }}>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!hasChildren}
              title={hasChildren ? (isCollapsed ? L('展开', 'Expand') : L('收起', 'Collapse')) : ''}
              onClick={() => hasChildren && toggleSet(setCollapsed, key)}
              className="flex h-5 w-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-0"
            >
              {isCollapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
            </button>
            <button
              type="button"
              title={isActive ? L('当前选中', 'Selected') : L('设为当前选中', 'Set selected')}
              onClick={() => onChange({ selectedOption: item.displayName })}
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] ${
                isActive
                  ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-slate-950 text-slate-600 hover:border-slate-500'
              }`}
            >
              {isActive ? '●' : ''}
            </button>
            <input
              value={item.displayName}
              placeholder={L('名称', 'Name')}
              onChange={(e) => patchNode(index, { displayName: e.target.value }, isActive ? { selectedOption: e.target.value } : {})}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            {renderBind(`${propertyPath}.displayName`, L('名称', 'Name'), 'string', item.displayName)}
            <button
              type="button"
              title={L('添加子节点', 'Add child')}
              onClick={() => {
                const id = `sm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
                saveNodes([
                  ...flat,
                  {
                    id,
                    parentId: item.id,
                    displayName: `${item.displayName}_${kids.length + 1}`,
                    expand: true,
                  },
                ])
                setCollapsed((prev) => {
                  const next = new Set(prev)
                  next.delete(key)
                  return next
                })
              }}
              className="rounded border border-slate-700 px-1 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800"
            >
              <Plus className="size-3" />
            </button>
            <button
              type="button"
              title={L('删除节点及子孙', 'Delete node and descendants')}
              onClick={() => saveNodes(flat.filter((n) => n.id !== item.id && !forbidden.has(n.id)))}
              className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
            >
              <Trash2 className="size-3" />
            </button>
            <button
              type="button"
              title={L('属性', 'Properties')}
              onClick={() => setOpenProps((prev) => (prev === key ? null : key))}
              className={`rounded border px-1 py-0.5 text-[9px] ${
                propsOpen
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                  : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
              }`}
            >
              {L('属性', 'Props')}
            </button>
          </div>
          {propsOpen ? (
            <div className="ml-5 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                <label className="inline-flex items-center gap-1">
                  <input type="checkbox" checked={item.visible !== false} onChange={(e) => patchNode(index, { visible: e.target.checked })} className="accent-sky-500" />
                  {L('可见', 'Visible')}
                </label>
                <label className="inline-flex items-center gap-1">
                  <input type="checkbox" checked={Boolean(item.expand)} onChange={(e) => patchNode(index, { expand: e.target.checked })} className="accent-sky-500" />
                  {L('展开', 'Expand')}
                </label>
                <label className="inline-flex items-center gap-1">
                  <input type="checkbox" checked={Boolean(item.disabled)} onChange={(e) => patchNode(index, { disabled: e.target.checked })} className="accent-sky-500" />
                  {L('禁用', 'Disabled')}
                </label>
                <label className="inline-flex items-center gap-1">
                  <input type="checkbox" checked={Boolean(item.lazy)} onChange={(e) => patchNode(index, { lazy: e.target.checked })} className="accent-sky-500" />
                  {L('懒加载', 'Lazy')}
                </label>
              </div>
              <DataBindingStyleFields
                fields={sideVisualFields}
                value={{
                  icon: item.icon,
                  iconBlend: item.iconBlend,
                  rowBackgroundImage: item.rowBackgroundImage,
                  rowBackground: item.rowBackground,
                }}
                locale={locale}
                onChange={(key, value) => patchNode(index, { [key]: value })}
              />
              <label className="block space-y-0.5">
                <span className="block text-[9px] text-slate-500">{L('提示', 'ToolTip')}</span>
                <input
                  value={item.toolTip ?? ''}
                  placeholder={L('提示 toolTip', 'ToolTip')}
                  onChange={(e) => patchNode(index, { toolTip: e.target.value || undefined })}
                  className="h-7 w-full rounded border border-slate-800 bg-slate-950 px-1.5 text-[10px] text-slate-300 outline-none placeholder:text-slate-600 focus:border-sky-500"
                />
              </label>
              <label className="block space-y-0.5">
                <span className="block text-[9px] text-slate-500">{L('渲染类型', 'Render Type')}</span>
                <select
                  value={item.renderType ?? ''}
                  onChange={(e) => patchNode(index, { renderType: e.target.value || '' })}
                  className="h-7 w-full rounded border border-slate-800 bg-slate-950 px-1.5 text-[10px] text-slate-300 outline-none focus:border-sky-500"
                >
                  <option value="">{L('普通', 'Normal')}</option>
                  <option value="separator">{L('分隔符', 'Separator')}</option>
                  <option value="title">{L('标题', 'Title')}</option>
                </select>
              </label>
              <label className="block space-y-0.5">
                <span className="block text-[9px] text-slate-500">{L('关联场景', 'Scene')}</span>
                <select
                  value={item.sceneURL ?? ''}
                  onChange={(e) => patchNode(index, { sceneURL: e.target.value || undefined })}
                  className="h-7 w-full rounded border border-slate-800 bg-slate-950 px-1.5 text-[10px] text-slate-300 outline-none focus:border-sky-500"
                >
                  <option value="">{L('关联场景：无', 'Scene: None')}</option>
                  {sceneOptions.map((scene) => (
                    <option key={scene.id} value={scene.id}>
                      {scene.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="space-y-1">
                <span className="block text-[9px] text-slate-500">{L('关联节点', 'Associated Nodes')}</span>
                <BindingNodeTreeSelect
                  value={Array.isArray(item.refDatas) ? item.refDatas.map(String) : []}
                  excludeId={node.id}
                  locale={locale}
                  onChange={(next) => patchNode(index, { refDatas: next })}
                />
              </div>
              {(Object.keys(sideStyleDefs) as Array<keyof typeof sideStyleDefs>).map((styleKey) => {
                const def = sideStyleDefs[styleKey]
                const rootStyle = asRecord((resolvedConfig as Record<string, unknown>)[styleKey])
                const styleValue = { ...def.defaults, ...rootStyle, ...asRecord(item[styleKey]) }
                const styleLabels: Record<keyof typeof sideStyleDefs, [string, string]> = {
                  labelStyle: ['内容文本样式', 'Label Style'],
                  hoverStyle: ['悬浮样式', 'Hover Style'],
                  selectStyle: ['选中样式', 'Select Style'],
                  disabledStyle: ['禁用样式', 'Disabled Style'],
                }
                return (
                  <details key={styleKey} className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                    <summary className="cursor-pointer text-[10px] text-slate-300">{L(styleLabels[styleKey][0], styleLabels[styleKey][1])}</summary>
                    <div className="mt-1.5">
                      <DataBindingStyleFields
                        fields={def.fields}
                        value={styleValue}
                        locale={locale}
                        onChange={(key, value) => patchStyleField(index, styleKey, key, value)}
                      />
                    </div>
                  </details>
                )
              })}
              <details className="rounded border border-slate-800/80 bg-slate-950/40 p-1.5">
                <summary className="cursor-pointer text-[10px] text-slate-300">
                  {L(`徽章列表（${Array.isArray(item.badges) ? item.badges.length : 0}）`, `Badge List (${Array.isArray(item.badges) ? item.badges.length : 0})`)}
                </summary>
                <div className="mt-1.5 space-y-1.5">
                  {(Array.isArray(item.badges) ? item.badges : []).map((badge, badgeIndex) => (
                    <div key={badgeIndex} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/30 p-1">
                      <div className="flex items-center justify-between text-[9px] text-slate-500">
                        <span>#{badgeIndex + 1}</span>
                        <button
                          type="button"
                          onClick={() => patchBadges(index, (Array.isArray(item.badges) ? item.badges : []).filter((_, i) => i !== badgeIndex))}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                      <DataBindingStyleFields
                        fields={sideBadgeFields}
                        value={asRecord(badge)}
                        locale={locale}
                        onChange={(key, value) => {
                          const prevBadges = Array.isArray(item.badges) ? item.badges : []
                          const nextBadges = prevBadges.map((itemBadge, i) =>
                            i === badgeIndex ? { ...asRecord(itemBadge), [key]: value } : itemBadge,
                          )
                          patchBadges(index, nextBadges as SideMenuDataNode['badges'])
                        }}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const prevBadges = Array.isArray(item.badges) ? item.badges : []
                      patchBadges(index, [...prevBadges, { icon: '', bodyColor: '', rotation: 0 }] as SideMenuDataNode['badges'])
                    }}
                    className="flex w-full items-center justify-center gap-1 rounded border border-dashed border-slate-700 py-1 text-[10px] text-sky-400 hover:bg-slate-800"
                  >
                    <Plus className="size-3" /> {L('添加徽章', 'Add Badge')}
                  </button>
                </div>
              </details>
            </div>
          ) : null}
          {hasChildren && !isCollapsed ? renderNodes(kids, depth + 1, key) : null}
        </div>
      )
    })

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span>{L(`侧边导航数据（共 ${flat.length} 项）`, `Side menu data (${flat.length})`)}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            const id = `sm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
            saveNodes([...flat, { id, displayName: `data${flat.length + 1}` }])
          }}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('根节点', 'Root')}
        </button>
      </div>
      <div className="space-y-1">{renderNodes(roots, 0, '')}</div>
      {flat.length === 0 ? (
        <div className="rounded border border-dashed border-slate-800 py-2 text-center text-[10px] text-slate-500">
          {L('暂无数据', 'No data')}
        </div>
      ) : null}
    </div>
  )
}


export function LegendDataEditor({
  node,
  onChange,
  locale = 'zh-CN',
  renderBind,
}: {
  node: Node2D
  onChange: (patch: Partial<Node2D>) => void
  locale?: string
  renderBind: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const data = resolveLegendData(wc)
  const [openProps, setOpenProps] = useState<number | null>(null)

  const saveData = (next: LegendDataNode[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        legendData: next,
        items: legendDataToItems(next),
      },
    })
  }

  const updateItem = (idx: number, patch: Partial<LegendDataNode>) => {
    saveData(data.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`图例数据（共 ${data.length} 项）`, `Legend data (${data.length})`)}</span>
        <button
          type="button"
          onClick={() => saveData([...data, { displayName: `${L('图例', 'Legend')} ${data.length + 1}` }])}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('图例项', 'Item')}
        </button>
      </div>
      <div className="space-y-1">
        {data.map((item, idx) => {
          const propsOpen = openProps === idx
          return (
            <div key={`legend-${idx}`} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
              <div className="flex items-center gap-1">
                <input
                  value={item.displayName}
                  placeholder={L('名称', 'Name')}
                  onChange={(e) => updateItem(idx, { displayName: e.target.value })}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
                />
                {renderBind(
                  `items[${idx}]`,
                  item.displayName || `${L('条目', 'Item')} ${idx + 1}`,
                  'string',
                  item.displayName,
                )}
                {data.length > 1 ? (
                  <button
                    type="button"
                    title={L('删除', 'Delete')}
                    onClick={() => {
                      const next = data.filter((_, i) => i !== idx)
                      saveData(next)
                      setOpenProps(null)
                    }}
                    className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
                <button
                  type="button"
                  title={L('属性', 'Properties')}
                  onClick={() => setOpenProps((prev) => (prev === idx ? null : idx))}
                  className={`rounded border px-1 py-0.5 text-[9px] ${
                    propsOpen
                      ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                      : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'
                  }`}
                >
                  {L('属性', 'Props')}
                </button>
              </div>
              {propsOpen ? (
                <div className="ml-5 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                  <CollapseImageDropField
                    label={L('图标', 'Icon')}
                    value={item.icon ?? ''}
                    locale={locale}
                    kind="icon"
                    onChange={(next) => updateItem(idx, { icon: next || undefined })}
                  />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
