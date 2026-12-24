import { ChevronDown, ChevronRight, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import { TidyLabelStyleTable, tidyItemStyleFields, tidyLineStyleFields } from '@/components/inspector/TidyTreeFields'
import { normalizeTidyTreeItems, type TidyTreeRecord } from '@twin-studio/engine-2d'

type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: string | number | boolean) => ReactNode

function asRecord(v: unknown): TidyTreeRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as TidyTreeRecord) : {}
}

function pathToProp(path: number[]): string {
  if (path.length === 0) return 'treeItems'
  let out = `treeItems[${path[0]}]`
  for (let i = 1; i < path.length; i += 1) out += `.children[${path[i]}]`
  return out
}

function samePath(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

function updateAtPath(items: TidyTreeRecord[], path: number[], updater: (node: TidyTreeRecord) => TidyTreeRecord): TidyTreeRecord[] {
  const [head, ...rest] = path
  if (head === undefined) return items
  return items.map((item, idx) => {
    if (idx !== head) return item
    if (rest.length === 0) return updater(item)
    return { ...item, children: updateAtPath(Array.isArray(item.children) ? item.children : [], rest, updater) }
  })
}

function removeAtPath(items: TidyTreeRecord[], path: number[]): TidyTreeRecord[] {
  const [head, ...rest] = path
  if (head === undefined) return items
  if (rest.length === 0) return items.filter((_, i) => i !== head)
  return items.map((item, idx) => {
    if (idx !== head) return item
    return { ...item, children: removeAtPath(Array.isArray(item.children) ? item.children : [], rest) }
  })
}


export function TidyTreeDataItemsEditor({
  treeItems,
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
}: {
  treeItems: TidyTreeRecord[]
  locale?: string
  onChange: (items: TidyTreeRecord[]) => void
  renderFieldBindBtn: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const items = normalizeTidyTreeItems(treeItems)
  const [openPath, setOpenPath] = useState<number[] | null>(null)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const active = openPath ? (() => {
    let list = items
    let node: TidyTreeRecord | undefined
    for (const idx of openPath) {
      node = list[idx]
      if (!node) break
      list = Array.isArray(node.children) ? (node.children as TidyTreeRecord[]) : []
    }
    return node
  })() : undefined

  const patchNode = (path: number[], patch: TidyTreeRecord) => {
    onChange(updateAtPath(items, path, (node) => ({ ...node, ...patch })))
  }
  const patchNested = (path: number[], key: string, patch: TidyTreeRecord) => {
    if (!openPath) return
    onChange(updateAtPath(items, openPath, (node) => {
      const current = asRecord(node[key])
      if (key === 'hoverStyle' || key === 'disabledStyle') {
        const [subKey, subPatchRaw] = Object.entries(patch)[0] ?? []
        if (subKey && subPatchRaw && typeof subPatchRaw === 'object') {
          return { ...node, [key]: { ...current, [subKey]: { ...asRecord(current[subKey]), ...asRecord(subPatchRaw) } } }
        }
      }
      return { ...node, [key]: { ...current, ...patch } }
    }))
    void path
  }

  const renderNodes = (list: TidyTreeRecord[], depth: number, parentPath: number[]): ReactNode =>
    list.map((raw, idx) => {
      const item = asRecord(raw)
      const path = [...parentPath, idx]
      const key = path.join('-')
      const children = Array.isArray(item.children) ? (item.children as TidyTreeRecord[]) : []
      const isOpen = !collapsed[key]
      const label = String(item.name ?? item.displayName ?? '1')
      return (
        <div key={key} className="space-y-1">
          <div className="flex items-center gap-1" style={{ paddingLeft: depth * 12 }}>
            <button
              type="button"
              disabled={children.length === 0}
              onClick={() => setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }))}
              className={`rounded p-0.5 ${children.length === 0 ? 'invisible' : 'text-slate-400 hover:text-sky-300'}`}
            >
              {isOpen ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            </button>
            <input
              value={label}
              onChange={(e) => patchNode(path, { name: e.target.value, displayName: e.target.value })}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            {renderFieldBindBtn(pathToProp(path), label, 'object', JSON.stringify(item))}
            <button
              type="button"
              title={L('属性', 'Properties')}
              onClick={() => setOpenPath(openPath && samePath(openPath, path) ? null : path)}
              className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
            >
              <SlidersHorizontal className="size-3" />
            </button>
            <button
              type="button"
              title={L('添加子节点', 'Add Child')}
              onClick={() => patchNode(path, { children: [...children, { name: `${label}-${children.length + 1}` }] })}
              className="rounded p-0.5 text-sky-400 hover:bg-slate-800"
            >
              <Plus className="size-3" />
            </button>
            {path.length > 1 || items.length > 1 ? (
              <button
                type="button"
                title={L('删除', 'Delete')}
                onClick={() => onChange(removeAtPath(items, path))}
                className="rounded p-0.5 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="size-3" />
              </button>
            ) : null}
          </div>
          {isOpen && children.length > 0 ? renderNodes(children, depth + 1, path) : null}
        </div>
      )
    })

  const sections: InspectorSubLayerSection[] = active && openPath ? [
    {
      id: 'tidy-node-base',
      label: L('基础', 'Basic'),
      content: (
        <div className="space-y-2">
          <SelectFields
            value={active}
            locale={locale}
            onChange={(p) => {
              if (openPath) onChange(updateAtPath(items, openPath, (node) => ({ ...node, ...p })))
            }}
            fields={[
              { kind: 'text', key: 'name', label: L('名称', 'Name'), placeholder: L('请输入名称', 'Enter name') },
              { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
              { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled'), fallback: false },
            ]}
          />
        </div>
      ),
    },
    {
      id: 'tidy-node-style',
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('图形样式', 'Item Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.itemStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'itemStyle', p)} fields={tidyItemStyleFields(locale)} />
          </CollapsibleInspectorGroup>
          <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(active.labelStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'labelStyle', p)} />
          <CollapsibleInspectorGroup title={L('连线样式', 'Line Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.lineStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'lineStyle', p)} fields={tidyLineStyleFields(locale)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <div className="space-y-2">
              <CollapsibleInspectorGroup title={L('图形样式', 'Item Style')} defaultOpen={false}>
                <SelectFields value={asRecord(asRecord(active.hoverStyle).itemStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'hoverStyle', { itemStyle: p })} fields={tidyItemStyleFields(locale)} />
              </CollapsibleInspectorGroup>
              <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(asRecord(active.hoverStyle).labelStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'hoverStyle', { labelStyle: p })} />
              <CollapsibleInspectorGroup title={L('连线样式', 'Line Style')} defaultOpen={false}>
                <SelectFields value={asRecord(asRecord(active.hoverStyle).lineStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'hoverStyle', { lineStyle: p })} fields={tidyLineStyleFields(locale)} />
              </CollapsibleInspectorGroup>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('禁用样式', 'Disabled Style')} defaultOpen={false}>
            <div className="space-y-2">
              <CollapsibleInspectorGroup title={L('图形样式', 'Item Style')} defaultOpen={false}>
                <SelectFields value={asRecord(asRecord(active.disabledStyle).itemStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'disabledStyle', { itemStyle: p })} fields={tidyItemStyleFields(locale)} />
              </CollapsibleInspectorGroup>
              <TidyLabelStyleTable title={L('文本样式', 'Text Style')} style={asRecord(asRecord(active.disabledStyle).labelStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'disabledStyle', { labelStyle: p })} />
              <CollapsibleInspectorGroup title={L('连线样式', 'Line Style')} defaultOpen={false}>
                <SelectFields value={asRecord(asRecord(active.disabledStyle).lineStyle)} locale={locale} onChange={(p) => patchNested(openPath, 'disabledStyle', { lineStyle: p })} fields={tidyLineStyleFields(locale)} />
              </CollapsibleInspectorGroup>
            </div>
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
  ] : []

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('树节点', 'Tree Nodes')}</span>
        <button
          type="button"
          onClick={() => onChange([...items, { name: `${items.length + 1}`, children: [] }])}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {items.length === 0 ? <div className="text-center text-[10px] text-slate-500">{L('空', 'Empty')}</div> : renderNodes(items, 0, [])}
      <InspectorSubLayer
        open={openPath !== null && Boolean(active)}
        onClose={() => setOpenPath(null)}
        locale={locale}
        sections={sections}
        preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.name || '')}</div> : undefined}
      />
    </div>
  )
}
