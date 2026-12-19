import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { DataBindingStyleFields, type DataBindingStyleField } from '@/components/DataBindingStyleFields'
import {
  DEFAULT_CATEGORY_ICON_STYLE,
  DEFAULT_CATEGORY_LABEL_STYLE,
  categoryDataToItems,
  normalizeCategoryData,
  normalizeCategorySelection,
  resolveCategoryConfig,
  type CategoryDataNode,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (
  property: string,
  label: string,
  valueType: BindType,
  defaultValue: string | number | boolean,
) => ReactNode

const categoryLabelFields: DataBindingStyleField[] = [
  { kind: 'bool', key: 'visible', label: '可见', fallback: true },
  { kind: 'font', key: 'font', label: '字体', fallback: '14px arial, sans-serif' },
  { kind: 'color', key: 'color', label: '颜色', fallback: 'rgb(130,138,161)' },
  { kind: 'number', key: 'lineHeight', label: '行高', min: 1, step: 1, fallback: 24 },
]

const categoryIconFields: DataBindingStyleField[] = [
  { kind: 'bool', key: 'visible', label: '可见', fallback: true },
  { kind: 'icon', key: 'icon', label: '样式图标' },
  { kind: 'number', key: 'width', label: '图标宽度', min: 1, step: 1, fallback: 10 },
  { kind: 'number', key: 'height', label: '图标高度', min: 1, step: 1, fallback: 10 },
]

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

export function CategoryTreeDataEditor({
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
  const nodes = normalizeCategoryData(wc.categoryData ?? wc.items)
  const selectedIds = normalizeCategorySelection(node.selectedOption, nodes)
  const selectedSet = new Set(selectedIds)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [openProps, setOpenProps] = useState<string | null>(null)

  const byId = new Map(nodes.map((item, index) => [item.id, { item, index }]))
  const children = new Map<string | null, Array<{ item: CategoryDataNode; index: number }>>()
  for (let index = 0; index < nodes.length; index++) {
    const item = nodes[index]!
    const parent = item.parentId && byId.has(item.parentId) && item.parentId !== item.id ? item.parentId : null
    const list = children.get(parent) ?? []
    list.push({ item, index })
    children.set(parent, list)
  }
  const roots = children.get(null) ?? []

  const resolvedConfig = resolveCategoryConfig(wc)
  const saveNodes = (next: CategoryDataNode[], extra: Partial<Node2D> = {}) => {
    onChange({
      ...extra,
      widgetConfig: {
        ...(node.widgetConfig ?? {}),
        categoryData: next,
        items: categoryDataToItems(next),
      },
    })
  }

  const patchNode = (index: number, patch: Record<string, unknown>, extra: Partial<Node2D> = {}) =>
    saveNodes(
      nodes.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      extra,
    )

  const patchStyleField = (index: number, styleKey: 'labelStyle' | 'iconStyle', key: string, value: unknown) => {
    const item = nodes[index]
    if (!item) return
    const prev = asRecord(item[styleKey])
    const next = { ...prev }
    if (value === undefined || value === null || value === '') delete next[key]
    else next[key] = value
    patchNode(index, { [styleKey]: Object.keys(next).length > 0 ? next : undefined })
  }

  const descendantsOf = (id: string) => {
    const set = new Set<string>()
    let changed = true
    while (changed) {
      changed = false
      for (const item of nodes) {
        if (item.parentId && (item.parentId === id || set.has(item.parentId)) && !set.has(item.id)) {
          set.add(item.id)
          changed = true
        }
      }
    }
    return set
  }

  const addItem = (parentId?: string) => {
    const id = `cat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
    saveNodes([
      ...nodes,
      {
        id,
        parentId,
        displayName: `data${nodes.length + 1}`,
      },
    ])
  }

  const toggleSelected = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onChange({ selectedOption: Array.from(next).join(',') })
  }

  const toggleSet = (setter: typeof setCollapsed, key: string) =>
    setter((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const renderNodes = (
    list: Array<{ item: CategoryDataNode; index: number }>,
    depth: number,
  ): ReactNode =>
    list.map(({ item, index }) => {
      const key = item.id
      const kids = children.get(item.id) ?? []
      const hasChildren = kids.length > 0
      const isCollapsed = collapsed.has(key)
      const propsOpen = openProps === key
      const isSelected = selectedSet.has(key)
      const forbidden = descendantsOf(key)
      const propertyPath = `categoryData[${index}]`
      return (
        <div key={key} className="space-y-1" style={{ marginLeft: depth * 12 }}>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title={hasChildren ? (isCollapsed ? L('展开', 'Expand') : L('收起', 'Collapse')) : ''}
              disabled={!hasChildren}
              onClick={() => hasChildren && toggleSet(setCollapsed, key)}
              className="flex h-5 w-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-0"
            >
              {isCollapsed ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
            </button>
            <button
              type="button"
              title={isSelected ? L('已选中（点击取消）', 'Selected (click to clear)') : L('设为选中', 'Set selected')}
              onClick={() => toggleSelected(key)}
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
              placeholder={L('名称', 'Name')}
              onChange={(e) => patchNode(index, { displayName: e.target.value })}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            {renderBind(`${propertyPath}.displayName`, L('名称', 'Name'), 'string', item.displayName)}
            <button
              type="button"
              title={L('添加子项', 'Add child')}
              onClick={() => addItem(item.id)}
              className="rounded border border-slate-700 px-1 py-0.5 text-[10px] text-sky-400 hover:bg-slate-800"
            >
              <Plus className="size-3" />
            </button>
            <button
              type="button"
              title={L('删除节点及子孙', 'Delete node and descendants')}
              onClick={() => saveNodes(nodes.filter((n) => n.id !== item.id && !forbidden.has(n.id)))}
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
              <label className="block space-y-0.5">
                <span className="block text-[9px] text-slate-500">{L('父节点', 'Parent')}</span>
                <select
                  value={item.parentId ?? ''}
                  onChange={(e) => patchNode(index, { parentId: e.target.value || undefined })}
                  className="h-7 w-full rounded border border-slate-800 bg-slate-950 px-1.5 text-[10px] text-slate-300 outline-none focus:border-sky-500"
                >
                  <option value="">{L('无父节点', 'No parent')}</option>
                  {nodes
                    .filter((n) => n.id !== item.id && !forbidden.has(n.id))
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.displayName}
                      </option>
                    ))}
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={item.childVisible !== false}
                    onChange={(e) => patchNode(index, { childVisible: e.target.checked })}
                    className="accent-sky-500"
                  />
                  {L('显示子项', 'Show Children')}
                </label>
                <label className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={Boolean(item.disabled)}
                    onChange={(e) => patchNode(index, { disabled: e.target.checked })}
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
                onChange={(next) => patchNode(index, { icon: next || undefined })}
              />
              <div className="space-y-1">
                <div className="text-[10px] text-slate-300">{L('内容文本样式', 'Label Style')}</div>
                <DataBindingStyleFields
                  fields={categoryLabelFields}
                  value={{ ...DEFAULT_CATEGORY_LABEL_STYLE, ...asRecord(resolvedConfig.labelStyle), ...asRecord(item.labelStyle) }}
                  locale={locale}
                  onChange={(key, value) => patchStyleField(index, 'labelStyle', key, value)}
                />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] text-slate-300">{L('图标样式', 'Icon Style')}</div>
                <DataBindingStyleFields
                  fields={categoryIconFields}
                  value={{ ...DEFAULT_CATEGORY_ICON_STYLE, ...asRecord(resolvedConfig.iconStyle), ...asRecord(item.iconStyle) }}
                  locale={locale}
                  onChange={(key, value) => patchStyleField(index, 'iconStyle', key, value)}
                />
              </div>
            </div>
          ) : null}
          {hasChildren && !isCollapsed ? renderNodes(kids, depth + 1) : null}
        </div>
      )
    })

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`分类导航数据（共 ${nodes.length} 项）`, `Category nav data (${nodes.length})`)}</span>
        <button
          type="button"
          onClick={() => addItem()}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('根分类', 'Root')}
        </button>
      </div>
      <div className="space-y-1">{renderNodes(roots, 0)}</div>
      {nodes.length === 0 ? (
        <div className="rounded border border-dashed border-slate-800 py-2 text-center text-[10px] text-slate-500">
          {L('暂无数据', 'No data')}
        </div>
      ) : null}
    </div>
  )
}
