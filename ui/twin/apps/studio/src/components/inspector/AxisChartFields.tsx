import { useEffect, useState } from 'react'

import { CollapsibleInspectorGroup } from '@/components/inspector/common'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import {
  AXIS_DEFAULT_TICK_LABEL_FIELDS,
  defaultAxisStyle,
  resolveAxisChartConfig,
  type AxisKey,
  type AxisRecord,
} from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

function asRecord(v: unknown): AxisRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as AxisRecord) : {}
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

function Lf(locale: string) {
  const en = locale === 'en-US'
  return (zh: string, enText: string) => (en ? enText : zh)
}

function patchAxis(node: Node2D, onChange: (patch: Partial<Node2D>) => void, mutator: (cfg: AxisRecord) => void) {
  const wc = asRecord(node.widgetConfig)
  const next = clone(resolveAxisChartConfig(node.widgetConfig)) as unknown as AxisRecord
  mutator(next)
  onChange({
    widgetConfig: {
      ...wc,
      chartAxisConfig: next as unknown as Record<string, unknown>,
    } as Node2D['widgetConfig'],
  })
}

function JsonArrayField({
  label,
  value,
  onChange,
}: {
  label: string
  value: unknown
  onChange: (next: unknown[]) => void
}) {
  const serialized = JSON.stringify(Array.isArray(value) ? value : [], null, 2)
  const [draft, setDraft] = useState(serialized)
  useEffect(() => {
    setDraft(JSON.stringify(Array.isArray(value) ? value : [], null, 2))
  }, [value])
  return (
    <div className="space-y-1">
      <span className="block whitespace-normal break-words text-[10px] text-slate-400">{label}</span>
      <textarea
        rows={3}
        value={draft}
        onChange={(e) => {
          const text = e.target.value
          setDraft(text)
          try {
            const parsed = JSON.parse(text || '[]') as unknown
            if (Array.isArray(parsed)) onChange(parsed)
          } catch {
            // keep drafting
          }
        }}
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </div>
  )
}

function OptionalIntField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string
  value: number | undefined
  placeholder: string
  onChange: (next: number | undefined) => void
}) {
  const [draft, setDraft] = useState(value === undefined ? '' : String(value))
  useEffect(() => {
    setDraft(value === undefined ? '' : String(value))
  }, [value])
  return (
    <div className="space-y-0.5">
      <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500">{label}</span>
      <input
        value={draft}
        placeholder={placeholder}
        inputMode="numeric"
        onChange={(e) => {
          const text = e.target.value.trim()
          setDraft(e.target.value)
          if (!text) {
            onChange(undefined)
            return
          }
          const parsed = Number(text)
          if (Number.isFinite(parsed)) onChange(Math.trunc(parsed))
        }}
        onBlur={() => {
          if (!draft.trim()) onChange(undefined)
        }}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500"
      />
    </div>
  )
}

function nestedTable(
  title: string,
  fields: FieldDef[],
  value: AxisRecord,
  locale: string,
  onChange: (patch: AxisRecord) => void,
) {
  return (
    <CollapsibleInspectorGroup title={title} defaultOpen={false}>
      <div className="space-y-2">
        <SelectFields value={value} fields={fields} locale={locale} onChange={onChange} />
      </div>
    </CollapsibleInspectorGroup>
  )
}

