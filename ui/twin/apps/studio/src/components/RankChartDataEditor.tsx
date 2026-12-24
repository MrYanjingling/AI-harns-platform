import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { SelectFields } from '@/components/inspector/SelectStyleTables'

type RankItem = Record<string, any>
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

export function RankChartDataEditor({
  items,
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
}: {
  items: RankItem[]
  locale?: string
  onChange: (items: RankItem[]) => void
  renderFieldBindBtn?: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [snapIndex, setSnapIndex] = useState(0)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const safeSnap = Math.min(Math.max(0, snapIndex), Math.max(0, items.length - 1))
  const snapshot = items[safeSnap] ?? {}
  const source: RankItem[] = Array.isArray(snapshot.dataSource) ? snapshot.dataSource : []
  const active = openIndex !== null ? source[openIndex] : undefined

  const patchSnapshot = (mutator: (snap: RankItem) => RankItem) => {
    onChange(items.map((it, i) => (i === safeSnap ? mutator(it ?? {}) : it)))
  }
  const updateSource = (index: number, updater: (item: RankItem) => RankItem) => {
    patchSnapshot((snap) => {
      const list = Array.isArray(snap.dataSource) ? snap.dataSource.map((s: RankItem) => ({ ...s })) : []
      if (!list[index]) list[index] = {}
      list[index] = updater(list[index] ?? {})
      return { ...snap, dataSource: list }
    })
  }
  const addItem = () => {
    const next = source.length + 1
    patchSnapshot((snap) => ({
      ...snap,
      dataSource: [...(Array.isArray(snap.dataSource) ? snap.dataSource : []), { key: `item${next}`, label: `${L('项目', 'Item')}${next}`, num: 100 }],
    }))
  }
  const removeItem = (index: number) => {
    patchSnapshot((snap) => ({ ...snap, dataSource: (Array.isArray(snap.dataSource) ? snap.dataSource : []).filter((_: unknown, i: number) => i !== index) }))
    if (openIndex === index) setOpenIndex(null)
  }

  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'rank-item-base',
      label: L('基础', 'Basic'),
      defaultOpen: true,
      content: (
        <SelectFields
          value={active}
          locale={locale}
          onChange={(p) => updateSource(openIndex, (item) => ({ ...item, ...p }))}
          fields={[
            { kind: 'text', key: 'label', label: L('标签', 'Label'), placeholder: L('请输入标签', 'Enter label') },
            { kind: 'text', key: 'key', label: L('属性', 'Property'), placeholder: L('请输入属性', 'Enter property') },
            { kind: 'number', key: 'num', label: L('数值', 'Value'), min: 0, max: 100000000, step: 1, fallback: 0 },
            { kind: 'number', key: 'increaseTime', label: L('增加动画时间', 'Increase Time'), min: 0, step: 100, fallback: 5000 },
            { kind: 'number', key: 'sortTime', label: L('单次排序时间', 'Sort Time'), min: 0, step: 50, fallback: 500 },
          ]}
        />
      ),
    },
  ] : []

  return (
    <div className="space-y-2">
      {items.length > 1 ? (
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-400">{L('排行快照', 'Snapshot')}</span>
          <select
            value={safeSnap}
            onChange={(e) => { setSnapIndex(Number(e.target.value)); setOpenIndex(null) }}
            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
          >
            {items.map((it, idx) => <option key={idx} value={idx}>{String(it.name ?? `${L('快照', 'Snapshot')} ${idx + 1}`)}</option>)}
          </select>
        </div>
      ) : null}
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('列表数据', 'List Data')} ({source.length})</span>
        <button type="button" onClick={addItem} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800">
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {source.map((item, idx) => (
        <div key={idx} className="flex items-center gap-1">
          <span className="size-2.5 shrink-0 rounded-full border border-slate-700 bg-sky-400" />
          <span className="min-w-0 flex-1 truncate rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200">{String(item.label ?? item.key ?? '')}</span>
          <NumberInput
            value={Number(item.num ?? 0) || 0}
            onChange={(e) => updateSource(idx, (it) => ({ ...it, num: Number(e.target.value) || 0 }))}
            className="w-14 shrink-0 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
          />
          {renderFieldBindBtn
            ? renderFieldBindBtn(`rankItems[${safeSnap}].dataSource[${idx}]`, String(item.label || item.key || `${L('第', 'Item')} ${idx + 1}`).trim(), 'object', JSON.stringify(item))
            : null}
          <button type="button" title={L('属性设置', 'Properties')} onClick={() => setOpenIndex(openIndex === idx ? null : idx)} className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300">
            <SlidersHorizontal className="size-3" />
          </button>
          <button type="button" onClick={() => removeItem(idx)} className="rounded p-0.5 text-slate-500 hover:text-rose-400"><Trash2 className="size-3" /></button>
        </div>
      ))}
      <InspectorSubLayer
        open={openIndex !== null && Boolean(active)}
        onClose={() => setOpenIndex(null)}
        locale={locale}
        sections={sections}
        preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.label ?? '')} · {Number(active.num ?? 0)}</div> : undefined}
      />
    </div>
  )
}
