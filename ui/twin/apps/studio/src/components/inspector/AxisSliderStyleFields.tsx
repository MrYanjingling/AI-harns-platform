import { useState } from 'react'

import { InspectorSubLayer, InspectorSubLayerTrigger, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'

type SliderRecord = Record<string, any>
function asRecord(v: unknown): SliderRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as SliderRecord) : {} }
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) as T }

const DEFAULT_SLIDER_STYLE: SliderRecord = {
  padding: [0, 0, 0, 0],
  marks: [],
  snapshotVisible: false,
  snapshotColor: '',
  snapshotAreaColor: '',
  barStyle: { width: 2, background: 'rgba(99,164,255,0.30)', borderWidth: 0, borderColor: '', cornerRadius: [0.5, 0.5, 0.5, 0.5], cursor: 'pointer' },
  valueBarStyle: { background: ['linear', 0.5, 0, 0.5, 1, 0, 'rgb(51,201,255)', 1, 'rgb(61,94,255)'] },
  sliderStyle: { background: ['linear', 0.71739, 1, 0.33696, 0, 0, 'rgb(194,221,255)', 1, 'rgb(255,255,255)'], width: 8, height: 8, offsetX: 0, offsetY: 0, borderWidth: 0.5, borderColor: 'rgb(74,234,255)', cornerRadius: [0.5, 0.5, 0.5, 0.5], cursor: 'pointer', shadowColor: '', shadowBlur: 6, shadowOffsetX: 0, shadowOffsetY: 0 },
  valueTipStyle: { enabled: false, gap: 12, labelColor: 'rgb(99,164,255)', font: '14px arial, sans-serif' },
  markStyle: { gap: 12, labelColor: 'rgb(0,106,255)', font: '14px arial, sans-serif', background: 'rgb(0,106,255)' },
  disabledStyle: { barBackground: 'rgba(184,203,255,0.12)', valueBarBackground: 'rgba(167,180,219,0.51)', sliderBorderColor: 'rgb(116,124,143)', sliderBackground: 'rgb(99,108,135)', markLabelColor: 'rgba(130,138,161,0.38)', valueTipLabelColor: 'rgba(130,138,161,0.38)', cursor: 'not-allowed' },
  disabled: false,
  trackDraggable: true,
  step: 0,
  minRange: 0,
  getToolTipFormatter: '',
  handleEvent: '',
}

function JsonField({ label, value, onChange }: { label: string; value: unknown; onChange: (next: unknown) => void }) {
  const serialized = JSON.stringify(value ?? [], null, 2)
  const [draft, setDraft] = useState(serialized)
  return (
    <div className="space-y-1">
      <span className="block whitespace-normal break-words text-[10px] text-slate-400">{label}</span>
      <textarea
        rows={2}
        value={draft}
        onChange={(e) => {
          const text = e.target.value
          setDraft(text)
          try {
            const parsed = JSON.parse(text || '[]') as unknown
            if (Array.isArray(parsed) || (parsed && typeof parsed === 'object')) onChange(parsed)
          } catch { /* keep drafting */ }
        }}
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  )
}