function tickLabelBaseFields(locale: string, axis: AxisKey): FieldDef[] {
  const L = Lf(locale)
  const isX = axis === 'x'
  return [
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible'), fallback: true },
    {
      kind: 'select',
      key: 'alignReferPoint',
      label: L('对齐参考点', 'Align Refer Point'),
      fallback: '',
      options: [
        { value: '', label: L('默认', 'Default') },
        { value: 'nextPoint', label: L('下一刻度点', 'Next Point') },
        { value: 'prevPoint', label: L('上一刻度点', 'Prev Point') },
      ],
    },
    {
      kind: 'select',
      key: 'position',
      label: L('位置', 'Position'),
      fallback: isX ? 'top' : 'left',
      options: [
        { value: 'top', label: L('上方', 'Top') },
        { value: 'right', label: L('右侧', 'Right') },
        { value: 'bottom', label: L('下方', 'Bottom') },
        { value: 'left', label: L('左侧', 'Left') },
        { value: 'inside', label: L('内部', 'Inside') },
      ],
    },
    { kind: 'number', key: 'distance', label: L('距离', 'Distance'), fallback: 5 },
    {
      kind: 'select',
      key: 'align',
      label: L('水平对齐', 'Horizontal Align'),
      fallback: isX ? 'center' : 'right',
      options: [
        { value: '', label: L('自动', 'Auto') },
        { value: 'left', label: L('左对齐', 'Left') },
        { value: 'center', label: L('居中', 'Center') },
        { value: 'right', label: L('右对齐', 'Right') },
      ],
    },
    {
      kind: 'select',
      key: 'vAlign',
      label: L('垂直对齐', 'Vertical Align'),
      fallback: isX ? 'bottom' : 'middle',
      options: [
        { value: '', label: L('自动', 'Auto') },
        { value: 'top', label: L('顶部', 'Top') },
        { value: 'middle', label: L('居中', 'Middle') },
        { value: 'bottom', label: L('底部', 'Bottom') },
      ],
    },
    { kind: 'number', key: 'offsetX', label: L('横偏移', 'Offset X'), fallback: 0 },
    { kind: 'number', key: 'offsetY', label: L('纵偏移', 'Offset Y'), fallback: 0 },
    { kind: 'number', key: 'rotate', label: L('旋转角度', 'Rotate'), fallback: 0 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'font', label: L('字体', 'Font'), fallback: '14px sans-serif, Arial' },
    { kind: 'number', key: 'lineHeight', label: L('行高', 'Line Height'), min: 0, max: 400, step: 1, fallback: 14 },
    {
      kind: 'select',
      key: 'overflow',
      label: L('文本溢出', 'Text Overflow'),
      fallback: 'clip',
      options: [
        { value: 'clip', label: L('裁剪', 'Clip') },
        { value: 'ellipsis', label: L('省略号', 'Ellipsis') },
        { value: 'break', label: L('换行', 'Break') },
        { value: 'breakWord', label: L('按词换行', 'Break Word') },
      ],
    },
    { kind: 'text', key: 'ellipsis', label: L('省略符', 'Ellipsis'), placeholder: '...' },
    { kind: 'multiline', key: 'formatter', label: L('格式化', 'Formatter'), rows: 2, placeholder: L('{a} 或格式化文本', '{a} or text') },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Formatter Function'), args: 'info, data, view' },
  ]
}

function tickLabelTextBlockFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 4000, step: 1, fallback: 0 },
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: '' },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
}

function tickLabelBorderFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'borderColor', label: L('边框颜色', 'Border Color'), fallback: '' },
    { kind: 'number', key: 'borderWidth', label: L('边框宽度', 'Border Width'), min: 0, max: 100, step: 0.5, fallback: 0 },
    { kind: 'dashPattern', key: 'borderPattern', label: L('边框虚线', 'Border Pattern') },
    { kind: 'number', key: 'borderDashOffset', label: L('虚线偏移', 'Dash Offset'), fallback: 0 },
    { kind: 'number', key: 'cornerRadius', label: L('圆角半径', 'Corner Radius'), min: 0, max: 400, step: 1, fallback: 0 },
  ]
}

function tickLabelShadowFields(locale: string): FieldDef[] {
  const L = Lf(locale)
  return [
    { kind: 'color', key: 'shadowColor', label: L('阴影颜色', 'Shadow Color'), fallback: '' },
    { kind: 'number', key: 'shadowBlur', label: L('阴影模糊', 'Shadow Blur'), min: 0, max: 100, step: 1, fallback: 6 },
    { kind: 'number', key: 'shadowOffsetX', label: L('阴影横偏移', 'Shadow Offset X'), fallback: 3 },
    { kind: 'number', key: 'shadowOffsetY', label: L('阴影纵偏移', 'Shadow Offset Y'), fallback: 3 },
  ]
}

