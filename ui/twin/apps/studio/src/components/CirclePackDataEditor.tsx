import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'

type CirclePackItem = Record<string, any>
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }
function asRecord(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }

export function CirclePackDataEditor({
  items,
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
}: {
  items: CirclePackItem[]
  locale?: string
  onChange: (items: CirclePackItem[]) => void
  renderFieldBindBtn?: RenderBind
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const active = openIndex !== null ? items[openIndex] : undefined

  const updateAt = (index: number, updater: (item: CirclePackItem) => CirclePackItem) => {
    onChange(items.map((item, i) => (i === index ? updater(item ?? {}) : item)))
  }
  const addItem = () => onChange([...clone(items), { name: `${L('类别', 'Item')}${items.length + 1}`, value: 1 }])
  const removeAt = (index: number) => {
    onChange(items.filter((_, i) => i !== index))
    if (openIndex === index) setOpenIndex(null)
    else if (openIndex !== null && openIndex > index) setOpenIndex(openIndex - 1)
  }
  const patchNested = (index: number, key: 'itemStyle' | 'labelStyle', patch: Record<string, any>) => {
    updateAt(index, (item) => ({ ...item, [key]: { ...asRecord(item[key]), ...patch } }))
  }

  const baseFields: FieldDef[] = [
    { kind: 'text', key: 'name', label: L('名称', 'Name'), placeholder: L('请输入名称', 'Enter name') },
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'number', key: 'value', label: L('值', 'Value'), min: 0, max: 100000000, step: 1, fallback: 0 },
  ]
  const nodeBaseFields: FieldDef[] = [
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: '' },
    { kind: 'color', key: 'borderColor', label: L('描边颜色', 'Border Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'number', key: 'borderWidth', label: L('描边宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('描边虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'select', key: 'borderCap', label: L('线帽样式', 'Cap Style'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
    { kind: 'select', key: 'borderJoin', label: L('交汇样式', 'Join Style'), fallback: 'miter', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
    { kind: 'number', key: 'innerCornerRadius', label: L('内侧圆角半径', 'Inner Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'outerCornerRadius', label: L('外侧圆角半径', 'Outer Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
  const nodeShadowFields: FieldDef[] = [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
  ]
  const labelBaseFields: FieldDef[] = [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'center', options: [{ value: 'left', label: L('左', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右', 'Right') }] },
    { kind: 'select', key: 'vAlign', label: L('垂直对齐', 'Vertical Align'), fallback: 'middle', options: [{ value: 'top', label: L('上', 'Top') }, { value: 'middle', label: L('居中', 'Middle') }, { value: 'bottom', label: L('下', 'Bottom') }] },
    { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: '#fff' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 14 },
    { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
    { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
  ]
  const labelBorderFields: FieldDef[] = [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 4000, step: 1, fallback: 0 },
  ]
  const labelShadowFields: FieldDef[] = [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]

  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'circle-pack-item-base',
      label: L('基础', 'Basic'),
      defaultOpen: true,
      content: (
        <SelectFields
          value={{ ...active, name: active.displayName ?? active.name ?? '' }}
          locale={locale}
          onChange={(p) => updateAt(openIndex, (item) => {
            const next = { ...item, ...p }
            if ('displayName' in p) next.name = String(p.displayName ?? '')
            if ('name' in p) next.displayName = String((p as Record<string, any>).name ?? '')
            return next
          })}
          fields={baseFields}
        />
      ),
    },
    {
      id: 'circle-pack-item-style',
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('节点样式', 'Node Style')} defaultOpen>
            <div className="space-y-2">
              <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen>
                <SelectFields
                  value={{ ...asRecord(active.itemStyle) }}
                  locale={locale}
                  onChange={(p) => patchNested(openIndex, 'itemStyle', p)}
                  fields={nodeBaseFields}
                />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
                <SelectFields
                  value={{ ...asRecord(active.itemStyle) }}
                  locale={locale}
                  onChange={(p) => patchNested(openIndex, 'itemStyle', p)}
                  fields={nodeShadowFields}
                />
              </CollapsibleInspectorGroup>
            </div>
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('文本样式', 'Label Style')} defaultOpen={false}>
            <div className="space-y-2">
              <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen>
                <SelectFields
                  value={{ ...asRecord(active.labelStyle) }}
                  locale={locale}
                  onChange={(p) => patchNested(openIndex, 'labelStyle', p)}
                  fields={labelBaseFields}
                />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={L('文本块边框', 'Text Block Border')} defaultOpen={false}>
                <SelectFields
                  value={{ ...asRecord(active.labelStyle) }}
                  locale={locale}
                  onChange={(p) => patchNested(openIndex, 'labelStyle', p)}
                  fields={labelBorderFields}
                />
              </CollapsibleInspectorGroup>
              <CollapsibleInspectorGroup title={L('阴影', 'Shadow')} defaultOpen={false}>
                <SelectFields
                  value={{ ...asRecord(active.labelStyle) }}
                  locale={locale}
                  onChange={(p) => patchNested(openIndex, 'labelStyle', p)}
                  fields={labelShadowFields}
                />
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
        <span>{L('列表数据', 'List Data')} ({items.length})</span>
        <button type="button" onClick={addItem} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800">
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {items.map((item, idx) => {
        const color = String(asRecord(item.itemStyle).color || '#69c1f2')
        return (
          <div key={idx} className="flex items-center gap-1">
            <span className="size-2.5 shrink-0 rounded-full border border-slate-700" style={{ backgroundColor: color }} />
            <input
              value={String(item.displayName ?? item.name ?? '')}
              onChange={(e) => updateAt(idx, (it) => ({ ...it, name: e.target.value, displayName: e.target.value }))}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            <NumberInput
              value={Number(item.value ?? 0) || 0}
              onChange={(e) => updateAt(idx, (it) => ({ ...it, value: Number(e.target.value) || 0 }))}
              className="w-14 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
            />
            {renderFieldBindBtn
              ? renderFieldBindBtn(
                  `circlePackItems[${idx}]`,
                  String(item.name || `${L('第', 'Item')} ${idx + 1} ${L('项', '')}`).trim(),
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
            <button type="button" onClick={() => removeAt(idx)} className="rounded p-0.5 text-slate-500 hover:text-rose-400">
              <Trash2 className="size-3" />
            </button>
          </div>
        )
      })}
      <InspectorSubLayer
        open={openIndex !== null && Boolean(active)}
        onClose={() => setOpenIndex(null)}
        locale={locale}
        sections={sections}
        preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.displayName ?? active.name ?? '')} · {Number(active.value) || 0}</div> : undefined}
      />
    </div>
  )
}
