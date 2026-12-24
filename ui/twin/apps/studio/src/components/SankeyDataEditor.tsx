import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'

type Item = Record<string, any>
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

function asRecord(value: unknown): Item {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Item) : {}
}

function toLinkPayload(link: Item) {
  return {
    source: String(link.source ?? ''),
    target: String(link.target ?? ''),
    value: Number(link.value ?? 0) || 0,
  }
}

function linkLabel(link: Item): string {
  const custom = link.name ?? link.displayName
  if (custom !== undefined && custom !== null && String(custom).trim()) return String(custom)
  return `${String(link.source ?? '')}->${String(link.target ?? '')}`
}

function lineStyleFields(L: (zh: string, en: string) => string): FieldDef[] {
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
    {
      kind: 'select',
      key: 'colorType',
      label: L('颜色类型', 'Color Type'),
      fallback: 'sourceToTarget',
      options: [
        { value: 'color', label: L('颜色', 'Color') },
        { value: 'source', label: L('源节点颜色', 'Source') },
        { value: 'target', label: L('目标节点颜色', 'Target') },
        { value: 'sourceToTarget', label: L('源到目标渐变', 'Source To Target') },
      ],
    },
    { kind: 'number', key: 'opacity', label: L('透明度', 'Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.4 },
    { kind: 'number', key: 'curveness', label: L('曲度', 'Curveness'), min: 0, max: 1, step: 0.05, fallback: 0.5 },
  ]
}

function labelStyleFields(L: (zh: string, en: string) => string): FieldDef[] {
  return [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px sans-serif, Arial' },
    { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{c}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  ]
}

export function SankeyDataEditor({ links, locale = 'zh-CN', onChangeLinks, renderFieldBindBtn }: {
  links: Item[]; locale?: string
  onChangeLinks: (next: Item[]) => void
  renderFieldBindBtn?: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const active = openIndex !== null ? links[openIndex] : undefined
  const addLink = () => {
    const endpoints = links.flatMap((link) => [String(link.source ?? '').trim(), String(link.target ?? '').trim()]).filter(Boolean)
    const source = endpoints[0] || '节点1'
    const target = endpoints.find((value) => value !== source) || '节点2'
    onChangeLinks([...links, { name: `${source}->${target}`, source, target, value: 1 }])
  }
  const patchLink = (idx: number, patch: Item) => {
    onChangeLinks(
      links.map((link, i) => {
        if (i !== idx) return link
        const next = { ...link, ...patch }
        const oldDefault = `${String(link.source ?? '')}->${String(link.target ?? '')}`
        const hasCustomName = link.name !== undefined && link.name !== null && String(link.name) !== '' && String(link.name) !== oldDefault
        if (!hasCustomName && patch.name === undefined && (patch.source !== undefined || patch.target !== undefined)) {
          next.name = `${String(next.source ?? '')}->${String(next.target ?? '')}`
        }
        return next
      }),
    )
  }
  const patchNested = (idx: number, key: string, nestedKey: string | null, patch: Item) => {
    const link = links[idx] ?? {}
    if (nestedKey) {
      const parent = asRecord(link[key])
      patchLink(idx, { [key]: { ...parent, [nestedKey]: { ...asRecord(parent[nestedKey]), ...patch } } })
    } else {
      patchLink(idx, { [key]: { ...asRecord(link[key]), ...patch } })
    }
  }

  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'sankey-link-base',
      label: L('基础', 'Basic'),
      defaultOpen: true,
      content: (
        <SelectFields
          value={{ ...active, name: linkLabel(active) }}
          locale={locale}
          onChange={(p) => patchLink(openIndex, p)}
          fields={[
            { kind: 'text', key: 'name', label: L('名称', 'Name'), placeholder: L('源节点->目标节点', 'Source->Target') },
            { kind: 'text', key: 'source', label: L('源名称', 'Source Name'), placeholder: L('源节点', 'Source') },
            { kind: 'text', key: 'target', label: L('目标名称', 'Target Name'), placeholder: L('目标节点', 'Target') },
            { kind: 'number', key: 'value', label: L('值', 'Value'), min: 0, fallback: 0 },
            { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled'), fallback: false },
          ]}
        />
      ),
    },
    {
      id: 'sankey-link-style',
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('节点样式', 'Node Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.lineStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'lineStyle', null, p)} fields={lineStyleFields(L)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('文本样式', 'Text Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.labelStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'labelStyle', null, p)} fields={labelStyleFields(L)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <SelectFields value={asRecord(asRecord(active.hoverStyle).lineStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'hoverStyle', 'lineStyle', p)} fields={lineStyleFields(L)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
            <SelectFields value={asRecord(asRecord(active.selectStyle).lineStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'selectStyle', 'lineStyle', p)} fields={lineStyleFields(L)} />
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
  ] : []

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
        <span>{L('节点连接', 'Node Links')} ({links.length})</span>
        <button type="button" onClick={addLink} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {L('添加连接', 'Add Link')}</button>
      </div>
      {links.map((link, idx) => (
        <div key={idx} className="flex items-center gap-1">
          <input
            value={linkLabel(link)}
            onChange={(e) => patchLink(idx, { name: e.target.value })}
            placeholder={L('源节点->目标节点', 'Source->Target')}
            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
          />
          {renderFieldBindBtn ? renderFieldBindBtn(`links[${idx}]`, linkLabel(link), 'object', JSON.stringify(toLinkPayload(link))) : null}
          <button type="button" title={L('属性设置', 'Properties')} onClick={() => setOpenIndex(openIndex === idx ? null : idx)} className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"><SlidersHorizontal className="size-3" /></button>
          <button type="button" title={L('删除', 'Delete')} onClick={() => { onChangeLinks(links.filter((_, i) => i !== idx)); if (openIndex === idx) setOpenIndex(null) }} className="rounded p-0.5 text-slate-500 hover:text-rose-400"><Trash2 className="size-3" /></button>
        </div>
      ))}
      <InspectorSubLayer
        open={openIndex !== null && Boolean(active)}
        onClose={() => setOpenIndex(null)}
        locale={locale}
        sections={sections}
        preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{linkLabel(active)} · {Number(active.value ?? 0) || 0}</div> : undefined}
      />
    </div>
  )
}