function axisLineFields(locale: string, axis: AxisKey): FieldDef[] {
  const L = Lf(locale)
  const alignField: FieldDef = axis === 'x'
    ? {
        kind: 'select',
        key: 'vAlign',
        label: L('垂直对齐', 'Vertical Align'),
        fallback: 'top',
        options: [
          { value: 'top', label: L('顶部', 'Top') },
          { value: 'middle', label: L('居中', 'Middle') },
          { value: 'bottom', label: L('底部', 'Bottom') },
        ],
      }
    : {
        kind: 'select',
        key: 'align',
        label: L('水平对齐', 'Horizontal Align'),
        fallback: 'left',
        options: [
          { value: 'left', label: L('左侧', 'Left') },
          { value: 'center', label: L('居中', 'Center') },
          { value: 'right', label: L('右侧', 'Right') },
        ],
      }
  return [
    alignField,
    { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 100, step: 0.5, fallback: 1 },
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(51,153,255)' },
  ]
}

function tickLineFields(locale: string, axis: AxisKey): FieldDef[] {
  const L = Lf(locale)
  const alignField: FieldDef = axis === 'x'
    ? {
        kind: 'select',
        key: 'vAlign',
        label: L('垂直对齐', 'Vertical Align'),
        fallback: 'top',
        options: [
          { value: 'top', label: L('顶部', 'Top') },
          { value: 'middle', label: L('居中', 'Middle') },
          { value: 'bottom', label: L('底部', 'Bottom') },
        ],
      }
    : {
        kind: 'select',
        key: 'align',
        label: L('水平对齐', 'Horizontal Align'),
        fallback: 'left',
        options: [
          { value: 'left', label: L('左侧', 'Left') },
          { value: 'center', label: L('居中', 'Center') },
          { value: 'right', label: L('右侧', 'Right') },
        ],
      }
  return [
    alignField,
    { kind: 'color', key: 'color', label: L('颜色', 'Color'), fallback: 'rgb(51,153,255)' },
  ]
}

function interactiveAreaFields(locale: string, axis: AxisKey): FieldDef[] {
  const L = Lf(locale)
  const alignField: FieldDef = axis === 'x'
    ? {
        kind: 'select',
        key: 'vAlign',
        label: L('垂直对齐', 'Vertical Align'),
        fallback: 'top',
        options: [
          { value: 'top', label: L('顶部', 'Top') },
          { value: 'middle', label: L('居中', 'Middle') },
          { value: 'bottom', label: L('底部', 'Bottom') },
        ],
      }
    : {
        kind: 'select',
        key: 'align',
        label: L('水平对齐', 'Horizontal Align'),
        fallback: 'left',
        options: [
          { value: 'left', label: L('左侧', 'Left') },
          { value: 'center', label: L('居中', 'Center') },
          { value: 'right', label: L('右侧', 'Right') },
        ],
      }
  const sizeField: FieldDef = axis === 'x'
    ? { kind: 'number', key: 'height', label: L('高度', 'Height'), min: 0, max: 200, step: 1, fallback: 30 }
    : { kind: 'number', key: 'width', label: L('宽度', 'Width'), min: 0, max: 200, step: 1, fallback: 50 }
  return [
    alignField,
    sizeField,
    { kind: 'color', key: 'background', label: L('背景', 'Background'), fallback: 'rgba(216,216,216,0.10)' },
  ]
}

function tickLabelEditor({
  axis,
  style,
  locale,
  onChange,
}: {
  axis: AxisKey
  style: AxisRecord
  locale: string
  onChange: (patch: AxisRecord) => void
}) {
  const L = Lf(locale)
  const label = { ...(axis === 'x' ? defaultAxisStyle('x').tickLabel : defaultAxisStyle('y').tickLabel), ...asRecord(style) }
  return (
    <CollapsibleInspectorGroup title={L('刻度标签', 'Tick Label')} defaultOpen={false}>
      <div className="space-y-2">
        <CollapsibleInspectorGroup title={L('基础', 'Basic')} defaultOpen={false}>
          <div className="space-y-2">
            <SelectFields value={label} fields={tickLabelBaseFields(locale, axis)} locale={locale} onChange={onChange} />
            <JsonArrayField
              label={L('富文本', 'Rich Text')}
              value={label.rich}
              onChange={(next) => onChange({ rich: next })}
            />
          </div>
        </CollapsibleInspectorGroup>
        {nestedTable(L('文本块', 'Text Block'), tickLabelTextBlockFields(locale), label, locale, onChange)}
        {nestedTable(L('文本块边框', 'Text Block Border'), tickLabelBorderFields(locale), label, locale, onChange)}
        {nestedTable(L('阴影', 'Shadow'), tickLabelShadowFields(locale), label, locale, onChange)}
      </div>
    </CollapsibleInspectorGroup>
  )
}

