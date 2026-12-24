import { ChevronDown, ChevronRight, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import { chordColorToCss } from '@twin-studio/engine-2d'

type SunburstItem = Record<string, any>
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }

export function SunburstDataEditor({
  items,
  palette = [],
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
}: {
  items: SunburstItem[]
  palette?: string[]
  locale?: string
  onChange: (items: SunburstItem[]) => void
  renderFieldBindBtn?: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [openKey, setOpenKey] = useState<string | null>(null)
  const toggle = (key: string) => setCollapsed((prev) => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next })
  const updateAt = (path: number[], updater: (item: SunburstItem) => SunburstItem) => {
    const next = clone(items)
    const walk = (list: SunburstItem[], depth: number) => {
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
    const walk = (list: SunburstItem[], depth: number) => {
      const idx = path[depth]!
      if (depth === path.length - 1) { list.splice(idx, 1); return }
      walk(Array.isArray(list[idx]?.children) ? list[idx]!.children : [], depth + 1)
    }
    walk(next, 0)
    onChange(next)
  }
  const addRoot = () => onChange([...clone(items), { name: `${L('类别', 'Item')}${items.length + 1}`, value: 100 }])
  const addChild = (path: number[]) => updateAt(path, (item) => ({
    ...item,
    children: [...(Array.isArray(item.children) ? item.children : []), { name: `${item.name || L('类别', 'Item')}-${(item.children?.length ?? 0) + 1}`, value: 50 }],
  }))
  const active = openKey ? (() => {
    const path = openKey.split('.').map(Number)
    let list: SunburstItem[] = items
    let item: SunburstItem | undefined
    for (const idx of path) { item = list[idx]; list = Array.isArray(item?.children) ? item.children : [] }
    return item ? { path, item } : null
  })() : null
  const updateNested = (path: number[], key: string, patch: Record<string, any>) => updateAt(path, (item) => ({ ...item, [key]: { ...asRecord(item[key]), ...patch } }))
  const sections: InspectorSubLayerSection[] = active ? [
    {
      id: 'sunburst-item-base',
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
      id: 'sunburst-item-style',
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('扇区样式', 'Sector Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.item.itemStyle)} locale={locale} onChange={(p) => updateNested(active.path, 'itemStyle', p)} fields={[
              { kind: 'bool', key: 'gradientFromCenter', label: L('中心渐变', 'Gradient From Center'), fallback: false },
              { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
              { kind: 'number', key: 'innerCornerRadius', label: L('内圆角', 'Inner Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
              { kind: 'number', key: 'outerCornerRadius', label: L('外圆角', 'Outer Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
              { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
              { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
              { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
              { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
              { kind: 'bool', key: 'innerBorderVisible', label: L('显示内侧描边', 'Show Inner Stroke'), fallback: true },
              { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
              { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
              { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
              { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.item.labelStyle)} locale={locale} onChange={(p) => updateNested(active.path, 'labelStyle', p)} fields={[
              { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
              { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
              { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
              { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b}' },
              { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.item.hoverStyle)} locale={locale} onChange={(p) => updateNested(active.path, 'hoverStyle', p)} fields={[
              { kind: 'select', key: 'focus', label: L('聚焦效果', 'Focus'), fallback: 'none', options: [{ value: 'none', label: L('无', 'None') }, { value: 'self', label: L('自身', 'Self') }, { value: 'ancestor', label: L('祖先', 'Ancestor') }, { value: 'descendant', label: L('后代', 'Descendant') }] },
              { kind: 'number', key: 'blurOpacity', label: L('淡出透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
              { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
            ]} />
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
  ] : []
  const rows: Array<{ path: number[]; item: SunburstItem; depth: number }> = []
  const walkRows = (list: SunburstItem[], path: number[], depth: number) => {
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
        const style = asRecord(item.itemStyle)
        const segColor = chordColorToCss(item.color || style.color, palette[path[0]! % Math.max(1, palette.length)] || '#69c1f2')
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
            {renderFieldBindBtn
              ? renderFieldBindBtn(
                  `sunburstItems[${path.join('][')}]`,
                  String(item.name || `${L('第', 'Item')} ${path[path.length - 1]! + 1} ${L('项', '')}`).trim(),
                  'object',
                  JSON.stringify({ name: String(item.name ?? ''), value: Number(item.value) || 0, children: Array.isArray(item.children) ? item.children : [] }),
                )
              : null}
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
