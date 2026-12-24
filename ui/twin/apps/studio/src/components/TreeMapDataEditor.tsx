import { ChevronDown, ChevronRight, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields } from '@/components/inspector/SelectStyleTables'

type TreeMapItem = Record<string, any>

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }

export function TreeMapDataEditor({
  items,
  palette = [],
  locale = 'zh-CN',
  onChange,
}: {
  items: TreeMapItem[]
  palette?: string[]
  locale?: string
  onChange: (items: TreeMapItem[]) => void
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [openKey, setOpenKey] = useState<string | null>(null)
  const toggle = (key: string) => setCollapsed((prev) => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next })
  const updateAt = (path: number[], updater: (item: TreeMapItem) => TreeMapItem) => {
    const next = clone(items)
    const walk = (list: TreeMapItem[], depth: number) => {
      const idx = path[depth]!
      if (depth === path.length - 1) { list[idx] = updater(list[idx] ?? {}); return }
      const children = Array.isArray(list[idx]?.children) ? list[idx]!.children : []
      list[idx] = { ...list[idx], children }
      walk(children, depth + 1)
    }
    walk(next, 0)
    onChange(next)
  }
  const removeAt = (path: number[]) => {
    const next = clone(items)
    const walk = (list: TreeMapItem[], depth: number) => {
      const idx = path[depth]!
      if (depth === path.length - 1) { list.splice(idx, 1); return }
      walk(Array.isArray(list[idx]?.children) ? list[idx]!.children : [], depth + 1)
    }
    walk(next, 0)
    onChange(next)
  }
  const addRoot = () => onChange([...clone(items), { name: `${L('类别', 'Item')}${items.length + 1}`, value: 100 }])
  const addChild = (path: number[]) => updateAt(path, (item) => ({ ...item, children: [...(Array.isArray(item.children) ? item.children : []), { name: `${item.name || L('类别', 'Item')}-${(item.children?.length ?? 0) + 1}`, value: 100 }] }))
  const active = openKey ? (() => {
    const path = openKey.split('.').map(Number)
    let list: TreeMapItem[] = items
    let item: TreeMapItem | undefined
    for (const idx of path) { item = list[idx]; list = Array.isArray(item?.children) ? item.children : [] }
    return item ? { path, item } : null
  })() : null
  const sections: InspectorSubLayerSection[] = active ? [
    {
      id: 'treemap-item-base',
      label: L('基础', 'Basic'),
      content: (
        <SelectFields
          value={active.item}
          locale={locale}
          onChange={(p) => updateAt(active.path, (it) => ({ ...it, ...p }))}
          fields={[
            { kind: 'text', key: 'name', label: L('名称', 'Name'), placeholder: L('请输入名称', 'Enter name') },
            { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'number', key: 'value', label: L('值', 'Value'), fallback: 0 },
          ]}
        />
      ),
    },
    {
      id: 'treemap-item-style',
      label: L('样式', 'Style'),
      content: (
        <CollapsibleInspectorGroup title={L('项样式', 'Item Style')} defaultOpen>
          <SelectFields
            value={active.item}
            locale={locale}
            onChange={(p) => updateAt(active.path, (it) => ({ ...it, ...p }))}
            fields={[
              { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'image', key: 'backgroundImage', label: L('背景图', 'Background Image') },
              { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
            ]}
          />
        </CollapsibleInspectorGroup>
      ),
    },
  ] : []
  const rows: Array<{ path: number[]; item: TreeMapItem; depth: number }> = []
  const walkRows = (list: TreeMapItem[], path: number[], depth: number) => {
    list.forEach((item, idx) => {
      const current = [...path, idx]
      rows.push({ path: current, item, depth })
      if (Array.isArray(item.children) && item.children.length > 0 && !collapsed.has(current.join('.'))) walkRows(item.children, current, depth + 1)
    })
  }
  walkRows(items, [], 0)
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('层级数据', 'Hierarchy Data')} ({items.length})</span>
        <button
          type="button"
          onClick={addRoot}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {rows.map(({ path, item, depth }) => {
        const key = path.join('.')
        const hasChildren = Array.isArray(item.children) && item.children.length > 0
        const segColor = String(item.background || palette[path[path.length - 1]! % Math.max(1, palette.length)] || '#38bdf8')
        return (
          <div key={key} className="flex items-center gap-1" style={{ marginLeft: depth * 10 }}>
            {hasChildren ? (
              <button type="button" onClick={() => toggle(key)} className="p-0.5 text-slate-500 hover:text-slate-300">
                {collapsed.has(key) ? <ChevronRight className="size-3" /> : <ChevronDown className="size-3" />}
              </button>
            ) : <span className="w-4 shrink-0" />}
            <span title={L('颜色', 'Color')} className="size-2.5 shrink-0 rounded-full border border-slate-700" style={{ backgroundColor: segColor }} />
            <input
              value={String(item.name ?? '')}
              onChange={(e) => updateAt(path, (it) => ({ ...it, name: e.target.value }))}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            <NumberInput
              value={Number(item.value ?? 0) || 0}
              onChange={(e) => updateAt(path, (it) => ({ ...it, value: Number(e.target.value) || 0 }))}
              className="w-14 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
            />
            <button
              type="button"
              title={L('添加子项', 'Add Child')}
              onClick={() => addChild(path)}
              className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
            >
              <Plus className="size-3" />
            </button>
            <button
              type="button"
              title={L('属性', 'Properties')}
              onClick={() => setOpenKey(openKey === key ? null : key)}
              className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
            >
              <SlidersHorizontal className="size-3" />
            </button>
            <button type="button" onClick={() => removeAt(path)} className="rounded p-0.5 text-slate-500 hover:text-rose-400">
              <Trash2 className="size-3" />
            </button>
          </div>
        )
      })}
      <InspectorSubLayer
        open={openKey !== null && Boolean(active)}
        onClose={() => setOpenKey(null)}
        locale={locale}
        sections={sections}
        preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.item.name || '')} · {Number(active.item.value) || 0}</div> : undefined}
      />
    </div>
  )
}