function axisStyleEditor({
  axis,
  style,
  locale,
  onChange,
}: {
  axis: AxisKey
  style: AxisRecord
  locale: string
  onChange: (patch: AxisRecord) => void
}) {
  const L = Lf(locale)
  const defaults = defaultAxisStyle(axis)
  return (
    <CollapsibleInspectorGroup title={L('坐标轴样式', 'Axis Style')} defaultOpen={false}>
      <div className="space-y-2">
        {nestedTable(L('坐标轴线', 'Axis Line'), axisLineFields(locale, axis), { ...(defaults.axisLine as AxisRecord), ...asRecord(style.axisLine) }, locale, (patch) => onChange({ axisLine: { ...asRecord(style.axisLine), ...patch } }))}
        {nestedTable(L('刻度线', 'Tick Line'), tickLineFields(locale, axis), { ...(defaults.tickLine as AxisRecord), ...asRecord(style.tickLine) }, locale, (patch) => onChange({ tickLine: { ...asRecord(style.tickLine), ...patch } }))}
        {tickLabelEditor({
          axis,
          style: asRecord(style.tickLabel),
          locale,
          onChange: (patch) => onChange({ tickLabel: { ...asRecord(style.tickLabel), ...patch } }),
        })}
        {nestedTable(L('交互区域', 'Interactive Area'), interactiveAreaFields(locale, axis), { ...(defaults.interactiveArea as AxisRecord), ...asRecord(style.interactiveArea) }, locale, (patch) => onChange({ interactiveArea: { ...asRecord(style.interactiveArea), ...patch } }))}
      </div>
    </CollapsibleInspectorGroup>
  )
}