export function AxisSliderStyleField({
  value,
  onChange,
  locale = 'zh-CN',
}: {
  value: unknown
  onChange: (next: SliderRecord) => void
  locale?: string
}) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const [open, setOpen] = useState(false)
  const cfg = { ...clone(DEFAULT_SLIDER_STYLE), ...asRecord(value) }
  const patch = (p: SliderRecord) => onChange({ ...cfg, ...p })
  const patchNested = (key: string, p: SliderRecord) => onChange({ ...cfg, [key]: { ...asRecord(cfg[key]), ...p } })
  const table = (title: string, fields: FieldDef[], current: unknown, set: (p: SliderRecord) => void) => (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <SelectFields value={asRecord(current)} locale={locale} onChange={set} fields={fields} />
    </CollapsibleInspectorGroup>
  )
  const sections: InspectorSubLayerSection[] = [
    {
      id: 'slider-basic',
      label: L('基础', 'Basic'),
      defaultOpen: true,
      content: (
        <div className="space-y-2">
          <SelectFields value={cfg} locale={locale} onChange={patch} fields={[
            { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
            { kind: 'bool', key: 'snapshotVisible', label: L('快照可见', 'Snapshot Visible'), fallback: false },
            { kind: 'color', key: 'snapshotColor', label: L('快照颜色', 'Snapshot Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'color', key: 'snapshotAreaColor', label: L('快照区域颜色', 'Snapshot Area Color'), fallback: 'rgba(0,0,0,0)' },
          ]} />
          <JsonField label={L('标记', 'Marks')} value={cfg.marks} onChange={(next) => patch({ marks: next })} />
        </div>
      ),
    },
    {
      id: 'slider-style',
      label: L('样式', 'Style'),
      content: (
        <div className="space-y-2">
          {table(L('轨道样式', 'Bar Style'), [
            { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 2 },
            { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(99,164,255,0.30)' },
            { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 0 },
            { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgba(0,0,0,0)' },
            { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 0 },
            { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'move', label: L('移动', 'Move') }] },
          ], cfg.barStyle, (p) => patchNested('barStyle', p))}
          <CollapsibleInspectorGroup title={L('数值条样式', 'Value Bar Style')} defaultOpen={false}>
            <JsonField label={L('背景', 'Background')} value={asRecord(cfg.valueBarStyle).background} onChange={(next) => patchNested('valueBarStyle', { background: next })} />
          </CollapsibleInspectorGroup>
          <CollapsibleInspectorGroup title={L('滑块样式', 'Slider Style')} defaultOpen={false}>
            <div className="space-y-2">
              <SelectFields value={asRecord(cfg.sliderStyle)} locale={locale} onChange={(p) => patchNested('sliderStyle', p)} fields={[
                { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, fallback: 8 },
                { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, fallback: 8 },
                { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
                { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
                { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, fallback: 0.5 },
                { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: 'rgb(74,234,255)' },
                { kind: 'number', key: 'cornerRadius', label: L('圆角', 'Corner Radius'), min: 0, fallback: 0 },
                { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'pointer', options: [{ value: 'default', label: L('默认', 'Default') }, { value: 'pointer', label: L('手型', 'Pointer') }, { value: 'grab', label: L('抓取', 'Grab') }] },
                { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: 'rgba(0,0,0,0)' },
                { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), fallback: 6 },
                { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 0 },
                { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 0 },
              ]} />
              <JsonField label={L('背景', 'Background')} value={asRecord(cfg.sliderStyle).background} onChange={(next) => patchNested('sliderStyle', { background: next })} />
            </div>
          </CollapsibleInspectorGroup>
          {table(L('数值提示样式', 'Value Tip Style'), [
            { kind: 'bool', key: 'enabled', label: L('启用', 'Enabled'), fallback: false },
            { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, fallback: 12 },
            { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(99,164,255)' },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
          ], cfg.valueTipStyle, (p) => patchNested('valueTipStyle', p))}
          {table(L('标记样式', 'Mark Style'), [
            { kind: 'number', key: 'gap', label: L('间距', 'Gap'), min: 0, fallback: 12 },
            { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(0,106,255)' },
            { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
            { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgb(0,106,255)' },
          ], cfg.markStyle, (p) => patchNested('markStyle', p))}
          {table(L('禁用样式', 'Disabled Style'), [
            { kind: 'color', key: 'barBackground', label: L('轨道背景', 'Bar Background'), fallback: 'rgba(184,203,255,0.12)' },
            { kind: 'color', key: 'valueBarBackground', label: L('数值条背景', 'Value Bar Background'), fallback: 'rgba(167,180,219,0.51)' },
            { kind: 'color', key: 'sliderBorderColor', label: L('滑块边框', 'Slider Border'), fallback: 'rgb(116,124,143)' },
            { kind: 'color', key: 'sliderBackground', label: L('滑块背景', 'Slider Background'), fallback: 'rgb(99,108,135)' },
            { kind: 'color', key: 'markLabelColor', label: L('标记文本', 'Mark Label'), fallback: 'rgba(130,138,161,0.38)' },
            { kind: 'color', key: 'valueTipLabelColor', label: L('提示文本', 'Tip Label'), fallback: 'rgba(130,138,161,0.38)' },
            { kind: 'select', key: 'cursor', label: L('鼠标样式', 'Cursor'), fallback: 'not-allowed', options: [{ value: 'not-allowed', label: L('禁用', 'Not Allowed') }, { value: 'default', label: L('默认', 'Default') }] },
          ], cfg.disabledStyle, (p) => patchNested('disabledStyle', p))}
        </div>
      ),
    },
    {
      id: 'slider-control',
      label: L('控制', 'Control'),
      content: (
        <SelectFields value={cfg} locale={locale} onChange={patch} fields={[
          { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled'), fallback: false },
          { kind: 'bool', key: 'trackDraggable', label: L('轨道可拖拽', 'Track Draggable'), fallback: true },
          { kind: 'number', key: 'step', label: L('步进', 'Step'), min: 0, fallback: 0 },
          { kind: 'number', key: 'minRange', label: L('最小范围', 'Min Range'), min: 0, fallback: 0 },
        ]} />
      ),
    },
    {
      id: 'slider-function',
      label: L('函数', 'Function'),
      content: (
        <SelectFields value={cfg} locale={locale} onChange={patch} fields={[
          { kind: 'function', key: 'getToolTipFormatter', label: L('提示格式化函数', 'Tooltip Formatting Function'), args: 'info, data, view' },
          { kind: 'function', key: 'handleEvent', label: L('事件处理', 'Event Handler'), args: 'event, data, view, rt' },
        ]} />
      ),
    },
  ]
  return (
    <>
      <InspectorSubLayerTrigger label={L('拉条样式', 'Slider Style')} locale={locale} onClick={() => setOpen(true)} />
      <InspectorSubLayer
        open={open}
        onClose={() => setOpen(false)}
        locale={locale}
        sections={sections}
        preview={<div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{L('拉条样式', 'Slider Style')} · {cfg.vertical ? L('垂直', 'Vertical') : L('水平', 'Horizontal')}</div>}
      />
    </>
  )
}
