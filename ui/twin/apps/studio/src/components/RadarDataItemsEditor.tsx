import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields } from '@/components/inspector/SelectStyleTables'
import { LabelStyleTable, areaFields, lineFields, symbolFields, symbolShadowFields } from '@/components/inspector/RadarFields'
import { DEFAULT_RADAR_LABEL_STYLE, type RadarIndicator, type RadarRecord } from '@twin-studio/engine-2d'

type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: string | number | boolean) => ReactNode

function asRecord(v: unknown): RadarRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as RadarRecord) : {}
}

function parseValues(raw: string): number[] {
  return raw.split(/[,\s，]+/).map((s) => s.trim()).filter(Boolean).map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
}

function parseItems(raw: string): string[] {
  return raw.split(/[,，]+/).map((s) => s.trim()).filter(Boolean)
}

function normalizeSeriesItem(raw: unknown, index: number): RadarRecord {
  const r = asRecord(raw)
  const val = Array.isArray(r.value) ? r.value.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0)) : []
  const items = Array.isArray(r.item) ? r.item.map((v) => String(v ?? '')) : []
  return {
    ...r,
    name: String(r.name ?? r.displayName ?? `series${index + 1}`),
    item: items,
    value: val,
  }
}

export function RadarDataItemsEditor({
  radarItems,
  indicators,
  palette,
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
}: {
  radarItems: RadarRecord[]
  indicators: RadarIndicator[]
  palette: string[]
  locale?: string
  onChange: (items: RadarRecord[]) => void
  renderFieldBindBtn: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const items = radarItems.map((item, idx) => normalizeSeriesItem(item, idx))
  const active = openIndex !== null ? items[openIndex] : undefined
  const patchItem = (idx: number, patch: RadarRecord) => onChange(items.map((p, i) => (i === idx ? normalizeSeriesItem({ ...p, ...patch }, i) : p)))
  const patchNested = (idx: number, key: string, patch: RadarRecord) => {
    const item = items[idx] ?? normalizeSeriesItem(items[idx], idx)
    patchItem(idx, { [key]: { ...asRecord(item[key]), ...patch } })
  }

  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'radar-series-base',
      label: L('基础', 'Basic'),
      content: (
        <div className="space-y-2">
          <SelectFields
            value={active}
            locale={locale}
            onChange={(p) => patchItem(openIndex, p)}
            fields={[
              { kind: 'text', key: 'name', label: L('名称', 'Name'), placeholder: L('请输入名称', 'Enter name') },
              { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
              { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            ]}
          />
          <div className="space-y-1">
            <span className="block text-[10px] text-slate-400">{L('项目', 'Items')}</span>
            <input
              title={L('项目（逗号分隔）', 'Items (comma separated)')}
              value={(Array.isArray(active.item) ? active.item : []).join(', ')}
              onChange={(e) => patchItem(openIndex, { item: parseItems(e.target.value) })}
              className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <span className="block text-[10px] text-slate-400">{L('数值', 'Values')}</span>
            <div className="grid grid-cols-2 gap-1">
              {indicators.map((ind, i) => {
                const label = active.item?.[i] || ind.name
                return (
                  <label key={i} className="flex items-center gap-1 text-[9px] text-slate-500">
                    <span className="min-w-0 flex-1 truncate" title={label}>{label}</span>
                    <NumberInput
                      value={Number(active.value?.[i]) || 0}
                      onChange={(e) => {
                        const next = Array.isArray(active.value) ? [...active.value] : []
                        while (next.length < indicators.length) next.push(0)
                        next[i] = Number(e.target.value) || 0
                        patchItem(openIndex, { value: next })
                      }}
                      className="w-14 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-right text-[11px] text-slate-100"
                    />
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'radar-series-style',
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('折线样式', 'Line Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.lineStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'lineStyle', p)} fields={lineFields(locale)} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('拐点样式', 'Symbol Style')} defaultOpen={false}>
            <div className="space-y-2">
              <SelectFields value={asRecord(active.symbolStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'symbolStyle', p)} fields={symbolFields(locale)} />
              <SelectFields value={asRecord(active.symbolStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'symbolStyle', p)} fields={symbolShadowFields(locale)} />
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('区域填充样式', 'Area Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.areaStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'areaStyle', p)} fields={areaFields(locale)} />
          </CollapsibleInspectorGroup>
          <LabelStyleTable
            title={L('文本样式', 'Text Style')}
            variant="label"
            style={{ ...DEFAULT_RADAR_LABEL_STYLE, ...asRecord(active.labelStyle) }}
            locale={locale}
            onChange={(p) => patchNested(openIndex, 'labelStyle', p)}
          />
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <div className="space-y-2">
              <SelectFields value={asRecord(active.hoverStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'hoverStyle', { ...asRecord(active.hoverStyle), ...p })} fields={[
                { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
              ]} />
              <CollapsibleInspectorGroup title={L('折线样式', 'Line Style')} defaultOpen={false}>
                <SelectFields value={asRecord(asRecord(active.hoverStyle).lineStyle)} locale={locale} onChange={(p) => patchItem(openIndex, { hoverStyle: { ...asRecord(active.hoverStyle), lineStyle: { ...asRecord(asRecord(active.hoverStyle).lineStyle), ...p } } })} fields={lineFields(locale)} />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={L('拐点样式', 'Symbol Style')} defaultOpen={false}>
                <SelectFields value={asRecord(asRecord(active.hoverStyle).symbolStyle)} locale={locale} onChange={(p) => patchItem(openIndex, { hoverStyle: { ...asRecord(active.hoverStyle), symbolStyle: { ...asRecord(asRecord(active.hoverStyle).symbolStyle), ...p } } })} fields={symbolFields(locale)} />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={L('区域填充样式', 'Area Style')} defaultOpen={false}>
                <SelectFields value={asRecord(asRecord(active.hoverStyle).areaStyle)} locale={locale} onChange={(p) => patchItem(openIndex, { hoverStyle: { ...asRecord(active.hoverStyle), areaStyle: { ...asRecord(asRecord(active.hoverStyle).areaStyle), ...p } } })} fields={areaFields(locale)} />
              </CollapsibleInspectorGroup>
              <LabelStyleTable
                title={L('文本样式', 'Text Style')}
                variant="label"
                style={asRecord(asRecord(active.hoverStyle).labelStyle)}
                locale={locale}
                onChange={(p) => patchItem(openIndex, { hoverStyle: { ...asRecord(active.hoverStyle), labelStyle: { ...asRecord(asRecord(active.hoverStyle).labelStyle), ...p } } })}
              />
            </div>
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'radar-series-legend',
      label: L('图例', 'Legend'),
      content: (
        <SelectFields
          value={active}
          locale={locale}
          onChange={(p) => patchItem(openIndex, p)}
          fields={[
            { kind: 'image', key: 'icon', label: L('图例图标', 'Legend Icon') },
            { kind: 'number', key: 'iconWidth', label: L('图标宽度', 'Icon Width'), min: 0, max: 400, step: 1, fallback: 0 },
            { kind: 'number', key: 'iconHeight', label: L('图标高度', 'Icon Height'), min: 0, max: 400, step: 1, fallback: 0 },
            { kind: 'bool', key: 'legendVisible', label: L('图例可见', 'Legend Visible'), fallback: true },
          ]}
        />
      ),
    },
  ] : []

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L('系列 / 数值', 'Series / Values')} ({items.length})</span>
        <button
          type="button"
          onClick={() => onChange([...items, { name: `series${items.length + 1}`, item: indicators.map((ind) => ind.name), value: indicators.map(() => 0), visible: true }])}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {items.map((item, idx) => {
        const segColor = String(palette[idx % Math.max(1, palette.length)] || '#38bdf8')
        const values = Array.isArray(item.value) ? item.value : []
        return (
          <div key={idx} className="flex items-center gap-1">
            <span title={L('颜色', 'Color')} className="size-2.5 shrink-0 rounded-full border border-slate-700" style={{ backgroundColor: segColor }} />
            <input
              value={String(item.name ?? '')}
              onChange={(e) => patchItem(idx, { name: e.target.value })}
              className="w-20 min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            <input
              title={L('数值（逗号分隔）', 'Values (comma separated)')}
              value={values.join(', ')}
              onChange={(e) => patchItem(idx, { value: parseValues(e.target.value) })}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-100"
            />
            {renderFieldBindBtn(`radarItems[${idx}]`, String(item.name || `series${idx + 1}`), 'object', JSON.stringify({ ...item, item: Array.isArray(item.item) ? item.item : [], value: values }))}
            <button
              type="button"
              title={L('属性', 'Properties')}
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
            >
              <SlidersHorizontal className="size-3" />
            </button>
            {items.length > 1 ? (
              <button type="button" onClick={() => onChange(items.filter((_, i) => i !== idx))} className="rounded p-0.5 text-slate-500 hover:text-rose-400">
                <Trash2 className="size-3" />
              </button>
            ) : null}
          </div>
        )
      })}
      <InspectorSubLayer
        open={openIndex !== null && Boolean(active)}
        onClose={() => setOpenIndex(null)}
        locale={locale}
        sections={sections}
        preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.name || '')} · {Array.isArray(active.value) ? active.value.join(', ') : ''}</div> : undefined}
      />
    </div>
  )
}
