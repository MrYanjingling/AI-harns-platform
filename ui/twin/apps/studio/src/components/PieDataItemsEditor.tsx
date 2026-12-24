import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { NumberInput } from '@/components/NumberInput'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields } from '@/components/inspector/SelectStyleTables'

type PieItem = Record<string, any>
type RenderBind = (property: string, label: string, valueType: 'string' | 'number' | 'object' | 'boolean', defaultValue: any) => ReactNode

function asRecord(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }

export function PieDataItemsEditor({
  pieItems,
  palette,
  locale = 'zh-CN',
  onChange,
  renderFieldBindBtn,
  showMaxValue = false,
}: {
  pieItems: PieItem[]
  palette: string[]
  locale?: string
  onChange: (items: PieItem[]) => void
  renderFieldBindBtn: RenderBind
  showMaxValue?: boolean
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const active = openIndex !== null ? pieItems[openIndex] : undefined
  const patchItem = (idx: number, patch: PieItem) => onChange(pieItems.map((p, i) => (i === idx ? { ...p, ...patch } : p)))
  const patchNested = (idx: number, key: string, patch: PieItem) => {
    const item = asRecord(pieItems[idx])
    patchItem(idx, { [key]: { ...asRecord(item[key]), ...patch } })
  }
  const sections: InspectorSubLayerSection[] = active && openIndex !== null ? [
    {
      id: 'pie-item-base',
      label: L('基础', 'Basic'),
      content: (
        <SelectFields
          value={active}
          locale={locale}
          onChange={(p) => patchItem(openIndex, p)}
          fields={[
            { kind: 'text', key: 'name', label: L('名称', 'Name'), placeholder: L('请输入名称', 'Enter name') },
            { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
            { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
            { kind: 'bool', key: 'selectable', label: L('可选中', 'Selectable'), fallback: true },
            { kind: 'number', key: 'value', label: L('值', 'Value'), fallback: 0 },
            ...(showMaxValue ? [{ kind: 'number' as const, key: 'maxValue', label: L('最大值', 'Max Value'), min: 0, fallback: 100 }] : []),
            { kind: 'number', key: 'offset', label: L('偏移', 'Offset'), fallback: 0 },
          ]}
        />
      ),
    },
    {
      id: 'pie-item-style',
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          <CollapsibleInspectorGroup title={L('扇区样式', 'Arc Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.itemStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'itemStyle', p)} fields={[
              { kind: 'bool', key: 'gradientFromCenter', label: L('中心渐变', 'Gradient From Center'), fallback: false },
              { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'number', key: 'innerCornerRadius', label: L('内圆角', 'Inner Corner Radius'), min: 0, max: 200, step: 1, fallback: 0 },
              { kind: 'number', key: 'outerCornerRadius', label: L('外圆角', 'Outer Corner Radius'), min: 0, max: 200, step: 1, fallback: 0 },
              { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 0 },
              { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
              { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
              { kind: 'bool', key: 'innerBorderVisible', label: L('内边框可见', 'Inner Border Visible'), fallback: true },
              { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
              { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
              { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
              { kind: 'select', key: 'borderCap', label: L('线帽', 'Line Cap'), fallback: 'butt', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
              { kind: 'select', key: 'borderJoin', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('内部文本样式', 'Inner Text Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.innerLabelStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'innerLabelStyle', p)} fields={[
              { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: false },
              { kind: 'select', key: 'position', label: L('位置', 'Position'), fallback: 'inside', options: [{ value: 'inside', label: L('内部', 'Inside') }, { value: 'center', label: L('居中', 'Center') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
              { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
              { kind: 'select', key: 'rotateType', label: L('旋转类型', 'Rotate Type'), fallback: 'fromRotate', options: [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }, { value: 'tangential', label: L('切向', 'Tangential') }] },
              { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgb(255,255,255)' },
              { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
              { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
              { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
              { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('引导线文本样式', 'Label Line Text Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.outerLabelStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'outerLabelStyle', p)} fields={[
              { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
              { kind: 'number', key: 'rotate', label: L('旋转', 'Rotate'), fallback: 0 },
              { kind: 'select', key: 'rotateType', label: L('旋转类型', 'Rotate Type'), fallback: 'fromRotate', options: [{ value: 'fromRotate', label: L('跟随旋转', 'From Rotate') }, { value: 'radial', label: L('径向', 'Radial') }] },
              { kind: 'color', key: 'color', label: L('文本颜色', 'Text Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
              { kind: 'number', key: 'percentPrecision', label: L('百分比精度', 'Percent Precision'), min: 0, max: 10, step: 1, fallback: 2 },
              { kind: 'multiline', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{a} {b} {c}' },
              { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatting Function'), args: 'info, data, view' },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('引导线样式', 'Label Line Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.labelLineStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'labelLineStyle', p)} fields={[
              { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
              { kind: 'bool', key: 'smooth', label: L('平滑', 'Smooth'), fallback: false },
              { kind: 'number', key: 'length1', label: L('长度1', 'Length 1'), min: 0, max: 400, step: 1, fallback: 15 },
              { kind: 'number', key: 'length2', label: L('长度2', 'Length 2'), min: 0, max: 400, step: 1, fallback: 15 },
              { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgba(0,0,0,0)' },
              { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
              { kind: 'dashPattern', key: 'pattern', label: L('虚线', 'Pattern') },
              { kind: 'number', key: 'dashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
              { kind: 'select', key: 'cap', label: L('线帽', 'Line Cap'), fallback: 'round', options: [{ value: 'butt', label: L('平直', 'Butt') }, { value: 'round', label: L('圆形', 'Round') }, { value: 'square', label: L('方形', 'Square') }] },
              { kind: 'select', key: 'join', label: L('连接处', 'Line Join'), fallback: 'round', options: [{ value: 'miter', label: L('尖角', 'Miter') }, { value: 'round', label: L('圆角', 'Round') }, { value: 'bevel', label: L('斜角', 'Bevel') }] },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('悬浮样式', 'Hover Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.hoverStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'hoverStyle', p)} fields={[
              { kind: 'number', key: 'scaleSize', label: L('放大尺寸', 'Scale Size'), min: 0, max: 200, step: 1, fallback: 5 },
              { kind: 'number', key: 'blurOpacity', label: L('模糊透明度', 'Blur Opacity'), min: 0, max: 1, step: 0.01, fallback: 0.5 },
              { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }, { value: 'not-allowed', label: L('禁用', 'Not Allowed') }] },
            ]} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('选中样式', 'Select Style')} defaultOpen={false}>
            <SelectFields value={asRecord(active.selectStyle)} locale={locale} onChange={(p) => patchNested(openIndex, 'selectStyle', p)} fields={[
              { kind: 'number', key: 'scaleSize', label: L('放大尺寸', 'Scale Size'), min: 0, max: 200, step: 1, fallback: 10 },
            ]} />
          </CollapsibleInspectorGroup>
        </div>
      ),
    },
    {
      id: 'pie-item-legend',
      label: L('图例', 'Legend'),
      content: (
        <SelectFields value={active} locale={locale} onChange={(p) => patchItem(openIndex, p)} fields={[
          { kind: 'icon', key: 'icon', label: L('图例图标', 'Legend Icon') },
          { kind: 'number', key: 'iconWidth', label: L('图标宽度', 'Icon Width'), min: 0, max: 400, step: 1, fallback: 0 },
          { kind: 'number', key: 'iconHeight', label: L('图标高度', 'Icon Height'), min: 0, max: 400, step: 1, fallback: 0 },
          { kind: 'bool', key: 'legendVisible', label: L('图例可见', 'Legend Visible'), fallback: true },
        ]} />
      ),
    },
  ] : []

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{showMaxValue ? L('名称 / 数值 / 最大值', 'Name / Value / Max') : L('名称 / 数值', 'Name / Value')} ({pieItems.length})</span>
        <button
          type="button"
          onClick={() => onChange([...pieItems, { name: `类别${pieItems.length + 1}`, value: 25, ...(showMaxValue ? { maxValue: 100 } : {}) }])}
          className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"
        >
          <Plus className="size-3" /> {L('添加', 'Add')}
        </button>
      </div>
      {pieItems.map((item, idx) => {
        const segColor = String(item.color || palette[idx % palette.length] || '#38bdf8')
        return (
          <div key={idx} className="flex items-center gap-1">
            <span title={L('颜色', 'Color')} className="size-2.5 shrink-0 rounded-full border border-slate-700" style={{ backgroundColor: segColor }} />
            <input
              value={String(item.name ?? '')}
              onChange={(e) => patchItem(idx, { name: e.target.value })}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            <NumberInput
              value={Number(item.value) || 0}
              onChange={(e) => patchItem(idx, { value: Number(e.target.value) })}
              className="w-14 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
            />
            {showMaxValue ? (
              <NumberInput
                value={Number(item.maxValue ?? 100) || 100}
                onChange={(e) => patchItem(idx, { maxValue: Number(e.target.value) })}
                className="w-14 rounded border border-slate-700 bg-white px-1.5 py-0.5 text-right text-[11px] text-black"
              />
            ) : null}
            {renderFieldBindBtn(
              `pieItems[${idx}]`,
              String(item.name || `第 ${idx + 1} 项`),
              'object',
              JSON.stringify(
                showMaxValue
                  ? { name: String(item.name ?? ''), value: Number(item.value) || 0, maxValue: Number(item.maxValue ?? 100) || 100 }
                  : { name: String(item.name ?? ''), value: Number(item.value) || 0 },
              ),
            )}
            <button
              type="button"
              title={L('属性', 'Properties')}
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              className="rounded border border-slate-700 p-1 text-slate-400 hover:border-sky-500 hover:text-sky-300"
            >
              <SlidersHorizontal className="size-3" />
            </button>
            {pieItems.length > 2 ? (
              <button type="button" onClick={() => onChange(pieItems.filter((_, i) => i !== idx))} className="rounded p-0.5 text-slate-500 hover:text-rose-400">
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
        preview={active ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{String(active.name || '')} · {Number(active.value) || 0}</div> : undefined}
      />
    </div>
  )
}