export function AxisComponentFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveAxisChartConfig(node.widgetConfig)
  const fields: FieldDef[] = [
    { kind: 'text', key: 'themeClass', label: L('主题类名', 'Theme Class') },
    { kind: 'bool', key: 'draggable', label: L('可拖拽', 'Draggable'), fallback: true },
    { kind: 'bool', key: 'zoomable', label: L('可缩放', 'Zoomable'), fallback: true },
    { kind: 'bool', key: 'boxSelectable', label: L('可框选', 'Box Selectable'), fallback: true },
    { kind: 'color', key: 'dataZoomBackground', label: L('缩放框背景', 'Data Zoom Background'), fallback: 'rgba(216,216,216,0.1)' },
    { kind: 'color', key: 'dataZoomBorderColor', label: L('缩放框边框', 'Data Zoom Border Color'), fallback: 'rgb(216,216,216)' },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [30, 0, 0, 50] },
    { kind: 'function', key: 'getResizeRect', label: L('缩放矩形函数', 'Resize Rect Function'), args: 'info, data, view' },
    { kind: 'function', key: 'draw', label: L('绘制函数', 'Draw Function'), args: 'g, info, data, view' },
  ]
  return (
    <SelectFields
      value={config as unknown as AxisRecord}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchAxis(node, onChange, (cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function AxisConfigFields({ node, axis, onChange, locale = 'zh-CN' }: { node: Node2D; axis: AxisKey; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveAxisChartConfig(node.widgetConfig)
  const isX = axis === 'x'
  const fields: FieldDef[] = isX
    ? [
        { kind: 'bool', key: 'xVisible', label: L('可见', 'Visible'), fallback: true },
        { kind: 'number', key: 'tx', label: L('偏移量', 'Offset'), fallback: 0 },
        { kind: 'number', key: 'zx', label: L('缩放值', 'Zoom'), min: 0.1, step: 0.1, fallback: 1 },
        { kind: 'number', key: 'minZx', label: L('最小缩放值', 'Min Zoom'), min: 0.1, step: 0.1, fallback: 0.1 },
      ]
    : [
        { kind: 'bool', key: 'yVisible', label: L('可见', 'Visible'), fallback: true },
        { kind: 'number', key: 'ty', label: L('偏移量', 'Offset'), fallback: 0 },
        { kind: 'number', key: 'zy', label: L('缩放值', 'Zoom'), min: 0.1, step: 0.1, fallback: 1 },
        { kind: 'number', key: 'minZy', label: L('最小缩放值', 'Min Zoom'), min: 0.1, step: 0.1, fallback: 0.1 },
      ]
  const styleKey = isX ? 'xAxisStyle' : 'yAxisStyle'
  return (
    <div className="space-y-2">
      <SelectFields
        value={config as unknown as AxisRecord}
        fields={fields}
        locale={locale}
        onChange={(patch) => patchAxis(node, onChange, (cfg) => Object.assign(cfg, patch))}
      />
      <div className="space-y-2">
        <OptionalIntField
          label={isX ? L('最小外层索引', 'Min Outer Index') : L('最小外层索引', 'Min Outer Index')}
          value={isX ? config.xMinOuterIndex : config.yMinOuterIndex}
          placeholder={L('不限', 'Auto')}
          onChange={(next) => patchAxis(node, onChange, (cfg) => {
            if (isX) cfg.xMinOuterIndex = next
            else cfg.yMinOuterIndex = next
          })}
        />
        <OptionalIntField
          label={L('最大外层索引', 'Max Outer Index')}
          value={isX ? config.xMaxOuterIndex : config.yMaxOuterIndex}
          placeholder={L('不限', 'Auto')}
          onChange={(next) => patchAxis(node, onChange, (cfg) => {
            if (isX) cfg.xMaxOuterIndex = next
            else cfg.yMaxOuterIndex = next
          })}
        />
      </div>
      {axisStyleEditor({
        axis,
        style: asRecord(config[styleKey]),
        locale,
        onChange: (patch) => patchAxis(node, onChange, (cfg) => {
          cfg[styleKey] = { ...asRecord(cfg[styleKey]), ...patch }
        }),
      })}
    </div>
  )
}

export function AxisFunctionFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveAxisChartConfig(node.widgetConfig)
  const fields: FieldDef[] = [
    { kind: 'function', key: 'getOuterGap', label: L('外层间距函数', 'Outer Gap Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getInnerGaps', label: L('内层间距函数', 'Inner Gaps Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getTickWidth', label: L('刻度宽度函数', 'Tick Width Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getTickHeight', label: L('刻度高度函数', 'Tick Height Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getTickLabel', label: L('刻度标签函数', 'Tick Label Function'), args: 'info, data, view' },
  ]
  return (
    <SelectFields
      value={config as unknown as AxisRecord}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchAxis(node, onChange, (cfg) => Object.assign(cfg, patch))}
    />
  )
}

export function AxisTooltipFields({ node, onChange, locale = 'zh-CN' }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string }) {
  const L = Lf(locale)
  const config = resolveAxisChartConfig(node.widgetConfig)
  const fields: FieldDef[] = [
    { kind: 'bool', key: 'toolTipEnabled', label: L('是否提示', 'Tooltip Enabled'), fallback: true },
    { kind: 'image', key: 'toolTipImage', label: L('提示图片', 'Tooltip Image') },
    { kind: 'function', key: 'getToolTipSize', label: L('提示尺寸函数', 'Tooltip Size Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getToolTipAttr', label: L('提示属性函数', 'Tooltip Attr Function'), args: 'info, data, view' },
  ]
  return (
    <SelectFields
      value={config as unknown as AxisRecord}
      fields={fields}
      locale={locale}
      onChange={(patch) => patchAxis(node, onChange, (cfg) => Object.assign(cfg, patch))}
    />
  )
}

export { AXIS_DEFAULT_TICK_LABEL_FIELDS }
