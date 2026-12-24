import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import { paletteToString } from '@/components/inspector/PaletteField'

type WordCloudItem = Record<string, any>
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

export function WordCloudDataEditor({
  items,
  palette,
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
}: {
  items: WordCloudItem[]
  palette: unknown[]
  locale?: string
  onChange: (items: WordCloudItem[]) => void
  renderFieldBindBtn?: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const active = openIndex !== null ? items[openIndex] : undefined

  const patchItem = (idx: number, patch: WordCloudItem) =>
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  const addItem = () => {
    const next = items.length + 1
    onChange([...items, { displayName: `${L('词', 'Word')}${next}`, weight: 25 }])
  }
  const removeItem = (idx: number) => {
    onChange(items.filter((_, i) => i !== idx))
    if (openIndex === idx) setOpenIndex(null)
  }

  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'wordcloud-item-base',
      label: L('基础', 'Basic'),
      defaultOpen: true,
      content: (
        <SelectFields
          value={active}
          locale={locale}
          onChange={(p) => patchItem(openIndex, p)}
          fields={[
            { kind: 'text', key: 'displayName', label: L('名称', 'Name'), placeholder: L('请输入名称', 'Enter name') },
            { kind: 'number', key: 'weight', label: L('权重', 'Weight'), fallback: 0 },
            { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
            { kind: 'multiline', key: 'toolTip', label: L('提示', 'Tooltip'), rows: 2 },
          ]}
        />
      ),
    },
    {
      id: 'wordcloud-item-style',
      label: L('样式', 'Style'),
      content: (
        <SelectFields
          value={active}
          locale={locale}
          onChange={(p) => patchItem(openIndex, p)}
          fields={[
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '12px sans-serif, Arial' },
            { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
          ]}
        />
      ),
    },
  ] : []

  const sampleColor = active?.color || paletteToString(palette[openIndex ?? 0] ?? '#69c1f2')

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('名称 / 权重', 'Name / Weight')} ({items.length})</span>
        <button
          type="button"
          onClick={addItem}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {items.map((item, idx) => {
        const color = item.color || paletteToString(palette[idx % Math.max(1, palette.length)] ?? '#69c1f2')
        return (
          <div key={idx} className="flex items-center gap-1">
            <span className="size-2.5 shrink-0 rounded-full border border-slate-700" style={{ background: color }} />
            <span className="min-w-0 flex-1 truncate rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200">
              {String(item.displayName ?? item.name ?? `${L('词', 'Word')}${idx + 1}`)}
            </span>
            <NumberInput
              value={Number(item.weight ?? item.value ?? item.count ?? 0) || 0}
              onChange={(e) => patchItem(idx, { weight: Number(e.target.value) || 0 })}
              className="w-14 shrink-0 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
            />
            {renderFieldBindBtn
              ? renderFieldBindBtn(
                  `wordCloudItems[${idx}]`,
                  String(item.displayName ?? item.name ?? `${L('词', 'Word')}${idx + 1}`).trim(),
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
        )
      })}
      {items.length === 0 ? <div className="py-2 text-center text-[10px] text-slate-500">{L('空', 'Empty')}</div> : null}
      <InspectorSubLayer
        open={openIndex !== null && Boolean(active)}
        onClose={() => setOpenIndex(null)}
        locale={locale}
        sections={sections}
        preview={active ? (
          <div
            className="max-w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center"
            style={{
              font: String(active.font || '12px sans-serif, Arial'),
              color: sampleColor,
            }}
          >
            {String(active.displayName ?? active.name ?? '')} · {Number(active.weight ?? active.value ?? active.count ?? 0)}
          </div>
        ) : undefined}
      />
    </div>
  )
}
