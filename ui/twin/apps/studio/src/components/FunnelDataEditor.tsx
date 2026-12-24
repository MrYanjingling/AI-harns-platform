import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import { paletteToString } from '@/components/inspector/PaletteField'

type FunnelItem = Record<string, any>
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

export function FunnelDataEditor({
  items,
  palette,
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
}: {
  items: FunnelItem[]
  palette: unknown[]
  locale?: string
  onChange: (items: FunnelItem[]) => void
  renderFieldBindBtn?: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const active = openIndex !== null ? items[openIndex] : undefined

  const patchItem = (idx: number, patch: FunnelItem) =>
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  const addItem = () => {
    const next = items.length
    onChange([...items, { displayName: `data_${next}`, value: 50 }])
  }
  const removeItem = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx))
    if (openIndex === idx) setOpenIndex(null)
  }

  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'funnel-item-base',
      label: L('基础', 'Basic'),
      defaultOpen: true,
      content: (
        <SelectFields
          value={active}
          locale={locale}
          onChange={(p) => patchItem(openIndex, p)}
          fields={[
            { kind: 'text', key: 'displayName', label: L('名称', 'Name'), placeholder: L('请输入名称', 'Enter name') },
            { kind: 'number', key: 'value', label: L('数值', 'Value'), fallback: 0 },
            { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
          ]}
        />
      ),
    },
    {
      id: 'funnel-item-legend',
      label: L('图例', 'Legend'),
      content: (
        <SelectFields
          value={active}
          locale={locale}
          onChange={(p) => patchItem(openIndex, p)}
          fields={[
            { kind: 'icon', key: 'icon', label: L('图例图标', 'Legend Icon') },
            { kind: 'number', key: 'iconWidth', label: L('图标宽度', 'Icon Width'), min: 0, max: 400, step: 1, fallback: 0 },
            { kind: 'number', key: 'iconHeight', label: L('图标高度', 'Icon Height'), min: 0, max: 400, step: 1, fallback: 0 },
            { kind: 'bool', key: 'legendVisible', label: L('图例可见', 'Legend Visible'), fallback: true },
          ]}
        />
      ),
    },
  ] : []

  const sampleColor = paletteToString(palette[openIndex ?? 0] ?? '#69c1f2')
  const itemColor = (idx: number) => paletteToString(palette[palette.length > 0 ? idx % palette.length : 0] ?? '#69c1f2')

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('名称 / 数值', 'Name / Value')} ({items.length})</span>
        <button
          type="button"
          onClick={addItem}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {items.map((item, idx) => (
        <div key={idx} className="flex items-center gap-1">
          <span className="size-2.5 shrink-0 rounded-full border border-slate-700" style={{ background: itemColor(idx) }} />
          <span className="min-w-0 flex-1 truncate rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200">
            {String(item.displayName ?? item.name ?? `data_${idx}`)}
          </span>
          <NumberInput
            value={Number(item.value ?? 0) || 0}
            onChange={(e) => patchItem(idx, { value: Number(e.target.value) || 0 })}
            className="w-14 shrink-0 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
          />
          {renderFieldBindBtn
            ? renderFieldBindBtn(
                `funnelItems[${idx}]`,
                String(item.displayName ?? item.name ?? `data_${idx}`).trim(),
                'object',
                JSON.stringify(item),
              )
            : null}
          <button
            type="button"
            title={L('属性设置', 'Properties')}
            onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
            className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
          >
            <SlidersHorizontal className="size-3" />
          </button>
          <button
            type="button"
            title={L('删除', 'Delete')}
            onClick={() => removeItem(idx)}
            className="rounded p-0.5 text-slate-500 hover:text-rose-400"
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      ))}
      {items.length === 0 ? <div className="py-2 text-center text-[10px] text-slate-500">{L('空', 'Empty')}</div> : null}
      <InspectorSubLayer
        open={openIndex !== null && Boolean(active)}
        onClose={() => setOpenIndex(null)}
        locale={locale}
        sections={sections}
        preview={active ? (
          <div
            className="max-w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px]"
            style={{ color: sampleColor }}
          >
            {String(active.displayName ?? active.name ?? '')} · {Number(active.value ?? 0)}
          </div>
        ) : undefined}
      />
    </div>
  )
}
